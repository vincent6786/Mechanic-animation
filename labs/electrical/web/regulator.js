// "The voltage regulator": the page with the details behind the alternator, address #regulator.
// From the maintenance manual, chapter 24-30: 28 V +- 2.5 %, 70 A above 2100 RPM, the ALT/BAT switch connects the bus to
// pin 1 of the regulator, warnings below 24 V and below 2 A. Everything between these points is an example.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// The most the alternator can give at an engine speed, in ampere.
export const most = (rpm) => 70 * clamp((rpm - 550) / 1550) ** 0.7;

export function solve({ sw, fault, rpm, load }) {
  const spin = fault === 'belt' ? 0 : rpm,
    max = most(spin),
    battery = sw !== 'off' && fault !== 'flat',
    pin = sw === 'alt' && fault !== 'cb' && battery, // the bus reaches pin 1
    field = pin && fault !== 'open',
    live = field && max > 2,
    need = load + 3; // 3 A charge the battery
  let volts = !battery ? 0 : 24.6 - 0.022 * load,
    amps = 0,
    percent = 0;
  if (field) percent = fault === 'full' || !live ? 100 : clamp(15 + (85 * need) / max, 0, 100);
  if (live) {
    amps = Math.min(max, need);
    volts = max >= need ? 28 : 25.6 - 2.6 * (1 - max / need);
    if (fault === 'full' && max > need) {
      volts = 28 + (11 * (max - need)) / 70;
      amps = Math.min(max, need + (volts - 28) * 3);
    }
  }
  const low = volts > 0 && volts < 24,
    out = volts > 0 && amps < 2,
    short = live && max < need;
  return {
    volts,
    amps,
    percent,
    on: {
      belt: spin > 0,
      rotor: field,
      out: live,
      bat: battery,
      pin,
      field,
      sense: volts > 0,
      load: volts > 0,
      bus: volts > 0,
      out_: out,
      low,
      beltGone: fault === 'belt',
      wireGone: fault === 'open',
      flat: fault === 'flat',
    },
    open: { sw: sw !== 'alt', cb: fault === 'cb', relay: sw === 'off' },
    charge: live && !short,
    text: {
      amps: live ? amps.toFixed(0) + ' A' : '0 A',
      volts: volts.toFixed(1) + ' V',
      bat: fault === 'flat' ? 'flat' : !battery ? 'cut off' : live && !short ? 'is charged' : live ? 'helps out' : 'feeds the bus',
      load: volts ? load + ' A' : 'no power',
      reg: !pin ? 'No power at pin 1' : fault === 'full' ? 'Field always full' : 'Field ' + percent.toFixed(0) + '%',
      rpm: rpm ? rpm.toFixed(0) + ' RPM' : 'stopped',
    },
    now: words({ sw, fault, rpm, load, live, short, volts, low, battery, max }),
  };
}
function words({ sw, fault, rpm, load, live, short, volts, low, battery, max }) {
  if (fault === 'flat')
    return 'The battery is flat, so the bus has no voltage for pin 1. Without field current the rotor is no magnet. The engine turns the alternator, but it gives nothing.';
  if (!battery) return 'ALT and BAT are off. The battery relay is open, the bus is dead, and the regulator has no power.';
  if (fault === 'belt' && sw === 'alt')
    return 'The belt is broken. The regulator sends full field current, but the rotor stands still. 0 A, ALTERNATOR comes on, and the battery feeds everything.';
  if (fault === 'cb' && sw === 'alt')
    return 'The control breaker is out. Pin 1 has no power, so there is no field current. The rotor turns, but it is no magnet: 0 A. This is why the checklist starts with the breakers.';
  if (fault === 'open' && sw === 'alt')
    return 'The regulator wants to send field current, but the wire is open. The alternator turns and gives nothing. ALT OFF and ON does not help.';
  if (fault === 'full' && sw === 'alt' && volts > 32)
    return volts.toFixed(1) + ' V. The field stays full, whatever the regulator senses. More than 32 V harms the battery and the equipment. ESS BUS ON, then ALT OFF: this takes the power from pin 1, and the field dies.';
  if (fault === 'full' && sw === 'alt')
    return 'The field stays full. At this speed and load the voltage is still below 32 V. Add RPM or take load away, and it climbs.';
  if (sw !== 'alt')
    return rpm
      ? 'The engine turns the alternator, but ALT is off. Without field current the rotor is no magnet, so nothing comes out. The battery feeds the bus.'
      : 'The battery feeds the bus with about 24 V. The alternator stands still. ' + (low ? 'The voltage is below 24 V: LOW VOLTS comes on.' : 'ALTERNATOR is on because it gives 0 A.');
  if (!live)
    return rpm ? 'The alternator turns too slowly to give power. The field is full, and the battery feeds the bus.' : 'The engine stands still. The field coil only takes current from the battery.';
  if (short)
    return 'At ' + rpm + ' RPM the alternator can give about ' + max.toFixed(0) + ' A. The equipment wants more, so the battery helps and the voltage falls' + (low ? ' below 24 V: LOW VOLTS.' : '.') + ' More RPM or less load brings back 28 V.';
  return 'The regulator holds 28 V. It needs ' + (load > 45 ? 'a strong' : rpm > 1800 && load < 30 ? 'only a weak' : 'a medium') + ' field: more load needs more field current, more RPM needs less.';
}

