// DA 40 Lycoming exterior for every page that shows the whole aircraft. mm,
// +x starboard, +y up, +z aft. Stations and cross-sections: aircraft/web/proportions.js.
// Outlines of glass, doors, cowl and stripes were traced from two photographs. Angles run around
// the hull from 0 at the crown over 90 at the belt line to 180 at the keel.
// References: Diamond 6.02.01 Rev 7, ch 06, 12, 21, 28, 52, 56, 71, 78.
// N876BR left and right side photo references are listed in the guide.
import * as T from 'three'
import { V, group, mesh, box, cyl, ring, rod, pi, tau } from '../constant-speed/workshop.js'
import { pack } from '../compartment/installation.js'
import { example, SCREEN } from '../integrated/glass.js'
import { section, spline, fullness, place, NOSE, TAIL } from '../aircraft/web/proportions.js'
const { cos, sin, abs, sqrt, pow, atan2 } = Math
const lerp = T.MathUtils.lerp
const rad = pi / 180
const sample = (n, f) => Array.from({ length: n + 1 }, (_, j) => f(j / n))
const max0 = (t) => Math.max(0, t)
const clamp = (t) => T.MathUtils.clamp(t, 0, 1)
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))

const by = (rows) => {
  const f = spline(rows)
  return (t) => f(t)[0]
}
// Outline given as [angle in degrees, station]. Takes the angle in radians.
const around = (rows) => {
  const f = by(rows)
  return (a) => f(a / rad)
}
export function skin(t, a, e = 0) {
  const [w, y, top, base] = section(t),
    up = cos(a) >= 0,
    k = fullness(t, up)
  const curve = (v) => Math.sign(v) * pow(abs(v), k)
  return V((w + e) * curve(sin(a)), y + ((up ? top - y : y - base) + e) * curve(cos(a)), t)
}
// Half width of the hull at station z and height y.
function halfWidth(z, y) {
  const [w, belt, top, base] = section(z),
    up = y > belt,
    v = clamp(up ? (y - belt) / (top - belt) : (belt - y) / (belt - base)),
    k = fullness(z, up)
  return w * pow(1 - pow(v, 2 / k), k / 2)
}
// Lines on the hull, right and left alike.
const SILL = 84.8 * rad // lower edge of canopy and rear door
const split = by([[NOSE, 105], [900, 97.5], [1000, 95.8], [1240, 94.6], [1425, 94], [1611, 92.2], [1873, 84.6], [1960, 82.4]]) // between upper and lower cowl
const joint = around([[90, 1428], [94, 1430], [105, 1442], [127, 1468], [145, 1505], [156, 1532], [180, 1545]]) // aft edge of the lower cowl
const leading = around([[0, 1690], [18, 1705], [34, 1737], [54, 1794], [70, 1885], [79, 1956], [82.6, 2004], [84.8, 2085]]) // canopy, front
const trailing = around([[0, 2904], [25, 2911], [34, 2917], [46, 2900], [58.5, 2860], [70.7, 2803], [79.5, 2750], [83, 2712], [84.8, 2655]])
const doorFront = around([[0, 3040], [19, 3034], [32.6, 2999], [47, 2941], [63.7, 2888], [73, 2867], [80, 2864], [83.4, 2886], [84.8, 2950]])
const doorAft = around([[0, 4098], [19, 4096], [48, 4006], [64, 3962], [75, 3911], [81.5, 3862], [84.8, 3770]])
// Upper edge of the lower hull, at station z.
const upperEdge = (z) => (z < 1960 ? split(z) * rad : lerp(split(1960) * rad, SILL, smooth((z - 1960) / 90)))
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
export function finishes(soft) {
  const mat = (color, metalness = 0.08, roughness = 0.34, params = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide, ...params })
  const white = mat(0xf7f8f5, 0.1, 0.24, { name: 'Porcelain' })
  const glass = soft
    ? reflection()
    : mat(0x395367, 0.39, 0.12, { name: 'Canopy tint', transparent: true, opacity: 0.43, depthWrite: false })
  return {
    white,
    glass,
    brass: mat(0xac8445, 0.59, 0.29),
    shadow: mat(0x8a979e),
    trim: mat(0x3e4547),
    charcoal: mat(0x262d32),
    dark: mat(0x0b141b),
    black: mat(0x05090e),
    green: mat(0x00904f, 0.12, 0.28),
    edge: mat(0xc6ced1),
    metal: mat(0xa4acb1, 0.74, 0.24),
    bolt: mat(0x6a7476, 0.68, 0.28),
    grip: mat(0x424a4e, 0.04, 0.88),
    tread: mat(0x969ea0, 0.03, 0.79),
    red: mat(0xc22223, 0.32, 0.22),
    heat: mat(0x775143, 0.68, 0.36),
    line: mat(0xa9b0b0, 0.05, 0.6),
    cloth: mat(0x2b2e30, 0.02, 0.92),
    pale: mat(0xc3cac6, 0.1, 0.35),
    lining: mat(0xaeb0ac, 0.03, 0.72),
    mirror: mat(0xdde2e4, 0.92, 0.14),
    // Clear covers and the glass of the lamps. The names let a page switch a lamp on.
    clear: mat(0xeaf4f8, 0, 0.06, { name: 'Lens clear', transparent: true, opacity: 0.2, depthWrite: false }),
    landing: mat(0xf2f1e8, 0.05, 0.12, { name: 'Landing lamp', transparent: true, opacity: 0.42 }),
    taxi: mat(0xf2f1e8, 0.05, 0.12, { name: 'Taxi lamp', transparent: true, opacity: 0.42 }),
    strobe: mat(0xe9edf0, 0.1, 0.2, { name: 'Strobe tube' }),
    navRed: mat(0xc22223, 0.1, 0.14, { name: 'Position red' }),
    navGreen: mat(0x0f9a55, 0.1, 0.14, { name: 'Position green' }),
    navWhite: mat(0xf3f5ee, 0.1, 0.16, { name: 'Position white' }),
  }
}

// Surface coordinates run aft from nose to lip and across the inlet.
// The surrounding shell ends at the shoulders. No intact skin covers the
// ramp, diverging sidewalls or throat, even when viewed at grazing angles.
function duct(g, m, face, half, depth, fin) {
  const w = (u) => half * (0.058 + (0.942 * smooth(u * 0.86 + 0.04)) / smooth(0.9))
  const floor = (u, v) => face(u, v * w(u), depth * u * (0.78 + 0.22 * u))
  sheet(g, m.trim, 24, 8, (u, v) => floor(u, 2 * v - 1))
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
  const foot = skin(2150, s * 136 * rad)
  const bottom = V(s * 566, 556, 2140)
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
  // Each stroke has its own upper and lower outline: [station, angle].
  for (const [c, upper, lower] of [
    [
      m.green,
      [[1760, 137], [1832, 121.8], [1905, 112.6], [2000, 104.4], [2104, 98.3], [2259, 92.5], [2419, 90.5], [2583, 90.1], [2751, 90.2], [2923, 90.8], [3137, 92], [3358, 94], [3577, 97.4], [3870, 103], [4136, 113.6], [4400, 125], [4830, 145]],
      [[1760, 137.4], [1800, 139.4], [1900, 140], [1985, 121.9], [2112, 107], [2261, 99], [2418, 95], [2582, 93.7], [2750, 93.6], [2922, 94.2], [3137, 96.9], [3360, 100], [3597, 105.6], [3811, 112.2], [4017, 120], [4225, 130.1], [4484, 141.4], [4830, 145.4]],
    ],
    [
      m.trim,
      [[2945, 99.6], [3140, 101.3], [3365, 104.8], [3605, 110.1], [3852, 118.6]],
      [[2945, 99.8], [3143, 104.1], [3297, 109.1], [3477, 115.7], [3662, 118.6], [3852, 118.8]],
    ],
    [
      m.shadow,
      [[3988, 103.2], [4137, 104.4], [4279, 108.6], [4484, 118], [4674, 123], [4820, 126]],
      [[3988, 103.4], [4148, 108.7], [4298, 116.6], [4480, 124.4], [4696, 128.6], [4820, 126.2]],
    ],
  ]) {
    const hi = by(upper),
      lo = by(lower)
    sheet(g, c, 120, 6, (u, v) => {
      const z = lerp(upper[0][0], upper.at(-1)[0], u)
      return skin(z, s * lerp(hi(z), Math.max(lo(z), hi(z) + 0.1), v) * rad, 2)
    })
  }
}
const DUCT = [1560, 1738] // stations of the cabin air inlet
const SEAM = 19 * rad // hinge line of the rear door
const LAP = 0.5 * rad // neighbouring patches of the skin overlap a little, so that no gap opens between them
const arc = 520 // mm of skin per radian
const middle = (u) => (125.5 - 6 * u) * rad
export const forwardFace = (s, u, v, d) => skin(lerp(...DUCT, u), s * (middle(u) - v / arc), -d)
// Follow the fixed frame between the canopy and the rear door. Use the
// same section and seams as the glazing, including the swept sides.
export function archPoint(s, degrees, depth) {
  const a = degrees * rad
  return skin((trailing(a) + doorFront(a)) / 2, s * a, -depth).toArray()
}
function hull(make, m, s, flags) {
  const shell = make('Composite_shell', 'body')
  const side = s < 0 ? 'L' : 'R'
  const lower = (z, v) => skin(z, s * lerp(upperEdge(z), pi, v))
  // From the slanted cowl joint aft, below cowl split, canopy and doors.
  const start = sample(36, (v) => {
    let z = 1500
    for (let k = 0; k < 8; k++) z = joint(lerp(upperEdge(z), pi, v))
    return z
  })
  sheet(shell, m.white, 6, 36, (u, v) => lower(lerp(start[Math.round(v * 36)], DUCT[0], u), v))
  sheet(shell, m.white, 66, 36, (u, v) => lower(lerp(DUCT[1], 4120, u), v))
  // Behind the rear door, then the closed tail boom.
  const cap = s < 0 ? SEAM : -LAP
  sheet(shell, m.white, 8, 40, (u, v) => {
    const a = lerp(cap, SILL, v)
    return skin(lerp(doorAft(a) - (s > 0 ? 5 : 0), 4120, u), s * a)
  })
  sheet(shell, m.white, 110, 60, (u, v) => skin(lerp(4114, TAIL, u), s * v * pi))
  const inlet = make('Composite_shell', 'naca' + side)
  const plain = make('Composite_shell', 'body')
  flags.push([inlet, 'vents', true], [plain, 'vents', false])
  // The splitter runs fore and aft, between the two curved recesses. The recess climbs slightly.
  const face = (u, v, d) => forwardFace(s, u, v, d)
  const w = duct(inlet, m, face, 52, 41, true)
  const from = (u) => (middle(u) - upperEdge(lerp(...DUCT, u))) * arc,
    to = (u) => (middle(u) - pi) * arc
  sheet(plain, m.white, 14, 36, (u, v) => face(u, lerp(from(u), to(u), v), 0))
  sheet(inlet, m.white, 24, 14, (u, v) => face(u, lerp(from(u), w(u), v), 0))
  sheet(inlet, m.white, 24, 22, (u, v) => face(u, lerp(-w(u), to(u), v), 0))
  // Very narrow upstream edge.
  sheet(inlet, m.white, 1, 3, (u, v) => face(u * 0.004, lerp(-w(0), w(0), v), 0))
  // Door rebate, weather seal and inner lining revealed when the doors lift.
  const ledge = (z, h, e) => skin(z, s * (SILL + h), e)
  for (const [a, b] of [
    [2100, 2650],
    [2955, 3765],
  ]) {
    const edge = (h, e) => (u) => ledge(lerp(a, b, u), h, e)
    sheet(shell, m.white, 36, 3, (u, v) => edge(0.005, lerp(0, -47, v))(u))
    sheet(shell, m.edge, 36, 8, (u, v) => edge(lerp(0.005, 0.25, v), -47)(u))
    bead(shell, m.charcoal, 5, 32, edge(0, -18))
    bead(shell, m.trim, 3, 32, edge(0.01, -44))
    for (const z of [a + 33, b - 33]) {
      box(shell, m.metal, ...ledge(z, 0, -28).toArray(), 26, 4, 44, null, 1.5)
      cyl(shell, m.bolt, ...ledge(z, -0.005, -28).toArray(), 6, 3, 'y')
    }
  }
  livery(shell, m, s)
  step(make('Composite_shell', 'step' + side), m, s)
}
// A group on the hull with y away from the skin and z aft along it. x: offset to the right in mm.
function seat(g, z, a, x = 0) {
  let lo = 0,
    hi = 0.5
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2
    if (abs(skin(z, mid).x) < abs(x)) lo = mid
    else hi = mid
  }
  if (x) a += Math.sign(x) * lo
  const p = skin(z, a),
    along = skin(z + 8, a)
      .sub(skin(z - 8, a))
      .normalize(),
    around = skin(z, a + 0.02).sub(skin(z, a - 0.02)),
    up = V().crossVectors(along, around).normalize()
  if (up.y * cos(a) < 0) up.negate()
  const k = group(g, ...p.toArray())
  k.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(up, along), up, along))
  return k
}
// Antennas of a DA40 with the G1000. Places measured in photos of the real aircraft, names from the
// manufacturer's equipment list. The NAV antenna sits inside the stabilizer, the ELT antenna inside the fuselage.
function antennas(make, m, body) {
  // Two GPS antennas side by side on the fixed arch between canopy and rear door.
  const gps = make('Composite_shell', 'gps')
  for (const x of [-43, 43]) {
    const k = seat(gps, 2972, 0, x)
    // Low dome, blunt in front, on a thin foot.
    sheet(k, m.white, 14, 48, (u, v) => {
      const a = v * tau,
        r = u ** 0.8
      return V(37 * r * sin(a), -3 + 28 * pow(1 - r ** 4, 0.5), -60 * r * cos(a) * (1 - 0.08 * cos(a)))
    })
    const foot = mesh(k, new T.CylinderGeometry(1, 1, 5, 40), m.pale, 0, -1.5, 0)
    foot.scale.set(39.5, 1, 62)
    for (const z of [-50, 50]) cyl(k, m.bolt, 0, 3.4, z, 2.6, 2, 'y', null, 12)
  }
  // COM 1: straight white whip on the upper rear fuselage, leaning aft.
  const com1 = make('Composite_shell', 'com1'),
    f = seat(com1, 4500, 0)
  sheet(f, m.white, 12, 36, (u, v) => {
    const a = v * tau,
      t = smooth(u)
    return V(lerp(25, 8.5, t) * sin(a), -3 + 28 * u, lerp(-46, -10, t) * cos(a) + 8 * t)
  })
  f.updateMatrix()
  const from = V(0, 22, 8).applyMatrix4(f.matrix),
    lean = V(0, cos(46 * rad), sin(46 * rad))
  rod(com1, m.pale, from.toArray(), from.clone().addScaledVector(lean, 26).toArray(), 8, null, 20)
  const whip = mesh(com1, new T.CylinderGeometry(2, 4.6, 540, 14), m.white, ...from.clone().addScaledVector(lean, 292).toArray())
  whip.quaternion.setFromUnitVectors(V(0, 1, 0), lean)
  mesh(com1, new T.SphereGeometry(3, 12, 10), m.white, ...from.clone().addScaledVector(lean, 562).toArray())
  // COM 2: steel whip under the rear fuselage, bent aft in the slipstream.
  const com2 = make('Composite_shell', 'com2'),
    keel = (z) => skin(z, pi).y
  blade(com2, m.white, 4176, 4262, keel(4215) + 5, 4226, 4254, keel(4215) - 62, 24)
  const path = new T.CurvePath(),
    a = V(0, keel(4215) - 54, 4238),
    b = V(0, 443, 4332),
    c = V(0, 474, 4684),
    near = (p, q, d) => p.clone().add(q.clone().sub(p).setLength(d))
  path.add(new T.LineCurve3(a, near(b, a, 34)))
  path.add(new T.QuadraticBezierCurve3(near(b, a, 34), b, near(b, c, 34)))
  path.add(new T.LineCurve3(near(b, c, 34), c))
  mesh(com2, new T.TubeGeometry(path, 60, 3.2, 10, false), m.metal)
  mesh(com2, new T.SphereGeometry(4.4, 12, 10), m.metal, ...c.toArray())
  // Transponder and DME: two blades one behind the other between the main legs.
  const lband = make('Composite_shell', 'lband')
  for (const [z0, z1, t0, t1, low] of [
    [2590, 2682, 2636, 2666, 510],
    [2758, 2907, 2816, 2899, 501],
  ]) {
    const mid = (z0 + z1) / 2,
      k = seat(lband, mid, pi)
    blade(lband, m.white, z0, z1, keel(mid) + 5, t0, t1, low, 13)
    const plate = mesh(k, new T.CylinderGeometry(1, 1, 4, 40), m.white, 0, 0.6, 0)
    plate.scale.set(24, 1, (z1 - z0) / 2 + 9)
    for (const z of [-1, 1]) cyl(k, m.bolt, 0, 2.8, z * ((z1 - z0) / 2 + 2), 2.6, 1.6, 'y', null, 12)
  }
  // Marker beacon: a small boat under the forward fuselage.
  const marker = make('Composite_shell', 'marker'),
    boat = seat(marker, 2095, pi)
  sheet(boat, m.white, 40, 16, (u, v) => {
    const w = pow(sin(pi * u), 0.62),
      q = v * pi
    return V(25 * w * cos(q), -3 + 41 * pow(sin(pi * u), 0.5) * pow(sin(q), 0.7), lerp(-115, 115, u))
  })
  for (const z of [-62, 62]) cyl(boat, m.bolt, 0, 32.6, z, 4, 3, 'y', null, 14)
  // The ELT antenna lies under the top skin, ahead of the COM 1 whip. Some pages load a file without it.
  if (!body.getObjectByName('ELT_antenna')) return
  const elt = make('ELT_antenna', 'elt')
  cyl(elt, m.dark, ...skin(3990, 0, -46).toArray(), 13, 26, 'y')
  bead(elt, m.dark, 4.2, 24, (u) => skin(lerp(3990, 4395, u), 0, -34))
}
// Blade antenna under the belly: front and rear edge at the root and at the tip, root and tip height, thickness.
function blade(g, c, z0, z1, top, t0, t1, low, thick) {
  for (const side of [-1, 1])
    sheet(g, c, 18, 14, (u, v) => {
      const f = (1 - cos(pi * u)) / 2,
        h = 5 * (0.2969 * sqrt(f) - 0.126 * f - 0.3516 * f ** 2 + 0.2843 * f ** 3 - 0.1036 * f ** 4),
        round = sqrt(1 - max0((v - 0.86) / 0.14) ** 2)
      return V(side * thick * h * round, lerp(top, low, v), lerp(lerp(z0, t0, v), lerp(z1, t1, v), f))
    })
}

