import { forwardPair } from './airpaths.js'
import { makeScene } from './scene.js'
import { fresh, sample, awake } from './simulation.js'
import { views, parts, labs, tasks, installed } from './atlas.js'
import { inspector, url } from './inspector.js'
import { markers } from './labels.js'
import { icon } from './icons.js'
const $ = (id) => document.getElementById(id)
for (const node of document.querySelectorAll('[data-i]')) node.outerHTML = icon(node.dataset.i)
$('home').href = url('#hangar')
$('refs').href = url('#resources')
$('rail').innerHTML = Object.entries(views)
  .filter(([id]) => id !== 'round')
  .map(
    ([id, v]) =>
      '<button data-view="' + id + '" title="' + v.name + '">' + icon(id) + '<span>' + v.short + '</span></button>',
  )
  .join('')
let sim = fresh('park'),
  model,
  dirty = true,
  paused = false,
  last = performance.now(),
  reading = sample(sim, 0),
  test = null
let state = { view: 'overview', id: null, layer: 0, dir: 'auto', amount: 0.74 }
let flags = { fair: false, vents: forwardPair, rightWindow: true, spinner: true, routes: true, labels: true, moving: false }
const set = (id, value) => {
  if ($(id).textContent !== value) $(id).textContent = value
}
const refresh = () => {
  dirty = true
}
const labels = markers($('stage'), $('pins'), $('lines'), $('legend'), choose)
const help = () => $('guide').showModal()
const panel = inspector($('side'), { visit, inspect, changed, layer, answer, again: practice, next, exit, help })
function status() {
  const { i, g, title } = reading
  set('status', paused ? 'Paused' : title)
  $('status').style.setProperty('--lamp', paused ? '#9daaba' : i.live ? '#72e4ce' : i.rot ? '#ffbf85' : '#9ebac9')
  set('rpm', String(Math.round(sim.rpm)))
  set('ff', g.ff.toFixed(1))
  set('oil', String(Math.round(g.oil)))
  set('volts', g.volts.toFixed(1))
  const stop = !!i.live || (i.rot && !sim.flight)
  set('run', stop ? 'Cut mixture' : i.wind ? 'Stop airflow' : 'Run engine')
  $('run').classList.toggle('stop', !!stop)
  $('run').title = stop
    ? 'Move mixture to idle cutoff'
    : i.wind
      ? 'Disable windmilling for this demonstration'
      : 'Load ground run and reset controls'
  panel.update(reading, paused)
}
function changed(relabel = false) {
  if (relabel) labels.build(state, test, flags)
  reading = sample(sim, 0)
  status()
  flags.moving = true
  refresh()
}
function frame(time) {
  if (!dirty && model.soft && time - last < 65) {
    requestAnimationFrame(frame)
    return
  }
  const dt = Math.min(0.23, Math.max(0, (time - last) * 0.001))
  last = time
  if (!paused && !document.hidden) {
    const wasAwake = awake(sim, reading.i, flags.routes, state.view)
    const prior = Math.round(sim.energy * 30)
    const angle = sim.flaps
    reading = sample(sim, dt)
    if (wasAwake || prior !== Math.round(sim.energy * 30) || reading.i.essential !== lastPower) dirty = true
    flags.moving ||= angle !== sim.flaps
    const flash = flashing(time)
    if (flash !== !!flags.flash) {
      flags.flash = flash
      dirty = true
    }
  }
  if (dirty) {
    dirty = false
    status()
    lastPower = reading.i.essential
    const anim = model.draw(sim, reading.i, reading.g, flags)
    if (anim) dirty = true
    flags.moving = false
    if (state.view === 'walk' && !test) {
      const side = model.side()
      if (side !== flags.side) {
        flags.side = side
        labels.build(state, test, flags)
      }
      for (const b of $('sides').children) b.setAttribute('aria-pressed', b.dataset.side === side)
    }
    labels.layout(model.project)
  }
  requestAnimationFrame(frame)
}
let lastPower = true
// One short flash of both strobes at a time. With reduced motion the tubes stay lit instead.
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const flashing = (time) => sim.strobe && !!reading.i.main && (calm.matches || time % 1300 < 95)
function setLayer() {
  for (const button of $('layers').children)
    button.setAttribute('aria-pressed', Number(button.dataset.layer) === state.layer)
  $('split').hidden = state.layer !== 3
  $('labels').setAttribute('aria-pressed', flags.labels || !!test)
  $('labels').disabled = !!test
  $('layers').querySelector('[data-layer="3"]').hidden = state.view === 'ventilation'
  $('layers').hidden = !!test || ['walk', 'round'].includes(state.view)
  $('sides').hidden = !!test || state.view !== 'walk' || !!state.id
  $('angle').value = state.dir
  model.arrange(state)
  labels.build(state, test, flags)
}
function layer(n) {
  state.layer = n
  setLayer()
  if (state.view === 'gear') flags.fair = n === 0
  if (state.id === 'cowl' && n === 2) return visit('engine')
  if (state.view === 'structure' && n === 3) model.fit(state.dir)
  changed()
}
function show(focus = true, animate = true) {
  document.body.classList.remove('wide')
  $('find').setAttribute('aria-pressed', !!test)
  $('find').querySelector('span').textContent = test ? 'End practice' : 'Find the part'
  for (const b of $('rail').children) b.setAttribute('aria-pressed', b.dataset.view === (state.view === 'round' ? 'walk' : state.view))
  const nav = $('rail').querySelector('[aria-pressed="true"]')
  if (nav) nav.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  panel.render(state, flags, sim, test)
  setLayer()
  if (focus) model.fit(state.dir, animate)
  changed()
}
function openPath(view, id = null, route = true, animate = true, dir = 'auto') {
  if (!model) return
  test = null
  const v = Object.hasOwn(views, view) ? view : 'overview'
  id = Object.hasOwn(parts, id) ? id : null
  // A part opened from a walk-around station leads back to that station.
  const round = v === 'round' ? id : id ? state.round : null
  state = { ...state, view: v, id, layer: parts[id]?.layer ?? views[v].layer, dir, round }
  if (v === 'gear') flags.fair = false
  if (v === 'overview') {
    flags.spinner = true
  }
  if (route && location.hash !== '#' + (id || v)) location.hash = id || v
  show(true, animate)
}
function visit(v) {
  const fromPart = v === 'walk' && state.view === 'walk' && !!state.id
  const previous = state.id
  if (fromPart) {
    const dir = ['stub', 'gasDrain', 'drainL', 'drainR'].includes(previous)
      ? 'below'
      : ['capL', 'capR', 'walkL', 'walkR', 'oilDoor'].includes(previous)
        ? 'top'
        : previous.endsWith('R') || previous === 'fixed'
          ? 'right'
          : 'left'
    openPath('walk', null, true, true, dir)
  } else openPath(v)
}
function inspect(id) {
  if (parts[id]) openPath(parts[id].view, id)
}
function choose(id, pin = false) {
  if (!parts[id]) return
  if (test) {
    if (test.ids.includes(id)) answer(id)
    return
  }
  if (state.view === 'overview' && pin) return visit(parts[id].view)
  if (id === state.id) {
    model.fit(state.dir)
    return
  }
  inspect(id)
}
function follow(animate = true) {
  const token = location.hash.slice(1)
  if (token === (state.id || state.view) && animate && !test) return
  const item = Object.hasOwn(parts, token) ? parts[token] : null
  openPath(item?.view || token, item?.id || null, false, animate)
}
function reset(mode) {
  sim = fresh(mode)
  $('preset').value = mode
  pause(false)
  if (mode === 'run' || mode === 'flight') sim.throttle = 0.76
  panel.render(state, flags, sim, test)
  changed()
}
function pause(value) {
  paused = value
  sim.start = false
  $('pause').innerHTML = icon(value ? 'play' : 'pause')
  $('pause').title = value ? 'Resume' : 'Pause'
  $('pause').setAttribute('aria-label', value ? 'Resume simulation' : 'Pause simulation')
  refresh()
}
function shuffle(a) {
  a = [...a]
  for (let j = a.length - 1; j > 0; j--) {
    const index = Math.floor(Math.random() * (j + 1))
    ;[a[j], a[index]] = [a[index], a[j]]
  }
  return a
}
function practice() {
  if (!model) return
  test = { order: shuffle(tasks), index: -1, history: [], score: 0 }
  next()
}
function next() {
  test.index++
  if (test.index >= tasks.length) {
    test.done = true
    panel.render(state, flags, sim, test)
    $('pins').replaceChildren()
    $('lines').replaceChildren()
    return
  }
  const [view, answer, question] = test.order[test.index]
  const ids = shuffle([
    answer,
    ...shuffle(views[view].pins.filter((k) => k !== answer && installed(k, flags))).slice(0, 3),
  ])
  Object.assign(test, { ids, answer, question, chosen: null })
  state = { ...state, view, id: null, layer: views[view].layer, dir: 'auto' }
  if (view === 'gear') flags.fair = false
  show()
}
function answer(id) {
  if (!test || test.chosen || test.done || !test.ids.includes(id)) return
  const ok = test.answer === id
  if (ok) test.score++
  test.chosen = id
  test.history.push({ answer: test.answer, ok })
  panel.render(state, flags, sim, test)
  labels.build(state, test, flags)
  refresh()
}
function exit() {
  test = null
  follow(false)
}
function results() {
  const q = $('query').value.toLowerCase().trim(),
    list = []
  for (const [k, v] of Object.entries(views))
    if ((v.name + ' ' + v.short).toLowerCase().includes(q))
      list.push('<button data-view="' + k + '">' + v.name + '<small>System</small></button>')
  for (const p of Object.values(parts))
    if ([p.short, p.name, p.text, p.ref, p.id].join(' ').toLowerCase().includes(q))
      list.push('<button data-part="' + p.id + '">' + p.name + '<small>' + views[p.view].short + '</small></button>')
  for (const [k, v] of Object.entries(labs))
    if (v.toLowerCase().includes(q))
      list.push('<a href="' + url('#lab/' + k) + '">' + v + '<small>Lab ↗</small></a>')
  $('results').innerHTML = list.join('') || '<p>No matches. Try an AMM section, part or system.</p>'
  $('results').scrollTop = 0
}
function search() {
  $('query').value = ''
  results()
  $('catalog').showModal()
  $('query').focus()
}
$('query').oninput = results
$('query').onkeydown = (e) => {
  if (e.key === 'Enter') $('results').firstElementChild?.click()
}
$('results').onclick = (e) => {
  const b = e.target.closest('button')
  if (!b) return
  $('catalog').close()
  if (b.dataset.view) visit(b.dataset.view)
  else inspect(b.dataset.part)
}
$('rail').onclick = (e) => {
  const b = e.target.closest('button')
  if (b) visit(b.dataset.view)
}
$('search').onclick = search
$('help').onclick = help
$('find').onclick = () => (test ? exit() : practice())
$('layers').onclick = (e) => {
  if (e.target.dataset.layer) layer(+e.target.dataset.layer)
}
$('labels').onclick = () => {
  flags.labels = !flags.labels
  $('labels').setAttribute('aria-pressed', flags.labels)
  changed(true)
}
$('amount').oninput = (e) => {
  state.amount = +e.target.value
  model.separate(state.amount)
  refresh()
}
$('sides').onclick = (e) => {
  if (!e.target.dataset.side) return
  $('angle').value = e.target.dataset.side
  $('angle').dispatchEvent(new Event('change'))
}
$('angle').onchange = (e) => {
  state.dir = e.target.value
  model.fit(state.dir)
}
$('fit').onclick = () => model.fit(state.dir)
$('plus').onclick = () => model.zoom(1.27)
$('minus').onclick = () => model.zoom(1 / 1.27)
$('wide').onclick = () => {
  const wide = document.body.classList.toggle('wide')
  $('wide').setAttribute('aria-label', wide ? 'Restore inspector' : 'Expand aircraft')
  $('wide').title = wide ? 'Restore inspector' : 'Expand aircraft'
}
$('pause').onclick = () => pause(!paused)
$('preset').onchange = (e) => reset(e.target.value)
$('run').onclick = () => {
  pause(false)
  if (reading.i.live || (reading.i.rot && !sim.flight)) sim.mix = 0
  else if (reading.i.wind) sim.wind = false
  else return reset('run')
  changed()
}
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || !model) return
  if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
    e.preventDefault()
    search()
    return
  }
  if (e.ctrlKey || e.metaKey || e.altKey || (/INPUT|SELECT/.test(e.target.tagName) && e.key !== 'Escape')) return
  if (e.key === 'Escape') {
    if (document.body.classList.contains('wide')) $('wide').click()
    else if (test) exit()
    else visit(state.id ? state.view : 'overview')
  }
  if (e.key.toLowerCase() === 'f') model.fit(state.dir)
  if (e.key === '+' || e.key === '=') model.zoom(1.27)
  if (e.key === '-') model.zoom(1 / 1.27)
})
document.addEventListener('visibilitychange', () => {
  last = performance.now()
  sim.start = false
  refresh()
})
window.addEventListener('blur', () => {
  sim.start = false
  refresh()
})
function failed(e) {
  console.error(e)
  $('loader').hidden = false
  $('loader').innerHTML =
    '<div>Unable to draw the aircraft. This view needs WebGL 2.<p>Reload in a browser with hardware acceleration enabled.</p><a href="' +
    url('#hangar') +
    '">Return to Hangar</a></div>'
}
$('model').addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  failed('WebGL context lost')
})
$('model').addEventListener('webglcontextrestored', () => location.reload())
makeScene($('model'), refresh, choose)
  .then((m) => {
    model = m
    window.addEventListener('hashchange', () => follow())
    follow(false)
    frame(performance.now())
    $('loader').hidden = true
  })
  .catch(failed)
