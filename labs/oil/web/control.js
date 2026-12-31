import { bankGas } from '../../integrated/charge.js';
import { order, wrap } from '../../integrated/state.js';

// Relative inputs drive the illustration. No calculated pressures or temperatures.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(x, a));
export function sample(program, t) {
  const frame = clamp(t, 0, program.duration) * program.fps,
    i = Math.floor(frame);
  const a = program.steps[i],
    b = program.steps[Math.min(i + 1, program.steps.length - 1)];
  const v = (n) => a[n] + (b[n] - a[n]) * (frame - i);
  return { w: v(0), a: v(1), block: a[2] };
}
export function phase(t) {
  return t < 4
    ? 'system'
    : t < 8
      ? 'pump'
      : t < 14
        ? 'valve'
        : t < 21
          ? 'core'
          : t < 25
            ? 'engine'
            : 'system';
}
// How far the pressure relief valve is open. Cold, thick oil raises the pressure, so it opens more.
export const spill = ({ w, stopped }) => stopped ? 0 : 1 - 0.75 * w;
export function rates({ w, a, block, stopped }) {
  if(stopped) return {core:0,short:0,air:a,exchange:0,relief:0};
  const core = block ? 0 : 0.2 + 0.8 * w,
    short = block ? 1 : 1 - w;
  return { core, short, air: a, exchange: w * core * a, relief: spill({ w }) };
}
export function motion(root, program) {
  const markers = [],
    parts = [];
  root.traverse((o) => {
    const { drive, path } = o.userData;
    if (drive === 'flow') markers.push([o, program.paths[path]]);
    else if (drive) parts.push(o);
  });
  for (const o of parts) o.userData.home = o.position.clone();
  const bank = bankGas(root);
  return function apply(st, t) {
    const { w, block } = st,
      flow = rates(st);
    const ext = 68 * w * (block ? 0.24 : 1);
    const angle = Math.PI * t;
    for (const o of parts) {
      const d = o.userData.drive;
      if (d === 'left' || d === 'crank' || d === 'right')
        o.rotation.set(0, 0, d === 'right' ? angle : -angle);
      // The camshaft turns with the crankshaft at half speed. The idler gears between them turn the other way.
      else if (d === 'cam' || d.startsWith('idler')) o.rotation.set(0, 0, d === 'cam' ? -angle / 2 : angle / 2);
      else if (d === 'cone') o.position.x = o.userData.base[0] - ext * 0.001;
      else if (d === 'spring') o.scale.x = 1 + ext / 95;
      else if (d === 'relief') o.position.y = o.userData.home.y - 0.013 * spill(st);
      else if (d === 'reliefSpring') o.scale.y = 1 - (13 * spill(st)) / 69;
      else if (d.startsWith('rod') || d.startsWith('piston')) {
        const n = Number(d.at(-1)),
          s = n % 2 === 1 ? 1 : -1;
        const x = s * (n < 3 ? 1 : -1) * 55.5625 * Math.cos(angle),
          z = -s * (n < 3 ? 1 : -1) * 55.5625 * Math.sin(angle);
        if (d.startsWith('rod')) {
          o.position.x = x * 0.001;
          o.position.y = z * 0.001;
          o.rotation.set(0, 0, -Math.asin((s * z) / 193));
        } else o.position.x = (x + s * Math.sqrt(193 ** 2 - z ** 2)) * 0.001;
      } else throw Error('Unknown motion ' + d);
    }
    // Circuit and Engine share the same crankcase. Always move the gas boundary
    // after the pistons, including the first frame, scrubbing and hand rotation.
    for (const [index, n] of order.entries()) {
      const time = t + 2 - index;
      const phase = wrap(time, 4);
      const running = !st.stopped;
      bank[n - 1](time, {
        air: running, fuel: running,
        lit: running && phase >= 335 / 180,
        spark: running && phase >= 335 / 180 && phase < 345 / 180,
      });
    }
    for (const [o, path] of markers) {
      if (!o.visible) continue;
      const { kind, points, lengths, period } = path;
      const u = (t / period + o.userData.offset) % 1;
      const length = lengths.at(-1) * u;
      let i = 0;
      while (lengths[i + 1] < length) i++;
      const f = (length - lengths[i]) / (lengths[i + 1] - lengths[i]);
      const v = (k) => (points[i][k] + f * (points[i + 1][k] - points[i][k])) * 0.001;
      o.position.set(v(0), v(2), -v(1));
      const strength = flow[kind] ?? 1;
      o.scale.setScalar(Math.max(0.0001, Math.min(1, u * 14, (1 - u) * 14) * strength ** 0.6));
    }
  };
}
