// Run from labs with node explorer/test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { airframe } from './airframe.mjs'
import { rig } from '../aircraft/web/motion.js'
import { views, labs, parts, tasks } from './atlas.js'
import { sample, start, fresh, awake, flapStops } from './simulation.js'
const run = (s, time = 4) => {
  for (let i = 0; i < time * 60; i++) sample(s, 1 / 60)
  return sample(s, 0)
}
test('Every bookmark, manual section, practice location and lab address resolves', async () => {
  const source = await readFile('../public/app.js', 'utf8')
  const systems = source.split('const systems=[')[1].split('].map(')[0]
  const ids = Array.from(systems.matchAll(/^ \['(\w+)'/gm), (m) => m[1])
  assert.deepEqual(ids.sort(), Object.keys(labs).sort())
  const rev = [...source.match(/const installation=\{([^}]+)\}/)[1].matchAll(/(\w+):'(\w+)'/g)]
  assert.deepEqual(rev.map((m) => m[1]).sort(), ids)
  for (const [, k, id] of rev) assert(parts[id] || views[id], k)
  const map = source.split('const views={')[1].split('\n}\n')[0]
  const used = new Set()
  const link = (s) => {
    const [k, v] = s.split('/')
    assert(labs[k], k)
    assert(
      map.split('\n').some((row) => row.startsWith(' ' + k + ':{') && row.includes(v + ":'")),
      s,
    )
    used.add(k)
  }
  for (const [k, v] of Object.entries(views)) {
    assert(!parts[k])
    for (const id of v.pins) assert(parts[id], id)
    v.labs.forEach(link)
  }
  for (const p of Object.values(parts)) {
    assert(views[p.view])
    assert(p.span > 0 && p.point.length === 3 && p.eye.length === 3)
    assert.match(p.ref, /\d\d-\d\d/)
    link(p.lab)
  }
  assert.equal(used.size, ids.length)
  assert.equal(tasks.length, 12)
  assert.equal(new Set(tasks.map((t) => t[1])).size, tasks.length)
  for (const [k, id, q] of tasks) {
    assert(views[k].pins.length >= 4 && views[k].pins.includes(id), id)
    assert(q.length > 28)
  }
})
test('Side conventions and instrument locations', () => {
  for (const base of ['ail', 'tank', 'tip', 'wing', 'leaf', 'gear', 'spar']) {
    const a = parts[base + 'L'].point,
      b = parts[base + 'R'].point
    assert(a[0] < 0 && a[0] === -b[0])
  }
  assert(parts.pitot.point[0] < parts.stall.point[0] && parts.stall.point[0] < 0)
  assert(parts.gmu.point[0] > 4 && parts.battery.point[0] > 0)
  assert(parts.actuator.point[0] < 0)
  assert(parts.ahrs.point[2] > parts.seats.point[2])
  assert(parts.adc.point[2] < parts.seats.point[2])
})
test('Repacked model retains access, selector and surface control channels without old assemblies', async () => {
  const binary = await airframe()
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(binary.buffer, '')
  const motion = rig(gltf, JSON.parse(await readFile('aircraft/assets/channels.json', 'utf8')))
  let meshes = 0
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return
    meshes++
    let n = o
    while (n && !n.userData.layer) n = n.parent
    const layer = parseInt(n.userData.layer)
    assert(layer >= 10 && layer < 22)
  })
  assert(meshes > 120)
  const q = (name) => gltf.scene.getObjectByName(name).quaternion.clone()
  const targets = {
    canopy: 'Forward_canopy',
    door: 'Left_rear_door',
    roll: 'Aileron_R',
    pitch: 'Elevator',
    trim: 'Trim_tab',
    flaps: 'Flap_L',
    yaw: 'Rudder',
    selector: 'Fuel_selector',
  }
  for (const [key, name] of Object.entries(targets)) {
    const old = q(name)
    motion.set(key, 1)
    motion.apply()
    assert(q(name).angleTo(old) > 0.05, name)
  }
})
test('Every ground cutoff stops rotation, pressure and fuel transport after coast-down', () => {
  for (const key of ['mag', 'tank', 'mix', 'mechanical', 'filter', 'noSpark']) {
    const s = fresh('run')
    s[key] = ['mag', 'tank'].includes(key) ? 'OFF' : key === 'mix' ? 0 : true
    const { i, g } = run(s)
    assert(!i.rot && !i.mechanical && !i.gen && !i.live)
    const pose = [s.angle, s.blade, s.flowTurns]
    run(s)
    assert.deepEqual([s.angle, s.blade, s.flowTurns], pose)
    assert.equal(s.rpm + g.oil + g.ff, 0)
  }
})
test('Windmilling drives the shaft without combustion, then stops when airflow is removed', () => {
  const s = fresh('wind'),
    a = s.angle
  const { i, g } = run(s, 1)
  assert(i.wind && i.rot && !i.live && i.mechanical && g.ff === 0 && s.angle !== a)
  s.wind = false
  run(s)
  assert.equal(s.rpm, 0)
  const b = s.angle
  s.mix = 1
  run(s)
  assert.equal(s.angle, b)
  assert(!start(s))
})
test('Starter interlocks, pump-only delivery, alternator fault and independent ignition', () => {
  const s = fresh('park')
  s.canopy = 1
  assert(!start(s))
  s.canopy = 0
  s.door = 1
  assert(!start(s))
  s.door = 0
  s.bat = false
  assert(!start(s))
  s.bat = true
  s.pump = true
  assert(run(s, 1).g.ff > 0 && s.angle === 0)
  s.tank = 'OFF'
  assert.equal(run(s, 1).g.ff, 0)
  s.tank = 'R'
  s.alt = true
  s.pump = false
  assert(start(s))
  s.throttle = 0.8
  assert(run(s).i.gen && !s.start)
  s.alternator = true
  const d = run(s)
  assert(d.i.live && d.i.main && !d.i.gen)
  s.bat = false
  const { i } = run(s)
  assert(i.live && !i.essential && !i.pfd && !i.mfd)
})
test('Flaps stop between detents, resume with power and reach the actual stop', () => {
  const s = fresh('park')
  s.flapTarget = flapStops[2]
  run(s, 0.75)
  const pos = s.flaps
  assert(pos > 0 && pos < 0.2)
  s.bat = false
  run(s, 2)
  assert.equal(s.flaps, pos)
  s.bat = true
  run(s, 6)
  assert.equal(s.flaps, 1)
  s.flapTarget = flapStops[1]
  run(s)
  assert.equal(s.flaps, 20 / 42)
  assert(!awake(s, sample(s, 0).i, true, 'controls'))
})