// The rail, handle and both window inserts are children of their actual
// animated frames. Do not copy the motion curves into the glazing.
function catchHandle(g, m, z) {
  const angle = -81.6 * rad
  const pivot = skin(z, angle, 10)
  const h = group(g, ...pivot.toArray())
  h.rotation.y = atan2(skin(z + 30, angle).x - skin(z - 30, angle).x, 60)
  h.rotation.z = -0.12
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
// Patch between two outlines l and r, from angle a to angle b.
const bands = (s) => (o, mat, a, b, l, r, rows = 30, cols = 22, offset = 0) =>
  sheet(o, mat, rows, cols, (u, v) => {
    // Closer rows at both ends, where rounded corners turn.
    const theta = lerp(a, b, (1 - cos(u * pi)) / 2)
    return skin(lerp(l(theta), r(theta), v), s * theta, offset)
  })
function frontGlass(make, m, s, options) {
  const parent = 'Forward_canopy'
  const g = make(parent, 'canopy'),
    arch = make('Cabin_arch', 'body')
  const band = bands(s)
  const rim = around([[0, 24], [47, 27], [63, 42], [71, 54], [74, 78], [76, 150]])
  const lo = (a) => leading(a) + rim(a)
  const hi = around([[0, 2872], [27, 2882], [37, 2887], [50, 2849], [61, 2802], [70, 2735], [74, 2688], [76, 2610]])
  const sill = 76 * rad
  // White roof panel between the two side lights.
  const EAVE = 22 * rad
  const roof = around([[0, 2300], [7, 2320], [13, 2375], [18, 2480], [21, 2660], [22, 2888]])
  band(arch, m.white, s > 0 ? -LAP : 0, SILL, trailing, (a) => doorFront(a) + (s > 0 ? 5 : 0), 40, 8)
  band(g, m.white, 0, sill, leading, lo, 60, 4, 3)
  band(g, m.white, EAVE, sill, hi, trailing, 60, 5, 3)
  band(g, m.white, sill, SILL, leading, trailing, 12, 32, 3)
  band(g, m.glass, 0, EAVE, lo, roof, 26, 22, 2)
  band(g, m.white, 0, EAVE, roof, trailing, 26, 26, 3)
  for (const edge of [leading, trailing]) {
    bead(g, m.line, 1.6, 46, (u) => skin(edge(u * SILL), s * u * SILL, 4))
    bead(g, m.white, 10, 46, (u) => skin(edge(u * SILL), s * u * SILL, -7))
  }
  bead(g, m.charcoal, 3, 48, (u) => skin(lo(u * sill), s * u * sill, 3))
  bead(g, m.charcoal, 3, 40, (u) => skin(hi(lerp(EAVE, sill, u)), s * lerp(EAVE, sill, u), 3))
  bead(g, m.charcoal, 2.2, 40, (u) => skin(roof(u * EAVE), s * u * EAVE, 3))
  const along = (a, e) => (u) => skin(lerp(leading(a), trailing(a), u), s * a, e)
  bead(g, m.line, 1.8, 26, along(SILL, 4))
  bead(g, m.white, 13, 26, along(SILL, -10))
  bead(g, m.charcoal, 2.7, 24, (u) => skin(lerp(lo(sill), hi(sill), u), s * sill, 3))

  // Rounded triangular direct-vision light, bottom hinge knuckles and
  // upper latch. The optional RH insert swaps with unbroken acrylic.
  const a0 = 1.08,
    a1 = 1.3
  const cut = (a) => {
    const h = (a - a0) / (a1 - a0),
      t = 2 * h - 1
    const rr = sqrt(Math.max(0, 1 - abs(t) ** 9))
    return [2092 + 70 * (1 - h) ** 2 + 24 * (1 - rr), 2356 - 8 * (1 - h) - 26 * (1 - rr)]
  }
  const left = (a) => cut(a)[0],
    right = (a) => cut(a)[1]
  band(g, m.glass, EAVE, a0, lo, hi, 32, 36, 2)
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
    bead(panel, m.pale, 4.5, 28, (u) => {
      const a = lerp(a0, a1, u)
      return skin(edge(a), s * a, 4)
    })
  }
  for (const a of [a0, a1]) bead(panel, m.pale, 4.5, 12, (u) => skin(lerp(left(a), right(a), u), s * a, 4))
  for (const z of [2160, 2280]) {
    const hinge = group(panel, ...skin(z, s * a1, 3).toArray())
    hinge.rotation.z = s * 0.15
    box(hinge, m.edge, 0, 1, 0, 4, 14, 34, null, 1.5)
    cyl(hinge, m.metal, 3 * s, 0, 0, 3.6, 36, 'z')
  }
  // The catch is on the inside.
  const latch = group(panel, ...skin(2240, s * a0, -4).toArray())
  latch.rotation.z = s * 0.43
  box(latch, m.charcoal, 0, -8, 0, 6, 17, 30, null, 2)
  cyl(latch, m.charcoal, -s * 8, -8, 0, 7, 12, 'x')

}
// Padded cover from the windshield to the hood above the instruments.
function glareshield(make, m) {
  const g = make('Instrument_panel', 'pfd')
  g.name = 'Exterior_hood'
  const REAR = 2170
  const height = (z) => 1446 + 58 * smooth((z - 1700) / 430)
  const wide = (z, y) => max0(halfWidth(z, y) - 26)
  const cover = (u, v) => {
    const z = lerp(1712, REAR, u),
      t = 2 * v - 1,
      y = Math.min(height(z), section(z)[2] - 16)
    const x = wide(z, y - 60) * Math.sign(t) * pow(abs(t), 0.9)
    return V(x, y - 60 * smooth((abs(t) - 0.55) / 0.45) - 8 * abs(t), z)
  }
  sheet(g, m.cloth, 40, 48, cover)
  const drop = (d, z) => (u, v) => {
    const p = cover(1, v)
    return V(p.x, p.y - d * u, p.z + z * u)
  }
  sheet(g, m.cloth, 6, 48, drop(34, -14))
  sheet(g, m.cloth, 12, 48, (u, v) => {
    const p = drop(34, -14)(1, v)
    return V(p.x * (1 - 0.06 * u), p.y - 24 * u, lerp(p.z, 2034, u))
  })
  // Closing plate behind the top of the panel.
  sheet(g, m.cloth, 10, 48, (u, v) => {
    const p = drop(34, -14)(1, v)
    return V(p.x * 0.94, lerp(p.y - 22, 1250, u), 2012)
  })
  // Side walls below the cover, inside the canopy frame. They belong to the hull and go when it opens.
  const walls = make('Composite_shell', 'body')
  for (const s of [-1, 1])
    sheet(walls, m.cloth, 24, 16, (u, v) => {
      const z = lerp(1740, 2060, u),
        y = lerp(cover((z - 1712) / (REAR - 1712), 1).y, 1130, v)
      return V(s * wide(z, y), y, z)
    })
}
// Instrument panel, measured in a straight photo of a DA 40 with G1000. The photo grid is kept: one unit
// is 0.732 mm, unit 516 across is the center line of the aircraft, unit 590 down is the lower edge.
// The two screens sit left of the center line, the breakers and the right vent take the rest.
const UNIT = 0.732,
  PANEL = [1055, 2036] // height of the lower edge, station of the face
