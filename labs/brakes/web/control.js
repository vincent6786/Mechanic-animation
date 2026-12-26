// No pressure units, forces or trajectory integration. Controls are normalized.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function sample(program, t) {
  const x = clamp(t, 0, 28) * program.fps,
    i = Math.floor(x),
    a = program.steps[i],
    b = program.steps[Math.min(i + 1, program.steps.length - 1)];
  const [l, r, lock, co, L, R, aL, aR] = a.map((n, k) => (k === 3 ? n : n + (b[k] - n) * (x - i)));
  return { l, r, lock, co, L, R, aL, aR };
}
export function phase(t) {
  return t < 4.5
    ? 'system'
    : t < 7.5
      ? 'master'
      : t < 12
        ? 'disc'
        : t < 16.5
          ? 'taxi'
          : t < 19
            ? 'system'
            : t < 24
              ? 'park'
              : 'system';
}
export function rates({ l, r, co, L, R }) {
  return { linkL: l * co, linkR: r * co, inL: l, inR: r, outL: L, outR: R };
}
export function manualStep(s, dt, lock) {
  s.lock += clamp(lock - s.lock, -dt * 1.6, dt * 1.6);
  for (const k of ['L', 'R']) {
    const demand = s[k.toLowerCase()];
    s[k] = lock ? Math.max(s[k], demand) : demand;
    if (!lock || s[k] < 0.42) s['a' + k] -= dt * 2.7 * Math.max(0, 1 - 1.05 * s[k]);
  }
}
export function motion(root) {
  const parts = [];
  root.traverse((o) => {
    if (o.userData.drive) parts.push(o);
  });
  return function apply({ l, r, lock, co, L, R, aL, aR }) {
    for (const o of parts) {
      const { drive: d, base } = o.userData;
      const shift = (x) => (o.position.x = base[0] + x * 0.001);
      const yrot = (v) => o.rotation.set(0, 0, -v);
      const right = d.endsWith('R'),
        v = right ? r : l,
        p = right ? R : L,
        travel = Math.min(1, p * 2.4);
      if (d === 'handle' || d === 'arm') yrot(0.98 * lock);
      else if (d === 'wire') {
        shift(27 * Math.sin(0.98 * lock));
        o.position.y = 0.027 * (Math.cos(0.98 * lock) - 1);
      } else if (d === 'gate') shift(39 * lock);
      else if (d === 'turn' || d === 'caster') o.rotation.set(0, (d === 'turn' ? 0.27 : 0.42) * (L - R), 0);
      else if (d === 'toe') yrot(0.35 * l * (1 - co));
      else if (['ram', 'spring', 'fluid'].includes(d)) {
        const x = 112 * Math.sin(0.35 * l * (1 - co));
        shift(x);
        if (d !== 'ram') o.scale.x = 1 - x / 125;
      } else if (d.startsWith('pilot') || d.startsWith('copilot'))
        o.rotation.set(-0.44 * v * (d.startsWith('pilot') ? 1 - co : co), 0, 0);
      else if (d.startsWith('rim') || d === 'discL') o.rotation.set(right ? aR : aL, 0, 0);
      else if (d === 'padL') shift(17 * travel);
      else if (d === 'bridgeL' || d === 'chamberL') {
        shift(-17 * travel);
        if (d === 'chamberL') o.scale.x = 1 + (34 * travel) / 48;
      } else if (/^(in|link|out)/.test(d)) o.scale.setScalar(0.0001 + 0.9999 * rates({ l, r, L, R, co })[d]);
      else throw new Error('Unknown drive ' + d);
    }
  };
}
