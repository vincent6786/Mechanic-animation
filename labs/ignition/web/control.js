// The RPM numbers are scripted examples, separate from the slowed mechanical clock.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const cases = {
  normal: { L: 100, R: 120 },
  rough: { L: 210, R: 110 },
  split: { L: 80, R: 150 },
  open: { L: 0, R: 120 },
};
export const limits = { drop: 175, difference: 50, baseline: 2000 };
export const order = [1, 3, 2, 4];
export function assess({ L, R }) {
  const diff = Math.abs(L - R);
  return {
    diff,
    drop: L > limits.drop || R > limits.drop,
    split: diff > limits.difference,
    zero: L === 0 || R === 0,
  };
}
export function phase(t) {
  if (t < 3 || (t >= 19 && t < 23)) return 'engine';
  if (t < 9) return 'mag';
  if (t < 12 || (t >= 16 && t < 19)) return 'switch';
  return 'bore';
}
export function sample(program, t, fault = 'normal') {
  const key = program.steps[Math.floor(clamp(t, 0, program.duration) * program.fps)];
  const when = t < 10 ? 0 : t < 14 ? 10 : t < 17 ? 14 : t < 21 ? 17 : 21;
  const prev = when === 14 ? 'R' : when === 21 ? 'L' : 'BOTH';
  return { fault, key, prev, when };
}
export function live(state, side) {
  return state.key === 'BOTH' || state.key === side || (side === 'R' && state.fault === 'open');
}
export function rpm(state, clock) {
  const example = cases[state.fault];
  const previous = state.from ?? limits.baseline - (example[state.prev] || 0);
  const settled = limits.baseline - (example[state.key] || 0);
  const u = clamp((clock - state.when) / 0.75);
  const rough = state.fault === 'rough' && state.key === 'L' ? 9 * Math.sin(clock * 21) : 0;
  return Math.round(previous + (settled + rough - previous) * u * u * (3 - 2 * u));
}
// soft(key, value) smooths a switch on screen. Without it the part goes straight to its position.
export function motion(root) {
  const drivers = [];
  root.traverse((o) => {
    if (o.userData.drive) drivers.push(o);
  });
  return function apply(st, t, soft = (k, v) => v) {
    const age = t % 2,
      idx = Math.floor(age * 2);
    for (const o of drivers) {
      const { drive, bank, index } = o.userData;
      const active = live(st, bank);
      let show;
      switch (drive) {
        case 'rotor':
          o.rotation.set(0, 0, 2 * Math.PI * t);
          continue;
        case 'dist':
          o.rotation.set(0, 0, -Math.PI * t);
          continue;
        case 'points':
          o.rotation.set(0, 0, 0.086 * Math.max(0, Math.cos(4 * Math.PI * t)));
          continue;
        case 'key':
          o.rotation.set(0, 0, ((1 - soft('key', st.turn ?? { R: 0, L: 1, BOTH: 2 }[st.key])) * 58 * Math.PI) / 180);
          continue;
        case 'contact':
          o.rotation.set(0, 0, (bank === 'R' ? -1 : 1) * (active ? 0.49 : 0));
          continue;
        case 'enabled':
          show = active;
          break;
        case 'grounded':
          show = !active;
          break;
        case 'post':
          show = live(st, st.inspect || 'L') && order[idx] === index && age % 0.5 < 0.16;
          break;
        case 'flash':
          show = active && order[idx] === index && age % 0.5 < 0.16;
          break;
        case 'arc':
          show = active && age < 0.18;
          break;
        case 'far':
        case 'wave':
          show =
            active &&
            (drive === 'wave' || !live(st, bank === 'L' ? 'R' : 'L')) &&
            age >= 0.04 + index * 0.054 &&
            age < 0.18 + index * 0.054;
          break;
        default:
          throw Error('Unknown motion ' + drive);
      }
      o.scale.setScalar(show ? 1 : 0.0001);
    }
  };
}
