export const views = {
  system: ['Induction path', [0, 0.032, 0], [0.067, 0.12, 1], 1.23, 0.541, [61, 62, 63]],
  valve: ['Alternate air valve', [0.041, 0.02, 0], [0.56, 0.19, 1], 0.58, 0.544, [62]],
  servo: ['Throttle body', [0.313, 0.02, 0], [0.11, 0.24, 1], 0.64, 0.32, [63]],
  engine: ['Engine from below', [0, -0.13, 1.475], [0.045, -1, 0.29], 1.05, 0.72, [64]],
  port: ['Cylinder 1', [0, 0.071, -1.43], [0.03, 0.106, 1], 0.953, 0.696, [65]],
};
export const parts = {
  inlet: [
    'Normal air inlet',
    'A molded duct in the lower engine cowling admits outside air. A flexible seal connects the duct to the air filter housing.',
  ],
  filter: [
    'Paper filter',
    'The normal source goes through the filter before entering the fuel servo. Restriction reduces the available air. Try selecting Blocked with alternate air closed.',
  ],
  block: [
    'Filter obstruction',
    'This overlay represents an obstructed normal intake. Opening alternate air provides another path. It does not remove the obstruction.',
  ],
  lever: [
    'Alternate air lever',
    'A cockpit lever on the left side of the center console moves a Bowden cable. Pull it to open alternate air: in ice, or when manifold pressure falls. For start and take-off it is closed. It is drawn beside the valve so both motions are visible.',
  ],
  cable: [
    'Bowden cable',
    'The inner wire slides in a flexible sheath. It pulls the operating arm and rotates the valve body inside the flange.',
  ],
  flange: [
    'Fixed flange',
    'The flange has six inlet holes around its circumference. Compare their position with the openings in the rotating body.',
  ],
  sleeve: [
    'Rotary valve body',
    'With alternate air closed, the openings are offset. Opening the lever aligns them and admits warm, unfiltered engine-bay air downstream of the paper filter.',
  ],
  venturi: [
    'Fuel servo venturi',
    'Air accelerates through the narrow throat. The servo senses the pressure difference to meter fuel. The nozzles deliver that fuel at the cylinder intake ports.',
  ],
  throttle: [
    'Throttle butterfly',
    'Opening the plate admits more air. Both intake sources use this same throttle. Changing the source leaves the plate angle alone.',
  ],
  plenum: [
    'Induction plenum',
    'This air passage is integral to the oil sump assembly. Air stays separate from the oil. Four individual pipes carry air to the cylinder heads.',
  ],
  crank: [
    'Crankshaft and rods',
    'Each connecting rod links a piston to a crankpin. The crankshaft turns twice per four-stroke cycle.',
  ],
  piston: [
    'Piston',
    'As the piston moves away from the head on the intake stroke, cylinder volume increases and pressure falls. Air enters through the open intake valve.',
  ],
  head: [
    'Cylinder head',
    'Each cylinder has its own intake port and intake valve. Follow the highlighted runner to the head.',
  ],
  cam: ['Camshaft', 'The camshaft turns at half crankshaft speed to time the intake and exhaust valves.'],
  nozzle: [
    'Fuel nozzle',
    'The continuous-flow system supplies fuel at the intake port. The intake valve admits the air-fuel charge into the cylinder during the intake stroke.',
  ],
  intake: [
    'Intake valve',
    'The intake valve lifts off its seat. The piston moves away from the cylinder head, drawing the charge into the growing volume.',
  ],
  exhaust: [
    'Exhaust valve',
    'During the exhaust stroke the piston moves toward the head and pushes spent gases through the open exhaust valve.',
  ],
  flow: [
    'Flow tracers',
    'Blue marks filtered air. Amber marks unfiltered air from the engine bay. Green identifies the charge entering the cylinder, and red marks exhaust.',
  ],
};
for (let n = 1; n <= 4; n++)
  parts['runner' + n] = [
    'Cylinder ' + n + ' intake pipe',
    'This runner feeds cylinder ' +
      n +
      '. In this slowed model its pulse coincides with the intake stroke. The sequence repeats every two crankshaft turns.',
  ];
const e = 'Engine_mount',
  p = 'Cylinder_mount';
export const anchors = {
  inlet: ['Lower cowl inlet', null, [-500, -10, 14]],
  filter: ['Paper filter', null, [-272, -13, -83]],
  outside: ['Outside air', null, [-415, -17, 83]],
  sleeve: ['Alternate ports', null, [0, -103, 0]],
  lever: ['Cockpit lever', null, [180, -118, 133]],
  venturi: ['Venturi', null, [217, -10, -49]],
  throttle: ['Throttle', null, [392, -96, 0]],
  out: ['To plenum', null, [526, -14, -31]],
  cable: ['Control cable', null, [-91, -135, 110]],
  wire: ['Operating arm', 'Rotary_valve_body', [-94, -138, 0]],
  flange: ['Fixed flange', null, [40, -105, 20]],
  seal: ['End seal', null, [62, -107, 35]],
  ports: ['Radial inlet', null, [0, -53, -94]],
  body: ['Rotating body', null, [-96, -97, -18]],
  inletServo: ['Air inlet', null, [111, -1, 49]],
  plate: ['Butterfly shaft', null, [391, -90, 0]],
  shaft: ['Throttle arm', 'Throttle_butterfly', [0, -103, -57]],
  plenum: ['Common plenum', e, [0, -160, -300]],
  runner1: ['No. 1', e, [258, -77, -254]],
  runner2: ['No. 2', e, [-258, -75, -254]],
  runner3: ['No. 3', e, [258, -201, -254]],
  runner4: ['No. 4', e, [-258, -196, -254]],
  feed: ['From throttle', e, [0, 48, -304]],
  nozzle: ['Fuel nozzle', p, [-231, -15, 276]],
  intake: ['Intake valve', 'Poppet_intake', [0, -10, 0]],
  exhaust: ['Exhaust valve', 'Poppet_exhaust', [0, -10, 0]],
  piston: ['Piston', 'Piston_crown', [26, -84, 56]],
  crank: ['Crankshaft', p, [275, -24, 0]],
  mix: ['Intake port', p, [-335, 0, 167]],
};
export const links = {
  outside: 'inlet',
  out: 'plenum',
  wire: 'cable',
  seal: 'flange',
  ports: 'flange',
  body: 'sleeve',
  inletServo: 'venturi',
  plate: 'throttle',
  shaft: 'throttle',
  feed: 'plenum',
  mix: 'intake',
};
const row = (l, r) =>
  [l, r].flatMap((list, i) => list.map((k, j) => [k, i ? 1 : -1, 0.09 + (0.82 * j) / (list.length - 1)]));
export const layout = {
  system: row(['outside', 'inlet', 'filter', 'sleeve'], ['lever', 'venturi', 'throttle', 'out']),
  valve: row(['cable', 'wire', 'body'], ['lever', 'flange', 'sleeve', 'ports']),
  servo: row(['inletServo', 'venturi'], ['plate', 'out']),
  engine: row(['runner4', 'runner2', 'feed'], ['runner3', 'runner1', 'plenum']),
  port: row(['nozzle', 'mix', 'intake', 'exhaust'], ['piston', 'crank']),
};
export const small = {
  system: ['inlet', 'filter', 'lever', 'throttle'],
  valve: ['cable', 'body', 'lever', 'sleeve'],
  servo: ['inletServo', 'venturi', 'plate', 'out'],
  engine: ['runner4', 'runner2', 'runner3', 'runner1'],
  port: ['nozzle', 'exhaust', 'piston', 'crank'],
};