const px = (u) => (u - 516) * UNIT,
  py = (v) => PANEL[0] + (590 - v) * UNIT
const [LEFT, TOP, WIDE, HIGH] = [-160, 80, 1352, 510] // part of the grid that the printed picture covers
const units = [[10, 58], [473, 521]] // left edge of each display unit and of its screen
// Place and size of the two screens in metres, for pages that draw live pictures.
export const screens = units.map(([, u]) => ({
  position: [px(u + 144), py(378.5), PANEL[1] + 9].map((v) => v / 1000),
  size: [0.211, 0.15825],
}))
const lights = [[162, 'LANDING'], [191, 'TAXI'], [221, 'POSITION'], [250, 'STROBE']]
const rockers = [[90, 'ESS|BUS', 'red'], [118, 'AVIONIC|MASTER', 'white'], [151, '', 'red'], [166, '', 'red'], [571, 'FUEL|PUMP', 'white'], [598, 'PITOT', 'white']]
// Labels as in the photo. The buses follow the aircraft documents: labs/electrical/web/parts.js.
const breakers = [
  [293, ['HORIZON', 'ADC', 'AHRS', 'PFD', 'PITOT', 'FLAPS']],
  [334, ['COM1', 'GPS/NAV1', 'XPDR', 'LANDING', 'FLOOD']],
  [375, ['BATT', 'ESS TIE', 'MASTER|CONTROL', 'ENG INST', 'START']],
  [414, ['ALT', 'MAIN|TIE', 'MFD', 'CDU FAN', 'FUEL|PUMP']],
  [455, ['ALT|CONT', 'ALT|PROT', 'INST', 'STROBE', 'POSITION', 'TAXI']],
  [495, ['COM2', 'GPS/NAV2', 'AUDIO', 'AFCS']],
]
const column = (k) => 902 + 24.4 * k
// Everything flat on the panel: paint, seams, screws, dials and lettering. Null without a browser.
function print() {
  if (!globalThis.document) return null
  const c = document.createElement('canvas')
  c.width = WIDE * 2
  c.height = HIGH * 2
  const x = c.getContext('2d')
  x.scale(2, 2)
  x.translate(-LEFT, -TOP)
  const fill = (color, u, v, w, h, r = 0) => {
    x.beginPath()
    x.roundRect(u, v, w, h, r)
    x.fillStyle = color
    x.fill()
  }
  const line = (color, width, ...pts) => {
    x.beginPath()
    pts.forEach(([u, v]) => x.lineTo(u, v))
    x.strokeStyle = color
    x.lineWidth = width
    x.stroke()
  }
  const disc = (color, u, v, r) => {
    x.beginPath()
    x.arc(u, v, r, 0, tau)
    x.fillStyle = color
    x.fill()
  }
  const text = (t, u, v, size = 6, color = '#f4f4f0', align = 'center') => {
    x.font = '600 ' + size + 'px Arial, Helvetica, sans-serif'
    x.fillStyle = color
    x.textAlign = align
    t.split('|').forEach((row, k) => x.fillText(row, u, v + k * size * 1.05))
  }
  const screw = (u, v) => {
    disc('#2e3033', u, v, 3)
    line('#77797b', 0.9, [u - 1.8, v - 1.2], [u + 1.8, v + 1.2])
  }
  const seam = (...pts) => {
    line('#404244', 2, ...pts)
    line('#a4a5a4', 0.7, ...pts.map(([u, v]) => [u + 1.4, v + 1.4]))
  }
  fill('#858584', LEFT, TOP, WIDE, HIGH)
  // Upper strip.
  seam([LEFT, 249], [LEFT + WIDE, 249])
  seam([320, TOP], [320, 249])
  seam([711, TOP], [711, 249])
  for (const [u, v] of [[-90, 235], [20, 236], [308, 238], [332, 238], [700, 238], [724, 238], [940, 238], [1090, 236], [331, 122], [700, 122], [20, 165], [722, 130]]) screw(u, v)
  text('LIGHTS', 150, 164, 7)
  line('#f4f4f0', 0.8, [38, 170], [38, 161], [130, 161])
  line('#f4f4f0', 0.8, [170, 161], [262, 161], [262, 170])
  for (const [u, t] of [[61, 'INSTRUMENT'], [110, 'FLOOD']]) {
    for (let a = -140; a <= 140; a += 28) line('#f4f4f0', 0.9, ...[18, 21].map((r) => [u + r * sin(a * rad), 191 - r * cos(a * rad)]))
    text(t, u, 224)
    text('OFF', u - 17, 212, 5)
    text('ON', u + 17, 212, 5)
  }
  for (const [u, t] of lights) text(t, u, 224, 5.6)
  fill('#c4252a', 265, 150, 50, 75, 2)
  text('H|O|R|I|Z|O|N', 271, 163, 6)
  text('EMERGENCY', 290, 219, 6.4)
  dials(x, disc, line, text)
  fill('#d9dad5', 811, 178, 66, 38, 1)
  for (let k = 0; k < 5; k++) line('#6d7073', 0.8, [815, 184 + 6.5 * k], [873, 184 + 6.5 * k])
  for (let k = 0; k < 6; k++) line('#6d7073', 0.8, [815 + 11.6 * k, 184], [815 + 11.6 * k, 210])
  text('ELT', 932, 170, 6)
  fill('#121416', 923, 174, 74, 48, 3)
  text('ON', 976, 183, 5)
  text('ARMED', 976, 218, 5)
  // Display units and audio panel.
  for (const [a, b] of units) {
    fill('#15171a', a, 253, 407, 265, 9)
    line('#3a3e42', 1.2, [b - 3, 262], [b + 291, 262], [b + 291, 495], [b - 3, 495], [b - 3, 262])
    text('G1000', b + 144, 260.5, 5, '#c9cdd0')
    for (const [v, t] of [[296, 'NAV'], [342, 'HDG'], [480, 'ALT']]) text(t, a + 14, v, 6)
    for (const [v, t] of [[296, 'COM'], [342, 'CRS BARO'], [388, 'RANGE'], [482, 'FMS']]) text(t, a + 381, v, 5.6)
    for (let k = 0; k < 12; k++) shape(x, '#e6e8ea', [b + 13.4 + 24.2 * k, 499], [b + 16.4 + 24.2 * k, 504], [b + 10.4 + 24.2 * k, 504])
    const shown = document.createElement('canvas')
    ;[shown.width, shown.height] = SCREEN
    example(shown, a > 400 ? 1 : 0)
    x.drawImage(shown, b, 270.5, 288, 216)
  }
  fill('#15171a', 420, 253, 50, 265, 4)
  text('DISPLAY BACKUP', 445, 516, 4.6, '#ff6a60')
  // Circuit breakers.
  seam([886, 249], [886, 519])
  seam([1040, 249], [1040, 519])
  const bus = (t, v) => {
    text(t, 963, v, 6.4)
    line('#f4f4f0', 0.8, [893, v + 5], [893, v - 2], [928, v - 2])
    line('#f4f4f0', 0.8, [998, v - 2], [1033, v - 2], [1033, v + 5])
  }
  bus('ESSENTIAL BUS', 268)
  bus('MAIN BUS', 393)
  bus('AVIONICS BUS', 473)
  for (const [v, row] of breakers)
    row.forEach((t, k) => text(t, column(k), v - (t.includes('|') ? 16.5 : 12), 4.7))
  // Lower strip.
  seam([LEFT, 520], [LEFT + WIDE, 520])
  seam([200, 520], [200, 590])
  seam([421, 520], [421, 590])
  for (const u of [-90, 50, 190, 211, 410, 431, 690, 870, 1010, 1090]) for (const v of [530, 581]) screw(u, v)
  text('ESS BUS|NOT FOR|NORMAL|OPERATION|SEE AFM', 12, 546, 5.6)
  for (const [u, t] of rockers) if (t) text(t, u, t.includes('|') ? 527 : 532, 5.6)
  text('ALT/BAT', 158, 532, 5.6)
  for (const [u, side] of [[72, 'right'], [616, 'left']]) {
    text('ON', u, 545, 5, undefined, side)
    text('OFF', u, 569, 5, undefined, side)
  }
  ;[['OFF', -78], ['R', -45], ['L', -20], ['BOTH', 12], ['START', 56]].forEach(([t, a]) => {
    x.save()
    x.translate(516, 553)
    x.rotate(a * rad)
    text(t, 0, -21, 5.6)
    x.restore()
  })
  text('FUEL QTY INDICATION|SEE AFM', 676, 536, 4.8)
  text('FLAPS', 828, 527, 6.4)
  shape(x, '#f4f4f0', [712, 536], [738, 531], [748, 540], [728, 541])
  ;[[533, 'UP'], [551, 'T/O|108 KIAS'], [570, 'LDG|91 KIAS']].forEach(([v, t]) => text(t, 768, v + 2, 5.2, undefined, 'left'))
  return c
}
function shape(x, color, ...pts) {
  x.beginPath()
  pts.forEach(([u, v]) => x.lineTo(u, v))
  x.closePath()
  x.fillStyle = color
  x.fill()
}
// Standby airspeed, horizon and altimeter, and the compass beside them. The aircraft is parked.
function dials(x, disc, line, text) {
  const at = (u, v, r, a) => [u + r * sin(a * rad), v - r * cos(a * rad)]
  const band = (u, v, r, a, b, color, width) => line(color, width, ...sample(30, (t) => at(u, v, r, lerp(a, b, t))))
  for (const u of [384, 516, 648]) {
    disc('#17191c', u, 172, 58)
    disc('#0a0c0f', u, 172, 53)
    for (const a of [45, 135, 225, 315]) disc('#33363a', ...at(u, 172, 63, a), 3.4)
  }
  const speed = (v) => (v - 30) * 1.82 // degrees from the top, clockwise
  for (const [a, b, r, color, width] of [[52, 129, 47, '#2fb45c', 5], [129, 178, 47, '#f0cc3c', 5], [49, 91, 43, '#f4f4f0', 3]]) band(384, 172, r, speed(a), speed(b), color, width)
  line('#e2352f', 3, at(384, 172, 40, speed(178)), at(384, 172, 51, speed(178)))
  for (let v = 40; v <= 200; v += 10) {
    line('#f4f4f0', 1.2, at(384, 172, 51, speed(v)), at(384, 172, v % 20 ? 46 : 41, speed(v)))
    if (v % 20) continue
    const [a, b] = at(384, 172, 31, speed(v))
    text(String(v), a, b + 3.4, 9.5)
  }
  text('AIRSPEED', 384, 156, 5.6)
  text('KNOTS', 384, 196, 5.6)
  shape(x, '#f4f4f0', at(384, 172, 44, 0), at(384, 172, 4, 90), at(384, 172, 8, 180), at(384, 172, 4, 270))
  // Horizon.
  x.save()
  x.beginPath()
  x.arc(516, 172, 45, 0, tau)
  x.clip()
  x.fillStyle = '#3f86c9'
  x.fillRect(460, 120, 112, 56)
  x.fillStyle = '#5d4023'
  x.fillRect(460, 176, 112, 60)
  line('#f4f4f0', 1.6, [460, 176], [572, 176])
  for (const k of [-2, -1, 1, 2]) line('#f4f4f0', 1.2, [516 - (k % 2 ? 7 : 14), 176 - 11 * k], [516 + (k % 2 ? 7 : 14), 176 - 11 * k])
  x.restore()
  for (const a of [-60, -30, -20, -10, 0, 10, 20, 30, 60]) line('#f4f4f0', 1.4, at(516, 172, 45, a), at(516, 172, 51, a))
  shape(x, '#ff8a1f', [516, 135], [511, 144], [521, 144])
  line('#ff8a1f', 3.4, [484, 178], [505, 178], [516, 184], [527, 178], [548, 178])
  // Altimeter.
  for (let k = 0; k < 50; k++) line('#f4f4f0', k % 5 ? 0.8 : 1.6, at(648, 172, 51, k * 7.2), at(648, 172, k % 5 ? 47 : 44, k * 7.2))
  for (let k = 0; k < 10; k++) {
    const [a, b] = at(648, 172, 35, k * 36)
    text(String(k), a, b + 4.4, 12.5)
  }
  text('ALT', 648, 158, 6.4)
  for (const [r, a, w] of [[43, 36, 2.4], [26, 3.6, 4.6]]) shape(x, '#f4f4f0', at(648, 172, r, a), at(648, 172, w, a + 90), at(648, 172, 7, a + 180), at(648, 172, w, a - 90))
  disc('#0a0c0f', 648, 172, 3)
  // Compass.
  disc('#101214', 761, 178, 41)
  x.fillStyle = '#e8e9e4'
  x.beginPath()
  x.roundRect(733, 166, 56, 20, 3)
  x.fill()
  for (let k = 0; k < 11; k++) line('#15181b', 1, [736 + 5 * k, 182], [736 + 5 * k, k % 2 ? 179 : 176])
  text('24    21', 761, 175, 8, '#15181b')
  line('#d5352c', 1, [761, 164], [761, 188])
}
// Paint that shows a printed picture. `plain` is its color where the picture cannot be drawn: without a
// browser, and in the drawing of the cabin lab for computers without 3D hardware.
function printedPaint(name, plain, map, more) {
  const o = new T.MeshStandardMaterial({ name, color: map ? 0xffffff : plain, map, metalness: 0.08, roughness: 0.6, side: T.DoubleSide, ...more })
  o.userData.plain = plain
  return o
}
// Alternate air handle after the same photos: a bent sheet-metal grip below the panel, left of the console.
// It hangs on a pin in the side of the console. Pull it toward you to open the valve.
function alternateAir(make, m) {
  const g = make('Center_console', 'altair'),
    x = -101,
    z = 2052
  let map = null
  if (typeof document !== 'undefined') {
    const c = Object.assign(document.createElement('canvas'), { width: 200, height: 260 }),
      t = c.getContext('2d')
    t.fillStyle = '#9fa3a3'
    t.fillRect(0, 0, 200, 260)
    t.fillStyle = '#b9bdbc'
    t.fillRect(4, 108, 192, 34)
    t.fillStyle = '#101214'
    t.font = '700 23px Arial'
    t.textAlign = 'center'
    t.fillText('ALTERNATE AIR', 100, 133, 184)
    map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
  }
  const face = printedPaint('Alternate air handle', 0x9fa3a3, map)
  box(g, m.metal, x, 1014, z, 50, 65, 2, undefined, 1)
  sheet(g, face, 1, 1, (u, v) => V(x - 24 + 48 * u, 982 + 64 * v, z + 1.4))
  // Upper edge bent forward to the pin, lower edge bent forward as a finger grip.
  box(g, m.metal, x, 1046, z - 11, 50, 2, 22, undefined, 1)
  box(g, m.metal, x, 982, z - 13, 50, 2, 26, undefined, 1)
  rod(g, m.metal, [x - 27, 1046, z - 20], [-64, 1046, z - 20], 3.4)
  rod(g, m.dark, [x, 1046, z - 20], [x, 1040, 2000], 2.2)
}
export const panelVent = (s) => [s * 432, py(385), PANEL[1] + 2]
function instruments(make, m, liveVents) {
  const Z = PANEL[1],
    picture = print()
  let map = null
  if (picture) {
    map = new T.CanvasTexture(picture)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
  }
  const face = printedPaint('Panel paint', 0x858584, map),
    unit = printedPaint('Display unit', 0x15171a, map),
    lit = printedPaint('Display picture', 0x070b10, map, map && { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.55 })
  // The printed picture lies flat over every part, whatever its depth.
  const printed = (o) => {
    o.updateMatrix()
    o.geometry.applyMatrix4(o.matrix)
    o.position.set(0, 0, 0)
    o.rotation.set(0, 0, 0)
    const { position, uv } = o.geometry.attributes
    for (let i = 0; i < position.count; i++)
      uv.setXY(i, (position.getX(i) / UNIT + 516 - LEFT) / WIDE, 1 - (590 - (position.getY(i) - PANEL[0]) / UNIT - TOP) / HIGH)
    return o
  }
  const g = make('Instrument_panel', 'pfd')
  g.name = 'Exterior_panel'
  const block = (to, mat, u, v, w, h, d, r = 1, z = Z) => box(to, mat, px(u), py(v), z + d / 2, w * UNIT, h * UNIT, d, undefined, r)
  const knob = (to, u, v, r, len, mat = m.black) => {
    cyl(to, mat, px(u), py(v), Z + len / 2, r * UNIT, len, 'z', undefined, 20)
    cyl(to, m.trim, px(u), py(v), Z + len + 0.3, r * UNIT * 0.8, 0.8, 'z', undefined, 20)
  }
  // Outline: a flat arch with rounded shoulders.
  const HALF = 486
  const crest = (x) => py(100) - 42 * pow(abs(x) / 380, 2) - 84 * pow(clamp((abs(x) - 370) / (HALF - 370)), 3)
  const across = (t) => HALF * sin((t - 0.5) * pi)
  printed(sheet(g, face, 72, 3, (u, v) => V(across(u), lerp(PANEL[0], crest(across(u)), v), Z)))
  sheet(g, m.trim, 72, 1, (u, v) => V(across(u), lerp(PANEL[0], crest(across(u)), v), Z - 3)) // plain back
  bead(g, m.dark, 4.5, 96, (u) => V(across(u), crest(across(u)), Z - 1))
  for (const s of [-1, 1]) bead(g, m.dark, 4.5, 6, (u) => V(s * HALF, lerp(PANEL[0], crest(HALF), u), Z - 1))
  bead(g, m.dark, 3, 8, (u) => V(lerp(-HALF, HALF, u), PANEL[0], Z - 2))
  // Dimmers and switches of the upper strip.
  for (const u of [61, 110]) knob(g, u, 191, 10, 15)
  const rocker = (u, v, w, color, on) => {
    block(g, m.black, u, v, w + 7, 44, 4)
    block(g, color, u, v, w, 35, 7, 1.5).rotation.x = on ? 0.16 : -0.16
  }
  for (const [u] of lights) rocker(u, 191, 14, m.pale, false)
  block(g, m.red, 290, 175, 20, 38, 17, 3)
  rod(g, m.metal, [px(290), py(188), Z + 10], [px(290), py(200), Z + 24], 2.4)
  // Round instruments.
  for (const u of [384, 516, 648]) ring(g, m.black, px(u), py(172), Z + 2, 55 * UNIT, 2.6, 'z')
  knob(g, 561, 216, 10, 15)
  knob(g, 606, 213, 12, 13)
  ring(g, m.black, px(761), py(178), Z + 3, 38 * UNIT, 4, 'z')
  knob(g, 761, 210, 11, 9)
  block(g, m.black, 902, 193, 23, 23, 7, 2)
  block(g, m.red, 966, 196, 28, 17, 7, 1.5)
  // Display units. The knobs of both are the same.
  units.forEach(([a, b], n) => {
    const d = make(n ? 'Map_display' : 'Flight_display', 'pfd')
    d.name = n ? 'Exterior_map_display' : 'Exterior_flight_display'
    printed(block(d, unit, a + 203.5, 385.5, 407, 265, 8, 5))
    printed(mesh(d, new T.PlaneGeometry(288 * UNIT, 216 * UNIT), lit, px(b + 144), py(378.5), Z + 8.4))
    for (const [u, v, r, len, top] of [[13, 270, 5, 13], [13, 313, 13, 18, 8], [13, 362, 13, 18], [13, 499, 13, 18, 8], [382, 270, 5, 13], [382, 313, 13, 18, 8], [382, 362, 13, 18, 8], [382, 405, 10, 22], [382, 499, 13, 18, 8]]) {
      knob(d, a + u, v, r, len)
      if (top) knob(d, a + u, v, top, len + 7)
    }
    const key = (u, v, w, h) => mesh(d, new T.BoxGeometry(w * UNIT, h * UNIT, 4), m.trim, px(u), py(v), Z + 9)
    for (let k = 0; k < 12; k++) key(b + 13.4 + 24.2 * k, 509, 18, 7)
    for (const v of [434, 449, 464]) for (const u of [371, 392]) key(a + u, v, 15, 8)
    key(a + 13, 287, 14, 7)
    key(a + 382, 287, 14, 7)
  })
  // Audio panel.
  printed(block(g, unit, 445, 385.5, 50, 265, 7, 2))
  for (let k = 0; k < 12; k++)
    for (const u of [434, 456]) mesh(g, new T.BoxGeometry(16 * UNIT, 9 * UNIT, 4), m.trim, px(u), py(268 + 16.4 * k), Z + 8)
  knob(g, 445, 475, 9, 18)
  cyl(g, m.red, px(445), py(500), Z + 9, 8 * UNIT, 8, 'z', undefined, 20)
  // Circuit breakers.
  for (const [v, row] of breakers) row.forEach((t, k) => cyl(g, m.black, px(column(k)), py(v), Z + 4, 6.4 * UNIT, 9, 'z', undefined, 14))
  // Lower strip: master switches, ignition key, fuel pump, pitot heat, flap lamps and frame of the flap switch.
  for (const [u, , color] of rockers) rocker(u, 555, 14, color === 'red' ? m.red : m.pale, false)
  cyl(g, m.metal, px(516), py(553), Z + 3, 15 * UNIT, 8, 'z', undefined, 28)
  cyl(g, m.bolt, px(516), py(553), Z + 6, 9 * UNIT, 8, 'z', undefined, 24)
  block(g, m.metal, 516, 553, 3, 12, 22)
  block(g, m.metal, 516, 557, 3, 24, 15, 2, Z + 20)
  for (const v of [533, 551, 570]) cyl(g, m.trim, px(758), py(v), Z + 1.5, 6 * UNIT, 5, 'z', undefined, 16)
  for (const u of [803, 853]) block(g, m.dark, u, 553, 5, 46, 14, 1.5)
  // The dark space behind the foot of the panel.
  box(g, m.dark, 0, 1015, 2004, 190, 96, 4)
  // The explorer installs movable nozzles here. Keep the static pair in other labs.
  if (liveVents) return
  for (const s of [-1, 1]) {
    const [x, y] = panelVent(s)
    ring(g, m.black, x, y, Z + 2, 37, 6, 'z')
    const ball = mesh(g, new T.SphereGeometry(33, 28, 18, 0, tau, 0, 1.25), m.black, x, y, Z - 9)
    ball.rotation.x = pi / 2
    cyl(g, m.dark, x, y, Z + 22, 17, 14, 'z', undefined, 28)
    cyl(g, m.black, x, y, Z + 29.2, 13, 0.6, 'z', undefined, 28)
  }
}
// Center console after a photo of the cockpit: a slope with cabin heat, defrost and parking brake, one
// black plate with the power levers and the fuel selector, then the trim wheel.
const DECK = [1003, 2044, 2452] // height of the plate, its front and rear edge
const HUB = 2375 // station of the fuel selector
function consolePrint() {
  if (!globalThis.document) return null
  const c = document.createElement('canvas')
  c.width = 528
  c.height = 1964 // 4 dots per mm: 412 mm of plate, then 79 mm of slope
  const x = c.getContext('2d')
  x.scale(4, 4)
  x.fillStyle = '#17191c'
  x.fillRect(0, 0, 132, 491)
  x.translate(66, 0)
  const ink = '#f2f2ee'
  const text = (t, u, v, size = 5.4, turn = 0, color = ink) => {
    x.save()
    x.translate(u, v)
    x.rotate(turn)
    x.font = '600 ' + size + 'px Arial, Helvetica, sans-serif'
    x.fillStyle = color
    x.textAlign = 'center'
    t.split('|').forEach((row, k) => x.fillText(row, 0, k * size * 1.05 + size * 0.35))
    x.restore()
  }
  const slot = (u, a, b, w) => {
    x.beginPath()
    x.roundRect(u - w / 2, a, w, b - a, w / 2)
    x.fillStyle = '#020303'
    x.fill()
    x.strokeStyle = ink
    x.lineWidth = 0.7
    x.stroke()
  }
  x.strokeStyle = ink
  x.lineWidth = 0.9
  x.strokeRect(-62.5, 3.5, 125, 401)
  // Power levers.
  for (const [u, front, rear, name] of [[-50, 'MAX', 'IDLE', 'THROTTLE'], [0, 'HIGH|RPM', 'LOW|RPM', 'PROPELLER'], [50, 'RICH', 'LEAN', 'MIXTURE']]) {
    slot(u, 54, 166, 13)
    const side = u > 0 ? -11 : 11
    text(front, u, front.includes('|') ? 40 : 45)
    text(rear, u, 174)
    text(name, u + side, 110, 5, u > 0 ? -pi / 2 : pi / 2)
    for (let k = 0; k <= 8; k++) x.fillRect(u - (u > 0 ? 9.6 : -7.4), 62 + 12 * k, 2.2, 0.6)
  }
  // Fuel selector.
  const hub = HUB - DECK[1]
  text('FUEL SELECTOR', 0, 214, 5.6)
  for (const [u, v, t, a, color] of [[-46, -76, 'LEFT', -45, ink], [46, -76, 'RIGHT', 45, ink], [43, 58, 'OFF', 163, '#ff6158']]) {
    text(t, u, hub + v, 7, 0, color)
    const [s, d] = [sin(a * rad), -cos(a * rad)]
    x.beginPath()
    x.moveTo(44 * s, hub + 44 * d)
    x.lineTo(62 * s, hub + 62 * d)
    x.strokeStyle = color
    x.lineWidth = 1.6
    x.stroke()
  }
  // Slope.
  x.translate(0, 412)
  for (const [u, name] of [[-30, 'CABIN HEAT'], [0, 'DEFROST'], [30, 'PARK BRAKE']]) {
    slot(u, 8, 72, 7)
    text(name, u + 9.5, 40, 5, pi / 2)
  }
  return c
}
function centerConsole(make, m) {
  const picture = consolePrint()
  let map = null
  if (picture) {
    map = new T.CanvasTexture(picture)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
  }
  const ink = printedPaint('Console plate', 0x17191c, map)
  const g = make('Center_console', 'console'),
    f = make('Fuel_selector_plate', 'selector')
  f.name = 'Fuel_selector_face'
  const [Y, A, B] = DECK
  box(g, m.lining, 0, (802 + Y - 3) / 2, 2342, 156, Y - 805, 700, undefined, 12)
  // Flat sheets that show part of the printed picture. a and b: from where to where, in mm of the picture.
  const plate = (to, a, b, at) => {
    const o = sheet(to, ink, 1, 1, (u, v) => at(66 * (2 * u - 1), v))
    const { uv } = o.geometry.attributes
    for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i), 1 - lerp(a, b, uv.getY(i)) / 491)
  }
  const cut = 2246
  plate(g, 0, cut - A, (x, v) => V(x, Y, lerp(A, cut, v)))
  plate(f, cut - A, B - A, (x, v) => V(x, Y, lerp(cut, B, v)))
  box(g, m.dark, 0, Y - 2.5, (A + cut) / 2, 133, 4, cut - A, undefined, 1)
  box(f, m.dark, 0, Y - 2.5, (cut + B) / 2, 133, 4, B - cut, undefined, 1)
  // Slope up to the panel, with three small levers.
  const slope = (x, v, e = 0) => V(x, lerp(1062, Y - 1, v) + e * 0.55, lerp(2032, 2083, v) + e * 0.83)
  plate(g, 412, 491, (x, v) => slope(x, v))
  for (const s of [-1, 1])
    sheet(g, m.lining, 1, 1, (u, v) => {
      const p = slope(66 * s, v)
      return V(p.x, p.y, lerp(2000, p.z, u))
    })
  for (const [u, v] of [[-30, 0.8], [0, 0.8], [30, 0.2]]) {
    const a = slope(u, v, 0),
      b = slope(u, v, 9)
    rod(g, m.metal, a.toArray(), b.toArray(), 2.4)
    cyl(g, m.metal, b.x, b.y, b.z, 5.5, 9, 'x', undefined, 20)
  }
  // Well of the trim wheel.
  box(g, m.dark, 0, Y - 3, 2545, 66, 3, 178, undefined, 1)
}
function rearGlass(make, m, s) {
  const left = s < 0
  const g = make(left ? 'Left_rear_door' : 'Cabin_arch', left ? 'door' : 'fixed')
  const band = bands(s)
  const seam = left ? SEAM : -LAP
  const lift = left ? 3 : 0 // the right side has no door, so its skin runs on without a step
  if (left) band(make('Cabin_arch', 'body'), m.white, 0, SEAM, trailing, () => 4120, 10, 26, 2)
  // The window rises steeply behind the post and tapers to a round end. Roof and lower
  // white sill remain part of the door.
  const a0 = 26 * rad,
    a1 = 73.4 * rad
  const fore = around([[26, 3180], [28, 3104], [32.4, 3079], [44, 3044], [59, 2991], [68, 2956], [72, 2966], [73.4, 3010]])
  const aft = around([[26, 3420], [28.4, 3780], [33, 3896], [38, 3948], [43, 3964], [48, 3950], [54, 3892], [60.5, 3780], [66.5, 3590], [70.6, 3330], [73.4, 3060]])
  band(g, m.white, seam, a0 + LAP / 2, doorFront, doorAft, 6, 40, lift)
  band(g, m.white, a1 - LAP / 2, SILL, doorFront, doorAft, 12, 40, lift)
  band(g, m.white, a0, a1, doorFront, fore, 60, 6, lift)
  band(g, m.white, a0, a1, aft, doorAft, 60, 10, lift)
  band(g, m.glass, a0, a1, fore, aft, 60, 40, 3)
  for (const f of [fore, aft])
    bead(g, m.charcoal, 3, 76, (u) => {
      const a = lerp(a0, a1, (1 - cos(u * pi)) / 2)
      return skin(f(a), s * a, 3)
    })
  for (const a of [a0, a1]) bead(g, m.charcoal, 3, 12, (u) => skin(lerp(fore(a), aft(a), u), s * a, 4))
  // White backing under the seams of the skin, so that no gap opens between two patches.
  const back = (n, f) => bead(g, m.white, 8, n, (u) => skin(...f(u), -10))
  for (const a of [a0, a1])
    for (const [f, h] of [[doorFront, fore], [aft, doorAft]]) back(6, (u) => [lerp(f(a), h(a), u), s * a])
  if (!left) {
    for (const f of [doorFront, doorAft]) back(32, (u) => [f(SILL * u), s * SILL * u])
    return
  }
  for (const f of [doorFront, doorAft])
    for (const [c, r, e] of [
      [m.line, 1.7, 4],
      [m.white, 10, -7],
    ])
      bead(g, c, r, 32, (u) => skin(f(lerp(seam, SILL, u)), -lerp(seam, SILL, u), e))
  for (const a of [seam, SILL]) {
    const along = (e) => (u) => skin(lerp(doorFront(a), doorAft(a), u), -a, e)
    bead(g, m.line, 1.7, 29, along(4))
    bead(g, m.white, 12, 29, along(-10))
  }
  for (const z of [3190, 3880]) {
    const h = group(g, ...skin(z, -seam, 5).toArray())
    h.rotation.x = z > 3300 ? 0.27 : 0.06
    h.rotation.z = 0.33
    box(h, m.white, 0, 0, 0, 58, 10, 81, null, 4)
    cyl(h, m.metal, 0, 5, 0, 5.5, 80, 'z')
    for (const k of [-1, 1]) cyl(h, m.bolt, 0, 5, k * 21, 6.4, 4, 'z')
  }
}

