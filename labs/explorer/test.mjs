// Run from labs with node explorer/test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Box3, Vector3, Raycaster, Group, MeshBasicMaterial } from 'three'
import { exterior, stubFace, forwardFace } from './exterior.js'
import { airState, outlets } from './airpaths.js'
import { ventilation, heaterRoutes } from './ventilation.js'
import { exhaust } from '../compartment/installation.js'
import { airframe } from './airframe.mjs'
import { rig } from '../aircraft/web/motion.js'
import { views, labs, parts, tasks, installed } from './atlas.js'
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
  assert.equal(tasks.length, 14)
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

test('Exterior fittings sit on the correct skins and move with the correct hinges', async () => {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync((await airframe()).buffer, '')
  const body = gltf.scene
  const motion = rig(gltf, JSON.parse(await readFile('aircraft/assets/channels.json', 'utf8')))
  const anchors = {}
  const configure = exterior(body, anchors)
  const options = { vents: true, rightWindow: true }
  configure(options)
  body.updateMatrixWorld(true)
  const bounds = (k) => new Box3().setFromObject(anchors[k], true)
  const center = (k) => bounds(k).getCenter(new Vector3())
  const all = Object.values(parts).filter((p) => p.view === 'walk')
  for (const p of all) {
    const id = p.id
    assert(anchors[id], id)
    assert(
      bounds(id)
        .expandByScalar(0.03)
        .containsPoint(new Vector3(...p.point)),
      id + ' marker',
    )
    assert(anchors[id].visible, id)
    for (const { geometry } of anchors[id].children) {
      assert(geometry.index.count > 0)
      for (const attribute of Object.values(geometry.attributes)) assert(attribute.array.every(Number.isFinite), id)
    }
  }
  for (const k of ['step', 'walk', 'naca', 'drain', 'cap', 'dv']) {
    const a = center(k + 'L'),
      b = center(k + 'R')
    assert(a.x < 0 && b.x > 0, k)
    a.x = -a.x
    assert(a.distanceTo(b) < 0.001, k)
  }
  assert(bounds('stepL').max.z < 2.11 && bounds('stepL').min.y < 0.5)
  assert(bounds('stub').max.x < -0.6 && bounds('stub').min.z > 2.11)
  assert(bounds('handle').max.x < 0 && bounds('rearHandle').max.x < 0)
  assert(bounds('capR').min.y > bounds('drainR').max.y)
  const rest = Object.fromEntries(all.map(({ id }) => [id, center(id)]))
  for (const v of [0.5, 1, 0]) {
    motion.set('canopy', v)
    motion.set('door', v)
    motion.apply()
    body.updateMatrixWorld(true)
    for (const k of ['stepL', 'stepR', 'fixed', 'nacaL', 'nacaR', 'stub', 'walkL', 'gasDrain']) {
      assert(rest[k].distanceTo(center(k)) < 0.0001, k + ' must stay fixed')
    }
    for (const k of ['dvL', 'dvR', 'handle', 'rearHandle']) {
      if (v) assert(center(k).y > rest[k].y + 0.1, k + ' should rise')
      else assert(rest[k].distanceTo(center(k)) < 0.0001, k + ' returns to closed')
    }
    if (v) assert(center('dvL').z < rest.dvL.z)
  }
  // Inspect the ramp with a ray through the left shell. The panel in
  // front of the opening must not be hidden behind the cockpit floor.
  function firstAt(y, z) {
    const targets = []
    body.traverseVisible((o) => {
      if (o.isMesh) targets.push(o)
    })
    const hit = new Raycaster(new Vector3(-2, y, z), new Vector3(1, 0, 0)).intersectObjects(targets, false)[0]
    let source = hit.object
    while (source && !source.userData.id) source = source.parent
    return source?.userData.id
  }
  assert.equal(firstAt(0.834, 1.461), 'nacaL')
  assert.equal(firstAt(0.781, 1.54), 'body')
  for (const vents of [false, true])
    for (const rightWindow of [false, true]) {
      configure({ vents, rightWindow })
      for (const { id } of all) assert.equal(anchors[id].visible, installed(id, { vents, rightWindow }), id)
      assert.equal(anchors.nacaL.visible, vents)
      assert.equal(anchors.nacaR.visible, vents)
      assert.equal(anchors.dvR.visible, rightWindow)
      assert(anchors.dvL.visible && anchors.stub.visible)
      assert.equal(firstAt(0.834, 1.461), vents ? 'nacaL' : 'body')
      assert(views.walk.pins.filter((k) => installed(k, { vents, rightWindow })).length >= 4)
    }
})

