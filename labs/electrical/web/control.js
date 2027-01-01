export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b));
// Branches with their own circuit breaker.
export const branches = ['pfd', 'gia1', 'mfd', 'gia2', 'gma'];
// All breakers in, no external power, no switch of a checklist.
// cb_tie: BATT and ESS TIE breakers pulled. off: ALT or ALT/BAT switched off by the pilot. over: more than 32 V.
export const closed = { ext: 0, cb_tie: 0, off: 0, over: 0, cb_pfd: 0, cb_gia1: 0, cb_mfd: 0, cb_gia2: 0, cb_gma: 0 };
export function sample(program, t) {
  const [src, av, iso, emg] = program.steps[Math.floor(clamp(t, 0, 32) * 24 + 1e-6)];
  return { src, av, iso, emg, ...closed };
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
// External power is used with the engine stopped.
export const extAllowed = (src) => src === 0 || src === 3;
// A failed alternator or depleted ship battery alone does not stop an operating engine.
// Entering the external-power ground example does. Disconnecting a cable cannot restart it.
export function selectExternal(s, enabled) {
  s.ext = +(enabled && extAllowed(s.src));
  if(s.ext) s.parked=true;
}
export const turning = s => s.src !== 0 && !s.parked && !(s.ext && extAllowed(s.src));
export function rates(s) {
  const { src, av, iso, emg } = s,
    ext = !!s.ext && extAllowed(src),
    alt = src === 1 && turning(s),
    // Without the BATT and ESS TIE breakers the battery and Essential are cut off. Main has the alternator alone.
    ess = (src !== 3 || ext) && !s.cb_tie,
    main = s.cb_tie ? alt : ess && !iso,
    avionics = main && !!av,
    pfd = ess && !s.cb_pfd,
    mfd = main && !s.cb_mfd;
  return {
    ext,
    bat: src !== 3 && !ext && !s.cb_tie,
    src: ess,
    alt,
    tie: main && !s.cb_tie,
    ess,
    main,
    av: avionics,
    pfd,
    gia1: ess && !s.cb_gia1,
    mfd,
    gia2: avionics && !s.cb_gia2,
    gma: avionics && !s.cb_gma,
    composite: pfd && !mfd,
    backup: mfd && !pfd,
    alarm: src === 2,
    emer: !!emg,
    standby: ess || !!emg,
    feed: ess && !emg,
  };
}
// The colour of the source that feeds a wire.
export function colour(route, q) {
  if (route === 'emer' || ((route === 'standby' || route === 'feed') && q.emer)) return 0xffa01e;
  if (q.ext) return 0xb98cff;
  return q.alt ? 0x22e0a0 : 0x2ba8ff;
}
// Current runs from the alternator into the battery while it is on line.
export const way = (route, q) => (q.alt && ['bat', 'src', 'tie'].includes(route) ? -1 : 1);
// soft(key, value) smooths a switch on screen. Without it the part goes straight to its position.
export function motion(root) {
  const moving = [];
  root.traverse((o) => {
    if (o.userData.drive) moving.push(o);
  });
  return function apply(s, t, angle = 4.8 * Math.max(0, t - 3), soft = (k, v) => v) {
    const q = rates(s);
    for (const o of moving) {
      const { drive: k, base } = o.userData;
      if (k === 'rotor') o.rotation.set(0, 0, -angle);
      else if (k === 'engineRotor') o.rotation.set(0, 0, (-angle * 45) / 57);
      else if (k === 'tieSwitch') o.rotation.set(0, 0, 0.93 * soft('iso', +!!(s.iso || s.cb_tie)));
      else if (k === 'avSwitch') o.rotation.set(0, 0, 0.93 * (1 - soft('av', s.av)));
      else if (k === 'emSwitch') o.rotation.set(0, 0, 0.93 * (1 - soft('emg', s.emg)));
      else if (k.startsWith('cb_')) o.position.y = base[2] + 0.026 * soft(k, s[k]);
      else o.scale.setScalar(q[k] ? 1 : 0.0001);
    }
  };
}
