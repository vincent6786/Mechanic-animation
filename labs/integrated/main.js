import {
  make,
  inputs,
  indications,
  advance,
  cylinder,
  describe,
  colors,
  order,
  stages,
  faults,
  wrap,
} from './state.js';
import { available, startLean } from './monitor.js';
import { setupPanel, paintMonitor, setVariable } from './trends.js';
import { inspectAngle } from './state.js';
import { practice } from './practice.js';
import { scene } from './scene.js';
import { glass } from './glass.js';
const $ = (id) => document.getElementById(id),
  all = (q) => [...document.querySelectorAll(q)];
const views = {
  aircraft: 'Aircraft',
  cutaway: 'Cutaway',
  engine: 'Engine',
  cylinder: 'Cylinder',
  fuel: 'Fuel',
  monitor: 'Monitor',
  cockpit: 'Cockpit',
  power: 'Electrical',
};
const titles = {
  aircraft: 'DA40-180 Diamond Star',
  cutaway: 'Structure & linkage',
  engine: 'Lycoming IO-360-M1A',
  intake:'Filter, alternate air & throttle',
  runners:'Plenum & four cylinders',
  cylinder: 'Intake port & combustion',
  fuel: 'Pumps & selector',
  servo: 'Injection servo',
  cockpit: 'Flight deck',
  drive: 'Direct drive · MT propeller',
  gear: 'Main & nose gear',
  controls: 'Flight controls',
  power: 'Power distribution',
  deck: 'Display comparison',
  monitor: 'Engine trends',
};
const related = {
  aircraft: ['cutaway', 'gear'],
  cutaway: ['controls', 'aircraft'],
  controls: ['cutaway', 'gear'],
  gear: ['aircraft', 'controls'],
  engine: ['drive','intake','runners'],
  intake:['runners','servo'],
  runners:['intake','cylinder'],
  drive: ['engine', 'aircraft'],
  cylinder: ['intake','runners','servo'],
  servo: ['fuel', 'cylinder'],
  fuel: ['servo', 'cylinder'],
  cockpit: ['deck', 'power'],
  deck: ['cockpit', 'power'],
  power: ['deck', 'cockpit'],
  monitor: ['cylinder', 'deck'],
};
const parent = { intake:'engine', runners:'engine', servo: 'fuel', gear: 'aircraft', controls: 'cutaway', drive: 'engine', deck: 'cockpit' };
const btn = (attrs, t) => '<button ' + attrs + '>' + t + '</button>';
let s = make(),
  key = ['intake','runners','drive','cylinder','gear'].includes(location.hash.slice(1))?location.hash.slice(1):'aircraft',
  tab = 'Power',
  selected = 1,
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  world,
  last = 0,
  force = true,
  score = 0,
  index = 0,
  answered = false,
  caseActive = false;
const toggle = (k) =>
  btn(
    'data-toggle="' + k + '" class="toggle ' + (k in faults ? 'fault' : '') + '"',
    (faults[k] ||
      {
        pump: 'Electric fuel pump',
        alternate: 'Alternate air',
        av: 'Avionics master',
        ess: 'ESS BUS · isolate',
        bat: 'BAT master',
        alt: 'Alternator switch',
        light: 'Landing light',
        pitot: 'Pitot heat',
        backup: 'Display backup',
        standby: 'Emergency horizon pack',
        wind: 'Allow windmilling',
        canopy: 'Open canopy',
        door: 'Open rear door',
      }[k]) + '<i></i>',
  );
const group = (name, values, labels = values) =>
  '<div class="group">' +
  values.map((v, j) => btn('data-select="' + name + '" data-v="' + v + '"', labels[j])).join('') +
  '</div>';
const range = (k, t, c, min = 0) =>
  '<div class="range" style="--c:' +
  c +
  '"><label>' +
  t +
  '<output id="out' +
  k +
  '"></output></label><input aria-label="' +
  t +
  '" type="range" data-range="' +
  k +
  '" min="' +
  min +
  '" max="100" step="1"></div>';
