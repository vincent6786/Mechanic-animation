// Camera axes in the glTF scene are right, up and aft. Distances are metres.
export const views = {
  exterior: ['Exterior', 'plane', 'perspective', 'flight'],
  cutaway: ['Cutaway', 'cut', 'paths', 'flight'],
  cockpit: ['Cockpit', 'panel', 'panel', 'flight'],
  engine: ['Engine', 'gear', 'motor', 'power'],
  gear: ['Gear', 'wheel', 'wheels', 'ground'],
};
export const presets = {
  perspective: ['Perspective', [-0.94, 0.6, -1.1], [0, 1.01, 3.35], 0],
  paths: ['Control paths', [-0.15, 1.62, 0.85], [0, 1, 3.8], 0],
  top: ['Overhead', [0, 1, 0.0001], [0, 1, 4], 0],
  port: ['Left side', [-1, 0.035, 0], [0, 1.01, 3.98], 0],
  front: ['Front', [0, 0.09, -1], [0, 1.02, 3.65], 0],
  rear: ['Rear', [0, 0.25, 1], [0, 1.1, 3.7], 0],
  wing: ['Left wing', [-0.21, 1.5, 1], [-3.18, 0.85, 2.95], 6.35],
  tail: ['Tail', [-1, 0.65, 1.12], [0, 1.43, 7.42], 3.8],
  access: ['Cabin', [-1, 0.42, -0.51], [0, 1.28, 2.44], 3.97],
  panel: ['Flight deck', [0, 0.5, 1], [0, 1.045, 2.02], 1.81, 51],
  quadrant: ['Power levers', [0.53, 0.79, 1], [0, 0.996, 2.095], 0.99, 45],
  pedals: ['Pedals', [-0.18, 0.04, 1], [-0.27, 0.849, 1.57], 0.57, 43],
  motor: ['Engine', [-0.55, 1, -0.92], [0, 1.132, 0.695], 1.52, 32],
  drive: ['Propeller', [-0.47, 0.31, -1], [0, 1.12, 0.45], 2.25, 35],
  crank: ['Crankshaft', [0.14, 1, -0.28], [0, 1.13, 0.69], 1.54, 33],
  wheels: ['Undercarriage', [-0.5, 0.43, -1], [0, 0.43, 2.25], 4.45, 32],
  brakes: ['Left brake', [0.92, 0.37, -0.53], [-1.42, 0.215, 2.89], 0.87, 34],
  caster: ['Nose fork', [0.9, 0.27, -0.76], [0, 0.285, 1.25], 0.93, 33],
};
export const cameras = {
  exterior: ['perspective', 'top', 'port', 'front', 'rear', 'wing', 'tail', 'access', 'drive'],
  cutaway: ['paths', 'perspective', 'top', 'port', 'rear', 'wing', 'tail', 'access', 'front'],
  cockpit: ['panel', 'quadrant', 'pedals'],
  engine: ['motor', 'crank', 'drive'],
  gear: ['wheels', 'brakes', 'caster'],
};
export const choices = {
  cutaway: { rig: 'Linkages', structure: 'Structure', fuel: 'Fuel' },
  engine: { shell: 'Complete', cut: 'Section', drive: 'Internals' },
  gear: { bare: 'Exposed', covered: 'Faired' },
};
export const colored = {
  roll: '#40cff6',
  pitch: '#ff9b56',
  yaw: '#ff83af',
  flaps: '#f5ce62',
  trim: '#bf9afc',
  brakeL: '#f78063',
  brakeR: '#f78063',
  governor: '#689aff',
  mixture: '#fb766d',
  selector: '#70deb0',
};
export const sections = { flight: 'Flight', power: 'Power', ground: 'Ground', cabin: 'Cabin' };
export const controls = {
  flight: [
    ['roll', 'Roll', 'LEFT', 'RIGHT'],
    ['pitch', 'Pitch', 'FWD', 'AFT'],
    ['yaw', 'Rudder', 'LEFT', 'RIGHT'],
    ['flaps', 'Flaps', ['UP', 'T/O', 'LDG'], [0, 20 / 42, 1]],
    ['trim', 'Trim', 'NOSE DN', 'NOSE UP'],
  ],
  power: [
    ['throttle', 'Throttle', 'CLOSED', 'OPEN', 0],
    ['governor', 'RPM lever', 'LOW RPM', 'HIGH RPM', 0],
    ['mixture', 'Mixture', 'CUTOFF', 'RICH', 0],
    ['selector', 'Fuel selector', ['LEFT', 'RIGHT', 'OFF'], [-1, 1, 3]],
    ['engine', 'Crank angle', '0°', '720°', 0],
    ['spin', 'Run mechanism'],
  ],
  ground: [
    ['caster', 'Nose caster', 'LEFT', 'RIGHT'],
    ['brakeL', 'Left toe brake', 'FREE', 'APPLIED', 0],
    ['brakeR', 'Right toe brake', 'FREE', 'APPLIED', 0],
    ['wheel', 'Roll wheels'],
  ],
  cabin: [
    ['canopy', 'Front canopy', 'CLOSED', 'OPEN', 0],
    ['door', 'Rear door', 'CLOSED', 'OPEN', 0],
    ['open', 'Open both'],
    ['shut', 'Close both'],
  ],
};
export const notes = {
  flight: [
    'FOLLOW THE CONTROLS',
    'Choose Cutaway to trace the rods and cables. Before take-off: controls free and correct.',
  ],
  power: [
    'DIRECT DRIVE',
    'The propeller follows the crankshaft. The blue lever changes blade pitch for illustration. Motor speed is independent of lever position.',
  ],
  ground: [
    'FIXED LANDING GEAR',
    'The nosewheel casters freely. The two toe brakes act on the main wheels independently. Drag the caster slider to pivot the fork.',
  ],
  cabin: [
    'CABIN ACCESS',
    'The canopy tilts forward. The left rear door lifts at the roof. Inspect either damper while moving its slider.',
  ],
  rig: [
    'COLOR KEY',
    'Blue follows roll, orange follows pitch, and pink follows the rudder. Yellow marks the flap drive and violet marks trim.',
  ],
  structure: [
    'WING STRUCTURE',
    'Inspect the spar caps, ribs and fuselage frames. Choose Left wing to see the flap horn and aileron pushrod.',
  ],
  fuel: [
    'FUEL ROUTING',
    'The wing tanks feed the selector. Green shows the schematic path forward. Move the selector in Power to identify the source tank.',
  ],
  cockpit: [
    'PILOT INPUTS',
    'Both sticks move together. Choose Pedals to see the rudder linkage and individual toe brakes. The displays are illustrations.',
  ],
};
export const partText = {
  roll: 'Moving the stick to the right raises the right aileron and lowers the left. The two travel through different angles.',
  pitch:
    'An aft stick input raises the elevator trailing edge. The pushrods run aft and up the fin to the T-tail.',
  yaw: 'Right pedal moves the rudder trailing edge right. It does not steer the nosewheel. Pedals adjust on the ground only.',
  flaps:
    'One animated actuator moves both flaps. It sits under the left rear seat. A torsion tube joins the flaps.',
  trim: 'The trim tab rides on the elevator. Nose-up trim moves it down. Set the T/O mark before take-off.',
  caster: 'This pivot is separate from the rudder. The slider illustrates a free-castering fork.',
  canopy: 'The front frame hinges forward. The damper follows the moving frame.',
  door: 'The left passenger door hinges along the roof.',
  governor:
    'The control and blade pitch move together to illustrate the relationship. Governor dynamics are omitted.',
  selector:
    'LEFT or RIGHT feeds from that tank. For OFF, lift the catch and turn right, past RIGHT.',
  brakeL: 'The left toe pedals drive the illustrated left caliper piston.',
  brakeR: 'The right toe pedals drive the illustrated right caliper piston.',
  // Texts for single parts, by the name of the part.
  'Pitot-static probe':
    'Measures pitot pressure at its nose and static pressure at its side. Electrically heated.',
  'Stall warning opening': 'Air sucked through this hole sounds the stall warning horn.',
  'Electric flap actuator': 'Under the left rear seat. Its spindle moves a lever that drives both flaps. It has its own circuit breaker.',
  'Flap torsion tube': 'Joins the two flaps. They always move together.',
  'Emergency locator transmitter':
    'Emergency locator transmitter. It sits behind the baggage compartment and sends a distress signal after a crash. In flight its switch is at ARM. Before a forced landing: ON. Monthly test: in the first 5 minutes of an hour, three sweeps at most. ELT supplement [UNVERIFIED — check p.9-S4-11]',
  'Flap micro switches': 'Five switches. They stop the motor at UP, T/O and LDG.',
};
export const labels = {
  exterior: [
    ['Propeller', 'Spinner', 0, 1.17, 0.06],
    ['Canopy', 'Forward_canopy', 0, 1.72, 2.16],
    ['Left aileron', 'Aileron_L', -4.55, 1, 3.19],
    ['Flap', 'Flap_R', 2.05, 0.78, 3.29],
    ['Elevator', 'Elevator', 0.63, 1.96, 7.88],
    ['Main gear', 'Left_wheel_fairing', -1.485, 0.28, 2.9],
  ],
  cutaway: [
    ['Aileron rod', 'Aileron_span_L', -2.8, 0.88, 3],
    ['Rudder cables', 'Cable_aft_R', 0.1, 1.05, 7.16],
    ['Elevator rod', 'Elevator_pushrod_2', 0.03, 1.04, 5.25],
    ['Flap drive', 'Flap_motor', -0.08, 0.64, 3.12],
    ['Right tank', 'Wing_tank_R', 1.72, 0.81, 2.61],
    ['ELT', 'ELT_transmitter', 0, 1.21, 4.07],
    ['Engine', 'Crankshaft', 0, 1.19, 0.66],
  ],
  cockpit: [
    ['Pilot stick', 'Control_stick_L', -0.27, 0.93, 2.1],
    ['Power levers', 'Governor_lever', 0, 1.12, 1.97],
    ['Flap switch', 'Flap_switch', 0.086, 1.02, 1.85],
    ['Trim', 'Pitch_trim_wheel', 0, 0.98, 2.2],
    ['Right pedals', 'Pedal_arm_R_R', 0.35, 0.84, 1.56],
  ],
  engine: [
    ['Crankshaft', 'Crankshaft', 0, 1.12, 0.68],
    ['No. 1 piston', 'Piston_1', 0.22, 1.12, 0.56],
    ['No. 4 piston', 'Piston_4', -0.19, 1.12, 0.86],
    ['Prop flange', 'Starter_ring_and_prop_flange', 0, 1.12, 0.41],
    ['Camshaft', 'Camshaft', 0, 1.26, 0.75],
  ],
  gear: [
    ['Nose fork', 'Caster_fork', 0, 0.26, 1.16],
    ['Left caliper', 'Left_caliper', -1.38, 0.23, 2.97],
    ['Right main', 'Right_wheel', 1.48, 0.23, 2.87],
  ],
};
export const chapters = [
  [0, 'Ailerons'],
  [2.8, 'Elevator'],
  [4.8, 'Rudder'],
  [5.7, 'Flaps'],
  [6.7, 'Trim tab'],
  [8.2, 'Landing flaps'],
  [9.8, 'Wheels and brakes'],
  [11.6, 'Combined inputs'],
  [12.9, 'Cabin access'],
];
