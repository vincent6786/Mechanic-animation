export const views = {
  system: ['Power distribution', [0, 0, 0], [0.07, 0.13, 1], 1.36, 0.76, [81]],
  panel: ['G1000 · flight deck', [0, 0, -1.6], [0, 0.01, 1], 1.4, 0.54, [82]],
  loads: ['Equipment by bus', [0, 0, -3.2], [0, 0.02, 1], 1.36, 0.64, [83]],
  standby: ['Emergency supply', [0, 0, -4.8], [0.1, 0.15, 1], 1.13, 0.53, [84]],
};
export const parts = {
  battery: [
    'Ship battery · 24 V',
    'It sits in the engine compartment, on the right side of the firewall. With the battery master on, the battery relay connects it to Essential. In normal operation the alternator can recharge it.',
  ],
  alternator: [
    'Belt-driven alternator · 28 V, 70 A',
    'The regulator controls alternator output. The pulley can keep turning after an electrical failure. The displayed 0 A refers to alternator output.',
  ],
  external: [
    'External power receptacle',
    'A ground source plugs in here and supplies the buses. In this model it is used with the engine stopped.',
  ],
  belt: [
    'Alternator belt',
    'The engine drives the alternator with this belt. A broken or slipping belt stops the output.',
  ],
  cb_pfd: ['PFD breaker', 'Pull it and only the PFD loses power. The Essential bus stays live.'],
  cb_gia1: ['GIA 1 breaker', 'Pull it and only the first integrated avionics unit loses power.'],
  cb_mfd: ['MFD breaker', 'Pull it and only the MFD loses power. The PFD then shows composite format.'],
  cb_gia2: ['GIA 2 breaker', 'Pull it and only the second integrated avionics unit loses power.'],
  cb_gma: ['AUDIO breaker', 'Pull it and only the GMA 1347 audio panel loses power.'],
  gia1: ['GIA 1', 'First integrated avionics unit with GPS 1, NAV 1 and COM 1. Fed by Essential.'],
  gia2: ['GIA 2', 'Second integrated avionics unit with GPS 2, NAV 2 and COM 2. Fed by the Avionics bus.'],
  tie: [
    'Essential bus tie',
    'The two buses normally connect. Selecting ESS BUS in the failure example opens the tie so that the battery supplies only Essential. Breakers and bypass diode are simplified.',
  ],
  ess: [
    'Essential bus',
    'Feeds the PFD, first integrated avionics unit, attitude and air data, engine interface and other selected equipment. It is energized in normal operation too.',
  ],
  main: [
    'Main aircraft bus',
    'The alternator feeds Main. A closed tie also gives the battery a path to Main. This bus feeds the MFD and the avionics relay.',
  ],
  av: [
    'Main avionics bus',
    'Requires Main power and the avionics master. It supplies the second integrated avionics unit and optional equipment in this example.',
  ],
  avRelay: [
    'Avionics master relay',
    'The avionics master controls the feed from Main to the avionics bus. Try turning it off while generating. Both display units still have their own power.',
  ],
  pfd: [
    'Primary flight display',
    'Essential powers the PFD. With the MFD unpowered in the ESS-only example, the PFD combines flight and engine information.',
  ],
  mfd: [
    'Multifunction display',
    'Main powers the MFD directly. Alternator loss alone does not black out the MFD while the charged battery and closed tie still power Main.',
  ],
  audio: [
    'GMA 1347 audio panel',
    'The G1000 power distribution diagram puts it on the Main Avionics bus. With ESS BUS on or the avionics master off it loses power and fails safe to COM1 on the pilot headset, with no speaker. See Equipment for its lamp.',
  ],
  alert: [
    'ALTERNATOR · 0 A',
    'The selected flight manual supplement identifies a red ALTERNATOR message and zero alternator current. Battery current is separate.',
  ],
  deck: [
    'G1000',
    'Illustrative display layout for a legacy DA40-180. The numbers and graphics are teaching examples.',
  ],
  reserve: [
    'Independent emergency pack',
    'A separate, non-rechargeable pack, not the ship battery. With the emergency switch, it powers the standby attitude gyro and floodlight for about 1 h 30 min. It cannot run either G1000 screen.',
  ],
  feed: [
    'Normal standby feed',
    'Essential supplies the standby attitude gyro in the normal configuration. The model shows the selected source.',
  ],
  emSwitch: [
    'Horizon emergency switch',
    'This separate emergency feed is manually selected. Alternator failure alone does not activate it.',
  ],
  standby: [
    'Standby circuit',
    'The selected source feeds the standby gyro and floodlight. This is separate from the PFD.',
  ],
  gyro: [
    'Standby attitude gyro',
    'The independent instrument can remain available after loss of ship power. A dark face symbolizes loss of electrical supply. Gyro rundown is omitted.',
  ],
  flood: [
    'Floodlight',
    'The emergency pack also supplies the instrument floodlight. The model depicts power availability.',
  ],
};
const groups = {
  ess: [
    ['PFD', 'Primary flight display, including composite format when the MFD loses its supply.'],
    ['ADC and AHRS', 'GDC 74 air data and GRS 77 attitude and heading information for the PFD.'],
    ['GEA 71', 'The engine and airframe unit provides the data for the engine indications.'],
    ['GIA 1', 'The first GPS, navigation receiver and COM radio are on Essential.'],
    [
      'Transponder and starter',
      'Both are on Essential. After an alternator failure the school pulls the transponder breaker to save the battery. School procedures [UNVERIFIED — check p.28, 37]. Power at the circuit does not mean enough charge for a start.',
    ],
    [
      'Flaps and pitot heat',
      'These circuits are listed on the essential supply in the selected supplement. Availability does not mean operation.',
    ],
    [
      'Landing and flood lights',
      'The landing light stays available when Main is shed. The floodlight also has an independent emergency source.',
    ],
  ],
  main: [
    ['MFD', 'The multifunction display gets power from Main.'],
    ['Remote avionics fan', 'Cooling blower for the remote avionics.'],
    ['Display fans', 'Cooling for both screens is on Main even though the PFD itself is on Essential.'],
    ['Electric fuel pump', 'Main power is required for the electric auxiliary pump.'],
    ['Taxi and instrument lights', 'Both lose their supply with Main. The flood light stays.'],
    ['Position lights', 'Exterior position lights are on Main.'],
    ['Strobe lights', 'The strobe circuit depends on Main.'],
  ],
  av: [
    ['GIA 2', 'GPS 2, NAV 2 and COM 2 depend on avionics bus power.'],
    ['GMA 1347 audio panel', 'Main avionics bus, AUDIO breaker. With the avionics master off or ESS BUS on it loses power and fails safe to COM1 on the pilot headset, with no speaker.'],
    ['Datalink', 'Optional GDL 69 equipment.'],
    ['ADF', 'The automatic direction finder shows the direction to a non-directional radio beacon (NDB).'],
  ],
};
for (const [key, rows] of Object.entries(groups)) rows.forEach((v, i) => (parts[key + i] = v));
const p = 'Panel_mount',
  a = 'Standby_mount';
