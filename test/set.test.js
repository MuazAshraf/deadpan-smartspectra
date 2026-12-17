import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { SetList } from '../src/game.js'
import { material, styles, reveals, asides, lines } from '../src/material.js'
import { cues } from '../src/cues.js'

const styleOf = id => Object.keys(styles).find(key => styles[key].jokes.includes(id))

// Perform a whole round for someone whose smile reaches likes[style].
function perform(likes, options) {
  const set = new SetList(options)
  const said = []
  for (let i=0;i<12;i++) {
    const cue = set.next()
    said.push(cue)
    if (cue.id) set.feel(likes[styleOf(cue.id)] ?? 0)
  }
  return { set, said }
}

test('he tries one joke from every style before deciding',()=>{
  const { said } = perform({})
  assert.deepEqual(said.slice(0,4).map(c => styleOf(c.id)).sort(),Object.keys(styles).sort())
  assert.ok(said.slice(0,4).every(c => c.part === 0))
  assert.equal(said[4].kind,'reveal')
})

test('the finale follows whichever style got closest',()=>{
  for (const style of Object.keys(styles)) {
    const { set, said } = perform({ bleak:.2, crime:.2, awkward:.2, nonsense:.2, [style]:.6 })
    assert.equal(set.taste.style,style)
    const first = said.slice(0,4).find(c => styleOf(c.id) === style)
    assert.equal(said[4].name,'reveal-'+first.id)
    assert.deepEqual([said[5].id,said[5].part],[first.id,2])
    assert.equal(said[6].part,0)
    assert.notEqual(said[6].id,first.id)
    assert.ok(said.slice(5).filter(c => c.id).every(c => styleOf(c.id) === style))
    assert.deepEqual(set.pair,[first.id,said[6].id])
  }
})

test('with no reaction he admits it and claims no weakness',()=>{
  const { set, said } = perform({ bleak:.04 },{ random:() => 0 })
  assert.equal(said[4].name,'reveal-none')
  assert.equal(set.taste,undefined)
  assert.equal(set.pair,undefined)
  assert.equal(set.unfinished,undefined)
})

test('a long grin beats a brief one, and follow-ups do not tip the scales',()=>{
  const set = new SetList()
  const first = set.next()
  set.feel(.2)
  set.nearMiss()
  assert.equal(set.next().part,1)
  set.feel(5)
  const second = set.next()
  for (let i=0;i<10;i++) set.feel(.05)
  assert.equal(set.taste.id,second.id)
  assert.equal(set.taste.rival,undefined)
  const third = set.next()
  set.feel(.45)
  assert.equal(set.taste.rival,styleOf(third.id))
  assert.ok(set.notes.find(n => n.style === styleOf(first.id)).peak < .4)
})

test('a near miss earns one follow-up, then he keeps testing',()=>{
  const set = new SetList()
  const first = set.next()
  set.nearMiss()
  set.nearMiss()
  assert.deepEqual([set.next()].map(c => [c.id,c.part]),[[first.id,1]])
  assert.equal(set.next().part,0)
})

test('a slow round still reaches the finale once something has landed',()=>{
  const set = new SetList()
  set.next()
  set.feel(.5)
  assert.equal(set.next(41_000).kind,'reveal')
  const quiet = new SetList()
  quiet.next()
  assert.equal(quiet.next(41_000).kind,'joke')
})

test('a rematch uses new jokes and pays off the one that was cut short',()=>{
  const seen = new Set()
  const first = new SetList({ seen })
  const opener = first.next()
  first.feel(.8)
  assert.equal(first.unfinished,opener.id)
  const rematch = new SetList({ seen, owed:first.unfinished })
  assert.notEqual(rematch.next().id,opener.id)
  const callback = rematch.next()
  assert.deepEqual([callback.id,callback.part],[opener.id,2])
})

test('rematches never run out of material',()=>{
  const seen = new Set()
  for (let i=0;i<12;i++) {
    const { said } = perform({ awkward:.5 },{ seen })
    const openers = said.filter(c => c.part === 0).map(c => c.id)
    assert.equal(new Set(openers).size,openers.length)
    assert.ok(said.every(c => c.kind === 'improv' || c.text))
  }
})

test('every joke has one style, and every line has a clip and phrase timings',()=>{
  const listed = Object.values(styles).flatMap(s => s.jokes)
  assert.deepEqual([...listed].sort(),Object.keys(material).sort())
  assert.ok(Object.values(material).every(parts => parts.length === 3))
  for (const key of Object.keys(reveals)) assert.ok(key in material || key in styles || key === 'none')
  for (const all of Object.values(asides)) assert.equal(all.length,2)
  for (const [name,text] of Object.entries(lines)) {
    assert.ok(existsSync(new URL('../voice/'+name+'.ogg',import.meta.url)),name)
    assert.equal(cues[name].starts[0],0)
    assert.equal(text.includes(' ... '),cues[name].punch > 0,name)
  }
})
