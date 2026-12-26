import { Flight } from './physics.js';
import { draw } from './draw.js';
import { scene3d } from './scene.js';
const $ = (id) => document.getElementById(id),
  buttons = (id) => [...$(id).querySelectorAll('button')],
  put = (id, v) => {
    if ($(id).textContent !== String(v)) $(id).textContent = v;
  };
let s = new Flight(),
  paused = false,
  tour = false,
  elapsed = 0,
  dirty = true,
  last = 0,
  height = 3000,
  dragged = 0,
  power = { heat: false, out: false },
  view;
function refresh() {
  const q = s.read(),
    m = s.mode;
  function active(el, b) {
    el.setAttribute('aria-pressed', b);
  }
  buttons('cases').forEach((el, i) => active(el, i === m));
  buttons('phase').forEach((el, i) => active(el, s.dir === 1 - i));
  active($('alt'), s.alt);
  put('alt', 'Alternate static ' + (s.alt ? 'open' : 'closed'));
  for (const [id, v] of [
    ['height', s.h],
    ['speed', s.v],
    ['vs', s.rate],
  ])
    $(id).value = v;
  put('h', Math.round(s.h) + ' ft');
  put('v', Math.round(s.v) + ' kt');
  put('f', s.rate + ' fpm');
  for (const [id, p] of [
    ['pt', q.pt],
    ['ps', q.ps],
    ['diff', q.q],
  ])
    put(id, p.toFixed(1) + ' hPa');
  put('pause', paused ? 'Resume' : 'Pause');
  put('tour', tour ? 'End comparison' : 'Fly comparison');
  put('clock', tour ? Math.floor(elapsed) + ' / 140 s' : (s.dir > 0 ? '+' : '') + s.dir * s.rate + ' fpm');
  put(
    'lock',
    m < 0
      ? 'Own combination'
      : m >= 2 && m <= 4
      ? 'Captured at ' + Math.round(s.ref) + ' ft · ' + Math.round(s.speed) + ' kt'
      : m === 1
        ? 'Drain open'
        : m === 5
          ? 'Electrical fault'
          : 'Pressure lines clear',
  );
  put('feed', m === 5 ? 'ADC OFFLINE' : s.alt ? 'CABIN AIR' : 'GDC 74A');
  put(
    'tag',
    (s.dir === 0 ? 'LEVEL' : s.dir > 0 ? 'CLIMB' : 'DESCENT') +
      '   /   ' +
      (s.alt ? 'CABIN STATIC' : 'PROBE STATIC'),
  );
  const titles = [
    'Both instruments follow the aircraft',
    'Inlet blocked, drain open',
    'Total pressure is trapped',
    'Static pressure is trapped',
    'Both pressures are trapped',
    'Only the digital air data is lost',
  ];
  const words = [
    'Airspeed uses the difference between total and static pressure. Altitude follows static pressure. The vertical speed on the PFD follows how fast that pressure changes.',
    'The open drain lets total pressure fall to ambient. With a clear static source the airspeed indication falls to zero. Altitude and vertical speed still respond.',
    'As static pressure falls in a climb, indicated airspeed rises. Descending reverses the effect. Change speed in level flight and watch the airspeed stay fixed.',
    'The altitude on the PFD and the standby altimeter freeze. Vertical speed settles at zero. At constant baseline speed, airspeed reads low above the blockage altitude and high below it.',
    'Airspeed and altitude stay at the values captured when the lines sealed. Vertical speed settles at zero. The standby instruments use the same probe, so they show the same errors.',
    'The PFD loses airspeed, altitude and vertical speed in this isolated ADC failure. The standby airspeed indicator and altimeter still respond to pressure. Nothing replaces the vertical speed.',
  ];
  let lesson = words[m] ?? 'The inlet and the static holes are blocked, but the drain is open. Total pressure follows the trapped outside air.',
    title = titles[m] ?? 'Your own combination';
  if (q.sealed && !s.alt && m === 2) {
    lesson =
      (s.h > s.ref + 1
        ? 'Above the blockage, static pressure has fallen. The larger pressure difference makes indicated airspeed rise.'
        : s.h < s.ref - 1
          ? 'Below the blockage, static pressure has risen. The smaller pressure difference makes indicated airspeed fall.'
          : 'At the blockage altitude, the airspeed stays at the captured value.') +
      ' In level flight, changing speed alone cannot move either airspeed indicator.';
  }
  if (s.alt) {
    title = 'Cabin pressure supplies static';
    lesson =
      'The assumed cabin pressure is 1 hPa below outside static, so indicated altitude reads slightly high. ' +
      (q.sealed
        ? 'Total pressure remains trapped, so airspeed still changes with altitude.'
        : m === 1
          ? 'The pitot inlet is still blocked. The small pressure difference comes from the cabin offset.'
          : m === 5
            ? 'The ADC is still offline. Only the standby instruments respond.'
            : 'At the same total pressure, indicated airspeed also reads slightly high.');
  }
  if (q.q < -0.0001)
    lesson += ' Total pressure is below sensed static. The speed scale has reached its lower limit.';
  // What the flight manual asks for. Steps that this page can show are buttons.
  const blocked = q.blocked || s.alt;
  $('steps').hidden = !blocked && m !== 5;
  $('stepStatic').hidden = !blocked;
  $('stepAdc').hidden = m !== 5;
  active($('doHeat'), power.heat && !power.out);
  active($('doAlt'), s.alt);
  put('title', title);
  put('lesson', lesson);
  const err = (x) => (Math.round(x) > 0 ? '+' + Math.round(x) : String(Math.round(x)));
  put(
    'errors',
    'Standby error   ·   IAS ' +
      (q.q < -0.0001 ? 'off scale' : q.ias > 200 ? '>200 kt indicated' : err(q.ias - s.v) + ' kt') +
      '   /   ALT ' +
      err(q.altitude - s.h) +
      ' ft',
  );
  draw(s, q, power.out ? 'PITOT FAIL' : power.heat ? '' : 'PITOT OFF');
}
function manual() {
  tour = false;
  dirty = true;
}
function alternate() {
  const prev = s.read().altitude;
  s.toggle();
  s.vsi += ((s.read().altitude - prev) * 60) / 1.6;
  dirty = true;
}
// What the parts in the 3D view do.
const operate = {
  block(change) {
    s.block(change);
    dirty = true;
  },
  alt(on) {
    if (on !== s.alt) alternate();
  },
  power(change) {
    Object.assign(power, change);
    dirty = true;
  },
  height(h) {
    manual();
    s.dir = 0;
    s.h = h;
    dragged = performance.now();
  },
};
buttons('cases').forEach(
  (b, i) =>
    (b.onclick = () => {
      s.fail(i);
      dirty = true;
    }),
);
buttons('phase').forEach(
  (b, i) =>
    (b.onclick = () => {
      manual();
      s.dir = 1 - i;
      paused = false;
    }),
);
for (const [id, key] of [
  ['height', 'h'],
  ['speed', 'v'],
  ['vs', 'rate'],
])
  $(id).oninput = (e) => {
    manual();
    s[key] = +e.target.value;
    if (id === 'height') {
      s.dir = 0;
      s.vsi = 0;
      height = s.h;
    }
  };
