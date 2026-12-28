import { temperature, available, numbers, alerts } from './monitor.js';
const $ = (id) => document.getElementById(id);
const inks = ['#70ecce', '#eeb76b', '#9fb2ff', '#ec94c2'];
const text = (el, t) => {
  if (el.textContent !== String(t)) el.textContent = t;
};
export function setupPanel() {
  $('monitor').innerHTML =
    `
 <section class="traceWrap"><div class="traceControls"><div class="trendGroup">
  <button id="egtChoice" aria-pressed="true" title="Exhaust gas temperature">EGT</button>
  <button id="chtChoice" aria-pressed="false" title="Cylinder head temperature">CHT</button></div>
  <small id="traceLabel"></small><button id="lean" aria-pressed="false">Lean assist</button></div>
  <div class="traceGrid"><canvas aria-label="Temperature history in degrees Fahrenheit, last 20 simulation seconds" id="plot"></canvas>
  <div id="chartCells"><div><span>CYL</span><span>EGT °F</span><span>CHT °F</span></div>` +
    numbers
      .map(
        (n, k) =>
          `<button data-cyl="${n}" style="--ink:${inks[k]}"><span>${n}</span><span></span><span></span></button>`,
      )
      .join('') +
    `</div></div>
  <div id="thermalNote"></div></section>
  <div class="traceStats">` +
    ['MAN · inHg', 'OIL · °F', 'RPM', 'FF · GPH']
      .map((k) => '<div><small>' + k + '</small><b></b></div>')
      .join('') +
    `</div>
  <div id="monitorBlank" hidden>Display power unavailable</div>`;
}
let variable = 'egt';
export function setVariable(k) {
  variable = k;
  for (const choice of ['egt', 'cht']) $(choice + 'Choice').setAttribute('aria-pressed', k === choice);
}

export function plot(canvas, s, choice, number) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (w < 60 || h < 50) return;
  const ratio = Math.min(2, devicePixelRatio);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const pts = s.history,
    values = pts.flatMap((p) => p.values.map((v) => v?.[choice])).filter((v) => Number.isFinite(v));
  const gap = choice === 'egt' ? 100 : 25;
  const lo = Math.max(
    0,
    Math.floor((Math.min(...values, choice === 'egt' ? 1250 : 275) - gap * 0.4) / gap) * gap,
  );
  const hi =
    Math.ceil(
      (Math.max(...values, ...(choice === 'egt' && s.lean ? s.lean.max : []), choice === 'egt' ? 1450 : 375) +
        gap * 0.4) /
        gap,
    ) * gap;
  const x = (t) => 34 + (w - 52) * (1 + (t - s.time) / 20);
  const y = (t) => 10 + (h - 32) * (1 - (t - lo) / (hi - lo));
  ctx.font = '10px Plex, monospace';
  ctx.textAlign = 'right';
  ctx.lineWidth = 1;
  const line = (x1, y1, x2, y2) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  ctx.strokeStyle = '#254158';
  ctx.fillStyle = '#9fbbd0';
  const ticks = h > 136 ? 4 : 2;
  for (let k = 0; k <= ticks; k++) {
    const v = Math.round(lo + ((hi - lo) * k) / ticks);
    line(34, y(v), w - 15, y(v));
    ctx.fillText(v, 29, y(v) + 3);
  }
  ctx.textAlign = 'center';
  for (let k = 0; k <= 20; k += w < 260 ? 10 : 5) {
    const xx = x(s.time - k);
    line(xx, 10, xx, h - 21);
    ctx.fillText(k ? '−' + k + 's' : 'Now', xx, h - 5);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(31, 3, w - 36, h - 17);
  ctx.clip();
  for (const n of numbers.filter((v) => v !== number).concat(number)) {
    const k = n - 1;
    ctx.strokeStyle = ctx.fillStyle = inks[k];
    ctx.lineWidth = n === number ? 2.6 : 1.45;
    ctx.globalAlpha = n === number ? 1 : 0.75;
    let pen = false,
      end;
    ctx.beginPath();
    for (const p of pts) {
      const v = p.values[k]?.[choice];
      if (v == null) {
        pen = false;
        continue;
      }
      const a = x(p.at),
        b = y(v);
      if (pen) ctx.lineTo(a, b);
      else ctx.moveTo(a, b);
      pen = true;
      end = [a, b];
    }
    ctx.stroke();
    if (pen) {
      ctx.beginPath();
      ctx.arc(...end, n === number ? 3.5 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (s.lean?.peaks.includes(n) && choice === 'egt') {
      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 1;
      line(35, y(s.lean.max[k]), w - 15, y(s.lean.max[k]));
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
}
export function paintMonitor(s, i, g, selected) {
  const dark = !i.pfd && !i.mfd;
  $('monitorBlank').hidden = !dark;
  $('monitor').classList.toggle('dark', dark);
  if (dark) return;
  text(
    $('traceLabel'),
    (i.rev || s.backup ? 'Backup · ' : '') + (variable === 'egt' ? 'Exhaust gas' : 'Cylinder head') + ' · °F',
  );
  plot($('plot'), s, variable, selected);
  const l = variable === 'egt' ? s.lean : null;
  $('lean').disabled = !available(s, i) && !l;
  $('lean').setAttribute('aria-pressed', !!s.lean);
  const hottest = s.temperatures.findIndex((v) => v.egt === Math.max(...s.temperatures.map((z) => z.egt))) + 1;
  for (const [k, el] of Array.from($('chartCells').querySelectorAll('button')).entries()) {
    const n = k + 1,
      t = temperature(s, n);
    el.setAttribute('aria-pressed', n === selected);
    el.classList.toggle('highest', !!l && n === (l.peaks[0] || hottest));
    const cell = el.children[1];
    text(cell, t.egt ?? '✕');
    cell.classList.toggle('invalid', t.egt === null);
    text(el.children[2], t.cht);
  }
  const stats = [s.manifold.toFixed(1), Math.round(s.oilTemp), Math.round(s.rpm), g.ff.toFixed(1)];
  $('monitor')
    .querySelectorAll('.traceStats b')
    .forEach((el, n) => text(el, stats[n]));
  let message =
    variable === 'egt'
      ? 'Select a cylinder to emphasize its trace.'
      : 'CHT follows head temperature. Compare its slower response with EGT.';
  if (!available(s, i)) message = 'Lean assist inactive in this configuration.';
  if (s.egtLost && variable === 'egt')
    message = 'A crossed field means data unavailable. Blank segments mark missing samples.';
  else if (s.miss)
    message =
      'Compare No. 1 with the other cylinders. Switch between EGT and CHT to compare the rates of change.';
  else if (!i.live)
    message =
      'Shaft rotation and heat production are separate. Watch for residual heat after a loss of combustion.';
  if (l) {
    let first = l.peaks[0];
    message = first
      ? '1st peak · No. ' +
        first +
        '   Δ ' +
        Math.round(l.max[first - 1] - s.temperatures[first - 1].egt) +
        ' °F   ·   ' +
        l.peaks.length +
        '/4 peaks' +
        (l.peaks.length === 4 ? '   ·   Last No. ' + l.peaks[3] : '')
      : 'Hottest EGT · No. ' + hottest + '   ·   Waiting for first peak';
  }
  const a = alerts(s, i, g);
  text($('thermalNote'), message);
  text($('alertbar'), a.red.concat(a.yellow).join(' · ') || 'Illustrative readings');
  $('alertbar').style.color = a.red.length ? '#ff978b' : a.yellow.length ? '#ffd279' : '#92b8cd';
}
