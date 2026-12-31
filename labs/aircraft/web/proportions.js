// Fuselage proportions measured on photographs of a DA40-180, shared by every page that shows the
// whole aircraft. mm, +x right, +y up, +z aft. Wheels, wing and dihedral are the reference. They stay.
// Against them the first model had its nose, cabin and tail about 0.3 m too far forward, a canopy 0.2 m
// too long and a belly 0.15 m too deep. Measured to about 5 cm, so these are shapes for study only.
import { Matrix4, Vector3, BufferAttribute } from 'three';

const clamp = (t) => Math.min(1, Math.max(0, t));
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));

// Monotone Hermite interpolation over rows of [station, value, value, …].
export function spline(rows) {
  const slopes = rows.map((row, i) =>
    row.map((_, k) => {
      const sec = (j) => (rows[j + 1][k] - rows[j][k]) / (rows[j + 1][0] - rows[j][0]);
      if (!i) return sec(0);
      if (i === rows.length - 1) return sec(i - 1);
      const a = sec(i - 1),
        b = sec(i);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    }),
  );
  return (t) => {
    let j = 0;
    while (j < rows.length - 2 && rows[j + 1][0] < t) j++;
    const a = rows[j],
      b = rows[j + 1],
      h = b[0] - a[0],
      u = clamp((t - a[0]) / h);
    return a
      .slice(1)
      .map(
        (v, k) =>
          v +
          (b[k + 1] - v) * smooth(u) +
          h * u * (1 - u) * ((1 - u) * slopes[j][k + 1] - u * slopes[j + 1][k + 1]),
      );
  };
}

// station, half width, belt line, crown, keel
const before = spline([
  [375, 254, 1110, 1310, 853],
  [424, 423, 1107, 1371, 792],
  [510, 493, 1102, 1410, 742],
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
]);
export const NOSE = 800; // first station of the side skin, behind the rounded cowl front
export const TAIL = 7965;
export const section = spline([
  [NOSE, 425, 1135, 1352, 985],
  [870, 470, 1128, 1368, 898],
  [960, 495, 1118, 1379, 842],
  [1100, 508, 1103, 1387, 797],
  [1300, 518, 1087, 1394, 754],
  [1500, 530, 1070, 1402, 722],
  [1660, 541, 1056, 1422, 700],
  [1725, 545, 1050, 1462, 694],
  [1870, 562, 1040, 1550, 684],
  [2030, 580, 1030, 1637, 668],
  [2265, 600, 1024, 1732, 646],
  [2530, 612, 1030, 1756, 620],
  [2840, 615, 1040, 1763, 600],
  [3230, 601, 1056, 1742, 596],
  [3630, 565, 1072, 1668, 618],
  [4035, 507, 1086, 1548, 650],
  [4455, 425, 1082, 1400, 684],
  [5045, 322, 1030, 1226, 728],
  [5725, 232, 960, 1106, 768],
  [6435, 171, 926, 1052, 798],
  [7055, 126, 916, 1026, 808],
  [7505, 97, 912, 1014, 808],
  [7855, 47, 912, 1000, 816],
  [TAIL, 12, 914, 980, 842],
]);

// Corner fullness of a cross-section: 1 is an oval, less is boxier. The tail boom is a plain oval.
export const fullness = (t, up) => {
  const front = smooth((1760 - t) / 520);
  return up ? 1 - 0.32 * front : 0.78 - 0.1 * front + 0.22 * smooth((t - 3700) / 900);
};

// How far each station of the first model moves aft. Everything ahead of the firewall moves as one.
export const FIREWALL = 1290;
export const nose = { y: 30, z: 330 };
const shift = spline([
  [FIREWALL, nose.z],
  [1410, 285],
  [1560, 255],
  [1845, 215],
  [2100, 185],
  [2400, 140],
  [2750, 90],
  [2863, 110],
  [3100, 170],
  [3400, 240],
  [3600, 285],
  [3650, 285],
]);
export const station = (z) => z + (z < FIREWALL ? nose.z : z > 3650 ? 285 : shift(z)[0]);

