import test from 'node:test'
import assert from 'node:assert/strict'
import { Heckler } from '../src/heckler.js'

function feed(h, start, end, frame) {
  for (let time=start;time<=end;time+=40) h.watch({ time, ...frame })
}

test('looking away is judged against the resting pose',()=>{
  const h = new Heckler()
  for (const turn of [.1,.12,.11]) h.settle(turn)
  feed(h,0,2000,{ turn:.25 })
  assert.equal(h.take(2000),undefined)
  feed(h,2040,2400,{ turn:-.2 })
  assert.equal(h.take(2400),undefined)
  feed(h,2440,2800,{ turn:-.2 })
  assert.deepEqual(h.take(2800),{ kind:'away', name:'aside-away-0' })
  assert.equal(h.look,1)
})

test('a glance, ordinary blinking and a twitch of the mouth are ignored',()=>{
  const h = new Heckler()
  h.settle(0)
  for (let time=0;time<=30000;time+=40) {
    h.watch({ time, turn:time % 3000 < 300 ? .4 : 0, blink:time % 2500 < 120, talking:time % 1500 < 400 })
    assert.equal(h.take(time),undefined)
  }
})

test('a burst of blinks counts each blink once',()=>{
  const h = new Heckler()
  feed(h,0,2000,{ blink:true })
  assert.equal(h.take(2000),undefined)
  for (let time=3000;time<=5400;time+=40) h.watch({ time, blink:time % 500 < 100 })
  assert.equal(h.take(5400).kind,'blink')
})

test('sustained talking is called out',()=>{
  const h = new Heckler()
  feed(h,0,1000,{ talking:true })
  assert.equal(h.take(1000).kind,'talk')
})

test('interruptions are fresh, spaced out, capped and varied',()=>{
  const variants = {}
  const h = new Heckler(variants)
  h.notice('talk',0)
  assert.equal(h.take(2000),undefined)
  h.notice('talk',2000)
  assert.equal(h.take(2000).name,'aside-talk-0')
  h.notice('away',5000)
  assert.equal(h.take(5000),undefined)
  h.notice('talk',15000)
  assert.equal(h.take(15000).name,'aside-talk-1')
  h.notice('talk',30000)
  assert.equal(h.take(30000),undefined)
  h.notice('away',30000)
  assert.equal(h.take(30000).name,'aside-away-0')
  h.notice('blink',60000)
  assert.equal(h.take(60000),undefined)
  const rematch = new Heckler(variants)
  rematch.notice('away',0)
  assert.equal(rematch.take(0).name,'aside-away-1')
})
