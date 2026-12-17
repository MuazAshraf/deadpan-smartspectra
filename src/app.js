import { DURATION, HOLD, MAX_GAP, Round, SetList, Calibration, styleOf } from './game.js'
import { Heckler } from './heckler.js'
import { Stare } from './stare.js'
import { drawReplay } from './replay.js'
import { asides, lines, styles } from './material.js'
import { cues } from './cues.js'
import { buildStage } from './milo.js'

const $ = id => document.getElementById(id)
const audio = $('voice')
const asideAudio = $('aside')
const dialog = $('dialog')
const context = new AudioContext()
const analyser = context.createAnalyser()
analyser.fftSize = 512
const wave = new Float32Array(analyser.fftSize)
const volume = context.createGain()
// Jokes have their own fade, so an interruption stops one without a click.
const fade = context.createGain()
context.createMediaElementSource(audio).connect(fade).connect(analyser).connect(volume).connect(context.destination)
context.createMediaElementSource(asideAudio).connect(analyser)
let draw = () => {}
try {
  draw = buildStage($('milo'))
} catch (error) {
  console.warn('3D unavailable. Continuing with captions and audio.', error)
}

let screen, live, round, set, cue, calibration, heckler, aside, smile, lostAt
let seen = new Set(), variants = {}, owed
let stare, acts, readings, said = 0
let paused, tracking, pressed, lastFrame, recoveredAt, nextAt, gestureAt
let tapUntil = 0, setupDeadline
let improv = false, draft, clip

function view(id) {
  screen = id
  for (const panel of document.querySelectorAll('main section')) panel.hidden = panel.id !== id
  $('guide').hidden = id !== 'lobby'
  $('improv').hidden = id !== 'lobby'
  $('exit').hidden = id !== 'show'
  if (id !== 'lobby') $(id).querySelector('button').focus({ preventScroll:true })
}

function ask(title, message, action, confirm) {
  $('title').textContent = title
  $('message').textContent = message
  $('accept').textContent = action
  $('dismiss').hidden = !confirm
  dialog.returnValue = ''
  dialog.onclose = () => { if (dialog.returnValue === 'yes') confirm?.() }
  dialog.showModal()
}

function clearClip() {
  if (clip) URL.revokeObjectURL(clip)
  clip = null
  $('speaker').hidden = true
}

function stop() {
  if (live || draft) window.sensor?.stop()
  draft = null
  clearClip()
  live = pressed = false
  calibration = null
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
  dropAside()
  round?.interrupt()
}

function home() {
  stop()
  seen = new Set()
  variants = {}
  owed = undefined
  round = set = cue = null
  view('lobby')
}

function fail(message) {
  home()
  ask('Show on hold', message, 'Got it')
}

function requestLive() {
  ask('Play with camera?', 'SmartSpectra uses your default camera on this device to read your smile, blinks, mouth movement and which way your head is turned. Milo reacts to all of them. Only a held smile of 0.7 seconds ends your game. This is a game, not an assessment of how you feel.\n\nNo microphone or recording. Camera frames and scores stay here. Presage checks your API key online. Optional SDK telemetry is off. Exit anytime to stop the camera.', 'Allow & start', async () => {
    if (!window.sensor) return fail('Open the desktop app for camera play.')
    live = true
    calibration = new Calibration()
    heckler = new Heckler(variants)
    paused = tracking = false
    lastFrame = performance.now()
    setupDeadline = lastFrame + 45000
    $('instruction').textContent = 'Relax your face'
    $('hint').textContent = 'Starting camera… Face the light and look straight ahead.'
    $('progress').value = 0
    view('setup')
    const error = await window.sensor.start().catch(() => 'Unable to start the camera. Try practice instead.')
    if (live && error) fail(error)
  })
}

