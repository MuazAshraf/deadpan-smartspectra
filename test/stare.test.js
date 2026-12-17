import test from 'node:test'
import assert from 'node:assert/strict'
import { Stare } from '../src/stare.js'

function feed(stare, start, end, level, allowed = true) {
  const events = []
  for (let time=start;time<=end;time+=40) {
    const event = stare.update(time,level,allowed)
    if (event) events.push([event,time])
  }
  return events
}

test('he falls silent on a near smile and speaks once it has gone',()=>{
  const s = new Stare()
  assert.deepEqual(feed(s,0,2000,.3),[])
  const [[event,at]] = feed(s,2040,2400,.6)
  assert.equal(event,'start')
  assert.ok(at - 2040 <= 200)
  assert.deepEqual(feed(s,2440,3400,.6),[])
  const [[end,calm]] = feed(s,3440,4200,.1)
  assert.equal(end,'recovered')
  assert.ok(calm - 3440 >= 360)
})

test('he does not wait forever',()=>{
  const s = new Stare()
  const events = feed(s,0,6000,.6)
  assert.deepEqual(events.map(e => e[0]),['start','waited'])
  assert.ok(events[1][1] - events[0][1] <= 3600)
})

test('he never cuts off a punchline, but holds the silence after it',()=>{
  const s = new Stare()
  assert.deepEqual(feed(s,0,1000,.6,false),[])
  assert.equal(feed(s,1040,1040,.6)[0][0],'start')
})

test('stares are spaced out and limited',()=>{
  const s = new Stare()
  let starts = []
  for (let time=0;time<90000;time+=40) {
    if (s.update(time,time % 3000 < 1000 ? .6 : 0,true) === 'start') starts.push(time)
  }
  assert.equal(starts.length,3)
  assert.ok(starts[1]-starts[0] > 10000)
  s.cancel()
  assert.equal(s.active,false)
})
