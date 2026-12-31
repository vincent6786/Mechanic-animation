// Relative inputs drive the illustration. No calculated pressures or temperatures.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(x, a));
export function sample(program, t) {
  const frame = clamp(t, 0, program.duration) * program.fps,
    i = Math.floor(frame);
  const a = program.steps[i],
    b = program.steps[Math.min(i + 1, program.steps.length - 1)];
  const v = (n) => a[n] + (b[n] - a[n]) * (frame - i);
  return { alt: v(0), block: v(1), throttle: v(2) };
}
export function phase(t) {
  return t < 7
    ? 'system'
    : t < 12
      ? 'valve'
      : t < 15
        ? 'system'
        : t < 18
          ? 'servo'
          : t < 22
            ? 'engine'
            : t < 26
              ? 'port'
              : 'system';
}
export const order = [1, 3, 2, 4];
export function rates({ alt, block, throttle }, t = 0) {
  const outside = (1 - block) * (1 - 0.38 * alt),
    bay = alt * (1 - 0.62 * (1 - block));
  const main = Math.min(1, outside + bay) * (0.2 + 0.8 * throttle);
  const stroke = (((t + 2) % 4) + 4) % 4,
    idx = Math.floor(stroke);
  const v = Math.sin(Math.PI * t) ** 2;
  const r = {
    outside,
    bay,
    main,
    stroke: idx,
    active: order[idx],
    intake: idx === 0 ? v : 0,
    exit: idx === 3 ? v : 0,
    fuel: main,
  };
  r.charge = main * r.intake;
  r.exhaust = main * r.exit;
  for (const n of order) r['runner' + n] = n === r.active ? main * v : 0;
  return r;
}
// Height of the air path past the throttle plate. side is 1 above the plate and -1 below it.
export function around(side, throttle, x) {
  const theta = ((6 + 80 * throttle) * Math.PI) / 180,
    tip = side * 68 * Math.sin(theta),
    high = Math.max(32, 35 + 34 * Math.cos(theta));
  return side * (31 + (high - 31) * Math.max(0, 1 - ((x * 1000 - 392 - tip) / 90) ** 2)) * 0.001;
}
export function motion(root, program) {
  const markers = [],
    parts = [];
  root.traverse((o) => {
    const { drive, path } = o.userData;
    if (drive === 'flow') markers.push([o, program.paths[path]]);
    else if (drive) parts.push(o);
  });
  return function apply(st, t) {
    const { alt, block, throttle } = st;
    const flow = rates(st, t),
      angle = Math.PI * t,
      phi = ((2 * alt - 1) * Math.PI) / 12;
    const handle = Math.asin((138 * Math.sin(phi)) / 72);
    const rod = Math.asin((-81 * Math.sin(angle)) / 207),
      wrist = 275 - 81 * Math.cos(angle) - 207 * Math.cos(rod);
    for (const o of parts) {
      const d = o.userData.drive;
      const rot = (a) => o.rotation.set(0, 0, -a);
      if (d === 'sleeve') o.rotation.set(-phi, 0, 0);
      else if (d === 'lever') rot(handle);
      else if (d === 'wire') o.position.y = 0.138 * Math.sin(phi);
      else if (d === 'control') o.position.x = 0.18 + 0.072 * Math.sin(handle);
      else if (d === 'clog') o.scale.setScalar(Math.max(0.0001, block));
      else if (d === 'throttle') rot(((6 + 80 * throttle) * Math.PI) / 180);
      else if (d === 'throw' || d === 'crank') rot(angle);
      // The camshaft turns with the crankshaft at half speed, the idler gears between them the other way.
      else if (d === 'cam') rot(angle / 2);
      else if (d.startsWith('idler')) rot(-angle / 2);
      else if (d === 'slug') o.position.x = (wrist - 61) * 0.001;
      else if (d === 'conrod') {
        o.position.x = wrist * 0.001;
        rot(rod);
      } else if (d.startsWith('intake') || d.startsWith('exhaust')) {
        const v = d.startsWith('intake') ? flow.intake : flow.exit;
        o.position.x = o.userData.base[0] + 0.035 * v;
        if (d.endsWith('Spring')) o.scale.x = 1 - (35 * v) / 89;
      } else if (d.startsWith('rod') || d.startsWith('piston')) {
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
      if (path.throat) o.position.y = around(path.throat, throttle, o.position.x);
      const strength = flow[kind] ?? 1;
      o.scale.setScalar(Math.max(0.0001, Math.min(1, u * 14, (1 - u) * 14) * strength ** 0.5));
    }
  };
}
