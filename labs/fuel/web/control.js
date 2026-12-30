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
  return { air, flow: st.delivery ?? (fuelled(st) ? air * st.mixture : 0) };
}
// A tank feeds while it is selected and fuel leaves it. side is -1 for left, 1 for right.
export function benchRates(st, moving) {
  const q = rates(st);
  return moving ? q : { air: 0, flow: st.pump ? q.flow : 0 };
}
export const feeds = (st, side) => st.tank === side && rates(st).flow > 0;
// Selector handle on the supply bench, in degrees on screen: 220 left, 140 right, 0 off. The handle stays
// between 0 and 220, so the way from LEFT to OFF leads past RIGHT, clockwise.
export const valveAngle = (st) => st.valve ?? (st.tank < 0 ? 220 : st.tank > 0 ? 140 : 0);
// The same order on the aircraft, seen from above: left, right, then off, always turning one way.
export const selectorTurn = (tank) => (tank < 0 ? Math.PI : tank > 0 ? 0 : -Math.PI / 2);
// The catch lifts while the handle comes from RIGHT and drops behind it once it is at OFF.
export const catchLift = (angle) => clamp((75 - angle) / 20) * clamp((angle - 4) / 14);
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
    const phase = ((t % 4) + 4) % 4;
    const intake = phase < 1 ? lift : 0,
      exhaust = phase >= 3 ? lift : 0;
    const pumping = pumpCycle(st.driveClock ?? t),
      valve = soft('valve', valveAngle(st)),
      power = soft('power', pump ? 1 : 0),
      opened = (key) => soft(key, st[key] ? 1 : 0),
      vent = (key, side) => soft(key, feeds(st, side) ? 1 : 0);
    for (const o of parts) {
      const { drive, base, home } = o.userData;
      switch (drive) {
        case 'selector':
          o.rotation.set(0, soft('selector', selectorTurn(tank)), 0);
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
          o.position.y = home.y - 0.018 * opened(drive);
          break;
        case 'drainL':
        case 'drainR':
          o.position.y = home.y - 0.01 * opened(drive);
          break;
        // Vent check valves: the ball leaves its seat toward the tank.
        case 'ventL':
        case 'ventR':
          o.position.x = home.x + 0.009 * vent(drive, drive === 'ventL' ? -1 : 1);
          break;
        case 'ventSpringL':
        case 'ventSpringR':
          o.scale.x = 1 - (9 * vent(drive.replace('Spring', ''), drive.endsWith('L') ? -1 : 1)) / 19;
          break;
        case 'turbine': {
          // Turns with the flow and keeps its angle when the flow stops.
          const meterTime = st.meterTime ?? t;
          const step = meterTime - (o.userData.seen ?? meterTime);
          if (Math.abs(step) < 0.5) o.userData.turn = (o.userData.turn ?? 0) + 10 * flow * step;
          o.userData.seen = meterTime;
          o.rotation.z = st.flowTurns ?? o.userData.turn ?? 0;
          break;
        }
        case 'rotor':
          // The angle is kept when the power goes off, so the rotor stops where it is.
          if (st.rotorAngle != null) o.userData.turn=st.rotorAngle;
          else if (pump) o.userData.turn = -(st.electric ?? t) * 7;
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
      if (path.side) rate = feeds(st, path.side) ? flow : 0; // a bench tank vent
      const tap = o.userData.path.match(/^Bench_(drain[LR]?)_/); // drops below a bench drain
      if (tap) rate = opened(tap[1]);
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
