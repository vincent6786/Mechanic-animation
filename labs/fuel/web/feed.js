// "Two pumps, two vents": the page with the details behind the fuel supply, address #feed.
// From the flight manual 7.10 and the maintenance manual 28: pumps in line, bypass in the electric pump, two vents at
// the outer chamber of each tank. Fuel pressure green from 14 to 35 PSI. Pressures inside the green band are examples.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// Pressure the pumps want to hold, in PSI.
export function wanted({ pump, fault }) {
  const electric = pump === 'on' && fault !== 'electric',
    engine = fault !== 'engine';
  return engine && electric ? 28 : electric ? 26 : engine ? 24 : 0;
}
// Suction in the tank, 0 to 1, towards which the state moves when fuel is used.
export const suction = ({ vents }, flow) => (!flow ? 0 : vents === 'both' ? 1 : vents === 'check' ? 0.14 : 0);
export function read(s) {
  const real = s.p * (1 - clamp((s.vac - 0.55) / 0.35)),
    leak = s.fault === 'leak',
    at = leak ? real * 0.4 : real, // pressure behind the servo falls when fuel runs out through a leak
    runs = real > 7,
    flow = !runs ? 0 : leak ? 17.5 : 9.4;
  return { real, at, runs, flow, shown: s.fault === 'sensor' ? Math.min(at, 6) : at };
}
export function tick(s, dt) {
  const aim = wanted(s),
    { flow } = read(s),
    to = suction(s, flow);
  const p = s.p + (aim - s.p) * (1 - Math.exp(-dt * 2.2)),
    vac = to > s.vac ? Math.min(to, s.vac + dt * (to > 0.5 ? 0.07 : 0.2)) : s.vents === 'both' ? s.vac : Math.max(to, s.vac - dt * 1.4);
  const moved = Math.abs(p - s.p) > 0.002 || Math.abs(vac - s.vac) > 1e-5;
  s.p = moved ? p : aim;
  s.vac = vac;
  return moved;
}
export function solve(s) {
  const r = read(s),
    electric = s.pump === 'on' && s.fault !== 'electric',
    low = r.shown < 14;
  return {
    psi: r.shown,
    gph: r.flow,
    electric,
    ...r,
    on: {
      feed: r.flow > 0,
      through: electric && r.flow > 0,
      round: !electric && r.flow > 0,
      engine: r.runs,
      electric,
      shaft: s.fault !== 'engine' && r.runs,
      low,
      high: r.flow > 15,
      leak: s.fault === 'leak' && r.flow > 0,
      capBad: s.vents === 'cap' || s.vents === 'both',
      checkBad: s.vents === 'check' || s.vents === 'both',
      capAir: r.flow > 0 && s.vents !== 'cap' && s.vents !== 'both',
      checkAir: r.flow > 0 && s.vents !== 'check' && s.vents !== 'both',
      engineBad: s.fault === 'engine',
      electricBad: s.fault === 'electric',
      sensorBad: s.fault === 'sensor',
      deep: s.vac > 0.3,
    },
    open: { bypass: !electric && r.flow > 0 },
    text: {
      tank: s.vac > 0.3 ? 'suction builds up' : s.vents === 'check' ? 'little air comes in' : 'air comes in',
      electric: s.fault === 'electric' ? 'dead' : electric ? 'pushes' : 'off: bypass',
      mech: s.fault === 'engine' ? 'dead' : r.runs ? 'works' : 'stopped',
      run: r.runs ? (s.fault === 'leak' ? 'loses power' : 'runs') : 'no fuel',
      psi: r.shown.toFixed(0) + ' PSI',
    },
    now: words(s, r, electric),
  };
}
function words(s, r, electric) {
  const { fault, vents, vac } = s,
    aim = wanted(s);
  if (vents === 'both') {
    if (!r.runs) return 'No air can come in, so the suction in the tank holds the fuel back. The pumps cannot pull more. Electric pump ON, then change to the other tank: it has its own vents.';
    if (vac > 0.5) return 'The suction in the tank grows with every gallon. The pumps pull against it, and the fuel pressure falls. Electric pump ON, then change to the other tank: it has its own vents.';
    return 'Both vents are blocked. Fuel leaves the tank, but no air takes its place. At first you notice nothing. Time runs fast here.';
  }
  if (fault === 'engine')
    return electric
      ? 'The engine pump is dead. The electric pump pushes the fuel through it, and the engine runs on. Without this pump it would stop, so it stays ON.'
      : aim < 1 && r.runs ? 'The engine pump has just failed, and the electric pump is OFF. The pressure falls.' : 'Nothing moves the fuel now. Switch the electric pump ON.';
  if (fault === 'electric')
    return 'The electric pump is dead. Its bypass opens, and the engine pump pulls the fuel through. The engine runs as before, but you have no reserve for landing or a tank change.';
  if (fault === 'leak')
    return (electric ? '' : 'First the electric pump ON. ') + 'Low pressure together with a high fuel flow: there is possibly a leak between the servo and the injectors. Land on the nearest suitable airfield.';
  if (fault === 'sensor')
    return (electric ? '' : 'First the electric pump ON. ') + 'The pressure shows low, but the fuel flow is normal and the engine runs smoothly. So the indication is probably wrong. Watch for rough running or a loss of power.';
  if (vents === 'check')
    return 'The check valve is blocked. The thin capillary still lets air in, and the engine gets its fuel. That is why there are two vents.';
  if (vents === 'cap')
    return 'The capillary is blocked. Fuel leaves, and air comes in through the check valve. But in a climb or in the sun, air cannot get out any more: the check valve lets nothing out.';
  return electric
    ? 'Both pumps work in line. The electric pump pushes, the engine pump takes over from it. If one fails now, you do not even notice.'
    : 'The engine pump pulls the fuel through the bypass of the electric pump and pushes it to the servo. This is the normal state in cruise.';
}

