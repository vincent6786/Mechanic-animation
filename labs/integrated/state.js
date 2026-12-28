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
  const rot = s.rpm > 1;
  const gen = s.alt && s.bat && !s.ess && !s.alternator && s.rpm > 750 && s.energy > 0 && !s.flat;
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
  const L = !s.noSpark && ['BOTH', 'L'].includes(s.mag);
  const R = !s.noSpark && ['BOTH', 'R'].includes(s.mag);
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
  const fired = hot && f.a >= 335 && f.a < 540;
  return { ...f, top, bottom, feed, hot, fired, spark: hot && f.a >= 335 && f.a < 345 };
}
export function make(mode = 'run') {
  const parked = mode === 'park',
    off = mode === 'cold',
    idle = off || parked;
  const s = {
    mode,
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
    s.prop = 0.75;
    s.throttle = 0.79;
    s.rpm = 2300;
  }
  if (mode === 'check') {
    s.throttle = 0.59;
    s.rpm = 2000;
  }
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
    return ['Cranking', 'Battery energy turns the starter. The crank drives the cam, pumps and magnetos.'];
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
    oil: s.sensor ? Math.min(12, s.oilP) : s.oilP,
    volts: i.gen ? 28.1 : i.essential ? 22 + 2.9 * s.energy : 0,
    amps: i.gen ? 12 + 9 * i.boost + 8 * s.light + 6 * s.pitot : 0,
    power: i.live ? (0.12 + 0.88 * s.throttle) * (s.miss || (s.plug && !i.L) ? 0.75 : 1) : 0,
  };
}
export function advance(s, dt) {
  // Split time so large animation frames cannot skip the cranking transition.
  for (let t = dt; t > 1e-9; t -= 1 / 60) {
    const d = Math.min(t, 1 / 60),
      i = inputs(s),
      g = indications(s, i);
    const ease = (from, to, k) => to + (from - to) * Math.exp(-d * k);
    const limit = 1900 + 800 * s.prop;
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
    s.angle = wrap(s.angle + (s.gear ? 0 : (old + s.rpm) / 2) * d * 0.075);
    s.spin += d * (i.boost ? 1 : 0);
    s.flowTurns += d * g.ff * 0.9;
    s.time += d;
    s.oilP = ease(s.oilP, s.oil ? 0 : Math.min(76, s.rpm * 0.07), 3);
    if (!s.rpm && s.oilP < 0.5) s.oilP = 0;
    s.blade = ease(s.blade, s.oilP > 20 ? sat((free - limit) / 800) * sat(s.rpm / limit) : 0, 2);
    s.heat = ease(s.heat, g.power, 0.045);
    if (i.essential) s.flaps += sat(s.flapTarget - s.flaps, -d * 0.18, d * 0.18);
    if (i.essential)
      s.energy = sat(
        s.energy +
          d * (i.gen ? 0.006 : -0.001 * (1 + i.av + 0.8 * i.boost + 5 * i.starter + s.pitot + s.light)),
      );
    if (i.supply && g.ff) {
      let key = s.tank === 'L' ? 'left' : 'right';
      s[key] = Math.max(0, s[key] - (g.ff * d) / 3600);
    }
  }
  return s;
}
