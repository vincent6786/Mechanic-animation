import { placed, FLAP_SWITCH, TRIM_WHEEL } from '../aircraft/web/proportions.js';
export const keys = ['roll', 'pitch', 'yaw', 'flaps', 'trim'];
export const names = ['Ailerons', 'Elevator', 'Rudder', 'Flaps', 'Pitch trim'];
export const colors = ['#54dafa', '#ffad66', '#ff86b4', '#ffda62', '#c4a4ff'];
export const ends = [
  ['Left stick', 'Right stick'],
  ['Forward', 'Aft'],
  ['Left pedal', 'Right pedal'],
  [],
  ['Nose down', 'Nose up'],
];
export const path = [
  'Stick → torque tube → wing pushrods → ailerons',
  'Stick → pushrods → tail bellcrank → elevator',
  'Pedals → crossed steel cables → rudder horn',
  'Selector → motor → spindle → pushrods → flaps',
  'Trim wheel → Bowden cable → elevator trim tab',
];
export const details = [
  'The sticks move together. A torque tube drives rods in the wings. Bellcranks turn that movement to the aileron horns. The rising aileron travels farther than the lowering one.',
  'The stick moves rods along the fuselage. The tail bellcrank turns the movement up the fin. Pulling aft raises the elevator trailing edge.',
  'The pedal sets are interconnected. One cable pulls while the other pays out. The cables cross in the rear fuselage. The rudder moves toward the pressed pedal.',
  'The motor sits under the left passenger seat. Its spindle turns an idler lever with two push rods. A torsion tube joins the flaps. Limits: T/O 108 KIAS, LDG 91 KIAS.',
  'Wheel forward is nose down. Wheel aft is nose up. The cable moves the tab. Air on the tab moves the elevator, so you need less stick force.',
];
// What each selectable part is: [name, what it does, control axis].
export const parts = {
  stick: ['Control stick', 'Moves ailerons and elevator. Sideways rolls, fore and aft pitches. Before take-off: controls free and correct.', 0],
  pedalL: ['Left pedal', 'Press it to move the rudder left. The nose goes left. The right pedal comes back.', 2],
  pedalR: ['Right pedal', 'Press it to move the rudder right. The nose goes right. The left pedal comes back.', 2],
  toe: ['Toe brake', 'Works a wheel brake. It is separate from the rudder cables. Pedal position is adjusted on the ground only.', 2],
  wheel: ['Trim wheel', 'Roll it aft for nose-up trim. It moves the tab by Bowden cable. Set the T/O mark before take-off.', 4],
  selector: ['Flap selector', 'Commands the electric flap motor. Positions are UP, T/O and LDG. Three lights stand beside it: one light shows the position reached, two lights mean that the flaps still move.', 3],
  aileronL: ['Left aileron', 'Rises for a left roll and lowers for a right roll. Up travel is 20°, down travel is 13°.', 0],
  aileronR: ['Right aileron', 'Rises for a right roll and lowers for a left roll. Up travel is 20°, down travel is 13°.', 0],
  elevator: ['Elevator', 'Pull the stick and the trailing edge rises, so the nose goes up. Travel is 18° up, 17° down.', 1],
  rudder: ['Rudder', 'Yaws the nose. Travel is 24° left and 26° right.', 2],
  flap: ['Flap', 'Both flaps move down together. They add lift and drag for take-off and landing.', 3],
  tab: ['Trim tab', 'Sits on the elevator. Tab down holds the elevator trailing edge up, for nose-up trim.', 4],
  tabhorn: ['Trim tab horn', 'The cable end pushes this lever to tilt the tab.', 4],
  bowden: ['Trim cable', 'A Bowden cable: a wire sliding inside a tube, from the trim wheel to the tail.', 4],
  crosslink: ['Stick interconnect', 'Links the two sticks, so they roll together.', 0],
  torque: ['Roll torque tube', 'Turns with the sticks and carries the roll movement aft to the wings.', 0],
  rollcrank: ['Aileron bellcrank', 'Changes the direction of the push rod movement.', 0],
  aileronrod: ['Aileron push rod', 'Rigid rod. It pushes and pulls the aileron.', 0],
  crossbar: ['Pitch interconnect', 'Links the two sticks, so they pitch together.', 1],
  pitchcrank: ['Elevator bellcrank', 'Changes the direction of the push rod movement. The tail bellcrank turns it up into the fin.', 1],
  elevrod: ['Elevator push rod', 'Rigid rod from the sticks to the elevator. It pushes and pulls.', 1],
  elevguide: ['Push rod guide', 'Rollers hold the long elevator rod, so it cannot bend or vibrate.', 1],
  elevhorn: ['Elevator horn', 'Lever on the elevator. The last rod turns the elevator with it.', 1],
  cable: ['Rudder cable', 'A steel cable can only pull. The two cables cross in the rear fuselage.', 2],
  fairlead: ['Cable guide', 'Holds the rudder cable in its path.', 2],
  tie: ['Pedal interconnect', 'Links the pedals of the two seats.', 2],
  quadrant: ['Rudder horn', 'One cable pulls one arm. The other arm pays out the other cable.', 2],
  motor: ['Flap motor and spindle', 'Under the left passenger seat. It moves the idler lever through a threaded spindle. It has its own circuit breaker, which trips if travel goes too far.', 3],
  idler: ['Flap idler lever', 'The spindle turns this lever. Its forward arm carries both flap push rods.', 3],
  torsion: ['Flap torsion tube', 'Joins the two flaps through the fuselage. Both flaps always move together.', 3],
  micro: ['Micro switches', 'Five switches on the actuator. They stop the motor at UP, T/O and LDG.', 3],
  flapcrank: ['Flap bellcrank', 'Changes the direction of the flap rod movement.', 3],
  flaprod: ['Flap push rod', 'Both flaps are driven from one actuator, so they stay together.', 3],
  wire: ['Selector wiring', 'Carries the command from the flap selector to the motor. It is not a mechanical link.', 3],
  engine: ['Engine and fuel controls', 'Not flight controls. Throttle, propeller, mixture and fuel selector sit here.'],
};
// Part of a model node, from its name.
export function partOf(name) {
  const rules = [
    [/^(Control_stick|Pitch_gimbal)/, 'stick'],
    [/^Pedal_arm_._L/, 'pedalL'],
    [/^Pedal_arm_._R/, 'pedalR'],
    [/^Toe_brake/, 'toe'],
    [/^Pitch_trim_wheel/, 'wheel'],
    [/^Flap_switch$/, 'selector'],
    [/^Flap_(switches|cam)/, 'micro'],
    [/^Flap_torsion/, 'torsion'],
    [/^Aileron_L/, 'aileronL'],
    [/^Aileron_R/, 'aileronR'],
    [/^Elevator$/, 'elevator'],
    [/^Rudder$/, 'rudder'],
    [/^Flap_[LR]$/, 'flap'],
    [/^Trim_tab/, 'tab'],
    [/^Trim_(horn|output)/, 'tabhorn'],
    [/^Trim_cable/, 'bowden'],
    [/^Lateral_crosslink/, 'crosslink'],
    [/^Roll_torque_tube/, 'torque'],
    [/^(Stick_output|Roll_mixer|Aileron_drive|Aileron_horn|Aileron_crank)/, 'rollcrank'],
    [/^Aileron_(span|short)/, 'aileronrod'],
    [/^Elevator_crossbar/, 'crossbar'],
    [/^Pitch_(lever|relay|tail_crank)/, 'pitchcrank'],
    [/^Elevator_pushrod/, 'elevrod'],
    [/^Elevator_guide/, 'elevguide'],
    [/^Elevator_horn/, 'elevhorn'],
    [/^Cable_/, 'cable'],
    [/^Rudder_guides/, 'fairlead'],
    [/^Pedal_tie/, 'tie'],
    [/^Rudder_quadrant/, 'quadrant'],
    [/^(Flap_motor|Flap_jackscrew|Actuator_drive)/, 'motor'],
    [/^Flap_(drive|idler)/, 'idler'],
    [/^Flap_(horn|crank)/, 'flapcrank'],
    [/^Flap_(span|short)/, 'flaprod'],
    [/^Flap_command_wire/, 'wire'],
    [/^(Throttle|Governor|Mixture|Fuel_selector)/, 'engine'],
  ];
  return rules.find(([r]) => r.test(name))?.[1];
}
// Places in this file are written for the first model. put() moves them to the corrected aircraft.
const fixed = /^(Idler|Motor|Flap rod|Pushrod)/; // these stay with the wing
const put = (p, stay) => placed(p, stay ? 1 : 'span');
const shifted = { 'Flap selector': FLAP_SWITCH, 'Trim wheel': TRIM_WHEEL, Wheel: TRIM_WHEEL };
const moved = ([name, ...p]) => [name, ...(shifted[name] ? placed(p, shifted[name]) : put(p, fixed.test(name)))];
export const views = ['Aircraft', 'Control path', 'Cockpit', 'Linkage', 'Surface'];
export function camera(v, i) {
  const [center, ...rest] = shot(v, i);
  return [put(center, i === 3 && v === 3), ...rest];
}
function shot(v, i) {
  if (v === 0) return [[0, 1, 3.9], [0.21, 1, 0.8], 13.7, 7.8];
  if (v === 1)
    return i === 0 || i === 3
      ? [[0, 0.84, 2.85], [0.03, 1, 0.45], i === 0 ? 12.1 : 8.2, 2.9]
      : i === 2
        ? // From high up, so the two pedal markers of one seat do not cover each other.
          [[0, 1.1, 4.7], [0.46, 1, 0.08], 7, 2.7]
        : [[0, 1.15, 4.75], [1, 0.45, 0.14], 7.6, 2.7];
  if (v === 2) return [[0, 0.89, i === 2 ? 1.66 : 2.03], [0.42, 0.64, 1], 1.36, 0.93];
  if (v === 3)
    return [
      [[3.89, 1, 3.05], [0.65, 0.95, 0.75], 0.96, 0.79],
      [[0.01, 1.1, 7.29], [1, 0.25, 0.15], 0.94, 0.8],
      [[0, 1.03, 7.4], [0.3, 1, 0.5], 1.03, 0.78],
      [[-0.06, 0.63, 2.99], [-0.78, -0.48, 0.4], 0.54, 0.42],
      [[-0.02, 1.91, 7.88], [1, -0.2, 0.42], 0.74, 0.48],
    ][i];
  return [
    [[4.42, 1, 2.99], [1, 0.44, 0.76], 3.5, 1.8],
    [[0, 1.91, 7.62], [1, 0.36, 0.62], 3.58, 1.9],
    [[0, 1.4, 7.69], [0.86, 0.39, 1], 1.86, 1.72],
    [[1.88, 0.72, 2.95], [0.95, 0.47, 0.64], 3.8, 2.18],
    [[0, 1.9, 7.79], [1, 0.28, 0.32], 1.53, 0.88],
  ][i];
}
const stations = [
  [
    ['Left aileron', -4.4, 1.01, 3.105],
    ['Right aileron', 4.4, 1.01, 3.105],
  ],
  [
    ['Elevator', -1, 1.92, 7.88],
    ['Tail linkage', 0.02, 1.4, 7.45],
  ],
  [
    ['Pedals', -0.36, 0.82, 1.56],
    ['Rudder', 0, 1.4, 7.76],
  ],
  [
    ['Left flap', -1.65, 0.77, 3.25],
    ['Right flap', 1.65, 0.77, 3.25],
  ],
  [
    ['Trim wheel', 0, 0.94, 2.19],
    ['Trim tab', 0, 1.92, 7.96],
  ],
];
const close = [
  [
    ['Bellcrank', 3.89, 1, 2.95],
    ['Control horn', 3.89, 0.935, 3.11],
  ],
  [
    ['Tail bellcrank', 0.015, 1.1, 7.335],
    ['Vertical rod', 0.015, 1.34, 7.527],
  ],
  [
    ['Left cable', -0.083, 1.03, 7.26],
    ['Rudder horn', 0.08, 1.03, 7.56],
  ],
  [
    ['Idler lever', 0, 0.65, 2.905],
    ['Motor', -0.08, 0.64, 3.14],
  ],
  [
    ['Cable end', -0.018, 1.92, 7.771],
    ['Tab horn', -0.018, 1.9, 7.898],
  ],
];
export const marks = (v, i) => pairs(v, i).map(moved);
function pairs(v, i) {
  if (v === 0) return stations[i];
  if (v === 1)
    return [
      [
        ['Pushrod', -2, 0.82, 3.04],
        ['Bellcrank', 3.89, 1, 2.95],
      ],
      [
        ['Tail crank', 0.015, 1.096, 7.335],
        ['Pitch relay', 0.048, 0.866, 3.9],
      ],
      [
        ['Rudder horn', 0, 1.03, 7.56],
        ['Cable guides', 0.245, 0.679, 3.41],
      ],
      [
        ['Flap rod', -0.73, 0.71, 3.04],
        ['Motor', -0.08, 0.64, 3.14],
      ],
      [
        ['Trim cable', -0.03, 1.2, 7.18],
        ['Wheel', 0, 0.93, 2.19],
      ],
    ][i];
  if (v === 2)
    return i === 2
      ? [
          ['Left pedal', -0.364, 0.81, 1.56],
          ['Right pedal', -0.18, 0.81, 1.56],
        ]
      : i === 3 || i === 4
        ? [
            ['Trim wheel', 0, 0.94, 2.19],
            ['Flap selector', 0.086, 1.02, 1.84],
          ]
        : [
            ['Pilot stick', -0.272, 1.06, 2.11],
            ['Right stick', 0.272, 1.06, 2.11],
          ];
  if (v === 3) return close[i];
  return [
    [
      ['Wing', 3.9, 1, 2.64],
      ['Aileron', 4.42, 1.01, 3.105],
    ],
    [
      ['Stabilizer', -0.35, 1.93, 7.47],
      ['Elevator', 0.48, 1.92, 7.88],
    ],
    [
      ['Fin', 0, 1.4, 7.36],
      ['Rudder', 0, 1.4, 7.76],
    ],
    [
      ['Wing', 1.62, 0.81, 2.78],
      ['Flap', 2, 0.79, 3.23],
    ],
    [
      ['Elevator', -0.22, 1.92, 7.83],
      ['Trim tab', 0.15, 1.92, 7.96],
    ],
  ][i];
}
