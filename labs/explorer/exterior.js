// DA 40 Lycoming exterior for the explorer. Airframe convention in mm,
// +x starboard, +y up, +z aft. Stations follow aircraft/model/body.py.
// Section shapes, clearances and fittings are visual approximations.
// References: Diamond 6.02.01 Rev 7, ch 06, 12, 21, 28, 52, 56, 71, 78.
// N876BR left and right side photo references are listed in the guide.
import * as T from 'three'
import { V, group, mesh, box, cyl, ring, rod, pi, tau } from '../constant-speed/workshop.js'
import { pack } from '../compartment/installation.js'
const { cos, sin, abs, sqrt, pow, atan2 } = Math
const lerp = T.MathUtils.lerp
const rad = pi / 180
const sample = (n, f) => Array.from({ length: n + 1 }, (_, j) => f(j / n))
const clamp = (t) => T.MathUtils.clamp(t, 0, 1)
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))

// Monotone Hermite interpolation matches the baked hinge and frame stations.
function spline(rows) {
  const slopes = rows.map((row, i) =>
    row.map((_, k) => {
      const sec = (j) => (rows[j + 1][k] - rows[j][k]) / (rows[j + 1][0] - rows[j][0])
      if (!i) return sec(0)
      if (i === rows.length - 1) return sec(i - 1)
      const a = sec(i - 1),
        b = sec(i)
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
    }),
  )
  return (t) => {
    let j = 0
    while (j < rows.length - 2 && rows[j + 1][0] < t) j++
    const a = rows[j],
      b = rows[j + 1],
      h = b[0] - a[0],
      u = clamp((t - a[0]) / h)
    return a
      .slice(1)
      .map(
        (v, k) =>
          lerp(v, b[k + 1], smooth(u)) + h * u * (1 - u) * ((1 - u) * slopes[j][k + 1] - u * slopes[j + 1][k + 1]),
      )
  }
}
const section = spline([
  [420, 415, 1107, 1371, 792],
  [510, 480, 1102, 1410, 742],
  [680, 500, 1090, 1429, 680],
  [965, 511, 1080, 1431, 618],
  [1260, 523, 1070, 1421, 550],
  [1450, 545, 1060, 1426, 518],
  [1630, 563, 1042, 1510, 496],
  [1990, 595, 1024, 1694, 477],
  [2280, 610, 1025, 1768, 465],
  [2680, 615, 1036, 1785, 463],
  [3020, 601, 1053, 1764, 484],
  [3390, 565, 1072, 1685, 532],
  [3750, 507, 1091, 1552, 599],
  [4170, 425, 1104, 1418, 694],
  [4760, 322, 1108, 1309, 789],
  [5440, 232, 1108, 1242, 858],
  [6150, 171, 1100, 1206, 906],
  [6770, 126, 1074, 1171, 920],
  [7220, 97, 1051, 1143, 928],
  [7570, 47, 1030, 1114, 973],
  [7680, 12, 1030, 1060, 1006],
])
function skin(t, a, e = 0) {
  const [w, y, top, base] = section(t),
    k = 1 - 0.32 * smooth((1260 - t) / 280)
  const curve = (v) => Math.sign(v) * pow(abs(v), k)
  return V((w + e) * curve(sin(a)), y + ((cos(a) >= 0 ? top - y : y - base) + e) * curve(cos(a)), t)
}
function sheet(g, m, n, j, fn) {
  const p = [],
    ix = [],
    uv = []
  for (let i = 0; i <= n; i++)
    for (let k = 0; k <= j; k++) {
      const a = i * (j + 1) + k,
        b = a + j + 1
      p.push(...fn(i / n, k / j).toArray())
      uv.push(i / n, k / j)
      if (i < n && k < j) ix.push(a, b, a + 1, b, b + 1, a + 1)
    }
  const geo = new T.BufferGeometry()
  geo.setIndex(ix)
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return mesh(g, geo, m)
}
function bead(g, m, r, n, f) {
  const path = new T.CatmullRomCurve3(sample(n, f))
  return mesh(g, new T.TubeGeometry(path, n * 2, r, 7, false), m)
}
// A compact studio reflection map for the software renderer. The GPU
// renderer uses the explorer's PMREM lights and physically shaded acrylic.
function reflection() {
  const n = 128,
    data = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1,
        y = (j * 2) / n - 1,
        z = sqrt(Math.max(0, 1 - x * x - y * y))
      const sky = smooth((y + 0.1) / 0.8)
      const strip = (u, w) => Math.exp((-u * u) / (w * w))
      const t =
        0.63 * strip(y - 0.32 + 0.16 * x, 0.069) * strip(x, 0.71) +
        0.34 * strip(x + 0.47, 0.085) * strip(y - 0.12, 0.54) +
        0.12 * strip(y + 0.135, 0.03) +
        0.47 * (1 - z) ** 2
      const k = 4 * (j * n + i)
      data[k] = Math.min(255, 14 + 48 * sky + 235 * t)
      data[k + 1] = Math.min(255, 29 + 63 * sky + 241 * t)
      data[k + 2] = Math.min(255, 43 + 70 * sky + 245 * t)
      data[k + 3] = 255
    }
  const tex = new T.DataTexture(data, n, n)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return new T.MeshMatcapMaterial({
    matcap: tex,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.43,
    depthWrite: false,
  })
}
function finishes(soft) {
  const mat = (color, metalness = 0.08, roughness = 0.34, params = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide, ...params })
  const white = mat(0xf7f8f5, 0.1, 0.24, { name: 'Porcelain' })
  const glass = soft
    ? reflection()
    : mat(0x395367, 0.39, 0.12, { transparent: true, opacity: 0.43, depthWrite: false })
  return {
    white,
    glass,
    brass: mat(0xac8445, 0.59, 0.29),
    shadow: mat(0x8a979e),
    trim: mat(0x3e4547),
    charcoal: mat(0x262d32),
    dark: mat(0x0b141b),
    black: mat(0x05090e),
    green: mat(0x008450, 0.23, 0.24),
    edge: mat(0xc6ced1),
    metal: mat(0xa4acb1, 0.74, 0.24),
    bolt: mat(0x6a7476, 0.68, 0.28),
    grip: mat(0x424a4e, 0.04, 0.88),
    tread: mat(0x969ea0, 0.03, 0.79),
    red: mat(0xc22223, 0.32, 0.22),
    heat: mat(0x775143, 0.68, 0.36),
    shade: mat(0x34393f, 0.1, 0.55, { transparent: true, opacity: 0.7, depthWrite: false }),
  }
}

