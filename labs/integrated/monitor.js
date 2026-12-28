// These response curves are intentionally synthetic. The guide describes the
// display conventions. No value here is an operating target or a leaning rule.
const room = 65;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const follow = (old, next, dt, tau) => next + (old - next) * Math.exp(-dt / tau);
const peakMix = [0.74, 0.65, 0.7, 0.61];
export const numbers = [1, 2, 3, 4];
function target(s, i, n) {
  const weak = n === 1 && s.plug;
  const firing = i.live && !(n === 1 && s.miss) && (!weak || i.L);
  if (!firing) return { egt: room, cht: room };
  const load = 0.16 + 0.84 * s.throttle,
    lean = s.mix - peakMix[n - 1];
  const single = !i.L || !i.R || weak;
  const egt = 1050 + 580 * load - 1530 * lean ** 2 + (single ? 53 : 0) + [0, 15, -20, 6][n - 1];
  const cht = 155 + 245 * load - 600 * (lean - 0.055) ** 2 + [5, -3, 3, 0][n - 1] - (single ? 9 : 0);
  return { egt: clamp(egt, room, 1740), cht: clamp(cht, room, 480) };
}
export function initMonitor(s, i) {
  s.temperatures = numbers.map((n) => target(s, i, n));
  s.oilTemp = i.live ? 183 : room;
  s.history = [];
  s.lastSample = -1;
  s.lean = null;
  s.manifold = manifold(s, i);
  sample(s, i);
}
function manifold(s, i) {
  const ambient = s.flight ? 26.4 : 29.8;
  return ambient - (ambient - (i.air ? 8 + (ambient - 9) * s.throttle : 3)) * clamp(s.rpm / 700, 0, 1);
}
export function temperature(s, n) {
  const t = s.temperatures[n - 1];
  return { egt: n === 1 && s.egtLost ? null : Math.round(t.egt), cht: Math.round(t.cht) };
}
function sample(s, i) {
  if (s.time - s.lastSample < 0.2 - 1e-9) return;
  s.lastSample = s.time;
  s.history.push({ at: s.time, values: numbers.map((n) => (i.essential ? temperature(s, n) : null)) });
  while (s.history.length > 101) s.history.shift();
}
export function available(s, i) {
  return i.mfd && !i.rev && !s.backup && i.live && i.L && i.R && !s.plug && !s.miss && !s.egtLost;
}
export function startLean(s, i) {
  if (!available(s, i)) return;
  s.lean = {
    max: s.temperatures.map((t) => t.egt),
    throttle: s.throttle,
    mix: s.mix,
    initial: s.mix,
    peaks: [],
  };
}
export function tickMonitor(s, i, g, dt) {
  for (const n of numbers) {
    const v = s.temperatures[n - 1],
      desired = target(s, i, n);
    v.egt = follow(v.egt, desired.egt, dt, i.rot ? 1.05 : 7);
    v.cht = follow(v.cht, desired.cht, dt, i.live ? 18 : s.flight ? 32 : 68);
  }
  s.oilTemp = follow(s.oilTemp, room + g.power * 157, dt, 75);
  s.manifold = follow(s.manifold, manifold(s, i), dt, 0.3);
  sample(s, i);
  if (!s.lean) return;
  const l = s.lean;
  // Only detect a peak on a descending mixture sweep under a steady throttle.
  if (!available(s, i) || l.throttle !== s.throttle || s.mix > l.mix + 0.001) {
    s.lean = null;
    return;
  }
  l.mix = s.mix;
  for (const n of numbers) {
    const k = n - 1,
      v = s.temperatures[k].egt;
    if (l.peaks.includes(n)) continue;
    l.max[k] = Math.max(l.max[k], v);
    if (l.initial - s.mix > 0.03 && l.max[k] - v > 4) l.peaks.push(n);
  }
}
export function alerts(s, i, g) {
  const red = [],
    yellow = [];
  if (!i.pfd && !i.mfd) return { red, yellow };
  if (g.oil != null && g.oil < 25) red.push('OIL PRES LO');
  if (!i.pressure) red.push('FUEL PRES LO');
  if (!i.gen) red.push('ALTERNATOR');
  if (s.canopy || s.door) red.push('DOOR OPEN');
  if (!s.pitot) yellow.push('PITOT OFF');
  else if (s.pitotFail) yellow.push('PITOT FAIL');
  if (s.empty || s.left < 3) yellow.push('L FUEL LOW');
  if (s.right < 3) yellow.push('R FUEL LOW');
  if (g.volts < 24) yellow.push('LOW VOLTS');
  return { red, yellow };
}
