// "Oil pressure: real or not?": the page with the details behind the oil gauges, address #trouble.
// From the school's emergency procedures p.10 to 14 and Lycoming 60297-36: relief valve behind the filter, limits, what
// to compare. Times, temperatures and the speed of each failure are examples.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const MINUTES = 15,
  BEGIN = 1; // the fault starts one minute after the beginning
const SET = 78; // the relief valve holds this pressure, in PSI
// What the pump could press into the engine at an oil temperature. Hot oil is thin and runs away through the bearings.
export const supply = (temp) => 130 * Math.exp(-(temp - 180) / 90);

// One whole case, ten samples for each minute.
export function simulate(fault, act) {
  const out = [];
  let temp = 185,
    head = 340,
    qt = 6,
    dry = 0,
    dead = false,
    rpm = 2400;
  for (let i = 0; i <= MINUTES * 10; i++) {
    const t = i / 10,
      bad = t >= BEGIN,
      is = (k) => bad && fault === k,
      heat = act === 'less' && t > 4 ? 0.62 : 1;
    if (is('leak')) qt = Math.max(0, qt - 0.052 * (heat < 1 ? 0.75 : 1));
    const thirst = is('leak') ? clamp((qt - 0.6) / 1.4) : 1; // below about 2 qt the pump draws air
    const limit = is('shut') ? 118 : is('open') ? SET * 0.6 : SET;
    const real = dead ? 0 : Math.min(limit, supply(temp) * (is('shut') ? 0.95 : 1)) * thirst;
    dry = real < 5 ? dry + 0.1 : 0;
    if (dry > 1.5) dead = true;
    const less = is('leak') ? clamp((5 - qt) / 4) : 0;
    temp += ((dead ? 200 : 95 + 90 * heat + 95 * less * heat + (is('cooler') ? 92 * heat : 0)) - temp) * 0.035;
    head += ((dead ? 180 : 250 + 90 * heat + (is('leak') ? 190 * clamp((3 - qt) / 3) * heat : 0) + (is('cooler') ? 14 : 0)) - head) * 0.05;
    rpm = dead ? Math.max(0, rpm - 260) : 2400 + 320 * clamp((25 - real) / 25);
    out.push({ t, qt, real, temp, head, rpm, dead, valve: dead || is('shut') ? 0 : is('open') ? 1 : clamp(1 - SET / supply(temp)) * 1.6 * thirst,
      psi: is('sender') ? Math.max(47, real - (t - BEGIN) * 260) : real, shown: is('heat') ? 317 : temp });
  }
  return out;
}
const cache = {};
export const run = (s) => (cache[s.fault + s.act] ??= simulate(s.fault, s.act));
export const sample = (s) => run(s)[Math.round(clamp(s.time, 0, MINUTES) * 10)];

