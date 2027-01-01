// The two G1000 screens as drawings, for every page that shows the panel. The layout follows the real
// displays. Flight data are a fixed example. Engine and electrical values come from the simulation.
// j: 0 left screen (PFD), 1 right screen (MFD). s, i, g: state, inputs and indications of the simulator.
import { alerts } from './monitor.js';

export const SCREEN = [608, 456];
const [W, H] = SCREEN;
const white = '#f2f6fa',
  cyan = '#5fe0ff',
  green = '#35d07c',
  yellow = '#ffdf4d',
  red = '#ff4d43',
  magenta = '#ff62e3',
  bar = '#05080c';
const STRIP = 142; // width of the engine strip
// In the order of the real display. Name, reading, scale from and to, colored ranges [from, to, color]. Ranges as in public/numbers.js.
const gauges = (s, g) => [
  ['FFLOW GPH', g.ff, 0, 20, [[1, 20, green]], 1],
  ['FUEL PRES PSI', g.fuel, 0, 40, [[0, 14, red], [14, 35, green], [35, 40, red]], 1],
  ['CHT °F', s.temperatures && Math.max(...s.temperatures.map((t) => t.cht)), 60, 560, [[150, 475, green], [475, 500, yellow], [500, 560, red]], 0],
  ['OIL TEMP °F', s.oilTemp, 100, 260, [[149, 230, green], [230, 245, yellow], [245, 260, red]], 0],
  ['OIL PRES PSI', g.oil, 0, 110, [[0, 25, red], [25, 55, yellow], [55, 95, green], [95, 98, yellow], [98, 110, red]], 0],
  ['AMPS', g.amps, 0, 80, [[2, 75, green], [75, 80, yellow]], 0],
  ['VOLTS', g.volts, 18, 34, [[18, 24.1, red], [24.1, 25.1, yellow], [25.1, 30, green], [30, 32, yellow], [32, 34, red]], 1],
];