// 71-10-00 Fig 1. The front is a rounded cap around the spinner. A rolled lip surrounds each
// drooping cooling inlet, with a soft bulge running aft behind it. The upper cowl reaches back to the
// canopy, the lower one ends at a slanted joint. Under it a chin deepens aft and ends open. Exhaust
// and nose leg leave there. The fuel injector air intake is centered below the spinner.
// apart: the upper cowl goes into a group of its own, so that a page can lift it off. Returns the axis
// of the oil door.
export function cowling(make, m, apart = false) {
  const host = 'Split_engine_cowl'
  const c = make(host, 'cowl'),
    top = apart ? make(host, 'upper') : c
  const inlet = { x: 336, y: 1150, a: 74, b: 47, tilt: -27 * rad }
  const FRONT = 866 // where the rounded front turns into the sides
  const AXIS = 1150, // height of the propeller shaft
    HOLE = 167 // radius of the opening behind the spinner
  // Chin below the lower cowl: [station, half width, lower edge]. It starts right behind the spinner, as in
  // the photo of the school's aircraft, and leaves room for the injector, its air filter and the muffler.
  const shape = spline([[789, 72, 956], [808, 92, 884], [832, 112, 842], [866, 130, 806], [905, 148, 774], [953, 164, 744], [1012, 182, 714], [1080, 198, 690], [1140, 206, 675], [1320, 210, 634], [1450, 208, 600], [1628, 202, 563]])
  // Long soft bulge that runs aft from each inlet and ends sharply along the split line.
  const cheek = (z, y) =>
    0.062 * smooth((1600 - z) / 640) * smooth((y - 1034) / 46) * Math.exp(-((max0(y - 1150) / 92) ** 2))
  const cowl = (z, a) => {
    const p = skin(z, a)
    p.x *= 1 + cheek(z, p.y)
    return p
  }
  const [w, belt, crown, keel] = section(FRONT)
  // Station of the front at (x, y). Almost square at the top edge, rounder at the sides. Below the spinner it stays
  // in front of ring gear, starter and alternator pulley.
  const cap = (x, y) => {
    const up = y > belt,
      n = 2 / fullness(FRONT, up),
      h = pow(up ? (y - belt) / (crown - belt) : (belt - y) / (belt - keel), n),
      q = pow(abs(x) / (w * (1 + cheek(FRONT, y))), n),
      r = Math.min(1, pow(q + h, 1 / n)),
      t = h / (q + h + 1e-9)
    return FRONT - 121 * sqrt(1 - pow(r, lerp(2.1, 5, t)))
  }
  // The chin replaces the skin of the lower cowl. On both sides the two meet at half width reach(z): behind the front
  // at angle mouth(z), and brim(z) is the height of that line.
  const FLARE = 26,
    reach = (z) => shape(z)[0] + FLARE * smooth((1640 - z) / 420) - 2
  const halve = (a, b, inside) => {
    for (let k = 0; k < 22; k++) {
      const c = (a + b) / 2
      if (inside(c)) b = c
      else a = c
    }
    return a
  }
  const mouth = (z) => halve(pi / 2, pi, (a) => cowl(z, a).x < reach(z))
  const line = (z) => (z < FRONT ? halve(belt, keel, (y) => cap(reach(z), y) > z) : cowl(z, mouth(z)).y)
  const START = halve(FRONT, 760, (z) => line(z) < shape(z)[1])
  const levels = sample(80, (t) => line(lerp(START, 1628, t)))
  const brim = (z) => {
    const t = clamp((z - START) / (1628 - START)) * 80,
      i = Math.min(79, Math.floor(t))
    return lerp(levels[i], levels[i + 1], t - i)
  }
  for (const s of [-1, 1]) {
    const at = (z, a) => cowl(z, s * a)
    const upper = (u, v) => {
      let a = v * 95 * rad,
        z = 0
      for (let k = 0; k < 8; k++) {
        z = lerp(FRONT, leading(Math.min(a, SILL)) - 4, u)
        a = v * split(z) * rad
      }
      return at(z, a)
    }
    if (s < 0) sheet(top, m.white, 64, 48, upper)
    else {
      // The skin has an opening under the oil door.
      const place = (f, t) => {
        const z = 1385 + f * 86 * sin(t),
          a = 0.417 + f * 0.185 * cos(t)
        return [(z - FRONT) / (leading(a) - 4 - FRONT), a / (split(z) * rad)]
      }
      const round = Array.from({ length: 73 }, (_, i) => place(0.95, (tau * i) / 72)),
        [u0, u1] = [Math.min(...round.map((p) => p[0])) - 0.02, Math.max(...round.map((p) => p[0])) + 0.02],
        [v0, v1] = [Math.min(...round.map((p) => p[1])) - 0.03, Math.max(...round.map((p) => p[1])) + 0.03]
      for (const [a, b, d, e, n, k] of [[0, u0, 0, 1, 24, 48], [u1, 1, 0, 1, 32, 48], [u0, u1, 0, v0, 12, 14], [u0, u1, v1, 1, 12, 26]])
        sheet(top, m.white, n, k, (u, v) => upper(lerp(a, b, u), lerp(d, e, v)))
      sheet(top, m.white, 96, 6, (u, v) => {
        const [p, q] = place(0.95, tau * u),
          mid = [(u0 + u1) / 2, (v0 + v1) / 2],
          x = (p - mid[0]) / ((u1 - u0) / 2),
          y = (q - mid[1]) / ((v1 - v0) / 2),
          k = 1 / Math.max(abs(x), abs(y))
        return upper(lerp(p, mid[0] + (p - mid[0]) * k, v), lerp(q, mid[1] + (q - mid[1]) * k, v))
      })
    }
    sheet(c, m.white, 48, 40, (u, v) => {
      let a = 0,
        z = FRONT
      for (let k = 0; k < 8; k++) {
        a = lerp(split(z) * rad, mouth(z), v)
        z = lerp(FRONT, joint(a) - 3, u)
      }
      return at(z, a)
    })
    const edge = (u) => {
      if (u < 0.72) return cowl(FRONT, (pi * s * u) / 0.72)
      if (u < 0.76) return V(0, lerp(keel, AXIS - HOLE, (u - 0.72) / 0.04), FRONT)
      if (u > 0.97) return V(0, lerp(AXIS + HOLE, crown, (u - 0.97) / 0.03), FRONT)
      const a = (pi * (u - 0.76)) / 0.21
      return V(s * HOLE * sin(a), AXIS - HOLE * cos(a), FRONT)
    }
    const ring = (u, r) => {
      const e = edge(u),
        a = atan2(e.y - inlet.y, abs(e.x) - inlet.x) - inlet.tilt,
        x = r * inlet.a * cos(a),
        y = r * inlet.b * sin(a)
      const p = V(s * (inlet.x + x * cos(inlet.tilt) - y * sin(inlet.tilt)), inlet.y + x * sin(inlet.tilt) + y * cos(inlet.tilt), 0)
      p.z = cap(p.x, p.y)
      return p
    }
    // One surface from the rolled lip of the inlet to the outline of the front, with a round opening behind the
    // spinner for propeller flange and ring gear.
    const R = 1.5
    const covered = (p) => {
      const z = cap(p.x, p.y)
      return p.y < belt && z > START && abs(p.x) < reach(z)
    }
    const ends = new Map()
    const end = (u) => {
      if (!ends.has(u)) {
        const f = (t) => covered(ring(u, R).lerp(edge(u), t))
        ends.set(u, f(0.999) ? halve(0, 1, f) : 1)
      }
      return ends.get(u)
    }
    const open = (p) => {
      const d = Math.hypot(p.x, p.y - AXIS)
      if (d < HOLE) {
        p.x *= HOLE / d
        p.y = AXIS + ((p.y - AXIS) * HOLE) / d
      }
      return p
    }
    sheet(c, m.white, 120, 30, (u, v) => {
      if (v > 0.42) {
        const t = sin(((v - 0.42) / 0.58) * (pi / 2))
        const p = open(ring(u, R).lerp(edge(u), t * end(u)))
        p.z = t * end(u) > 0.9999 && u < 0.72 ? FRONT : cap(p.x, p.y)
        return p
      }
      if (v > 0.14) {
        const t = (v - 0.14) / 0.28,
          p = ring(u, lerp(1.1, R, t))
        p.z -= 11 * (1 - smooth(t))
        return p
      }
      const t = (v / 0.14) * (pi / 2),
        p = ring(u, 1 + 0.1 * (1 - cos(t)))
      p.z += lerp(10, -11, sin(t))
      return p
    })
    sheet(c, m.white, 60, 2, (u, v) => {
      const a = s * pi * u,
        p = V(HOLE * sin(a), AXIS + HOLE * cos(a), 0)
      p.z = cap(p.x, p.y) + 7 * v
      return p
    })
    const lip = (u, r, d) => {
      const p = ring(u, r)
      p.z += d
      return p
    }
    sheet(c, m.shadow, 100, 4, (u, v) => lip(u, 1 - 0.05 * v, 10 + 26 * v))
    sheet(c, m.dark, 100, 4, (u, v) => lip(u, 0.95 - 0.17 * v, 36 + 34 * v))
    sheet(c, m.black, 100, 2, (u, v) => lip(u, 0.78 * (1 - v), 70))
    // Split line and joint with their quarter-turn fasteners.
    const seam = (z, d) => at(z, split(z) * rad).add(V(s * d, 0, 0))
    bead(top, m.line, 1.6, 60, (u) => seam(lerp(FRONT + 4, 1955, u), 1))
    const rim = (u, d) => {
      const a = lerp(split(1428) * rad, pi, u)
      return skin(joint(a), s * a, d)
    }
    bead(c, m.line, 1.6, 48, (u) => rim(u, 1))
    const screws = [902, 1002, 1118, 1236, 1425, 1611, 1800, 1932].map((z) => at(z, (split(z) - 1.6) * rad))
    const above = screws.length
    for (const a of [103, 134]) screws.push(skin(joint(a * rad) - 16, s * a * rad))
    for (const [i, p] of screws.entries()) {
      const k = group(i < above ? top : c, ...p.toArray())
      k.rotation.z = atan2(p.y - 1090, abs(p.x) * 1.6) * s
      cyl(k, m.bolt, s * 1.5, 0, 0, 6, 4, 'x', null, 16)
      box(k, m.dark, s * 3.7, 0, 0, 1.5, 1.6, 8)
    }
  }
  const chin = (z, v, d = 0) => {
    const [h, low] = shape(z),
      a = v * pi,
      top = brim(z)
    const flare = FLARE * smooth((abs(v) - 0.36) / 0.14)
    const x = (h - d) * Math.sign(sin(a)) * pow(abs(sin(a)), 0.5) + Math.sign(v) * flare * smooth((1640 - z) / 420)
    return V(x, low + d + (top - low - d) * (1 - pow(max0(cos(a)), 0.62)), z)
  }
  sheet(c, m.white, 60, 48, (u, v) => chin(lerp(START, 1628, u * (0.55 + 0.45 * u)), v - 0.5))
  sheet(c, m.edge, 2, 48, (u, v) => chin(1628, v - 0.5, 9 * u))
  sheet(c, m.trim, 10, 48, (u, v) => chin(1628 - 190 * u, v - 0.5, 9))
  sheet(c, m.black, 12, 48, (u, v) => {
    const p = chin(1438, v - 0.5, 9)
    return V(p.x * (1 - u), lerp(p.y, 700, u), 1438)
  })
  // Opening for the fuel injector air in the slanted front of the chin.
  const slope = (x, z, d) => {
    const [h, low] = shape(z),
      top = brim(z),
      t = Math.min(1, (abs(x) / h) ** 2)
    return V(x, low + (top - low) * (1 - pow(sqrt(1 - t * t), 0.62)) - 0.6 * d, z - 0.8 * d)
  }
  const round = (v) => Math.sign(v) * pow(abs(v), 0.55)
  const slot = (u, r, d) => slope(68 * r * round(cos(tau * u)), 825 + 23 * r * round(sin(tau * u)), d)
  sheet(c, m.white, 72, 8, (u, v) => slot(u, 1.16 - 0.16 * v, 7 * sin(v * 0.75 * pi)))
  sheet(c, m.shadow, 72, 2, (u, v) => slot(u, 1 - 0.07 * v, 5 - 3 * v))
  sheet(c, m.black, 72, 3, (u, v) => slot(u, 0.94 * (1 - v), 2.5))
  const hatch = make(host, 'oilDoor')
  const point = (u, f, d) => skin(1385 + f * 86 * sin(tau * u), 0.417 + f * 0.185 * cos(tau * u), d)
  sheet(hatch, m.white, 56, 6, (u, v) => point(u, v, 4))
  bead(hatch, m.line, 1.8, 52, (u) => point(u, 1, 3))
  const stud = point(0.5, 0.78, 6)
  cyl(hatch, m.bolt, ...stud.toArray(), 9, 5, 'y')
  box(hatch, m.charcoal, stud.x, stud.y + 3, stud.z, 12, 1.2, 2)
  const hinge = point(0, 0.985, 7)
  cyl(hatch, m.metal, ...hinge.toArray(), 4.5, 53, 'z')
  for (const k of [-1, 1]) cyl(hatch, m.bolt, hinge.x, hinge.y, hinge.z + 14 * k, 4.8, 3, 'z')
  // AMM 78-00. The shared muffler's tail pipe leaves behind the chin.
  const out = make(host, 'exhaust')
  const tip = V(95, 578, 1769),
    bend = V(95, 667, 1601),
    axis = tip.clone().sub(bend).normalize()
  rod(out, m.heat, [95, 692, 1471], bend.toArray(), 33, null, 36)
  mesh(out, new T.SphereGeometry(33, 28, 16), m.heat, ...bend.toArray())
  rod(out, m.heat, bend.toArray(), tip.toArray(), 33, null, 36)
  for (const [r, d, k] of [
    [33.4, -2, m.metal],
    [30, 0.5, m.black],
  ]) {
    const obj = cyl(out, k, ...tip.clone().addScaledVector(axis, d).toArray(), r, 3, 'y')
    obj.quaternion.setFromUnitVectors(V(0, 1, 0), axis)
  }
  return hinge
}

