export const views = {
  engine: ['Dual ignition', [0, 0.01, 0.145], [0.125, 0.96, 0.69], 1.03, 0.885, [41]],
  mag: ['Inside a magneto', [0, 0, 1.12], [0.07, 0.145, 1], 0.89, 0.51, [42]],
  switch: ['Ignition switch', [-1.13, 0.007, 0], [0.005, 0.105, 1], 0.84, 0.467, [43]],
  bore: ['Cylinder 1', [1.13, 0, 0], [0.065, 0.18, 1], 0.814, 0.475, [44]],
};
export const parts = {
  engine: [
    'Lycoming IO-360-M1A',
    'Four opposed cylinders fire in the order 1, 3, 2, 4. Cylinder numbers are referenced from the cockpit looking toward the propeller.',
  ],
  magL: [
    'Left magneto',
    'The engine turns this magneto even when its primary is grounded. When enabled, it supplies one plug in each cylinder.',
  ],
  magR: [
    'Right magneto',
    'The right magneto supplies the second plug in every cylinder. Selecting L normally grounds the right magneto through its P-lead.',
  ],
  leadL: [
    'Left harness',
    'Blue identifies the four leads from the left magneto. A bright pulse shows the lead that is firing. The crossed harness is illustrative: two upper and two lower plugs.',
  ],
  leadR: [
    'Right harness',
    'The amber leads connect the right magneto to a separate plug in each of the same four cylinders. A bright pulse shows the firing lead.',
  ],
  rotor: [
    'Permanent magnet',
    'The engine rotates the magnet. The changing magnetic flux through the iron core induces voltage in the primary winding.',
  ],
  core: [
    'Laminated core',
    'The magnetic circuit carries the changing flux through the coil. The core is made of stacked metal laminations.',
  ],
  coil: [
    'Ignition coil',
    'Current in the primary establishes a magnetic field. When the points break the circuit the rapid change in flux induces high voltage in the many turns of the secondary.',
  ],
  points: [
    'Breaker contacts',
    'The cam separates the points. Interrupting primary current rapidly changes the coil field. A grounded P-lead keeps a path to ground even with these contacts open.',
  ],
  late: [
    'Late contact',
    'The retard breaker. Only the left magneto has it: Slick 4347. It opens after the main contact, here 25° later as an example. While the engine runs nothing uses it. During the start the SlickSTART box connects it, so the spark comes near the top of the stroke.',
  ],
  boost: [
    'To the SlickSTART box',
    'Terminal 3 of the box goes to this contact. Terminal 1 goes to the coil, at the P-terminal. Open SlickSTART in detail in the Starting lab for the whole circuit.',
  ],
  cam: [
    'Cam and drive gear',
    'The cam opens the breaker points at timed intervals. The drive pinion meshes with the larger distributor gear.',
  ],
  capacitor: [
    'Condenser',
    'This capacitor is connected across the breaker points. It reduces contact arcing and helps the primary magnetic field collapse rapidly.',
  ],
  dist: [
    'Distributor',
    'The distributor turns once per two crankshaft revolutions. The moving finger directs each pulse to the next cylinder terminal.',
  ],
  term: [
    'Distributor posts',
    'The terminals are numbered by destination cylinder. Follow the finger clockwise through 1, 3, 2, 4.',
  ],
  plead: [
    'P-terminal',
    'The P-lead connects the primary circuit to the ignition switch. Grounding this terminal disables spark output while the rotor continues to turn.',
  ],
  key: [
    'Ignition switch',
    'OFF, R, L, BOTH, START. OFF grounds both magnetos. R grounds the left. L grounds the right. START turns the starter and springs back to BOTH.',
  ],
  groundL: [
    'Left P-lead',
    'OFF and R close the left grounding path. The left magneto still turns with the engine but gives no spark.',
  ],
  groundR: [
    'Right P-lead',
    'OFF and L normally close this path. The no-drop example shows an open right grounding circuit.',
  ],
  plugL: [
    'Left-fed plug',
    'The blue plug is supplied by the left magneto. The cutaway rotates the chamber into view so both gaps are visible.',
  ],
  plugR: [
    'Right-fed plug',
    'The amber plug is supplied by the right magneto. One plug per cylinder remains active on a healthy single magneto.',
  ],
  chamber: [
    'Cylinder 1',
    'View down the bore. Blue is unburned charge. Bright edges are flame fronts. Travel, timing and spark duration are exaggerated.',
  ],
  burn: [
    'Flame front',
    'Two ignition sites shorten flame travel. Burning from one plug takes longer, reducing power and typically reducing RPM at the run-up setting.',
  ],
  housing: [
    'Magneto section',
    'The magnet, contacts and distributor are opened into one plane. The primary and secondary windings share a core. Positions and sizes are schematic.',
  ],
  spark: [
    'Ignition event',
    'The light identifies a firing event. On the engine view each flash at a plug boot marks the spark inside the cylinder.',
  ],
};
export const anchors = {
  magL: ['Left magneto', null, [-100, -340, 58]],
  magR: ['Right magneto', null, [100, -340, 58]],
  leadL: ['Left leads', null, [-372, -266, 122]],
  leadR: ['Right leads', null, [262, -190, 143]],
  c2: ['No. 2', null, [-318, 31, 70]],
  c4: ['No. 4', null, [-318, -151, 70]],
  c1: ['No. 1', null, [318, 92, 70]],
  c3: ['No. 3', null, [318, -90, 70]],
  rotor: ['Permanent magnet', 'Mag_section', [-246, -40, -36]],
  coil: ['Coil windings', 'Mag_section', [-242, -36, 133]],
  core: ['Iron core', 'Mag_section', [-352, -22, 45]],
  plead: ['P-terminal', 'Mag_section', [-45, -42, -149]],
  capacitor: ['Condenser', 'Mag_section', [23, -38, 106]],
  points: ['Breaker points', 'Mag_section', [68, -30, 12]],
  cam: ['Cam', 'Mag_section', [9, -25, -37]],
  late: ['Late contact', 'Mag_section', [68, -30, -88]],
  boost: ['To SlickSTART', 'Mag_section', [58, -40, -156]],
  dist: ['Distributor', 'Mag_section', [206, -55, -38]],
  groundL: ['Left P-lead', 'Switch_section', [-217, 0, -99]],
  groundR: ['Right P-lead', 'Switch_section', [217, 0, -99]],
  left: ['Left magneto', 'Switch_section', [-304, -60, 68]],
  right: ['Right magneto', 'Switch_section', [304, -60, 68]],
  contactL: ['Ground contact', 'Contact_L', [88, 0, 0]],
  contactR: ['Ground contact', 'Contact_R', [-88, 0, 0]],
  plugL: ['Left-fed plug', 'Bore_section', [-269, -54, 0]],
  plugR: ['Right-fed plug', 'Bore_section', [269, -54, 0]],
  gapL: ['Spark gap', 'Bore_section', [-125, -36, -26]],
  gapR: ['Spark gap', 'Bore_section', [125, -36, -26]],
  chamber: ['Cylinder 1', 'Bore_section', [0, -13, 151]],
};
export const links = {
  c1: 'engine',
  c2: 'engine',
  c3: 'engine',
  c4: 'engine',
  left: 'magL',
  right: 'magR',
  contactL: 'groundL',
  contactR: 'groundR',
  gapL: 'plugL',
  gapR: 'plugR',
};
export const layout = {
  engine: [
    ['c2', -1, 0.11],
    ['c4', -1, 0.36],
    ['leadL', -1, 0.59],
    ['magL', -1, 0.87],
    ['c1', 1, 0.1],
    ['c3', 1, 0.32],
    ['leadR', 1, 0.56],
    ['magR', 1, 0.86],
  ],
  mag: [
    ['coil', -1, 0.13],
    ['core', -1, 0.38],
    ['rotor', -1, 0.63],
    ['plead', -1, 0.87],
    ['capacitor', 1, 0.04],
    ['points', 1, 0.2],
    ['dist', 1, 0.37],
    ['cam', 1, 0.53],
    ['late', 1, 0.69],
    ['boost', 1, 0.85],
  ],
  switch: [
    ['left', -1, 0.18],
    ['groundL', -1, 0.62],
    ['contactL', -1, 0.86],
    ['right', 1, 0.18],
    ['groundR', 1, 0.62],
    ['contactR', 1, 0.86],
  ],
  bore: [
    ['plugL', -1, 0.26],
    ['gapL', -1, 0.73],
    ['plugR', 1, 0.26],
    ['gapR', 1, 0.73],
  ],
};
export const small = {
  engine: ['c2', 'magL', 'c1', 'magR'],
  mag: ['coil', 'rotor', 'points', 'dist'],
  switch: ['left', 'groundL', 'right', 'groundR'],
  bore: ['plugL', 'gapL', 'plugR', 'gapR'],
};