const block = (t, html) => '<div class="block"><small>' + t + '</small>' + html + '</div>';
const toggles = (keys) => keys.split(' ').map(toggle).join('');
const tabs = {
  Power: () =>
    block(
      'ENGINE CONTROLS',
      range('throttle', 'Throttle', '#d1e4f8') +
        range('prop', 'Propeller · RPM', '#64baff') +
        range('mix', 'Mixture', '#ff8478'),
    ) +
    block(
      'FUEL SELECTOR',
      group('tank', ['L', 'R', 'OFF'], ['LEFT', 'RIGHT', 'OFF']) + toggle('pump') + toggle('alternate'),
    ) +
    block('IGNITION', group('mag', ['OFF', 'R', 'L', 'BOTH']) + btn('id="start"', 'Hold to crank')) +
    block(
      'CYLINDERS · SELECT TO INSPECT',
      '<div id="bank">' +
        order
          .map((n) => btn('data-cyl="' + n + '" id="cyl' + n + '"', '<b>' + n + '</b><span></span>'))
          .join('') +
        '</div>',
    ),
  Systems: () =>
    block('ELECTRICAL POWER', toggles('bat alt av ess')) +
    block('LOADS & BACKUP', toggles('light pitot backup standby')) +
    block('MOTION', s.flight ? toggle('wind') : 'Use the in-flight setup to compare coasting and windmilling.'),
  Controls: () =>
    block(
      'PRIMARY CONTROLS',
      range('roll', 'Ailerons', '#5dc8ff', -100) +
        range('pitch', 'Elevator', '#ffac77', -100) +
        range('yaw', 'Rudder', '#ef99c9', -100) +
        range('trim', 'Pitch trim', '#c6adff', -100) +
        btn('id="center"', 'Center controls'),
    ) +
    block(
      'FLAPS · ELECTRIC',
      group('flapTarget', [0, 20 / 42, 1], ['UP', 'T/O', 'LDG']) + '<p id="flapinfo" class="txt"></p>',
    ) +
    block(
      'MECHANICAL',
      s.flight
        ? 'Cabin controls locked for this exercise.'
        : toggles('canopy door') +
            range('brakeL', 'Left brake', '#ffac77') +
            range('brakeR', 'Right brake', '#ffac77'),
    ),
  Faults: () =>
    block('ENGINE & FEED', toggles('mechanical empty filter noSpark plug miss gear')) +
    block(
      'POWER & INDICATIONS',
      toggles('alternator flat oil sensor oilLost egtLost pfd mfd adc ahrs pitotFail'),
    ) +
    btn('id="clear"', 'Clear faults'),
};
const dials = [
  ['Shaft', 'RPM', 2800],
  ['Fuel flow', 'GPH', 20],
  ['Oil press', 'PSI', 100],
  ['Bus', 'V', 32],
  ['ALT', 'A', 75],
  ['Fuel L / R · gal', '', 1],
];
$('readouts').innerHTML = dials
  .map(
    ([t, u]) =>
      '<div class="dial"><small>' +
      t.toUpperCase() +
      '</small><strong>—</strong><span class="unit">' +
      u +
      '</span><i><b></b></i></div>',
  )
  .join('');
$('views').innerHTML = Object.entries(views)
  .map(([k, v]) => btn('data-view="' + k + '"', v))
  .join('');
$('tabs').innerHTML = Object.keys(tabs)
  .map((t) => btn('data-tab="' + t + '"', t))
  .join('');
$('picks').innerHTML =
  '<small>FIRING ORDER</small>' +
  order.map((n) => btn('data-cyl="' + n + '" title="Follow cylinder ' + n + '"', n)).join('');
