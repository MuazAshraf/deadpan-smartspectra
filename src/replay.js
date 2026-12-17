// The player's smile signal across the round, with each line Milo said underneath it.
const W = 600, H = 150, TOP = 22, BASE = 136
const SVG = 'http://www.w3.org/2000/svg'
const clock = ms => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0')

export function drawReplay(svg, readout, { trace, acts, near, end, loseAt, lost }) {
  const x = at => W * at / Math.max(1, end)
  const y = level => BASE - (BASE - TOP) * Math.min(1, level)
  const add = (tag, attributes, text) => {
    const el = svg.appendChild(document.createElementNS(SVG, tag))
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value)
    if (text) el.textContent = text
    return el
  }
  svg.replaceChildren()
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  const bands = acts.map((act, i) => {
    const until = acts[i + 1]?.at ?? end
    return add('rect', { x: x(act.at), y: TOP, width: Math.max(0, x(until) - x(act.at) - 2), height: BASE - TOP, class: 'band' })
  })
  add('line', { x1: 0, x2: W, y1: BASE, y2: BASE, class: 'base' })
  add('line', { x1: 0, x2: W, y1: y(loseAt), y2: y(loseAt), class: 'limit' })
  add('text', { x: 0, y: TOP - 8 }, 'Dashed line: hold above this for 0.7 s and you lose')
  add('polyline', { points: trace.map(p => x(p.at).toFixed(1) + ',' + y(p.level).toFixed(1)).join(' '), class: 'signal' })
  for (const p of near) add('circle', { cx: x(p.at), cy: y(p.level), r: 5, class: 'near' })
  const last = trace.at(-1)
  if (lost && last) add('circle', { cx: Math.min(W - 8, x(last.at)), cy: y(last.level), r: 7, class: 'lost' })
  const cross = add('line', { y1: TOP, y2: BASE, class: 'cross' })

  function show(at) {
    const i = Math.max(0, acts.findLastIndex(act => act.at <= at))
    const point = trace.reduce((a, b) => Math.abs(b.at - at) < Math.abs(a.at - at) ? b : a, trace[0])
    if (!acts[i] || !point) return i
    bands.forEach((band, n) => band.classList.toggle('on', n === i))
    cross.setAttribute('x1', x(at))
    cross.setAttribute('x2', x(at))
    const heading = document.createElement('b')
    heading.textContent = [clock(at), acts[i].label, Math.round(100 * point.level) + '% of your smile'].filter(Boolean).join('  ·  ')
    readout.replaceChildren(heading, '“' + acts[i].text.replace(' ... ', ' ') + '”')
    return i
  }

  // Open on the moment that mattered most.
  const peak = near.reduce((a, b) => b.level > (a?.level ?? 0) ? b : a, undefined)
  let current = show(lost ? end : peak?.at ?? 0)
  svg.onpointermove = event => {
    const box = svg.getBoundingClientRect()
    current = show(Math.min(end, Math.max(0, end * (event.clientX - box.left) / box.width)))
  }
  svg.onkeydown = event => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step) return
    event.preventDefault()
    current = Math.min(acts.length - 1, Math.max(0, current + step))
    // Land on the strongest moment of that line.
    const from = acts[current].at, to = acts[current + 1]?.at ?? end
    const best = trace.filter(p => p.at >= from && p.at < to).reduce((a, b) => b.level > a.level ? b : a, { at: from, level: 0 })
    show(best.at)
  }
}