export const anchors = {
  external: ['External power', null, [-545, -20, 300]],
  battery: ['Ship battery', null, [-600, -75, 95]],
  alternator: ['Alternator', null, [-520, -100, -110]],
  belt: ['Belt', null, [-572, -90, -228]],
  tie: ['Bus tie', null, [-250, -40, 20]],
  cb: ['Breaker', null, [305, -40, 196]],
  avRelay: ['AV relay', null, [-135, -37, -265]],
  ess: ['Essential', null, [0, -30, 115]],
  main: ['Main', null, [0, -30, -90]],
  av: ['Avionics', null, [60, -30, -250]],
  pfd: ['PFD', p, [-540, -57, 160]],
  mfd: ['MFD', p, [540, -57, 160]],
  audio: ['Audio panel', p, [0, -73, -117]],
  deck: ['G1000', p, [600, -24, -187]],
  first: ['Essential', 'Loads_mount', [-580, -60, 232]],
  second: ['Main', 'Loads_mount', [-149, -60, 232]],
  third: ['Avionics', 'Loads_mount', [580, -60, 232]],
  fans: ['Cooling', 'Loads_mount', [137, -60, 39]],
  reserve: ['Emergency pack', a, [-438, -67, -121]],
  feed: ['Normal feed', a, [-500, -34, 160]],
  emSwitch: ['Horizon switch', a, [-205, -48, -122]],
  gyro: ['Standby gyro', a, [386, -107, 0]],
  flood: ['Floodlight', a, [378, -82, 166]],
};
export const links = { first: 'ess', second: 'main', third: 'av', fans: 'main2', cb: 'cb_pfd' };
const row = (l, r) =>
  [l, r].flatMap((a, i) => a.map((k, j) => [k, i ? 1 : -1, 0.11 + (0.78 * j) / Math.max(1, a.length - 1)]));
export const layout = {
  system: row(['external', 'battery', 'alternator', 'belt'], ['cb']),
  panel: row(['pfd', 'audio'], ['mfd', 'deck']),
  loads: [],
  standby: row(['feed', 'emSwitch', 'reserve'], ['flood', 'gyro']),
};
export const small = {
  system: ['external', 'alternator', 'cb'],
  panel: ['pfd', 'audio', 'mfd', 'deck'],
  loads: [],
  standby: ['feed', 'reserve', 'flood', 'gyro'],
};
