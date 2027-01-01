// "The flap drive": the page with the details behind the flap switch, address #flapdrive.
// From the flight manual 7.3.2 and the maintenance manual 27-50: three positions, five micro switches on the actuator,
// limit switches at UP and LDG, a mechanical stop, and the breaker that trips when the motor runs against it.
export const aims = { up: 0, to: 20, ldg: 42 };
export const LIMIT = [-1.5, 43.5], // a limit switch opens here
  STOP = [-2.6, 44.8]; // the mechanical stop
const SPEED = 6, // degrees in one second, an example
  near = (a, b) => Math.abs(a - b) < 0.05;

// Which way the motor turns now: 1 down, -1 up, 0 stopped. 2 means that it pushes against the mechanical stop.
export function drive({ want, fault, pos, dir, tripped }) {
  if (fault === 'power' || fault === 'motor' || tripped) return 0;
  const sticks = (want === 'to' && fault === 'to') || (want === 'ldg' && (fault === 'ldg' || fault === 'both'));
  if (!sticks) return near(pos, aims[want]) ? 0 : Math.sign(aims[want] - pos);
  const way = want === 'ldg' ? 1 : dir || 1;
  if (fault === 'both') return pos >= STOP[1] - 0.05 ? 2 : way;
  return pos >= LIMIT[1] - 0.05 || pos <= LIMIT[0] + 0.05 ? 0 : way;
}
export function changed(s, patch) {
  if ('want' in patch || 'fault' in patch || 'pos' in patch) {
    s.dir = Math.sign(aims[s.want] - s.pos);
    s.stall = 0;
    if ('fault' in patch) s.tripped = false; // only another case brings the breaker back
  }
}
export function tick(s, dt) {
  const way = drive(s);
  if (!way) return false;
  if (way === 2) {
    s.stall += dt;
    if (s.stall > 1.3) s.tripped = true;
    return true;
  }
  const sticks = drive({ ...s, pos: aims[s.want] }) !== 0,
    to = sticks ? (s.fault === 'both' ? STOP : LIMIT)[way > 0 ? 1 : 0] : aims[s.want];
  s.pos = way > 0 ? Math.min(to, s.pos + SPEED * dt) : Math.max(to, s.pos - SPEED * dt);
  return true;
}
// Lights beside the switch: one when a position is reached, two in between.
export function lights({ pos, fault, tripped }) {
  const on = { up: pos < 19.95, to: pos > 0.05 && pos < 41.95, ldg: pos > 20.05 };
  if (fault === 'power' || tripped) return { up: false, to: false, ldg: false };
  if (fault === 'light') on.to = false;
  return on;
}
export function solve(s) {
  const way = drive(s),
    lamp = lights(s),
    live = s.fault !== 'power' && !s.tripped,
    moving = way === 1 || way === -1;
  return {
    angle: Math.max(0, s.pos),
    current: way === 2 ? 3.6 : moving ? 1 : 0,
    way,
    on: {
      feed: live,
      motor: !!way,
      up: lamp.up,
      to: lamp.to,
      ldg: lamp.ldg,
      toBad: s.fault === 'to',
      ldgBad: s.fault === 'ldg' || s.fault === 'both',
      limBad: s.fault === 'both',
      motorBad: s.fault === 'motor',
      pUp: s.pos < 0.3,
      pTo: Math.abs(s.pos - 20) < 0.6,
      pLdg: s.pos > 41.7 && s.pos < 43,
      pLim: s.pos > 43.2,
    },
    open: { cb: !live },
    text: {
      motor: way === 2 ? 'blocked' : way > 0 ? 'runs down' : way < 0 ? 'runs up' : 'stopped',
      angle: Math.max(0, s.pos).toFixed(0) + '°',
      vfe: s.pos > 20.5 ? 'at most 91 KIAS' : s.pos > 0.5 ? 'at most 108 KIAS' : 'flaps UP',
    },
    now: words(s, way),
  };
}
const names = { up: 'UP', to: 'T/O', ldg: 'LDG' };
function words(s, way) {
  const { want, fault, pos, tripped } = s,
    name = names[want],
    there = near(pos, aims[want]),
    between = !near(pos, 0) && !near(pos, 20) && !near(pos, 42);
  if (tripped)
    return 'The breaker has tripped and protects the motor. The flaps stay near LDG, whatever you select. Normal landing. The breaker stays out: one reset only if safety needs it.';
  if (way === 2) return 'Both switches failed to stop the motor. The flaps are at the mechanical stop, and the blocked motor takes a high current.';
  if (fault === 'power')
    return 'The breaker is out, so the motor has no power. The flaps stay where they are' + (between ? ', here between two positions.' : '.') + ' The lights are dark. Look at the flaps.';
  if (fault === 'motor')
    return there ? 'The motor is dead, but you do not see it yet. Choose another position.' : 'You chose ' + name + ', but the motor does not turn. The lights still show where the flaps are. Keep the speed in the white arc and try all positions.';
  if (fault === 'to' && want === 'to')
    return way
      ? 'The cam ' + (Math.abs(pos - 20) < 3 ? 'presses the T/O switch, but it does not open.' : 'moves along, and the T/O switch will not open.') + ' The motor runs on.'
      : 'The motor ran past T/O, and a limit switch stopped it. T/O cannot be used, but UP and LDG still work. That is why the checklist tries all positions.';
  if (fault === 'ldg' && want === 'ldg' && !way) return 'The LDG switch did not open. The limit switch just behind it stopped the motor. You notice nothing.';
  if (fault === 'light' && near(pos, 20)) return 'The flaps are in T/O, but the light is dark. Look out at the flaps: the position is right, only the indication is wrong.';
  if (way && want === 'ldg' && pos > 41.95) return 'The cam presses the LDG switch, but it does not open. The motor runs on.';
  if (way)
    return (way > 0 ? 'The motor turns the spindle, and the nut pushes the flaps down.' : 'The motor turns the other way, and the nut pulls the flaps up.') + (fault === 'light' && lights(s).to !== true ? '' : ' Two lights: the flaps are between two positions.');
  return 'The cam presses the ' + name + ' switch. It cut the power, so the motor stands still. One light: ' + name + '. The spindle holds the flaps against the air.';
}