const supply = (s, fitted = true) => airState(s, sample(s, 0).i, fitted)
test('Cabin ram air depends on the wind, independently of combustion and the electrical system', () => {
  const s = fresh('park')
  assert.equal(supply(s).exit, 0)
  s.ramDemo = true
  assert(awake(s, sample(s, 0).i, false, 'ventilation'))
  assert.equal(supply(s).wing, 1)
  assert.equal(supply(s).hot, false)
  assert.equal(supply(fresh('run')).wing, 0)
  const wind = fresh('wind')
  wind.bat = wind.alt = false
  assert.equal(supply(wind).wing, 1)
  assert.equal(supply(wind).hot, false)
  wind.wind = false
  assert.equal(supply(wind).exit, 0)
})
test('Floor taps, both sides of the arch and the optional panel pair isolate independently', () => {
  const s = fresh('flight')
  for (const { key } of outlets) s[key] = 0
  assert.equal(supply(s).exit, 0)
  s.extraAirL = 1
  assert.equal(supply(s).wing, 0)
  assert.equal(supply(s).extraAirR, 0)
  assert.equal(supply(s).exit, 1)
  assert.equal(supply(s, false).exit, 0)
  s.footAirL = 0.5
  assert.equal(supply(s).cross, 0.5)
  assert.equal(supply(s).ribR, 0)
  s.footAirR = 1
  assert.equal(supply(s).ribR, 1)
  assert.equal(supply(s).rightEnd, 0)
  s.panelAirR = 1
  assert.equal(supply(s).rightEnd, 1)
  assert.equal(supply(s).archR, 0)
  s.postAirL = 1
  assert.equal(supply(s).archL, 1)
  assert.equal(supply(s).roof, 0)
  s.roofAirR = 1
  assert.equal(supply(s).archR, 1)
  assert.equal(supply(s).roof, 1)
})
test('Heat valve bypasses the cabin when closed. The distributor splits admitted air only', () => {
  const s = fresh('run')
  const cold = supply(s)
  assert(cold.hot && cold.cowl > 0)
  assert.equal(cold.dump, cold.cowl)
  assert.equal(cold.exit, 0)
  for (const cabinHeat of [0, 0.5, 1])
    for (const defrost of [0, 0.25, 1]) {
      Object.assign(s, { cabinHeat, defrost })
      const a = supply(s)
      assert.equal(a.dump + a.admit, a.cowl)
      assert.equal(a.screen, a.admit * defrost)
      assert.equal(a.floor, a.admit * (1 - defrost))
      assert.equal(a.exit, a.admit)
    }
})
test('Aircraft intake and heater stations join the visible ducts. Animated jets follow the nozzles', () => {
  const routes = heaterRoutes(new Vector3(0, 1.12, 0.71))
  // Exercise the actual engine hose curves without browser canvas textures.
  const material = new MeshBasicMaterial()
  exhaust(new Proxy({}, { get: () => material }), () => new Group(), routes.trace)
  assert.deepEqual(
    routes.paths.map((r) => r.type),
    ['ram', 'ram', 'heater'],
  )
  const { draw, branches, markers, nozzles } = ventilation(new Group(), routes.paths)
  const s = fresh('park'),
    opts = { view: 'ventilation', layer: 1, id: null },
    flags = { vents: true }
  const render = () => draw(s, sample(s, 0).i, opts, flags)
  const paths = (k) => branches.filter((b) => b.key === k).map((b) => b.curve.points)
  for (const b of branches) {
    assert(Number.isFinite(b.length) && b.length > 0)
    assert(b.key in supply(s), b.key)
    assert(parts[b.node.userData.id])
  }
  const close = (a, b) => assert(a.distanceTo(b) < 0.001)
  close(paths('wing')[0].at(-1), stubFace(1, 0, 18))
  for (const [side, sign] of [
    ['L', -1],
    ['R', 1],
  ]) {
    const pair = paths('extraAir' + side)
    close(pair[0].at(-1), forwardFace(sign, 1, 0, 21.5))
    close(pair[0].at(-1), pair[1][0])
  }
  for (const n of nozzles) close(paths(n.key).at(-1).at(-1), new Vector3(...n.point))
  const cowl = paths('cowl')
  close(cowl[0].at(-1), cowl[1][0])
  close(cowl[0].at(-1), cowl[2][0])
  close(cowl[2].at(-1), cowl[3][0])
  close(cowl[3].at(-1), paths('admit')[0][0])
  close(cowl[3].at(-1), paths('dump')[0][0])
  render()
  assert.equal(markers.count, 0)
  s.ramDemo = true
  render()
  assert(markers.count > 0 && markers.count <= markers.instanceMatrix.count)
  assert(markers.instanceMatrix.array.every(Number.isFinite))
  flags.vents = false
  render()
  assert(nozzles.filter((n) => n.station === 'extraAir').every((n) => !n.host.visible))
  assert(branches.filter((b) => b.kind === 'extra').every((b) => !b.node.visible))
  opts.id = 'roofAir'
  s.roofAirR = 0
  render()
  const jet = () => markers.instanceMatrix.array.slice(0, 16)
  const before = jet()
  render()
  assert.deepEqual(before, jet())
  sample(s, 0.05)
  render()
  assert.notDeepEqual(before, jet())
  s.roofAirLAim = 1
  s.roofAirLTurn = -1
  render()
  const nozzle = nozzles.find((n) => n.key === 'roofAirL')
  const dir = new Vector3(0, 0, 1)
    .applyQuaternion(nozzle.pivot.quaternion)
    .applyQuaternion(nozzle.pivot.parent.quaternion)
  close(dir, new Vector3().fromArray(jet(), 8).normalize())
  s.roofAirL = 0
  render()
  assert.equal(markers.count, 0)
  s.roofAirL = 1
  s.airTrace = false
  render()
  assert(!markers.visible)
})
