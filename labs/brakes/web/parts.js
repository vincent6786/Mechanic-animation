export const views = {
  system: ['Hydraulic circuit', [0, 0.01, 0], [0.16, 0.25, 1], 1.33, 0.76, [71]],
  master: ['Pilot · left toe', [0, 0.02, -1.2], [-0.36, 0.18, 1], 0.82, 0.45, [72]],
  disc: ['Left main · cutaway', [-0.1, 0, -2.4], [-0.48, 0.2, 1], 0.69, 0.54, [73]],
  park: ['Parking brake', [0, 0, -3.6], [0.05, 0.24, 1], 0.88, 0.46, [74]],
  taxi: ['Differential braking', [0, 0, -5], [0, 1, 0.53], 1.19, 0.99, [75]],
};
export const parts = {
  reservoir: [
    'Brake fluid reservoirs',
    'Each circuit has its own reservoir on the corresponding copilot master cylinder.',
  ],
  master: [
    'Master cylinder',
    'Pressing a toe pedal drives its master piston. The pilot cylinder sits between the copilot cylinder and the parking valve.',
  ],
  valve: [
    'Parking brake valve',
    'It has two check valves, one per circuit, at the bottom of the control bulkhead. One lever operates both. In lock, toe pressure stays at each caliper after you lift your feet.',
  ],
  caliper: [
    'Main-wheel brake',
    'The wheel turns with a metal disc. The brake assembly squeezes the disc from both sides.',
  ],
  pivot: [
    'Pedal pivot',
    'This model isolates toe movement at the top of the pedal. Rudder travel is omitted.',
  ],
  toe: [
    'Pilot’s left toe pedal',
    'Pressing the top of the pedal moves a pushrod. Select Pilot and change Left toe to watch the stroke.',
  ],
  ram: [
    'Piston and seals',
    'The piston isolates the upstream connection and pressurizes the fluid ahead of it. Seal motion is enlarged.',
  ],
  fluid: [
    'Brake fluid',
    'The real fluid is red (MIL-H-5606A); blue and amber here only separate the two circuits. It transmits pressure and does not circulate. Brightness indicates pressure.',
  ],
  spring: ['Return spring', 'The spring represents the master piston’s return as you relax pedal force.'],
  disc: [
    'Wheel-mounted disc',
    'The disc rotates with the main-wheel hub. Friction at the linings opposes its rotation.',
  ],
  axle: [
    'Axle and torque support',
    'The fixed support reacts braking torque while the disc turns with the wheel.',
  ],
  pad: [
    'Pressure plate and piston',
    'Pressure drives the piston and lining toward the disc. The teaching gap is exaggerated.',
  ],
  bridge: [
    'Sliding caliper and back plate',
    'The reaction on the housing draws the opposite lining toward the disc. Both faces carry braking force.',
  ],
  console: [
    'Center console',
    'The parking brake control sits below the instrument panel. Its travel is enlarged here.',
  ],
  lever: [
    'Parking lever',
    'The upper position releases the parking brake. The lower position selects lock. The lever alone supplies no hydraulic pressure.',
  ],
  cable: [
    'Bowden cable',
    'A sheathed cable links the cockpit lever to the valve arm. This layout shortens the cable.',
  ],
  arm: [
    'Valve operating arm',
    'The arm operates both pressure-retaining channels. The two hydraulic circuits stay separate.',
  ],
  gate: [
    'Return path indicator',
    'Mint bars represent the two return paths in lock. They are symbols for the valve function, not detailed valve internals.',
  ],
  nose: [
    'Free-castering nosewheel',
    'The nosewheel follows the turn. No brake or direct pedal steering linkage acts on this wheel.',
  ],
  struts: [
    'Ground turning tendency',
    'With the airplane rolling, unequal braking creates a yawing moment toward the more strongly braked main wheel.',
  ],
  track: [
    'Reference line',
    'This fixed line helps compare left and right yaw tendency. The view shows a direction only.',
  ],
};
for (const k of ['L', 'R']) {
  const side = k === 'L' ? 'left' : 'right';
  parts['pilot' + k] = [
    'Pilot · ' + side + ' toe',
    'This pedal pressurizes the ' + side + ' main-wheel brake through the parking valve.',
  ];
  parts['copilot' + k] = [
    'Copilot · ' + side + ' toe',
    'Copilot pressure passes through the resting pilot master cylinder to the ' + side + ' brake.',
  ];
  parts['wheel' + k] = [
    side === 'left' ? 'Left main wheel' : 'Right main wheel',
    'The ' + side + ' brake acts only on this main wheel. The white stripe highlights rotation in the model.',
  ];
  parts['link' + k] = [
    'Inter-seat connection',
    'The copilot’s ' +
      side +
      ' master cylinder feeds the inlet of the pilot’s corresponding master cylinder.',
  ];
  parts['in' + k] = [
    'Pedal side · ' + side,
    'Pressure here follows the toe input. Compare it with the downstream branch when the parking valve is locked.',
  ];
  parts['out' + k] = [
    'Wheel side · ' + side,
    'This is the ' +
      side +
      ' main-wheel circuit. With parking lock selected, pressure can remain after toe input returns to zero.',
  ];
}
const m = 'Master_mount',
  d = 'Disc_mount',
  p = 'Park_mount';
