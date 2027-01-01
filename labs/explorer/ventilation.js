// Cabin air installation. Aircraft axes +X right, +Y up, +Z aft.
// The rendered tubes and the direction markers share the same centre lines.
import * as T from 'three'
import { group, V, box, mesh, ball, ring, cyl, sleeve, tau } from '../constant-speed/workshop.js'
import { pack } from '../compartment/installation.js'
import { forwardFace, stubFace, archPoint } from './exterior.js'
import { outlets, airState, tracks } from './airpaths.js'

// Open isolates a station. Include the connected branches, not the
// unrelated hoses behind the selected outlet in the orthographic view.
const nearby = {
  collector: ['collector', 'crossAir'],
  crossAir: ['collector', 'crossAir', 'footAir'],
  footAir: ['footAir', 'crossAir'],
  sideAir: ['panelAir', 'sideAir', 'postAir', 'rollAir'],
  panelAir: ['panelAir', 'extraAir', 'sideAir'],
  extraAir: ['extraAir', 'panelAir'],
  rollAir: ['rollAir', 'postAir', 'roofAir', 'sideAir'],
  postAir: ['postAir', 'sideAir', 'rollAir'],
  roofAir: ['roofAir', 'rollAir'],
  heatAir: ['heatAir'],
  outflow: ['outflow'],
  tailAir: ['outflow'],
}
const Z = V(0, 0, 1)
const socket = (point, axis, parent) => {
  const g = group(parent, ...point)
  g.quaternion.setFromUnitVectors(Z, V(...axis).normalize())
  return g
}
const finish = (color, metalness = 0.1, roughness = 0.5) => new T.MeshStandardMaterial({ color, metalness, roughness })

function gasper(node, { point, axis }, m) {
  const base = socket(point, axis, node)
  const trim = group(base)
  // Collar, escutcheon, ball seat and rubber lip. The rotating centre plug
  // retracts from the annulus as the knurled nozzle is opened.
  sleeve(trim, m.rim, -19, 2, 34, 27, 'z')
  ring(trim, m.satin, 0, 0, 2, 31, 1.4, 'z')
  ring(trim, m.dark, 0, 0, 4, 27, 3, 'z')
  pack(trim)
  const pivot = group(base)
  const grip = group(pivot)
  ball(grip, m.graphite, 0, 0, 2, 26)
  sleeve(grip, m.dark, 12, 31, 23, 16, 'z')
  ring(grip, m.satin, 0, 0, 30, 20, 1, 'z')
  cyl(grip, m.black, 0, 0, 27, 16.1, 2, 'z')
  for (let j = 0; j < 32; j++) {
    const a = (j * tau) / 32
    cyl(grip, j === 0 ? m.ivory : m.graphite, 23 * Math.cos(a), 23 * Math.sin(a), 22, 1, 12, 'z', null, 7)
  }
  pack(grip)
  const plug = group(pivot)
  cyl(plug, m.graphite, 0, 0, 0, 15.9, 6, 'z')
  ring(plug, m.rim, 0, 0, 3, 13.5, 1, 'z')
  cyl(plug, m.dark, 0, 0, 3, 6, 2, 'z')
  pack(plug)
  return { pivot, grip, plug }
}

// Exhaust geometry lives in the scaled engine bay. Translate its hose
// stations once, in mm, so the markers follow the actual installed hoses.
export function heaterRoutes(position) {
  const paths = []
  const offset = position.clone().multiplyScalar(1000)
  function trace(type, points) {
    if (type === 'ram' || type === 'heater')
      paths.push({
        type,
        points: points.map((p) =>
          V(...p)
            .add(offset)
            .toArray(),
        ),
      })
  }
  return { paths, trace }
}

