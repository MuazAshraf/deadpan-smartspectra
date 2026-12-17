import test from 'node:test'
import assert from 'node:assert/strict'
import { Calibration, Round } from '../src/game.js'
import { improv } from '../improv.cjs'

test('calibration waits for a late smile and requires a fresh recovery', () => {
  const c = new Calibration()
  let t = 0
  function feed(count,value) {
    for (let i=0;i<count;i++) c.sample(t+=50,value)
  }
  feed(25,5)
  feed(80,6)
  assert.equal(c.phase,'smile')
  feed(10,92)
  t+=500
  feed(4,92)
  assert.equal(c.phase,'smile')
  feed(9,92)
  assert.equal(c.phase,'relax')
  feed(8,5)
  feed(1,90)
  assert.equal(c.phase,'relax')
  feed(10,5)
  assert.equal(c.phase,'done')
  assert.ok(c.thresholds.enter>c.thresholds.reset)
})

test('an already smiling baseline calls for a retry',()=>{
  const c=new Calibration()
  for(let t=0;t<=1200;t+=100)c.sample(t,95)
  assert.equal(c.phase,'retry')
})

// Run the three sound-check phases at a typical webcam rate.
function soundCheck(neutral, smile, restWidth, smileWidth) {
  const c = new Calibration()
  let t = 0
  const feed = (phase, value, width) => {
    for (let i=0;i<60 && c.phase===phase;i++) c.sample(t+=40,value,width)
  }
  feed('neutral',neutral,restWidth)
  feed('smile',smile,smileWidth)
  feed('relax',neutral,restWidth)
  return c
}

test('holding your own calibrated smile always loses',()=>{
  for (const [neutral,smile] of [[5,95],[5,60],[5,42],[5,35],[60,90],[70,100]]) {
    const c = soundCheck(neutral,smile)
    assert.equal(c.phase,'done',neutral+' to '+smile)
    const round = new Round(c.thresholds)
    let time = 0
    for(;time<=2000;time+=40) round.sample(time,c.strength(neutral))
    assert.equal(round.outcome,null)
    for(;time<=4000;time+=40) round.sample(time,c.strength(smile))
    assert.equal(round.outcome,'smiled',neutral+' to '+smile)
  }
})

test('resting wobble never scores for a player with the smallest allowed range',()=>{
  const c = soundCheck(5,35)
  const round = new Round(c.thresholds)
  for(let time=0;time<=91000;time+=40) round.sample(time,c.strength(time % 2000 < 1000 ? 0 : 10))
  assert.equal(round.misses,0)
  assert.equal(round.outcome,'survived')
})

test('a twitchy resting face needs a bigger grin than a still one',()=>{
  const check = wobble => {
    const c = new Calibration()
    let t = 0
    const feed = (phase, value) => {
      for (let i=0;i<80 && c.phase===phase;i++) c.sample(t+=40,value + (i % 3 ? 0 : wobble))
    }
    feed('neutral',5)
    feed('smile',60)
    feed('relax',5)
    return c
  }
  const still = check(0), twitchy = check(13)
  assert.equal(still.thresholds.grin,.25)
  assert.ok(twitchy.thresholds.grin > .35 && twitchy.thresholds.grin <= .45)
  const round = new Round(twitchy.thresholds)
  for(let time=0;time<=91000;time+=40) round.sample(time,twitchy.strength(time % 1200 < 500 ? 22 : 5))
  assert.equal(round.misses,0)
  assert.equal(round.trace.length,round.trace.filter(p => p.level < 1).length)
  assert.ok(round.trace.length > 600 && round.trace.length < 910)
})

test('a smile too weak to lose with cannot start a round',()=>{
  assert.equal(soundCheck(5,30).phase,'smile')
  assert.equal(soundCheck(75,100).phase,'retry')
  assert.equal(soundCheck(95,95,.39,.48).phase,'retry')
})

test('a mouth-only smile asks for a clearer one, then steers without ending the round',()=>{
  const c = soundCheck(1,1,.39,.48)
  assert.equal(c.phase,'smile')
  assert.equal(c.weak,true)
  let t = 10000
  for(let i=0;i<20 && c.phase==='smile';i++) c.sample(t+=40,90,.48)
  assert.equal(c.weak,false)
  for(let i=0;i<20 && c.phase==='relax';i++) c.sample(t+=40,1,.39)
  assert.equal(c.phase,'done')
  const round = new Round(c.thresholds)
  let time = 0
  for(;time<=1600;time+=40) round.sample(time,c.strength(1,.48))
  assert.equal(round.held,0)
  assert.equal(round.outcome,null)
  for(;time<=2000;time+=40) round.sample(time,c.strength(1,.39))
  assert.equal(round.misses,1)
  for(;time<=3200;time+=40) round.sample(time,c.strength(90,.48))
  assert.equal(round.outcome,'smiled')
})

test('no key or untrusted premise means no request',async()=>{
  for(const args of [['','excel','fridge'],['fake','unknown','fridge'],['fake','excel','__proto__']]){
    assert.equal(await improv(...args,null,()=>assert.fail('unexpected request')),undefined)
  }
})

test('AI voice receives only the generated line and supports cancellation',async()=>{
  const signal = new AbortController().signal
  const line='Milo, the fridge has frozen the spreadsheet.'
  const request=async (url, options)=>{
    const body=JSON.parse(options.body)
    assert.equal(options.signal,signal)
    if(url.endsWith('/chat/completions')){
      assert.equal(body.store,false)
      assert.match(body.messages.at(-1).content,/Excel/)
      assert.match(body.messages.at(-1).content,/fridge/)
      return Response.json({choices:[{message:{content:line}}]})
    }
    assert.equal(body.input,line)
    return new Response(new Uint8Array(1300))
  }
  const result=await improv('fake','excel','fridge',signal,request)
  assert.equal(result.text,line)
  assert.equal(result.bytes.length,1300)
})

test('empty output and long stage directions never reach synthesis',async()=>{
  for(const content of ['', 'x'.repeat(150), '[laughs] Now a new joke.']){
    let calls=0
    const result=await improv('fake','excel','fridge',null,async()=>{
      calls++
      return Response.json({choices:[{message:{content}}]})
    })
    assert.equal(calls,1)
    assert.equal(result,undefined)
  }
})