export function glass(canvas, j, s, i, g) {
  const x = canvas.getContext('2d');
  x.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  const fill = (u, v, c, d, f) => {
    x.fillStyle = f;
    x.fillRect(u, v, c, d);
  };
  const line = (points, color = white, width = 2) => {
    x.beginPath();
    points.forEach(([u, v], k) => (k ? x.lineTo(u, v) : x.moveTo(u, v)));
    x.strokeStyle = color;
    x.lineWidth = width;
    x.stroke();
  };
  const shape = (points, color, edge) => {
    x.beginPath();
    points.forEach(([u, v]) => x.lineTo(u, v));
    x.closePath();
    x.fillStyle = color;
    x.fill();
    if (!edge) return;
    x.strokeStyle = edge;
    x.lineWidth = 1;
    x.stroke();
  };
  const arc = (u, v, r, from, to, color = white, width = 2) => {
    x.beginPath();
    x.arc(u, v, r, from, to);
    x.strokeStyle = color;
    x.lineWidth = width;
    x.stroke();
  };
  const txt = (u, v, t, f = white, z = 13, align = 'left') => {
    x.font = '600 ' + z + 'px Arial, Helvetica, sans-serif';
    x.fillStyle = f;
    x.textAlign = align;
    x.fillText(t, u, v);
  };
  // A failed source shows a red cross over its field.
  const cross = (u, v, w, h) => {
    line([[u, v], [u + w, v + h]], red, 4);
    line([[u + w, v], [u, v + h]], red, 4);
  };
  const inside = (u, v, w, h, draw) => {
    x.save();
    x.beginPath();
    x.rect(u, v, w, h);
    x.clip();
    draw();
    x.restore();
  };

  fill(0, 0, W, H, bar);
  if (!(j ? i.mfd : i.pfd)) return;
  const combined = i.rev || s.backup;
  const left = j || combined ? STRIP : 0;
  if (!j || combined) flight(left, W - left);
  else chart(left, W - left);
  if (left) strip();

  // Top bar with the radios. Bottom bar with the names of the softkeys.
  fill(0, 0, W, 31, bar);
  line([[0, 31], [W, 31]], '#6e7a86', 1);
  const mid = W / 2;
  txt(6, 13, 'NAV1', white, 11);
  txt(6, 27, 'NAV2', white, 11);
  txt(W - 6, 13, 'COM1', white, 11, 'right');
  txt(W - 6, 27, 'COM2', white, 11, 'right');
  [[13, '113.00', '112.40'], [27, '110.30', '114.70']].forEach(([v, a, b], k) => {
    txt(44, v, a, k ? white : cyan, 12);
    txt(94, v, b, k ? white : green, 12);
    txt(W - 44, v, k ? '118.10' : '121.90', k ? white : cyan, 12, 'right');
    txt(W - 94, v, k ? '119.70' : '118.30', k ? white : green, 12, 'right');
  });
  txt(mid, 13, combined ? 'REVERSIONARY' : j ? 'MAP · NAVIGATION MAP' : 'PRIMARY FLIGHT', cyan, 12, 'center');
  txt(mid, 27, 'STUDY EXAMPLE', white, 11, 'center');
  fill(0, H - 18, W, 18, bar);
  line([[0, H - 18], [W, H - 18]], '#6e7a86', 1);
  const keys = j && !combined ? ['ENGINE', '', 'MAP', '', '', '', '', '', '', 'DCLTR', 'SHW CHRT', ''] : ['', 'INSET', '', 'PFD', 'OBS', 'CDI', 'ADF', 'XPDR', 'IDENT', 'TMR/REF', 'NRST', 'ALERTS'];
  keys.forEach((name, k) => {
    if (k) line([[(k * W) / 12, H - 18], [(k * W) / 12, H]], '#4d5863', 1);
    txt(((k + 0.5) * W) / 12, H - 5, name, white, name.length > 6 ? 8.5 : 10, 'center');
  });

  function flight(x0, w) {
    const cx = x0 + w * 0.475,
      top = 31,
      horizon = 164,
      base = H - 18;
    inside(x0, top, w, base - top, () => {
      if (s.ahrs) {
        fill(x0, top, w, base - top, '#0a0e13');
        cross(cx - 84, top + 32, 168, 200);
        txt(cx, 172, 'AHRS FAILURE', yellow, 17, 'center');
        txt(cx, 190, 'no attitude, no heading', yellow, 11, 'center');
      } else {
        const sky = x.createLinearGradient(0, top, 0, horizon);
        sky.addColorStop(0, '#0f4fae');
        sky.addColorStop(1, '#6fb4f2');
        fill(x0, top, w, horizon - top, sky);
        const ground = x.createLinearGradient(0, horizon, 0, base);
        ground.addColorStop(0, '#8a6032');
        ground.addColorStop(0.4, '#5a3d20');
        ground.addColorStop(1, '#382614');
        fill(x0, horizon, w, base - horizon, ground);
        line([[x0, horizon], [x0 + w, horizon]], white, 1.6);
        for (const k of [-4, -3, -2, -1, 1, 2, 3, 4]) {
          const v = horizon - 15 * k,
            half = k % 2 ? 14 : 30;
          line([[cx - half, v], [cx + half, v]], white, 1.4);
          if (k % 2) continue;
          txt(cx - 34, v + 4, Math.abs(k * 5), white, 10, 'right');
          txt(cx + 34, v + 4, Math.abs(k * 5), white, 10);
        }
        // Bank scale and slip mark.
        arc(cx, horizon, 104, (-150 * Math.PI) / 180, (-30 * Math.PI) / 180, white, 1.6);
        for (const a of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) {
          const t = ((a - 90) * Math.PI) / 180,
            r = Math.abs(a) % 30 ? 110 : 115;
          line([[cx + 104 * Math.cos(t), horizon + 104 * Math.sin(t)], [cx + r * Math.cos(t), horizon + r * Math.sin(t)]], white, 1.6);
        }
        shape([[cx, horizon - 104], [cx - 7, horizon - 116], [cx + 7, horizon - 116]], white);
        shape([[cx, horizon - 103], [cx - 7, horizon - 92], [cx + 7, horizon - 92]], white);
        fill(cx - 8, horizon - 90, 16, 3, white);
        // Aircraft symbol.
        shape([[cx, horizon], [cx - 46, horizon + 19], [cx - 26, horizon + 19]], yellow, '#46360a');
        shape([[cx, horizon], [cx + 46, horizon + 19], [cx + 26, horizon + 19]], yellow, '#46360a');
        fill(cx - 92, horizon - 2.5, 28, 5, yellow);
        fill(cx + 64, horizon - 2.5, 28, 5, yellow);
      }
      const speed = s.flight ? 100 : 0,
        height = s.flight ? 3500 : 100;
      // Airspeed on the left, height on the right. Both come from the air data computer.
      const a0 = cx - 176,
        b0 = cx + 116;
      for (const [u, name] of [[a0, 'AIRSPEED FAIL'], [b0, 'ALTITUDE FAIL']]) {
        fill(u, 62, 60, 204, s.adc ? '#0a0e13' : '#0c1826a6');
        if (!s.adc) continue;
        cross(u + 4, 66, 52, 196);
        name.split(' ').forEach((t, k) => txt(u + 30, 160 + 13 * k, t, yellow, 10, 'center'));
      }
      if (!s.adc) {
        inside(a0, 62, 60, 204, () => {
          const at = (v) => horizon - (v - speed) * 2.6;
          for (const [lo, hi, c, inner] of [[20, 53, red, 0], [53, 58, yellow, 0], [58, 129, green, 0], [129, 178, yellow, 0], [178, 230, red, 0], [58, 91, white, 1]])
            fill(a0 + (inner ? 51 : 55), at(hi), inner ? 4 : 5, at(lo) - at(hi), c);
          for (let v = Math.max(20, speed - 50); v <= speed + 50; v += 10) {
            line([[a0 + 42, at(v)], [a0 + 51, at(v)]], white, 1.4);
            if (v % 20 === 0) txt(a0 + 38, at(v) + 5, v, white, 14, 'right');
          }
        });
        inside(b0, 62, 60, 204, () => {
          for (let v = height - 400; v <= height + 400; v += 100) {
            const y = horizon - (v - height) * 0.32;
            line([[b0, y], [b0 + 8, y]], white, 1.4);
            txt(b0 + 55, y + 5, v, white, 13, 'right');
          }
        });
        shape([[a0 + 50, horizon], [a0 + 42, horizon - 8], [a0 + 42, horizon - 15], [a0 + 4, horizon - 15], [a0 + 4, horizon + 15], [a0 + 42, horizon + 15], [a0 + 42, horizon + 8]], '#000', white);
        txt(a0 + 38, horizon + 7, speed || '---', white, 19, 'right');
        shape([[b0 + 4, horizon], [b0 + 11, horizon - 8], [b0 + 11, horizon - 15], [b0 + 58, horizon - 15], [b0 + 58, horizon + 15], [b0 + 11, horizon + 15], [b0 + 11, horizon + 8]], '#000', white);
        txt(b0 + 55, horizon + 7, height, white, 18, 'right');
        fill(b0, 266, 60, 17, '#000');
        txt(b0 + 30, 279, '29.92 IN', cyan, 12, 'center');
        // Vertical speed.
        shape([[b0 + 60, 78], [b0 + 76, 78], [b0 + 76, horizon - 14], [b0 + 64, horizon], [b0 + 76, horizon + 14], [b0 + 76, 250], [b0 + 60, 250]], '#0c1826a6');
        for (const k of [-2, -1, 1, 2]) {
          line([[b0 + 60, horizon - 40 * k], [b0 + 66, horizon - 40 * k]], white, 1.4);
          txt(b0 + 68, horizon - 40 * k + 4, Math.abs(k), white, 10);
        }
      }
      fill(a0, 266, 60, 17, '#000');
      txt(a0 + 30, 279, 'TAS ' + (s.adc ? '---' : (s.flight ? 105 : 0) + ' KT'), white, 11, 'center');
      // Heading and course.
      const r = 74,
        cy = 354;
      x.beginPath();
      x.arc(cx, cy, r, 0, 2 * Math.PI);
      x.fillStyle = '#0c1826b8';
      x.fill();
      if (s.ahrs) {
        arc(cx, cy, r, 0, 2 * Math.PI, '#6e7a86', 1);
        cross(cx - 40, cy - 40, 80, 80);
        txt(cx, cy - r - 6, 'HDG', yellow, 14, 'center');
      } else {
        const heading = 220;
        for (let a = 0; a < 360; a += 10) {
          const t = ((a - heading - 90) * Math.PI) / 180,
            c = Math.cos(t),
            n = Math.sin(t),
            q = r - (a % 30 ? 6 : 10);
          line([[cx + r * c, cy + r * n], [cx + q * c, cy + q * n]], white, 1.4);
          if (a % 30) continue;
          x.save();
          x.translate(cx + (r - 18) * c, cy + (r - 18) * n);
          x.rotate(t + Math.PI / 2);
          txt(0, 4, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[a] ?? a / 10, white, 12, 'center');
          x.restore();
        }
        line([[cx, cy - 50], [cx, cy - 22]], magenta, 3.5);
        line([[cx, cy + 22], [cx, cy + 50]], magenta, 3.5);
        line([[cx, cy - 18], [cx, cy + 18]], magenta, 3.5);
        shape([[cx, cy - 60], [cx - 7, cy - 48], [cx + 7, cy - 48]], magenta);
        for (const k of [-2, -1, 1, 2]) arc(cx + 14 * k, cy, 2.5, 0, 2 * Math.PI, white, 1.2);
        txt(cx + 6, cy - 26, 'GPS', magenta, 10);
        shape([[cx, cy - 8], [cx - 9, cy + 4], [cx, cy + 1], [cx + 9, cy + 4]], white);
        shape([[cx, cy - r], [cx - 6, cy - r - 8], [cx + 6, cy - r - 8]], white);
        fill(cx - 22, cy - r - 26, 44, 18, '#000');
        txt(cx, cy - r - 12, heading + '°', white, 15, 'center');
      }
      messages(cx + r + 14, 300, x0 + w - cx - r - 20);
    });
  }
  // Alert window. Red warnings first, then yellow cautions.
  function messages(u, v, w) {
    const { red: warnings, yellow: cautions } = alerts(s, i, g);
    const list = [...warnings.map((t) => [t, red]), ...cautions.map((t) => [t, yellow])];
    if (!list.length) return;
    const step = Math.min(18, 126 / list.length),
      size = Math.min(14, step - 3);
    fill(u, v, w, list.length * step + 8, '#000000d9');
    x.strokeStyle = '#8895a1';
    x.lineWidth = 1;
    x.strokeRect(u, v, w, list.length * step + 8);
    list.forEach(([t, color], k) => txt(u + 7, v + step * (k + 1), t, color, size));
  }
  function strip() {
    fill(0, 31, STRIP, H - 49, bar);
    line([[STRIP, 31], [STRIP, H - 18]], '#6e7a86', 1);
    // Manifold pressure and speed as round gauges.
    const dial = (v, name, value, lo, hi, bands, digits) => {
      const at = (n) => Math.PI * (0.85 + (1.3 * (Math.max(lo, Math.min(hi, n)) - lo)) / (hi - lo));
      for (const [a, b, c] of bands) arc(58, v, 33, at(a), at(b), c, 5);
      arc(58, v, 36, at(lo), at(hi), white, 1);
      const t = at(value);
      shape([[58 + 32 * Math.cos(t), v + 32 * Math.sin(t)], [58 + 5 * Math.cos(t + 1.57), v + 5 * Math.sin(t + 1.57)], [58 + 5 * Math.cos(t - 1.57), v + 5 * Math.sin(t - 1.57)]], white);
      txt(136, v - 14, name, white, 11, 'right');
      txt(136, v + 20, digits ? value.toFixed(digits) : Math.round(value), white, 18, 'right');
    };
    dial(78, 'MAN IN', s.manifold ?? 29.9, 13, 30, [[13, 30, green]], 1);
    dial(142, 'RPM', s.rpm, 0, 3000, [[500, 2700, green], [2700, 3000, red]], 0);
    gauges(s, g).forEach(([name, value, lo, hi, bands, digits], k) => {
      const y = 180 + 29 * k,
        at = (n) => 8 + (126 * (Math.max(lo, Math.min(hi, n)) - lo)) / (hi - lo);
      txt(7, y, name, white, 11);
      if (value === undefined) return;
      if (value === null) {
        cross(92, y - 10, 42, 22);
        return;
      }
      const band = bands.find(([a, b]) => value >= a && value <= b);
      txt(135, y, value.toFixed(digits), band && band[2] !== green ? band[2] : white, 13, 'right');
      fill(8, y + 9, 126, 1.2, white);
      for (const [a, b, c] of bands) fill(at(a), y + 6, at(b) - at(a), 4, c);
      const t = at(value);
      shape([[t, y + 12], [t - 5, y + 4], [t + 5, y + 4]], white, '#000');
    });
    txt(7, 385, 'FUEL QTY GAL', white, 11);
    for (const [k, amount] of [s.empty ? 0 : s.left, s.right].entries()) {
      const y = 399 + 19 * k,
        part = Math.min(1, amount / 20);
      txt(7, y + 4, k ? 'R' : 'L', white, 12);
      fill(20, y, 76, 1.2, white);
      fill(20, y - 4, 76, 4, green);
      fill(20, y - 4, 4, 4, red);
      shape([[20 + 76 * part, y + 3], [15 + 76 * part, y - 6], [25 + 76 * part, y - 6]], white, '#000');
      txt(135, y + 4, amount.toFixed(1), amount < 3 ? yellow : white, 13, 'right');
    }
  }
  // An invented landscape. It is not a chart of a real place.
  function chart(x0, w) {
    const cx = x0 + w / 2,
      cy = 262;
    inside(x0, 31, w, H - 49, () => {
      fill(x0, 31, w, H - 49, '#2f6b3c');
      const land = (points, color) => {
        x.beginPath();
        x.moveTo(...points[0]);
        for (let k = 1; k < points.length; k++) {
          const [a, b] = points[k],
            [c, d] = points[(k + 1) % points.length];
          x.quadraticCurveTo(a, b, (a + c) / 2, (b + d) / 2);
        }
        x.fillStyle = color;
        x.fill();
      };
      land([[x0 - 20, 20], [x0 + 60, 30], [x0 + 96, 120], [x0 + 40, 210], [x0 + 72, 300], [x0 + 20, 380], [x0 - 30, 450]], '#1d4f8f');
      land([[W - 170, 30], [W - 60, 60], [W + 30, 40], [W + 40, 330], [W - 60, 300], [W - 130, 190]], '#6d7f3d');
      land([[W - 110, 60], [W - 30, 90], [W + 30, 80], [W + 30, 260], [W - 50, 240], [W - 80, 150]], '#8d7a43');
      line([[x0, 372], [x0 + 130, 330], [x0 + 260, 350], [W, 300]], '#c8c8b4', 1.4);
      line([[cx - 60, H], [cx - 20, 330], [cx + 70, 180], [cx + 50, 31]], '#3f7fc0', 2);
      // Route, range ring and own aircraft.
      line([[cx, cy], [cx + 40, 120], [cx + 118, 31]], magenta, 3.5);
      line([[cx, cy], [cx - 26, H]], white, 1.6);
      shape([[cx + 40, 113], [cx + 47, 124], [cx + 33, 124]], cyan, '#000');
      txt(cx + 52, 124, 'WPT 2', white, 11);
      arc(cx, cy, 104, 0, 2 * Math.PI, white, 1.4);
      for (let a = 0; a < 360; a += 30) {
        const t = (a * Math.PI) / 180;
        line([[cx + 104 * Math.cos(t), cy + 104 * Math.sin(t)], [cx + 97 * Math.cos(t), cy + 97 * Math.sin(t)]], white, 1.4);
      }
      shape([[cx, cy - 15], [cx + 4, cy - 4], [cx + 17, cy + 3], [cx + 17, cy + 7], [cx + 4, cy + 4], [cx + 3, cy + 11], [cx + 8, cy + 15], [cx - 8, cy + 15], [cx - 3, cy + 11], [cx - 4, cy + 4], [cx - 17, cy + 7], [cx - 17, cy + 3], [cx - 4, cy - 4]], white, '#000');
      fill(W - 78, 38, 70, 17, '#000000b0');
      txt(W - 43, 51, 'TRACK UP', white, 11, 'center');
      fill(W - 58, H - 42, 50, 17, '#000000b0');
      txt(W - 33, H - 29, '10 NM', white, 11, 'center');
    });
  }
}
// The picture on pages without a simulation: cruise, everything works.
export function example(canvas, j) {
  const working = { pfd: true, mfd: true, pressure: true, gen: true };
  const cruise = { flight: true, pitot: true, rpm: 2400, manifold: 22, left: 15, right: 14, oilTemp: 185, temperatures: [{ cht: 348 }] };
  glass(canvas, j, cruise, working, { oil: 78, ff: 9.4, fuel: 25, volts: 28.1, amps: 14 });
}
