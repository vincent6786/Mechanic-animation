export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b));
export function sample(program, t) {
  const [src, av, iso, emg] = program.steps[Math.floor(clamp(t, 0, 32) * 24 + 1e-6)];
  return { src, av, iso, emg };
}
export const presets = [
  [0, 0, 0, 0],
  [1, 1, 0, 0],
  [2, 1, 0, 0],
  [2, 1, 1, 0],
  [3, 1, 1, 0],
  [3, 1, 1, 1],
];
export function phase(t) {
  return t < 7
    ? 'system'
    : t < 13
      ? 'panel'
      : t < 18
        ? 'system'
        : t < 21
          ? 'loads'
          : t < 27
            ? 'panel'
            : 'standby';
}
export function rates({ src, av, iso, emg }) {
  const ess = src !== 3,
    main = ess && !iso;
  return {
    bat: ess,
    alt: src === 1,
    tie: main,
    ess,
    main,
    av: main && av,
    composite: ess && !main,
    normal: main,
    alarm: src === 2,
    emer: emg,
    standby: ess || emg,
    feed: ess && !emg,
    isolated: iso,
    altFeed: src === 1,
    shipFeed: ess && src !== 1,
  };
}
// soft(key, value) smooths a switch on screen. Without it the part goes straight to its position.
export function motion(root) {
  const moving = [];
  root.traverse((o) => {
    if (o.userData.drive) moving.push(o);
  });
  return function apply(s, t, angle = 4.8 * Math.max(0, t - 3), soft = (k, v) => v) {
    const q = rates(s);
    for (const o of moving) {
      const { drive: k, base, rate, offset, dx, dz, route } = o.userData;
      if (k === 'rotor') o.rotation.set(0, 0, -angle);
      else if (k === 'tieSwitch') o.rotation.set(0, 0, 0.93 * soft('iso', s.iso));
      else if (k === 'avSwitch') o.rotation.set(0, 0, 0.93 * (1 - soft('av', s.av)));
      else if (k === 'emSwitch') o.rotation.set(0, 0, 0.93 * (1 - soft('emg', s.emg)));
      else if (k === 'dot') {
        const sign = s.src === 1 && ['bat', 'tie'].includes(route) ? -1 : 1;
        let u = sign * t * rate + offset;
        u -= Math.floor(u);
        o.position.x = base[0] + u * dx * 0.001;
        o.position.y = base[2] + u * dz * 0.001;
        o.scale.setScalar(Math.max(0.0001, Math.min(1, u * 10, (1 - u) * 10) * (q[route] ? 1 : 0)));
      } else o.scale.setScalar(q[k] ? 1 : 0.0001);
    }
  };
}
