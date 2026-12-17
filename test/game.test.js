import test from 'node:test'
import assert from 'node:assert/strict'
import { DURATION, HOLD, Round } from '../src/game.js'

const game = () => new Round({ enter: 65, reset: 35 })
function feed(round, start, end, value) {
  for (let t = start; t <= end; t += 50) round.sample(t, value)
}

test('one recovered smile gives one near miss, a spike gives none', () => {
  const r = game()
  feed(r,0,500,0)
  r.sample(550,100)
  feed(r,600,900,0)
  assert.equal(r.misses,0)
  feed(r,950,1200,100)
  feed(r,1250,2100,0)
  assert.equal(r.misses,1)
  assert.equal(r.outcome,null)
})

test('a full hold ends play exactly once', () => {
  const r = game()
  feed(r,0,HOLD-50,100)
  assert.equal(r.outcome,null)
  feed(r,HOLD,HOLD+500,100)
  assert.equal(r.outcome,'smiled')
  assert.equal(r.elapsed,HOLD)
  assert.equal(r.misses,0)
})

test('a short partial grin triggers a callback without creating a loss', () => {
  const r = game()
  feed(r,0,300,0)
  feed(r,350,450,36)
  feed(r,500,800,0)
  assert.equal(r.misses,0,'a twitch is not a grin')
  feed(r,850,1200,36)
  assert.equal(r.held,0)
  assert.ok(r.smiled > 0)
  feed(r,1250,1550,0)
  assert.equal(r.misses,1)
  assert.equal(r.near.length,1)
  assert.ok(r.near[0].at > 800 && r.near[0].level > .3)
  feed(r,1600,3100,35)
  assert.equal(r.outcome,null)
  r.interrupt()
  assert.equal(r.level,0)
})

test('duplicates, missing data and interrupted holds cannot score', () => {
  const r = game()
  feed(r,0,600,95)
  r.sample(600,100)
  r.sample(500,100)
  r.sample(650,NaN)
  r.sample(3000,100)
  r.sample(3900,100)
  assert.equal(r.elapsed,600)
  assert.equal(r.held,0)
  assert.equal(r.misses,0)
  assert.equal(r.outcome,null)
})

test('tracking lost at 89s cannot win until a fresh second is observed', () => {
  const r = game()
  feed(r,0,89000,0)
  r.sample(120000,0)
  assert.equal(r.elapsed,89000)
  assert.equal(r.outcome,null)
  feed(r,120050,121000,0)
  assert.equal(r.outcome,'survived')
})

test('a 700ms hold completed exactly at the buzzer takes priority', () => {
  const r = game()
  feed(r,0,DURATION-HOLD,0)
  r.interrupt()
  feed(r,DURATION-HOLD,DURATION,100)
  assert.equal(r.outcome,'smiled')
})