// Fin with dorsal root, rudder with its cut-off foot, bumper fin below the boom. Two thin strokes, no
// emblem. The rudder skin hangs on the animated rudder node.
const fin = spline([[1000, 6400, 7846, 96], [1085, 6470, 7857, 88], [1160, 6600, 7867, 78], [1290, 6930, 7885, 71], [1400, 7022, 7900, 69], [1650, 7168, 7934, 65], [1905, 7318, 7969, 61]])
const finPoint = (y, f, s, extra = 0) => {
  const [a, b, r] = fin(y)
  return V(s * (r * sqrt(1 - (1 - f) ** 2) * (1 - 0.42 * f) + extra), y, lerp(a, b, f))
}
const rudderShape = spline([[866, 7842, 7884, 34], [905, 7846, 7942, 36], [960, 7850, 8016, 37], [1075, 7862, 8166, 37], [1300, 7892, 8200, 36], [1600, 7932, 8240, 34], [1862, 7966, 8276, 32]])
const rudderPoint = (y, f, s, extra = 0) => {
  const [a, b, r] = rudderShape(y)
  const h = f < 0.06 ? sqrt(f / 0.06) : 1 - (f - 0.06) / 0.94
  return V(s * (r * h + 1.5 + extra), y, lerp(a, b, f))
}
function empennage(make, m) {
  const g = make('Swept_fin', 'fin'),
    r = make('Rudder', 'rudder'),
    square = (u) => u * u
  for (const s of [-1, 1]) {
    sheet(g, m.white, 44, 22, (u, v) => finPoint(lerp(1000, 1905, u), square(v), s))
    sheet(r, m.white, 44, 14, (u, v) => rudderPoint(lerp(866, 1862, u), square(v), s))
    // Strokes: [station, lower edge, upper edge]
    for (const [c, rows] of [
      [m.green, [[7080, 1188, 1190], [7300, 1262, 1322], [7560, 1384, 1462], [7800, 1520, 1590], [8080, 1712, 1714]]],
      [m.pale, [[7085, 948, 950], [7300, 972, 1030], [7600, 1022, 1092], [7850, 1086, 1150], [8135, 1190, 1192]]],
    ]) {
      const f = spline(rows),
        a = rows[0][0],
        b = rows.at(-1)[0],
        hinge = c === m.green ? 7922 : 7862
      const stroke = (o, z0, z1, point, shape) =>
        sheet(o, c, 40, 6, (u, v) => {
          const z = lerp(z0, z1, u),
            [lo, hi] = f(z),
            y = lerp(lo, hi, v),
            [front, back] = shape(y)
          return point(y, clamp((z - front) / (back - front)), s, 2)
        })
      if (c === m.green) stroke(g, a, hinge, finPoint, fin)
      else
        sheet(g, c, 40, 6, (u, v) => {
          const z = lerp(a, hinge - 10, u),
            [lo, hi] = f(z),
            y = lerp(lo, hi, v)
          if (y > 1050) return finPoint(y, clamp((z - fin(y)[0]) / (fin(y)[1] - fin(y)[0])), s, 3)
          const [, belt, crown] = section(z),
            t = clamp((y - belt) / (crown - belt)),
            side = skin(z, s * Math.acos(t), 3),
            above = finPoint(Math.max(y, 1000), clamp((z - 6410) / 1436), s, 3)
          return abs(above.x) > abs(side.x) ? above : side
        })
      stroke(r, hinge + 8, b, rudderPoint, rudderShape)
    }
    bead(g, m.line, 1.5, 30, (u) => finPoint(lerp(1040, 1880, u), 1, s, 0.5))
  }
  sheet(r, m.white, 14, 4, (u, v) => rudderPoint(1862, square(u), 2 * v - 1))
  sheet(r, m.white, 14, 4, (u, v) => rudderPoint(866, square(u), 2 * v - 1))
  const bullet = mesh(g, new T.SphereGeometry(1, 36, 20), m.white, 0, 1912, 7640)
  bullet.scale.set(84, 50, 300)
  // Ventral bumper. It belongs to the hull, not to the fin.
  const keel = make('Composite_shell', 'bumper')
  const low = spline([[6700, 842, 0], [6800, 760, 14], [6900, 716, 20], [7200, 704, 22], [7540, 690, 22]])
  for (const s of [-1, 1])
    sheet(keel, m.white, 30, 8, (u, v) => {
      const z = lerp(6700, 7540, u),
        [y, h] = low(z)
      return V(s * h * sqrt(1 - (1 - v) ** 4), lerp(y, section(z)[3] + 12, v), z)
    })
  sheet(keel, m.white, 2, 8, (u, v) => {
    const [y, h] = low(7540)
    return V((2 * u - 1) * h * sqrt(1 - (1 - v) ** 4), lerp(y, section(7540)[3] + 12, v), 7540)
  })
  rod(keel, m.metal, [0, 700, 7300], [0, 686, 7530], 6, null, 10)
}