export const page = {
  key: 'regulator',
  eyebrow: 'Alternator &nbsp;/&nbsp; Control',
  title: 'The voltage regulator',
  leave: 'Back to the buses',
  intro:
    'The engine turns the alternator at every speed from idle to full power, but the bus always wants 28 V. One box makes that happen. It changes the strength of the magnet inside the alternator. Choose what you switch and what fails, then move RPM and load.',
  tall: 372,
  label:
    'The alternator with its belt and field coil, the main bus, the battery with its relay, the ALT switch, the control breaker and the voltage regulator. The text beside the drawing says what happens now.',
  start: { sw: 'alt', fault: 'none', rpm: 2400, load: 32 },
  reset: { fault: 'none' },
  rows: [
    { k: 'sw', name: 'ALT/BAT switch', options: [['off', 'Both OFF'], ['bat', 'BAT only'], ['alt', 'BAT and ALT']] },
    {
      k: 'fault',
      name: 'Condition',
      options: [['none', 'All good'], ['cb', 'Control breaker out'], ['belt', 'Belt broken'], ['open', 'Field wire open'], ['full', 'Field stays full'], ['flat', 'Battery flat']],
    },
    { k: 'rpm', name: 'Engine', range: [0, 2700, 50], say: (v) => (v ? v + ' RPM' : 'stopped') },
    { k: 'load', name: 'Equipment', range: [5, 60, 1], say: (v) => v + ' A' },
  ],
  meters: [
    { k: 'volts', name: 'Voltage', unit: 'V', digits: 1, lo: 18, hi: 38, bands: [[18, 24.1, 'red'], [24.1, 25.1, 'yellow'], [25.1, 30, 'green'], [30, 32, 'yellow'], [32, 38, 'red']] },
    { k: 'amps', name: 'Alternator', unit: 'A', lo: 0, hi: 80, bands: [[0, 2, 'red'], [2, 75, 'green'], [75, 80, 'yellow']] },
    { k: 'percent', name: 'Field current', unit: '%', lo: 0, hi: 100, bands: [] },
  ],
  solve,
  paint(svg, state, q) {
    svg.querySelector('.rotor').style.animationDuration = q.on.belt ? 2200 / (state.rpm + 200) + 's' : '0s';
    svg.querySelector('.glow').style.opacity = q.on.rotor ? 0.15 + q.percent / 125 : 0;
    svg.querySelector('[data-on=bat]').classList.toggle('back', q.charge);
    svg.querySelector('.field').style.setProperty('--pace', 1.5 - q.percent / 85 + 's');
  },
  steps: [
    ['BAT on, engine stopped. The battery feeds the bus. The alternator gives nothing.', { sw: 'bat', fault: 'none', rpm: 0, load: 12 }],
    ['The engine runs, ALT still off. The rotor turns, but it is no magnet yet. Still 0 A.', { sw: 'bat', fault: 'none', rpm: 1000, load: 12 }],
    ['ALT on. The switch connects the bus to pin 1. The regulator sends current through the field coil, and the rotor becomes a magnet.', { sw: 'alt', fault: 'none', rpm: 1000, load: 12 }],
    ['More RPM. The voltage wants to rise. The regulator senses it and makes the field weaker. 28 V again.', { sw: 'alt', fault: 'none', rpm: 2400, load: 12 }],
    ['More load. The voltage wants to fall. The regulator makes the field stronger. 28 V again.', { sw: 'alt', fault: 'none', rpm: 2400, load: 55 }],
  ],
  map: `
<style>.rotor{transform-box:fill-box;transform-origin:50% 50%;animation:kdTurn 1s linear infinite}@keyframes kdTurn{to{transform:rotate(360deg)}}.glow{fill:#c9b6ff;filter:blur(5px)}.busbar{stroke:#4b6679;stroke-width:8;stroke-linecap:round}.busbar.on{stroke:#d99a4c}</style>
<path class="w thin yellow" data-on="belt" d="M34 66L122 72M34 102L122 96"/>
<path class="bad" data-on="beltGone" d="M70 74l14 20M84 74l-14 20"/>
<circle class="part" cx="34" cy="84" r="18"/><text x="34" y="122" class="mid dim">Engine</text>
<circle class="part" cx="128" cy="84" r="46"/><circle class="box" cx="128" cy="84" r="31"/>
<circle class="glow" cx="128" cy="84" r="27"/>
<g class="rotor"><circle cx="128" cy="84" r="24" fill="#22394c" stroke="#a9c4d7" stroke-width="1.6"/><path d="M112 84c0-9 6-9 6 0s6 9 6 0 6-9 6 0 6 9 6 0 6-9 8 0" fill="none" stroke="#c9b6ff" stroke-width="2.4"/></g>
<text x="128" y="26" class="mid name">Alternator</text>
<path class="w violet field" data-on="field" d="M24 330H10V146H128V109"/><path class="bad" data-on="wireGone" d="M62 138l12 16M74 138l-12 16"/>
<path class="w green" data-on="out" d="M174 84H206V196"/><text x="216" y="100">Output</text><text x="216" y="119" class="big" data-say="amps"></text>
<rect class="part" x="302" y="26" width="110" height="46" rx="8"/><text x="357" y="46" class="mid">Battery</text><text x="357" y="63" class="mid dim" data-say="bat"></text><path class="bad" data-on="flat" d="M306 30L408 68"/>
<path class="w blue" data-on="bat" d="M357 72V108M357 142V196"/><path class="blade up" data-blade="relay" d="M357 110V140"/><text x="368" y="130" class="dim">Relay</text>
<path class="busbar" data-on="bus" d="M30 200H414"/><text x="218" y="184" class="name">Main bus</text><text x="284" y="185" class="big" data-say="volts"></text>
<path class="w blue" data-on="load" d="M357 206V232"/><rect class="part" x="302" y="232" width="110" height="44" rx="8"/><text x="357" y="251" class="mid">Equipment</text><text x="357" y="268" class="mid dim" data-say="load"></text>
<path class="w" data-on="pin" d="M58 206V214M58 240V252M58 276V300"/><path class="blade up" data-blade="sw" d="M58 214V240"/><path class="blade up" data-blade="cb" d="M58 252V276"/>
<text x="72" y="232">ALT switch</text><text x="72" y="269">Control breaker</text>
<path class="w blue thin" data-on="sense" d="M222 206V300"/><text x="214" y="290" class="end dim">senses the volts</text>
<rect class="box" x="24" y="300" width="226" height="62" rx="10"/><text x="137" y="324" class="mid name">Voltage regulator</text><text x="137" y="347" class="mid" data-say="reg"></text><text x="44" y="314" class="dim mid">1</text>
<path class="link" d="M250 318H288M250 346H288"/><circle class="lamp red" data-on="out_" cx="298" cy="318" r="8"/><text x="314" y="323">ALTERNATOR</text><circle class="lamp amber" data-on="low" cx="298" cy="346" r="8"/><text x="314" y="351">LOW VOLTS</text>`,
  more: `
<div class="kd-three">
<section><h3>How it works</h3>
<p>The rotor is a magnet that you can switch. Current through its field coil makes it strong or weak. The turning magnet makes power in the fixed windings around it.</p>
<p>The regulator measures the bus voltage all the time. Too low: more field current. Too high: less. You never do this by hand.</p>
<p>So the alternator needs two things: an engine that turns it, and a little power from the bus for the field.</p></section>
<section><h3>In numbers</h3><dl>
<dt>Holds</dt><dd>28 V ± 2.5%, so 27.3 to 28.7 V</dd>
<dt>Alternator</dt><dd>70 A all the time, above 2,100 RPM</dd>
<dt>LOW VOLTS</dt><dd>on below 24 V, off again above 25 V</dd>
<dt>ALTERNATOR</dt><dd>on when it gives less than 2 A</dd>
<dt>To work</dt><dd>engine running, ALT/BAT on, and five breakers in: battery, alternator, control, protection, voltage sense</dd>
<dt>Place</dt><dd>regulator in the engine bay, alternator at the front of the engine</dd></dl>
<p>Maintenance manual [UNVERIFIED — check chapter 24-30]</p></section>
<section><h3>Why the checklists work</h3><ul>
<li><b>Alternator failure: check the breakers, then ALT OFF and ON.</b> Both steps aim at pin 1. Power comes back to the regulator, and the field can start again. A broken belt or field wire stays broken. School procedures [UNVERIFIED — check p.37] <button type="button" data-show="sw:alt fault:cb rpm:2400 load:32">Show it</button></li>
<li><b>Warning at idle on the ground: 1,200 RPM, loads OFF.</b> The alternator turns too slowly for the load. School procedures [UNVERIFIED — check p.38] <button type="button" data-show="sw:alt fault:none rpm:650 load:32">Show it</button></li>
<li><b>More than 32 V: ESS BUS ON, ALT OFF, battery stays ON.</b> ESS BUS ON takes the essential equipment off the high voltage. ALT OFF takes the power from pin 1, so the field dies. School procedures [UNVERIFIED — check p.39] <button type="button" data-show="sw:alt fault:full rpm:2400 load:20">Show it</button></li>
<li><b>Switch off what you do not need.</b> Without the alternator the voltage falls more slowly. <button type="button" data-show="sw:alt fault:belt rpm:2400 load:45">Show it</button></li></ul></section>
</div>
<p class="kd-scope">The manual gives the switch, pin 1, the limits and the jobs of the regulator. The manual says it also protects the alternator, but not how. How rotor and field work is the same in every alternator of this kind. How many ampere it gives below 2,100 RPM, the battery voltage, the field in percent and how high the voltage climbs with a full field are examples. The drawing leaves out the Essential bus and the breakers for battery, alternator, protection and sense.</p>`,
};
