// Illustrative, deliberately slow teaching model. Numbers in the response law
// are animation parameters, not measured engine or governor performance.
const rad = Math.PI / 180;
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
export function sample(program, t) {
  const n = clamp(t, 0, program.duration) * program.fps,
    i = Math.floor(n),
    f = n - i;
  const p = program.sample[i],
    q = program.sample[Math.min(i + 1, program.sample.length - 1)];
  const [pitch, signal, target, actual] = p.map((v, k) => v + (q[k] - v) * f);
  // The pilot moves one control at a time. Keep the power input steady
  // during both spring-preload changes, even while speed is still settling.
  const ramp = (start) => (1 - Math.cos(Math.PI * clamp((t - start) / 2, 0, 1))) / 2;
  const power = (240 / 350) * (ramp(2) - ramp(8));
  return { pitch, target, actual, power, signal, tas: 105, fault: '', stop: '' };
}
export function advance(state, seconds) {
  let t = Math.max(seconds, 0);
  while (t > 0) {
    const dt = Math.min(1 / 120, t);
    t -= dt;
    const bias = state.power * 350 + ((state.tas ?? 105) - 105) * 3;
    const free = 2300 + bias - 40 * (state.pitch - 18);
    state.actual += (free - state.actual) * (1 - Math.exp(-dt / 0.275));
    const delta = state.actual - state.target;
    state.signal = clamp(delta / 120, -1, 1);
    if (state.fault) {
      if (state.fault === 'loss') state.pitch = Math.max(11.0, state.pitch - 3 * dt);
      state.stop = state.pitch <= 11.0 ? 'fine' : state.pitch >= 30 ? 'coarse' : '';
      continue;
    }
    state.pitch = clamp(state.pitch + dt * 3 * state.signal, 11.0, 30);
    state.stop =
      state.pitch <= 11.0 && delta < -0.5 ? 'fine' : state.pitch >= 30 && delta > 0.5 ? 'coarse' : '';
    if (!state.stop && Math.abs(delta) < 0.35 && Math.abs(free - state.target) < 0.35) {
      state.pitch = clamp(18 + (2300 + bias - state.target) / 40, 11.0, 30);
      state.actual = state.target;
      state.signal = 0;
    }
  }
  return state;
}
export const direction = (state) => (Math.abs(state.signal) < 0.009 ? 0 : Math.sign(state.signal));
// How fast oil moves in each stretch: supply to the valve, the shared passage to the hub, the drain and
// the pump bypass. The shared passage runs both ways: positive is toward the hub.
export function flows(state) {
  const way = state.fault || state.stop ? 0 : direction(state),
    level = way ? Math.min(1, 0.45 + 3 * Math.abs(state.signal)) : 0,
    bypass = !state.fault && (!direction(state) || state.stop) ? 0.6 : 0;
  return { supply: way > 0 ? level : 0, hub: way * level, drain: way < 0 ? level : 0, bypass };
}
export function animator(gltf) {
  const scene = gltf.scene;
  const drives = [];
  scene.traverse((o) => {
    if (o.userData.drive && o.userData.drive !== 'flow') drives.push(o);
  });
  const samplers = [];
  for (const track of gltf.animations[0].tracks) {
    const [name, property] = track.name.split('.'),
      obj = scene.getObjectByName(name);
    if (obj.userData.drive === 'flow') continue;
    const interp = track.createInterpolant();
    samplers.push((t) => {
      const v = obj[property];
      v.fromArray(interp.evaluate(t));
      if (v.isQuaternion) v.normalize();
    });
  }
  function baked(t) {
    for (const fn of samplers) fn(t);
  }
  function manual(state, clock) {
    const { pitch, signal: e, target } = state;
    const up = 0.06 * Math.sin(15 * rad) * e,
      dx = 0.067 * Math.sin((pitch - 20.25) * rad),
      seat = 0.000119 * (target - 2300);
    for (const o of drives) {
      switch (o.userData.drive) {
        case 'lever':
          o.rotation.z = (-19 * rad * (target - 2300)) / 200;
          break;
        case 'preload':
          o.position.y = 0.247 - seat;
          break;
        case 'speeder':
          o.position.y = 0.115 + up;
          o.scale.y = (0.12 - up - seat) / 0.12;
          break;
        case 'valve':
          o.position.y = up;
          break;
        case 'weightL':
          o.rotation.z = 15 * rad * e;
          break;
        case 'weightR':
          o.rotation.z = -15 * rad * e;
          break;
        case 'pump0':
          o.rotation.z = -clock * Math.PI * 0.7;
          break;
        case 'pump1':
          o.rotation.z = clock * Math.PI * 0.7;
          break;
        case 'pitch':
          o.rotation.y = rad * (pitch - 20.25);
          break;
        case 'hubSpring':
          o.position.x = 0.417 + dx;
          o.scale.x = (0.062 - dx) / 0.062;
          break;
        case 'piston':
          o.position.x = 0.398 + dx;
          break;
        case 'yoke':
          o.position.x = dx;
          break;
        case 'volume':
          o.scale.x = (0.0495 + dx) / 0.05;
          break;
        default:
          throw new Error('Unrecognized ' + o.name);
      }
    }
  }
  return { baked, manual };
}