// Slim white covers over the flap and aileron hinge arms.
function hinges(g, m, s) {
  // [span, front, rear, depth, lowest point as a share of the length]
  for (const [x, a, b, depth, low] of [
    [1200, 0.61, 0.83, 62, 0.3],
    [2700, 0.655, 0.83, 68, 0.27],
    [3740, 0.66, 0.84, 62, 0.3],
    [4420, 0.66, 0.84, 58, 0.3],
  ]) {
    const length = 1280 - Math.max(0, x - 3210) * 0.211
    const point = (f, d) => {
      const q = foil(x * s, f, -1)
      const base = 678 + (x - 455) * Math.tan(5 * rad)
      return V(q.x, base + ((q.y - base) * length) / 1280 - d, 2110 + (x - 435) * 0.01746 + length * f)
    }
    for (const side of [-1, 1])
      sheet(g, m.white, 26, 8, (u, v) => {
        const f = lerp(a, b, u),
          tip = u < low ? pow(sin((pi / 2) * (u / low)), 0.8) : 1 - 0.72 * smooth(((u - low) / (1 - low)) * 1.25) - 0.28 * smooth((u - low) / (1 - low))
        const p = point(Math.min(f, 0.764), depth * tip * (1 - v) - 2)
        p.z = 2110 + (x - 435) * 0.01746 + length * f
        p.x += side * 13 * sqrt(1 - (1 - v) ** 3)
        return p
      })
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
// The first model's flat tip panels give way to the turned-up tips.
function trimWings(body) {
  const v = V()
  for (const name of ['Upper_wing_L', 'Upper_wing_R', 'Lower_wing_L', 'Lower_wing_R'])
    body.getObjectByName(name).traverse((o) => {
      if (!o.isMesh || !o.geometry.index) return
      const { position } = o.geometry.attributes,
        ix = o.geometry.index,
        kept = []
      const x = (i) => abs(v.fromBufferAttribute(position, ix.getX(i)).applyMatrix4(o.matrixWorld).x)
      for (let i = 0; i < ix.count; i += 3)
        if (x(i) + x(i + 1) + x(i + 2) < 3 * 5.679) kept.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2))
      if (kept.length < ix.count) o.geometry.setIndex(kept)
    })
}
// Spars, ribs and frames end just inside the skin.
function tuck(body) {
  // Gap in mm. It is larger in the wing, whose skin is a little flatter between its corner points.
  const v = V(),
    gap = 6,
    deep = 14
  const wing = () => {
    const a = abs(v.x),
      f = clamp((v.z - 2110 - (a - 435) * 0.01746) / (1280 - max0(a - 3210) * 0.211))
    v.y = Math.max(Math.min(v.y, outer(v.x, Math.max(f, 0.004), 1).y - deep), outer(v.x, Math.max(f, 0.004), -1).y + deep)
  }
  const hull = () => {
    const [w, belt, top, base] = section(v.z),
      up = v.y > belt,
      h = up ? top - belt : belt - base,
      k = fullness(v.z, up),
      out = pow(pow(abs(v.x) / w, 2 / k) + pow(abs(v.y - belt) / h, 2 / k), k / 2)
    const shrink = Math.min(1, (1 - gap / Math.min(w, h)) / out)
    v.x *= shrink
    v.y = belt + (v.y - belt) * shrink
  }
  for (const [name, fit] of [
    ['Spars_ribs_L', wing],
    ['Spars_ribs_R', wing],
    ['Cabin_frames', hull],
  ])
    body.getObjectByName(name)?.traverse((o) => {
      if (!o.isMesh) return
      const back = o.matrixWorld.clone().invert()
      o.geometry = o.geometry.clone()
      const { position } = o.geometry.attributes
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld).multiplyScalar(1000)
        const { x, y } = v
        fit()
        if (v.x === x && v.y === y) continue
        v.multiplyScalar(0.001).applyMatrix4(back)
        position.setXYZ(i, ...v.toArray())
      }
    })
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
// The heated probe is one swept blade under the left wing (AFM 7.12). Total pressure enters at the
// leading edge, static pressure at the lower and the rear edge.
function pitotBlade(g, m) {
  const x = -3300,
    depth = 88
  const outline = (f, h) => {
    // f 0 front, 1 rear. h 0 at the wing, 1 at the lower edge.
    const a = lerp(2300, 2434, h),
      b = lerp(2478, 2466, h),
      t = 11 * (1 - 0.35 * h) * sqrt(max0(1 - (2 * f - 1) ** 4))
    return [lerp(a, b, f), foil(x, (lerp(a, b, f) - 2160) / 1261, -1).y + 6 - (depth + 6) * h, t]
  }
  for (const side of [-1, 1])
    sheet(g, m.white, 24, 18, (u, v) => {
      const [z, y, t] = outline((1 - cos(pi * u)) / 2, v)
      return V(x + side * t, y, z)
    })
  sheet(g, m.white, 24, 4, (u, v) => {
    const [z, y, t] = outline((1 - cos(pi * u)) / 2, 1)
    return V(x + (2 * v - 1) * t, y, z)
  })
  const hole = (f, h, axis, r) => {
    const [z, y] = outline(f, h)
    cyl(g, m.metal, x, y, z, r + 2, 3, axis)
    cyl(g, m.black, x, y - (axis === 'y' ? 1 : 0), z + (axis === 'z' ? (f ? 1 : -1) : 0), r, 3, axis)
  }
  hole(0, 0.72, 'z', 4)
  hole(1, 0.62, 'z', 2.5)
  hole(0.6, 1, 'y', 2.5)
}
// The outer wing sweeps back and turns up gently. Its position and strobe lights sit at the rear end.
const TIP = 5680
function tipPoint(x, f, face) {
  const t = clamp((x - TIP) / 290)
  const chord = lerp(759, 205, pow(t, 1.9)),
    nose = 2201 + 600 * pow(t, 2.1)
  const base = 678 + (3210 - 455) * Math.tan(5 * rad)
  const h = ((foil(3210, f, face).y - base) * chord) / 1280,
    phi = Math.atan(0.95 * pow(t, 0.9)) + 0.087
  return V(x - h * sin(phi), 678 + (x - 455) * Math.tan(5 * rad) + 78 * pow(t, 1.9) + h * cos(phi), nose + chord * f)
}
function wingtip(g, m, s) {
  const at = (x, f, face) => {
    const p = tipPoint(x, f, face)
    p.x *= s
    return p
  }
  for (const face of [1, -1]) sheet(g, m.white, 34, 30, (u, v) => at(lerp(TIP - 2, 5970, u), (1 - cos(pi * v)) / 2, face))
  sheet(g, m.white, 4, 30, (u, v) => {
    const f = (1 - cos(pi * v)) / 2
    return at(5970, f, 1).lerp(at(5970, f, -1), u)
  })
  bead(g, m.line, 1.4, 60, (u) => at(TIP + 2, 1 - abs(2 * u - 1), u < 0.5 ? 1 : -1))
  // The light unit stands on the outer end of the tip, in line with the chord.
  const base = at(5970, 0.46, 1).lerp(at(5970, 0.46, -1), 0.5),
    front = at(5970, 0.2, 1).lerp(at(5970, 0.2, -1), 0.5),
    out = base.clone().sub(at(5960, 0.46, 1).lerp(at(5960, 0.46, -1), 0.5)).setZ(0).normalize(),
    k = group(g, ...base.clone().addScaledVector(out, 11).toArray())
  // Local axes: y away from the tip, z along the chord to the rear.
  const back = base.clone().sub(front).normalize(),
    side = V().crossVectors(out, back).normalize()
  k.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side, V().crossVectors(back, side), back))
  k.updateMatrix()
  // A small fairing leads from the thin tip to the foot of the unit.
  const down = V(1, 0, 0).applyQuaternion(k.quaternion).y < 0 ? -1 : 1
  const foot = (a) =>
    V(
      down * 22.5 * Math.sign(sin(a)) * pow(abs(sin(a)), 0.6),
      -2,
      -72 * Math.sign(cos(a)) * pow(abs(cos(a)), 0.75),
    ).applyMatrix4(k.matrix)
  sheet(g, m.white, 12, 64, (u, v) => {
    const a = v * tau
    return at(5946, 0.46 - 0.4 * cos(a), sin(a) < 0 ? -1 : 1).lerp(foot(a), u * u * (2 - u))
  })
  tipLight(k, m, s)
}
// One unit on each wingtip: red or green in front, the strobe in the middle, white to the rear.
// 142 mm long, 43 mm wide and 61 mm high (Whelen A600, equipment list of the flight manual).
function tipLight(g, m, s) {
  // Foot plate, rounded at both ends.
  const oval = new T.Shape()
  oval.absarc(0, -49.5, 20, pi, tau)
  oval.absarc(0, 49.5, 20, 0, pi)
  const bevel = { bevelThickness: 1.5, bevelSize: 1.5, bevelSegments: 2 }
  mesh(g, new T.ExtrudeGeometry(oval, { depth: 7, ...bevel }), m.metal, 0, -5, 0).rotation.x = -pi / 2
  for (const z of [-61, 61]) cyl(g, m.bolt, 0, 5, z, 4, 2, 'y', null, 12)
  // Half of an egg: closed toward dir, flat at its divider.
  const lens = (c, z, len, w, h, dir) =>
    sheet(g, c, 16, 20, (u, v) => {
      const a = (u * pi) / 2,
        b = v * pi
      return V(w * cos(a) * cos(b), 5 + h * cos(a) ** 0.8 * sin(b), z + dir * len * sin(a))
    })
  const color = s > 0 ? m.navGreen : m.navRed
  lens(color, -17, 42, 17, 37, -1)
  lens(m.navWhite, 24, 33, 15, 27, 1)
  for (const [z, w, h] of [
    [-16, 18.5, 40],
    [23, 18.5, 40],
  ])
    sheet(g, m.mirror, 2, 24, (u, v) => {
      const b = v * pi
      return V(w * cos(b) * (1 - (u === 1 ? 1 : 0)), 5 + h * sin(b) * (1 - (u === 1 ? 1 : 0)), z + (u ? 1.5 : -1.5))
    })
  // Clear dome with the flash tube.
  sheet(g, m.clear, 14, 28, (u, v) => {
    const a = (u * pi) / 2,
      b = v * tau
    return V(17 * cos(a) ** 0.35 * cos(b), 5 + 56 * sin(a) ** 0.8, 3.5 + 18 * cos(a) ** 0.35 * sin(b))
  })
  cyl(g, m.dark, 0, 9, 3.5, 13, 6, 'y', null, 28)
  const path = new T.CatmullRomCurve3([V(-6, 10, 3.5), V(-6, 36, 3.5), V(-3, 43, 3.5), V(3, 43, 3.5), V(6, 36, 3.5), V(6, 10, 3.5)])
  mesh(g, new T.TubeGeometry(path, 40, 3, 10, false), m.strobe)
}
// Outer wing panel. foil() describes the inner one, from x = 3210 the chord tapers.
function outer(x, f, face, out = 0) {
  const a = abs(x),
    length = 1280 - max0(a - 3210) * 0.211,
    base = 678 + (a - 455) * Math.tan(5 * rad)
  return V(x, base + ((foil(x, f, face).y - base) * length) / 1280 + face * out, 2110 + (a - 435) * 0.01746 + length * f)
}
// Window in the leading edge of the left wing: [outboard, inboard] end, upper and lower edge.
const WINDOW = { x: [-4765, -4335], over: 0.1384, under: 0.056 }
// Landing light outboard, taxi light inboard, on one plate behind the window.
export function wingLamps(g, m) {
  const { x, over, under } = WINDOW,
    depth = 0.088
  const inner = (px, face, v) => outer(px, lerp(face > 0 ? over : under, 0.118, v), face, -2 - 5 * v)
  // The bay: roof and floor follow the skin, the plate closes it to the rear.
  for (const face of [1, -1]) sheet(g, m.lining, 20, 4, (u, v) => inner(lerp(...x, u), face, v))
  sheet(g, m.lining, 20, 4, (u, v) => {
    const px = lerp(...x, u)
    return inner(px, 1, 1).lerp(inner(px, -1, 1), v)
  })
  for (const px of x)
    sheet(g, m.lining, 18, 6, (u, v) => {
      // From the upper edge around the nose to the lower edge, and back to the rear wall.
      const t = 2 * u - 1,
        edge = outer(px, t < 0 ? over * t * t : under * t * t, t < 0 ? 1 : -1, -1)
      return edge.lerp(inner(px, 1, 1).lerp(inner(px, -1, 1), u), v)
    })
  const plate = (u, v) => {
    const px = lerp(x[0] + 1, x[1] - 1, u)
    return outer(px, depth, 1, -4).lerp(outer(px, depth, -1, -4), v)
  }
  sheet(g, m.metal, 20, 4, plate)
  for (const [px, lens, tilt] of [
    [-4648, m.landing, 0.035],
    [-4452, m.taxi, 0.09],
  ]) {
    const c = plate((px - x[0]) / (x[1] - x[0]), 0.5),
      k = group(g, c.x, c.y, c.z)
    k.rotation.set(-tilt, 0, 0.087 * -1)
    ring(k, m.trim, 0, 0, -3, 40, 2.4, 'z')
    cyl(k, m.dark, 0, 0, -14, 39.5, 22, 'z')
    ring(k, m.metal, 0, 0, -25, 38.5, 2, 'z')
    // Reflector, bulb and the glass in front.
    sheet(k, m.mirror, 12, 40, (u, v) => V(37.5 * u * cos(v * tau), 37.5 * u * sin(v * tau), -25.2 - 0.6 * u ** 2 + 0.4 * (1 - u * u)))
    ring(k, m.trim, 0, 0, -25.8, 9, 1.1, 'z')
    mesh(k, new T.SphereGeometry(4.5, 16, 12), m.edge, 0, 0, -26.5)
    sheet(k, lens, 10, 40, (u, v) => V(38 * u * cos(v * tau), 38 * u * sin(v * tau), -27 - 6 * (1 - u * u)))
    for (let j = 0; j < 3; j++) {
      const a = (tau * j) / 3 + pi / 6
      cyl(k, m.bolt, 45.5 * cos(a), 40 * sin(a) * 0.86, -2, 3, 4, 'z', null, 12)
    }
  }
}
// Opens the skin for that window: the first model's leading edge gives way to one with a cut-out.
function lampWindow(make, body, m, lamps) {
  const { x: w, over, under } = WINDOW,
    from = -4977,
    to = -4277,
    end = 0.2085,
    v = V()
  for (const [name, face] of [
    ['Upper_wing_L', 1],
    ['Lower_wing_L', -1],
  ]) {
    const node = body.getObjectByName(name)
    let skinMesh
    node.traverse((o) => {
      if (/^(Porcelain|Underwing)$/.test(o.material?.name) && !o.name.startsWith('Exterior')) skinMesh ??= o
    })
    const geo = skinMesh.geometry,
      ix = geo.index,
      kept = []
    const inside = (i) => {
      v.fromBufferAttribute(geo.attributes.position, ix.getX(i)).applyMatrix4(skinMesh.matrixWorld).multiplyScalar(1000)
      const f = (v.z - 2110 - (abs(v.x) - 435) * 0.01746) / (1280 - max0(abs(v.x) - 3210) * 0.211)
      return v.x > from - 2 && v.x < to + 2 && f < end + 0.004
    }
    for (let i = 0; i < ix.count; i += 3)
      if (!(inside(i) && inside(i + 1) && inside(i + 2))) kept.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2))
    geo.setIndex(kept)
    const g = make(name, 'wingL'),
      edge = face > 0 ? over : under,
      paint = skinMesh.material.clone()
    paint.side = T.DoubleSide
    for (const [a, b, start] of [
      [from, w[0], 0],
      [...w, edge],
      [w[1], to, 0],
    ])
      sheet(g, paint, 22, 6, (u, t) => {
        const c = sqrt(start) + (sqrt(end) - sqrt(start)) * u
        return outer(lerp(a, b, t), c * c, face)
      })
  }
  // Ribs of the first model end behind the bay.
  body.traverse((o) => {
    if (!o.isMesh || !o.geometry.index || /^(Upper|Lower)_wing_L/.test(o.parent?.name)) return
    const ix = o.geometry.index,
      { position } = o.geometry.attributes,
      kept = []
    const inBay = (i) => {
      v.fromBufferAttribute(position, ix.getX(i)).applyMatrix4(o.matrixWorld).multiplyScalar(1000)
      return v.x > w[0] && v.x < w[1] && v.z < 2315 && v.z > 2150 && v.y > 900 && v.y < 1150
    }
    for (let i = 0; i < ix.count; i += 3)
      if (!(inBay(i) || inBay(i + 1) || inBay(i + 2))) kept.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2))
    if (kept.length < ix.count) (o.geometry = o.geometry.clone()).setIndex(kept)
  })
  // The clear cover is flush with the skin. A fine joint runs around it.
  const g = make('Lower_wing_L', 'lamps'),
    around = (u) => {
      const t = 2 * u - 1
      return [t < 0 ? over * t * t : under * t * t, t < 0 ? 1 : -1]
    }
  sheet(g, m.clear, 24, 12, (u, t) => outer(lerp(...w, t), ...around(u), 0.3))
  for (const px of w) bead(g, m.line, 1.6, 30, (u) => outer(px, ...around(u), 0.4))
  for (const [f, face] of [
    [over, 1],
    [under, -1],
  ])
    bead(g, m.line, 1.6, 8, (u) => outer(lerp(...w, u), f, face, 0.4))
  for (const px of [w[0] - 9, w[0] + 143, w[0] + 287, w[1] + 9])
    for (const [f, face] of [
      [over + 0.009, 1],
      [under + 0.009, -1],
    ])
      cyl(g, m.bolt, ...outer(px, f, face, 0.4).toArray(), 3, 1.4, 'y', null, 12)
  if (lamps) wingLamps(g, m)
}

