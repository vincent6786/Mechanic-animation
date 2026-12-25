import { clamp } from './control.js';
export function graph(svg, b, a) {
  const x = (d) => 13 + (d + 75) * 1.63;
  function y(d, mode) {
    const compression = 0.292 * Math.exp(-(d * d) / 1580);
    const hump = (center, width, h) => h * Math.exp(-(((d - center) / width) ** 2));
    let p = compression;
    if (mode === 2 && d >= -55) p += hump(-4, 26, 0.56) * clamp((d + 55) / 19);
    else if (mode !== 4 && d >= -25)
      p += hump(mode === 3 ? 33 : 18, mode === 3 ? 37 : 30, mode === 3 ? 0.26 : 0.4) * clamp((d + 25) / 24);
    if (mode === 1 && d >= 6) p += (0.15 + 0.26 * Math.sin((d - 6) * 2.3)) * Math.exp(-(d - 6) / 17);
    return 103 - 92 * p;
  }
  const curve = (m) =>
    Array.from({ length: 721 }, (_, j) => {
      let d = j / 4 - 75;
      return (j ? 'L' : 'M') + x(d).toFixed(1) + ' ' + y(d, m).toFixed(1);
    }).join('');
  if (svg.dataset.mode !== String(b)) {
    svg.dataset.mode = b;
    svg.innerHTML =
      '<path d="M13 103H307M13 72H307M13 41H307" stroke="#2a4459"/>' +
      [-25, 0]
        .map(
          (d, j) =>
            '<path d="M' +
            x(d) +
            ' 16V103" stroke="#6c8a9e" stroke-dasharray="3 3"/><text x="' +
            x(d) +
            '" text-anchor="middle" y="11">' +
            (j ? 'TDC' : 'Spark') +
            '</text>',
        )
        .join('') +
      '<path d="' +
      curve(0) +
      '" stroke="#bad5e9" stroke-width="2" fill="none" stroke-dasharray="3 4"/><path d="' +
      curve(b) +
      '" stroke="' +
      ['#6debc6', '#ff956e', '#ff7466', '#ffc451', '#7cc9ff'][b] +
      '" stroke-width="2.4" fill="none"/><g class="cursor"><path d="M0 15V104"/><circle r="4" fill="white"/></g>';
  }
  svg.lastChild.setAttribute('transform', 'translate(' + x(a) + ' 0)');
  svg.lastChild.lastChild.setAttribute('cy', y(a, b));
}
// What the charge does at crank angle a. b: 0 normal, 1 detonation, 2 preignition, 3 single plug, 4 misfire.
export function charge({ angle: a, mode: b }) {
  const spark = 4.35 * (a + 25),
    knock = b === 1 && a >= 6;
  return {
    reach: [
      b === 4 ? -1 : spark,
      b === 3 || b === 4 ? -1 : spark,
      // Preignition grows from the hot spot before the spark. End gas burns all at once in detonation.
      b === 2 ? 3.6 * (a + 55) : knock ? 128 : -1,
    ],
    fade: clamp((111 - a) / 37),
    time: a / 36,
    spot: b === 2 ? 0.85 + 0.15 * Math.sin(a * 0.45) : 0,
    flash: knock ? Math.exp(-Math.max(0, a - 10) / 14) : 0,
    wave: knock && a < 62 ? (a - 6) / 36 : -1,
  };
}