// Place of the nut on the spindle.
const X = (pos) => 134 + pos * 3.7;
const micro = (pos, y, name, key, bad) =>
  `<g><rect class="part" x="${X(pos) - 12}" y="${y}" width="24" height="15" rx="3" data-on="${key}"/><path class="bad" data-on="${bad}" d="M${X(pos) - 9} ${y + 1}l18 13M${X(pos) + 9} ${y + 1}l-18 13"/>${name ? `<text x="${X(pos)}" y="${y - 6}" class="mid">${name}</text>` : ''}</g>`;

export const page = {
  key: 'flapdrive',
  eyebrow: 'Flaps &nbsp;/&nbsp; Drive',
  title: 'How the flaps know where to stop',
  leave: 'Back to the controls',
  intro:
    'You choose a position, and the flaps stop there by themselves. Small switches on the drive do that. A nut with a cam moves along a spindle, and the cam presses one switch after the other. Choose a position, then let something fail.',
  tall: 404,
  label:
    'The flap switch with its three lights, the breaker, the motor with its spindle, a nut with a cam, five micro switches, the mechanical stop and the flap. The text beside the drawing says what happens now.',
  start: { want: 'to', fault: 'none', pos: 0, dir: 1, stall: 0, tripped: false },
  reset: { fault: 'none' },
  rows: [
    { k: 'want', name: 'Flap switch', options: [['up', 'UP'], ['to', 'T/O'], ['ldg', 'LDG']] },
    {
      k: 'fault',
      name: 'Condition',
      options: [
        ['none', 'All good'],
        ['power', 'Breaker out'],
        ['motor', 'Motor dead'],
        ['to', 'T/O switch sticks'],
        ['ldg', 'LDG switch sticks'],
        ['both', 'LDG and limit stick'],
        ['light', 'T/O light dark'],
      ],
    },
  ],
  meters: [
    { k: 'angle', name: 'Flap angle', unit: '°', lo: 0, hi: 45 },
    { k: 'current', name: 'Motor current', unit: '× normal', digits: 1, lo: 0, hi: 4, bands: [[0, 1.6, 'green'], [1.6, 2.5, 'yellow'], [2.5, 4, 'red']] },
  ],
  solve,
  tick,
  changed,
  paint(svg, s, q) {
    svg.querySelector('.nut').setAttribute('transform', `translate(${X(s.pos).toFixed(2)} 0)`);
    svg.querySelector('.flapwing').setAttribute('transform', `rotate(${Math.max(0, s.pos).toFixed(2)} 268 329)`);
    svg.querySelector('.knob').setAttribute('cy', { up: 42, to: 74, ldg: 106 }[s.want]);
    svg.querySelector('.thread').style.strokeDashoffset = (-s.pos * 7).toFixed(1);
    svg.querySelector('.motorwire').classList.toggle('back', q.way < 0);
  },
  steps: [
    ['Switch UP, flaps UP. The cam presses the UP switch, so the motor has no power. One green light.', { want: 'up', fault: 'none' }, { pos: 0 }],
    ['You choose T/O. The motor turns the spindle until the cam presses the T/O switch. On the way two lights are on.', { want: 'to', fault: 'none' }, { pos: 0 }],
    ['You choose LDG. The same again: two lights, then the LDG switch cuts the power, and one light stays.', { want: 'ldg', fault: 'none' }, { pos: 20 }],
    ['The LDG switch sticks. The limit switch behind it stops the motor.', { want: 'ldg', fault: 'ldg' }, { pos: 20 }],
    ['The limit switch fails too. The mechanical stop holds the flaps. The blocked motor takes a high current, and the breaker trips.', { want: 'ldg', fault: 'both' }, { pos: 20 }],
  ],
  map: `
<path class="w" data-on="feed" d="M24 42H66M104 42H130V84"/><path class="blade" data-blade="cb" d="M68 42H102"/><text x="24" y="28" class="name">Essential bus</text><text x="40" y="66" class="dim">Flap breaker</text>
<rect class="box" x="24" y="84" width="196" height="36" rx="8"/><text x="122" y="107" class="mid">Flap control</text>
<rect class="box" x="292" y="14" width="132" height="116" rx="10"/><path d="M316 42V106" stroke="#4b6679" stroke-width="8" stroke-linecap="round"/><circle class="knob" cx="316" cy="42" r="10" fill="#dbe9f3"/>
<text x="338" y="47">UP</text><text x="338" y="79">T/O</text><text x="338" y="111">LDG</text>
<circle class="lamp green" data-on="up" cx="402" cy="42" r="8"/><circle class="lamp white" data-on="to" cx="402" cy="74" r="8"/><circle class="lamp white" data-on="ldg" cx="402" cy="106" r="8"/>
<path class="link" d="M292 102H220"/><path class="link" d="M${X(0)} 146V120M${X(20)} 146V120"/><path class="link" d="M${X(42)} 146V138H200V120"/>
${micro(0, 164, 'UP', 'pUp', 'none_')}${micro(20, 164, 'T/O', 'pTo', 'toBad')}${micro(42, 164, 'LDG', 'pLdg', 'ldgBad')}
${micro(-1.5, 242, '', 'pLimUp', 'none_')}${micro(43.5, 242, '', 'pLim', 'limBad')}<text x="${X(21)}" y="255" class="mid dim">limit switches</text><path class="link" d="M${X(-1.5) + 14} 250H${X(21) - 46}M${X(21) + 46} 250H${X(43.5) - 14}"/>
<path class="w motorwire" data-on="motor" d="M44 120V190"/><rect class="part" x="16" y="190" width="76" height="44" rx="8" data-on="motor"/><text x="54" y="209" class="mid">Motor</text><text x="54" y="226" class="mid dim" data-say="motor"></text><path class="bad" data-on="motorBad" d="M22 194L86 230"/>
<path d="M92 212H316" stroke="#6d8799" stroke-width="9" stroke-linecap="butt"/><path class="thread" d="M92 212H316" stroke="#22394c" stroke-width="9" stroke-dasharray="2 5"/>
<path d="M${X(44.8) + 12} 196V228" stroke="#dbe9f3" stroke-width="5" stroke-linecap="round"/><text x="${X(44.8) + 22}" y="208" class="dim">Mechanical</text><text x="${X(44.8) + 22}" y="224" class="dim">stop</text>
<g class="nut"><rect x="-12" y="196" width="24" height="32" rx="4" fill="#d99a4c" stroke="#ffd39a"/><path d="M-5 196L0 181L5 196ZM-5 228L0 240L5 228Z" fill="#ffd39a"/><path class="link" d="M0 228V292" stroke="#d99a4c"/></g>
<text x="24" y="284" class="dim">Spindle, lever</text><text x="24" y="300" class="dim">and push rods</text>
<path d="M30 336C50 316 130 304 262 318C272 320 274 334 264 339C170 346 60 348 30 336Z" fill="#dbe4ea" stroke="#8ea6b6"/>
<g class="flapwing"><path d="M262 319C300 318 340 326 376 335C340 341 300 342 262 339C256 334 256 324 262 319Z" fill="#f3f7f9" stroke="#8ea6b6"/></g><circle cx="268" cy="329" r="4" fill="#22394c"/>
<text x="424" y="290" class="big end" data-say="angle"></text><text x="424" y="308" class="dim end" data-say="vfe"></text><text x="30" y="380" class="dim">One tube joins both flaps.</text>`,
  more: `
<div class="kd-three">
<section><h3>How it works</h3>
<p>The motor turns a spindle. The nut on it moves a lever, two push rods and the flaps. One tube through the fuselage joins left and right, so they always move together.</p>
<p>Your switch only chooses a position. The micro switch of this position ends the movement. You can let go and fly.</p>
<p>The air pushes the flaps up all the time. In general, a spindle like this does not turn back, so the motor can rest.</p></section>
<section><h3>In numbers</h3><dl>
<dt>UP</dt><dd>0°, green light</dd>
<dt>T/O</dt><dd>20°, white light, at most 108 KIAS</dd>
<dt>LDG</dt><dd>42°, white light, at most 91 KIAS</dd>
<dt>Switches</dt><dd>five micro switches on the drive</dd>
<dt>Place</dt><dd>under the left passenger seat</dd>
<dt>Power</dt><dd>Essential bus, so the flaps also move after you set ESS BUS ON</dd></dl>
<p>Flight manual [UNVERIFIED — check p.7-4 to 7-5]. Maintenance manual [UNVERIFIED — check chapter 27-50]</p></section>
<section><h3>Why the checklist works</h3><ul>
<li><b>Look at the flaps.</b> A light can be wrong. Your eyes are not. <button type="button" data-show="want:to fault:light pos:0">Show it</button></li>
<li><b>Keep the speed in the white arc.</b> The flaps may stand further down than you think. <button type="button" data-show="want:to fault:to pos:0">Show it</button></li>
<li><b>Try all positions of the switch.</b> Each position has its own micro switch. If one fails, the others can still work. <button type="button" data-show="want:up fault:to pos:43.5">Show it</button></li>
<li><b>Only UP or T/O left:</b> faster approach, flat angle. <b>Only LDG left:</b> normal landing. <button type="button" data-show="want:ldg fault:both pos:20">Show it</button></li></ul>
<p>School procedures, abnormal [UNVERIFIED — check p.54]</p></section>
</div>
<p class="kd-scope">The manuals give the positions, the number of switches, the limit switches, the stop and the breaker. This drawing uses three switches for the positions and two for the limits. That is our reading, the manual does not name each one. The drawing takes the lights from the same breaker, which we could not check. Travel time and motor current are examples. The motor and the linkage are also in the lab, in the view Linkage.</p>`,
};
