// Camera axes in the glTF scene are right, up and aft. Distances are metres.
export const views = {
  exterior: ['Exterior', 'plane', 'perspective', 'flight'],
  cutaway: ['Cutaway', 'cut', 'paths', 'flight'],
  cockpit: ['Cockpit', 'panel', 'panel', 'flight'],
  engine: ['Engine', 'gear', 'motor', 'power'],
  gear: ['Gear', 'wheel', 'wheels', 'ground'],
};
export const presets = {
  perspective: ['Perspective', [-0.94, 0.6, -1.1], [0, 1.01, 3.65], 0],
  paths: ['Control paths', [-0.15, 1.62, 0.85], [0, 1, 4.05], 0],
  top: ['Overhead', [0, 1, 0.0001], [0, 1, 4.25], 0],
  port: ['Left side', [-1, 0.035, 0], [0, 1.01, 4.25], 0],
  front: ['Front', [0, 0.09, -1], [0, 1.02, 3.95], 0],
  rear: ['Rear', [0, 0.25, 1], [0, 1.1, 4], 0],
  wing: ['Left wing', [-0.21, 1.5, 1], [-3.18, 0.85, 2.95], 6.35],
  tail: ['Tail', [-1, 0.65, 1.12], [0, 1.4, 7.7], 3.8],
  access: ['Cabin', [-1, 0.42, -0.51], [0, 1.27, 2.6], 3.97],
  panel: ['Flight deck', [0, 0.5, 1], [0, 1.075, 2.215], 1.81, 51],
  quadrant: ['Power levers', [0.53, 0.79, 1], [0, 1.005, 2.281], 0.99, 45],
  pedals: ['Pedals', [-0.18, 0.04, 1], [-0.27, 0.914, 1.823], 0.57, 43],
  motor: ['Engine', [-0.55, 1, -0.92], [0, 1.162, 1.025], 1.52, 32],
  drive: ['Propeller', [-0.47, 0.31, -1], [0, 1.15, 0.8], 2.25, 35],
  crank: ['Crankshaft', [0.14, 1, -0.28], [0, 1.16, 1.02], 1.54, 33],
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
    'The nosewheel casters freely. The two toe brakes act on the main wheels independently. The slider demonstrates free caster through ±30°. Open the Landing Gear lab for ground contact and load transfer.',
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
    'One heated blade under the left wing takes both the pitot and the static pressure.',
  'Boarding step': 'Step here to reach the wing. There is one on each side.',
  'Wing walk': 'Dark, rough surface. Step only here when you board.',
  'Cabin air inlet': 'Fresh air for the cabin enters here.',
  'Emergency window': 'Opens from inside. It also gives fresh air on the ground and a view in heavy rain.',
  'Front canopy handle': 'Locks the front canopy. A door warning appears on the PFD while a canopy is not locked.',
  'Passenger door handle': 'Locks the rear door. Check it from outside or inside before engine start.',
  'Tank drain': 'Drain fuel here before flight and check for water and dirt.',
  'Fuel filler cap': 'One on each wing. Check that it is closed and seated.',
  'Gascolator drain': 'Lowest point of the fuel system. Drain it before flight.',
  'Oil filler access panel': 'Open it to read the dipstick before flight.',
  'Exhaust tailpipe': 'The exhaust gas of all four cylinders leaves here, behind the chin of the cowling. Hot after flight.',
  'Wingtip light unit':
    'Three lights in one: red (left) or green (right) in front, the strobe in the middle, the white tail light at the rear. There is no light on the tail.',
  'Landing and taxi lights': 'Two lamps side by side behind one window in the leading edge of the left wing.',
  'GPS antennas': 'One for each GPS receiver. The receivers are in the two GIA units behind the baggage frame.',
  'COM 1 antenna': 'Belongs to the radio in GIA 1. It still works with the ESS BUS switch ON.',
  'COM 2 antenna': 'Belongs to the radio in GIA 2. Check that nobody has bent it further.',
  'Alternate air handle':
    'Pull it to open the alternate air valve: in ice, or when manifold pressure falls. For start and take-off it is closed.',
  'Transponder antenna': 'One blade serves the transponder. The second one is for a DME. The equipment list of this aircraft shows none. The aircraft records show which blade is which.',
  'Marker beacon antenna': 'Receives the marker beacons of an ILS for the audio panel.',
  'ELT antenna': 'Lies inside the fuselage. The glass fiber shell lets its signal through.',
  'Stall warning opening': 'Air sucked through this hole sounds the stall warning horn.',
  'Electric flap actuator': 'Under the left rear seat. Its spindle moves a lever that drives both flaps. It has its own circuit breaker.',
  'Flap torsion tube': 'Joins the two flaps. They always move together.',
  'Emergency locator transmitter':
    'Emergency locator transmitter. The transmitter sits behind the baggage compartment. Consult the installed ELT supplement for activation and testing.',
  'Flap micro switches': 'Five switches. They stop the motor at UP, T/O and LDG.',
};
export const labels = {
  // The first ones win where two labels would cover each other.
  exterior: [
    ['Wingtip lights', 'Exterior_tip_R', 5.98, 1.36, 2.72],
    ['Landing light', 'Exterior_lamps', -4.55, 1.04, 2.2],
    ['GPS', 'Exterior_gps', 0, 1.77, 2.972],
    ['COM 1', 'Exterior_com1', 0, 1.75, 4.86],
    ['COM 2', 'Exterior_com2', 0, 0.45, 4.5],
    ['Propeller', 'Spinner', 0, 1.2, 0.4],
    ['Canopy', 'Forward_canopy', 0, 1.7, 2.35],
    ['Left aileron', 'Aileron_L', -4.55, 1, 3.19],
    ['Flap', 'Flap_R', 2.05, 0.78, 3.29],
    ['Elevator', 'Elevator', 0.63, 1.94, 8.15],
    ['Main gear', 'Left_wheel_fairing', -1.485, 0.28, 2.9],
  ],
  cutaway: [
    ['Aileron rod', 'Aileron_span_L', -2.8, 0.88, 3],
    ['Rudder cables', 'Cable_aft_R', 0.1, 0.909, 7.445],
    ['Elevator rod', 'Elevator_pushrod_2', 0.03, 0.92, 5.535],
    ['Flap drive', 'Flap_motor', -0.08, 0.65, 3.12],
    ['Right tank', 'Wing_tank_R', 1.72, 0.81, 2.61],
    ['ELT', 'ELT_transmitter', 0, 1.194, 4.355],
    ['Engine', 'Crankshaft', 0, 1.22, 0.99],
  ],
  cockpit: [
    ['Pilot stick', 'Control_stick_L', -0.27, 0.96, 2.285],
    ['Power levers', 'Governor_lever', 0, 1.1, 2.12],
    ['Flap switch', 'Flap_switch', 0.228, 1.09, 2.066],
    ['Trim', 'Pitch_trim_wheel', 0, 1.02, 2.545],
    ['Right pedals', 'Pedal_arm_R_R', 0.36, 0.91, 1.815],
  ],
  engine: [
    ['Crankshaft', 'Crankshaft', 0, 1.15, 1.01],
    ['No. 1 piston', 'Piston_1', 0.22, 1.15, 0.97],
    ['No. 4 piston', 'Piston_4', -0.19, 1.15, 1.21],
    ['Prop flange', 'Starter_ring_and_prop_flange', 0, 1.15, 0.77],
    ['Camshaft', 'Camshaft', 0, 1.264, 1.06],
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