function wingDetails(make, m, s) {
  const side = s < 0 ? 'L' : 'R'
  const host = 'Upper_wing_' + side
  const walk = make(host, 'walk' + side)
  const fairing = make(host, 'wing' + side)
  // Blend the airfoil into the cabin and the belly, around the leading edge. Seen from above the
  // leading edge sweeps forward into the fuselage. The upper half rises with the top skin in Separate.
  const under = 'Lower_wing_' + side
  const lower = make(under, 'wing' + side)
  for (const face of [1, -1])
    sheet(face > 0 ? fairing : lower, m.white, 54, 16, (u, v) => {
      const f = (0.762 * (1 - cos(pi * u))) / 2
      const r = foil(641 * s, f, face)
      const front = 1 - smooth(f / 0.16)
      const depth = 75 * smooth(f / 0.04) * (1 - 0.68 * smooth((f - 0.53) / 0.232))
      const k = 1 - cos((v * pi) / 2)
      if (face > 0) {
        const x = lerp(halfWidth(r.z, r.y + depth) - 6, 641, k)
        const p = foil(s * x, f, 1, depth * (1 - sin((v * pi) / 2)) + 1)
        p.z -= 70 * front * (1 - v) ** 2
        return p
      }
      // Below: from the hull, ever nearer the keel, out to the lower skin.
      const [, belt, , keel] = section(r.z),
        share = clamp((belt - r.y) / (belt - keel))
      const edge = Math.acos(pow(share, 1 / fullness(r.z, false)))
      const p = skin(r.z, s * (pi - lerp(edge, 0.42, smooth(f / 0.2))), 1)
      const t = lerp(k, v, smooth(f / 0.05))
      return V(lerp(p.x, r.x, t), lerp(p.y, r.y - 1, smooth(v) * 0.6 + 0.4 * v), r.z - 70 * front * (1 - v) ** 2)
    })
  bead(fairing, m.shadow, 1.45, 44, (u) => foil(1041 * s, 0.763 * u * u, 1, 1.6))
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
  hinges(lower, m, s)
  stallStrips(make(under, 'strip' + side), m, s)
  if (s < 0) pitotBlade(make('Pitot_static_probe', 'pitot'), m)
  wingtip(make('Upturned_tip_' + side, 'tip' + side), m, s)
  const drain = make(under, 'drain' + side)
  const pt = foil(1130 * s, (2643 - 2110 - 695 * 0.01746) / 1280, -1, -5)
  drainFitting(group(drain, ...pt.toArray()), m, s * 0.087)
  if (s > 0) {
    const center = make('Composite_shell', 'gasDrain')
    const outlet = skin(2303, pi - 0.16, 4)
    drainFitting(group(center, ...outlet.toArray()), m, 0.15)
    rod(center, m.bolt, place(96, 534, 2120), outlet.toArray(), 6)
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

// Two stall strips on the leading edge of each wing, placed after photos of the aircraft: a long one just outboard
// of the wing joint and a short one just inboard of the landing light. Ends in mm from the centreline.
function stallStrips(g, m, s) {
  for (const [a, b] of [[1068, 1462], [4025, 4183]]) {
    const point = (u, v, d) => {
      const x = s * lerp(a, b, u),
        tip = outer(x, 0.0016, -1)
      tip.z -= 11 * Math.min(1, 26 * Math.min(u, 1 - u) * ((b - a) / 394))
      return (v < 0.5 ? outer(x, 0.0011, 1, d) : outer(x, 0.0075, -1, d)).lerp(tip, v < 0.5 ? 2 * v : 2 - 2 * v)
    }
    sheet(g, m.white, 40, 8, (u, v) => point(u, v, 0))
    // Edge of the glue line, so that the white strip shows on the white wing.
    for (const v of [0, 1]) bead(g, m.shadow, 1.1, 30, (u) => point(u, v, 0.6))
  }
}
// Fixed metal tab on the trailing edge of the rudder. It is bent on the ground.
function rudderTab(g, m) {
  const edge = (y) => rudderPoint(y, 1, 1).z
  for (const s of [-1, 1]) sheet(g, m.white, 8, 4, (u, v) => V(s * lerp(2.6, 0.9, v), lerp(1165, 1345, u), lerp(edge(lerp(1165, 1345, u)) - 13, edge(lerp(1165, 1345, u)) + 32, v)))
  for (const y of [1165, 1345]) rod(g, m.shadow, [0, y, edge(y) - 12], [0, y, edge(y) + 32], 1.5)
  for (const s of [-1, 1]) {
    bead(g, m.shadow, 0.9, 12, (u) => V(s * 2.9, lerp(1165, 1345, u), edge(lerp(1165, 1345, u)) - 13))
    for (const y of [1190, 1255, 1320]) cyl(g, m.bolt, s * 3, y, edge(y) - 6, 2.6, 1.4, 'x', null, 10)
  }
}

function drainFitting(g, m, roll) {
  g.rotation.z = roll
  cyl(g, m.trim, 0, 0, 0, 25, 8, 'y')
  cyl(g, m.metal, 0, -5, 0, 19, 7, 'y')
  cyl(g, m.brass, 0, -10, 0, 14, 7, 'y', null, 6)
  cyl(g, m.dark, 0, -14, 0, 9, 4, 'y', null, 20)
  cyl(g, m.metal, 0, -19, 0, 5, 11, 'y', null, 14)
}

// Names for pages that take a part's name from the model. Other groups go by the part they belong to.
const fittings = {
  step: 'Boarding step',
  walk: 'Wing walk',
  naca: 'Cabin air inlet',
  stub: 'Stub-wing air inlet',
  dv: 'Emergency window',
  handle: 'Front canopy handle',
  rearHandle: 'Passenger door handle',
  drain: 'Tank drain',
  cap: 'Fuel filler cap',
  gasDrain: 'Gascolator drain',
  oilDoor: 'Oil filler access panel',
  exhaust: 'Exhaust tailpipe',
  tip: 'Wingtip light unit',
  lamps: 'Landing and taxi lights',
  gps: 'GPS antennas',
  com1: 'COM 1 antenna',
  com2: 'COM 2 antenna',
  altair: 'Alternate air handle',
  strip: 'Stall strips',
  rudderTab: 'Rudder trim tab',
  lband: 'Transponder antenna',
  marker: 'Marker beacon antenna',
  elt: 'ELT antenna',
  bumper: 'Ventral fin',
}
// lamps: false leaves out the two lamps behind the wing window for a page that draws them itself.
export function exterior(body, anchors, soft = false, lamps = true, liveVents = false) {
  const m = finishes(soft),
    options = [],
    built = []
  // In the original cutaway the square forward corners of the floor
  // extended through the curved shell beside the ventilation recesses.
  const floor = body.getObjectByName('Cabin_floor')
  floor.scale.x *= 0.91
  body.updateMatrixWorld(true)
  body.traverse((o) => {
    // Tips, tail and wings of the real aircraft are plain white.
    if (['Flight blue', 'Lagoon', 'Pinstripe'].includes(o.material?.name)) o.material = m.white
  })
  trimWings(body)
  tuck(body)
  body.getObjectByName('Flap_switch')?.traverse((o) => {
    if (o.isMesh) o.material = o.material.name === 'Aluminum' ? m.trim : m.dark
  })
  // The real trim wheel is a good deal larger than that of the first model.
  body.getObjectByName('Pitch_trim_wheel')?.scale.set(1.45, 1.4, 1.4)
  function make(parent, id) {
    const node = body.getObjectByName(parent)
    const g = new T.Group()
    g.name = 'Exterior_' + id.replace(/([LR])$/, '_$1')
    const own = fittings[id.replace(/[LR]$/, '')]
    g.userData = { ...node.userData, id, role: own || node.userData.role }
    if (own) delete g.userData.detail
    built.push([node, g])
    return g
  }
  for (const s of [-1, 1]) {
    hull(make, m, s, options)
    frontGlass(make, m, s, options)
    rearGlass(make, m, s)
    wingDetails(make, m, s)
  }
  catchHandle(make('Forward_canopy', 'handle'), m, 2342)
  catchHandle(make('Left_rear_door', 'rearHandle'), m, 3202)
  glareshield(make, m)
  instruments(make, m, liveVents)
  centerConsole(make, m)
  alternateAir(make, m)
  antennas(make, m, body)
  empennage(make, m)
  rudderTab(make('Rudder', 'rudderTab'), m)
  cowling(make, m)
  stub(make, body, m)
  lampWindow(make, body, m, lamps)
  for (const [node, g] of built) {
    pack(g)
    g.scale.setScalar(0.001)
    node.attach(g)
    if (!anchors[g.userData.id] && !['exhaust', 'bumper'].includes(g.userData.id)) anchors[g.userData.id] = g
  }
  return (flags) => {
    for (const [group, key, value] of options) group.visible = flags[key] === value
  }
}