// Surface coordinates run aft from nose to lip and across the inlet.
// The surrounding shell ends at the shoulders. No intact skin covers the
// ramp, diverging sidewalls or throat, even when viewed at grazing angles.
function duct(g, m, face, half, depth, fin) {
  const w = (u) => half * (0.058 + (0.942 * smooth(u * 0.86 + 0.04)) / smooth(0.9))
  const floor = (u, v) => face(u, v * w(u), depth * u * (0.78 + 0.22 * u))
  sheet(g, m.shadow, 24, 8, (u, v) => floor(u, 2 * v - 1))
  for (const side of [-1, 1]) {
    sheet(g, m.trim, 24, 3, (u, v) => face(u, side * w(u), depth * u * (0.78 + 0.22 * u) * v))
    bead(g, m.white, 1.4, 18, (u) => face(u, side * w(u), 0))
  }
  sheet(g, m.black, 18, 3, (v, d) => face(1, (2 * v - 1) * half, depth * d))
  bead(g, m.edge, 2.2, 14, (v) => face(1, (2 * v - 1) * half, 0))
  if (fin) sheet(g, m.white, 18, 2, (u, v) => face(u, 0, depth * u * v))
  return w
}
function step(g, m, s) {
  // Short outward-canted post with an outboard tread. The two steps
  // are forward of the stub wings. AMM 12-10 identifies the LH step.
  const foot = skin(1960, s * 135 * rad)
  const bottom = V(s * 539, 441, 1974)
  const pad = group(g, ...foot.toArray())
  pad.rotation.z = s * 0.76
  box(pad, m.edge, 0, 0, 0, 80, 9, 91, null, 4)
  box(pad, m.white, 0, -5, 0, 73, 9, 88, null, 4)
  for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(pad, m.bolt, 27 * a, -11, b * 33, 4.4, 5, 'y', null, 6)
  rod(g, m.white, foot.toArray(), bottom.toArray(), 17.5, null, 24)
  rod(g, m.metal, bottom.toArray(), bottom.clone().lerp(foot, 0.13).toArray(), 18, null, 24)
  const tread = group(g, bottom.x + 64 * s, bottom.y - 7, bottom.z - 24)
  box(tread, m.white, 0, 0, 0, 172, 13, 102, null, 6)
  box(tread, m.metal, 0, 6, 0, 168, 3, 100, null, 1.5)
  box(tread, m.grip, s * 14, 8, 0, 128, 3.5, 91, null, 1)
  for (let k = 0; k < 11; k++) box(tread, m.trim, s * (-43 + k * 11), 10, 0, 4, 1.6, 83, null, 0.7)
  for (const x of [-40, 67]) for (const z of [-36, 36]) cyl(tread, m.metal, s * x, 10, z, 3, 1, 'y', null, 10)
}
function livery(g, m, s) {
  // Fleet-inspired sweep. No registration, serial or tail-specific markings.
  for (const [c, rows] of [
    [
      m.green,
      [
        [1515, 128, 0],
        [1610, 126, 4.3],
        [1860, 117, 3.8],
        [2230, 106, 2.8],
        [2690, 101, 2.45],
        [3210, 101, 2.7],
        [3780, 108, 3.6],
        [4550, 122, 4.6],
        [5310, 131, 4.6],
        [5880, 131, 0],
      ],
    ],
    [
      m.trim,
      [
        [2670, 108, 0],
        [3080, 110, 1.95],
        [3470, 117, 3.1],
        [3970, 128, 4.6],
        [4660, 136, 4.5],
        [5270, 143, 0],
      ],
    ],
    [
      m.shadow,
      [
        [3570, 102, 0],
        [3970, 103, 2.2],
        [4580, 110, 2.9],
        [4980, 107, 0],
      ],
    ],
  ]) {
    const stroke = spline(rows)
    sheet(g, c, 92, 6, (u, v) => {
      const z = lerp(rows[0][0], rows.at(-1)[0], u),
        [a, w] = stroke(z)
      return skin(z, s * (a + w * (2 * v - 1)) * rad, 2)
    })
  }
}
// The duct and the cut in the outer skin use the very same surface.
export const forwardFace = (s, u, v, d) => skin(1325 + 187 * u, s * (115 * rad - v / 537), -d)
function hull(make, m, s, flags) {
  const shell = make('Composite_shell', 'body')
  const side = s < 0 ? 'L' : 'R'
  const band = (a, b, start, end, n, j) =>
    sheet(shell, m.white, n, j, (u, v) => skin(lerp(a, b, u), s * lerp(start, end, v) * rad))
  band(1260, 1325, 90, 180, 4, 32)
  band(1512, 7678, 90, 180, 159, 32)
  band(1260, 1410, 0, 90, 6, 38)
  band(3650, 7678, 0, 90, 108, 38)
  const inlet = make('Composite_shell', 'naca' + side)
  const plain = make('Composite_shell', 'body')
  flags.push([inlet, 'vents', true], [plain, 'vents', false])
  // The splitter runs fore and aft, between the two curved recesses.
  const face = (u, v, d) => forwardFace(s, u, v, d)
  const w = duct(inlet, m, face, 58, 43, true)
  sheet(plain, m.white, 14, 32, (u, v) => face(u, lerp(-65, 25, v) * rad * 537, 0))
  for (const k of [-1, 1])
    sheet(inlet, m.white, 24, k === 1 ? 12 : 25, (u, v) =>
      face(u, k * lerp(w(u), (k === 1 ? 25 : 65) * rad * 537, v), 0),
    )
  // Very narrow upstream edge.
  sheet(inlet, m.white, 1, 3, (u, v) => face(u * 0.004, lerp(-w(0), w(0), v), 0))
  // Door rebate, weather seal and inner lining revealed when the doors lift.
  const ledge = (z, h, e) => skin(z, s * (pi / 2 + h), e)
  for (const [start, end] of [
    [1831, 2676],
    [2805, 3645],
  ]) {
    const edge = (h, e) => (u) => ledge(lerp(start, end, u), h, e)
    sheet(shell, m.white, 36, 3, (u, v) => edge(0.005, lerp(0, -47, v))(u))
    sheet(shell, m.edge, 36, 8, (u, v) => edge(lerp(0.005, 0.234, v), -47)(u))
    bead(shell, m.charcoal, 5, 32, edge(0, -18))
    bead(shell, m.trim, 3, 32, edge(0.01, -44))
    for (const z of [start + 33, end - 33]) {
      box(shell, m.metal, ...ledge(z, 0, -28).toArray(), 26, 4, 44, null, 1.5)
      cyl(shell, m.bolt, ...ledge(z, -0.005, -28).toArray(), 6, 3, 'y')
    }
  }
  livery(shell, m, s)
  step(make('Composite_shell', 'step' + side), m, s)
  if (s < 0) {
    for (const [z, r, h] of [
      [3890, 61, 25],
      [4130, 62, 28],
      [4350, 51, 17],
    ]) {
      const cap = mesh(shell, new T.SphereGeometry(1, 28, 12), m.white, ...skin(z, 0).toArray())
      cap.scale.set(r * 0.69, h, r)
      cap.rotation.x = 0.27
    }
    rod(
      shell,
      m.charcoal,
      skin(4120, 0).toArray(),
      skin(4120, 0)
        .add(V(0, 240, 115))
        .toArray(),
      5,
    )
    rod(
      shell,
      m.white,
      skin(4565, pi).toArray(),
      skin(4565, pi)
        .add(V(0, -130, 78))
        .toArray(),
      6,
    )
  }
}

