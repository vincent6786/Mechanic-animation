export const views = {
  system: ['Wet sump circuit', [0, -0.032, 0], [0.04, 0.3, 1], 1.74, 0.92, [51, 52]],
  pump: ['Gear pump', [-1.48, 0, 0], [0.135, 0.11, 1], 0.53, 0.47, [53]],
  valve: ['Thermostatic bypass', [0, 0, 1.34], [0.04, 0.13, 1], 0.856, 0.46, [54]],
  core: ['Oil cooler', [1.47, -0.03, 0], [0.88, 0.52, 1], 1.05, 0.706, [55]],
  engine: ['Engine galleries', [0.374, 0, 0], [0.18, 0.96, 0.79], 1.04, 0.76, [52]],
};
export const parts = {
  sump: [
    'Wet sump',
    'Oil collects in the bottom of the engine. The pump draws from this reservoir and gravity brings oil back to it.',
  ],
  screen: [
    'Suction screen',
    'A coarse screen intercepts larger debris on the inlet side of the oil pump. Fine filtration comes later.',
  ],
  pump: [
    'Engine-driven oil pump',
    'The gears separate at the inlet. Oil fills the spaces between the teeth and the housing. The gears carry it around the outside and force it out as they mesh.',
  ],
  core: [
    'Oil passages',
    'The inlet header divides the oil among channels in the cooler. The outlet header collects the oil and sends it back toward the filter. The channels are shown open for clarity.',
  ],
  bypass: [
    'Cooler bypass',
    'The bypass is a short path in parallel with the cooler. Cold oil can take this easier route. It still goes through filtration on the way to the engine.',
  ],
  filter: [
    'Pressure-side filtration',
    'Both routes rejoin before filtration. This cutaway shows the filter symbolically. The Lycoming schematic labels an oil filter and the description discusses a pressure screen.',
  ],
  relief: [
    'Pressure relief valve',
    'This valve regulates system pressure by spilling excess oil back to the sump. The green branch illustrates that return when the valve opens.',
  ],
  governor: [
    'Propeller governor',
    'The governor boosts engine oil pressure to change the propeller blade angle. Oil that it does not use returns to the sump. If oil pressure is lost, the blades go to fine pitch and RPM rises.',
  ],
  gallery: [
    'Main oil gallery',
    'Filtered oil feeds parallel passages to the crankshaft bearings, camshaft bearings and valve train. The galleries are drawn outside the castings so you can follow them.',
  ],
  journal: [
    'Main and rod bearings',
    'Oil enters at the main bearings. Passages inside the crankshaft carry oil to the connecting rod journals. The oil film separates bearing surfaces.',
  ],
  piston: [
    'Splash lubrication',
    'Oil thrown from the moving assembly reaches the piston and piston pin. Residual oil drains into the sump.',
  ],
  cam: [
    'Camshaft',
    'Oil galleries supply the cam bearings and tappets. Splash also lubricates the cam lobes. The cam turns at half the crankshaft speed.',
  ],
  valves: [
    'Hollow pushrods',
    'Oil travels through the tappets and hollow pushrods to the rockers. One highlighted path per cylinder represents this supply.',
  ],
  head: [
    'Cylinder head',
    'Oil carried by the hollow pushrods lubricates the rocker mechanism. Oil from the rocker boxes drains back to the sump.',
  ],
  return: [
    'Gravity return',
    'The green paths show oil draining back to the wet sump from the rocker boxes and crankcase. The pump draws it into the circuit again.',
  ],
  wax: [
    'Vernatherm',
    'The thermostatic element lengthens as oil warms. Its cone seats across the shortcut. A restriction can force the bypass open so oil can continue toward the engine.',
  ],
  fins: [
    'Cooling fins',
    'Thin metal fins increase the surface area exposed to moving air. Heat moves from warm oil through the metal into that air.',
  ],
  air: [
    'Cooling air',
    'The blue air passes through the gaps between oil channels. With a warm engine, reducing airflow reduces heat transfer even if the oil route stays the same.',
  ],
  flow: [
    'Moving tracers',
    'Amber traces oil supply, green traces oil returning to the sump and blue traces cooling air. The width of the flow shows which route is active. They are not flow measurements.',
  ],
};
const p = 'Pump_mount',
  v = 'Valve_mount',
  c = 'Cooler_mount',
  e = 'Engine_mount';