const prompts = {
  neutral: ['Relax your face', 'Face the light. Keep a neutral expression for a second.'],
  smile: ['Give us a smile', 'Watch the bar. Hold a natural smile until it fills.'],
  weak: ['Give us a smile', 'Your smile isn’t reading clearly yet. Face the light and smile a little bigger.'],
  relax: ['Straight face', 'Relax your face to start the clock.']
}
function soundCheck(time, value, width, turn) {
  if (calibration.phase === 'neutral') heckler.settle(turn)
  const progress = calibration.sample(time, value, width)
  if (progress === undefined) return
  $('progress').value = progress
  if (calibration.phase === 'retry') return fail('Your resting reading was already high. Relax your mouth and try again.')
  if (calibration.phase === 'done') return start(calibration.thresholds)
  const [title, hint] = prompts[calibration.weak ? 'weak' : calibration.phase]
  if ($('instruction').textContent !== title) $('instruction').textContent = title
  if ($('hint').textContent !== hint) $('hint').textContent = hint
}

function start(thresholds = { enter:65, reset:35 }) {
  round = new Round(thresholds)
  set = new SetList({ seen, owed })
  if (!live) heckler = new Heckler(variants)
  stare = new Stare()
  acts = []
  readings = []
  smile = lostAt = null
  paused = tracking = pressed = false
  tapUntil = 0
  gestureAt = -Infinity
  $('mode').textContent = live ? 'Live  /  Camera on' : 'Practice  /  Camera off'
  $('controls').textContent = live ? 'A sustained smile of 0.7 seconds ends the round.' : 'Tap S: near miss · Hold S: smile · A: look away · T: talk · B: blink'
  $('pause').textContent = 'Pause'
  $('feedback').textContent = 'Keep a straight face'
  $('time').textContent = '1:30'
  $('meter').style.transform = 'scaleX(0)'
  takeNotes()
  view('show')
  context.resume()
  perform()
}

// Split a scripted beat so the caption never gives away the punchline.
function script(name) {
  const [setup, punch] = lines[name].split(' ... ')
  return { setup, punch, beat: cues[name].punch }
}

function perform() {
  clearClip()
  cue = set.next(DURATION - round.elapsed)
  if (cue.kind === 'improv') {
    if (draft?.line) {
      clip = URL.createObjectURL(new Blob([draft.line.bytes], { type: 'audio/mpeg' }))
      $('speaker').hidden = false
      cue.text = draft.line.text
    } else cue = set.next(DURATION - round.elapsed)
  }
  if (cue.name) Object.assign(cue, script(cue.name))
  if (cue.kind === 'reveal' && set.pair && improv && !draft) requestImprov(set.pair)
  if (cue.part || cue.kind === 'reveal') gestureAt = performance.now()
  cue.startedAt = round.elapsed
  acts.push({ at: round.elapsed, text: cue.text, label: cue.id ? styles[styleOf(cue.id)].name : cue.kind === 'improv' ? 'Club manager' : '' })
  $('caption').textContent = cue.setup || cue.text
  nextAt = Infinity
  fade.gain.value = 1
  audio.src = clip || 'voice/' + cue.name + '.ogg'
  playVoice()
}

function requestImprov(pair) {
  const current = draft = {}
  window.sensor.improv(...pair).then(line => {
    if (draft === current) current.line = line
  }).catch(() => {})
}

// Carry on from the start of the phrase he was in, not from the middle of a word.
function pickUp() {
  fade.gain.cancelScheduledValues(0)
  fade.gain.value = 1
  if (Number.isFinite(nextAt)) {
    nextAt = round.elapsed + 300
    return
  }
  $('caption').textContent = cue.setup || cue.text
  if (cue.name) audio.currentTime = cues[cue.name].starts.findLast(t => t <= audio.currentTime) ?? 0
  playVoice()
}

// The house lights dip while he waits in silence.
function setAside(next) {
  aside = next
  document.body.classList.toggle('hush', Boolean(next && !next.name))
}

function dropAside() {
  setAside(null)
  stare?.cancel()
  asideAudio.pause()
}

// Between jokes or before the last phrase of one. Never over a punchline or a reveal.
function canPause() {
  if (aside || cue.kind !== 'joke' || DURATION - round.elapsed < 8000) return false
  if (Number.isFinite(nextAt)) return true
  const { starts, punch } = cues[cue.name]
  return audio.currentTime > 1 && audio.currentTime < (punch ?? starts.at(-1)) - .5
}

