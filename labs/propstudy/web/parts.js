export const parts = {
  lever: [
    'RPM lever',
    'The blue lever in the cockpit moves this arm. Its roller presses on the spring. More preload asks for higher RPM. Fully forward is HIGH RPM, 2,700.',
  ],
  spring: [
    'Speeder spring',
    'The spring presses down on the pilot valve. Flyweight lift acts against it. Their balance sets the on-speed position.',
  ],
  flyweights: [
    'Flyweights',
    'The engine spins the flyweight carrier. More speed swings the weights outward and lifts the pilot valve. Select Spin in Governor to see the carrier turn.',
  ],
  valve: [
    'Pilot valve',
    'The red land meters oil. Up connects pressure to the hub, centered holds the oil, and down opens the return path.',
  ],
  pump: [
    'Governor oil pump',
    'These engine-driven gears boost engine oil pressure. On speed, the relief circuit recirculates pump output. The bypass is omitted here.',
  ],
  pressure: ['Pump discharge', 'The gear pump supplies pressurized oil below the metering land.'],
  drain: [
    'Oil return',
    'When the pilot valve moves down, oil can leave the hub through the governor and return to the sump.',
  ],
  line: [
    'Shared oil passage',
    'Oil flows through the same connection in both directions. A closed pilot valve holds the oil volume at a steady pitch.',
  ],
  shaft: [
    'Hollow shaft',
    'The governor and rotating hub communicate through an oil passage in the crankshaft. The engine drives the propeller directly.',
  ],
  piston: [
    'Hub piston',
    'More oil moves this piston forward. The attached yoke moves the blade-root pins together.',
  ],
  chamber: [
    'Oil chamber',
    'As the chamber fills, its volume increases and the piston moves toward coarse pitch.',
  ],
  returnSpring: [
    'Return spring',
    'The spring and blade twisting moment tend toward fine pitch as oil drains from this installation.',
  ],
  yoke: [
    'Pitch-change yoke',
    'The yoke travels with the piston. Its forks push eccentric pins on the three blade roots.',
  ],
  pin: [
    'Offset pin',
    'The pin is offset from the blade’s pitch axis. Pushing it along the propeller shaft turns the blade about its own long axis.',
  ],
  blade: [
    'Propeller blade',
    'Each blade turns in its bearing. The displayed angle describes the local chord at 75% of radius, where the cutaway uses a separate section diagram.',
  ],
  bearing: ['Blade bearing', 'The bearing supports the blade root while letting the blade change pitch.'],
  case: [
    'Governor housing',
    'The housing supports the control mechanism. Part of it has been sectioned to expose the weights and valve.',
  ],
  hub: [
    'Propeller hub',
    'Three blade roots turn together through the pitch-change linkage. Select Propeller to see the entire assembly rotate.',
  ],
  carrier: [
    'Flyweight carrier',
    'The carrier is driven by the engine. Select Spin in Governor to watch the weights pivot on the rotating carrier.',
  ],
  cylinder: [
    'Pitch-change cylinder',
    'The cylinder contains the sliding piston, oil chamber and return spring.',
  ],
  flow: [
    'Oil direction',
    'Amber runs show oil going to the hub. Green runs show oil returning to the sump. Speed is illustrative.',
  ],
};
// Labels use local positions in moving parts or world anchors for static details.
export const anchors = {
  lever: ['RPM lever', 'Speed_lever', [125, 0, 41]],
  spring: ['Speeder spring', null, [-336, 181, 24]],
  flyweights: ['Flyweights', 'Flyweight_L', [0, 83, 26]],
  valve: ['Pilot valve', 'Valve_stem', [0, -96, 25]],
  pump: ['Oil pump', null, [-462, -212, 27]],
  drain: ['Oil return', null, [-555, -179, 10]],
  shaft: ['Hollow shaft', null, [-52, -30, 27]],
  piston: ['Hub piston', 'Piston', [1, 38, 55]],
  returnSpring: ['Return spring', null, [451, -25, 26]],
  chamber: ['Hub oil', null, [357, 32, 26]],
  pin: ['Offset pin', 'Blade_root_1', [0, 79, 67]],
  yoke: ['Yoke', 'Pitch_yoke', [154, 0, 22]],
  bearing: ['Bearing', null, [193, 143, 71]],
  blade: ['Blade root', 'Blade_root_1', [0, 248, 22]],
  hub: ['Hub', null, [196, 0, 0]],
};
export const layout = {
  system: [
    ['lever', -1, 0.115],
    ['spring', -1, 0.239],
    ['flyweights', -1, 0.4],
    ['valve', -1, 0.647],
    ['pump', -1, 0.809],
    ['blade', 1, 0.141],
    ['pin', 1, 0.325],
    ['piston', 1, 0.467],
    ['returnSpring', 1, 0.62],
    ['shaft', 1, 0.84],
  ],
  governor: [
    ['lever', 1, 0.12],
    ['spring', 1, 0.255],
    ['flyweights', -1, 0.3],
    ['valve', 1, 0.66],
    ['pump', -1, 0.81],
    ['drain', -1, 0.58],
  ],
  hub: [
    ['blade', -1, 0.119],
    ['pin', -1, 0.285],
    ['yoke', -1, 0.71],
    ['bearing', 1, 0.205],
    ['piston', 1, 0.365],
    ['chamber', 1, 0.64],
    ['returnSpring', 1, 0.82],
  ],
  prop: [['hub', 1, 0.18]],
};
export const views = {
  system: ['System cutaway', [-0.014, 0, 0], [0.155, 0.14, 1], 1.145, 0.675],
  governor: ['Governor', [-0.39, 0.002, 0], [0.13, 0.095, 1], 0.455, 0.667],
  hub: ['Hub & linkage', [0.264, 0.035, 0], [0.4, -0.19, 1], 0.6, 0.622],
  prop: ['Three-blade propeller', [0.2, 0, 0], [1, 0.2, 0.52], 1.91, 1.94],
};
Object.assign(parts, {
  relief: [
    'Pressure relief valve',
    'The governor pump can keep turning with the hub port closed. Excess discharge pressure opens a spring-loaded bypass to the pump inlet. This enlarged section shows the path. Valve motion and pressure are not simulated.',
  ],
  race: [
    'Blade retention',
    'The root bearing carries the outward load of the rotating blade while allowing the blade to turn in pitch. Balls and races are shown enlarged. Their count and arrangement are illustrative.',
  ],
  ferrule: [
    'Root ferrule',
    'The metal ferrule joins the composite blade root to its retention hardware. It turns with the blade. MT describes a wood core and a protective composite covering. The internal bond is omitted.',
  ],
  stops: [
    'Pitch travel',
    'Follow the moving mint index. Cyan marks fine (11.0°) and amber marks coarse (30°) at 75% radius. This teaching scale represents the limits of travel. It is not installed hardware.',
  ],
  spinner: [
    'Spinner and backplate',
    'The aerodynamic fairing spins with the hub. The blade openings allow the roots to turn in pitch. Hide the spinner for a view of the cylinder and linkage.',
  ],
});
parts.pump[1] =
  'Engine oil feeds the gear pump. The gears boost pressure for pitch changes. The relief valve returns excess delivery to the pump inlet even while hub oil is held.';
