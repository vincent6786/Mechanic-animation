export const cases = {
  tach: { target: 2100, indication: 2400 },
  cycle: { target: 2100 },
  powerUp: { power: 0.75 },
  powerDown: { power: -0.7 },
  slow: { tas: 68 },
  fast: { tas: 150 },
  more: { target: 2700 },
  less: { target: 2100 },
  fine: { target: 2700, power: -1 },
  coarse: { target: 1900, power: 1 },
  loss: { fault: 'loss' },
  jam: { fault: 'jam', power: 0.75 },
};
// Propeller check of the run-up. The aircraft stands still, the throttle holds 2,000 RPM and the lever is at
// HIGH RPM, so the blades rest on the fine stop.
export const ground = { target: 2700, actual: 2000, pitch: 11, tas: 0, power: -347.5 / 525 };
// Lever position in RPM while the check is shown: back, wait for the drop, forward, wait. Three times.
export function runUp(seconds) {
  const s = Math.max(0, seconds - 2.4),
    cycle = Math.min(2, Math.floor(s / 8)),
    move = (start, length) => Math.max(0, Math.min(1, (s - cycle * 8 - start) / length));
  return Math.round((2700 - 1100 * (move(0, 1.5) - move(4.2, 1.2))) / 10) * 10;
}
// Follows the check. A cycle counts when RPM has fallen by 250 to 500 and has come back.
export class RunUp {
  cycles = 0;
  low = 2000;
  last = '';
  step(rpm) {
    this.low = Math.min(this.low, rpm);
    const fall = 2000 - this.low;
    if (rpm < 1985 || fall < 40) return;
    this.last = fall < 250 ? 'short' : fall > 500 ? 'deep' : 'good';
    if (this.last === 'good') this.cycles++;
    this.low = 2000;
  }
  text({ target, actual }, shown) {
    const fall = Math.round((2000 - actual) / 10) * 10,
      down = 'RPM is down ' + fall + '. ';
    if (target < 1990) {
      if (fall < 250)
        return (
          'The lever asks for less than 2,000 RPM. Oil goes to the hub and turns the blades coarser. ' +
          (fall > 0 ? down : '')
        );
      if (fall > 500) return down + 'That is more than 500. Push the lever fully forward.';
      return (
        down +
        'That is within 250 to 500. Check manifold pressure, RPM and oil pressure' +
        (shown ? '.' : ', then push the lever fully forward.')
      );
    }
    if (actual < 1985)
      return 'The lever is forward again. Oil leaves the hub, the blades turn finer and RPM comes back.';
    if (target < 2690)
      return 'No change yet. The lever still asks for more than 2,000 RPM, so the blades stay on the fine stop.';
    if (this.cycles >= 3)
      return 'Three cycles done and RPM is back at 2,000. Leave the lever at HIGH RPM. Next: throttle to idle, then 1,000 RPM.';
    const note = {
      short: 'That drop was below 250 and does not count. ',
      deep: 'That drop was above 500 and does not count. ',
    };
    return (
      (note[this.last] ?? 'The throttle holds 2,000 RPM. The blades rest on the fine stop. ') +
      (shown ? 'Watch the blue lever.' : 'Pull the blue lever back until RPM falls by 250 to 500.')
    );
  }
}
const questions = [
  [
    'Which RPM do you select for take-off, climb, cruise and landing?',
    'HIGH RPM for take-off: 2,700. The school sets 2,400 at 1,000 ft above the ground and uses 1,800 to 2,400 in cruise. Before landing the lever goes to HIGH RPM again. School procedures [UNVERIFIED — check p.87 to 94].',
  ],
  [
    'What do you do with the RPM lever in the run-up, and what do you look for?',
    'At 2,000 RPM the lever comes back until RPM has fallen by at most 500, then goes fully forward. Three times. School procedures [UNVERIFIED — check p.86]. RPM must fall and come back. Manifold pressure rises a little, oil pressure dips a little, and no oil may leak. It shows that the governor moves the blades and brings warm oil into the hub. The AFM wants a drop of at least 250 [UNVERIFIED — check p.4A-22].',
  ],
  [
    'Why does nothing happen during the first part of the lever travel in the run-up?',
    'With the lever forward the governor asks for 2,700 RPM. The throttle gives only 2,000, so the blades already rest on the fine stop. The governor acts once the lever asks for less than 2,000.',
  ],
  [
    'Engine oil pressure is lost in flight. What do the blades and the tachometer do?',
    'The return spring and the twisting force turn the blades toward fine pitch. RPM rises and can pass the 2,700 limit. Set RPM with the throttle, and follow the steps for low oil pressure. School procedures [UNVERIFIED — check p.10, 14]. This propeller does not feather.',
  ],
  [
    'Both cases show a constant RPM number. How can you tell what is happening?',
    'Compare Frozen RPM display with Pitch jam. A frozen indication can stay at 2,400 while shaft speed and pitch change. With pitch jammed and added power the blade angle stays constant while shaft RPM changes. These examples isolate one fault at a time.',
  ],
  [
    'If the control is moved toward lower RPM, why might you briefly see “Overspeed”?',
    'The requested speed drops first. The propeller is still turning at the old speed. The flyweights now overcome the reduced spring load, the valve rises and more oil moves the blades coarser.',
  ],

  [
    'What does the blue lever actually move?',
    'The linkage changes speeder spring preload. More preload requires more flyweight force for balance, so the selected RPM rises. The governor meters oil to achieve the new speed.',
  ],
  [
    'Power increases while selected RPM stays fixed. Trace the correction.',
    'RPM starts to rise. Flyweights move out and lift the pilot valve. Pump oil enters the hub through the crankshaft. The piston and yoke turn the blades coarser. Increased load brings RPM back down within the governing range.',
  ],
  [
    'Why might both snapshots show 21° while the oil flows in opposite directions?',
    'Pitch is a position. Oil flow changes that position. At the same angle, RPM above target calls for more pitch while RPM below target calls for less. Compare the two off-speed snapshots at the same target.',
  ],
  [
    'What keeps the piston still while the pump is turning?',
    'At balance the pilot valve blocks the hub port. Oil is held in the hub. Excess pump flow can recirculate through the pressure relief valve.',
  ],
  [
    'What happens if airspeed falls at fixed power and selected RPM?',
    'At first the local inflow angle decreases, increasing blade angle of attack at fixed pitch and RPM. In the normal range, load rises and RPM tends to fall. The governor releases oil for finer pitch. Try the slower climb case.',
  ],
  [
    'At the fine stop, why might the engine stay below selected RPM?',
    'The blades cannot turn any finer. If the available power cannot sustain the selected RPM at this load, the governor has no more pitch travel to reduce it. The valve can still call for finer pitch.',
  ],
  [
    'Why is a pressure loss different from a jam?',
    'With pressure lost and oil free to escape, spring force and centrifugal twisting moment drive this design toward fine pitch. With pitch locked the blade angle stays fixed. Either can leave actual RPM far from selected RPM.',
  ],
  [
    'Is an overspeed indication here an operating limit exceedance?',
    'It only indicates RPM above the governor setting. Determine operating limits from the approved AFM for the specific installation and phase of flight.',
  ],
  [
    'Why does the blade need twist?',
    'Outer sections travel faster around the disc. For the same forward speed their inflow angle is smaller. Less blade angle toward the tip can keep local angles of attack closer together.',
  ],
  [
    'How can a straight piston stroke turn three blades?',
    'A common yoke moves three offset pins. Each pin acts at a radius from the blade pitch axis. The resulting torque turns each root within its bearing.',
  ],
  [
    'Is blade angle the same as angle of attack?',
    'Blade angle uses the plane of rotation as its reference. Angle of attack uses local relative wind. Change true airspeed in Airflow and compare β, φ and their difference.',
  ],
  [
    'Which part senses airspeed or manifold pressure directly?',
    'Neither is the feedback signal in this mechanical governor. The flyweights respond to rotational speed. Airspeed and engine power disturb the balance through propeller load and shaft torque.',
  ],
];
export function oral($) {
  let i = 0;
  function draw() {
    $('number').textContent = 'ORAL PRACTICE   /   ' + (i + 1) + ' OF ' + questions.length;
    $('question').textContent = questions[i][0];
    $('answer').textContent = questions[i][1];
    $('answer').hidden = true;
    $('reveal').hidden = false;
    $('next').textContent = i === questions.length - 1 ? 'Start again' : 'Next question →';
  }
  $('quiz').onclick = () => {
    draw();
    $('oral').showModal();
  };
  $('reveal').onclick = () => {
    $('answer').hidden = false;
    $('reveal').hidden = true;
  };
  $('next').onclick = () => {
    i = (i + 1) % questions.length;
    draw();
  };
  $('exitQuiz').onclick = () => $('oral').close();
}
const deg = Math.PI / 180;
export function section(s, station) {
  const r = 0.00915 * station,
    mm = r * 1000;
  const table = [
    [318, 23],
    [411, 16],
    [533, 8],
    [686.25, 0],
    [796, -5],
    [871, -8],
  ];
  const k = table.findIndex(([x]) => x >= mm),
    [a, b] = table[k - 1],
    [c, d] = table[k];
  const beta = (s.pitch + b + ((d - b) * (mm - a)) / (c - a)) * deg;
  const u = (2 * Math.PI * r * s.actual) / 60,
    v = s.tas * 0.514444;
  const phi = Math.atan2(v, u);
  return { u, v, beta, phi, alpha: beta - phi };
}
export const history = [];
export function record(t, s) {
  if (history.length && history.at(-1).t > t) history.length = 0;
  if (!history.length || t - history.at(-1).t > 0.045) history.push({ t, ...s });
  while (history.length > 1 && history[1].t < t - 12) history.shift();
}
export function draw(el, view, s, t, station, w, h) {
  const ratio = Math.min(2, devicePixelRatio),
    c = el.getContext('2d');
  if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) {
    el.width = Math.round(w * ratio);
    el.height = Math.round(h * ratio);
  }
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.clearRect(0, 0, w, h);
  const small = w < 540 || h < 340,
    fs = small ? 11 : 14,
    mint = '#71e3cf',
    white = '#edf5fb',
    sky = '#8cb7ff',
    dim = '#adc6d8',
    gold = '#ffb052',
    grid = '#496073';
  function label(text, x, y, color = white, sz = fs, align = 'center') {
    c.fillStyle = color;
    c.font = '500 ' + sz + 'px Inter, sans-serif';
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(text, x, y);
  }
  function line(ax, ay, bx, by, color, thick = 1, dash = [], arrow = false) {
    c.strokeStyle = color;
    c.lineWidth = thick;
    c.setLineDash(dash);
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.stroke();
    c.setLineDash([]);
    if (arrow) {
      c.save();
      c.translate(bx, by);
      c.rotate(Math.atan2(by - ay, bx - ax));
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-10, 4);
      c.lineTo(-10, -4);
      c.fill();
      c.restore();
    }
  }
  if (view === 'trend') {
    const x = small ? 43 : 74,
      right = w - 24,
      top = small ? 65 : 96,
      bottom = h - (small ? 28 : 48),
      gap = small ? 36 : 60,
      dy = (bottom - top - gap) / 2;
    const xmap = (a) => right + ((a - t) * (right - x)) / 12;
    const charts = [
      [
        'RPM',
        1400,
        3000,
        400,
        [
          ['target', sky],
          ['actual', mint],
        ],
      ],
      ['Blade angle', 10, 30, 5, [['pitch', gold]]],
    ];
    charts.forEach(([title, lo, hi, step, curves], j) => {
      const y = top + j * (gap + dy),
        ymap = (a) => y + (dy * (hi - a)) / (hi - lo);
      label(title, x, y - fs * 1.3, white, fs, 'left');
      label(
        j ? 'Pitch   ' + s.pitch.toFixed(1) + '°' : 'Actual   ' + Math.round(s.actual),
        right,
        y - fs * 1.3,
        j ? gold : mint,
        fs,
        'right',
      );
      if (!j) label('Selected   ' + Math.round(s.target), right - fs * 7.5, y - fs * 1.3, sky, fs, 'right');
      for (let v = lo; v <= hi; v += step * (dy < 85 ? 2 : 1)) {
        line(x, ymap(v), right, ymap(v), grid);
        label(v + (j ? '°' : ''), x - 6, ymap(v), dim, fs - 1, 'right');
      }
      for (let i = 0; i <= 12; i += 3) {
        const xx = xmap(t - i);
        line(xx, y, xx, y + dy, grid, 1, [2, 4]);
        if (j) label(i ? '−' + i + ' s' : 'Now', xx, y + dy + 17, dim, fs - 1);
      }
      if (!j) {
        line(x, ymap(2700), right, ymap(2700), '#f0626b', 1.5, [6, 4]);
        label('Limit 2,700', x + 6, ymap(2700) - 9, '#ff8f96', fs - 2, 'left');
      }
      for (const [key, color] of curves) {
        c.save();
        c.beginPath();
        c.rect(x, y - 2, right - x + 2, dy + 4);
        c.clip();
        c.beginPath();
        for (const p of [...history, { ...s, t }]) c.lineTo(xmap(p.t), ymap(p[key]));
        c.strokeStyle = color;
        c.lineWidth = key === 'target' ? 2 : 2.6;
        c.stroke();
        c.restore();
        c.fillStyle = color;
        c.beginPath();
        c.arc(right, ymap(Math.max(lo, Math.min(hi, s[key]))), 3.8, 0, 7);
        c.fill();
      }
    });
    return;
  }
  const { u, v, beta, phi, alpha } = section(s, station),
    fmt = (a) => (a / deg).toFixed(1) + '°';
  const top = small ? 52 : 86,
    base = h - (small ? 51 : 85),
    height = base - top;
  const scale = Math.min((w * 0.63) / u, (height * 0.57) / v),
    dx = scale * u,
    dy = scale * v;
  const cx = w * 0.5,
    cy = top + height * 0.53,
    x = cx + dx / 2,
    y = cy - dy / 2;
  const L = Math.min(w * 0.41, height * 0.72);
  line(cx - w * 0.3, cy, cx + w * 0.41, cy, dim, 1, [5, 5]);
  c.save();
  c.translate(cx, cy);
  c.rotate(-beta);
  c.fillStyle = '#dbe8f2';
  c.beginPath();
  c.moveTo(-L * 0.68, 0);
  c.bezierCurveTo(L * 0.43, -L * 0.22, L * 0.65, -L * 0.15, L * 0.66, -0.02 * L);
  c.bezierCurveTo(L * 0.66, 0.083 * L, L * 0.33, 0.065 * L, -0.68 * L, 0);
  c.fill();
  line(-L * 0.69, 0, L * 0.66, 0, '#23394b', 1.4);
  line(0.66 * L, 0, 0.88 * L, 0, gold, 3);
  c.restore();
  line(x, y, x - dx, y, sky, 2, [], true);
  line(x - dx, y, x - dx, y + dy, sky, 2, [], true);
  line(x, y, x - dx, y + dy, mint, 2.5, [], true);
  label('Tangential   ' + u.toFixed(1) + ' m/s', cx, y - 14, sky);
  label('Axial', x - dx - 7, cy - 9, sky, fs - 1, 'right');
  label(v.toFixed(1) + (small ? '' : ' m/s'), x - dx - 7, cy + 7, sky, fs - 1, 'right');
  label('Relative wind', cx - dx * 0.35, y + dy + 15, mint);
  label('Disc', w * 0.92, cy + 11, dim, fs - 1);
  const ny = h - (small ? 36 : 61);
  [
    ['Pitch β', beta, gold],
    ['Inflow φ', phi, mint],
    ['AoA α', alpha, white],
  ].forEach(([name, a, col], i) =>
    label(name + '  ' + fmt(a), (w * (i + 0.5)) / 3, ny, col, small ? 11 : 17),
  );
  label(
    small
      ? 'Geometric only  ·  No induced flow'
      : 'α = β − φ     /     Local section, illustrative twist and zero induced flow',
    cx,
    h - (small ? 14 : 30),
    dim,
    fs - 1,
  );
}
