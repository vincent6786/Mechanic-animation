let c;
const mint = '#79f2cd',
  white = '#f7fcff',
  gray = '#acbfd4',
  amber = '#ffcd71';
function rect(x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function line(x, y, a, b, col = white, l = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.lineWidth = l;
  c.strokeStyle = col;
  c.stroke();
}
function text(s, x, y, f = 13, col = white, align = 'center') {
  c.font = '500 ' + f + 'px Plex,monospace';
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = col;
  c.fillText(s, x, y);
}
function disk(x, y, r, color) {
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.fillStyle = color;
  c.fill();
}
function canvas(id) {
  c = document.getElementById(id).getContext('2d');
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, 600, 300);
}
function tape(x, w, n, inc, px, left, fail, invalid) {
  c.save();
  c.beginPath();
  c.rect(x, 12, w, 216);
  c.clip();
  rect(x, 12, w, 216, '#061422be');
  if (left && !fail && !invalid)
    for (const [lo, hi, col, thick] of [
      [20, 53, '#ff4343', 6],
      [53, 58, '#ffcf00', 6],
      [58, 129, '#40dc62', 6],
      [129, 178, '#ffcf00', 6],
      [178, 400, '#ff4343', 6],
      [58, 91, '#fff', 3],
    ])
      rect(x + w - thick, 120 + ((n - hi) * px) / inc, thick, ((hi - lo) * px) / inc, col);
  if (!fail && !invalid)
    for (let j = Math.floor(n / inc) - 16; j <= Math.floor(n / inc) + 16; j++) {
      if (j < 0) continue;
      let y = 120 + (n / inc - j) * px,
        big = j % 5 === 0;
      const e = left ? x + w : x;
      line(e, y, e + (left ? -1 : 1) * (big ? 15 : 8), y, white, 1.5);
      if (big) text(j * inc, x + w / 2 + (left ? -5 : 7), y, 16);
    }
  rect(x, 103, w, 34, white);
  rect(x + 2, 105, w - 4, 30, '#03080d');
  text(fail || invalid ? '—' : Math.round(n), x + w / 2, 120, 23, invalid ? amber : white);
  if (fail) {
    line(x, 12, x + w, 228, '#ff4343', 5);
    line(x, 228, x + w, 12, '#ff4343', 5);
  }
  c.restore();
}
function analog(x, speed, n, invalid) {
  c.save();
  c.translate(x, 98);
  disk(0, 0, 96, '#35495a');
  disk(0, 0, 93, '#0a1017');
  disk(0, 0, 87, '#82909b');
  disk(0, 0, 85, '#111820');
  // Marks of the standby indicator in the flight manual. The tape of the PFD has other lower limits.
  if (speed)
    for (const [lo, hi, r, wide, col] of [
      [52, 129, 82.5, 5, '#40dc62'],
      [129, 178, 82.5, 5, '#ffcf00'],
      [49, 91, 77.5, 3.5, '#fff'],
      [177, 179, 78, 14, '#ff4343'],
    ]) {
      const at = (v) => ((v * 1.45 - 235) * Math.PI) / 180;
      c.beginPath();
      c.arc(0, 0, r, at(lo), at(hi));
      c.lineWidth = wide;
      c.strokeStyle = col;
      c.stroke();
    }
  for (let i = 0; i < (speed ? 101 : 50); i++) {
    const a = speed ? -145 + i * 2.9 : i * 7.2;
    c.save();
    c.rotate((a * Math.PI) / 180);
    line(0, -81, 0, i % 5 ? -76 : -70, white, i % 5 ? 1 : 2);
    c.restore();
    if (i % (speed ? 10 : 5) === 0)
      text(
        speed ? i * 2 : i / 5,
        60 * Math.sin((a * Math.PI) / 180),
        -60 * Math.cos((a * Math.PI) / 180),
        12,
      );
  }
  text(speed ? 'KNOTS' : 'ALT · FT', 0, -30, 11, gray);
  function needle(deg, len, width, col) {
    c.save();
    c.rotate((deg * Math.PI) / 180);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, -len);
    c.lineTo(width, -len + 12);
    c.lineTo(width, 10);
    c.lineTo(-width, 10);
    c.lineTo(-width, -len + 12);
    c.closePath();
    c.fill();
    c.restore();
  }
  if (speed) needle(-145 + Math.min(n, 200) * 1.45, 77, 2.4, white);
  else {
    needle(n * 0.036, 44, 4, amber);
    needle(n * 0.36, 77, 2.3, white);
  }
  disk(0, 0, 6, '#5c7385');
  disk(0, 0, 3, '#101923');
  // Bezel shine and the reflection on the glass.
  const rim = c.createLinearGradient(-70, -70, 70, 70);
  rim.addColorStop(0, '#d5e2ec');
  rim.addColorStop(0.45, '#33414d');
  rim.addColorStop(1, '#8495a3');
  c.beginPath();
  c.arc(0, 0, 90, 0, 2 * Math.PI);
  c.lineWidth = 6;
  c.strokeStyle = rim;
  c.stroke();
  const glass = c.createLinearGradient(0, -85, 0, 0);
  glass.addColorStop(0, '#ffffff38');
  glass.addColorStop(1, '#ffffff00');
  c.beginPath();
  c.ellipse(-8, -42, 68, 38, -0.25, 0, 2 * Math.PI);
  c.fillStyle = glass;
  c.fill();
  c.restore();
}
export function draw(s, q, alert) {
  canvas('pfd');
  rect(0, 0, 600, 270, '#040912');
  c.save();
  c.beginPath();
  c.rect(9, 12, 582, 216);
  c.clip();
  const y = 120 + s.dir * 20;
  const sky = c.createLinearGradient(0, 0, 0, y);
  sky.addColorStop(0, '#1152a3');
  sky.addColorStop(1, '#58a8df');
  rect(9, 12, 582, y, sky);
  rect(9, y, 582, 228, '#835331');
  line(9, y, 591, y, white, 2);
  for (let j = -4; j <= 4; j++)
    if (j) {
      let w = j % 2 ? 22 : 42,
        yy = y - j * 20;
      line(268 - w, yy, 268 + w, yy);
      if (j % 2 === 0) text(Math.abs(j * 5), 268 + w + 14, yy, 12);
    }
  for (let a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) {
    c.save();
    c.translate(268, 120);
    c.rotate((a * Math.PI) / 180);
    line(0, -99, 0, a % 30 ? -91 : -85, white, 2);
    c.restore();
  }
  for (let d of [-1, 1]) {
    line(268 + d * 90, 120, 268 + d * 42, 120, '#15181c', 9);
    line(268 + d * 90, 120, 268 + d * 42, 120, '#ffdf33', 5);
    line(268 + d * 42, 118, 268 + d * 42, 134, '#ffdf33', 5);
  }
  disk(268, 120, 5, '#ffd93b');
  c.restore();
  tape(15, 83, q.ias, 2, 10, true, q.adc, q.q < -0.0001 || q.ias > 200);
  tape(427, 93, q.altitude, 20, 10, false, q.adc, false);
  rect(526, 12, 60, 216, '#071526cb');
  for (let i = -2; i <= 2; i++) {
    line(526, 120 - i * 44, 535, 120 - i * 44);
    text(Math.abs(i), 552, 120 - i * 44, 12);
  }
  if (q.adc) {
    line(526, 12, 586, 228, '#ff4343', 4);
    line(526, 228, 586, 12, '#ff4343', 4);
  } else {
    let p = 120 - s.vsi * 0.044;
    rect(526, p - 11, 60, 22, '#050b12');
    text(Math.round(s.vsi / 10) * 10, 556, p, 14, mint);
  }
  if (alert) {
    rect(340, 202, 82, 20, '#050b12');
    text(alert, 381, 212, 12, '#ffdf33');
  }
  text('IAS · KT', 56, 249, 14, gray);
  text('29.92 IN', 268, 249, 15, '#74d5ff');
  text('ALT · FT', 472, 249, 14, gray);
  text('FPM', 556, 249, 14, gray);
  canvas('dials');
  analog(135, true, q.ias);
  analog(465, false, q.altitude);
  text('AIRSPEED', 300, 48, 12, gray);
  text(q.q < -0.0001 ? 'LOW STOP' : q.ias > 200 ? '>200 KT' : Math.round(q.ias) + ' KT', 300, 71, 17, white);
  line(256, 98, 344, 98, '#3f5366');
  text('ALTITUDE', 300, 126, 12, gray);
  text(Math.round(q.altitude) + ' FT', 300, 149, 17, white);
}