function hold(next) {
  setAside({ ...next, at: performance.now() })
  fade.gain.setTargetAtTime(0, context.currentTime, .015)
  setTimeout(() => { if (aside) audio.pause() }, 70)
  return aside
}

function interrupt(line) {
  const current = hold({ ...line, ...script(line.name), look: line.kind === 'away' ? heckler.look : 0 })
  acts.push({ at: round.elapsed, text: lines[line.name], label: 'Interruption' })
  $('caption').textContent = aside.setup
  asideAudio.src = 'voice/' + aside.name + '.ogg'
  asideAudio.play().catch(error => {
    if (aside !== current || error.name === 'AbortError') return
    dropAside()
    pickUp()
  })
}
asideAudio.onended = () => {
  if (screen !== 'show' || !aside?.name) return
  setAside(null)
  acts.push({ ...acts.findLast(act => act.label !== 'Interruption'), at: round.elapsed })
  if (!tracking && !paused) pickUp()
}

// Stop and wait. The player's face decides when he speaks again.
function silence() {
  hold({ kind: 'stare' })
  $('caption').textContent = '…'
  $('feedback').textContent = 'He’s waiting'
}

function breakSilence(kind, time) {
  heckler.rest(time)
  interrupt({ kind, name: 'aside-' + kind + '-' + said++ % asides[kind].length })
}

// What the readings say so far, one bar per style of joke.
let shown
function takeNotes() {
  const state = JSON.stringify([set.notes, set.taste])
  if (state === shown) return
  shown = state
  $('notes').replaceChildren(...set.notes.map(({ style, name, peak }) => {
    const row = document.createElement('div')
    const bar = document.createElement('i')
    bar.style.setProperty('--level', peak ?? 0)
    row.className = peak === undefined ? 'untested' : set.taste?.style === style ? 'best' : ''
    row.append(name, bar)
    return row
  }))
}

function playVoice() {
  audio.play().catch(error => {
    if (screen === 'show' && error.name !== 'AbortError') {
      if (clip) {
        // The generated line would not play. Move on to local material.
        return perform()
      }
      // A missing clip still gets a readable caption and a reaction window.
      $('caption').textContent = cue.text
      nextAt = round.elapsed + Math.max(3400, cue.text.length * 65)
    }
  })
}
audio.onended = () => { if (screen === 'show') nextAt = round.elapsed + 850 }

function finish() {
  const win = round.outcome === 'survived'
  const wasLive = live
  const mode = wasLive ? 'Live' : 'Practice'
  const taste = set.taste
  owed = set.unfinished
  const silent = aside && !aside.name
  stop()
  $('summary').textContent = mode + '  /  ' + (round.elapsed / 1000).toFixed(1) + ' seconds'
  $('verdict').textContent = win ? 'Stone cold.' : 'Milo got you.'
  const misses = round.misses + (round.misses === 1 ? ' near miss' : ' near misses')
  $('detail').textContent = misses + (win ? '. You held out to the last line.' :
    '. ' + (silent ? 'You cracked in the silence.' : crack()) + (wasLive ? '' : ' Simulated.'))
  $('weakness').textContent = taste ? styles[taste.style].name : 'None found'
  $('rival').textContent = taste?.rival ? styles[taste.rival].name + ' came close' : ''
  $('copy').hidden = !wasLive
  $('copy').textContent = 'Copy readings'
  $('again').onclick = wasLive ? requestLive : () => start()
  view('result')
  drawReplay($('replay'), $('moment'), {
    trace: round.trace, acts, near: round.near, end: round.elapsed, loseAt: round.thresholds.enter / 100, lost: !win
  })
}

// Describe the moment the losing smile began.
function crack() {
  const caught = { away: 'looking away', talk: 'talking', blink: 'blinking', back: 'sneaking back in' }
  if (caught[smile.aside?.kind]) return 'You cracked when he caught you ' + caught[smile.aside.kind] + '.'
  if (cue.kind !== 'joke' || !cue.punch) return 'You held a smile for 0.7 seconds.'
  if (cue.landedAt === undefined || smile.at < cue.landedAt) return 'You cracked before the punchline.'
  return 'You cracked ' + ((smile.at - cue.landedAt) / 1000).toFixed(1) + ' seconds into the punchline.'
}

