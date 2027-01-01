import * as T from 'three'
import { group, V, box, cyl, ring, pipe, badge, rod } from '../constant-speed/workshop.js'
import { pack, ferrules } from '../compartment/installation.js'
import { place } from '../aircraft/web/proportions.js'
import { finishes, wingLamps, skin } from './exterior.js'

// Stations are those of the first model. at() brings them to the measured fuselage.
const at = (x, y, z) => place(x, y, z, 'span')
// Route points given as vectors are measured stations already.
const spot = (p) => (p.isVector3 ? p.clone() : V(...at(...p)))
// Local dimensions in mm. Representative cases, brackets and unions. Intermediate
// routes deliberately separate adjacent connections for visual tracing.
export function equipment(parent, M) {
  const root = group(parent),
    nodes = {},
    tracks = []
  root.scale.setScalar(0.001)
  const add = (id, ...p) => {
    const n = group(root, ...(p.length ? at(...p) : [0, 0, 0]))
    n.userData.id = id
    return (nodes[id] = n)
  }
  const bolt = (g, x, y, z) => cyl(g, M.nickel, x, y, z, 3.2, 3, 'y', null, 6)
  const plate = (g, m, x, y, z, w, h, d) => box(g, m, x, y, z, w, h, d, null, Math.min(3, d / 4))
  const tag = (g, txt, w, h, x, y, z) => {
    const b = badge(g, txt, w, h, x, y, z)
    b.rotation.x = -Math.PI / 2
    return b
  }
  const tracksRoot = group(parent)
  function route(system, key, id, points, ink, r = 10, mode = '') {
    const curve = new T.CatmullRomCurve3(points.map((p) => spot(p).multiplyScalar(0.001)))
    const geom = new T.TubeGeometry(curve, Math.max(points.length * 7, 28), r / 1000, 9, false)
    const mat = new T.MeshBasicMaterial({ color: ink, toneMapped: false })
    const solid = new T.Mesh(geom, mat)
    solid.userData.id = id
    tracksRoot.add(solid)
    const glow = new T.MeshBasicMaterial({
      color: ink,
      toneMapped: false,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })
    const halo = new T.Mesh(new T.TubeGeometry(curve, points.length * 7, r * 0.0021, 8, false), glow)
    tracksRoot.add(halo)
    const count = Math.max(1, Math.ceil(curve.getLength() / 0.35))
    const flow = new T.InstancedMesh(
      new T.SphereGeometry(0.001 * r * 1.32, 9, 7),
      new T.MeshBasicMaterial({ color: 0xfffbe1, toneMapped: false }),
      count,
    )
    flow.frustumCulled = false
    tracksRoot.add(flow)
    tracks.push({ system, key, solid, halo, curve, mat, flow, count, mode, ink })
  }
  const gold = 0xffb247,
    green = 0x43efb9,
    blue = 0x57bdff,
    violet = 0xb6a0ff,
    pink = 0xff8fb8
  const supply = (key, id, pts, r = 8) => route('fuel', key, id, pts, gold, r, 'flow')
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'L' : 'R'
    const tank = add('tank' + side)
    tank.position.set(0, 619, 2656)
    tank.rotation.z = 0.087 * s
    for (const [x, w, h] of [
      [1103, 851, 119],
      [1986, 857, 111],
    ]) {
      plate(tank, M.silver, s * x, 34, 0, w, h, 389)
      plate(tank, M.shim, s * x, 35, 0, w - 6, h + 2, 368)
      for (const u of [-1, 1]) {
        plate(tank, M.nickel, s * x + u * (w / 2 - 10), 34, 0, 14, h + 6, 395)
        for (let k = -150; k <= 150; k += 50) bolt(tank, s * x + u * (w / 2 - 10), 39 + h / 2, k)
        plate(tank, M.steel, s * x + u * 241, 34, 0, 12, h + 3, 399)
        for (let i of [-1, 1]) plate(tank, M.silver, s * x + u * 241 + i * 8, 34, 0, 3, h + 4, 397)
      }
      tag(tank, side + '   •   FUEL', 181, 54, s * x, 36 + h / 2, 0)
    }
    for (const z of [-101, 94])
      for (const x of [1532, 1549, 1562])
        cyl(tank, x === 1549 ? M.rubber : M.brass, x * s, 37, z, x === 1549 ? 25 : 28, 18)
    for (const [r, y, h, m] of [
      [62, 91, 8, M.steel],
      [51, 98, 11, M.nickel],
      [33, 104, 5, M.gun],
    ]) {
      cyl(tank, m, 2192 * s, y, 4, r, h, 'y')
    }
    plate(tank, M.silver, 2192 * s, 109, 4, 46, 7, 16)
    const hose = [
      [680 * s, 27, 0],
      [626 * s, 27, 0],
      [563 * s, 28, -6],
      [492 * s, 18, -35],
      [373 * s, 10, -98],
      [130 * s, 13, -158],
      [44 * s, 16, -189],
    ]
    tank.updateMatrix()
    const back = tank.matrix.clone().invert()
    const line = hose.map((p) =>
      V(...at(...V(...p).applyMatrix4(tank.matrix).toArray()))
        .applyMatrix4(back)
        .toArray(),
    )
    pipe(tank, M.rubber, line, 12)
    ferrules(tank, M, line, 10)
    supply(
      side,
      'tank' + side,
      [[2117 * s, 102, 0], [1549 * s, 106, 0], [860 * s, 105, 0], ...hose].map((p) =>
        V(...p)
          .applyMatrix4(tank.matrix)
          .toArray(),
      ),
      14,
    )
    const tipX = s * 5950
    route(
      'power',
      'nav',
      'tip' + side,
      [
        [0, 1141, 1630],
        [218 * s, 820, 1905],
        [401 * s, 715, 2390],
        [976 * s, 762, 2320],
        [3680 * s, 992, 2346],
        [5560 * s, 1150, 2420],
        [5780 * s, 1172, 2620],
        [tipX, 1226, 2858],
      ],
      green,
      14,
      'power',
    )
    route(
      'power',
      'nav',
      'tip' + side,
      [
        [tipX, 1226, 2858],
        [tipX, 1226, 2936],
      ],
      green,
      8,
      'power',
    )
  }
  const valve = add('selector', 0, 646, 2467)
  for (const [y, r, h, m] of [
    [0, 37, 83, M.steel],
    [31, 42, 11, M.gold],
    [55, 29, 27, M.silver],
    [74, 11, 19, M.gun],
  ]) {
    cyl(valve, m, 0, y, 0, r, h, 'y')
  }
  for (const s of [-1, 1]) cyl(valve, M.brass, s * 39, 0, 0, 17, 22, 'x', null, 6)
  // Shaft up to the handle on the console, which sits further forward than the valve.
  const top = V(0, 1000, 2375).sub(valve.position).toArray()
  rod(valve, M.nickel, [0, 78, 0], [0, top[1] - 40, top[2]], 6)
  rod(valve, M.nickel, [0, top[1] - 40, top[2]], top, 8)
  const bowl = add('bowl', 96, 602, 2120)
  for (const [y, r, h, m] of [
    [0, 39, 77, M.silver],
    [40, 45, 16, M.gun],
    [49, 42, 8, M.gold],
    [-39, 42, 13, M.steel],
    [-50, 15, 15, M.brass],
    [-64, 6, 15, M.silver],
  ]) {
    cyl(bowl, m, 0, y, 0, r, h, 'y')
  }
  for (let j = 0; j < 4; j++) ring(bowl, M.nickel, 0, 8 * j - 28, 0, 39, 1.8, 'y')
  const pump = add('pump', -89, 611, 2035)
  cyl(pump, M.dark, 0, 0, 0, 46, 172, 'z')
  for (const [z, r, d, m] of [
    [-89, 41, 28, M.gun],
    [-64, 49, 11, M.nickel],
    [64, 49, 11, M.nickel],
    [95, 42, 27, M.silver],
    [115, 23, 15, M.gold],
  ]) {
    cyl(pump, m, 0, 0, z, r, d, 'z')
  }
  tag(pump, 'FUEL', 72, 30, 0, 46, 0)
  for (const [g, path] of [
    [
      valve,
      [
        [0, 646, 2467],
        [0, 642, 2385],
        [96, 638, 2260],
        [96, 641, 2120],
      ],
    ],
    [
      bowl,
      [
        [96, 641, 2120],
        [69, 636, 2175],
        [-39, 611, 2198],
        [-89, 611, 2153],
      ],
    ],
    [
      pump,
      [
        [-89, 611, 1933],
        [-100, 620, 1851],
        [-20, 640, 1660],
        [90, 760, 1450],
        [150, 888, 1296],
      ],
    ],
  ]) {
    const p = path.map((a) =>
      V(...at(...a))
        .sub(g.position)
        .toArray(),
    )
    pipe(g, M.steel, p, 10)
    ferrules(g, M, p, 10)
    supply('supply', g.userData.id, path, 12)
  }
  supply(
    'supply',
    'pump',
    [
      [-89, 611, 2153],
      [-89, 611, 1933],
    ],
    10,
  )
  // Panel shelf and rear LRU trays. Each unit has its own touch target.
  function lru(g, txt, x, y, z, w, h, d) {
    plate(g, M.steel, x, y - h / 2, z, w + 17, 5, d + 10)
    plate(g, M.gun, x, y, z, w, h, d)
    for (const s of [-1, 1]) {
      plate(g, M.nickel, x + s * (w / 2 + 3), y - h * 0.37, z, 5, 13, d)
      for (const t of [-1, 1]) bolt(g, x + s * (w / 2 - 9), y + h / 2, z + t * (d / 2 - 10))
    }
    for (let i = -4; i <= 4; i++) plate(g, M.steel, x + i * w * 0.095, y + h / 2, z - d * 0.32, 3, 3, d * 0.22)
    tag(g, txt, w * 0.74, Math.min(34, h * 0.68), x, y + h / 2 + 1, z + d * 0.11)
    for (let j of [-1, 1]) {
      const p = x + j * w * 0.22
      plate(g, M.silver, p, y, z + d / 2, w * 0.32, h * 0.51, 12)
      plate(g, M.ink, p, y, z + d / 2 + 7, w * 0.27, h * 0.38, 4)
      for (let k = -2; k <= 2; k++) cyl(g, M.brass, p + k * 5, y, z + d / 2 + 10, 1.5, 7, 'z', null, 8)
    }
  }
  // Stations of the G1000 units after the location drawing in Garmin's DA 40 maintenance manual.
  const put = (id, ...p) => {
    const n = add(id)
    n.position.set(...p)
    return n
  }
  lru(put('adc', -162, 1140, 1925), 'GDC 74A', 0, 0, 0, 194, 69, 136)
  lru(put('gea', 224, 1180, 1925), 'GEA 71', 0, 0, 0, 181, 65, 128)
  // The AHRS stands on edge at the right of the rack. The rack holds the units upright, one behind the other.
  const ahrs = put('ahrs', 350, 960, 4211)
  lru(ahrs, 'GRS 77', 0, 0, 0, 145, 114, 204)
  ahrs.rotation.z = -Math.PI / 2
  const rack = put('rack', 171, 882, 4264)
  for (const s of [-1, 1]) plate(rack, M.silver, s * 112, 0, 0, 9, 253, 279)
  for (const [i, name] of ['GTX 345R', 'GIA 63  2', 'GIA 63  1'].entries()) {
    lru(rack, name, 0, (i - 1) * 82, 0, 199, 66, 257)
    badge(rack, name, 125, 27, 0, (i - 1) * 82, -129).rotation.y = Math.PI
  }
  rack.rotation.x = Math.PI / 2
  const gmu = add('gmu', 4870, 1081, 2610)
  plate(gmu, M.silver, 0, -20, 0, 146, 6, 146)
  for (const x of [-58, 58]) for (const z of [-58, 58]) bolt(gmu, x, -16, z)
  cyl(gmu, M.dark, 0, 3, 0, 55, 42, 'y')
  ring(gmu, M.steel, 0, 22, 0, 51, 4, 'y')
  tag(gmu, 'GMU 44', 67, 24, 0, 25, 0)
  badge(gmu, 'GMU 44', 101, 42, 0, -24, 0).rotation.x = Math.PI / 2
  const elt = put('elt', -120, 850, 4840)
  plate(elt, M.red, 0, 0, 0, 125, 65, 209)
  for (let t of [-1, 1]) plate(elt, M.black, 0, 0, t * 66, 129, 70, 24)
  tag(elt, 'ELT', 89, 43, 0, 34, 0)
  cyl(elt, M.gold, 0, 0, 109, 11, 20, 'z')
  pipe(
    elt,
    M.rubber,
    [
      [0, 0, 110],
      [0, 20, 165],
      [30, 220, 100],
      [70, 400, -150],
      [100, 490, -400],
      [118, 562, -600],
      [120, 642, -846],
    ],
    4,
  )
  // NAV and glideslope antenna inside the horizontal stabilizer.
  const dipole = put('navant', 0, 1908, 7540)
  box(dipole, M.dark, 0, 0, 30, 74, 26, 96, null, 4)
  for (const s of [-1, 1]) {
    rod(dipole, M.brass, [s * 30, 0, 0], [s * 590, 0, -88], 5.5)
    ring(dipole, M.nickel, s * 38, 0, -2, 8, 2, 'x')
  }
  const battery = add('battery', 330, 990, 1228)
  plate(battery, M.gun, 0, -8, 0, 157, 122, 124)
  plate(battery, M.dark, 0, 59, 0, 163, 14, 126)
  for (const s of [-1, 1]) {
    plate(battery, M.silver, s * 55, -4, 0, 14, 142, 128)
    cyl(battery, s > 0 ? M.red : M.black, s * 43, 71, -25, 11, 12, 'y')
    bolt(battery, s * 43, 78, -25)
  }
  badge(battery, '24 V', 74, 38, 0, 0, -65).rotation.y = Math.PI
  plate(battery, M.steel, -226, 66, 32, 84, 78, 64)
  pipe(
    battery,
    M.red,
    [
      [43, 78, -25],
      [36, 92, -31],
      [-60, 98, 10],
      [-150, 118, 34],
      [-214, 128, 34],
      [-226, 102, 32],
    ],
    6,
  )
  pipe(
    battery,
    M.black,
    [
      [-43, 78, -25],
      [-44, 92, 6],
      [-40, 92, 50],
      [-40, 84, 66],
    ],
    6,
  )
  const horn = add('horn', -390, 1210, 1596)
  cyl(horn, M.dark, 0, 0, 0, 33, 91, 'z')
  for (const z of [-43, 43]) ring(horn, M.nickel, 0, 0, z, 32, 4, 'z')
  // The same two lamps that stand behind the window of the closed wing.
  wingLamps(add('lamps'), finishes(false))
  // Route colors encode systems, not wire insulation. Pneumatic runs stay static.
  for (const s of [-1, 1])
    route(
      'air',
      'tube',
      'pitot',
      [
        [-3300, 738, 2390],
        [-3300, 870, 2423],
        [-3190, 943, 2430 + s * 22],
        [-1130, 756, 2420 + s * 22],
        [-620, 701, 2420 + s * 22],
        [-471, 768, 2214],
        [-463 + s * 23, 991, 1758],
        V(-202 + s * 27, 1140, 1856),
      ],
      s < 0 ? green : blue,
      11,
    )
  route(
    'air',
    'horn',
    'stall',
    [
      [-2100, 804, 2135],
      [-2090, 820, 2230],
      [-495, 699, 2220],
      [-419, 810, 2061],
      [-390, 1150, 1801],
      [-390, 1210, 1596],
    ],
    gold,
    11,
  )
  route(
    'avionics',
    'ahrs',
    'gmu',
    [
      [4870, 1081, 2610],
      [4180, 1018, 2805],
      [750, 723, 2810],
      [290, 728, 3140],
      V(330, 800, 3800),
      V(352, 880, 4120),
      V(350, 960, 4211),
    ],
    violet,
    16,
    'data',
  )
  route(
    'avionics',
    'ahrs',
    'ahrs',
    [
      V(350, 960, 4211),
      V(60, 790, 3860),
      [-171, 746, 3190],
      [-271, 750, 2040],
      [-230, 1161, 1834],
    ],
    violet,
    13,
    'data',
  )
  route(
    'avionics',
    'adc',
    'adc',
    [
      V(-162, 1140, 1925),
      [-315, 1034, 1827],
      [-312, 704, 2611],
      [-270, 699, 3543],
      V(80, 790, 4010),
      V(350, 960, 4211),
    ],
    blue,
    12,
    'data',
  )
  route(
    'avionics',
    'gia',
    'gea',
    [
      V(224, 1180, 1925),
      [375, 996, 1936],
      [325, 694, 3013],
      V(290, 800, 3900),
      V(171, 882, 4264),
    ],
    gold,
    13,
    'data',
  )
  route(
    'avionics',
    'gia',
    'rack',
    [
      V(171, 882, 4264),
      V(-60, 790, 3930),
      [-219, 691, 3221],
      [164, 685, 2188],
      [230, 1161, 1834],
    ],
    green,
    11,
    'data',
  )
  // Up the post between canopy and rear door, just inside the skin.
  const post = (z) => [1.4, 1.2, 1.05, 0.9, 0.75, 0.6, 0.45, 0.3].map((a) => skin(z, a, -44).toArray())
  // Antenna cables. Which unit each antenna serves is certain, the cable runs are approximate.
  for (const [id, ...pts] of [
    ['com1', [171, 760, 4346], [90, 830, 4430], [30, 1130, 4486], [0, 1362, 4500]],
    ['com2', [171, 760, 4264], [110, 722, 4240], [0, 688, 4215]],
    ['gps', [200, 760, 4346], [420, 850, 4180], [470, 1000, 3850], [552, 1060, 3300], ...post(3022), [43, 1734, 2976]],
    ['gps', [200, 760, 4264], [400, 830, 4150], [458, 990, 3850], [540, 1046, 3300], ...post(3000), [43, 1728, 2968], [-43, 1734, 2968]],
    ['lband', [171, 760, 4182], [80, 716, 4000], [20, 655, 3500], [0, 632, 3000], [0, 622, 2833]],
    ['marker', [20, 1180, 1960], [60, 930, 2010], [40, 760, 2060], [0, 680, 2095]],
    ['navant', [171, 760, 4346], [120, 860, 4700], [30, 900, 5600], [0, 905, 6700], [0, 1050, 7140], [0, 1500, 7420], [0, 1896, 7590]],
  ])
    route('avionics', 'rf', id, pts.map((p) => V(...p)), pink, 7)
  route(
    'power',
    'gen',
    'alternator',
    [
      [130, 940, 540],
      [262, 852, 640],
      [330, 850, 1070],
      [139, 1149, 1232],
      [0, 1141, 1630],
    ],
    gold,
    14,
    'power',
  )
  route(
    'power',
    'battery',
    'battery',
    [
      [351, 1230, 1145],
      [159, 1213, 1194],
      [0, 1141, 1630],
    ],
    gold,
    16,
    'power',
  )
  route(
    'power',
    'panel',
    'pfd',
    [
      [0, 1141, 1630],
      [-232, 1161, 1836],
    ],
    blue,
    13,
    'power',
  )
  route(
    'power',
    'lamps',
    'lamps',
    [
      [0, 1141, 1630],
      [-321, 1048, 1745],
      [-620, 743, 2230],
      [-4330, 1028, 2350],
      [-4452, 1034, 2272],
    ],
    blue,
    12,
    'power',
  )
  route(
    'power',
    'lamps',
    'lamps',
    [
      [-4330, 1028, 2350],
      [-4540, 1048, 2342],
      [-4648, 1052, 2272],
    ],
    blue,
    8,
    'power',
  )
  for (const n of Object.values(nodes)) pack(n)
  function trace(key, pts) {
    if (!/^(feed|meter|fuel[1-4])$/.test(key)) return
    supply(
      'supply',
      key === 'feed' ? 'mech' : key === 'meter' ? 'servo' : 'divider',
      pts.map(([x, y, z]) => [x, y + 1120, z + 731]),
      key === 'feed' ? 10 : 6,
    )
  }
  const q = new T.Matrix4(),
    p = V()
  function draw(s, i, view, show) {
    const state = {
      nav: s.light && i.main,
      lamps: i.main && (s.landing || s.taxi),
      battery: i.essential && !i.gen,
      gen: i.gen,
      panel: i.essential,
      ahrs: i.essential && !s.ahrs,
      adc: i.essential && !s.adc,
      gia: i.essential,
      L: s.tank === 'L',
      R: s.tank === 'R',
      supply: s.tank !== 'OFF',
    }
    for (const { system, key, solid, halo, flow, mat, count, curve, ink, mode } of tracks) {
      const display = show && view === system
      solid.visible = display
      halo.visible = flow.visible = false
      if (!display) continue
      const active = !mode || state[key]
      mat.color.setHex(active ? ink : 0x526578)
      halo.visible = active
      // Pressure with the mixture at cutoff is not continuous nozzle flow.
      flow.visible = !!(active && mode && (mode !== 'flow' || i.meter))
      if (!flow.visible) continue
      const offset = (mode === 'flow' ? s.flowTurns * 0.053 : s.time * 0.55) / curve.getLength()
      for (let j = 0; j < count; j++) {
        curve.getPointAt((j / count + offset) % 1, p)
        flow.setMatrixAt(j, q.makeTranslation(p.x, p.y, p.z))
      }
      flow.instanceMatrix.needsUpdate = true
    }
  }
  return { nodes, trace, draw }
}