const valve = (x, y, key) => `<g class="flapvalve" data-valve="${key}"><path d="M${x} ${y - 11}V${y + 11}" stroke="#a9c4d7" stroke-width="3.5" stroke-linecap="round"/></g>`;
export const page = {
  key: 'feed',
  eyebrow: 'Fuel &nbsp;/&nbsp; Supply',
  title: 'Two pumps, two vents',
  leave: 'Back to the fuel lab',
  intro:
    'The engine must get fuel even when one part fails. So two pumps stand in one line, and two vents let air into each tank. Switch the electric pump, let one part fail or block a vent, and compare fuel pressure with fuel flow.',
  tall: 404,
  label:
    'A wing tank with two vents, the selector, the gascolator, the electric pump with its bypass, the engine pump with its membrane and two valves, the servo and the engine. The text beside the drawing says what happens now.',
  start: { pump: 'off', fault: 'none', vents: 'open', p: 24, vac: 0 },
  reset: { fault: 'none', vents: 'open' },
  rows: [
    { k: 'pump', name: 'Electric pump', options: [['off', 'OFF'], ['on', 'ON']] },
    { k: 'fault', name: 'Condition', options: [['none', 'All good'], ['engine', 'Engine pump dead'], ['electric', 'Electric pump dead'], ['leak', 'Leak behind the servo'], ['sensor', 'Pressure shows wrong']] },
    { k: 'vents', name: 'Vents of this tank', options: [['open', 'Both open'], ['check', 'Check valve blocked'], ['cap', 'Capillary blocked'], ['both', 'Both blocked']] },
  ],
  meters: [
    { k: 'psi', name: 'Fuel pressure', unit: 'PSI', lo: 0, hi: 40, bands: [[0, 14, 'red'], [14, 35, 'green'], [35, 40, 'red']] },
    { k: 'gph', name: 'Fuel flow', unit: 'GPH', digits: 1, lo: 0, hi: 24 },
  ],
  solve,
  tick,
  changed(s, patch) {
    // Work on the vents starts with a tank without suction, except when they stay blocked.
    if ('vents' in patch && patch.vents !== 'both') s.vac = Math.min(s.vac, 0.999);
    if (patch.vents === 'both' && s.vac > 0.3) s.vac = 0;
  },
  paint(svg, s, q) {
    svg.querySelector('.vane').style.animationPlayState = q.electric ? 'running' : 'paused';
    svg.querySelector('.membrane').style.animationPlayState = q.on.shaft ? 'running' : 'paused';
    svg.querySelector('.cushion').style.opacity = clamp(q.vac ?? s.vac * 1.1) * 0.55;
    svg.querySelectorAll('[data-valve]').forEach((e) => (e.style.transform = q.flow ? (e.dataset.valve === 'mech' ? 'rotate(24deg)' : '') : ''));
  },
  steps: [
    ['Cruise. The electric pump is OFF. Its bypass is open, and the engine pump pulls the fuel through.', { pump: 'off', fault: 'none', vents: 'open' }],
    ['Before take-off, landing and a tank change you switch the electric pump ON. Now two pumps push.', { pump: 'on', fault: 'none', vents: 'open' }],
    ['The engine pump fails. The electric pump pushes the fuel through the dead pump. The engine runs on.', { pump: 'on', fault: 'engine', vents: 'open' }],
    ['The same failure with the electric pump OFF: the pressure goes to zero, and the engine stops.', { pump: 'off', fault: 'engine', vents: 'open' }],
    ['Both vents of the tank are blocked. The pumps are good, but the tank does not let its fuel go.', { pump: 'on', fault: 'none', vents: 'both' }, { vac: 0 }],
  ],
  map: `
<style>.vane{transform-box:fill-box;transform-origin:50% 50%;animation:kdTurn 1.1s linear infinite}@keyframes kdTurn{to{transform:rotate(360deg)}}.membrane{transform-box:fill-box;transform-origin:50% 0;animation:kdBeat .8s ease-in-out infinite alternate}@keyframes kdBeat{from{transform:scaleY(-.9)}to{transform:scaleY(1)}}.flapvalve{transform-box:fill-box;transform-origin:50% 0;transition:transform .2s}</style>
<path d="M14 50H190V132H14Z" class="box" rx="8"/><path d="M15 78H189V131H15Z" fill="#7b5a22" opacity=".75"/><path d="M15 78H189" stroke="#ffb95e" stroke-width="2"/><rect class="cushion" x="15" y="51" width="174" height="27" fill="#ff8276"/>
<text x="102" y="102" class="mid name">Wing tank</text><text x="102" y="120" class="mid dim" data-say="tank"></text>
<path class="w thin blue" data-on="capAir" d="M36 14V64"/><text x="46" y="26" class="dim">Capillary</text><path class="bad" data-on="capBad" d="M28 32l16 12M44 32l-16 12"/>
<path class="w blue" data-on="checkAir" d="M168 14V64"/><text x="152" y="44" class="dim end">Check valve</text><path class="bad" data-on="checkBad" d="M160 32l16 12M176 32l-16 12"/>
<path class="w" data-on="feed" d="M60 132V172M60 196V222M60 262V304H92"/>
<circle class="part" cx="60" cy="184" r="13"/><path d="M60 175V190" stroke="#dbe9f3" stroke-width="4" stroke-linecap="round"/><text x="82" y="189" class="dim">Selector</text>
<path class="part" d="M44 222H76V244C76 258 66 262 60 262S44 258 44 244Z"/><text x="84" y="246" class="dim">Gascolator</text>
<rect class="box" x="92" y="264" width="130" height="104" rx="10"/><text x="157" y="388" class="mid name">Electric pump</text><text x="157" y="282" class="mid dim" data-say="electric"></text>
<path class="w" data-on="through" d="M92 304H124M166 304H222"/><circle class="part" cx="145" cy="304" r="17" data-on="electric"/><g class="vane"><path d="M145 289V319M130 304H160" stroke="#dbe9f3" stroke-width="3" stroke-linecap="round"/></g><path class="bad" data-on="electricBad" d="M130 290l30 28M160 290l-30 28"/>
<path class="w" data-on="round" d="M104 304V348H140M176 348H210V304"/><path class="blade calm" data-blade="bypass" d="M142 348H174"/><text x="157" y="362" class="mid dim">Bypass</text>
<path d="M238 150V396" stroke="#5b7284" stroke-width="5" stroke-dasharray="2 7"/><text x="246" y="160" class="dim">Firewall</text>
<path class="w" data-on="feed" d="M222 304H256"/>
<rect class="box" x="256" y="238" width="170" height="130" rx="10"/><text x="341" y="388" class="mid name">Engine pump</text><text x="341" y="256" class="mid dim" data-say="mech"></text>
<path class="w" data-on="feed" d="M256 304H290M392 304H408V200"/><path d="M290 276H392V318H290Z" fill="#12283a" stroke="#48667d"/>${valve(296, 297, 'mech')}${valve(386, 297, 'mech')}
<path class="membrane" d="M292 318C312 318 322 338 341 338S370 318 390 318" fill="none" stroke="#ffb95e" stroke-width="4"/><path class="link" d="M341 340V362"/><path class="bad" data-on="engineBad" d="M322 292l38 32M360 292l-38 32"/>
<text x="250" y="212" class="dim">Servo</text><rect class="part" x="292" y="160" width="134" height="40" rx="8"/><text x="359" y="177" class="mid">Pressure</text><text x="359" y="194" class="mid big" data-say="psi"></text><path class="bad" data-on="sensorBad" d="M298 164L420 196"/>
<path class="w" data-on="feed" d="M359 160V112"/><g data-on="leak" class="bad"><path d="M368 140l16-5M368 146l18 3M367 152l14 9" stroke="#ffb95e"/></g>
<rect class="part" x="292" y="60" width="134" height="52" rx="10" data-on="engine"/><text x="359" y="82" class="mid name">Engine</text><text x="359" y="101" class="mid" data-say="run"></text>
<circle class="lamp red" data-on="low" cx="300" cy="24" r="8"/><text x="316" y="29">FUEL PRES LO</text>`,
  more: `
<div class="kd-three">
<section><h3>How it works</h3>
<p>The engine turns its own pump. A membrane moves up and down, and two valves let the fuel go only one way.</p>
<p>The electric pump sits before it in the same line. When it stands still, a bypass inside it opens. So a pump that is off or dead never closes the line.</p>
<p>A tank needs air for every gallon that leaves it. The check valve lets air in and nothing out. The capillary is a thin tube that is always open. It works both ways and is the reserve.</p></section>
<section><h3>In numbers</h3><dl>
<dt>Pressure</dt><dd>green from 14 to 35 PSI. G1000 supplement [UNVERIFIED — check p.2-1 to 2-7]</dd>
<dt>Electric pump</dt><dd>on the Main bus, 5 A breaker. It is off after ESS BUS ON</dd>
<dt>Places</dt><dd>electric pump under the cockpit floor, engine pump at the rear of the engine</dd>
<dt>Vents</dt><dd>two for each tank, below the wing at the outer chamber</dd>
<dt>Drain</dt><dd>a torn membrane lets fuel out through a clear tube below the engine pump</dd></dl>
<p>Maintenance manual [UNVERIFIED — check chapter 28-00 and 28-20]</p></section>
<section><h3>Why the procedures work</h3><ul>
<li><b>Pump ON for take-off, landing and a tank change.</b> Close to the ground there is no time to find a dead pump. <button type="button" data-show="pump:on fault:engine vents:open">Show it</button></li>
<li><b>Pump ON from 5,000 ft density altitude.</b> High up, fuel under suction can make vapour bubbles. The electric pump pushes, so there is less suction. School procedures [UNVERIFIED — check p.90 to 93]</li>
<li><b>Low pressure: look at the fuel flow.</b> High flow: possibly a leak. <button type="button" data-show="pump:on fault:leak vents:open">Show it</button> Normal flow and a smooth engine point to the indication. <button type="button" data-show="pump:on fault:sensor vents:open">Show it</button> School procedures [UNVERIFIED — check p.17]</li>
<li><b>Look at the vents in the walk-around.</b> Two blocked vents can stop a good engine with a full tank. <button type="button" data-show="pump:on fault:none vents:both vac:0">Show it</button></li></ul></section>
</div>
<p class="kd-scope">The manuals give the order of the parts, the bypass, the two vents and the limits. The pressures inside the green band, the fuel flow, the size of the leak and the time until the tank stops giving fuel are examples. In the lab, the view Pumps shows both pumps cut open.</p>`,
};