$('alt').onclick = alternate;
$('doAlt').onclick = () => operate.alt(true);
$('doHeat').onclick = () => operate.power({ heat: true, out: false });
$('reset').onclick = () => {
  manual();
  s = new Flight();
  paused = false;
  $('rate').value = 5;
  power = { heat: false, out: false };
  view?.reset();
  view?.home();
};
$('pause').onclick = () => {
  paused = !paused;
  dirty = true;
};
$('help').onclick = () => $('guide').showModal();
$('tour').onclick = () => {
  if (tour) {
    manual();
    s.dir = 0;
    return;
  }
  tour = true;
  elapsed = 0;
  s = new Flight(s.mode);
  s.dir = 1;
  paused = false;
  dirty = true;
};
function loop(now) {
  const real = last ? Math.min(0.25, (now - last) / 1000) : 0,
    dt = real * Number($('rate').value),
    held = now - dragged < 250;
  last = now;
  // While the aircraft is dragged, the vertical speed follows the hand.
  if (held && real) {
    const rate = Math.max(-2000, Math.min(2000, ((s.h - height) * 60) / real));
    s.vsi += ((s.read().trap ? 0 : rate) - s.vsi) * (1 - Math.exp(-real / 0.3));
    dirty = true;
  }
  height = s.h;
  if (!paused && !held && !document.hidden && !$('guide').open && (tour || s.dir || Math.abs(s.vsi) > 0.1)) {
    if (tour) {
      elapsed = Math.min(140, elapsed + dt);
      let a = elapsed;
      s.dir = a < 30 ? 1 : a < 60 ? 0 : a < 120 ? -1 : 0;
      s.h = a < 30 ? 3000 + 10 * a : a < 60 ? 3300 : a < 120 ? 3300 - 10 * (a - 60) : 2700;
      s.v = a < 30 ? 100 : a < 45 ? 100 + (a - 30) * 2 : a < 60 ? 130 - (a - 45) * 2 : 100;
      s.vsi += ((s.read().trap ? 0 : s.dir * 600) - s.vsi) * (1 - Math.exp(-dt / 1.6));
      if (a >= 140) {
        tour = false;
        s.vsi = 0;
      }
    } else s.advance(dt);
    dirty = true;
  }
  if (dirty) {
    refresh();
    dirty = false;
  }
  if (!document.hidden && !$('guide').open) view?.update(s.read(), s.vsi, real);
  requestAnimationFrame(loop);
}
window.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || $('guide').open || e.target.closest('button,input,select,a')) return;
  e.preventDefault();
  $('pause').click();
});
scene3d({ flight: () => s, power: () => power, operate, manual: () => ((tour = false), (dirty = true)) })
  .then((v) => (view = v))
  .catch((e) => {
    put('loader', '3D view needs WebGL 2');
    console.error(e);
  });
requestAnimationFrame(loop);
