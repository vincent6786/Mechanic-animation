export const views = {
  engine: ['IO-360-M1A', [0, -0.027, 0.045], [0.56, 0.76, -1], 1.05, 0.85, [1, 2, 3, 4, 46]],
  cut: ['Section view', [0, 0, 0.043], [0.23, 1, -0.4], 1.05, 0.87, [1, 2, 3, 5, 46]],
  train: ['Valve train', [0, 0.034, 0], [0.16, 1, -0.38], 0.94, 0.62, [1]],
  starter: ['Starting circuit', [-0.2, -0.032, -0.2], [-0.46, 0.18, -1], 0.68, 0.44, [2, 46, 47, 1]],
  mesh: ['Pinion engagement', [-0.09, -0.14, -0.24], [-1, -0.32, -0.48], 0.235, 0.19, [2, 46]],
  fire: ['Cylinder 1 · end view', [0, 0, -1.6], [0, 0.01, 1], 0.805, 0.485, [44]],
};
export const parts = {
  case: [
    'Split crankcase',
    'Supports the crankshaft bearings and locates the opposed cylinder banks. Switch to Cutaway to look inside.',
  ],
  sump: [
    'Oil sump',
    'Collects returning oil below the crankcase. The oil pump recirculates it through the engine.',
  ],
  crank: [
    'Crankshaft',
    'Offset crankpins carry the connecting rods. The starter drives the crank through the ring gear. Once running, the pistons supply torque.',
  ],
  flange: [
    'Ring gear & propeller flange',
    'The pinion drives the toothed rim. The closed, dished support turns with the crankshaft and propeller flange.',
  ],
  cam: [
    'Camshaft',
    'The crank gear drives the cam at half crankshaft speed. Two crank revolutions complete one four-stroke cycle.',
  ],
  barrel: [
    'Cylinder barrel',
    'The bore guides the piston. External fins transfer heat to the cooling airflow.',
  ],
  head: [
    'Cylinder head',
    'The head encloses the combustion chamber, spark plugs and valve seats. Fins increase its cooling surface.',
  ],
  cover: [
    'Rocker cover',
    'Encloses the rocker arms and helps retain oil. Select Valve train to see the motion.',
  ],
  shrouds: ['Pushrod tubes', 'Cover the pushrods between the crankcase and cylinder heads.'],
  intake: [
    'Intake runner',
    'Carries induction air toward an intake port. The fuel nozzle meters into the port upstream of the intake valve.',
  ],
  exhaust: [
    'Exhaust stub',
    'Exhaust gas leaves the cylinder through the open exhaust valve and enters this pipe.',
  ],
  accessories: [
    'Accessory drive',
    'Engine rotation drives accessories at the rear of the crankcase, including the magnetos.',
  ],
  magnetos: [
    'Magnetos',
    'Engine rotation drives the magnetos. During normal running they generate ignition energy independently of the starter circuit.',
  ],
  filter: ['Oil filter', 'Removes particles from circulating oil.'],
  fuel: [
    'Fuel divider & nozzle lines',
    'The divider distributes metered fuel to the individual injection nozzles.',
  ],
  servo: ['Injection servo', 'Meters fuel in relation to airflow and mixture control position.'],
  ignition: [
    'Ignition lead & plug',
    'Two spark plugs serve each cylinder. Open Combustion to compare one flame front with two.',
  ],
  piston: [
    'Piston & rings',
    'The rings seal the chamber and control oil. Gas pressure moves the piston toward the crankshaft during expansion.',
  ],
  rod: [
    'Connecting rod',
    'The small end follows the wrist pin. The big end follows the crankpin in a circle.',
  ],
  pivot: ['Rocker pivot', 'Each rocker turns about a fixed shaft at the cylinder head.'],
  valve: [
    'Poppet valve',
    'The rocker opens the valve into the chamber. The spring closes it as lift decreases. Valve timing is simplified.',
  ],
  spring: ['Valve spring', 'Compresses as the valve opens and returns it to its seat.'],
  rocker: ['Rocker arm', 'Pivots to reverse the direction of pushrod motion and open the valve.'],
  pushrod: ['Pushrod & follower', 'Transfers cam lift through the follower to the rocker arm.'],
  battery: [
    'Ship battery',
    'Provides starting current through the starter relay. The illustration omits the master circuit and ground return.',
  ],
  relay: [
    'Starter relay',
    'The START signal closes the relay, supplying the starter assembly through a heavy cable.',
  ],
  wire: [
    'Starter wiring',
    'Blue marks the control circuit. Red marks the heavy feed. Bright runs show which wires carry power.',
  ],
  key: [
    'Ignition switch',
    'START commands the starter relay. Once released, the switch returns to the running position.',
  ],
  solenoid: [
    'Solenoid & shift fork',
    'The solenoid moves the pinion into mesh. At full engagement the motor contacts close. The fork travel is exaggerated.',
  ],
  motor: [
    'Starter motor',
    'Motor torque reaches the pinion through a reduction drive. The housing hides the internal reduction. The exposed shaft represents its output.',
  ],
  pinion: [
    'Sliding drive pinion',
    'The small gear slides axially, then turns the larger ring gear. After the engine takes over and the key returns to BOTH, the starter drive disengages.',
  ],
  chamber: [
    'Cylinder 1 · projected bore',
    'Viewed along the cylinder axis. Plug positions are spread apart for visibility. The flame and pressure traces are illustrative.',
  ],
  plugL: [
    'Spark plug A',
    'One of the two ignition points. Compare both plugs with the single-plug scenario.',
  ],
  plugR: [
    'Spark plug B',
    'The second ignition point shortens the distance a flame must travel. In Single plug this one is inactive.',
  ],
  spark: ['Spark gap', 'The flash marks the scheduled spark. It is stretched in time for visibility.'],
  burn: ['Flame front', 'The bright edge separates burning gas from the remaining unburned charge.'],
  hot: [
    'Abnormal ignition site',
    'In preignition a hot surface starts combustion before the spark. During detonation, part of the remaining charge autoignites after normal ignition.',
  ],
  knock: ['Pressure waves', 'Rapid end-gas autoignition produces pressure oscillations in the chamber.'],
};
// What the pilot can do with each combustion case: cause, what you see, what you do.
export const pilot = [
  ['Both plugs fire before top dead centre', 'Steady temperatures', 'Watch the engine instruments'],
  [
    'Wrong fuel grade, too lean at high power, long steep climb with little cooling',
    'High cylinder head temperature, less power, perhaps roughness',
    'Richer mixture, check the oil temperature, less power, climb less steeply',
  ],
  [
    'A glowing deposit or a damaged spark plug',
    'Less power, high temperature',
    'Less power, richer mixture, land and have the engine checked',
  ],
  [
    'One plug or one magneto does not fire',
    'RPM drops a little, exhaust gas gets hotter',
    'Ignition BOTH in flight. Compare in the next run-up',
  ],
  [
    'No spark or no fuel in this cylinder',
    'Rough engine, this exhaust gas gets colder',
    'Fuel pump ON, check the tank, mixture for smooth running, alternate air OPEN, ignition BOTH',
  ],
];
// A fixed note for a view, with its source if it needs one.
export const facts = {
  train: [
    'In the real engine both valves are open together for a moment around top dead centre. ' +
      'The leaving gas helps to pull in the fresh charge. This model opens them one after the other.',
  ],
  mesh: [
    'Lycoming gives 16.556 starter turns for one turn of the crankshaft. 149 teeth on the ring gear and 9 on the pinion give exactly this ratio.',
    'Lycoming 60297-36 [UNVERIFIED — check the page]',
  ],
};
export const anchors = {
  flange: ['Ring gear', null, [44, 292, 134]],
  case: ['Crankcase', null, [70, 62, 118]],
  head: ['Cylinder head', null, [340, 92, 60]],
  cover: ['Rocker cover', null, [-423, 31, 40]],
  fuel: ['Fuel divider', null, [0, -61, 206]],
  sump: ['Oil sump', null, [-120, -52, -200]],
  magnetos: ['Magnetos', null, [-100, -340, 55]],
  piston: ['Piston 1', 'Piston_1', [0, 0, 50]],
  rod: ['Rod 1', 'Rod_1', [103, 0, 0]],
  cam: ['Camshaft', null, [0, 20, 114]],
  crank: ['Crankshaft', null, [0, 204, 0]],
  spring: ['Valve spring', null, [-365, 62, 0]],
  rocker: ['Rocker', null, [-401, 0, 60]],
  pushrod: ['Pushrod', null, [195, -121, 94]],
  pinion: ['Pinion', 'Starter_pinion', [0, 0, 0]],
  motor: ['Motor', null, [-90, 166, -152]],
  solenoid: ['Solenoid', null, [-122, 172, -115]],
  fork: ['Shift fork', 'Sliding_fork', [-28, 0, 21]],
  rim: ['Ring gear', null, [-67, 291, -134]],
  key: ['START switch', null, [-344, 221, -118]],
  relay: ['Relay', null, [-225, 202, 22]],
  battery: ['Battery', null, [-358, 197, 52]],
  plugL: ['Plug A', null, [-229, 1569, 0]],
  plugR: ['Plug B', null, [229, 1569, 0]],
  chamber: ['Bore', null, [-116, 1590, -106]],
  hot: ['End gas', null, [0, 1576, 113]],
};
export const links = { fork: 'solenoid', rim: 'flange' };
export const layout = {
  engine: [
    ['head', -1, 0.17],
    ['case', -1, 0.42],
    ['flange', -1, 0.78],
    ['magnetos', 1, 0.16],
    ['cover', 1, 0.47],
    ['sump', 1, 0.82],
  ],
  cut: [
    ['piston', -1, 0.22],
    ['rod', -1, 0.52],
    ['flange', -1, 0.83],
    ['cam', 1, 0.24],
    ['crank', 1, 0.65],
    ['spring', 1, 0.85],
  ],
  train: [
    ['pushrod', -1, 0.14],
    ['piston', -1, 0.52],
    ['rod', -1, 0.81],
    ['cam', 1, 0.17],
    ['rocker', 1, 0.47],
    ['spring', 1, 0.71],
    ['crank', 1, 0.9],
  ],
  starter: [
    ['flange', -1, 0.12],
    ['crank', -1, 0.4],
    ['pinion', -1, 0.76],
    ['motor', -1, 0.92],
    ['battery', 1, 0.13],
    ['relay', 1, 0.46],
    ['key', 1, 0.8],
  ],
  mesh: [
    ['rim', -1, 0.3],
    ['pinion', -1, 0.62],
    ['fork', 1, 0.16],
    ['solenoid', 1, 0.38],
    ['motor', 1, 0.82],
  ],
  fire: [
    ['plugL', -1, 0.36],
    ['chamber', -1, 0.8],
    ['plugR', 1, 0.67],
    ['hot', 1, 0.18],
  ],
};
export const small = Object.fromEntries(
  Object.entries(layout).map(([v, l]) => [
    v,
    [-1, 1].flatMap((s) => {
      let a = l.filter((t) => t[1] === s);
      return [a[0][0], a.at(-1)[0]];
    }),
  ]),
);
