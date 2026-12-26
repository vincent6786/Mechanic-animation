// Each view contains an orbit target, camera direction, framing extents and collection IDs.
export const views = {
  aircraft: ['Wing tanks', [0, 0.88, 2.04], [0.035, 1, 0.235], 5.92, 3.92, [30, 31, 32, 33, 34, 35]],
  supply: ['Supply bench', [0.028, 0.918, 9], [0.07, 0.13, 1], 1.92, 0.75, [38]],
  servo: ['RSA injection servo', [3.05, 0.935, 5.45], [0.074, 0.128, 1], 0.845, 0.59, [36]],
  lines: ['Flow divider', [0, 1.21, 0.746], [0.2, 1, 0.46], 0.99, 0.79, [31, 34, 35]],
  port: ['Cylinder intake', [-3.08, 1.009, 5.45], [0.051, 0.073, 1], 0.85, 0.69, [37]],
};
export const parts = {
  airframe: [
    'Diamond DA40-180',
    'The wing skins and canopy are translucent to expose the fuel path. Select Full span for the complete airframe.',
  ],
  engine: [
    'Lycoming IO-360-M1A',
    'The four horizontally opposed cylinders have individual fuel nozzles at their intake ports.',
  ],
  left: [
    'Left wing tank',
    'Two aluminium chambers joined by a hose. It holds 20.6 US gal, and 0.5 gal is unusable. Grade 100LL (blue). The tanks may differ by 10 gal at most.',
  ],
  right: [
    'Right wing tank',
    'Two aluminium chambers joined by a hose. It holds 20.6 US gal, and 0.5 gal is unusable. Grade 100LL (blue). The tanks may differ by 10 gal at most.',
  ],
  screen: [
    'Finger screen',
    'A coarse screen at the tank outlet catches larger particles before fuel leaves the wing.',
  ],
  selector: [
    'Fuel selector',
    'LEFT, RIGHT or OFF. There is no BOTH. For OFF, lift the catch and turn right, past RIGHT.',
  ],
  gascolator: [
    'Gascolator',
    'Fuel passes through a screen. Water and dirt settle in the low bowl. The drain valve lets them out.',
  ],
  boost: [
    'Electric pump',
    'It adds fuel pressure. The school has it ON for start, run-up, take-off, landing and tank change. Also ON for low fuel pressure, and from 5,000 ft density altitude against vapour bubbles.',
  ],
  mechanical: [
    'Engine-driven pump',
    'The engine moves a rocker arm and a diaphragm. Two check valves open in turn, so fuel moves toward the servo.',
  ],
  bypass: [
    'Bypass valve',
    'With the electric pump off, this valve opens. The engine pump draws fuel through it. The running pump closes it.',
  ],
  firewall: [
    'Firewall',
    'This plate separates the engine bay from the rest of the aircraft. The fuel line passes through it.',
  ],
  drain: [
    'Drain valve',
    'Open it before flight to take a fuel sample. Water is heavier than fuel, so it comes out first and stays at the bottom of the glass. Drain again until the sample is clean. In real life 100LL is light blue and water is clear. Here amber is fuel and blue is water.',
  ],
  vent: [
    'Tank vents',
    'The thin capillary equalises the pressure and backs up the other vent. The check valve lets air in as fuel is used. It lets nothing out.',
  ],
  probe: [
    'Level probe',
    'This electric probe measures the fuel level. The indication ends at 17 US gal, although the tank holds 20.6.',
  ],
  tankdrain: [
    'Tank drain',
    'It drains the low point beside the finger screen. Take a sample before flight and look for water and dirt. There are three drains: each wing and the gascolator.',
  ],
  meter: [
    'Fuel flow sensor',
    'The fuel turns a small wheel. The sensor sends the fuel flow to the engine display.',
  ],
  catch: [
    'Safety catch',
    'The spring catch stops the handle before OFF. Lift it to pass. A fixed pin blocks the way from LEFT, so a turn to the left never reaches OFF.',
  ],
  servo: [
    'Injection servo',
    'It meters fuel to suit the airflow and mixture. Fuel pressure is measured at its inlet: 14 to 35 PSI. The Servo view shows the inside.',
  ],
  divider: [
    'Flow divider',
    'Metered pressure lifts a spring-loaded valve. Fuel enters the four nozzle lines. At idle cutoff, the valve closes the individual lines.',
  ],
  nozzle: [
    'Air-bleed nozzle',
    'The nozzle discharges continuously into the intake port while fuel is metered. The intake valve opens during the intake stroke.',
  ],
  venturi: [
    'Venturi throat',
    'The narrowed section accelerates the air. The pressure difference between the inlet and the throat acts on the air diaphragm.',
  ],
  air: [
    'Induction air',
    'The blue streamlines show the airflow. The throttle plate changes how much air can pass.',
  ],
  impact: [
    'Pressure taps',
    'The inlet pickup senses impact pressure. The throat tap senses the lower venturi pressure. They connect to opposite faces of the air diaphragm.',
  ],
  throttle: [
    'Throttle plate',
    'Opening the butterfly increases airflow in this example. Its external link also moves the rotary idle valve below.',
  ],
  airdisc: [
    'Air diaphragm',
    'The difference between impact and venturi pressures acts on this diaphragm. Increased airflow tends to pull the ball away from its seat.',
  ],
  fueldisc: [
    'Fuel diaphragm',
    'Inlet pressure and metered pressure act on opposite sides. Their difference opposes the air force through the common stem.',
  ],
  balance: [
    'Regulator stem',
    'The two diaphragms and ball move together. The model enlarges their travel so you can see the changing outlet opening.',
  ],
  ball: [
    'Regulator ball',
    'A wider gap at the seat allows more metered fuel to leave for the flow divider. The fuel pressure difference responds until the forces balance.',
  ],
  strainer: [
    'Inlet strainer',
    'Supply fuel enters the servo through a fine screen before it reaches the metering section.',
  ],
  mixture: [
    'Mixture plate',
    'Turning the red control changes the area available for fuel to pass. Idle cutoff closes the metering path.',
  ],
  jet: [
    'Main metering jet',
    'This orifice sits between inlet and metered pressure. The pressure drop across it helps determine the amount of fuel that passes.',
  ],
  idle: [
    'Idle valve',
    'The external rod links the idle valve to the throttle shaft. This valve shapes the fuel schedule at small throttle openings.',
  ],
  piston: [
    'Piston',
    'The piston moves away from the head on intake. The cutaway illustrates four strokes in two crankshaft revolutions.',
  ],
  intake: [
    'Intake valve',
    'An open intake valve lets the charge enter the cylinder. Watch the fuel spray continue after this valve closes.',
  ],
  exhaust: [
    'Exhaust valve',
    'The exhaust valve opens on the exhaust stroke as the piston moves toward the cylinder head.',
  ],
  crank: [
    'Crankshaft',
    'The crank and connecting rod convert reciprocating and rotary motion. The animation slows each full cycle to four seconds.',
  ],
};
// Coordinates are in Blender millimeters, either absolute or relative to a named part.
export const anchors = {
  left: ['Left tank', null, [-1760, -2590, 885]],
  right: ['Right tank', null, [1700, -2610, 885]],
  screen: ['Finger screen', null, [-652, -2550, 720]],
  selector: ['Selector', null, [0, -2550, 939]],
  mechanical: ['Engine pump', null, [-75, -1053, 1071]],
  gascolator: ['Gascolator', null, [0, -1800, 470]],
  boost: ['Electric pump', null, [0, -1417, 708]],
  servo: ['Fuel servo', null, [-25, -480, 938]],
  divider: ['Flow divider', null, [0, -767, 1378]],
  nozzle: ['Injector nozzle', null, [342, -593, 1034]],
  venturi: ['Venturi', 'RSA_section', [-201, -7, 211]],
  impact: ['Impact pickup', 'RSA_section', [-341, 0, 146]],
  throttle: ['Throttle plate', 'Throttle_plate', [0, 0, 46]],
  airdisc: ['Air diaphragm', 'Air_diaphragm', [0, -40, 18]],
  fueldisc: ['Fuel diaphragm', 'Fuel_diaphragm', [0, -33, -14]],
  ball: ['Ball valve', 'Valve_stem', [155, -14, 0]],
  strainer: ['Strainer', 'RSA_section', [-288, 0, -214]],
  mixture: ['Mixture plate', 'Mixture_plate', [0, -51, 17]],
  jet: ['Metering jet', 'RSA_section', [0, 0, -213]],
  idle: ['Idle linkage', 'Idle_link', [0, 0, -293]],
  air: ['Induction air', 'RSA_section', [242, 0, 160]],
  intake: ['Intake valve', 'Poppet_intake', [0, -12, 3]],
  exhaust: ['Exhaust valve', 'Poppet_exhaust', [0, -16, 0]],
  piston: ['Piston', 'Piston_crown', [28, -62, 31]],
  crank: ['Crankshaft', 'Port_section', [275, 0, 0]],
  spray: ['Fuel spray', 'Port_section', [-206, -18, 168]],
  tip: ['Nozzle', 'Port_section', [-231, 0, 288]],
  line2: ['No. 2', null, [-279, -547, 1232]],
  line4: ['No. 4', null, [-279, -759, 1232]],
  line1: ['No. 1', null, [279, -661, 1232]],
  line3: ['No. 3', null, [279, -873, 1232]],
  metered: ['Metered fuel', null, [135, -583, 1335]],
  unmetered: ['Supply line', null, [-189, -829, 836]],
};
// The supply bench has its own layout. Coordinates are mm on the bench, see model/bench.py.
const bench = (title, x, y, z) => [title, null, [x, y - 9000, z + 930]];
Object.assign(anchors, {
  bLeft: bench('Left tank', -736, 0, -117),
  bRight: bench('Right tank', -736, 0, 325),
  bScreen: bench('Finger screen', -690, 0, -280),
  bSelector: bench('Fuel selector', -452, 0, 92),
  bCatch: bench('Safety catch', -352, -33, 52),
  bGas: bench('Gascolator', -205, 0, 39),
  bDrain: bench('Drain valve', -205, -3, -234),
  bBoost: bench('Electric pump', 100, 0, 66),
  bBypass: bench('Bypass valve', 145, 0, -174),
  bFirewall: bench('Firewall', 372, 0, 300),
  bEngine: bench('Engine-driven pump', 545, 0, 48),
  bCam: bench('Engine cam', 661, 0, -240),
  bServo: bench('To fuel servo', 910, 0, 87),
  bVent: bench('Tank vents', -866, 0, 292),
  bProbe: bench('Level probe', -778, 0, -170),
  bTankDrain: bench('Tank drain', -676, -3, -340),
  bMeter: bench('Fuel flow sensor', 750, 0, 40),
});
export const links = {
  bLeft: 'left',
  bRight: 'right',
  bScreen: 'screen',
  bSelector: 'selector',
  bCatch: 'catch',
  bGas: 'gascolator',
  bDrain: 'drain',
  bBoost: 'boost',
  bBypass: 'bypass',
  bFirewall: 'firewall',
  bEngine: 'mechanical',
  bCam: 'mechanical',
  bServo: 'servo',
  bVent: 'vent',
  bProbe: 'probe',
  bTankDrain: 'tankdrain',
  bMeter: 'meter',
  tip: 'nozzle',
  spray: 'nozzle',
  line1: 'nozzle',
  line2: 'nozzle',
  line3: 'nozzle',
  line4: 'nozzle',
  metered: 'servo',
  unmetered: 'mechanical',
};
export const layout = {
  aircraft: [
    ['mechanical', -1, 0.18],
    ['left', -1, 0.57],
    ['screen', -1, 0.84],
    ['divider', 1, 0.17],
    ['right', 1, 0.51],
    ['selector', 1, 0.81],
  ],
  // Side 0 places a label straight above or below its part. A fourth number moves it sideways.
  supply: [
    ['bVent', 0, 0.04, -0.01],
    ['bRight', 0, 0.04, 0.02],
    ['bSelector', 0, 0.04],
    ['bGas', 0, 0.04],
    ['bBoost', 0, 0.04],
    ['bFirewall', 0, 0.01],
    ['bEngine', 0, 0.09, -0.012],
    ['bMeter', 0, 0.18, 0.004],
    ['bServo', 0, 0.09, 0.004],
    ['bLeft', 0, 0.48],
    ['bProbe', 0, 0.96, -0.02],
    ['bTankDrain', 0, 0.96, 0.02],
    ['bScreen', 0, 0.87, 0.07],
    ['bCatch', 0, 0.18, 0.012],
    ['bDrain', 0, 0.96],
    ['bBypass', 0, 0.9],
    ['bCam', 0, 0.96],
  ],
  servo: [
    ['venturi', -1, 0.1],
    ['impact', -1, 0.26],
    ['airdisc', -1, 0.5],
    ['strainer', -1, 0.73],
    ['mixture', -1, 0.92],
    ['throttle', 1, 0.12],
    ['ball', 1, 0.435],
    ['fueldisc', 1, 0.595],
    ['idle', 1, 0.78],
    ['jet', 1, 0.94],
  ],
  lines: [
    ['line2', -1, 0.25],
    ['line4', -1, 0.59],
    ['divider', -1, 0.86],
    ['metered', 1, 0.11],
    ['line1', 1, 0.35],
    ['line3', 1, 0.67],
  ],
  port: [
    ['tip', -1, 0.1],
    ['spray', -1, 0.35],
    ['intake', -1, 0.62],
    ['exhaust', -1, 0.86],
    ['piston', 1, 0.28],
    ['crank', 1, 0.69],
  ],
};
export const small = {
  aircraft: ['mechanical', 'left', 'divider', 'right'],
  supply: ['bVent', 'bSelector', 'bGas', 'bBoost', 'bEngine', 'bMeter'],
  servo: ['venturi', 'mixture', 'throttle', 'ball'],
  lines: ['line2', 'line4', 'line1', 'line3'],
  port: ['tip', 'intake', 'piston', 'crank'],
};
