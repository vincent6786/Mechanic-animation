// The controls set relative values for the motion illustration.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function sample(program, t) {
  const frame = clamp(t, 0, program.duration) * program.fps,
    i = Math.floor(frame);
  const a = program.steps[i],
    b = program.steps[Math.min(i + 1, program.steps.length - 1)];
  const value = (n) => a[n] + (b[n] - a[n]) * (frame - i);
  return { tank: a[0], pump: a[1], throttle: value(2), mixture: value(3) };
}
// Fuel is available when a tank is selected and that tank is not empty.
export const fuelled = (st) => (st.tank < 0 ? !st.emptyL : st.tank > 0 && !st.emptyR);
export function rates(st) {
  const air = 0.19 + 0.81 * st.throttle;
  return { air, flow: fuelled(st) ? air * st.mixture : 0 };
}
// Selector handle on the supply bench, in degrees on screen: 0 and 360 are both OFF, 140 left, 220 right.
// Left and right change over without passing OFF. side is the last tank used.
export const valveAngle = (st) =>
  st.valve ?? (st.tank < 0 ? 140 : st.tank > 0 ? 220 : st.side > 0 ? 360 : 0);
// Catch tongues lift while the handle comes near OFF and drop behind it once it is there.
export const catchLift = (angle) => {
  const near = Math.min(angle, 360 - angle);
  return clamp((75 - near) / 20) * clamp((near - 4) / 14);
};
// Engine-driven pump. One stroke takes 1.6 s of model time. d is the diaphragm travel in mm.
export function pumpCycle(t) {
  const c = (t * Math.PI * 2) / 1.6;
  return {
    c,
    d: -18 * Math.sin(c),
    inlet: clamp(1.7 * Math.cos(c)),
    outlet: clamp(-1.7 * Math.cos(c)),
  };
}
export function phase(t) {
  return t < 4
    ? 'aircraft'
    : t < 8
      ? 'supply'
      : t < 15
        ? 'servo'
        : t < 19
          ? 'lines'
          : t < 23
            ? 'port'
            : 'servo';
}
// soft(key, value) smooths a switch on screen. Without it the part goes straight to its position.
export function motion(root, program) {
  const markers = [],
    parts = [];
  root.traverse((o) => {
    const { drive, path } = o.userData;
    if (drive === 'flow') markers.push([o, program.paths[path]]);
    else if (drive) parts.push(o);
  });
  for (const o of parts) o.userData.home = o.position.clone();
  return function apply(st, t, soft = (k, v) => v) {
    const { tank, pump, throttle, mixture } = st;
    const { air, flow } = rates(st);
    const angle = ((4 + 82 * throttle) * Math.PI) / 180;
    const theta = t * Math.PI,
      rod = Math.asin((-81 * Math.sin(theta)) / 207);
    const wrist = 275 - 81 * Math.cos(theta) - 207 * Math.cos(rod);
    const lift = Math.sin(theta) ** 2;
    const intake = t % 4 < 1 ? lift : 0,
      exhaust = t % 4 >= 3 ? lift : 0;
    const pumping = pumpCycle(t),
      valve = soft('valve', valveAngle(st)),
      power = soft('power', pump ? 1 : 0),
      drain = soft('drain', st.drain ? 1 : 0);
    for (const o of parts) {
      const { drive, base, home } = o.userData;
      switch (drive) {
        case 'selector':
          // Left, off and right are a quarter turn apart.
          o.rotation.set(0, ((soft('tank', tank) - 1) * Math.PI) / 2, 0);
          break;
        case 'boost':
          o.scale.setScalar(pump ? 1 : 0.001);
          break;
        case 'throttle':
        case 'idle':
          o.rotation.z = -angle;
          break;
        case 'mixture':
          o.rotation.z = (-(1 - mixture) * Math.PI) / 2;
          break;
        case 'rod':
          o.position.x = 0.122 - 0.06 * Math.sin(angle);
          o.position.y = 0.163 - 0.06 * Math.cos(angle);
          break;
        case 'balance':
          o.position.x = base[0] - 0.017 * flow;
          break;
        case 'piston':
          o.position.x = (wrist - 61) / 1000;
          break;
        case 'conrod':
          o.position.x = wrist / 1000;
          o.rotation.z = -rod;
          break;
        case 'crank':
          o.rotation.z = -theta;
          break;
        case 'intake':
        case 'intakeSpring':
        case 'exhaust':
        case 'exhaustSpring': {
          const d = drive.startsWith('intake') ? intake : exhaust;
          o.position.x = base[0] + 0.035 * d;
          if (drive.endsWith('Spring')) o.scale.x = 1 - (35 * d) / 89;
          break;
        }
        // Supply bench. Screen axes: x to the right, y up.
        case 'valve':
          o.rotation.z = (valve * Math.PI) / 180;
          break;
        case 'catch': {
          const a = (o.userData.at * Math.PI) / 180,
            d = 0.032 * catchLift(valve);
          o.position.set(home.x + d * Math.cos(a), home.y + d * Math.sin(a), home.z);
          break;
        }
        case 'drain':
          o.position.y = home.y - 0.018 * drain;
          break;
        case 'rotor':
          // The angle is kept when the power goes off, so the rotor stops where it is.
          if (pump) o.userData.turn = -t * 7;
          o.rotation.x = o.userData.turn ?? 0;
          break;
        case 'lamp':
          o.scale.setScalar(pump ? 1 : 0.001);
          break;
        case 'bypass':
          o.position.x = home.x + 0.02 * (1 - power);
          break;
        case 'bypassSpring':
          o.scale.x = 1 - (20 * (1 - power)) / 40;
          break;
        case 'diaphragm':
          o.position.y = home.y + pumping.d / 1000;
          break;
        case 'pumpSpring':
          o.scale.y = 1 + pumping.d / 60;
          break;
        case 'chamber':
          o.scale.y = 1 - pumping.d / 86;
          break;
        case 'rocker':
          // The arm pivots in the middle: its left end follows the diaphragm rod.
          o.rotation.z = Math.atan(-pumping.d / 55);
          break;
        case 'cam':
          o.rotation.z = Math.atan2(-pumping.d, 18 * Math.cos(pumping.c));
          break;
        case 'inlet':
          o.position.x = home.x + 0.016 * pumping.inlet;
          break;
        case 'outlet':
          o.position.x = home.x + 0.016 * pumping.outlet;
          break;
        case 'tankL':
        case 'tankR':
          o.scale.y = soft(drive, st[drive === 'tankL' ? 'emptyL' : 'emptyR'] ? 0.02 : 1);
          break;
        default:
          throw new Error('Missing drive ' + drive);
      }
    }
    for (const [o, path] of markers) {
      if (!o.visible) continue;
      const { kind, lengths, points } = path;
      let rate = kind === 'air' ? air : flow;
      if ((kind === 'left' && tank !== -1) || (kind === 'right' && tank !== 1)) rate = 0;
      if (kind === 'spray' && path.points[0][1] < -8000) rate = drain; // drops from the bench drain
      if (kind === 'charge') rate *= intake;
      const u = (t * (['air', 'spray', 'charge'].includes(kind) ? 1 : 0.5) + o.userData.offset) % 1;
      const dist = u * lengths.at(-1);
      let i = 0;
      while (lengths[i + 1] < dist) i++;
      const f = (dist - lengths[i]) / (lengths[i + 1] - lengths[i]);
      const v = (k) => (points[i][k] + f * (points[i + 1][k] - points[i][k])) * 0.001;
      o.position.set(v(0), v(2), -v(1));
      const gain = ['left', 'right', 'fuel', 'out'].includes(kind) ? 1.64 : 1.16;
      o.scale.setScalar(Math.max(0.0001, Math.min(1, u * 16, (1 - u) * 16) * rate ** 0.32 * gain));
    }
  };
}