$('strokes').innerHTML = stages.map((t, k) => btn('data-stage="' + k + '"', t)).join('');
function active(b, v) {
  b.setAttribute('aria-pressed', !!v);
}
function sync() {
  force = true;
  for (const b of all('[data-toggle]')) active(b, s[b.dataset.toggle]);
  for (const b of all('[data-select]')) active(b, String(s[b.dataset.select]) === b.dataset.v);
  for (const b of all('[data-cyl]')) active(b, Number(b.dataset.cyl) === selected);
  for (const b of all('[data-range]')) {
    const k = b.dataset.range,
      v = Math.round(s[k] * 100);
    b.value = v;
    $('out' + k).textContent =
      k === 'mix'
        ? v === 0
          ? 'Cutoff'
          : v === 100
            ? 'Rich'
            : v + '%'
        : k === 'prop'
          ? v === 100
            ? 'High'
            : v + '%'
          : b.min === '-100'
            ? v === 0
              ? 'Neutral'
              : Math.abs(v) +
                '% ' +
                (['pitch', 'trim'].includes(k) ? (v < 0 ? 'down' : 'up') : v < 0 ? 'left' : 'right')
            : v + '%';
  }
  const count = Object.keys(faults).filter((k) => s[k]).length;
  document.querySelector('[data-tab=Faults]').textContent = 'Faults' + (count ? ' · ' + count : '');
  $('play').textContent = playing ? 'Ⅱ  Pause' : '▶  Play';
  $('play').setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
  $('playinfo').textContent = playing ? 'Slowed shaft' : 'Inspection · frozen';
}
function tools(k) {
  s.start = false;
  tab = k;
  $('tools').innerHTML = tabs[k]();
  all('[data-tab]').forEach((b) => active(b, b.dataset.tab === tab));
  if ($('start')) {
    const down = (e) => {
      if (e.type === 'keydown' && ![' ', 'Enter'].includes(e.key)) return;
      e.preventDefault();
      if (e.pointerId != null) e.target.setPointerCapture(e.pointerId);
      s.mag = 'BOTH';
      s.start = true;
      playing = true;
      sync();
    };
    $('start').onpointerdown = $('start').onkeydown = down;
    $('start').onpointerup =
      $('start').onpointercancel =
      $('start').onlostpointercapture =
      $('start').onkeyup =
      $('start').onblur =
        release;
  }
  sync();
}
function release() {
  s.start = false;
  force = true;
}
window.addEventListener('blur', release);
document.addEventListener('visibilitychange', release);
function show(v) {
  key = v;
  force = true;
  $('pick').hidden = true;
  all('#views button').forEach((b) => active(b, b.dataset.view === (parent[v] || v)));
  $('viewid').textContent =
    {
      monitor: 'STUDY · 20 S HISTORY',
      deck: 'G1000 · SCHEMATIC',
      power: 'BUS LOGIC',
      cylinder: 'CYLINDER ' + selected,
    }[v] || 'INTERACTIVE 3D';
  $('viewname').textContent = titles[v];
  $('power').hidden = v !== 'power';
  $('instruments').hidden = v !== 'deck';
  $('monitor').hidden = $('alertbar').hidden = v !== 'monitor';
  $('scene').classList.toggle('chartOpen', v === 'monitor');
  $('main').classList.toggle('hasChart', v === 'monitor');
  $('notice').style.display = ['deck', 'power', 'monitor'].includes(v) ? 'none' : '';
  $('air').hidden = $('zoom').hidden = ['deck', 'power', 'monitor'].includes(v);
  $('options').innerHTML = related[v]
    .map((a) =>
      btn(
        'data-view="' + a + '"',
        { intake:'Induction', runners:'Runners', drive: 'Propeller', servo: 'Servo', controls: 'Controls', gear: 'Gear', deck: 'Displays' }[a] ||
          views[a],
      ),
    )
    .join('');
  if(v==='gear') $('options').insertAdjacentHTML('beforeend','<a target="_blank" rel="noopener" style="color:#67e6d5;font-size:12px;align-self:center;padding:6px" href="./systems/DA40-Landing-Gear.html">Gear lab ↗</a>');
  if(v==='drive') $('options').insertAdjacentHTML('beforeend',btn('id="section"',s.section?'Fit spinner':'Expose hub'));
  if (v === 'monitor') $('options').insertAdjacentHTML('beforeend', btn('id="practice"', 'Oral drills ↗'));
  if (!$('air').hidden) world?.select(v);
}
function load(v) {
  s = make(v);
  selected = 1;
  playing = true;
  $('preset').value = v;
  savedDebrief = null;
  caseActive = false;
  tools('Power');
  show(key);
}
function inspect(a) {
  playing = false;
  inspectAngle(s, a - 360 + order.indexOf(selected) * 180);
  sync();
}
$('angle').oninput = (e) => inspect(+e.target.value);
$('play').onclick = () => {
  playing = !playing;
  sync();
};
$('next').onclick = () => inspect(((cylinder(s, selected).j + 1) % 4) * 180 + 90);
$('reset').onclick = () => load(s.mode);
$('preset').onchange = (e) => load(e.target.value);
$('plus').onclick = () => world?.zoom(1.22);
$('minus').onclick = () => world?.zoom(1 / 1.22);
$('home').onclick = () => world?.fit();
$('pick').onclick = () => {
  $('pick').hidden = true;
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (b.id === 'egtChoice' || b.id === 'chtChoice') setVariable(b.id.slice(0, 3));
  else if (b.id === 'lean') {
    if (s.lean) s.lean = null;
    else if (available(s, inputs(s))) {
      startLean(s, inputs(s));
      setVariable('egt');
    }
  } else if (d.view) show(d.view);
  else if (d.tab) tools(d.tab);
  else if (d.toggle) {
    const k = d.toggle;
    s[k] = !s[k];
    if (k === 'gear' && s.gear) {
      s.rpm = 0;
      s.chambers = {};
    }
    if (k === 'standby' || k === 'backup') show(k === 'backup' ? 'deck' : 'power');
  } else if (d.select) s[d.select] = d.select === 'flapTarget' ? Number(d.v) : d.v;
  else if (d.cyl) {
    selected = Number(d.cyl);
    if (b.closest('#bank') || key === 'cylinder') show('cylinder');
  } else if (d.stage) inspect(+d.stage * 180 + 90);
  else if (b.id === 'center') s.roll = s.pitch = s.yaw = s.trim = 0;
  else if (b.id === 'clear') for (const k of Object.keys(faults)) s[k] = false;
  sync();
});
$('tools').oninput = (e) => {
  const k = e.target.dataset.range;
  if (k) {
    s[k] = +e.target.value / 100;
    sync();
  }
};
function power(i) {
  const wire = (d, on) =>
    '<path d="' + d + '" stroke="' + (on ? '#64e8c1' : '#425b70') + '" stroke-width="4" fill="none"/>';
  function box(x, y, w, label, desc, on) {
    return (
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ')"><rect width="' +
      w +
      '" height="67" rx="8" fill="' +
      (on ? '#123939' : '#122637') +
      '" stroke="' +
      (on ? '#65dcbf' : '#4d6376') +
      '"/><text x="' +
      w / 2 +
      '" y="26" font-size="17" fill="' +
      (on ? '#89f9d6' : '#94acbf') +
      '">' +
      label +
      '</text><text x="' +
      w / 2 +
      '" y="49" font-size="14" fill="#c9d8e6">' +
      desc +
      '</text></g>'
    );
  }
  $('power').innerHTML =
    '<svg viewBox="0 0 820 344" text-anchor="middle" font-family="Inter,sans-serif">' +
    wire('M167 51H276', i.essential) +
    wire('M167 164H276', i.gen) +
    wire('M382 84V131', i.main) +
    wire('M382 198V244', i.av) +
    wire('M490 51H563', i.essential) +
    wire('M490 164H563', i.main) +
    wire('M490 278H563', i.av) +
    box(
      5,
      18,
      162,
      'Battery',
      s.flat || !s.energy ? 'Depleted' : s.bat ? 'Connected' : 'Off',
      s.bat && i.essential,
    ) +
    box(5, 131, 162, 'Alternator', i.gen ? 'Generating' : 'Offline', i.gen) +
    box(276, 18, 214, 'Essential', s.ess ? 'Tie open' : 'Tie closed', i.essential) +
    box(276, 131, 214, 'Main', i.main ? 'Powered' : 'Offline', i.main) +
    box(276, 244, 214, 'Avionics', s.av ? 'Master on' : 'Master off', i.av) +
    box(563, 18, 250, 'PFD · GIA 1 · flaps', 'ADC · AHRS · engine data', i.essential) +
    box(563, 131, 250, 'MFD · boost pump', 'Position lights · strobes', i.main) +
    box(563, 244, 250, 'COM 2 · NAV 2', 'GPS 2', i.av) +
    box(5, 244, 210, 'Emergency pack', 'Standby gyro + flood', s.standby) +
    '<text x="410" y="338" fill="#bdd0e2" font-size="13">Green = supply available · selected loads only · equipment failures shown on Displays</text></svg>';
}
function explain(i, c) {
  if (!i.rot && c.feed && i.boost)
    return 'Battery power drives the electric pump. Fuel can reach the stationary intake port in this example. There is no intake stroke or burn.';
  if (!i.rot)
    return i.boost && i.supply
      ? 'The electric pump has power. It can pressurize the supply without shaft rotation. The piston, valves and engine pump are still.'
      : 'No shaft rotation. The piston and cam hold their last positions. The inspection slider can still move the mechanism by hand.';
  if (c.burn && !c.hot)
    return 'The last charge ignited earlier in this cycle. Watch the burned gas leave through the exhaust. New combustion depends on the next charge and spark.';
  if (c.spark && !c.burn)
    return 'The plugs are firing but no combustible charge ignites. Compare the nozzle, trapped charge and EGT trend.';
  if (!c.air && c.j !== 0 && i.air)
    return 'The inlet is open again. This cylinder must take in a new charge on its next intake stroke.';
  if (!c.charge && c.j !== 0 && c.feed)
    return 'The nozzle is flowing again, but this cylinder missed its intake. Watch the next intake stroke before looking for a burn.';
  if (c.charge && !c.feed && c.j === 1)
    return 'Delivery has stopped. An earlier intake left a charge behind the closed valve. Watch the ignition event.';
  if (!c.burn && c.j >= 2 && c.hot)
    return 'Ignition or delivery returned after the spark event. The charge did not burn. Watch the next cycle.';
  if (!i.air)
    return 'The filter is blocked and the alternate inlet is closed. No fresh charge enters. The crank may still move from inertia or airflow at the propeller.';
  if (!c.hot)
    return (
      (i.wind && !i.live ? 'Air is turning the propeller. ' : '') +
      (c.feed ? 'The intake port receives fuel. ' : 'No burnable fuel charge is shown. ') +
      (!c.top && !c.bottom ? 'Neither plug can fire. ' : '') +
      'No combustion is modeled in this cylinder. The piston follows the crank.'
    );
  if (c.burn && c.j === 3)
    return 'The exhaust valve opens and releases the previous burn. The piston pushes spent gas out while fresh fuel may collect behind the intake valve.';
  if (c.spark)
    return (
      'Spark begins before compression top dead center. Flame spreads from ' +
      (c.top && c.bottom ? 'both plugs.' : 'the remaining plug.')
    );
  return [
    'The open intake valve admits fresh charge. Fuel sprays into the port, upstream of the valve. The piston moves away from the head.',
    'Both valves close. The violet charge compresses as the piston approaches the head. Fuel continues to spray into the intake port.',
    'The burning charge expands and drives the piston. The crankshaft transmits torque directly to the propeller.',
    'The exhaust valve opens and the piston expels spent gas. Fuel continues to enter the intake port behind the closed intake valve.',
  ][c.j];
}
function write(el, str) {
  if (el.textContent !== str) el.textContent = str;
}
const gauges = all('.dial');
let lastPaint = 0;
function update(time) {
  const dt = last ? Math.min(0.12, (time - last) / 1000) * Number($('speed').value) : 0;
  last = time;
  if (playing && !document.hidden && !$('dialog').open) advance(s, dt);
  if (s.lean && (!available(s, inputs(s)) || s.lean.throttle !== s.throttle || s.mix > s.lean.mix + 0.001))
    s.lean = null;
  const i = inputs(s),
    g = indications(s, i),
    c = cylinder(s, selected, i);
  if (!$('air').hidden) world?.render(s, i, selected, g, force);
  if (force || time - lastPaint > 60) {
    lastPaint = time;
    const [title, why] = describe(s, i);
    write($('runstatus'), title);
    write($('drill'), caseActive ? '← Debrief' : 'Stage check ↗');
    $('runstatus').classList.toggle('caution', !i.live || !i.gen);
    const values = [
      Math.round(s.rpm),
      g.ff.toFixed(1),
      g.oil === null ? '✕' : Math.round(g.oil),
      g.volts.toFixed(1),
      g.amps,
      Math.round(s.empty ? 0 : s.left) + ' / ' + Math.round(s.right),
    ];
    const warnings = [s.rpm > 2700, !g.ff, g.oil < 25, g.volts < 24, !i.gen, !i.supply];
    gauges.forEach((o, k) => {
      write(o.querySelector('strong'), String(values[k]));
      o.classList.toggle('warn', warnings[k]);
      o.querySelector('b').style.width =
        100 *
          Math.min(
            1,
            k === 5 ? ((s.empty ? 0 : s.left) + s.right) / 40 : values[k] === '✕' ? 0 : values[k] / dials[k][2],
          ) +
        '%';
    });
    if (key === 'monitor') {
      $('alertbar').hidden = !i.pfd && !i.mfd;
      paintMonitor(s, i, g, selected);
    }
    if (key === 'deck') [$('pfd'), $('mfd')].forEach((can, k) => glass(can, k, s, i, g));
    if (key === 'power' && force) power(i);
    if (key === 'power' && lastPaint - (update.power || 0) > 200) {
      power(i);
      update.power = time;
    }
    if ($('start')) {
      write(
        $('start'),
        s.start
          ? 'Release starter'
          : s.gear
            ? 'Shaft locked'
            : !i.essential
              ? 'Starter · no power'
              : s.rpm > 450
                ? 'Engine rotating'
                : s.flight
                  ? 'Ground exercise only'
                  : 'Hold to crank',
      );
      $('start').disabled = !s.start && (!i.essential || s.rpm > 450 || s.gear || s.flight);
    }
    if ($('flapinfo'))
      write(
        $('flapinfo'),
        Math.round(s.flaps * 42) +
          '° · ' +
          (!i.essential ? 'Motor unpowered' : s.flaps === s.flapTarget ? 'At selection' : 'In transit'),
      );
    write($('eyebrow'), 'CYL ' + selected + '  /  ' + String(Math.floor(c.a)).padStart(3, '0') + '°');
    write(
      $('phase'),
      !i.rot && playing
        ? 'Stopped'
        : c.spark
          ? c.burn
            ? 'Ignition'
            : 'Spark only'
          : c.j === 2 && c.burn
            ? 'Power'
            : stages[c.j],
    );
    $('phase').style.color = c.hot ? colors[c.j] : '#c5d7ec';
    $('angle').value = Math.floor(c.a);
    $('pointer').style.left = c.a / 7.2 + '%';
    all('#strokes button').forEach((b, j) => (b.style.color = j === c.j ? colors[j] : ''));
    write(
      $('lesson'),
      key === 'monitor' && !i.mfd && !i.pfd
        ? 'Ship displays are unavailable. The six readouts below the plot are independent teaching instruments.'
        : explain(i, c),
    );
    if ($('bank'))
      for (const num of order) {
        const z = cylinder(s, num, i),
          cell = $('cyl' + num);
        const label = !i.rot
          ? 'Still'
          : z.spark
            ? 'Spark'
            : z.j === 2
              ? z.burn
                ? 'Power'
                : 'No burn'
              : ['Intake', 'Compress', '', 'Exhaust'][z.j];
        cell.style.color = !i.rot ? '#97abbb' : z.j === 2 && !z.burn ? '#ffc2c2' : colors[z.j];
        write(cell.querySelector('span'), label);
      }
    $('cycleinfo').hidden = !['cylinder','runners','intake','drive'].includes(key);
    const valve =
      c.lift < 0.005
        ? 'Both valves closed'
        : c.j === 0
          ? 'Intake open'
          : c.j === 3
            ? 'Exhaust open'
            : 'Both valves closed';
    const plugs = !c.top && !c.bottom ? 'None' : c.top && c.bottom ? 'Both' : c.top ? 'Upper' : 'Lower';
    write($('cycleinfo'),key==='drive'?'MTV-12-B/183-59b · '+(11+19*s.blade).toFixed(1)+'° at 75% radius':
      key==='runners'?(!i.rot||!i.air?'No intake flow':'Intake order  1 · 3 · 2 · 4   /   No. '+order[Math.floor(((s.angle/180)+2)%4)]):
      key==='intake'?(!i.rot?'Shaft stopped · no suction':!i.air?'Intake blocked':s.alternate?(s.filter?'Alternate air only':'Filtered + alternate air'):'Filtered outside air'):
      valve + ' · Mags ' + plugs + ' · Nozzle ' + (c.feed ? 'flowing' : 'off'));
    const cause =
      key === 'power' || tab === 'Systems'
        ? i.gen
          ? 'Alternator supplying buses'
          : i.essential
            ? 'Battery supplying loads'
            : 'Ship power offline'
        : title;
    const more = i.starter
      ? 'The START key energizes the starter relay. The starter also supplies the SlickSTART booster. The running spark angle on this model is illustrative during cranking.'
      : s.oilLost
        ? 'Oil pressure data is unavailable. A crossed field cannot establish actual oil pressure.'
        : key === 'monitor' && s.egtLost
          ? 'No. 1 EGT is unavailable. Compare its CHT with the other cylinders.'
          : key === 'monitor' && s.lean
            ? 'Dashed marks show captured EGT peaks. The synthetic engine curves illustrate display behavior only.'
            : key === 'power' || tab === 'Systems'
              ? (i.rev
                  ? 'The surviving display combines engine and flight information. '
                  : !i.pfd && !i.mfd
                    ? 'Both displays are dark. '
                    : '') +
                (i.boost ? 'Boost pump powered. ' : 'Boost pump off. ') +
                (s.ess ? 'The tie is open. ' : '') +
                'Magnetos are shaft driven.'
              : s.oil
                ? 'Actual model pressure is falling. Progressive engine damage and seizure are outside this simulation.'
                : s.sensor
                  ? 'Only the oil pressure indication has changed. The model still supplies oil to the governor.'
                  : why;
    const html =
      '<strong>' +
      cause +
      '</strong>' +
      more +
      (caseActive ? '<button id="return">Return to debrief</button>' : '');
    if ($('feedback').innerHTML !== html) $('feedback').innerHTML = html;
    force = false;
  }
  requestAnimationFrame(update);
}
let savedDebrief = null;
function reopenDebrief() {
  if (savedDebrief) {
    $('modal').replaceChildren(savedDebrief);
    savedDebrief = null;
  }
  $('dialog').classList.toggle('oral', !!$('oral'));
  $('dialog').showModal();
  $('debrief')?.scrollIntoView({ block: 'nearest' });
}

