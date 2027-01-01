import { initMonitor, tickMonitor } from './monitor.js';
// A qualitative causal model. Seconds are demonstration time. Angular motion is
// deliberately slowed and feed/thermal response constants are illustrative.
const sat = (v, a = 0, b = 1) => Math.max(a, Math.min(v, b));
export const wrap = (x, n = 720) => ((x % n) + n) % n;
export const order = [1, 3, 2, 4];
export const stages = ['Intake', 'Compression', 'Expansion', 'Exhaust'];
export const colors = ['#50daff', '#a599ff', '#ffad52', '#a9b9ce'];
export const phase = (s, n) => wrap(s.angle - order.indexOf(n) * 180 + 360);
export function frame(s, n) {
  const a = phase(s, n),
    j = Math.floor(a / 180),
    p = a / 180 - j;
  return { a, j, p, lift: Math.sin(Math.PI * p) ** 2 };
}
export const faults = {
  mechanical: 'Engine pump failed',
  alternator: 'Alternator offline',
  filter: 'Intake filter blocked',
  noSpark: 'No ignition',
  plug: 'No. 1 upper plug fouled',
  miss: 'No. 1 injector blocked',
  oil: 'Oil pressure loss',
  sensor: 'Oil sender reads low',
  oilLost: 'Oil pressure data lost',
  egtLost: 'No. 1 EGT data lost',
  pitotFail: 'Pitot heater failed',
  pfd: 'PFD dark',
  mfd: 'MFD dark',
  gear: 'Propeller locked',
  adc: 'Air data lost',
  ahrs: 'Attitude & heading lost',
  empty: 'Left feed empty',
  flat: 'Battery depleted',
};
export function inputs(s) {
  const charge = s.bat && !s.flat && s.energy > 0;
  const rot = s.rpm > 1 && !s.gear;
  const gen = rot && s.alt && s.bat && !s.ess && !s.alternator && s.rpm > 750 && s.energy > 0 && !s.flat;
  const essential = charge || gen,
    main = essential && !s.ess,
    av = main && s.av;
  const boost = main && s.pump;
  const starter = essential && s.start && !s.gear && s.rpm < 450 && !s.flight;
  const wind = s.flight && s.wind && !s.gear;
  const supply = s.tank === 'L' ? !s.empty && s.left > 0 : s.tank === 'R' && s.right > 0;
  const mechanical = rot && !s.mechanical;
  const pressure = !!(supply && (mechanical || boost));
  const air = !s.filter || s.alternate;
  const meter = pressure && air && s.mix > 0;
  const L = !s.noSpark && (starter || ['BOTH', 'L'].includes(s.mag));
  const R = !s.noSpark && (starter || ['BOTH', 'R'].includes(s.mag));
  const spark = L || R;
  const live = meter && spark && !s.gear && s.rpm >= 135 && s.mix > 0.08;
  const pfd = essential && !s.pfd,
    mfd = main && !s.mfd;
  return {
    rot,
    gen,
    essential,
    main,
    av,
    starter,
    booster: starter,
    pitotHeat: essential && s.pitot && !s.pitotFail,
    wind,
    boost,
    mechanical,
    pressure,
    air,
    supply,
    meter,
    L,
    R,
    spark,
    live,
    pfd,
    mfd,
    rev: pfd !== mfd,
  };
}
export function cylinder(s, n, i = inputs(s)) {
  const f = frame(s, n),
    odd = n % 2 === 1,
    top = i.rot && (odd ? i.R : i.L) && !(n === 1 && s.plug),
    bottom = i.rot && (odd ? i.L : i.R);
  const feed = i.meter && !(n === 1 && s.miss);
  const hot = !!(i.live && feed && (top || bottom));
  if (!s.chambers) return { ...f, charge: i.rot && feed, burn: hot && f.a >= 335,
    flameTop: top, flameBottom: bottom, air: i.rot && i.air !== false,
    spark: (top || bottom) && f.a >= 335 && f.a < 345 };
  // Current nozzle and magneto states can change after the valves close.
  // Hold the charge captured at intake BDC and the ignition result of that cycle.
  const memo = i.rot ? s.chambers?.[n] : null;
  const trapped = f.a >= 180 ? memo?.trapped : null;
  const charge = trapped?.fuel ?? (i.rot && feed);
  const air = trapped?.air ?? (i.rot && i.air);
  const ignition = f.a >= 335 ? memo?.ignition : null;
  const flash = ignition?.flash ?? (i.rot && (top || bottom));
  const lit = ignition?.lit ?? (charge && air && flash && (trapped?.rich ?? s.mix > 0.08) && s.rpm >= 135);
  const burn = !!(i.rot && lit && f.a >= 335);
  const fired = burn && f.a < 540;
  return {
    ...f,
    top,
    bottom,
    feed,
    hot,
    air,
    charge,
    burn,
    fired,
    flameTop: ignition?.top ?? top,
    flameBottom: ignition?.bottom ?? bottom,
    spark: flash && f.a >= 335 && f.a < 345,
  };
}
// The pedagogical angular clock is slower than the mean engine torque model.
// A time step spans less than 4 degrees. Capture every crossed valve/spark event.
function trackCycle(s, i, oldAngle) {
  if (!s.rpm) {
    s.chambers = {};
    return;
  }
  for (const n of order) {
    const a = phase(s, n),
      prev = wrap(oldAngle - order.indexOf(n) * 180 + 360);
    if (a < prev) delete s.chambers[n];
    const memo = s.chambers[n] ?? (s.chambers[n] = {});
    if (a >= 180 && !memo.trapped)
      memo.trapped = { fuel: i.meter && !(n === 1 && s.miss), air: i.air, rich: s.mix > 0.08 };
    if (a >= 335 && !memo.ignition) {
      const z = cylinder(s, n, i);
      memo.ignition = { lit: z.burn, flash: z.top || z.bottom, top: z.top, bottom: z.bottom };
    }
  }
}
export function inspectAngle(s, a) {
  s.angle = wrap(a);
  s.chambers = {};
}
export function make(mode = 'run') {
  const parked = mode === 'park',
    off = mode === 'cold',
    idle = off || parked;
  const s = {
    mode,
    chambers: {},
    angle: idle ? 0 : 456,
    time: 0,
    rpm: idle ? 0 : 2200,
    throttle: idle ? 0.08 : 0.68,
    mix: off ? 0 : 1,
    prop: 1,
    tank: 'L',
    left: 15,
    right: 15,
    bat: !off,
    av: !idle,
    mag: off ? 'OFF' : 'BOTH',
    pump: false,
    alt: !idle,
    ess: false,
    start: false,
    alternate: false,
    flight: mode === 'flight',
    wind: true,
    energy: 1,
    spin: 0,
    flowTurns: 0,
    flaps: 0,
    flapTarget: 0,
    roll: 0,
    pitch: 0,
    yaw: 0,
    trim: 0,
    brakeL: 0,
    brakeR: 0,
    oilP: idle ? 0 : 73,
    heat: idle ? 0 : 0.75,
    blade: 0,
    canopy: 0,
    door: 0,
    light: false,
    pitot: false,
    standby: false,
    backup: false,
  };
  for (const k of Object.keys(faults)) s[k] = false;
  if (s.flight) {
    // Cruise at 2,400 RPM, as in the school's cruise table.
    s.prop = 800 / 1100;
    s.throttle = 0.79;
    s.rpm = 2400;
  }
  if (mode === 'check') {
    // The electric pump stays on until after takeoff.
    s.pump = true;
    s.throttle = 0.59;
    s.rpm = 2000;
  }
  initMonitor(s, inputs(s));
  return s;
}
export function describe(s, i = inputs(s)) {
  if (s.gear) return ['Locked', 'This demonstration restrains the shaft, including the propeller and cam.'];
  if (!i.rot && !i.starter && !i.wind && s.flight)
    return ['Stopped', 'Air-driven rotation is disabled. Restoring fuel alone cannot turn the stopped shaft.'];
  if (!i.rot && !i.starter && !i.wind)
    return [
      'Stopped',
      'Restoring fuel or spark alone cannot rotate a stationary crank. Choose Ready to crank, then hold the starter.',
    ];
  if (i.starter)
    return [
      'Cranking',
      'Starter relay energized. The SlickSTART booster receives power during cranking. Both magnetos are live at START unless ignition is lost.',
    ];
  let why = !i.supply
    ? 'No selected fuel supply'
    : !i.pressure
      ? 'No fuel pressure'
      : !i.air
        ? 'No induction air'
        : !s.mix
          ? 'Mixture at cutoff'
          : s.mix <= 0.08
            ? 'Below the model’s lean threshold'
            : !i.spark
              ? 'Ignition unavailable'
              : 'Insufficient shaft speed';
  if (!i.live)
    return [
      i.wind ? 'Windmilling' : 'Coasting',
      why +
        '. ' +
        (i.wind
          ? 'Air drives the propeller and crank. No combustion torque.'
          : 'Inertia briefly keeps the train moving.'),
    ];
  if (s.miss || (s.plug && !i.L))
    return ['Rough', 'No. 1 is missing power. Compare the other three cylinders.'];
  if (s.plug && i.R && i.L)
    return [
      'Plug fault',
      'No. 1 can still burn its charge on the lower plug. Compare L and R in the cylinder view.',
    ];
  if (!i.L || !i.R)
    return ['Single mag', 'Only one ignition circuit is firing. Each cylinder normally retains one plug.'];
  if (!i.gen)
    return ['Running', 'Magnetos are driven by the engine. Check the bus view for the source of panel power.'];
  return ['Running', 'The crank drives the propeller, camshaft, magnetos, pumps and alternator.'];
}
export function indications(s, i = inputs(s)) {
  const ff = i.meter ? (i.rot ? 1.9 + s.throttle * 12 : 0.65) * s.mix * (s.miss ? 0.75 : 1) : 0;
  return {
    ff,
    // Examples inside the green range of 14 to 35 PSI. The electric pump adds a little.
    fuel: i.pressure ? 22 + 3 * i.mechanical + 2 * i.boost : 0,
    oil: s.oilLost ? null : s.sensor ? Math.min(12, s.oilP) : s.oilP,
    volts: i.gen ? 28.1 : i.essential ? 22 + 2.9 * s.energy : 0,
    amps: i.gen ? 12 + 9 * i.boost + 8 * s.light + 6 * i.pitotHeat : 0,
    power: i.live ? (0.12 + 0.88 * s.throttle) * (s.miss || (s.plug && !i.L) ? 0.75 : 1) : 0,
  };
}
// Governor range. The bottom end gives the 250 to 500 RPM drop that the run-up check looks for at 2,000 RPM.
export const governorRpm = (lever) => 1600 + 1100 * lever;
export function advance(s, dt) {
  // Split time so large animation frames cannot skip the cranking transition.
  for (let t = dt; t > 1e-9; t -= 1 / 60) {
    const d = Math.min(t, 1 / 60),
      i = inputs(s),
      g = indications(s, i);
    const ease = (from, to, k) => to + (from - to) * Math.exp(-d * k);
    const limit = governorRpm(s.prop);
    const free = 610 + 2350 * s.throttle;
    const governed = Math.min(free, limit);
    const drop = (!i.L || !i.R ? 100 : 0) + (s.miss || (s.plug && !i.L) ? 330 : s.plug ? 40 : 0);
    const demand = i.live
      ? Math.max(
          450,
          (s.oil || s.oilP < 20 ? free : governed) - drop - (s.alternate ? 60 : 0) - (1 - s.mix) * 95,
        )
      : 0;
    const target = Math.max(demand, i.starter ? 225 : 0, i.wind ? 925 : 0);
    const old = s.rpm;
    s.rpm = s.gear ? 0 : ease(old, target, i.starter ? 3.8 : target ? 2.9 : 3.25);
    if (s.rpm < 8 && !target) s.rpm = 0;
    const oldAngle = s.angle;
    s.angle = wrap(s.angle + (s.gear ? 0 : (old + s.rpm) / 2) * d * 0.075);
    s.spin += d * (i.boost ? 1 : 0);
    s.flowTurns += d * g.ff * 0.9;
    s.time += d;
    trackCycle(s, i, oldAngle);
    tickMonitor(s, i, g, d);
    s.oilP = ease(s.oilP, s.oil ? 0 : Math.min(76, s.rpm * 0.07), 3);
    if (!s.rpm && s.oilP < 0.5) s.oilP = 0;
    s.blade = ease(s.blade, s.oilP > 20 ? sat((free - limit) / 800) * sat(s.rpm / limit) : 0, 2);
    s.heat = ease(s.heat, g.power, 0.045);
    if (i.essential) s.flaps += sat(s.flapTarget - s.flaps, -d * 0.18, d * 0.18);
    if (i.essential)
      s.energy = sat(
        s.energy +
          d * (i.gen ? 0.006 : -0.001 * (1 + i.av + 0.8 * i.boost + 5 * i.starter + i.pitotHeat + s.light)),
      );
    if (i.supply && g.ff) {
      let key = s.tank === 'L' ? 'left' : 'right';
      s[key] = Math.max(0, s[key] - (g.ff * d) / 3600);
    }
  }
  return s;
}