function score(time, value) {
  const before = round.misses
  const held = round.held
  round.sample(time, value)
  if (!held && round.held) smile = { at: round.elapsed - round.held, aside }
  // Ignore the first moments, when a smile still belongs to the previous line.
  if ((!aside || stare.active) && cue.kind === 'joke' && round.elapsed - cue.startedAt > 600) {
    set.feel(round.smiled)
    takeNotes()
  }
  if (round.outcome) return finish()
  if (before !== round.misses) {
    if (!aside || stare.active) set.nearMiss()
    gestureAt = performance.now()
  }
  const left = Math.ceil((DURATION - round.elapsed)/1000)
  const display = Math.floor(left/60) + ':' + String(left%60).padStart(2,'0')
  if ($('time').textContent !== display) $('time').textContent = display
  $('meter').style.transform = 'scaleX(' + round.level + ')'
  $('meter').style.background = round.held ? '#ff704d' : 'var(--gold)'
  let feedback = round.misses ? 'Near misses  ·  ' + round.misses : 'Keep a straight face'
  if (performance.now()-gestureAt < 1200 && !cue.part) feedback = 'Close one!'
  if (round.held) feedback = (live ? 'Smile' : 'Simulated smile') + ' · ' + Math.floor(100*round.held/HOLD) + '% of hold'
  else if (stare.active) feedback = 'He’s waiting'
  if ($('feedback').textContent !== feedback) $('feedback').textContent = feedback
  const beat = stare.update(time, round.level, canPause())
  if (beat === 'start') return silence()
  if (beat) return breakSilence(beat, time)
  if (canPause() && !round.held) {
    const line = heckler.take(time)
    if (line) return interrupt(line)
  }
  if (!aside && round.elapsed >= nextAt && !round.held) perform()
}

function suspend(hint) {
  if (screen === 'setup') {
    $('progress').value = 0
    $('hint').textContent = hint
  } else if (screen === 'show' && !paused) {
    $('meter').style.transform = 'scaleX(0)'
    if (!tracking) lostAt = performance.now()
    tracking = true
    recoveredAt = null
    round.interrupt()
    // Turning away can cost the camera its view for a moment. Let him finish saying so.
    if (!aside) audio.pause()
    $('feedback').textContent = 'Paused · ' + hint
  }
}

window.sensor?.listen(({ error, time, value, width, hint, ...tells }) => {
  if (!live) return
  if (error) return fail(error)
  if (hint) return suspend(hint)
  const now = performance.now()
  if (now - lastFrame > MAX_GAP) suspend('Finding your face…')
  lastFrame = now
  if (screen === 'setup') return soundCheck(time, value, width, tells.turn)
  if (paused) return
  if (tracking) {
    recoveredAt ??= now
    if (now - recoveredAt < 500) return
    tracking = false
    // Someone who vanished mid-joke gets a welcome before he carries on.
    if (!aside && now - lostAt > 1500 && cue.kind === 'joke') {
      heckler.notice('back', time)
      const line = heckler.take(time)
      if (line) return interrupt(line)
    }
    if (!aside) pickUp()
  }
  heckler.watch({ time, ...tells })
  // A turned head or a talking mouth changes its width without a smile.
  const strength = calibration.strength(value, heckler.turned(tells.turn) || tells.talking ? undefined : width)
  readings.push([Math.round(round.elapsed), Math.round(strength), value, width, tells.turn, tells.talking, tells.blink])
  score(time, strength)
})

function pause() {
  paused = !paused
  pressed = false
  round.interrupt()
  $('pause').textContent = paused ? 'Resume' : 'Pause'
  if (paused) {
    audio.pause()
    dropAside()
    $('feedback').textContent = live ? 'Paused · Camera on. Exit to stop.' : 'Paused'
  } else if (live) suspend('Finding your face…')
  else pickUp()
}

