const TURN = .2 // nose shift relative to eye span, away from the player's own resting pose
const COOLDOWN = 12_000
const FRESH = 1500 // a comeback later than this no longer looks like a reaction

const median = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]

// Notices what the player is doing and decides when Milo may call it out.
export class Heckler {
  look = 0 // where the player is looking, from Milo's side of the screen: -1 left, 1 right
  #poses = []
  #rest = 0
  #last
  #away = 0
  #talk = 0
  #blinks = []
  #blinkAt = -Infinity
  #want
  #saidAt = -Infinity
  #round = {}
  #variants

  // Variants persist across rematches so he does not repeat himself straight away.
  constructor(variants = {}) {
    this.#variants = variants
  }

  // Cameras rarely sit dead centre. Learn the resting pose during the sound check.
  settle(turn) {
    if (!Number.isFinite(turn)) return
    this.#poses.push(turn)
    this.#rest = median(this.#poses)
  }

  turned(turn) {
    return Number.isFinite(turn) && Math.abs(turn - this.#rest) >= TURN
  }

  watch({ time, turn, talking, blink }) {
    const dt = Math.min(Math.max(0, time - (this.#last ?? time)), 100)
    this.#last = time
    if (this.turned(turn)) {
      this.#away += dt
      // The camera image is not mirrored, so the player's right is the image's left.
      this.look = turn < this.#rest ? 1 : -1
    } else if (Number.isFinite(turn)) this.#away = 0
    this.#talk = talking ? this.#talk + dt : Math.max(0, this.#talk - 2 * dt)
    // One blink can arrive as several samples.
    if (blink) {
      if (time - this.#blinkAt > 200) this.#blinks.push(time)
      this.#blinkAt = time
    }
    this.#blinks = this.#blinks.filter(t => time - t < 3000)
    if (this.#away >= 600) this.notice('away', time)
    else if (this.#talk >= 700) this.notice('talk', time)
    else if (this.#blinks.length >= 5) this.notice('blink', time)
  }

  notice(kind, time) {
    this.#want = { kind, time }
  }

  // Leave some air after another kind of pause.
  rest(time) {
    this.#saidAt = time
  }

  // Call only when an interruption would not trample a punchline.
  take(time) {
    const want = this.#want
    if (!want || time - want.time > FRESH || time - this.#saidAt < COOLDOWN) return
    const said = Object.values(this.#round).reduce((a, b) => a + b, 0)
    if (said >= 3 || this.#round[want.kind] >= 2) return
    const i = this.#variants[want.kind] ?? 0
    this.#variants[want.kind] = (i + 1) % 2
    this.#round[want.kind] = (this.#round[want.kind] ?? 0) + 1
    this.#saidAt = time
    this.#want = undefined
    this.#blinks = []
    this.#talk = 0
    return { kind: want.kind, name: 'aside-' + want.kind + '-' + i }
  }
}
