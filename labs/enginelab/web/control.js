import { Vector3, CatmullRomCurve3 } from 'three';
export const RATIO = 149 / 9; // teeth of the ring gear and of the pinion
export const clamp = (v, l = 0, h = 1) => Math.min(Math.max(v, l), h);
export const phase = (t) =>
  t < 2
    ? 'engine'
    : t < 4
      ? 'starter'
      : t < 6
        ? 'mesh'
        : t < 9
          ? 'starter'
          : t < 10
            ? 'mesh'
            : t < 14
              ? 'cut'
              : t < 17
                ? 'train'
                : 'fire';
export function sample(program, t, problem = 0) {
  const i = clamp(t * program.fps, 0, program.steps.length - 1),
    n = Math.floor(i);
  const a = program.steps[n],
    b = program.steps[n + 1] || a,
    s = { ...a };
  for (const k of ['theta', 'spin', 'angle', 'mesh'])
    if (Math.abs(a[k] - b[k]) < 100) s[k] += (i - n) * (b[k] - a[k]);
  if (problem === 1) Object.assign(s, { dead:true, mesh: 0, theta: 0, spin: 0, motor: false, relay: false });
  if (problem === 2) {
    s.theta = s.spin;
    if (t >= 9) Object.assign(s, { key:false, relay:false, motor:false, mesh:clamp(1-(t-9)*2) });
  }
  if (problem) s.noSpark = true;
  return s;
}
const rad = Math.PI / 180;
export function motion(root) {
  const objects = [];
  root.traverse((o) => {
    const m = o.userData;
    if (!m.drive) return;
    if (m.drive === 'flow') {
      const pts = [];
      for (let i = 0; i < m.path.length; i += 3)
        pts.push(new Vector3(m.path[i], m.path[i + 2], -m.path[i + 1]).multiplyScalar(0.001));
      o.curve = new CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
    }
    objects.push(o);
  });
  return function apply(s, t) {
    for (const o of objects) {
      const { drive: k, fire, side: d, start, offset, index: i, bank } = o.userData;
      const r = s.theta * rad,
        a = (s.theta - fire) * rad,
        v = (s.theta - fire - start + 1440) % 720;
      const lift = v < 180 ? 11 * Math.sin(v * rad) ** 2 : 0,
        x = d * 55.5625 * Math.cos(a),
        z = -d * 55.5625 * Math.sin(a);
      const rotate = (a) => o.rotation.set(0, 0, -a);
      const show = (b) => o.scale.setScalar(b ? 1 : 0.00001);
      switch (k) {
        case 'crank':
        case 'flange':
          rotate(r);
          break;
        case 'cam':
          rotate(r / 2);
          break;
        case 'gears':
          rotate(r * o.userData.turns);
          break;
        case 'piston':
          o.position.x = (x + d * Math.sqrt(193 ** 2 - z * z)) * 0.001;
          break;
        case 'rod':
          o.position.x = x * 0.001;
          o.position.y = z * 0.001;
          rotate(Math.asin((d * z) / 193));
          break;
        case 'valve':
          o.position.x = -d * lift * 0.001;
          break;
        case 'spring':
          o.scale.x = 1 - lift / 41;
          break;
        case 'rocker':
          rotate(d * Math.asin((2 * lift) / 64));
          break;
        case 'pushrod':
          o.position.x = d * lift * 0.001;
          break;
        case 'pinion':
          o.position.z = -(262 + s.mesh * 22) * 0.001;
          rotate(-RATIO * s.spin * rad);
          break;
        case 'fork':
          o.position.z = -(251 + s.mesh * 22) * 0.001;
          break;
        case 'rotor':
          rotate(-RATIO * (s.spin + (s.spin >= 360 && t >= 9 ? 90 * clamp(t - 9, 0, 0.75) : 0)) * rad);
          break;
        case 'contact':
          o.position.y = s.relay ? 0.016 : 0.036;
          break;
        case 'key':
          rotate((s.key ? -60 : t >= 9.25 ? -30 : 60) * rad);
          break;
        case 'flow':
          show(!s.dead && [s.relay, s.relay, s.key, s.key, s.motor][i]);
          o.curve.getPoint((t * 0.48 + offset) % 1, o.position);
          break;
        case 'arc':
        case 'enabled':
          show(!s.noSpark && s.angle >= -25 && s.angle < -16 && s.mode !== 4 && !(s.mode === 3 && bank === 'R'));
          break;
      }
    }
  };
}