Object.assign(anchors, {
  relief: ['Relief valve', null, [-400, -218, 48]],
  race: ['Bearing balls', null, [193, 146, 81]],
  stops: ['Pitch stops', 'Piston', [0, -47, 98]],
  ferrule: ['Ferrule', null, [193, 182, 74]],
  spinner: ['Spinner', null, [432, 40, 50]],
  pressure: ['Discharge', null, [-376, -168, 19]],
  line: ['Hub line', null, [-255, -108, 0]],
});
layout.governor.push(['relief', 1, 0.89]);
layout.hub.push(['stops', 1, 0.512]);
layout.root = [
  ['pin', -1, 0.59],
  ['race', 1, 0.37],
  ['yoke', -1, 0.84],
  ['ferrule', -1, 0.26],
  ['blade', 1, 0.1],
];
layout.pump = [
  ['pump', -1, 0.38],
  ['drain', -1, 0.78],
  ['pressure', 1, 0.32],
  ['relief', 1, 0.77],
  ['valve', 1, 0.12],
];
layout.air = [];
layout.trend = [];
views.root = ['Blade retention', [0.193, 0.13, 0.04], [0.2, 0.13, 1], 0.34, 0.28];
views.pump = ['Pump & bypass', [-0.431, -0.192, 0.03], [0.08, 0.07, 1], 0.366, 0.24];
views.air = ['Velocity triangle', ...views.prop.slice(1)];
views.trend = ['Response history', ...views.prop.slice(1)];