// One point of the first model in the corrected aircraft. hold 0: part of the fuselage. hold 1: part
// of wing or gear, unchanged. 'span': lines and rods that lead from the fuselage into the wing.
// 'duct': as 'span', and the cooling and engine air inlets meet the openings of the corrected cowl.
// 'nose': moves as one with the engine, also behind the firewall.
export function place(x, y, z, hold = 0) {
  if (hold === 1) return [x, y, z];
  if (hold === 'duct') return inlet(...place(x, y, z, 'span'));
  if (hold === 'nose') return [x, y + nose.y, z + nose.z];
  if (z <= FIREWALL) return [x, y + nose.y, z + nose.z];
  let k = 1;
  const wing = smooth((z - 1950) / 200) * smooth((3600 - z) / 200);
  if (hold === 'span') k -= wing * smooth((Math.abs(x) - 250) / 350);
  if (hold === 'aft') k -= smooth((z - 2150) / 800);
  if (k <= 0) return [x, y, z];
  const to = station(z);
  let a = x,
    b = y;
  if (z < 7680) {
    const [w0, m0, u0, d0] = before(z),
      [w1, m1, u1, d1] = section(to);
    a = x * (w1 / w0);
    b = y >= m0 ? m1 + ((y - m0) * (u1 - m1)) / (u0 - m0) : m1 - ((m0 - y) * (m1 - d1)) / (m0 - d0);
    // The fin and the T-tail keep their height. Only the slender boom under them is lower.
    if (z > 5400 && y > u0 - 60) b = b + (y - b) * smooth((y - u0 + 60) / 190);
    const near = smooth((z - FIREWALL) / 120);
    a = x + (a - x) * near;
    b = y + nose.y * (1 - near) + (b - y) * near;
  }
  return [x + (a - x) * k, y + (b - y) * k, z + (to - z) * k];
}
// Mouths of the two cooling ducts: smaller, higher and drooping outboard. The engine air opening lies
// further aft in the slanted front of the chin.
function inlet(x, y, z) {
  const side = Math.sign(x),
    a = Math.abs(x),
    k = smooth((940 - z) / 170) * smooth((a - 165) / 80) * smooth((y - 900) / 100) * smooth((1370 - y) / 90);
  if (k > 0) {
    const u = (a - 345) * 0.76,
      v = (y - 1098) * 0.63,
      out = 0.891 * u + 0.454 * v;
    return [side * (a + (336 + out - a) * k), y + (1150 + 0.891 * v - 0.454 * u - y) * k, z + (66 + 0.27 * out) * k];
  }
  const c = smooth((95 - a) / 25) * smooth((880 - y) / 40) * smooth((1130 - z) / 130);
  return [x, y + 105 * c, z + 150 * c];
}
// The same in metres.
export const placed = (p, hold) => place(p[0] * 1000, p[1] * 1000, p[2] * 1000, hold).map((v) => v / 1000);

function holdOf(o) {
  while (o && !o.userData.layer) o = o.parent;
  if (!o) return 0;
  const n = parseInt(o.userData.layer);
  if ([13, 14, 22, 23].includes(n)) return 1;
  if ((n === 16 || n === 20) && /^(Aileron|Flap)/.test(o.name)) return 1;
  if (n === 21 && /^Spar/.test(o.name)) return 1;
  if (n === 20 && /^Roll_torque/.test(o.name)) return 'aft';
  if (n === 20 || n === 25) return 'span';
  return 0;
}

// Move nodes, meshes and baked motion of the airframe file to the corrected stations. Call it once,
// right after loading and before the motion rig is made. Other models in aircraft coordinates, such as
// the fuel lines or the cabin air ducts, can give their own rule for hold (see place).
export function reshape(gltf, rule = holdOf) {
  const root = gltf.scene,
    old = new Map(),
    v = new Vector3(),
    inverse = new Matrix4();
  root.updateMatrixWorld(true);
  root.traverse((o) => old.set(o, { world: o.matrixWorld.clone(), hold: rule(o) }));
  const move = (hold) => v.set(...place(v.x * 1000, v.y * 1000, v.z * 1000, hold)).multiplyScalar(0.001);
  const seen = new Set();
  const visit = (o) => {
    const { world, hold } = old.get(o);
    if (o !== root) {
      v.setFromMatrixPosition(world);
      move(hold);
      o.position.copy(v.applyMatrix4(inverse.copy(o.parent.matrixWorld).invert()));
      o.updateMatrix();
      o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    }
    if (o.isMesh) {
      if (seen.has(o.geometry)) o.geometry = o.geometry.clone();
      const geo = o.geometry,
        from = geo.attributes.position,
        to = new Float32Array(from.count * 3);
      seen.add(geo);
      inverse.copy(o.matrixWorld).invert();
      for (let i = 0; i < from.count; i++) {
        v.fromBufferAttribute(from, i).applyMatrix4(world);
        move(hold);
        v.applyMatrix4(inverse).toArray(to, i * 3);
      }
      geo.setAttribute('position', new BufferAttribute(to, 3));
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
    }
    for (const child of o.children) visit(child);
  };
  visit(root);
  for (const clip of gltf.animations ?? [])
    for (const track of clip.tracks) {
      if (!track.name.endsWith('.position')) continue;
      const o = root.getObjectByName(track.name.slice(0, -9));
      if (!o) continue;
      const { hold } = old.get(o),
        parent = old.get(o.parent).world;
      inverse.copy(o.parent.matrixWorld).invert();
      for (let i = 0; i < track.values.length; i += 3) {
        v.fromArray(track.values, i).applyMatrix4(parent);
        move(hold);
        v.applyMatrix4(inverse).toArray(track.values, i);
      }
    }
  root.updateMatrixWorld(true);
  return gltf;
}
