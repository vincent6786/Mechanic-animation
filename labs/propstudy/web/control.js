// Illustrative, deliberately slow teaching model. Numbers in the response law
// are animation parameters, not measured engine or governor performance.
const rad = Math.PI / 180;
// Balance used as the reference: cruise at 2,400 RPM with the blades at 18°. HIGH RPM is 2,700.
export const CRUISE = 2400,
  HIGH = 2700;
const LOAD = 60, // RPM lost for each degree of coarser pitch
  POWER = 525, // RPM gained from the reference to full power, at a fixed pitch
  SPEED = 4.5, // RPM gained for each knot of airspeed
  FULL = 180; // RPM error that opens the valve fully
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
  if (state.stopped) return state;
  let t = Math.max(seconds, 0);
  while (t > 0) {
    const dt = Math.min(1 / 120, t);
    t -= dt;
    const bias = state.power * POWER + ((state.tas ?? 105) - 105) * SPEED;
    const free = CRUISE + bias - LOAD * (state.pitch - 18);
    state.actual += (free - state.actual) * (1 - Math.exp(-dt / 0.275));
    const delta = state.actual - state.target;
    state.signal = clamp(delta / FULL, -1, 1);
    if (state.fault) {
      if (state.fault === 'loss') state.pitch = Math.max(11.0, state.pitch - 3 * dt);
      state.stop = state.pitch <= 11.0 ? 'fine' : state.pitch >= 30 ? 'coarse' : '';
      continue;
    }
    state.pitch = clamp(state.pitch + dt * 3 * state.signal, 11.0, 30);
    state.stop =
      state.pitch <= 11.0 && delta < -0.5 ? 'fine' : state.pitch >= 30 && delta > 0.5 ? 'coarse' : '';
    if (!state.stop && Math.abs(delta) < 0.35 && Math.abs(free - state.target) < 0.35) {
      state.pitch = clamp(18 + (CRUISE + bias - state.target) / LOAD, 11.0, 30);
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
  if (state.stopped) return { supply: 0, hub: 0, drain: 0, bypass: 0 };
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
      dx = 0.036 * Math.sin((pitch - 20.25) * rad),
      seat = 0.000036 * (target - CRUISE); // the roller sits 55 mm from the lever shaft
    for (const o of drives) {
      switch (o.userData.drive) {
        case 'lever':
          o.rotation.z = -Math.asin(seat / 0.055);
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
          if (!state.stopped) o.rotation.z = -clock * Math.PI * 0.7;
          break;
        case 'pump1':
          if (!state.stopped) o.rotation.z = clock * Math.PI * 0.7;
          break;
        case 'pitch':
          o.rotation.y = rad * (pitch - 20.25);
          break;
        case 'hubSpring':
          o.position.x = 0.222 + dx;
          o.scale.x = (0.052 - dx) / 0.052;
          break;
        case 'piston':
          o.position.x = 0.130 + dx;
          break;
        case 'yoke':
          o.position.x = dx;
          break;
        case 'volume':
          o.scale.x = (0.032 + dx) / 0.032;
          break;
        default:
          throw new Error('Unrecognized ' + o.name);
      }
    }
  }
  return { baked, manual };
}