// The rail, handle and both window inserts are children of their actual
// animated frames. Do not copy the motion curves into the glazing.
function catchHandle(g, m, z) {
  const pivot = skin(z, -1.535, 10)
  const h = group(g, ...pivot.toArray())
  h.rotation.y = atan2(skin(z + 30, -1.535).x - skin(z - 30, -1.535).x, 60)
  box(h, m.shadow, 0, 1, 0, 7, 33, 136, null, 3)
  box(h, m.dark, -3, 2, 0, 6, 21, 126, null, 3)
  box(h, m.red, -8, 2, 2, 11, 17, 114, null, 4)
  cyl(h, m.red, -9, 2, -49, 12, 13, 'x')
  cyl(h, m.metal, -16, 2, -49, 4.2, 2, 'x')
  box(h, m.bolt, -10, 2, 39, 8, 16, 27, null, 4)
  cyl(h, m.metal, -3, 20, -94, 12, 10, 'x')
  cyl(h, m.charcoal, -9, 20, -94, 7, 3, 'x')
  box(h, m.edge, -11, 20, -94, 2, 2, 9, null, 1)
  box(h, m.trim, 30, 7, -5, 18, 20, 128, null, 7)
}
function frontGlass(make, m, s, options) {
  const parent = 'Forward_canopy'
  const g = make(parent, 'canopy'),
    arch = make('Cabin_arch', 'body')
  const leading = (a) => 1410 + 430 * smooth((a - 0.59) / 1.03)
  const trailing = (a) => 2709 - 40 * (a / 1.57) ** 2
  const rounding = (a, h, r) => r * (1 - sqrt(1 - clamp(((a - h) * 700) / r) ** 2))
  const lo = (a) => leading(a) + 39 + rounding(a, 1.346, 67)
  const hi = (a) => trailing(a) - 34 - rounding(a, 1.293, 104)
  const sill = 1.441
  const band = (o, mat, a, b, l, r, rows = 30, cols = 22, offset = 0) =>
    sheet(o, mat, rows, cols, (u, v) => {
      const theta = lerp(a, b, u)
      return skin(lerp(l(theta), r(theta), v), s * theta, offset)
    })
  band(arch, m.white, 0, pi / 2, () => 1410, leading, 40, 13)
  band(arch, m.white, 0, pi / 2, trailing, () => 2804, 36, 6)
  band(g, m.white, 0, sill, leading, lo, 60, 4, 3)
  band(g, m.white, 0, sill, hi, trailing, 60, 5, 3)
  band(g, m.white, sill, pi / 2, leading, trailing, 6, 32, 3)
  for (const edge of [leading, trailing]) {
    bead(g, m.trim, 2.2, 42, (u) => skin(edge((u * pi) / 2), (s * u * pi) / 2, 4))
    bead(g, m.white, 10, 42, (u) => skin(edge((u * pi) / 2), (s * u * pi) / 2, -7))
  }
  for (const edge of [lo, hi]) bead(g, m.charcoal, 3, 48, (u) => skin(edge(u * sill), s * u * sill, 3))
  const along = (a, e) => (u) => skin(lerp(leading(a), trailing(a), u), s * a, e)
  bead(g, m.trim, 2.7, 26, along(pi / 2, 4))
  bead(g, m.white, 13, 26, along(pi / 2, -10))
  bead(g, m.trim, 2.7, 24, (u) => skin(lerp(lo(sill), hi(sill), u), s * sill, 3))

  // Rounded triangular direct-vision light, bottom hinge knuckles and
  // upper latch. The optional RH insert swaps with unbroken acrylic.
  const a0 = 1.117,
    a1 = 1.425
  const cut = (a) => {
    const h = (a - a0) / (a1 - a0),
      t = 2 * h - 1
    const rr = sqrt(Math.max(0, 1 - abs(t) ** 9))
    return [2016 + 120 * (1 - h) ** 2 + 24 * (1 - rr), 2309 - 13 * (1 - h) - 26 * (1 - rr)]
  }
  const left = (a) => cut(a)[0],
    right = (a) => cut(a)[1]
  band(g, m.glass, 0, a0, lo, hi, 32, 36, 2)
  band(g, m.glass, a1, sill, lo, hi, 3, 22, 2)
  band(g, m.glass, a0, a1, lo, left, 24, 8, 2)
  band(g, m.glass, a0, a1, right, hi, 24, 9, 2)
  const panel = make(parent, s < 0 ? 'dvL' : 'dvR')
  if (s > 0) {
    const plain = make(parent, 'canopy')
    band(plain, m.glass, a0, a1, left, right, 24, 12, 2)
    options.push([plain, 'rightWindow', false], [panel, 'rightWindow', true])
  }
  band(panel, m.glass, a0, a1, left, right, 24, 12, 4)
  for (const edge of [left, right]) {
    bead(panel, m.charcoal, 4, 28, (u) => {
      const a = lerp(a0, a1, u)
      return skin(edge(a), s * a, 6)
    })
    bead(panel, m.edge, 1.6, 28, (u) => {
      const a = lerp(a0, a1, u)
      return skin(edge(a), s * a, 9)
    })
  }
  for (const a of [a0, a1]) bead(panel, m.charcoal, 4, 12, (u) => skin(lerp(left(a), right(a), u), s * a, 6))
  for (const z of [2105, 2225]) {
    const hinge = group(panel, ...skin(z, s * a1, 9).toArray())
    hinge.rotation.z = s * 0.15
    box(hinge, m.metal, 0, 1, 0, 6, 21, 44, null, 2)
    cyl(hinge, m.metal, 5 * s, 0, 0, 5.4, 46, 'z')
    for (const k of [-1, 1]) cyl(hinge, m.bolt, 5 * s, 0, 12 * k, 5.7, 3, 'z', null, 12)
  }
  const latch = group(panel, ...skin(2218, s * a0, 5).toArray())
  latch.rotation.z = s * 0.43
  box(latch, m.metal, 0, 14, 0, 9, 23, 43, null, 3)
  cyl(latch, m.charcoal, s * 4, -6, 0, 12, 12, 'x')
  cyl(latch, m.metal, s * 11, -6, 0, 6, 4, 'x')
  box(latch, m.trim, -s * 21, -15, 0, 18, 53, 13, null, 5)

  // Screened crown above the pilots (56-10-00 Fig 1).
  band(
    g,
    m.shade,
    0,
    0.63,
    (a) => 2090 + 196 * (1 - sqrt(1 - (a / 0.63) ** 4)),
    (a) => hi(a) - 3,
    32,
    21,
    -2,
  )
}
function rearGlass(make, m, s) {
  const left = s < 0,
    door = 'Left_rear_door'
  const g = make(left ? door : 'Cabin_arch', left ? 'door' : 'fixed')
  const seam = left ? 0.28 : 0
  const t0 = 2804,
    t1 = 3650
  if (left) sheet(make('Cabin_arch', 'body'), m.white, 26, 10, (u, v) => skin(lerp(t0, t1, u), -v * seam, 2))
  // High arch at the post. The rear window tapers upward to a round
  // end while the roof and lower white sill remain part of the door.
  const outline = spline([
    [2863, 0.84, 1.28],
    [2875, 0.669, 1.364],
    [2918, 0.556, 1.431],
    [3010, 0.545, 1.432],
    [3290, 0.58, 1.354],
    [3470, 0.635, 1.24],
    [3550, 0.714, 1.139],
    [3579, 0.805, 1.05],
    [3588, 0.914, 0.933],
  ])
  const band = (a, b, l, r, mat, n = 38, j = 12) =>
    sheet(g, mat, n, j, (u, v) => {
      const z = lerp(a, b, u)
      return skin(z, s * lerp(l(z), r(z), v), 3)
    })
  const top = () => seam,
    bot = () => pi / 2,
    lo = (z) => outline(z)[0],
    hi = (z) => outline(z)[1]
  band(t0, 2863, top, bot, m.white, 5, 26)
  band(3588, t1, top, bot, m.white, 6, 26)
  band(2863, 3588, top, lo, m.white, 75)
  band(2863, 3588, lo, hi, m.glass, 75, 22)
  band(2863, 3588, hi, bot, m.white, 75)
  for (const f of [lo, hi])
    bead(g, m.trim, 3.2, 76, (u) => {
      const z = lerp(2863, 3588, u)
      return skin(z, s * f(z), 3)
    })
  for (const z of [2863, 3588]) bead(g, m.trim, 3, 12, (u) => skin(z, s * lerp(lo(z), hi(z), u), 4))
  if (!left) return
  for (const z of [t0, t1])
    for (const [c, r, e] of [
      [m.trim, 2.4, 4],
      [m.white, 10, -7],
    ])
      bead(g, c, r, 28, (u) => skin(z, -lerp(seam, pi / 2, u), e))
  for (const a of [seam, pi / 2]) {
    bead(g, m.trim, 2.3, 29, (u) => skin(lerp(t0, t1, u), -a, 4))
    bead(g, m.white, 12, 29, (u) => skin(lerp(t0, t1, u), -a, -10))
  }
  for (const z of [2920, 3500]) {
    const h = group(g, ...skin(z, -seam, 5).toArray())
    h.rotation.x = z > 3300 ? 0.34 : 0.08
    h.rotation.z = 0.3
    box(h, m.white, 0, 0, 0, 58, 10, 81, null, 4)
    cyl(h, m.metal, 0, 5, 0, 5.5, 80, 'z')
    for (const k of [-1, 1]) cyl(h, m.bolt, 0, 5, k * 21, 6.4, 4, 'z')
  }
}