export const anchors = {
  smallCool: ['Oil cooler', null, [-540, -40, 244]],
  shortcut: ['Bypass', null, [-540, -50, 13]],
  smallPump: ['Gear pump', null, [-677, -40, -181]],
  screen: ['Suction screen', null, [128, -219, -298]],
  gallery: ['Oil gallery', null, [246, -201, 264]],
  drain: ['Gravity return', null, [690, -151, -86]],
  sump: ['Wet sump', null, [400, -180, -294]],
  relief: ['Pressure relief', null, [-54, -58, -73]],
  governor: ['Propeller governor', null, [190, 190, 354]],
  filter: ['Filter', null, [-176, -96, 10]],
  inlet: ['From sump', p, [0, -52, -197]],
  outlet: ['To cooler circuit', p, [0, -58, 206]],
  left: ['Drive gear', p, [-82, -75, 0]],
  right: ['Idler gear', p, [82, -75, 0]],
  pocket: ['Oil pocket', p, [-169, -68, 5]],
  mesh: ['Gear mesh', p, [0, -55, 5]],
  enter: ['From pump', v, [-298, -55, -47]],
  seat: ['Bypass seat', v, [0, -65, -29]],
  wax: ['Thermal element', v, [224, -20, -47]],
  spring: ['Spring', v, [142, -26, -47]],
  leave: ['To filter', v, [130, -51, -186]],
  detour: ['Cooler path', v, [0, -59, 155]],
  header: ['Oil inlet', c, [-272, -60, -200]],
  exit: ['Oil outlet', c, [272, -60, -200]],
  fins: ['Metal fins', c, [-98, -65, 68]],
  channels: ['Oil channel', c, [106, -75, 45]],
  air: ['Incoming air', c, [-104, -323, -68]],
  heated: ['Outgoing air', c, [175, 308, 113]],
  journal: ['Main bearing', e, [0, -205, 0]],
  cam: ['Camshaft', e, [0, 60, 114]],
  valves: ['Hollow pushrod', e, [225, -121, 89]],
  piston: ['Piston', e, [-182, 31, 24]],
  return: ['Rocker drain', e, [-270, -151, -180]],
  head: ['Rocker box', e, [401, -90, 40]],
  drops: ['Sump return', e, [0, 0, -189]],
  headerL: ['Oil gallery', e, [-61, 20, 88]],
};
export const links = {
  smallCool: 'core',
  shortcut: 'bypass',
  smallPump: 'pump',
  drain: 'return',
  inlet: 'screen',
  outlet: 'pump',
  left: 'pump',
  right: 'pump',
  pocket: 'pump',
  mesh: 'pump',
  enter: 'pump',
  seat: 'bypass',
  leave: 'filter',
  spring: 'wax',
  detour: 'core',
  header: 'core',
  exit: 'core',
  channels: 'core',
  heated: 'air',
  drops: 'return',
  headerL: 'gallery',
};
const row = (l, r) =>
  [l, r].flatMap((list, i) => list.map((k, j) => [k, i ? 1 : -1, 0.08 + (0.84 * j) / (list.length - 1)]));
export const layout = {
  system: row(
    ['smallCool', 'shortcut', 'filter', 'smallPump', 'screen'],
    ['governor', 'gallery', 'drain', 'relief', 'sump'],
  ),
  pump: row(['pocket', 'left', 'inlet'], ['outlet', 'right', 'mesh']),
  valve: row(['detour', 'enter', 'seat'], ['wax', 'spring', 'leave']),
  core: row(['fins', 'air', 'header'], ['heated', 'channels', 'exit']),
  engine: row(['headerL', 'piston', 'journal', 'return'], ['cam', 'valves', 'head', 'drops']),
};
export const small = {
  system: ['smallCool', 'smallPump', 'gallery', 'sump'],
  pump: ['pocket', 'inlet', 'outlet', 'right'],
  valve: ['detour', 'seat', 'wax', 'leave'],
  core: ['fins', 'header', 'heated', 'exit'],
  engine: ['piston', 'return', 'valves', 'drops'],
};
