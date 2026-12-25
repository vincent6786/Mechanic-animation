import * as T from 'three';
import { clamp } from './control.js';
export function chamber(root) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 640;
  const ctx = canvas.getContext('2d'),
    texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(
    new T.PlaneGeometry(0.32, 0.32),
    new T.MeshStandardMaterial({
      color: 0,
      emissive: 0xffffff,
      emissiveMap: texture,
      map: texture,
      toneMapped: false,
      transparent: true,
      depthWrite: false,
    }),
  );
  face.name = 'Charge';
  face.userData = { layer: '44', role: 'burn' };
  face.position.set(0, 0, 0.017);
  root.getObjectByName('Bore_section').add(face);
  const arc = (x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  };
  function glow(x, y, r, colors) {
    let g = ctx.createRadialGradient(x, y, 0, x, y, r);
    for (let [p, c] of colors) g.addColorStop(p, c);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  return ({ angle: a, mode: b }) => {
    ctx.setTransform(2, 0, 0, 2, 320, 320);
    ctx.clearRect(-160, -160, 320, 320);
    ctx.save();
    arc(0, 0, 154);
    ctx.clip();
    glow(0, 0, 160, [
      [0, '#144e74'],
      [1, '#0d2840'],
    ]);
    for (let j = 1; j <= 230; j++) {
      const r = 152 * Math.sqrt(j / 230),
        v = j * 2.399 + 0.0009 * a;
      ctx.fillStyle = 'rgba(104,206,255,0.44)';
      arc(r * Math.cos(v), r * Math.sin(v), 0.6 + (j % 3) * 0.28);
      ctx.fill();
    }
    function flame(x, y, r, hot = false) {
      if (r <= 0) return;
      ctx.save();
      ctx.globalAlpha = clamp((111 - a) / 37);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      (hot
        ? ['#922537', '#f33617', '#ff7342', '#fff9af']
        : ['#8e310f', '#e46610', '#ffb43f', '#fff7bb']
      ).forEach((c, j) => g.addColorStop([0, 0.65, 0.955, 1][j], c));
      ctx.fillStyle = g;
      ctx.beginPath();
      for (let i = 0; i <= 180; i++) {
        const phi = (i * Math.PI) / 90,
          d =
            r +
            Math.min(r / 12, 2.1) * (Math.sin(16 * phi + 0.12 * a) + 0.55 * Math.cos(27 * phi - 0.22 * a));
        ctx.lineTo(x + Math.cos(phi) * d, y + Math.sin(phi) * d);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fffad3';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
    if (b !== 4) {
      const r = 4.35 * (a + 25);
      if (b === 3) flame(-125, 0, r);
      else
        for (let d of [-1, 1]) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(d < 0 ? -160 : 0, -160, 160, 320);
          ctx.clip();
          flame(125 * d, 0, r);
          ctx.restore();
        }
    }
    if (b === 2) {
      flame(0, -113, 3.6 * (a + 55), true);
      glow(0, -113, 26, [
        [0, 'white'],
        [0.22, '#ffff83'],
        [0.48, '#ff5e00'],
        [1, '#ff220000'],
      ]);
    }
    if (b === 1 && a >= 6) {
      flame(0, -113, Math.min(116, (a - 6) * 20 + 10), true);
      if (a < 44) {
        ctx.globalAlpha = clamp((44 - a) / 18);
        for (let i = 0; i < 5; i++) {
          let r = ((a - 6) * 10 + i * 48) % 240;
          arc(0, -113, r);
          ctx.lineWidth = 2.7;
          ctx.strokeStyle = '#fff7c9';
          ctx.stroke();
          arc(0, -113, r + 4);
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = '#c51a11';
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    texture.needsUpdate = true;
  };
}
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