export const anchors = {
  pilotL: ['Pilot pedals', null, [-399, -38, 189]],
  copilotR: ['Copilot pedals', null, [399, -38, 190]],
  linkL: ['Series line', null, [-159, 80, 362]],
  reservoir: ['Reservoirs', null, [399, 41, 263]],
  inL: ['Pilot outlet', null, [-268, -15, -36]],
  valve: ['Parking valve', null, [0, -40, -110]],
  wheelL: ['Left main', null, [-505, 0, -183]],
  wheelR: ['Right main', null, [505, 0, -183]],
  toe: ['Toe pedal', 'Toe_plate', [-25, -35, 191]],
  pivot: ['Pivot', m, [-284, -64, -87]],
  ram: ['Master piston', 'Master_piston', [-58, -33, 25]],
  spring: ['Spring', m, [103, 0, 26]],
  inlet: ['Copilot inlet', m, [-80, 0, 116]],
  outlet: ['To valve', m, [303, 0, 0]],
  pressure: ['Fluid chamber', 'Wheel_pressure', [22, 0, 27]],
  pad: ['Piston', 'Piston_and_pressure_plate', [-108, -37, 95]],
  bridge: ['Caliper body', 'Floating_caliper', [-99, 0, 188]],
  lining: ['Back lining', 'Floating_caliper', [41, -60, 102]],
  disc: ['Brake disc', d, [-14, -121, -137]],
  axle: ['Fixed axle', d, [-133, 0, -51]],
  lever: ['Park lever', 'Park_lever', [99, -65, 89]],
  cable: ['Control cable', p, [-155, -78, 37]],
  arm: ['Valve arm', p, [190, -76, 10]],
  inR: ['From pedals', p, [269, -16, 134]],
  gate: ['Return paths', p, [269, -43, 0]],
  outR: ['To calipers', p, [269, -16, -150]],
  nose: ['Caster', 'Trailing_fork', [0, -106, -59]],
  track: ['Reference', 'Taxi_mount', [0, 315, -109]],
  left: ['Left main', 'Gear_frame', [-345, 0, 65]],
  right: ['Right main', 'Gear_frame', [345, 0, 65]],
  forceL: ['Left brake', 'Gear_frame', [-293, -21, 62]],
  forceR: ['Right brake', 'Gear_frame', [293, -21, 62]],
};
export const links = {
  pressure: 'fluid',
  lining: 'bridge',
  inlet: 'linkL',
  outlet: 'inL',
  left: 'wheelL',
  right: 'wheelR',
  forceL: 'outL',
  forceR: 'outR',
};
const row = (a, b) =>
  [a, b].flatMap((l, i) => l.map((k, j) => [k, i ? 1 : -1, 0.095 + (0.81 * j) / (l.length - 1)]));
export const layout = {
  system: row(['linkL', 'pilotL', 'inL', 'wheelL'], ['reservoir', 'copilotR', 'valve', 'wheelR']),
  master: row(['toe', 'ram', 'pivot'], ['inlet', 'spring', 'outlet']),
  disc: row(['pressure', 'pad', 'axle'], ['bridge', 'lining', 'disc']),
  park: row(['lever', 'cable', 'arm'], ['inR', 'gate', 'outR']),
  taxi: row(['track', 'left', 'forceL'], ['nose', 'right', 'forceR']),
};
export const small = {
  system: ['pilotL', 'wheelL', 'copilotR', 'wheelR'],
  master: ['toe', 'ram', 'inlet', 'outlet'],
  disc: ['pad', 'axle', 'bridge', 'disc'],
  park: ['lever', 'cable', 'inR', 'outR'],
  taxi: ['track', 'left', 'nose', 'right'],
};
