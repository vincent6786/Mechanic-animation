// Schematic instruments only. Attitude and air data illustrate availability, not a flight model.
import { alerts } from './monitor.js';
export function glass(canvas, j, s, i, g) {
  const x = canvas.getContext('2d'),
    w = '#ebf4ff',
    a = '#5cddff',
    b = '#0d1a2b',
    m = '#64e5b6',
    r = '#ff776e';
  const fill = (u, v, c, d, f) => {
    x.fillStyle = f;
    x.fillRect(u, v, c, d);
  };
  const txt = (u, v, t, f = w, z = 20, align = 'left') => {
    x.font = '600 ' + z + 'px monospace';
    x.fillStyle = f;
    x.textAlign = align;
    x.fillText(t, u, v);
  };
  const cross = (u, v, d, h) => {
    x.lineWidth = 8;
    x.strokeStyle = r;
    x.beginPath();
    x.moveTo(u, v);
    x.lineTo(u + d, v + h);
    x.moveTo(u + d, v);
    x.lineTo(u, v + h);
    x.stroke();
  };
  fill(0, 0, 608, 384, '#04090f');
  if (!(j ? i.mfd : i.pfd)) return;
  const combined = i.rev || s.backup;
  fill(0, 0, 608, 44, b);
  txt(15, 29, j ? 'MFD' : 'PFD', a, 20);
  txt(299, 29, combined ? 'REVERSIONARY' : j ? 'ENGINE' : 'FLIGHT', w, 21, 'center');
  txt(590, 29, 'STUDY', a, 19, 'right');
  if (!j || combined) {
    const width = combined ? 323 : 596,
      mid = width / 2 + 6;
    if (!s.ahrs) {
      fill(6, 49, width, 132, '#236cae');
      fill(6, 181, width, 151, '#80543a');
      for (let k = -2; k <= 2; k++)
        fill(mid - (k === 0 ? width / 2 : 34), 181 + 21 * k, k === 0 ? width : 68, 3, w);
      fill(mid - 53, 179, 41, 6, '#fdda5a');
      fill(mid + 12, 179, 41, 6, '#fdda5a');
      txt(mid, 96, 'LEVEL EXAMPLE', w, 16, 'center');
    } else {
      cross(86, 58, width - 160, 244);
      txt(mid, 127, 'AHRS FAILURE', '#ffe05a', 18, 'center');
    }
    for (let k = 0; k < 2; k++) {
      const l = k ? width - 68 : 11;
      fill(l, 112, 71, 138, '#101925db');
      txt(l + 35, 140, k ? 'ALT' : 'IAS', a, 18, 'center');
      if (s.adc) {
        cross(l + 4, 150, 62, 90);
        txt(l + 35, 140, k ? 'ALT' : 'IAS', '#ffe05a', 18, 'center');
      } else txt(l + 35, 194, s.flight ? (k ? '3500' : '100') : k ? '100' : '0', w, 23, 'center');
    }
    txt(mid, 312, s.ahrs ? 'HDG' : '220°', s.ahrs ? '#ffe05a' : w, 23, 'center');
  }
  if (j || combined) {
    const l = combined ? 344 : 18,
      sz = combined ? 18 : 21;
    const rows = [
      ['RPM', Math.round(s.rpm)],
      ['OIL PSI', g.oil === null ? null : Math.round(g.oil)],
      ['FF GPH', g.ff.toFixed(1)],
      ['MAN IN HG', s.manifold.toFixed(1)],
      ['BUS V', g.volts.toFixed(1)],
      ['ALT A', g.amps],
      ['CHT °F', Math.round(Math.max(...s.temperatures.map((t) => t.cht)))],
      ['L / R GAL', (s.empty ? 0 : s.left).toFixed(1) + ' / ' + s.right.toFixed(1)],
    ];
    rows.forEach(([label, value], k) => {
      const y = 73 + 34 * k;
      txt(l, y, label, w, sz);
      if (value === null) {
        cross(505, y - 19, 80, 20);
        return;
      }
      if (!combined && k < 7) {
        fill(187, y - 13, 214, 7, '#233648');
        fill(187, y - 13, 214 * Math.min(1, value / [2800, 100, 20, 32, 32, 75, 500][k]), 7, m);
      }
      txt(
        590,
        y,
        value,
        // Oil pressure: green 55 to 95 PSI, yellow 25 to 55 and 95 to 97, red below 25 and from 98.
        (k === 1 && (value < 25 || value > 97)) || (!k && value > 2700)
          ? r
          : k === 1 && (value < 55 || value > 95)
            ? '#ffda75'
            : m,
        sz,
        'right',
      );
    });
  }
  fill(0, 338, 608, 46, b);
  const { red, yellow } = alerts(s, i, g);
  const line = (list, y, color) => {
    let msg = list.join('  ·  ');
    txt(304, y, msg, color, Math.min(17, Math.floor(950 / msg.length)), 'center');
  };
  if (!red.length && !yellow.length) txt(304, 367, 'SYNTHETIC DATA', a, 18, 'center');
  if (red.length) line(red, yellow.length ? 355 : 366, r);
  if (yellow.length) line(yellow, red.length ? 377 : 366, '#ffda75');
}
