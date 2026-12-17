import { styles, reveals, lines } from './material.js'

export const DURATION = 90_000
export const HOLD = 700
export const MAX_GAP = 400
// A grin shorter than this is more likely a twitch or a bad frame.
export const GRIN = 200
// A calibrated smile must rise this far above neutral, or webcam noise could pass for one.
export const MIN_SPAN = 30

// Use a median so a single incorrect frame cannot set a player's range.
const median = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]

export class Calibration {
  phase = 'neutral'
  // The mouth is moving but the expression score is not following.
  weak = false
  #samples = []
  #last
  #neutral
  #width
  #span
  #rest = []

  strength(value, width) {
    // Scale to this player's own smile, so repeating it always reaches the loss threshold.
    const expression = (value - this.#neutral) / this.#span
    const mouth = width && this.#width ? (width - this.#width) / this.#stretch : 0
    // Width can steer the show. Only sustained expression evidence can end it.
    return Math.max(0, Math.min(100, 100 * Math.max(expression, Math.min(.55, mouth * .65))))
  }
  #stretch = .095

  sample(time, value, width) {
    if (time <= this.#last) return
    if (time - this.#last > MAX_GAP) this.#samples = []
    this.#last = time
    const smile = this.phase === 'smile'
    const relaxed = this.phase === 'relax'
    const duration = relaxed ? 450 : smile ? 600 : 1200
    const flat = smile && value < this.#neutral + MIN_SPAN
    this.weak = Boolean(flat && this.#width && width - this.#width >= .045)
    if (flat || (relaxed && this.strength(value,width) >= 35)) {
      this.#samples = []
      return 0
    }
    this.#samples.push({ time, value, width })
    const progress = (time - this.#samples[0].time) / duration
    if (progress < 1 || this.#samples.length < 5) return progress
    const values = this.#samples.map(s => s.value)
    const widths = this.#samples.map(s => s.width).filter(Number.isFinite)
    const typical = widths.length >= 5 ? median(widths) : undefined
    // Faces settle differently after a smile, so learn from both ends of the sound check.
    if (!smile) this.#rest.push(...(relaxed ? this.#samples.slice(this.#samples.length >> 1) : this.#samples))
    this.#samples = []
    if (relaxed) {
      // This player's own resting wobble sets how big a grin has to be.
      const wobble = this.#rest.map(s => this.strength(s.value, s.width) / 100).sort((a, b) => a - b)
      const usual = wobble[Math.floor(wobble.length * .9)]
      this.thresholds.grin = Math.min(.45, Math.max(.25, usual + .15))
      this.phase = 'done'
    } else if (smile) {
      this.#span = median(values) - this.#neutral
      if (this.#width && typical) this.#stretch = Math.max(.085, typical - this.#width)
      this.thresholds = { enter:75, reset:55 }
      this.phase = 'relax'
    } else {
      this.#neutral = median(values)
      this.#width = typical
      this.phase = this.#neutral > 100 - MIN_SPAN ? 'retry' : 'smile'
    }
    return 0
  }
}

export class Round {
  elapsed = 0
  misses = 0
  held = 0
  outcome = null
  #last = null
  #strength = null
  #smiling = false
  #grin = 0
  #peak
  #tracedAt = -Infinity
  level = 0
  smiled = 0 // strength x seconds in the latest sample, zero below a real grin
  near = []
  trace = []

  constructor(thresholds) {
    this.thresholds = { grin: .25, ...thresholds }
  }

  interrupt() {
    this.#last = this.#strength = null
    this.#smiling = false
    this.#grin = this.level = this.smiled = 0
    this.#peak = undefined
    this.held = 0
  }

  // Only contiguous, timestamped samples buy time. A hold completed on the buzzer wins for the host.
  sample(time, value) {
    if (this.outcome || !Number.isFinite(time)) return
    if (!Number.isFinite(value) || value < 0 || value > 100) return this.interrupt()
    if (this.#last !== null && time <= this.#last) return
    if (this.#last !== null && time - this.#last > MAX_GAP) this.interrupt()
    const dt = Math.min(time - (this.#last ?? time), DURATION - this.elapsed)
    this.elapsed += dt
    this.#last = time
    // Time-based smoothing works across different webcam frame rates.
    const weight = 1 - Math.exp(-dt / 60)
    this.#strength = this.#strength === null ? value : this.#strength + weight * (value - this.#strength)
    this.level = this.#strength / 100
    // A small grin can influence the set without counting toward a loss.
    // It has to last long enough to see, and then recover, before it counts.
    const { grin } = this.thresholds
    const grinning = this.level >= grin
    this.smiled = grinning ? this.level * dt / 1000 : 0
    if (grinning) {
      this.#grin += dt
      if (!(this.#peak?.level >= this.level)) this.#peak = { at: this.elapsed, level: this.level }
    } else if (this.level < grin * .55) {
      if (this.#grin >= GRIN) {
        this.misses++
        this.near.push(this.#peak)
      }
      this.#grin = 0
      this.#peak = undefined
    }
    if (this.elapsed - this.#tracedAt >= 100) {
      this.trace.push({ at: this.elapsed, level: this.level })
      this.#tracedAt = this.elapsed
    }
    const wasSmiling = this.#smiling
    this.#smiling = this.#strength >= this.thresholds.enter && value > this.thresholds.reset
    if (wasSmiling && this.#smiling) this.held += dt
    if (!this.#smiling) this.held = 0
    if (this.held >= HOLD) this.outcome = 'smiled'
    else if (this.elapsed >= DURATION) this.outcome = 'survived'
  }
}

// Reactions add up strength x seconds. Anything below this is too slight to call a preference.
const READ = .06
// A style this close to the winner gets a mention.
const CLOSE = .75
// Start the finale by now even if a style is still untested.
const FINALE = 42_000

export const styleOf = id => Object.keys(styles).find(key => styles[key].jokes.includes(id))

// Try one joke per style, work out which came closest to a smile, then build the finale on it.
export class SetList {
  current
  #seen
  #random
  #owed
  #tests
  #plan
  #tag
  #reactions = {}
  #paidOff = new Set()

  // seen is shared between rematches. owed is a joke whose callback the last round never reached.
  constructor({ seen = new Set(), owed, random = Math.random } = {}) {
    this.#seen = seen
    this.#owed = owed
    this.#random = random
    this.#tests = Object.keys(styles)
  }

  // Add up the reaction to each opener. Follow-ups are skipped so every style gets the same chance.
  feel(amount) {
    const { id, part } = this.current
    if (part === 0) this.#reactions[id] = (this.#reactions[id] ?? 0) + amount
  }

  // A near miss while he is still learning earns an immediate follow-up.
  nearMiss() {
    if (!this.#plan && this.current?.part === 0) this.#tag = this.current.id
  }

  // What the readings support so far. Undefined when nothing registered.
  get taste() {
    const ranked = Object.entries(this.#reactions).sort((a, b) => b[1] - a[1])
    if (!(ranked[0]?.[1] >= READ)) return
    const style = styleOf(ranked[0][0])
    const second = ranked.find(([id]) => styleOf(id) !== style)
    return { id: ranked[0][0], style, rival: second?.[1] >= CLOSE * ranked[0][1] ? styleOf(second[0]) : undefined }
  }

  // Bars share one scale, so a small reaction never looks like a big one.
  get notes() {
    const full = Math.max(.7, ...Object.values(this.#reactions))
    return Object.keys(styles).map(style => {
      const all = styles[style].jokes.filter(id => id in this.#reactions).map(id => this.#reactions[id] / full)
      return { style, name: styles[style].name, peak: all.length ? Math.max(...all) : undefined }
    })
  }

  get unfinished() {
    const id = this.taste?.id
    return this.#paidOff.has(id) ? undefined : id
  }

  #fresh(style) {
    const { jokes } = styles[style]
    let id = jokes.find(joke => !this.#seen.has(joke))
    if (!id) {
      for (const joke of jokes) if (!(joke in this.#reactions)) this.#seen.delete(joke)
      id = jokes.find(joke => !this.#seen.has(joke)) ?? jokes[0]
    }
    this.#seen.add(id)
    return id
  }

  #decide() {
    const read = this.taste
    const style = read?.style ?? Object.keys(styles)[Math.floor(this.#random() * 4)]
    const next = this.#fresh(style)
    const later = this.#fresh(style)
    // The manager's line links the joke that landed with the one that followed it.
    this.pair = read && [read.id, next]
    this.#plan = [
      ['reveal', read ? (read.id in reveals ? read.id : style) : 'none'],
      ...(read ? [[read.id, 2]] : []),
      [next, 0], [next, 1],
      ...(read ? [['improv']] : []),
      [later, 0], [next, 2], [later, 1], [later, 2]
    ]
  }

  #cue(id, part) {
    if (id === 'improv') return { kind: 'improv' }
    if (id === 'reveal') return { kind: 'reveal', name: 'reveal-' + part, text: lines['reveal-' + part] }
    if (part === 2) this.#paidOff.add(id)
    const name = id + '-' + part
    return { kind: 'joke', id, part, name, text: lines[name] }
  }

  next(left = Infinity) {
    let pick
    if (this.#tag) {
      pick = [this.#tag, 1]
      this.#tag = undefined
    } else if (this.#owed && this.current) {
      pick = [this.#owed, 2]
      this.#owed = undefined
    } else if (this.#tests.length && !(left < FINALE && this.taste)) {
      pick = [this.#fresh(this.#tests.shift()), 0]
    } else {
      if (!this.#plan) this.#decide()
      pick = this.#plan.shift() ?? [this.#fresh(Object.keys(styles)[Math.floor(this.#random() * 4)]), 0]
    }
    return this.current = this.#cue(...pick)
  }
}
