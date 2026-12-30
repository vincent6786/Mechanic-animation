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
// The five switch positions in turning order.
export const keys = ['OFF', 'R', 'L', 'BOTH', 'START'];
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
// Both ground paths are open on BOTH and START. OFF closes both.
export function live(state, side) {
  const { key } = state;
  return key === 'BOTH' || key === 'START' || key === side || (side === 'R' && state.fault === 'open');
}
// Grounding is a property of the circuit. A broken right P-lead cannot ground R.
export const grounded = (s) => !live(s, 'L') && !live(s, 'R');
export function drive(s, spin, stopped, dt) {
  const starting = s.key === 'START';
  const target = starting ? 0.45 : stopped || grounded(s) ? 0 : 1;
  const next = spin + clamp(target - spin, -dt / 1.4, dt / 0.4);
  return { spin: next, stopped: !starting && next === 0, travel: dt * (spin + next) / 2 };
}
const smooth = (u) => u * u * (3 - 2 * u);
export function rpm(state, clock) {
  const example = cases[state.fault];
  const previous = state.from ?? limits.baseline - (example[state.prev] || 0);
  const age = state.age ?? clock - state.when;
  // Without spark the engine runs down. It stays still until the starter turns it.
  if (state.stopped) return 0;
  if (grounded(state)) return Math.round(previous * (1 - smooth(clamp(age / 1.4))));
  if (state.key === 'START') return 0;
  const settled = limits.baseline - (example[state.key === 'OFF' ? 'R' : state.key] || 0);
  const rough = state.fault === 'rough' && state.key === 'L' ? 9 * Math.sin(clock * 21) : 0;
  return Math.round(previous + (settled + rough - previous) * smooth(clamp(age / 0.75)));
}
// Exhaust gas temperature, as a direction only. One flame burns longer, so the gas leaves hotter.
export function egt(state) {
  if (state.stopped || grounded(state)) return 'falls';
  return live(state, 'L') && live(state, 'R') ? 'normal' : 'rises';
}
// Radius of a flame front in mm, seen from the end of the bore. Below 0 there is no front yet.
export const front = (clock) => ((clock % 2) - 0.04) * 330;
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
          o.rotation.set(0, 0, 2 * Math.PI * t + (index * Math.PI) / 4);
          continue;
        case 'dist':
          o.rotation.set(0, 0, -Math.PI * t);
          continue;
        case 'points':
          o.rotation.set(0, 0, 0.086 * Math.max(0, Math.sin(4 * Math.PI * t)));
          continue;
        case 'key':
          o.rotation.set(0, 0, ((2 - soft('key', st.turn ?? keys.indexOf(st.key))) * Math.PI) / 4);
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
          show = !st.still && live(st, st.inspect || 'L') && order[idx] === index && age % 0.5 < 0.12;
          break;
        case 'flash':
          show = !st.still && active && order[idx] === index && age % 0.5 >= 0.08 && age % 0.5 < 0.18;
          break;
        case 'arc':
          show = !st.still && active && age < 0.18;
          break;
        default:
          throw Error('Unknown motion ' + drive);
      }
      o.scale.setScalar(show ? 1 : 0.0001);
    }
  };
}
