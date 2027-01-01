import { views, parts, palette, installed } from './atlas.js'
import { tracks } from './airpaths.js'
export const colors = {
  collector: tracks.fresh,
  rollAir: tracks.fresh,
  panelAir: tracks.fresh,
  extraAir: tracks.extra,
  outflow: tracks.exit,
  heatAir: tracks.heat,
  ailL: palette.roll,
  ailR: palette.roll,
  elevator: palette.pitch,
  trim: palette.trim,
  flapR: palette.flaps,
  actuator: palette.flaps,
  rudder: palette.yaw,
}
const guides = {
  overview: ['Drag to orbit', 'Scroll to zoom', 'Select to inspect'],
  controls: Object.entries(palette).map(([s, c]) => [s[0].toUpperCase() + s.slice(1), c]),
  ventilation: [
    ['Fresh', tracks.fresh],
    ['Optional', tracks.extra],
    ['Heater duct', tracks.heat],
    ['Exit', tracks.exit],
  ],
  fuel: [
    ['Selected', '#ffb247'],
    ['Inactive', '#8195ab'],
    ['Delivery', '#fffbe1'],
  ],
  air: [
    ['Pitot', '#43efb9'],
    ['Static', '#57bdff'],
    ['Stall warning', '#ffb247'],
  ],
  avionics: [
    ['Heading', '#b6a0ff'],
    ['Air data', '#57bdff'],
    ['Engine', '#ffb247'],
    ['GIA', '#43efb9'],
    ['Antennas', '#ff8fb8'],
  ],
  power: [
    ['Source', '#ffb247'],
    ['Position', '#43efb9'],
    ['Panel & lamps', '#57bdff'],
  ],
}
export function markers(stage, pins, svg, legend, choose) {
  let items = [],
    active = false,
    quiz = false,
    separated = false,
    current,
    stamp = ''
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  const clone = (t, cls) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', t)
    if (cls) node.setAttribute('class', cls)
    svg.append(node)
    return node
  }
  function build(state, test, flags) {
    const { view, id, layer } = state
    current = state
    stamp = ''
    quiz = !!test
    active = quiz || flags.labels
    separated = layer === 3
    legend.innerHTML = ''
    if (
      !quiz &&
      (!id || view === 'fuel' || view === 'air') &&
      (view === 'ventilation' ? layer !== 0 : flags.routes || ['overview', 'controls'].includes(view))
    ) {
      const g = (guides[view] || []).filter((a) => view !== 'ventilation' || flags.vents || a[0] !== 'Optional')
      legend.innerHTML = g
        .map((a) =>
          Array.isArray(a)
            ? '<span><i style="--color:' + a[1] + '"></i>' + a[0] + '</span>'
            : '<span>' + a + '</span>',
        )
        .join('')
    }
    pins.replaceChildren()
    svg.replaceChildren()
    if (!active) return
    let ids = test ? test.ids : id ? parts[id].show || [id] : views[view].pins
    if (view === 'ventilation' && !test) ids = ids.filter((k) => installed(k, flags))
    if (view === 'walk' && !test) {
      if (!id)
        ids =
          {
            right: ['nacaR', 'stepR', 'dvR', 'fixed'],
            below: ['stepL', 'stepR', 'stub', 'drainL', 'drainR', 'gasDrain', 'marker', 'lband', 'com2'],
            top: ['walkL', 'walkR', 'oilDoor', 'capL', 'capR', 'gps', 'com1'],
            front: ['nacaL', 'nacaR', 'stepL', 'stepR', 'stripL', 'stripR'],
            rear: ['walkL', 'walkR', 'rudderTab'],
          }[flags.side] || ids
      ids = ids.filter((k) => installed(k, flags))
    }
    items = ids.map((k, n) => {
      const p = parts[k],
        b = document.createElement('button')
      let label = k === 'canopy' && view === 'cabin' ? 'Canopy' : p.short
      if (view === 'overview')
        label =
          {
            prop: 'Powerplant',
            canopy: 'Cockpit',
            wingL: 'Wing structure',
            gearL: 'Landing gear',
            rudder: 'Flight controls',
            tipR: 'Lighting',
            pitot: 'Air data',
          }[k] || label
      b.className = 'pin' + (quiz ? ' quiz' : '') + (k === id ? ' pick' : '')
      if ((view === 'controls' || view === 'ventilation') && !quiz)
        b.style.setProperty('--color', colors[k] || '#72e4ce')
      b.textContent = quiz ? String.fromCharCode(65 + n) : label
      b.setAttribute('aria-label', quiz ? 'Location ' + b.textContent : 'Inspect ' + label)
      if (quiz && test.chosen) b.classList.add(k === test.answer ? 'right' : k === test.chosen ? 'wrong' : 'neutral')
      b.addEventListener('click', () => choose(k, true))
      pins.append(b)
      const line = path.cloneNode(),
        dot = clone('circle'),
        ring = clone('circle', 'ring')
      svg.append(line)
      return { k, b, line, dot, ring }
    })
  }
  function layout(project) {
    if (!active) return
    const w = stage.clientWidth,
      h = stage.clientHeight,
      small = w < 540 || h < 440
    const top = (small ? 47 : 67) + (separated ? 34 : 0),
      bottom = h - (small ? 51 : 69) - (legend.children.length ? 21 : 0)
    const spots = items.map(({ k }) => project(k))
    const signature = [w, h, ...spots.flat().map(Math.round)].join()
    if (stamp === signature) return
    stamp = signature
    const boxes = [],
      leaders = []
    for (const [index, obj] of items.entries()) {
      const { b, line, dot, ring } = obj,
        [x, y] = spots[index]
      const hidden = x < 0 || x > w || y < 0 || y > h
      b.style.visibility = hidden ? 'hidden' : 'visible'
      for (const el of [line, dot, ring]) el.style.display = hidden ? 'none' : ''
      if (hidden) continue
      const u = b.offsetWidth / 2,
        v = b.offsetHeight / 2
      let cost = Infinity,
        best
      const home = { canopy: -1.57, prop: -2.65, tipR: -1.5, gearL: 1.95, pitot: 1.28, wingL: -0.99, rudder: -0.71 }
      const homeBias = current.view === 'overview' && current.dir === 'auto' ? home[obj.k] : undefined
      const bias = homeBias ?? Math.atan2(y - h / 2, x - w / 2)
      // Candidate positions around the projected anchor. Keep leaders off
      // controls, nearby anchors and already placed labels at any orientation.
      for (let j = 0; j < 24; j++)
        for (const radius of small ? [35, 56, 85, 117, 154] : [62, 90, 124, 166, 211, 265, 303]) {
          const a = (j * Math.PI) / 12,
            dx = Math.cos(a),
            dy = Math.sin(a)
          const l = Math.min(Math.max(u + 7, x + dx * (radius + u * 0.75)), w - u - 7)
          const t = Math.max(top + v, Math.min(bottom - v, y + dy * radius))
          const bx = Math.max(l - u, Math.min(x, l + u)),
            by = Math.max(t - v, Math.min(y, t + v))
          const len = Math.hypot(bx - x, by - y)
          let score =
            radius * 0.28 +
            Math.abs(len - (small ? 43 : 86)) * 0.51 -
            (homeBias == null ? 32 : 82) * Math.cos(a - bias) +
            5 * Math.abs(dx * dy)
          if (!small) {
            const middle = Math.hypot((l - w / 2) / (w * 0.28), (t - h / 2) / (h * 0.26))
            if (current.view === 'engine') score += Math.max(0, 1 - middle) * 210
            if (current.view === 'overview' && obj.k === 'canopy') score += Math.max(0, 1.12 - middle) * 128
            if (
              current.view === 'controls' &&
              Math.abs(l - x) > Math.abs(t - y) &&
              !['trim', 'rudder', 'elevator'].includes(obj.k)
            )
              score += 44
            if (current.id) score += Math.max(0, 1.03 - middle) * 204
            if (current.id === 'pfd' && t > h * 0.24 && t < h * 0.7 && l > w * 0.15 && l < w * 0.85) score += 240
          }
          if (len < 14) score += 700
          for (const [x0, y0] of spots) if (Math.abs(x0 - l) < u + 15 && Math.abs(y0 - t) < v + 12) score += 430
          for (const [X, Y, U, W] of boxes) {
            if (Math.abs(l - X) < u + U + 5 && Math.abs(t - Y) < v + W + 5) score += 4800
            for (const f of [0.35, 0.68, 0.93])
              if (Math.abs(X - (x + f * (bx - x))) < U + 2 && Math.abs(Y - (y + f * (by - y))) < W + 2) score += 300
          }
          for (const [x0, y0, x1, y1] of leaders) {
            const det = (bx - x) * (y1 - y0) - (by - y) * (x1 - x0)
            if (!det) continue
            const t0 = ((x0 - x) * (y1 - y0) - (y0 - y) * (x1 - x0)) / det
            const t1 = ((x0 - x) * (by - y) - (y0 - y) * (bx - x)) / det
            if (t0 > 0 && t0 < 1 && t1 > 0 && t1 < 1) score += 240
          }
          if (score < cost) {
            cost = score
            best = [l, t, bx, by]
          }
        }
      const [l, t, bx, by] = best
      boxes.push([l, t, u, v])
      leaders.push([x, y, bx, by])
      b.style.transform = 'translate(' + Math.round(l - u) + 'px,' + Math.round(t - v) + 'px)'
      line.setAttribute('d', 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + bx.toFixed(1) + ' ' + by.toFixed(1))
      for (const el of [ring, dot]) {
        el.setAttribute('cx', x)
        el.setAttribute('cy', y)
        el.setAttribute('r', el === dot ? 3.5 : small ? 6 : 7)
      }
    }
  }
  return { build, layout }
}