// 71-10-00 Fig 1. A rolled rim blends each cooling mouth into the front
// face. The fuel injector air intake is centered below the spinner.
function cowling(make, m) {
  const host = 'Split_engine_cowl'
  const c = make(host, 'cowl')
  sheet(c, m.white, 48, 104, (u, v) => skin(420 + 840 * u, v * tau))
  bead(c, m.trim, 1.8, 100, (u) => skin(1259, u * tau, 1))
  for (const s of [-1, 1]) {
    const edge = (u) => (u < 0.72 ? skin(420, (pi * s * u) / 0.72) : V(0, lerp(792, 1371, (u - 0.72) / 0.28), 420))
    const lip = (u, r, d) => {
      const point = edge(u)
      const a = atan2(point.y - 1120, abs(point.x) - 277)
      const x = 277 + r * 99 * cos(a)
      return V(s * x, 1120 + r * 73 * sin(a) + 0.16 * (x - 277), 383 + 0.16 * (x - 277) + d)
    }
    sheet(c, m.white, 100, 9, (u, v) => lip(u, 1.19, 0).lerp(edge(u), v))
    sheet(c, m.white, 100, 10, (u, v) => lip(u, 1.19 - 0.19 * sin((v * pi) / 2), 12 * (1 - cos((v * pi) / 2))))
    sheet(c, m.shadow, 100, 4, (u, v) => lip(u, 1 - 0.06 * v, 12 + 19 * v))
    sheet(c, m.dark, 100, 4, (u, v) => lip(u, 0.94 - 0.18 * v, 31 + 34 * v))
    sheet(c, m.black, 100, 2, (u, v) => lip(u, 0.76 * (1 - v), 65))
    if (s > 0) {
      const splitter = (u) => V(199 + 148 * u, 1095 + 24 * u, 400 + 25 * u)
      bead(c, m.edge, 2.6, 16, splitter)
    }
    const seam = (u) => skin(422 + 837 * u, s * (1.59 - 0.53 * (1 - smooth(u / 0.3))), 2)
    bead(c, m.trim, 1.65, 48, seam)
    for (let k = 0; k < 7; k++) {
      const p = seam(0.155 + 0.13 * k)
      cyl(c, m.bolt, ...p.toArray(), 5.1, 4, 'x', null, 16)
      box(c, m.dark, p.x + s * 2.4, p.y, p.z, 1.5, 1.4, 7)
    }
  }
  // Contoured lower scoop and the induction opening.
  const contour = (v) => Math.sign(v) * pow(abs(v), 0.55)
  const arc = (u, w, h, y, z) => V(w * contour(cos(tau * u)), y + h * contour(sin(tau * u)), z)
  sheet(c, m.white, 48, 10, (u, v) => arc(u, 104 + 60 * v, 52 + 27 * v, 844 - 84 * v, 384 + 266 * v))
  sheet(c, m.white, 48, 6, (u, v) => arc(u, 104 - 22 * v, 52 - 24 * v, 844, 384 - 6 * sin(pi * v)))
  sheet(c, m.black, 48, 3, (u, v) => arc(u, 82 * (1 - v), 28 * (1 - v), 844, 384 + 17 * v))
  const hatch = make(host, 'oilDoor')
  const point = (u, f, d) => skin(1055 + f * 86 * sin(tau * u), 0.417 + f * 0.172 * cos(tau * u), d)
  sheet(hatch, m.white, 56, 6, (u, v) => point(u, v, 4))
  bead(hatch, m.trim, 2.5, 52, (u) => point(u, 1, 3))
  const stud = point(0.5, 0.78, 6)
  cyl(hatch, m.bolt, ...stud.toArray(), 9, 5, 'y')
  box(hatch, m.charcoal, stud.x, stud.y + 3, stud.z, 12, 1.2, 2)
  const hinge = point(0, 0.985, 7)
  cyl(hatch, m.metal, ...hinge.toArray(), 4.5, 53, 'z')
  for (const k of [-1, 1]) cyl(hatch, m.bolt, hinge.x, hinge.y, hinge.z + 14 * k, 4.8, 3, 'z')
  // AMM 78-00. Continue the shared muffler's outlet below the cowl.
  const out = make(host, 'exhaust')
  const tip = V(181, 477, 978),
    axis = V(24, -96, 75).normalize()
  rod(out, m.heat, [133, 669, 828], tip.toArray(), 29, null, 36)
  for (const [r, d, c] of [
    [29, 2, m.metal],
    [26.5, 3.1, m.black],
  ]) {
    const obj = cyl(out, c, ...tip.clone().addScaledVector(axis, d).toArray(), r, 2, 'y')
    obj.quaternion.setFromUnitVectors(V(0, 1, 0), axis)
  }
}

