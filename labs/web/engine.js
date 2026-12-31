// Positions in the glTF frame: +X aircraft right, +Y up, -Z propeller end.
// Side and distance along the crankshaft, measured in Lycoming 60297-36 Figure 2-1.
export const stations = [null, [1, -0.092], [-1, -0.031], [1, 0.09], [-1, 0.151]];
export const order = [1, 3, 2, 4];
export const phases = ['Power', 'Exhaust', 'Intake', 'Compression'];
export const colors = ['#ffad52', '#a9b9ce', '#50daff', '#a599ff'];
export const stroke = (angle, cylinder) =>
  Math.floor(((angle - 180 * order.indexOf(cylinder) + 720) % 720) / 180);
export const catalog = {
  'Rotating assembly': {
    crank: [
      'Crankshaft',
      'The offset journals carry the big ends of the connecting rods. The crankshaft turns twice in one four-stroke cycle.',
    ],
    rod: [
      'Connecting rod',
      'The small end pivots at the piston pin. The big end follows a circular path around the crankshaft.',
    ],
    piston: [
      'Piston',
      'The piston slides along the cylinder axis. It travels 4.375 inches between top and bottom dead center.',
    ],
    flange: [
      'Propeller flange',
      'The flywheel is a closed, dished disc on the crankshaft flange. It carries the 149 teeth for the starter and the belt groove for the alternator.',
    ],
  },
  'Valve train': {
    cam: [
      'Camshaft',
      'The camshaft sits above the crankshaft and turns once per four strokes. It has six lobes: opposite cylinders share one intake lobe.',
    ],
    pushrod: [
      'Pushrod',
      'The follower moves the pushrod outward as a cam lobe passes. The rods slope down from the camshaft to the cylinder heads.',
    ],
    rocker: ['Rocker arm', 'The rocker pivots so that outward pushrod motion pushes the valve inward.'],
    pivot: [
      'Rocker pivot & spring seat',
      'The shaft supports the rotating rocker. The fixed seat supports the inboard end of the spring.',
    ],
    valve: [
      'Valve',
      'The intake valve admits the charge. The exhaust valve lets combustion gases leave the cylinder.',
    ],
    spring: [
      'Valve spring',
      'The spring compresses as the valve opens and returns it to its seat as the lobe passes.',
    ],
    gears: [
      'Timing gears',
      'The crankshaft gear turns two idler gears at half speed. The left one drives the camshaft and the left magneto, the right one the right magneto.',
    ],
    shrouds: [
      'Pushrod tubes',
      'These tubes enclose the pushrods that run from the crankcase toward each rocker box.',
    ],
  },
  'Structure & cooling': {
    case: [
      'Crankcase',
      'The split case supports the crankshaft and camshaft and carries the four cylinder assemblies.',
    ],
    barrel: [
      'Cylinder barrel',
      'The fins increase the area exposed to cooling air. The bore measures 5.125 inches across.',
    ],
    head: [
      'Cylinder head',
      'The head is screwed onto the barrel for good. It carries the valves and one upper and one lower spark plug, which lean outward.',
    ],
    cover: [
      'Rocker cover',
      'Six screws and a gasket hold the cover. It encloses the rocker arms and the outer ends of both valves.',
    ],
    sump: [
      'Oil sump',
      'The wet sump under the rear half stores the engine oil, up to 8 qt. Its lower part is also the first part of the intake manifold. The dipstick has a yellow cap.',
    ],
  },
  'Air, fuel & ignition': {
    intake: [
      'Intake runner',
      'Air leaves the housing in the lower sump through four pipes. Each one curves up to the lower side of a cylinder head.',
    ],
    exhaust: [
      'Exhaust outlet',
      'Exhaust leaves the head downward, next to the intake. The pipes and the muffler belong to the aircraft: see the engine compartment.',
    ],
    servo: [
      'Fuel injector',
      'It sits in front of the sump. Air enters from the front past the throttle plate, and the round regulator on the left meters fuel to match the airflow.',
    ],
    fuel: [
      'Flow divider & lines',
      'The divider distributes metered fuel to the injection nozzles through individual lines.',
    ],
    ignition: [
      'Spark plugs & leads',
      'There are two plugs per cylinder. The leads run aft above the cylinders, those of the lower plugs come up between the rocker covers.',
    ],
    magnetos: [
      'Magnetos',
      'Two gear-driven magnetos at the rear make the spark. The left one fires the upper plugs on the left and the lower plugs on the right.',
    ],
  },
  Accessories: {
    governor: [
      'Propeller governor',
      'It boosts engine oil pressure and sends oil through the hollow crankshaft to the propeller hub. The RPM lever sets it. It sits on the left of the nose and turns at 0.947 times engine speed.',
    ],
    alternator: [
      'Alternator',
      'A belt turns it 3.2 times as fast as the engine (3 times in this animation). It supplies 28 V DC, up to 70 A, and charges the battery.',
    ],
    belt: [
      'Belt',
      'It runs from the groove behind the starter ring to the alternator. If it breaks, the battery alone supplies the systems.',
    ],
    accessories: [
      'Accessory housing & pump',
      'The rear housing covers the timing gears and holds the oil pump. The diaphragm fuel pump sits at the lower left. The four corner brackets carry the engine mounts.',
    ],
    filter: ['Oil filter', 'The spin-on filter points straight back from the middle of the accessory housing.'],
    starter: [
      'Starter motor',
      'It sits at the lower front left of the crankcase. Its 9 tooth pinion turns the 149 teeth of the ring, 16.6 turns for one turn of the propeller. Engagement: chapter Starter drive.',
    ],
  },
};
export const parts = Object.assign({}, ...Object.values(catalog));
export function visibleIn(obj, mode) {
  const layer = Number(obj.userData.layer.slice(0, 2));
  return mode === 'mechanism' ? layer === 1 : mode === 'assembled' ? layer !== 5 : layer !== 4;
}