const modal = (html) => {
  release();
  $('modal').innerHTML = html;
  if (!$('dialog').open) $('dialog').showModal();
  $('dialog').scrollTop = 0;
  $('dialog').classList.toggle('oral', !!$('oral'));
};
for(const id of ['guide','labList']) $(id).onclick = () => {
  if (caseActive && !savedDebrief) {
    savedDebrief = document.createDocumentFragment();
    savedDebrief.append(...$('modal').childNodes);
  }
  modal(document.getElementById(id==='guide'?'study':'labLinks').innerHTML);
};
setupPanel();
const startPractice = practice(modal, (sample, view) => {
  $('dialog').close();
  s = sample;
  playing = false;
  caseActive = true;
  savedDebrief = null;
  $('preset').value = s.mode;
  selected = 1;
  setVariable('egt');
  tools('Faults');
  show(view);
  sync();
});
import { cite, questions } from './questions.js';
function quiz() {
  const q = questions[index];
  modal(
    '<small>STAGE CHECK · ' +
      (index + 1) +
      ' / ' +
      questions.length +
      ' &nbsp; · &nbsp; ' +
      score +
      ' CORRECT</small>' +
      (index === 0 ? btn('id="oralQuiz" class="drillLink"', 'Try instrument-only oral drills ↗') : '') +
      '<h2>' +
      q[0] +
      '</h2><p>' +
      q[1] +
      '</p>' +
      q[2].map((v, k) => btn('class="option" data-answer="' + k + '"', v)).join('') +
      '<div id="debrief"></div>',
  );
}
function debrief(q, k) {
  const ok = k === q[3];
  answered = true;
  if (ok) score++;
  all('.option').forEach((b, n) => {
    b.disabled = true;
    if (n === q[3]) b.classList.add('good');
    else if (n === k) b.classList.add('bad');
  });
  $('debrief').innerHTML =
    '<p><b>' +
    (ok ? 'Correct. ' : 'Review. ') +
    '</b>' +
    q[4] +
    '</p><small>' +
    cite(q[5]) +
    '</small><p>Explain aloud — ' +
    q[6] +
    '</p>' +
    btn('id="trycase"', 'Try in model') +
    ' ' +
    btn('id="forward" class="accent"', index === questions.length - 1 ? 'See score' : 'Next question →');
}
$('drill').onclick = () => {
  if (caseActive) {
    reopenDebrief();
    return;
  }
  index = score = 0;
  savedDebrief = null;
  answered = false;
  caseActive = false;
  quiz();
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el) return;
  if(el.id==='section'){s.section=!s.section;show('drive');return;}
  const q = questions[index];
  if (['oralNext', 'retry', 'again'].includes(el.id)) {
    caseActive = false;
    savedDebrief = null;
  }
  if (el.id === 'practice' || el.id === 'oralQuiz') {
    caseActive = false;
    savedDebrief = null;
    startPractice();
    return;
  }
  if (el.dataset.answer && !answered) debrief(q, +el.dataset.answer);
  if (el.id === 'trycase') {
    savedDebrief = null;
    $('dialog').close();
    load(q[7]);
    Object.assign(s, q[8]);
    selected = q[10] || 1;
    caseActive = true;
    show(q[9]);
    tools(q[11] || 'Power');
    sync();
  }
  if (el.id === 'return') reopenDebrief();
  if (el.id === 'forward') {
    caseActive = false;
    answered = false;
    if (++index === questions.length)
      modal(
        '<small>SESSION COMPLETE</small><h2>' +
          score +
          ' / ' +
          questions.length +
          ' correct</h2><p>Revisit the system views and describe the causes in your own words. This score is for practice only.</p>',
      );
    else quiz();
  }
});
tools(tab);
show(key);
scene($('air'), (name, role) => {
  const copy = key==='drive' && role?.length>40 ? role : /camshaft/i.test(name)
    ? 'One revolution per two crankshaft turns.'
    : /piston/i.test(name)
      ? 'Follows the crank even without combustion when externally driven.'
      : /tank/i.test(name)
        ? 'Only the selected tank feeds the common supply.'
        : /magneto/i.test(name)
          ? 'Engine rotation supplies ignition energy.'
          : role;
  $('pick').replaceChildren();
  const b = document.createElement('b');
  b.textContent = name + '  ×';
  $('pick').append(b, copy);
  $('pick').hidden = false;
})
  .then((w) => {
    world = w;
    show(key);
    $('notice').hidden = true;
  })
  .catch((e) => {
    console.error(e);
    $('notice').textContent = '3D needs WebGL 2. Open Electrical or Displays to use the other simulations.';
  });
requestAnimationFrame(update);