export function solve(s) {
  const q = sample(s),
    bad = s.time >= BEGIN;
  return {
    ...q,
    temp: q.shown,
    on: {
      flow: q.real > 2,
      suck: q.qt > 0.6 && !q.dead,
      spill: q.valve > 0.04,
      prop: q.real > 12,
      cool: !(bad && s.fault === 'cooler') && !q.dead,
      dirt: bad && s.fault === 'open',
      shut: bad && s.fault === 'shut',
      sender: bad && s.fault === 'sender',
      leak: bad && s.fault === 'leak' && q.qt > 0,
      air: bad && s.fault === 'cooler',
      low: q.psi < 25,
    },
    open: {},
    text: {
      psi: q.psi.toFixed(0),
      real: q.real.toFixed(0) + ' PSI',
      qt: q.qt.toFixed(1) + ' qt',
      cooler: bad && s.fault === 'cooler' ? 'no air' : 'cools',
      prop: q.dead ? 'stopped' : q.real > 24 ? 'holds the RPM' : 'RPM rises',
    },
    now: words(s, q),
  };
}
function words({ fault, act, time }, q) {
  if (time < BEGIN || fault === 'none')
    return 'All good. The pump gives more oil than the engine needs. The relief valve lets the rest go back to the sump and so holds the pressure.';
  if (fault === 'leak') {
    if (q.dead) return 'The bearings ran without oil, and the engine has failed. Emergency landing with the engine off.';
    if (q.real < 24) return 'Now the governor gets no oil either. The blades go to fine pitch, and the RPM rises by itself. Hold it with the throttle. Be ready for an engine failure.';
    if (q.real < 55) return 'The pump draws air. Pressure falls while the temperature rises: this is real. Power to the minimum you need, land as soon as possible, and be prepared for an engine failure.';
    if (q.temp > 205) return 'Pressure still green, but the temperature climbs: less oil must carry the same heat. The relief valve hides the loss, because it simply lets less oil go back.';
    return 'Oil runs out through a leak. The pressure does not show it. As long as the pump finds oil, the relief valve holds the pressure.';
  }
  if (fault === 'open')
    return 'The relief valve stays open, for example because of dirt. Too much oil goes back to the sump, and the pressure drops at once and stays there. Temperatures and RPM are normal. On the gauges this looks like a wrong sender. Keep watching the temperatures and the message OIL PRES LO.';
  if (fault === 'shut')
    return 'The relief valve does not open, so the engine gets the full pressure of the pump. Red, but the temperature is normal. From your seat this looks like a wrong indication. Maintenance has to look at it.';
  if (fault === 'sender')
    return 'The gauge drops, but the real pressure is ' + q.real.toFixed(0) + ' PSI. Temperatures stay normal, and the governor still holds the RPM. So the indication is probably wrong. Keep watching the temperatures and the message OIL PRES LO.';
  if (fault === 'cooler')
    return act === 'less' && time > 5
      ? 'Less power makes less heat, and the temperature comes down or stays. If it does not get better, land at the nearest suitable airfield.'
      : q.temp > 245
      ? 'The temperature is red, and the pressure sinks too: hot oil is thin and runs through the bearings more easily. Mixture richer if necessary, less power. No improvement: land at the nearest suitable airfield.'
      : 'The cooler gets no air, so the temperature climbs first. The pressure follows later. Here the heat is the cause, not the pressure.';
  return 'The temperature jumps to 317 °F and stays there. Oil cannot heat up so fast. Cylinder head, pressure and RPM are normal: the sensor has failed.';
}
// Graph: pressure and temperature over the time.
const gx = (t) => 34 + (t / MINUTES) * 380,
  gp = (v) => 100 - clamp(v / 125) * 76,
  gt = (v) => 100 - clamp((v - 100) / 230) * 76;
function graph(s) {
  const all = run(s),
    upto = all.slice(0, Math.round(s.time * 10) + 1),
    line = (rows, f) => 'M' + rows.map((q) => gx(q.t).toFixed(1) + ' ' + f(q).toFixed(1)).join('L'),
    last = upto.at(-1);
  return (
    `<rect x="34" y="${gp(95)}" width="380" height="${gp(55) - gp(95)}" fill="#3fc07f" opacity=".16"/><path d="M34 20V100H414" fill="none" stroke="#3a566b"/>` +
    [0, 5, 10, 15].map((t) => `<text x="${gx(t)}" y="115" class="mid dim">${t}${t === 15 ? ' min' : ''}</text>`).join('') +
    `<text x="28" y="${gp(75) + 4}" class="end dim">PSI</text>` +
    `<path d="M${gx(BEGIN)} 20V100" stroke="#5b7284" stroke-dasharray="2 3"/>` +
    `<path d="${line(upto, (q) => gt(q.shown))}" fill="none" stroke="#ff9a62" stroke-width="2.4"/><path d="${line(upto, (q) => gp(q.psi))}" fill="none" stroke="#76ead0" stroke-width="2.4"/>` +
    `<circle cx="${gx(last.t)}" cy="${gt(last.shown)}" r="3.6" fill="#ff9a62"/><circle cx="${gx(last.t)}" cy="${gp(last.psi)}" r="3.6" fill="#76ead0"/>` +
    '<text x="34" y="13" style="fill:#76ead0">Pressure</text><text x="104" y="13" style="fill:#ff9a62">Temperature</text>'
  );
}

