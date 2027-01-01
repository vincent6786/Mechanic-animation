// Cabin air installation. Aircraft axes +X right, +Y up, +Z aft.
// The rendered tubes and the direction markers share the same centre lines.
import * as T from 'three'
import { group, V, box, mesh, ball, ring, cyl, sleeve, tau } from '../constant-speed/workshop.js'
import { pack } from '../compartment/installation.js'
import { forwardFace, stubFace } from './exterior.js'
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
  const junction = [-544, 690, 2400]
  run(collector, 'wing', [stubFace(0, 0, -15).toArray(), stubFace(0.65, 0, 8).toArray(), throat], 0)
  run(collector, 'wing', [throat, [-806, 684, 2393], [-692, 694, 2400], junction], 24)
  box(collector, tubes.fresh, -700, 693, 2405, 219, 79, 124, null, 15)
  for (const x of [-795, -604]) box(collector, m.rim, x, 693, 2405, 6, 86, 129, null, 3)
  const cross = unit(ducts, 'crossAir')
  // The cross pipe has two take-offs. Closing the RH outlets must not
  // animate the far section of the pipe when only the LH foot vent is open.
  const left = [-376, 690, 2400],
    right = [376, 690, 2400]
  run(cross, 'cross', [junction, left], 23)
  run(cross, 'ribR', [left, right], 23)
  run(cross, 'rightEnd', [right, [544, 690, 2400]], 23)
  const arch = unit(ducts, 'rollAir')
  const overhead = unit(fittings, 'roofAir')
  const crown = [0, 1734, 2748]
  box(overhead, m.ivory, 0, 1723, 2799, 232, 61, 211, null, 25)
  for (const side of [-1, 1]) {
    for (const z of [2763, 2848]) {
      const x = side * 76
      box(overhead, m.liner, x, 1691, z, 56, 10, 71, null, 5)
      ring(overhead, m.rim, x, 1686, z - 9, 15, 2, 'y')
      cyl(overhead, m.ivory, x, 1686, z - 9, 13, 4, 'y')
      box(overhead, m.dark, x, 1684, z + 17, 20, 6, 8, null, 2)
    }
  }
  pack(overhead)
  const baggage = unit(fittings, 'outflow')
  // Lined baggage-frame aperture and sill behind the rear seats.
  box(baggage, m.liner, 0, 918, 3831, 600, 42, 38, null, 9)
  const hoop = [
    [-326, 900, 3831],
    [-326, 1190, 3831],
    [-200, 1357, 3831],
    [0, 1401, 3831],
    [200, 1357, 3831],
    [326, 1190, 3831],
    [326, 900, 3831],
  ]
  mesh(baggage, new T.TubeGeometry(new T.CatmullRomCurve3(hoop.map((p) => V(...p))), 56, 22, 14), m.liner)
  const exit = unit(ducts, 'outflow')
  const nodes = {}
  for (const outlet of outlets) {
    const { key, station } = outlet
    const host = unit(fittings, station)
    const mechanism = gasper(host, outlet, m)
    nozzles.push({ ...outlet, ...mechanism, host })
    nodes[key] = outlet.point
  }
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'L' : 'R'
    const rib = [544 * s, 690, 2400]
    const split = [560 * s, 972, 2410]
    const shoulder = [558 * s, 1240, 2748]
    run(
      cross,
      'footAir' + side,
      [s < 0 ? left : right, [379 * s, 690, 2230], [378 * s, 704, 1958], nodes['footAir' + side]],
      17,
    )
    const riser = unit(ducts, 'sideAir')
    run(riser, 'side' + side, [rib, [535 * s, 802, 2400], split], 23)
    run(unit(ducts, 'panelAir'), 'panelAir' + side, [
      split,
      [530 * s, 950, 2140],
      [501 * s, 952, 1824],
      [465 * s, 1015, 1670],
      [457 * s, 1143, 1682],
      nodes['panelAir' + side],
    ])
    run(riser, 'arch' + side, [split, [553 * s, 965, 2665], [569 * s, 1035, 2748], shoulder], 23)
    run(unit(ducts, 'postAir'), 'postAir' + side, [shoulder, nodes['postAir' + side]], 17)
    const arc = [shoulder, [505 * s, 1380, 2748], [396 * s, 1531, 2748], [224 * s, 1673, 2748], crown]
    run(arch, 'roof', arc, 23)
    const edge = unit(fittings, 'rollAir')
    // Liner behind the ducts stays on the fixed arch, clear of both hinges.
    const liner = [[577 * s, 1025, 2748], ...arc.map(([x, y, z]) => [x * 1.027, y + (y - 1030) * 0.024, z])]
    mesh(edge, new T.TubeGeometry(new T.CatmullRomCurve3(liner.map((p) => V(...p))), 44, 28, 16), m.ivory)
    const extra = unit(ducts, 'extraAir')
    const inlet = forwardFace(s, 1, 0, 21.5).toArray()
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
      [inlet, [445 * s, 864, 1589], [417 * s, 969, 1670], nodes['extraAir' + side]],
      20,
      'extra',
    )
    box(baggage, m.liner, 262 * s, 1060, 3830, 124, 325, 27, null, 13)
    for (let j = -1; j <= 1; j++) {
      const y = 1060 + j * 87
      cyl(baggage, m.black, s * 262, y, 3814, 32, 6, 'z')
      ring(baggage, m.rim, s * 262, y, 3811, 32, 2, 'z')
      for (let k = -2; k <= 2; k++)
        box(baggage, m.graphite, s * 262, y + k * 10, 3809, 2 * Math.sqrt(900 - 100 * k * k), 3, 5)
    }
    run(
      exit,
      'exit',
      [
        [s * 262, 1120, 3520],
        [s * 262, 1060, 3830],
        [s * 202, 1067, 4180],
        [0, 1100, 4790],
      ],
      0,
      'exit',
    )
  }
  pack(baggage)
  const roof = unit(ducts, 'roofAir')
  run(roof, 'roofAirL', [crown, nodes.roofAirL], 17)
  run(roof, 'roofAirR', [crown, [0, 1725, 2840], nodes.roofAirR], 17)
  run(
    exit,
    'exit',
    [
      [0, 1100, 4790],
      [0, 1090, 6130],
      [0, 1050, 7100],
      [0, 1018, 7540],
      [64, 1005, 7620],
    ],
    0,
    'exit',
  )

  // 21-00-00 Fig. 1. Keep the existing right inlet, Y, alternator branch
  // and muffler shroud. Continue from the very last hose station.
  const heater = unit(ducts, 'heatAir')
  for (const { type, points } of engineRuns) run(heater, 'cowl', points, 0, type === 'heater' ? 'exchanger' : 'fresh')
  const feed = engineRuns.find((r) => r.type === 'heater').points.at(-1)
  const valve = [-204, 850, 1295],
    distributor = [-204, 850, 1420]
  run(heater, 'cowl', [feed, valve], 26, 'heat')
  run(heater, 'dump', [valve, [-205, 788, 1250], [-197, 590, 1190], [-189, 463, 1165]], 0, 'heat')
  run(heater, 'admit', [valve, distributor], 29, 'heat')
  for (const p of [valve, distributor]) {
    box(heater, m.rim, ...p, 100, 104, 96, null, 9)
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
  const plenum = [0, 1303, 1494],
    floor = [0, 674, 1530]
  run(delivery, 'screen', [distributor, [-168, 1140, 1410], plenum], 26, 'heat')
  run(delivery, 'floor', [distributor, [-140, 709, 1442], floor], 24, 'heat')
  const rear = [0, 669, 2792]
  run(delivery, 'floor', [floor, rear], 23, 'heat')
  for (const s of [-1, 1]) {
    const slot = [s * 173, 1363, 1514]
    run(delivery, 'screen', [plenum, [s * 137, 1315, 1500], slot], 17, 'heat')
    box(grille, m.graphite, ...slot, 158, 14, 28, null, 6)
    for (let n = -4; n <= 4; n++) box(grille, m.black, s * 173 + n * 16, 1370, 1514, 11, 2, 18)
    run(delivery, 'screen', [slot, [s * 175, 1437, 1554], [s * 185, 1529, 1758]], 0, 'heat')
    for (const [from, z] of [
      [floor, 1680],
      [rear, 2820],
    ]) {
      const port = [s * 205, 793, z]
      run(delivery, 'floor', [from, [s * 174, 685, z], port], 18, 'heat')
      box(grille, m.graphite, ...port, 82, 15, 41, null, 5)
      for (let j = -2; j <= 2; j++) box(grille, m.black, s * 205 + j * 13, 801, z, 8, 2, 32)
      run(delivery, 'floor', [port, [s * 214, 847, z + 50], [s * 220, 891, z + 132]], 0, 'heat')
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
  function draw(s, i, opts, flags) {
    const focus = opts.view === 'ventilation'
    const trace = focus && opts.layer !== 0
    root.visible = focus || ['overview', 'cabin', 'walk', 'structure'].includes(opts.view)
    if (!root.visible) return
    ducts.visible = trace || (opts.view === 'overview' && (opts.layer === 1 || opts.layer === 2))
    const nearbyIds = trace && nearby[opts.id]
    scale = !opts.id || opts.id === 'tailAir' ? 1.55 : opts.id === 'roofAir' ? 0.62 : 0.92
    for (const g of stations) {
      const id = g.userData.id
      g.visible = id !== 'extraAir' || flags.vents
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
    markers.visible = active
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
        arrow(
          point.fromArray(p).addScaledVector(tangent, 40 + ((time + 88 * n) % 352)),
          tangent,
          key.startsWith('extraAir') ? 'extra' : 'fresh',
          a[key],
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
        const route = kind === 'exchanger' ? (point.z < 700 ? 'fresh' : 'heat') : kind
        arrow(point, tangent, route === 'heat' && !a.hot ? 'fresh' : route, rate)
      }
    }
    markers.instanceMatrix.needsUpdate = true
    if (markers.instanceColor) markers.instanceColor.needsUpdate = true
  }
  return { draw, branches, nozzles, markers, root }
}
