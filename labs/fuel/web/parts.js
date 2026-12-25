// Each view contains an orbit target, camera direction, framing extents and collection IDs.
export const views = {
  aircraft: ['Wing tanks', [0, 0.88, 2.04], [0.035, 1, 0.235], 5.92, 3.92, [30, 31, 32, 33, 34, 35]],
  supply: ['Fuel supply', [0, 0.8, 1.57], [1, 0.51, 0.28], 2.86, 1.2, [32, 33, 34]],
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
    'Interconnected cells in the left wing form one tank. Select LEFT to follow this supply to the engine.',
  ],
  right: [
    'Right wing tank',
    'The selector connects one wing tank at a time to the common feed. Switching tanks moves the illuminated path.',
  ],
  screen: [
    'Finger screen',
    'A coarse screen at the tank outlet catches larger particles before fuel leaves the wing.',
  ],
  selector: [
    'Fuel selector',
    'LEFT and RIGHT connect the selected tank to the supply line. OFF isolates both tanks. The animation omits the mechanical safety catch.',
  ],
  gascolator: [
    'Gascolator',
    'Fuel passes through a screen. The low bowl collects water and sediment and incorporates a drain.',
  ],
  boost: [
    'Electric pump',
    'The electric pump provides auxiliary fuel pressure. Its illuminated band shows when it is switched on. The servo still controls metered flow.',
  ],
  mechanical: [
    'Engine-driven pump',
    'This pump normally supplies pressurized fuel to the injection servo. Its mechanical drive is at the rear of the engine.',
  ],
  servo: [
    'Injection servo',
    'The servo uses airflow and the mixture setting to meter fuel. Choose Servo to see the diaphragms, throttle and ball valve.',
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
    'The blue dots show the direction of airflow. The throttle plate changes how much air can pass through the induction system.',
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
export const links = {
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
  supply: [
    ['selector', -1, 0.23],
    ['gascolator', -1, 0.84],
    ['mechanical', 1, 0.16],
    ['servo', 1, 0.46],
    ['boost', 1, 0.81],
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
  supply: ['selector', 'gascolator', 'mechanical', 'boost'],
  servo: ['venturi', 'mixture', 'throttle', 'ball'],
  lines: ['line2', 'line4', 'line1', 'line3'],
  port: ['tip', 'intake', 'piston', 'crank'],
};
