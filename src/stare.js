const TEMPTED = .5 // well into a smile, but still short of losing
const CALM = .25
const PATIENCE = 3500

// Milo stops talking when the player is about to crack. Their face decides how long the silence lasts.
export class Stare {
  active = false
  #tempted = 0
  #calm = 0
  #last
  #since
  #endedAt = -Infinity
  #count = 0

  // allowed is false while a pause would trample a punchline.
  update(time, level, allowed) {
    const dt = Math.min(Math.max(0, time - (this.#last ?? time)), 100)
    this.#last = time
    if (!this.active) {
      this.#tempted = level >= TEMPTED ? this.#tempted + dt : 0
      if (!allowed || this.#tempted < 150 || this.#count >= 3 || time - this.#endedAt < 10_000) return
      this.active = true
      this.#since = time
      this.#calm = 0
      this.#count++
      return 'start'
    }
    this.#calm = level < CALM ? this.#calm + dt : 0
    if (this.#calm >= 400) return this.#end(time, 'recovered')
    if (time - this.#since >= PATIENCE) return this.#end(time, 'waited')
  }

  #end(time, how) {
    this.cancel()
    this.#endedAt = time
    return how
  }

  cancel() {
    this.active = false
    this.#tempted = 0
  }
}