export const page = {
  key: 'trouble',
  eyebrow: 'Oil &nbsp;/&nbsp; Indications',
  title: 'Oil pressure: real or not?',
  leave: 'Back to the oil lab',
  intro:
    'The gauge drops. Is the oil gone, or does only the gauge lie? No single gauge can tell you. Let something fail and watch which values move, and in which order. One second here is one minute of flight.',
  tall: 404,
  label:
    'The oil circuit: sump with its level, pump, cooler with bypass, filter, main gallery with the bearings, relief valve back to the sump, governor, and the sender with the gauge. The text beside the drawing says what happens now.',
  start: { fault: 'none', act: 'on', time: 0, play: true },
  reset: {},
  rows: [
    {
      k: 'fault',
      name: 'What fails after one minute',
      options: [
        ['none', 'Nothing'],
        ['leak', 'Oil runs out'],
        ['open', 'Relief valve stays open'],
        ['shut', 'Relief valve stays shut'],
        ['cooler', 'Cooler gets no air'],
        ['sender', 'Pressure sender wrong'],
        ['heat', 'Temperature sensor wrong'],
      ],
    },
    { k: 'act', name: 'What you do', options: [['on', 'Fly on'], ['less', 'Less power from minute 4']] },
    { k: 'time', name: 'Time', range: [0, MINUTES, 0.1], say: (v) => v.toFixed(0) + ' min' },
  ],
  meters: [
    { k: 'psi', name: 'Oil pressure', unit: 'PSI', lo: 0, hi: 125, bands: [[0, 25, 'red'], [25, 55, 'yellow'], [55, 95, 'green'], [95, 98, 'yellow'], [98, 125, 'red']] },
    { k: 'temp', name: 'Oil temperature', unit: '°F', lo: 100, hi: 330, bands: [[149, 230, 'green'], [230, 245, 'yellow'], [245, 330, 'red']] },
    { k: 'head', name: 'Cylinder head', unit: '°F', lo: 100, hi: 550, bands: [[150, 475, 'green'], [475, 500, 'yellow'], [500, 550, 'red']] },
    { k: 'rpm', name: 'Propeller', unit: 'RPM', lo: 0, hi: 2900, bands: [[500, 2700, 'green'], [2700, 2900, 'red']] },
  ],
  extra: '<svg class="kd-map kd-graph" viewBox="0 0 440 120" aria-hidden="true"></svg>',
  solve,
  tick(s, dt) {
    if (!s.play || s.time >= MINUTES) return false;
    s.time = Math.min(MINUTES, s.time + dt);
    return true;
  },
  changed(s, patch) {
    if ('time' in patch) s.play = false;
    else if ('fault' in patch || 'act' in patch) Object.assign(s, { time: 0, play: true });
  },
  paint(svg, s, q) {
    svg.closest('.kd').querySelector('.kd-graph').innerHTML = graph(s);
    const high = 62 * (q.qt / 8);
    svg.querySelector('.level').setAttribute('y', (386 - high).toFixed(1));
    svg.querySelector('.level').setAttribute('height', high.toFixed(1));
    svg.querySelector('.needle').setAttribute('transform', `rotate(${(-120 + (clamp(q.psi / 125) * 240)).toFixed(1)} 52 62)`);
    svg.querySelector('.ball').setAttribute('transform', `translate(0 ${(q.valve * 15).toFixed(1)})`);
    svg.querySelector('.spring').setAttribute('d', 'M402 272' + Array.from({ length: 6 }, (_, i) => 'L' + (i % 2 ? 402 : 418) + ' ' + (272 - (i + 1) * (5.6 - q.valve * 2.4)).toFixed(1)).join(''));
    svg.querySelectorAll('.gear').forEach((e) => (e.style.animationPlayState = q.dead ? 'paused' : 'running'));
  },
  steps: [
    ['All good. The relief valve is a little open and holds the pressure in the green.', { fault: 'none' }],
    ['Oil runs out. First the temperature climbs. Only when the pump draws air, the pressure falls.', { fault: 'leak' }],
    ['The relief valve stays open. The pressure drops at once, all other values stay.', { fault: 'open' }],
    ['The sender is wrong. On the gauges this is the same picture as step 3. Look at the real pressure in the drawing.', { fault: 'sender' }],
    ['The temperature sensor fails. A jump to 317 °F that stays is not oil.', { fault: 'heat' }],
  ],
  map: `
<style>.gear{transform-box:fill-box;transform-origin:50% 50%;animation:kdTurn 2.4s linear infinite}.gear.l{animation-direction:reverse}@keyframes kdTurn{to{transform:rotate(360deg)}}</style>
<clipPath id="sumpShape"><path d="M58 324H382L364 386H76Z"/></clipPath><path class="box" d="M58 324H382L364 386H76Z"/><rect class="level" x="58" y="340" width="324" height="46" fill="#a9782b" opacity=".85" clip-path="url(#sumpShape)"/>
<text x="220" y="362" class="mid">In the sump: <tspan class="big" data-say="qt"></tspan></text>
<path class="bad" data-on="leak" d="M150 390l-4 9M166 390l-4 9M182 390l-4 9" stroke="#ffb95e"/>
<path class="w" data-on="suck" d="M110 372V270"/><path d="M98 374H122" stroke="#dbe9f3" stroke-width="5" stroke-dasharray="2 3"/>
<rect class="box" x="74" y="222" width="72" height="48" rx="9"/><g class="gear l"><circle cx="97" cy="246" r="13" fill="#2a4356" stroke="#a9c4d7" stroke-width="5" stroke-dasharray="4 3.4"/></g><g class="gear"><circle cx="123" cy="246" r="13" fill="#2a4356" stroke="#a9c4d7" stroke-width="5" stroke-dasharray="4 3.4"/></g><text x="66" y="250" class="end dim">Pump</text>
<path class="w" data-on="flow" d="M110 222V134H150M250 134H286M336 134H372V200"/><path class="w thin" d="M130 134V100H268V134"/><text x="199" y="93" class="mid dim">Bypass</text>
<rect class="part" x="150" y="112" width="100" height="44" rx="8"/><text x="200" y="131" class="mid">Cooler</text><text x="200" y="148" class="mid dim" data-say="cooler"></text><path class="bad" data-on="air" d="M156 116L244 152"/>
<rect class="part" x="286" y="116" width="50" height="36" rx="6"/><text x="311" y="139" class="mid dim">Filter</text>
<path class="w" data-on="prop" d="M356 134V74"/><rect class="part" x="316" y="26" width="110" height="48" rx="8"/><text x="371" y="46" class="mid">Governor</text><text x="371" y="64" class="mid dim" data-say="prop"></text>
<path class="w" data-on="flow" d="M372 200H176M196 200V234M252 200V234M308 200V234"/><text x="284" y="188" class="mid name">Main gallery</text><text x="252" y="255" class="mid dim">Bearings</text><path class="link" d="M196 262V318M252 262V318M308 262V286"/>
<path class="w" data-on="flow" d="M372 200H410V222"/><path d="M396 222H404M416 222H424" stroke="#dbe9f3" stroke-width="4" stroke-linecap="round"/><path class="box" d="M394 224H426V280H394Z" fill="none"/><circle class="ball" cx="410" cy="231" r="8" fill="#dbe9f3"/><path class="spring" fill="none" stroke="#a9c4d7" stroke-width="2" d="M402 272"/><path class="w green" data-on="spill" d="M394 262H384V322"/><text x="378" y="306" class="end dim">Relief valve</text><path class="bad" data-on="dirt" d="M398 240l6 5M418 238l4 6"/><path class="bad" data-on="shut" d="M398 246l24 16M422 246l-24 16"/>
<circle class="part" cx="166" cy="200" r="10"/><text x="148" y="220" class="dim">Sender</text><text x="144" y="176" data-say="real"></text><path class="link" d="M156 200H136V182H52V100"/><path class="bad" data-on="sender" d="M158 192l16 16M174 192l-16 16"/>
<circle class="part" cx="52" cy="62" r="38"/><path d="M26 76A30 30 0 0 1 36 37" fill="none" stroke="#e5544a" stroke-width="4"/><path d="M38.500 35.300A30 30 0 0 1 67 36" fill="none" stroke="#3fc07f" stroke-width="4"/><g class="needle"><path d="M52 62V36" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g><text x="52" y="88" class="mid big" data-say="psi"></text><text x="52" y="16" class="mid dim">Gauge</text><circle class="lamp red" data-on="low" cx="140" cy="40" r="8"/><text x="156" y="45">OIL PRES LO</text>`,
  more: `
<div class="kd-three">
<section><h3>How it works</h3>
<p>The engine turns the pump. It always gives more oil than the bearings need. Behind the filter sits the relief valve, a valve with a spring. High pressure pushes it open, and the rest of the oil goes back.</p>
<p>So the pressure stays the same while the oil gets less. It is a good sign, but not a measure of how much oil you have. Only the dipstick before the flight shows that.</p>
<p>The governor uses the same oil. It moves the blades, and without oil the RPM rises.</p></section>
<section><h3>In numbers</h3><dl>
<dt>Pressure</dt><dd>green 55 to 95 PSI, red below 25 and from 98</dd>
<dt>Cold start</dt><dd>up to 115 PSI for start and warm-up, says Lycoming</dd>
<dt>Temperature</dt><dd>green 149 to 230 °F, red above 245 °F</dd>
<dt>Quantity</dt><dd>8 qt fit in. Before the flight at least 4 qt for VFR, 6 qt for IFR</dd>
<dt>Sensor failed</dt><dd>a steady 26 °F or 317 °F</dd></dl>
<p>Flight manual [UNVERIFIED — check p.2-5 to 2-6]. School procedures [UNVERIFIED — check p.12 and 74]</p></section>
<section><h3>Four witnesses</h3><ul>
<li><b>Oil temperature.</b> Rises when oil is missing. Normal: the indication is probably wrong. Keep watching. School procedures [UNVERIFIED — check p.10]</li>
<li><b>Cylinder head.</b> Rises too when the oil really is gone. <button type="button" data-show="fault:leak act:on">Show it</button></li>
<li><b>RPM.</b> Rises by itself when the governor gets no oil. School procedures [UNVERIFIED — check p.14]</li>
<li><b>Vibration, metallic noise, smoke, oil that you see running out.</b> Together with a pressure near zero: shut the engine off and land. School procedures [UNVERIFIED — check p.10]</li></ul>
<p>Less power does not repair a leak, but it gives you time. <button type="button" data-show="fault:leak act:less">Show it</button></p></section>
</div>
<h3>Why you keep watching after “probably wrong”</h3>
<p>A relief valve that stays open and a wrong sender give the same picture: low pressure, normal temperatures. You cannot tell them apart in flight. That is why the procedure says <i>probable</i> and tells you to monitor. If the temperatures rise or OIL PRES LO comes on, treat it as real. Compare <button type="button" data-show="fault:open act:on">Relief valve open</button> <button type="button" data-show="fault:sender act:on">Sender wrong</button></p>
<p class="kd-scope">The procedures speak of a warning light for oil pressure. On the G1000 this is the red message OIL PRES LO, below 25 PSI. How fast the oil is lost, how far the values move and how long the engine lasts are examples. The form of the relief valve is simplified. A real engine can fail sooner. The place of the relief valve follows Lycoming 60297-36.</p>`,
};
