import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { attach, finish, isSoftware, studio } from '../../kit/index.js';
import { detail, reading } from '../../kit/detail.js';
import { page } from './regulator.js';
import binary from '../assets/DA40-Electrical.glb';
import program from '../assets/motion.json';
import { motion, sample, clamp, phase, rates, presets, branches, closed, selectExternal, turning, extAllowed, colour, way } from './control.js';
import { Run } from '../../enginelab/web/runs.js';
import { parts, anchors, layout, views, links, small } from './parts.js';
const $ = (id) => document.getElementById(id),
  all = (q) => [...document.querySelectorAll(q)];
const on = (el, b) => el.setAttribute('aria-pressed', String(b));
const V = (...a) => new T.Vector3(...a),
  ns = 'http://www.w3.org/2000/svg';
const canvas = $('model'),
  stage = $('stage'),
  scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.003, 60);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let kit, renderer, orbit, root, apply, software;
let w = 0,
  h = 0,
  view = 'system',
  labels = true,
  selected = null,
  dirty = true,
  last = 0;
let demo = true,
  playing = !reduce,
  t = 0,
  clock = 0,
  state = sample(program, 0),
  pausedToRead = false;
import { screens } from './screens.js';
let updatePanels,
  angle = 0,
  flowed = 0;
const coloured = [],
  runs = [],
  copper = [];
const objects = [],
  marks = [],
  meshes = new Map();