// Same half section and dihedral as aircraft/model/foils.py. Resurface
// only the lower inboard panel of the left wing so the inlet cuts through.
function foil(x, f, face, offset = 0) {
  const h = 5 * (0.2969 * sqrt(f) - 0.126 * f - 0.3516 * f ** 2 + 0.2843 * f ** 3 - 0.1015 * f ** 4)
  return V(
    x,
    678 + (abs(x) - 455) * Math.tan(5 * rad) + 1280 * (0.033 * sin(pi * f) - 0.028 * f + face * 0.143 * h) + offset,
    2110 + (abs(x) - 435) * 0.01746 + 1280 * f,
  )
}
const start = 0.022,
  end = 0.178,
  center = -819
export const stubFace = (u, v, d) => foil(center + v, lerp(start, end, u), -1, d)
function stub(make, body, m) {
  const parent = 'Lower_wing_L'
  const wing = body.getObjectByName(parent)
  const skinMesh = wing.children.find((o) => o.material?.name === 'Underwing')
  const geo = skinMesh.geometry,
    ix = geo.index
  const x = (i) =>
    abs(V().fromBufferAttribute(geo.attributes.position, ix.getX(i)).applyMatrix4(skinMesh.matrixWorld).x)
  const kept = []
  for (let i = 0; i < ix.count; i += 3) {
    const mid = (x(i) + x(i + 1) + x(i + 2)) / 3
    if (mid < 0.585 || mid > 2.57) kept.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2))
  }
  geo.setIndex(kept)
  const lower = skinMesh.material.clone()
  lower.side = T.DoubleSide
  const g = make(parent, 'wingL')
  const intake = make(parent, 'stub')
  const face = stubFace
  const w = duct(intake, m, face, 61, 36, false)
  const f = (a, b, v) => lerp(a, b, (1 - cos(pi * v)) / 2)
  for (const [a, b, n] of [
    [0, start, 9],
    [end, 0.764, 28],
  ]) {
    sheet(g, lower, n, 14, (u, v) => foil(lerp(-585, -2570, v), f(a, b, u), -1))
  }
  for (const sign of [-1, 1])
    sheet(g, lower, 24, 14, (u, v) => face(u, lerp(sign * w(u), (sign < 0 ? -2570 : -585) - center, v), 0))
}
function wingDetails(make, m, s) {
  const side = s < 0 ? 'L' : 'R'
  const host = 'Upper_wing_' + side
  const walk = make(host, 'walk' + side)
  const fairing = make(host, 'wing' + side)
  // Blend the airfoil into the cabin and run the wing joint around the
  // leading edge. These parts rise with the top skin in Separate.
  sheet(fairing, m.white, 54, 14, (u, v) => {
    const f = (0.762 * (1 - cos(pi * u))) / 2
    const r = foil(641 * s, f, 1)
    const [w, belt, , base] = section(r.z)
    const depth = 75 * (1 - 0.68 * smooth((f - 0.53) / 0.232))
    const inner = w * sqrt(1 - ((r.y + depth - belt) / (belt - base)) ** 2) - 6
    const x = lerp(inner, 641, 1 - cos((v * pi) / 2))
    return foil(s * x, f, 1, depth * (1 - sin((v * pi) / 2)) + 1)
  })
  bead(fairing, m.shadow, 1.45, 44, (u) => foil(1041 * s, 0.763 * u * u, 1, 1.6))
  const under = 'Lower_wing_' + side
  const lower = make(under, 'wing' + side)
  bead(lower, m.shadow, 1.45, 44, (u) => foil(1041 * s, 0.763 * u * u, -1, -1.6))
  // Lower access covers (52-40 Fig 1). The two outer wing fuel tank
  // openings include separate vent and capillary fittings (28-10).
  for (const [x, z, r] of [
    [1180, 2643, 106],
    [2210, 2658, 106],
    [1510, 2910, 69],
    [2950, 2921, 71],
    [3535, 2907, 75],
    [4550, 2879, 63],
  ]) {
    const length = 1280 - Math.max(0, x - 3210) * 0.211
    const f = (z - 2110 - (x - 435) * 0.01746) / length
    const surface = foil(x * s, f, -1, -2)
    surface.y =
      678 +
      (x - 455) * Math.tan(5 * rad) +
      ((surface.y + 2 - 678 - (x - 455) * Math.tan(5 * rad)) * length) / 1280 -
      2
    surface.z = z
    const p = group(lower, ...surface.toArray())
    p.rotation.z = 0.087 * s
    p.rotation.x = -0.031
    cyl(p, m.edge, 0, 0, 0, r, 3, 'y', null, 42)
    ring(p, m.shadow, 0, -0.95, 0, r, 1.2, 'y')
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8
      cyl(p, m.bolt, (r - 9) * sin(a), -2, (r - 9) * cos(a), 2.4, 2, 'y', null, 10)
    }
    if (x === 2210)
      for (const t of [-23, 23]) {
        cyl(p, m.bolt, 0, -4, t, 10, 7, 'y')
        cyl(p, m.dark, 0, -8, t, 6, 3, 'y')
      }
  }
  const drain = make(under, 'drain' + side)
  const pt = foil(1130 * s, (2643 - 2110 - 695 * 0.01746) / 1280, -1, -5)
  drainFitting(group(drain, ...pt.toArray()), m, s * 0.087)
  if (s > 0) {
    const center = make('Composite_shell', 'gasDrain')
    const outlet = skin(2120, pi - 0.16, 4)
    drainFitting(group(center, ...outlet.toArray()), m, 0.15)
    rod(center, m.bolt, [96, 534, 2120], outlet.toArray(), 6)
  }
  for (let k = 0; k < 8; k++) {
    const x = 654 + k * 35
    sheet(walk, m.tread, 35, 4, (u, v) => {
      const v1 = 2 * v - 1
      const round = (1 - sqrt(1 - v1 * v1)) * 0.007
      return foil(s * (x + v1 * 9), lerp(0.063 + round, 0.571 - round, u), 1, 2.5)
    })
  }
  // The external cap shares the outboard chamber's station, including
  // the dihedral transform used by the standard tank in hardware.js.
  const root = make(host, 'cap' + side)
  const x = s * (2192 * cos(0.087) - 98 * sin(0.087))
  const center = foil(x, (2660 - 2110 - (abs(x) - 435) * 0.01746) / 1280, 1, 1.4)
  const cap = group(root, ...center.toArray())
  cap.rotation.z = 0.087 * s
  for (const [r, y, h, c] of [
    [77, 0, 4, m.trim],
    [75, 2, 3, m.metal],
    [57, 4, 3, m.dark],
    [53, 5, 3, m.edge],
    [40, 7, 2, m.metal],
  ])
    cyl(cap, c, 0, y, 0, r, h, 'y', null, 64)
  for (let k = 0; k < 8; k++) {
    const a = (tau * k) / 8
    cyl(cap, m.bolt, 65 * sin(a), 4, 65 * cos(a), 3.9, 2, 'y', null, 12)
    box(cap, m.charcoal, 65 * sin(a), 5.2, 65 * cos(a), 5, 0.7, 1)
  }
  box(cap, m.dark, 0, 8, 0, 66, 3, 22, null, 1.2)
  box(cap, m.metal, 0, 11, 0, 57, 6, 16, null, 2)
  cyl(cap, m.bolt, s * 20, 15, 0, 4, 3, 'y')
}