export function ventilation(world, engineRuns) {
  const root = group(world)
  root.name = 'Cabin ventilation'
  root.scale.setScalar(0.001)
  const m = {
    ivory: finish(0xd4c9b6),
    graphite: finish(0x333e4b),
    rim: finish(0x626e78, 0.6),
    satin: finish(0xc2cfda, 0.7, 0.28),
    dark: finish(0x17212b),
    black: finish(0x05090e),
    liner: finish(0x9b9c99),
    warm: finish(0xab5b37, 0.24),
  }
  const ducts = group(root),
    fittings = group(root),
    branches = [],
    nozzles = [],
    stations = []
  const unit = (parent, id) => {
    const node = group(parent)
    node.name = 'Air_' + id
    node.userData.id = id
    stations.push(node)
    return node
  }
  const tubes = {}
  for (const [k, color] of Object.entries(tracks))
    tubes[k] = new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      toneMapped: false,
    })
  // 'radius = 0' denotes a free stream, e.g. air travelling through
  // the rear fuselage, or an existing hose from the engine compartment.
  function run(node, key, points, radius = 19, kind = 'fresh') {
    const curve = new T.CatmullRomCurve3(points.map((p) => V(...p)))
    if (radius) {
      const hose = mesh(
        node,
        new T.TubeGeometry(curve, Math.max(12, points.length * 6), radius, 16, false),
        tubes[kind],
      )
      hose.renderOrder = 2
      for (const t of [0.075, 0.925]) {
        const p = curve.getPointAt(t)
        const cuff = ring(node, m.satin, ...p.toArray(), radius + 1, 1.8, 'z', null, 24)
        cuff.quaternion.setFromUnitVectors(Z, curve.getTangentAt(t))
      }
    }
    branches.push({ key, curve, kind, node, length: curve.getLength() })
  }
  const collector = unit(ducts, 'collector')
  const throat = stubFace(1, 0, 18).toArray()
  const junction = [-472, 769, 2400]
  run(collector, 'wing', [stubFace(0, 0, -15).toArray(), stubFace(0.65, 0, 8).toArray(), throat], 0)
  run(collector, 'wing', [throat, [-806, 684, 2393], [-692, 694, 2400], [-566, 724, 2400], junction], 24)
  box(collector, tubes.fresh, -700, 693, 2405, 219, 79, 124, null, 15)
  for (const x of [-795, -604]) box(collector, m.rim, x, 693, 2405, 6, 86, 129, null, 3)
  const cross = unit(ducts, 'crossAir')
  // The cross pipe has two take-offs. Closing the RH outlets must not
  // animate the far section of the pipe when only the LH foot vent is open.
  const left = [-359, 769, 2400],
    right = [359, 769, 2400]
  run(cross, 'cross', [junction, left], 23)
  run(cross, 'ribR', [left, right], 23)
  run(cross, 'rightEnd', [right, [472, 769, 2400]], 23)
  const arch = unit(ducts, 'rollAir')
  const overhead = unit(fittings, 'roofAir')
  const crown = archPoint(1, 0, 53)
  box(overhead, m.ivory, 0, 1688, 2972, 232, 61, 196, null, 25)
  for (const side of [-1, 1]) {
    for (const z of [2926, 3018]) {
      const x = side * 76
      box(overhead, m.liner, x, 1656, z, 56, 10, 71, null, 5)
      ring(overhead, m.rim, x, 1651, z - 9, 15, 2, 'y')
      cyl(overhead, m.ivory, x, 1651, z - 9, 13, 4, 'y')
      box(overhead, m.dark, x, 1649, z + 17, 20, 6, 8, null, 2)
    }
  }
  pack(overhead)
  const baggage = unit(fittings, 'outflow')
  // Lined baggage-frame aperture and sill behind the rear seats.
  box(baggage, m.liner, 0, 918, 4116, 600, 42, 38, null, 9)
  const hoop = [
    [-326, 900, 4116],
    [-326, 1190, 4116],
    [-200, 1357, 4116],
    [0, 1401, 4116],
    [200, 1357, 4116],
    [326, 1190, 4116],
    [326, 900, 4116],
  ]
  mesh(baggage, new T.TubeGeometry(new T.CatmullRomCurve3(hoop.map((p) => V(...p))), 56, 22, 14), m.liner)
  const exit = unit(ducts, 'outflow')
  const nodes = {}
  for (const outlet of outlets) {
    const { key, station } = outlet
    const host = unit(fittings, station)
    if (station === 'extraAir') {
      const [x, y, z] = outlet.point
      box(host, m.graphite, x, y, z - 23, 85, 80, 36, null, 10)
    }
    const mechanism = gasper(host, outlet, m)
    nozzles.push({ ...outlet, ...mechanism, host })
    nodes[key] = outlet.point
  }
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'L' : 'R'
    const rib = [472 * s, 769, 2400]
    const split = [560 * s, 972, 2410]
    const shoulder = archPoint(s, 73, 56)
    run(
      cross,
      'footAir' + side,
      [s < 0 ? left : right, [359 * s, 779, 2230], [359 * s, 804, 2140], nodes['footAir' + side]],
      17,
    )
    const riser = unit(ducts, 'sideAir')
    run(riser, 'side' + side, [rib, [515 * s, 852, 2400], split], 23)
    run(unit(ducts, 'panelAir'), 'panelAir' + side, [
      split,
      [530 * s, 970, 2155],
      [501 * s, 1000, 1962],
      [454 * s, 1110, 1915],
      [432 * s, 1205, 1950],
      nodes['panelAir' + side],
    ])
    run(riser, 'arch' + side, [split, [553 * s, 965, 2665], archPoint(s, 83, 56), shoulder], 23)
    run(unit(ducts, 'postAir'), 'postAir' + side, [shoulder, nodes['postAir' + side]], 17)
    const arc = [shoulder, ...[64, 57, 46, 34, 24, 12].map((angle) => archPoint(s, angle, 53)), crown]
    run(arch, 'roof', arc, 23)
    const edge = unit(fittings, 'rollAir')
    // Liner behind the ducts stays on the fixed arch, clear of both hinges.
    const liner = [83, 73, 64, 57, 46, 34, 24, 12, 0].map((angle) => archPoint(s, angle, 40))
    mesh(edge, new T.TubeGeometry(new T.CatmullRomCurve3(liner.map((p) => V(...p))), 44, 28, 16), m.ivory)
    const extra = unit(ducts, 'extraAir')
    const inlet = forwardFace(s, 1, 0, 20.5).toArray()
    run(
      extra,
      'extraAir' + side,
      [forwardFace(s, 0, 0, -16).toArray(), forwardFace(s, 0.6, 0, 11).toArray(), inlet],
      0,
      'extra',
    )
    run(
      extra,
      'extraAir' + side,
      [inlet, [436 * s, 893, 1836], [400 * s, 998, 1940], nodes['extraAir' + side]],
      20,
      'extra',
    )
    box(baggage, m.liner, 262 * s, 1060, 4115, 124, 325, 27, null, 13)
    for (let j = -1; j <= 1; j++) {
      const y = 1060 + j * 87
      cyl(baggage, m.black, s * 262, y, 4099, 32, 6, 'z')
      ring(baggage, m.rim, s * 262, y, 4096, 32, 2, 'z')
      for (let k = -2; k <= 2; k++)
        box(baggage, m.graphite, s * 262, y + k * 10, 4094, 2 * Math.sqrt(900 - 100 * k * k), 3, 5)
    }
    run(
      exit,
      'exit',
      [
        [s * 262, 1120, 3800],
        [s * 262, 1060, 4115],
        [s * 202, 1067, 4465],
        [0, 1020, 5075],
      ],
      0,
      'exit',
    )
  }
  pack(baggage)
  const roof = unit(ducts, 'roofAir')
  run(roof, 'roofAirL', [crown, nodes.roofAirL], 17)
  run(roof, 'roofAirR', [crown, [0, 1700, 3014], nodes.roofAirR], 17)
  run(
    exit,
    'exit',
    [
      [0, 1020, 5075],
      [0, 925, 6415],
      [0, 910, 7385],
      [0, 906, 7825],
      [64, 903, 7905],
    ],
    0,
    'exit',
  )

  // 21-00-00 Fig. 1. Keep the existing right inlet, Y, alternator branch
  // and muffler shroud. Continue from the very last hose station.
  const heater = unit(ducts, 'heatAir')
  for (const { type, points } of engineRuns) run(heater, 'cowl', points, 0, type === 'heater' ? 'exchanger' : 'fresh')
  const feed = engineRuns.find((r) => r.type === 'heater').points.at(-1)
  const valve = [feed[0], feed[1], feed[2] + 11],
    distributor = [feed[0], feed[1], feed[2] + 136]
  run(heater, 'cowl', [feed, valve], 26, 'heat')
  run(heater, 'dump', [valve, [-118, 790, 1580], [-118, 698, 1505], [-118, 601, 1495]], 0, 'heat')
  run(heater, 'admit', [valve, distributor], 29, 'heat')
  const housings = []
  for (const p of [valve, distributor]) {
    housings.push(box(heater, m.rim, ...p, 100, 104, 96, null, 9))
    cyl(heater, m.satin, ...p, 18, 112, 'x')
  }
  const flap = (p) => {
    const lever = group(heater, p[0] - 58, p[1], p[2])
    box(lever, m.warm, 0, 24, 0, 7, 61, 12)
    cyl(lever, m.satin, 0, 50, 0, 6, 12, 'x')
    return lever
  }
  const shut = flap(valve),
    divert = flap(distributor)
  const delivery = unit(ducts, 'heatAir')
  const grille = unit(fittings, 'heatAir')
  const plenum = [0, 1367, 1800],
    floor = [0, 750, 1820]
  run(delivery, 'screen', [distributor, [-98, 1170, 1770], plenum], 26, 'heat')
  run(delivery, 'floor', [distributor, [-90, 770, 1772], floor], 24, 'heat')
  const rear = [0, 724, 2900]
  run(delivery, 'floor', [floor, rear], 23, 'heat')
  for (const s of [-1, 1]) {
    const slot = [s * 154, 1458, 1855]
    run(delivery, 'screen', [plenum, [s * 124, 1380, 1820], slot], 17, 'heat')
    box(grille, m.graphite, ...slot, 158, 14, 28, null, 6)
    for (let n = -4; n <= 4; n++) box(grille, m.black, s * 154 + n * 16, 1465, 1855, 11, 2, 18)
    run(delivery, 'screen', [slot, [s * 158, 1515, 1900], [s * 179, 1600, 2150]], 0, 'heat')
    for (const [from, z] of [
      [floor, 1940],
      [rear, 2980],
    ]) {
      const port = [s * 205, 866, z]
      run(delivery, 'floor', [from, [s * 174, 763, z], port], 18, 'heat')
      box(grille, m.graphite, ...port, 82, 15, 41, null, 5)
      for (let j = -2; j <= 2; j++) box(grille, m.black, s * 205 + j * 13, 874, z, 8, 2, 32)
      run(delivery, 'floor', [port, [s * 214, 921, z + 50], [s * 220, 970, z + 132]], 0, 'heat')
    }
  }
  pack(grille)
  // Batch the animated arrowheads into one draw call. X-ray markers stay
  // legible even inside opaque fittings. They cannot intercept pointer picks.
  const count = branches.reduce((n, b) => n + Math.ceil(b.length / 135), 0) + nozzles.length * 4
  const markers = new T.InstancedMesh(
    new T.ConeGeometry(10, 30, 9).rotateX(Math.PI / 2),
    new T.MeshBasicMaterial({ toneMapped: false, depthTest: false, depthWrite: false, transparent: true }),
    count,
  )
  markers.renderOrder = 12
  markers.frustumCulled = false
  markers.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(markers)
  const pose = new T.Object3D(),
    point = V(),
    tangent = V(),
    color = new T.Color()
  const white = new T.Color(0xffffff)
  let scale = 1
  const arrow = (p, d, kind, rate) => {
    pose.position.copy(p)
    pose.quaternion.setFromUnitVectors(Z, d)
    pose.scale.setScalar(scale * (0.58 + 0.42 * rate))
    pose.updateMatrix()
    markers.setMatrixAt(markers.count, pose.matrix)
    markers.setColorAt(markers.count++, color.set(tracks[kind]).lerp(white, 0.18))
  }
  // The offline thermal lesson projects these same samples on its canvas.
  // Keep one set of curves, nozzle directions and branch-opening rules.
  function draw(s, i, opts, flags, emit = arrow) {
    const focus = opts.view === 'ventilation'
    const trace = focus && opts.layer !== 0
    root.visible = focus || ['overview', 'cabin', 'walk', 'round', 'structure'].includes(opts.view)
    if (!root.visible) return
    ducts.visible = trace || (opts.view === 'overview' && (opts.layer === 1 || opts.layer === 2))
    const nearbyIds = trace && nearby[opts.id]
    scale = !opts.id || opts.id === 'tailAir' ? 1.55 : opts.id === 'roofAir' ? 0.62 : 0.92
    for (const g of stations) {
      const id = g.userData.id
      g.visible = (id !== 'extraAir' || flags.vents) && !(opts.freshOnly && id === 'heatAir')
      if (nearbyIds) g.visible &&= nearbyIds.includes(id)
      if (g.parent === ducts && ['panelAir', 'extraAir'].includes(opts.id) && trace) g.visible &&= id === opts.id
      if (g.parent === fittings) {
        if (id === 'rollAir' && trace && !['roofAir', 'postAir'].includes(opts.id)) g.visible = false
        if (['panelAir', 'extraAir'].includes(opts.id) || opts.id === 'pfd')
          g.visible &&= ['panelAir', 'extraAir'].includes(id)
        if (opts.id === 'console') g.visible = false
      }
    }
    shut.rotation.x = -1.4 * s.cabinHeat
    divert.rotation.x = -1.4 * s.defrost
    const a = airState(s, i, flags.vents)
    const active = trace && s.airTrace
    markers.visible = active && emit === arrow
    markers.count = 0
    const time = s.time * 375
    for (const { pivot, grip, plug, key, station, host, point: p } of nozzles) {
      pivot.rotation.set((s[key + 'Aim'] * Math.PI * 2) / 15, (s[key + 'Turn'] * Math.PI * 2) / 15, 0)
      grip.rotation.z = s[key] * Math.PI * 1.5
      plug.position.z = 31 - 4 * s[key]
      plug.scale.setScalar(1 - 0.64 * s[key])
      if (
        !active ||
        !a[key] ||
        !host.visible ||
        (nearbyIds && station !== opts.id && !['rollAir', 'sideAir', 'crossAir'].includes(opts.id))
      )
        continue
      tangent.copy(Z).applyQuaternion(pivot.quaternion).applyQuaternion(pivot.parent.quaternion)
      for (let n = 0; n < 4; n++)
        emit(
          point.fromArray(p).addScaledVector(tangent, 40 + ((time + 88 * n) % 352)),
          tangent,
          key.startsWith('extraAir') ? 'extra' : 'fresh',
          a[key], key,
        )
    }
    if (!active) return
    for (const { key, kind, curve, length, node } of branches) {
      if (!node.visible) continue
      if (opts.id === 'roofAir' && key === 'roof') continue
      const rate = a[key]
      if (!rate) continue
      const n = Math.ceil(length / 135)
      for (let j = 0; j < n; j++) {
        const t = (time / length + j / n) % 1
        curve.getPointAt(t, point)
        curve.getTangentAt(t, tangent)
        // Air stays cold from the Y to the front wall of the muffler shroud.
        const route = kind === 'exchanger' ? (point.z < 1210 ? 'fresh' : 'heat') : kind
        emit(point, tangent, route === 'heat' && !a.hot ? 'fresh' : route, rate, key)
      }
    }
    markers.instanceMatrix.needsUpdate = true
    if (markers.instanceColor) markers.instanceColor.needsUpdate = true
  }
  return { draw, branches, nozzles, markers, root, housings, levers: [shut, divert] }
}