const mkey = (o) => o.userData.role;
function lights() {
  studio(renderer, scene);
  function sun(color, p, x, y, z) {
    const o = new T.DirectionalLight(color, p);
    o.position.set(x, y, z);
    scene.add(o);
    return o;
  }
  const key = sun(0xfff0d9, 1.67, -0.47, 1.54, 1);
  key.castShadow = !software;
  key.shadow.mapSize.set(1536, 1536);
  Object.assign(key.shadow.camera, { near: 0.05, far: 4, left: -1, right: 1, top: 1, bottom: -1 });
  key.shadow.normalBias = 0.001;
  key.shadow.bias = -0.00019;
  sun(0xc1e4ff, 0.78, 1, 0.3, 1);
  sun(0xcfe5ff, 2.25, 0.5, 0.9, -1.15);
  sun(0xaaccff, 0.6, -1, -0.7, 0.2);
}
function frame() {
  let [, center, axis, x, y] = views[view];
  const narrow = w < 625 || h < 350;
  const vertical = Math.max(
    (y * h) / Math.max(0.4 * h, h - (h < 300 ? 48 : narrow ? 108 : 102)),
    (x * h) / (w * (narrow ? 0.885 : 0.743)),
  );
  camera.left = ((-vertical * w) / h) * 0.5;
  camera.right = -camera.left;
  camera.top = vertical * 0.5;
  camera.bottom = -camera.top;
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  orbit.target.set(...center);
  camera.position.copy(orbit.target).addScaledVector(V(...axis).normalize(), 15);
  camera.lookAt(orbit.target);
  orbit.update();
  dirty = true;
}
function resize() {
  const width = Math.max(stage.clientWidth, 1),
    height = Math.max(stage.clientHeight, 1);
  if (w === width && h === height) return;
  w = width;
  h = height;
  renderer.setSize(w, h, false);
  frame();
}
function visible(o) {
  const layer = parseInt(o.userData.layer);
  return views[view][5].includes(layer);
}
// The current on each wire of the model.
function wires() {
  const mounts = { 81: 'Circuit_mount', 84: 'Standby_mount' };
  for (const { route, layer, points } of program.runs) {
    const run = new Run(
      points.map(([x, y, z]) => V(x, z, -y).multiplyScalar(0.001)),
      0.0075,
    );
    run.userData = { layer, route };
    root.getObjectByName(mounts[layer]).add(run);
    objects.push(run);
    runs.push(run);
  }
}
function supply(role) {
  const q = rates(state);
  const bus =
    {
      pfd: 'ess',
      gia1: 'ess',
      mfd: 'main',
      gia2: 'av',
      audio: 'av',
      avRelay: 'av',
      gyro: 'standby',
      flood: 'standby',
    }[role] ||
    role.replace(/^cb_(.*)/, (m, k) => (k === 'mfd' ? 'main' : k.startsWith('g') && k !== 'gia1' ? 'av' : 'ess')).replace(/[0-9]+$/, '');
  const branch = { pfd: 'pfd', gia1: 'gia1', mfd: 'mfd', gia2: 'gia2', audio: 'gma' }[role];
  if (branch && state['cb_' + branch]) return 'Breaker pulled · No power';
  const name = { ess: 'Essential', main: 'Main', av: 'Avionics', standby: 'Standby' }[bus];
  if (!name) return '';
  if (!q[bus]) return name + ' · No power';
  if (bus === 'standby' && q.emer) return 'Emergency pack → Standby';
  const root = q.alt ? 'Alternator → Main' : (q.ext ? 'External power' : 'Battery') + ' → Essential';
  return (
    root +
    (bus === 'ess' || bus === 'standby'
      ? (q.alt ? ' → Essential' : '') + (bus === 'standby' ? ' → Standby' : '')
      : (q.alt ? '' : ' → Main') + (bus === 'av' ? ' → Avionics' : ''))
  );
}
function choose(role) {
  if (role && !parts[role]) return;
  if (role && !selected) {
    pausedToRead = playing;
    playing = false;
  }
  if (!role && selected && pausedToRead) playing = true;
  selected = role;
  playIcon();

  $('pick').hidden = !role;
  if (role) {
    $('partTitle').textContent = parts[role][0];
    $('sourcePath').textContent = supply(role);
    $('sourcePath').hidden = !$('sourcePath').textContent;
    $('partText').textContent = parts[role][1];
  }
  const shown = kit?.focus(role);
  for (const [mesh, info] of meshes) {
    const lit = !shown && role && mkey(info.owner) === role;
    mesh.material.emissive.copy(info.glow);
    mesh.material.emissiveIntensity = lit ? 0.54 : info.power;
    if (lit && !mesh.material.emissiveMap) mesh.material.emissive.set(0x0db8d6);
    if (mesh.material.emissiveMap) mesh.material.emissiveIntensity = 1;
  }
  if (!selected && stepIndex >= 0) highlight();
  dirty = true;
}
function buildLabels() {
  $('tags').replaceChildren();
  $('leaders').replaceChildren();
  marks.length = 0;
  for (const [key, side, py] of layout[view]) {
    const [title, name, pos] = anchors[key];
    const button = document.createElement('button');
    button.className = 'tag';
    button.textContent = title;
    button.onclick = () => choose(links[key] || key);
    $('tags').append(button);
    const path = document.createElementNS(ns, 'path'),
      pt = document.createElementNS(ns, 'circle');
    pt.setAttribute('r', 3.6);
    $('leaders').append(path, pt);
    const role = links[key] || key;
    const color = ['battery', 'ess', 'pfd'].includes(role)
      ? 'var(--blue)'
      : ['reserve', 'emSwitch', 'flood'].includes(role)
        ? 'var(--amber)'
        : ['alternator', 'main', 'avRelay'].includes(role)
          ? 'var(--mint)'
          : '#e2eaf1';
    button.style.setProperty('--tag', color);
    pt.style.fill = color;
    marks.push({
      button,
      path,
      pt,
      key,
      side,
      py,
      pos: V(pos[0], pos[2], -pos[1]).multiplyScalar(0.001),
      node: name ? root.getObjectByName(name) : null,
    });
  }
}
function updateLabels() {
  const onScreen = labels && !selected;
  $('tags').hidden = !onScreen;
  $('leaders').style.display = onScreen ? 'block' : 'none';
  if (!onScreen) return;
  const compact = w < 625 || h < 350;
  for (const { button, path, pt, key, side, py, pos, node } of marks) {
    const p = pos.clone();
    if (node) p.applyMatrix4(node.matrixWorld);
    p.project(camera);
    const x = ((p.x + 1) * w) / 2,
      y = ((1 - p.y) * h) / 2;
    const pad = h < 300 ? 32 : 42;
    const tx = side < 0 ? (w < 600 ? 5 : 18) : w - (w < 600 ? 5 : 18);
    const ty = pad + py * (h - 2 * pad);
    const hide = x < 5 || x > w - 5 || y < 10 || y > h - 10 || (compact && !small[view].includes(key));
    button.hidden = hide;
    path.style.display = pt.style.display = hide ? 'none' : 'block';
    if (hide) continue;
    const tw = button.offsetWidth;
    let left = side < 0 ? tx : tx - tw;
    let by = ty;
    if (compact) by = small[view].indexOf(key) % 2 ? h - pad - 11 : pad + 12;
    button.style.left = left + 'px';
    button.style.top = by - button.offsetHeight * 0.5 + 'px';
    const startX = compact ? left + tw * 0.5 : side < 0 ? left + tw : left,
      startY = compact ? by + (by > y ? -10 : 10) : by;
    const elbow = compact ? startX : startX + (side < 0 ? 13 : -13);
    path.setAttribute('d', 'M' + startX + ' ' + startY + ' L' + elbow + ' ' + startY + ' L' + x + ' ' + y);
    pt.setAttribute('cx', x);
    pt.setAttribute('cy', y);
  }
}
function setView(id) {
  const moved = kit && view !== id;
  if (moved) kit.cut();
  stepIndex = -1;
  view = id;
  $('label').hidden = id === 'loads';
  $('viewname').textContent = views[id][0].toUpperCase();
  all('[data-view]').forEach((b) => on(b, b.dataset.view === id));
  for (const obj of objects) obj.visible = visible(obj);
  buildLabels();
  choose(null);
  highlight();
  frame();
  if (moved) kit.arrive();
}
let stepIndex = -1;
function routeStep() {
  return [
    [
      ['battery'],
      'Battery relay → Essential',
      'With the master on, battery power reaches Essential. Choose Battery only to follow the blue supply path.',
    ],
    [
      ['tie'],
      'The tie connects the buses',
      'A closed contact joins Essential and Main. Supply can cross the tie in either direction.',
    ],
    [
      ['alternator'],
      'Engine running · alternator online',
      'Choose Normal. The alternator feeds Main. With the tie closed it also feeds Essential and can charge the battery.',
    ],
    [
      ['avRelay', 'av'],
      'Main supplies the avionics relay',
      'Switch the avionics master off. GIA 2 loses power. The PFD and MFD have other feeds.',
    ],
    [
      ['main', 'ess'],
      'Alternator output lost',
      'Select Fail ALT. The battery supplies Essential and feeds Main across the closed tie. The alternator output falls to zero.',
    ],
    [
      ['tie', 'ess'],
      'Battery reserved for Essential',
      'Select ESS only. The tie opens. Visit G1000 to inspect the composite PFD and Equipment to see the remaining feeds.',
    ],
  ][stepIndex];
}
function highlight() {
  const targets = stepIndex >= 0 ? routeStep()[0] : [];
  document.body.classList.toggle('tracing', stepIndex >= 0);
  $('trace').hidden = view !== 'system';
  $('trace').textContent = stepIndex < 0 ? 'Trace power →' : stepIndex === 5 ? 'Finish ✓' : 'Next →';
  $('back').hidden = $('endTrace').hidden = stepIndex < 0;
  $('back').disabled = stepIndex === 0;
  for (const [mesh, info] of meshes) {
    const lit = targets.includes(mkey(info.owner));
    if (lit) {
      mesh.material.emissive.set(mkey(info.owner) === 'return' ? 0x00b99b : 0xff930f);
      mesh.material.emissiveIntensity = 0.74;
    }
  }
  dirty = true;
}
function trace(i) {
  stepIndex = -1;
  manual();
  stepIndex = i;
  highlight();
  display();
}
// The school's emergency checklists, step by step: [title, text, source, avionics, ESS BUS, horizon, other switches].
const lists = {
  fail: [
    'ALT FAILURE',
    'p.37 to 38',
    ['The red ALTERNATOR message', 'The ammeter flashes and reads zero. The battery feeds all buses. Check that all circuit breakers are in. Switch ALT off, then on.', 2, 1, 0, 0],
    ['It stays failed: ESS BUS ON', 'The battery feeds Essential alone. Pull the transponder breaker. Switch off what you do not need, above all the pitot heat. Land within 30 minutes.', 2, 1, 1, 0],
    ['The PFD loses the attitude', 'HORIZON EMERGENCY ON. The emergency battery feeds the standby horizon and the flood light for about 1 hour 30 minutes.', 3, 1, 1, 1],
  ],
  smoke: [
    'SMOKE',
    'p.27 to 28',
    ['HORIZON EMERGENCY ON, then ALT/BAT OFF', 'The engine runs on, its magnetos need no supply. Cabin heat OFF, emergency windows open if required. Fly by the standby instruments and land as soon as possible.', 3, 1, 0, 1, { off: 1 }],
    ['You need equipment: BAT ON, ESS BUS ON', 'The battery feeds Essential alone. Main and Avionics stay dark. If the smoke decreases, leave it like this and land at the nearest suitable airport.', 2, 1, 1, 1, { off: 1 }],
    ['Still smoke: change the buses', 'ALT ON, ESS BUS OFF, pull the BATT and ESS TIE breakers. Essential is dark. The alternator alone feeds Main and Avionics. Use the standby instruments and land.', 1, 1, 0, 1, { cb_tie: 1 }],
  ],
  volts: [
    'OVERVOLTAGE',
    'p.39',
    ['The voltage is above 32 V', 'The alternator delivers too much. That harms the battery and the equipment. So the alternator has to go off, and the battery has to stay on.', 1, 1, 0, 0, { over: 1 }],
    ['ESS BUS ON, then ALT OFF', 'Leave the battery ON. Switch off what you do not need, above all the pitot heat. Land at the nearest suitable airfield.', 2, 1, 1, 0, { off: 1 }],
  ],
};
let list = null;
// Sets step i of a checklist. After the last step the list ends and the switches stay as they are.
function check(k, i) {
  trace(-1);
  if (i < lists[k].length - 2) {
    list = { k, i };
    const [src, av, iso, emg, more] = lists[k][i + 2].slice(2);
    state = { src, av, iso, emg, ...closed, ...more };
  }
  display();
}
const pulledNames = { pfd: 'PFD', gia1: 'GIA 1', mfd: 'MFD', gia2: 'GIA 2', gma: 'GMA 1347' };
function lesson() {
  if (stepIndex >= 0) return routeStep().slice(1);
  if (list) return lists[list.k][list.i + 2].slice(0, 2);
  const { src, av, iso, emg } = state,
    q = rates(state),
    out = branches.filter((k) => state['cb_' + k]).map((k) => pulledNames[k]);
  if (out.length && view !== 'standby')
    return [
      out.join(', ') + (out.length > 1 ? ' breakers pulled' : ' breaker pulled'),
      q.composite
        ? 'Only that branch loses power. With the MFD dark, the PFD shows composite format.'
        : q.backup
        ? 'Only that branch loses power. With the PFD dark, the MFD shows composite format.'
        : 'Only the pulled branch loses power. The bus and its other branches stay live. Push to restore.',
    ];
  if (state.cb_tie && view !== 'standby')
    return [
      'BATT and ESS TIE breakers pulled',
      q.main
        ? 'The alternator alone feeds Main and Avionics. Essential is dark: no PFD, attitude, air data or engine values.'
        : 'The battery is cut off from every bus. Without the alternator nothing has power.',
    ];
  if (state.over && view !== 'standby')
    return ['More than 32 V', 'The alternator delivers too much. Choose the checklist Above 32 V for the next step.'];
  if (q.ext && view !== 'standby')
    return [
      'External power connected',
      'The ground source supplies the buses with the engine stopped. The alternator gives no output.',
    ];
  if (view === 'standby') {
    if (emg)
      return [
        'Independent emergency power',
        'The emergency pack supplies the standby attitude gyro and floodlight. Neither G1000 display is connected to this pack.',
      ];
    if (!q.ess)
      return [
        'Ship battery depleted · example',
        'The standby gyro has lost its normal feed. The emergency pack is still disconnected.',
      ];
    return [
      'Normal standby power',
      'Essential supplies the standby gyro. Select Horizon emergency to compare the independent path.',
    ];
  }
  if (demo && !q.ess)
    return [
      'Example · ship battery exhausted',
      'Both displays lose power. This is a hypothetical jump in time. The tour clock does not indicate battery endurance.',
    ];
  if (!q.ess)
    return [
      'Ship power unavailable',
      emg
        ? 'Only the standby gyro and floodlight have emergency power. Both G1000 screens remain dark.'
        : 'No usable battery or alternator output remains. Switch to Standby to inspect the separate emergency supply.',
    ];
  if (view === 'panel') {
    if (q.composite)
      return [
        'PFD in composite mode',
        'The MFD loses its Main supply. The PFD keeps flight data and adds engine indications from the GEA 71.',
      ];
    if (q.alarm)
      return [
        'ALTERNATOR · 0 A',
        'Both displays still have battery power. The zero reading refers to alternator output. Select ESS BUS to see the next change.',
      ];
    return [
      av ? 'Both displays powered' : 'Displays on · avionics master off',
      'Essential feeds the PFD. Main feeds the MFD. The avionics master controls the second radio.',
    ];
  }
  if (view === 'loads')
    return [
      iso
        ? 'Essential equipment remains available'
        : q.av
          ? 'All three buses powered'
          : 'Avionics supply off',
      iso
        ? 'The first radio, transponder, ADC, AHRS and engine interface keep power. The MFD, second radio, audio panel and fuel pump lose it.'
        : 'Green lamps show an available electrical feed. Select a row for details. Asterisks mark optional equipment.',
    ];
  if (iso)
    return [
      'ESS BUS selected · tie open',
      'The ship battery now feeds Essential alone. The Main and Avionics buses are dark even if the avionics master stays on.',
    ];
  if (src === 0)
    return [
      'Battery supplies the tied buses',
      'The battery feeds Essential and crosses the closed tie to Main. ' +
        (av ? 'The avionics relay is closed too.' : 'The avionics relay is open. Both displays have power.'),
    ];
  if (src === 1)
    return [
      av ? 'Avionics relay closed' : 'Alternator supplies Main',
      'The alternator feeds Main and sends power across the tie to Essential and the battery. ' +
        (av ? 'The third bus now has power.' : 'Watch the battery path reverse.'),
    ];
  return [
    'Alternator failed · tie still closed',
    demo && t >= 13
      ? 'The alternator output has stopped. Blue current now runs from the battery through the tie to Main.'
      : 'The pulley still spins but output drops to zero. The battery takes over through the closed tie. Both screens stay on.',
  ];
}
function display() {
  const { src, av, iso, emg } = state,
    q = rates(state);
  const [title, caption] = lesson();
  $('state').textContent = title;
  $('caption').textContent = caption;
  $('event').textContent =
    stepIndex >= 0
      ? 'POWER PATH  /  ' + (stepIndex + 1) + ' OF 6'
      : list
      ? lists[list.k][0] + ' ' + (list.i + 1) + ' OF ' + (lists[list.k].length - 2) + ' [UNVERIFIED — check ' + lists[list.k][1] + ']'
      : (demo ? 'GUIDED TOUR' : 'MANUAL') + '  /  ' + views[view][0].toUpperCase();
  all('[data-list]').forEach((b) => on(b, list?.k === b.dataset.list));
  $('listNext').hidden = !list;
  if (list)
    $('listNext').textContent =
      list.i === lists[list.k].length - 3 ? 'Finish ✓' : 'Next step · ' + (list.i + 2) + ' of ' + (lists[list.k].length - 2) + ' →';
  $('alt').textContent = turning(state) ? [
    'Stopped',
    state.over ? 'Above 32 V' : 'Online',
    state.off ? 'Switched off' : 'Failed · 0 A',
    state.off ? 'Switched off' : 'Offline',
  ][src] : 'Stopped';
  $('alt').style.color = src === 2 && !state.off || state.over ? '#ff8479' : q.alt ? 'var(--mint)' : '#b4c5d4';
  $('bat').textContent = state.cb_tie ? 'Cut off' : src === 3 ? (state.off ? 'Switched off' : 'Depleted') : q.ext ? 'Standing by' : src === 1 ? 'Charging' : 'Discharging';
  $('bat').style.color = q.bat || q.ext ? '' : '#b4c5d4';
  for (const k of ['ess', 'main', 'av']) {
    const b = $(k + 'B');
    b.textContent = q[k] ? 'ON' : 'OFF';
    b.style.color = q[k] ? (q.ext ? 'var(--ext)' : q.alt ? 'var(--mint)' : 'var(--blue)') : '#8999a9';
  }
  on($('ext'), q.ext);
  $('ext').querySelector('b').textContent = q.ext ? 'ON' : 'OFF';
  $('ext').disabled = !extAllowed(src);
  $('ext').title = extAllowed(src) ? 'Connect or remove the ground source' : 'For use with the engine stopped';
  all('[data-cb]').forEach((b) => {
    const out = !!state['cb_' + b.dataset.cb];
    on(b, out);
    b.title = out ? 'Pulled. Push to restore' : 'In. Pull to cut this branch';
  });
  for (const k of ['av', 'iso', 'emg']) {
    on($(k), !!state[k]);
    $(k).querySelector('b').textContent = state[k] ? 'ON' : 'OFF';
  }
  $('iso').disabled = src === 1;
  $('iso').title = src === 1 ? 'Choose Fail ALT to explore isolation' : 'Open or close the bus tie';
  $('why').textContent = q.ext
    ? 'Choose a preset to remove external power.'
    : state.parked ? 'Drive stopped. Choose a new scenario to change the drive state.'
    : src === 1
      ? 'Try Fail ALT with both displays on. Then select ESS BUS.'
      : src === 3
        ? 'The emergency pack cannot power the PFD or MFD.'
        : iso
          ? 'Essential stays live. Main and Avionics lose their supply.'
          : 'ESS BUS off means the tie is closed. Essential already has power.';
  const plain = !state.parked && Object.keys(closed).every((k) => !state[k]);
  all('[data-case]').forEach((b) =>
    on(b, plain && presets[+b.dataset.case].join() === [src, av, iso, emg].join()),
  );
  $('time').value = t;
  $('time').style.setProperty('--n', (100 * t) / 32 + '%');
  $('clock').innerHTML = demo ? t.toFixed(1).padStart(4, '0') + ' s<span> / 32 s</span>' : 'Live';
  $('chapter').textContent = playing ? views[view][0] : 'Paused';
  $('run').textContent = demo ? 'Guided tour' : 'Manual';
  document.body.classList.toggle('tour', demo);
}
function playIcon() {
  const label = playing ? 'Pause' : 'Play';
  $('play').setAttribute('aria-label', label);
  $('play').title = label + ' (Space)';
  $('play').innerHTML =
    '<svg viewBox="0 0 24 24"><path d="' +
    (playing ? 'M5.5 4H10V20H5.5ZM14 4H18.5V20H14Z' : 'M6 3L21 12L6 21Z') +
    '"/></svg>';
}
function seek(value, run = false) {
  list = null;
  stepIndex = -1;
  highlight();
  choose(null);
  t = clamp(value, 0, 32);
  demo = true;
  playing = run;
  clock = t;
  state = sample(program, t);
  if (view !== phase(t)) setView(phase(t));
  last = performance.now();
  dirty = true;
  playIcon();
  display();
}
// keep: a checklist stays active. Only the view changes.
function manual(keep) {
  if (!keep) list = null;
  choose(null);
  demo = false;
  playing = true;
  dirty = true;
  playIcon();
}
function zoom(k) {
  camera.zoom = clamp(camera.zoom * k, 0.3, 10);
  camera.updateProjectionMatrix();
  dirty = true;
}
// Parts that can be operated in the 3D view. The fields are explained in kit/hands.js.
function grips() {
  const flip = (views, node, at, key, label, names, roles) => ({
    views,
    node,
    at,
    roles,
    key,
    label,
    stops: [0, 1],
    format: (v) => names[v > 0.5 ? 1 : 0],
    get: () => state[key],
    pose: (v) => ({ ...state, [key]: v }),
    set: (v) => {
      manual();
      state[key] = v;
      display();
    },
  });
  const change = (patch) => {
    manual();
    Object.assign(state, patch);
    display();
  };
  return [
    ...branches.map((k) => ({
      views: ['system'],
      node: 'cb_' + k + '_cap',
      at: [0, -20, -31],
      roles: ['cb_' + k],
      key: 'cb_' + k,
      label: pulledNames[k] + ' breaker',
      stops: [0, 1],
      format: (v) => (v > 0.5 ? 'Pulled' : 'In'),
      get: () => state['cb_' + k],
      pose: (v) => ({ ...state, ['cb_' + k]: v }),
      set: (v) => change({ ['cb_' + k]: v }),
    })),
    {
      views: ['system'],
      node: 'Ext_socket',
      at: [-539, -20, 285],
      roles: ['external'],
      label: 'External power receptacle',
      stops: [0, 1],
      format: (v) => (v > 0.5 ? 'Connected' : 'Not connected'),
      off: () => !extAllowed(state.src),
      get: () => (rates(state).ext ? 1 : 0),
      pose: () => state,
      set: (v, done) => { if(done){manual();selectExternal(state,v);display();} },
    },
    flip(['system'], 'Tie_contact', [0, -17, -74], 'iso', 'Bus tie, opened by the ESS BUS switch', ['Closed', 'Open'], ['tie']),
    flip(['system'], 'avRelay_blade', [84, -8, 0], 'av', 'Avionics relay', ['Open', 'Closed'], ['avRelay']),
    flip(['standby'], 'emSwitch_blade', [84, -8, 0], 'emg', 'Horizon emergency switch', ['Off', 'On'], ['emSwitch']),
    {
      views: ['system'],
      node: 'Drive_pulley',
      roles: ['alternator'],
      label: 'Alternator',
      stops: [1, 2],
      range: [1, 2],
      format: (v) => (v < 1.5 ? 'Online' : 'Failed'),
      get: () => (state.src === 1 ? 1 : 2),
      pose: () => state,
      set: (v, done) => {
        if (!done) return;
        manual();
        Object.assign(state,{src:v, ext:0, parked:false, off:0, over:0});
        display();
      },
    },
  ];
}
function bind() {
  $('trace').onclick = () => trace(stepIndex === 5 ? -1 : stepIndex + 1);
  $('back').onclick = () => trace(Math.max(0, stepIndex - 1));
  $('endTrace').onclick = () => trace(-1);

  all('[data-view]').forEach(
    (b) =>
      (b.onclick = () => {
        manual(true);
        setView(b.dataset.view);
        if (stepIndex >= 0) {
          choose(null);
          highlight();
        }
        display();
      }),
  );
  all('[data-case]').forEach(
    (b) =>
      (b.onclick = () => {
        manual();
        const [src, av, iso, emg] = presets[+b.dataset.case];
        state = { src, av, iso, emg, ...closed };
        display();
      }),
  );
  all('[data-list]').forEach((b) => (b.onclick = () => check(b.dataset.list, 0)));
  $('listNext').onclick = () => check(list.k, list.i + 1);
  all('[data-cb]').forEach(
    (b) =>
      (b.onclick = () => {
        manual();
        state['cb_' + b.dataset.cb] ^= 1;
        display();
      }),
  );
  for (const k of ['av', 'iso', 'emg', 'ext'])
    $(k).onclick = () => {
      manual();
      if (k==='ext') selectExternal(state,!state.ext);
      else state[k] = 1 - state[k];
      display();
    };
  all('[data-seek]').forEach((b) => {
    const v = Number(b.dataset.seek);
    b.style.left = (v / 32) * 100 + '%';
    b.onclick = () => seek(v, true);
  });
  $('play').onclick = () => {
    if (selected) {
      pausedToRead = false;
      choose(null);
    }
    playing = !playing;
    last = performance.now();
    dirty = true;
    playIcon();
  };
  $('tour').onclick = () => {
    seek(0, true);
    setView('system');
  };
  $('time').oninput = (e) => seek(Number(e.target.value));
  $('label').onclick = () => {
    labels = !labels;
    on($('label'), labels);
    choose(null);
  };
  $('reset').onclick = () => {
    seek(0, false);
    setView('system');
  };
  $('home').onclick = () => {
    choose(null);
    kit.home();
  };
  $('out').onclick = () => zoom(0.8);
  $('in').onclick = () => zoom(1.25);
  $('help').onclick = () => $('guide').showModal();
  $('close').onclick = () => $('guide').close();
  $('dismiss').onclick = () => choose(null);
  $('full').hidden = !document.fullscreenEnabled;
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $('full').hidden = true;
    }
  };
  window.addEventListener('keydown', (e) => {
    if ($('guide').open) return;
    if (e.key === 'Escape') choose(null);
    if (e.code === 'Space' && !e.target.closest('button,input,select,a')) {
      e.preventDefault();
      $('play').click();
    }
  });
  new ResizeObserver(resize).observe(stage);
}
function step(now) {
  const dt = last ? clamp((now - last) / 1000, 0, 0.33) * Number($('rate').value) : 0;
  last = now;
  if (!document.hidden && !document.querySelector('dialog[open]')) {
    if (playing) {
      if (demo) {
        t = (t + dt) % program.duration;
        clock = t;
        state = sample(program, t);
        if (view !== phase(t)) setView(phase(t));
      } else {
        clock += dt;
        if (turning(state)) angle += dt * 4.8;
      }
      dirty = true;
    }
    if (orbit.enableDamping) orbit.update();
    if (dirty) {
      if (demo) angle = 4.8 * Math.max(0, t - 3);
      apply(state, clock, angle, kit.ease);
      const q = rates(state),
        fading = updatePanels(state, q);
      for (const { mesh, owner } of coloured) {
        const k = owner.userData.route,
          isLive = q[k];
        mesh.material.color.set(isLive ? colour(k, q) : 0x1b222c);
        if (!selected && stepIndex < 0) {
          mesh.material.emissive.copy(mesh.material.color);
          mesh.material.emissiveIntensity = isLive ? 0.55 : 0;
        }
      }
      // A dead bus bar loses its shine.
      for (const { mesh, bus, base } of copper) mesh.material.color.copy(base).multiplyScalar(q[bus] ? 1 : 0.22);
      for (const run of runs) {
        const k = run.userData.route;
        run.set(q[k], colour(k, q), way(k, q));
        run.advance(clock - flowed);
      }
      flowed = clock;
      kit.render();
      updateLabels();
      display();
      dirty = fading;
    }
  }
  requestAnimationFrame(step);
}
async function start() {
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  software = isSoftware(renderer);
  renderer.setPixelRatio(software ? 1 : Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const g = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength), '');
  root = g.scene;
  scene.add(root);
  apply = motion(root, program);
  wires();
  updatePanels = screens(root);
  root.traverse((o) => {
    if (runs.includes(o)) return;
    if (o.userData.layer) objects.push(o);
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !owner.userData.layer) owner = owner.parent;
    if (!owner) return;
    o.material = finish(o.material.clone());
    if (o.material.name === 'Green') {
      o.material.color.set(0x09b86a);
      o.material.emissive.set(0x07c56e);
    }
    if (owner.userData.route) coloured.push({ mesh: o, owner });
    const bus = owner.userData.role;
    if (['ess', 'main', 'av'].includes(bus) && o.material.name === 'Bronze')
      copper.push({ mesh: o, bus, base: o.material.color.clone() });
    o.castShadow = o.receiveShadow = true;
    meshes.set(o, { owner, glow: o.material.emissive.clone(), power: o.material.emissiveIntensity });
  });
  lights();
  orbit = new OrbitControls(camera, canvas);
  orbit.minZoom = 0.3;
  orbit.maxZoom = 10;
  orbit.enableDamping = !software && !reduce;
  orbit.dampingFactor = 0.14;
  orbit.addEventListener('change', () => (dirty = true));
  kit = attach({
    canvas,
    stage,
    renderer,
    scene,
    camera,
    orbit,
    root,
    software,
    reduce,
    meshes,
    parts,
    anchors,
    links,
    role: mkey,
    wake: () => (dirty = true),
    view: () => !reading() && view,
    labels: () => labels,
    selected: () => selected,
    current: () => state,
    apply: (s) => apply(s, clock, angle),
    choose,
    frame,
    hold: manual,
    handles: grips(),
  });
  bind();
  resize();
  setView(view);
  seek(0, playing);
  kit.desk.open(); // Resolve the requested view before the first visible pose.
  $('loader').hidden = true;
  step(performance.now());
}
detail({ ...page, back: () => view, wake: () => (dirty = true) });
start().catch((e) => {
  console.error(e);
  $('loader').textContent = 'Open the downloaded file in a WebGL 2 browser. ' + e.message;
});