$('play').onclick = requestLive
$('improv').onclick = () => {
  function toggle() {
    improv = !improv
    $('improv').setAttribute('aria-pressed', String(improv))
    $('improv').textContent = improv ? 'AI improv · On' : 'AI improv · Off'
  }
  if (improv) return toggle()
  ask('Invite the manager?', 'Once per round, after Milo works out your taste, the club manager can add a new spoken joke. OpenAI receives two of Milo’s scripted jokes and generates text and synthetic speech. Which jokes are sent can reveal what got a reaction. No video, audio from you, or scores are sent.\n\nUses your OpenAI API account and may incur charges. If unavailable, Milo carries on with his own jokes. Applies to live and practice until switched off.', 'Enable improv', toggle)
}
$('practice').onclick = () => start()
$('home').onclick = $('cancel').onclick = $('exit').onclick = home
$('pause').onclick = pause
// Numbers only, and only when asked. Useful for tuning a round that felt wrong.
$('copy').onclick = () => {
  const text = document.createElement('textarea')
  text.value = JSON.stringify({ thresholds: round.thresholds, near: round.near, columns: ['ms', 'strength', 'happy', 'width', 'turn', 'talking', 'blink'],
    readings: readings.filter((_, i) => i % 3 === 0).map(row => row.map(v => typeof v === 'number' ? +v.toFixed(3) : v ? 1 : 0)) })
  $('result').append(text)
  text.select()
  $('copy').textContent = document.execCommand('copy') ? 'Copied' : 'Copy failed'
  text.remove()
}
$('guide').onclick = () => ask('How to play', 'Keep a straight face for 90 seconds. A smile held for 0.7 seconds ends the round. Get close and Milo stops to stare until you recover. He remembers which joke did it.\n\nHe tries four styles of joke, finds the one that gets to you, and builds his finale from it. Look away, talk or blink too much and he’ll mention it.\n\nPlay live to calibrate your camera. Practice uses only your keyboard. Tap S for a near miss or hold it to smile. A looks away, T talks and B blinks.\n\nPress P to pause and Esc to leave the round.', 'Got it')
$('sound').onclick = () => {
  const muted = $('sound').classList.toggle('muted')
  volume.gain.value = muted ? 0 : 1
  $('sound').setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound')
}

window.onkeydown = event => {
  if (event.repeat || dialog.open || event.altKey || event.metaKey || event.ctrlKey) return
  if (event.key === 'Escape') return home()
  if (screen !== 'show') return
  if (event.code === 'KeyP') pause()
  if (event.code === 'KeyS' && !paused && !live) {
    pressed = true
    tapUntil = performance.now() + 230
  }
  const tell = { KeyA: 'away', KeyT: 'talk', KeyB: 'blink' }[event.code]
  if (tell && !paused && !live) {
    heckler.look = 1
    heckler.notice(tell, performance.now())
  }
}
window.onkeyup = event => { if (event.code === 'KeyS') pressed = false }
window.onblur = () => {
  if (live) return home()
  if (screen === 'show' && !paused) pause()
}
function animate(now) {
  if (screen === 'show' && !live && !paused) score(now, pressed || now < tapUntil ? 100 : 0)
  if (live && !paused && now - lastFrame > MAX_GAP && !tracking && screen === 'show') suspend('Check camera framing.')
  if (screen === 'setup' && now - lastFrame > 20000) fail('No reliable readings for 20 seconds. Check framing and lighting, then retry.')
  if (screen === 'setup' && now > setupDeadline) fail('Calibration timed out. Try front lighting and a clear smile, or choose Practice.')
  let strength = 0
  const speaker = aside ? asideAudio : audio
  if (!speaker.paused) {
    const line = aside ?? cue
    if (line?.punch && speaker.currentTime >= line.beat) {
      line.landedAt ??= round.elapsed
      if ($('caption').textContent !== line.punch) $('caption').textContent = line.punch
    }
    analyser.getFloatTimeDomainData(wave)
    for (const v of wave) strength += v*v
  }
  const gesture = screen === 'show' ? Math.max(0, 1-(now-gestureAt)/1250) : 0
  draw(now, clip ? 0 : Math.min(1, 10*Math.sqrt(strength / wave.length)), gesture, round?.outcome, aside ? aside.name ? 1 : 2 : 0, aside && now - aside.at < 1000 ? aside.look : 0)
  requestAnimationFrame(animate)
}
view('lobby')
requestAnimationFrame(animate)