function drainFitting(g, m, roll) {
  g.rotation.z = roll
  cyl(g, m.trim, 0, 0, 0, 25, 8, 'y')
  cyl(g, m.metal, 0, -5, 0, 19, 7, 'y')
  cyl(g, m.brass, 0, -10, 0, 14, 7, 'y', null, 6)
  cyl(g, m.dark, 0, -14, 0, 9, 4, 'y', null, 20)
  cyl(g, m.metal, 0, -19, 0, 5, 11, 'y', null, 14)
}

export function exterior(body, anchors, soft = false) {
  const m = finishes(soft),
    options = [],
    built = []
  // In the original cutaway the square forward corners of the floor
  // extended through the curved shell beside the ventilation recesses.
  const floor = body.getObjectByName('Cabin_floor')
  floor.scale.x *= 0.91
  body.updateMatrixWorld(true)
  body.traverse((o) => {
    const swatch = { 'Flight blue': m.green, Lagoon: m.shadow, Pinstripe: m.trim }[o.material?.name]
    if (swatch) o.material = swatch
  })
  function make(parent, id) {
    const node = body.getObjectByName(parent)
    const g = new T.Group()
    g.name = 'Exterior_' + id
    g.userData.id = id
    g.userData.layer = node.userData.layer
    built.push([node, g])
    return g
  }
  for (const s of [-1, 1]) {
    hull(make, m, s, options)
    frontGlass(make, m, s, options)
    rearGlass(make, m, s)
    wingDetails(make, m, s)
  }
  catchHandle(make('Forward_canopy', 'handle'), m, 2328)
  catchHandle(make('Left_rear_door', 'rearHandle'), m, 3041)
  cowling(make, m)
  stub(make, body, m)
  for (const [node, g] of built) {
    pack(g)
    g.scale.setScalar(0.001)
    node.attach(g)
    if (!anchors[g.userData.id] && g.userData.id !== 'exhaust') anchors[g.userData.id] = g
  }
  return (flags) => {
    for (const [group, key, value] of options) group.visible = flags[key] === value
  }
}
