// Positions in the glTF frame: +X aircraft right, +Y up, -Z propeller end.
export const stations = [null, [1, -0.151], [-1, -0.061], [1, 0.061], [-1, 0.151]];
export const order = [1, 3, 2, 4];
export const phases = ['Power', 'Exhaust', 'Intake', 'Compression'];
export const colors = ['#ff8057', '#b8a3f7', '#62ccfa', '#f7ca67'];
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
      'The flange rotates with the crankshaft. The toothed starter ring surrounds the support behind it.',
    ],
  },
  'Valve train': {
    cam: [
      'Camshaft',
      'The camshaft sits above the crankshaft and turns once per four strokes. Its lobes move the valve followers.',
    ],
    pushrod: ['Pushrod', 'The follower moves the pushrod outward as a cam lobe passes under it.'],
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
      'The finned head closes the combustion chamber and carries the valves and spark plugs.',
    ],
    cover: [
      'Rocker cover',
      'The cover encloses the rocker arms and the outboard ends of both valve assemblies.',
    ],
    sump: [
      'Oil sump',
      'The wet sump at the base of the crankcase stores engine oil. The filler is shown with a yellow cap.',
    ],
  },
  'Air, fuel & ignition': {
    intake: [
      'Intake runner',
      'Each curved intake pipe carries air from the induction housing to a cylinder head.',
    ],
    exhaust: [
      'Exhaust outlet',
      'A short stub shows where exhaust leaves the head. Downstream aircraft exhaust plumbing is omitted.',
    ],
    servo: ['Fuel servo', 'The fuel metering assembly regulates fuel flow in relation to induction airflow.'],
    fuel: [
      'Flow divider & lines',
      'The divider distributes metered fuel to the injection nozzles through individual lines.',
    ],
    ignition: [
      'Spark plugs & leads',
      'There are two plugs per cylinder. The ignition leads are shown with simplified routing.',
    ],
    magnetos: [
      'Magnetos',
      'Two engine-driven magnetos at the rear make the spark. Each magneto fires one plug in every cylinder.',
    ],
  },
  Accessories: {
    governor: [
      'Propeller governor',
      'It boosts engine oil pressure and sends oil through the hollow crankshaft to the propeller hub. The RPM lever sets it. Position after the manual, shape simplified.',
    ],
    alternator: [
      'Alternator',
      'The engine drives it with a belt. It supplies 28 V DC, up to 70 A, for the systems and charges the battery.',
    ],
    belt: [
      'Belt',
      'It runs from the pulley behind the starter ring to the alternator. If it breaks, the battery alone supplies the systems.',
    ],
    accessories: [
      'Accessory housing & pump',
      'This rear housing provides mounting points and contains the drive gears. Some accessory details are simplified.',
    ],
    filter: ['Oil filter', 'The spin-on filter is mounted at the back of the engine.'],
    starter: [
      'Starter motor',
      'It sits at the lower front left of the crankcase. It drives the toothed ring during cranking. Engagement is outside this animation.',
    ],
  },
};
export const parts = Object.assign({}, ...Object.values(catalog));
export function visibleIn(obj, mode) {
  const layer = Number(obj.userData.layer.slice(0, 2));
  return mode === 'mechanism' ? layer === 1 : mode === 'assembled' ? layer !== 5 : layer !== 4;
}
