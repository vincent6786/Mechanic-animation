import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { attach, finish, isSoftware, studio } from '../../kit/index.js';
import binary from '../assets/DA40-Ignition.glb';
import program from '../assets/motion.json';
import { motion, sample, rpm, live, grounded, drive, boosted, since, LAG, clamp, phase, order, keys, front, cases, assess, limits, egt } from './control.js';
import { Arc, Pulse, Flame } from './fire.js';
import { retardContact } from './retard.js';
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
  view = 'engine',
  labels = true,
  inspect = 'L',
  selected = null,
  dirty = true,
  last = 0;
let demo = true,
  playing = !reduce,
  t = 0,
  clock = 0,
  state = sample(program, 0),
  pausedToRead = false;
// Manual engine: whether it has run down, how fast it turns (0..1) and whether START is held.
let stopped = false,
  spin = 1,
  held = false;
// Click order of the key. After BOTH comes OFF, or START when the engine has stopped.
const keyStops = [0, 1, 2, 3, 0, 4];
let flame, retard;
const arcs = [],
  pulses = [];
const coloured = [];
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
// Sparks, lead pulses and the flame are drawn here. The model only says where and when.
function effects() {
  const P = (x, y, z) => V(x, y, z).multiplyScalar(0.001);
  const extra = (o, layer, parent) => {
    o.userData = { ...o.userData, layer };
    objects.push(o);
    parent.add(o);
    return o;
  };
  for (const node of [...objects]) {
    const { drive, bank, index } = node.userData;
    if (!['arc', 'flash', 'post'].includes(drive)) continue;
    node.traverse((o) => {
      if (!o.isMesh) return;
      // The node may be the mesh itself, so hide the material and keep the node as the carrier.
      o.material.visible = false;
      meshes.delete(o);
    });
    const list = [];
    if (drive === 'arc') {
      const d = bank === 'L' ? -1 : 1;
      list.push(new Arc(P(0, 0, 0), P(11 * d, 0, 0), { width: 0.009, jag: 0.02, glow: 0.062, front: true }));
    } else if (drive === 'flash') {
      const style = { width: 0.007, jag: 0.02, glow: 0.055, front: true };
      list.push(new Arc(P(-27, 0, -5), P(27, 0, 5), style), new Arc(P(6, 0, -25), P(-6, 0, 25), style));
    } else {
      // From the tip of the rotor finger to the post.
      const to = P(206, -38, 0).sub(V(node.position.x, node.position.y, 0)).setZ(0).setLength(0.017);
      list.push(new Arc(to.setZ(0.003), P(0, 0, 3), { width: 0.0033, jag: 0.006, glow: 0.019, front: true }));
    }
    list.forEach((arc, i) => {
      node.add(arc);
      arcs.push({ arc, node, n: index * 31 + i * 7 + (bank === 'R' ? 3 : 0) });
    });
  }
  // The point spark stays very small. The condenser takes most of the current.
  const points = new Arc(P(68, 6, 31), P(68, 13, 31), { width: 0.0016, jag: 0.0024, glow: 0.007, front: true });
  extra(points, '42', root.getObjectByName('Mag_section'));
  arcs.push({ arc: points, n: 5, points });
  for (const side of ['L', 'R'])
    for (const num of order) {
      const route = program.routes['Harness_' + side + num].map(([x, y, z]) => P(x, z, -y));
      const pulse = new Pulse(route, 0.015, side === 'L' ? 0x35b8ff : 0xffa52c);
      extra(pulse, '41', root);
      pulses.push({ pulse, side, num });
    }
  flame = new Flame([
    [-125, 0],
    [125, 0],
    [0, 113],
  ]);
  flame.position.z = 0.0105;
  flame.userData = { role: 'burn' };
  extra(flame, '44', root.getObjectByName('Bore_section'));
  meshes.set(flame, { owner: flame, glow: new T.Color(0), power: 0 });
}
function ignite(still) {
  const beat = Math.floor(clock * 36);
  for (const { arc, n, points } of arcs) {
    arc.strike(beat + n);
    if (points) points.visible = view === 'mag' && !still && live(state, inspect) && !boosted(state, inspect) && clock % 0.5 < 0.05;
  }
  for (const { pulse, side, num } of pulses) {
    const late = boosted(state, side) ? LAG : 0,
      firing = clock >= late && order[Math.floor((clock - late) * 2) % 4];
    pulse.at(!still && num === firing && live(state, side) ? since(state, side, clock) / 0.1 : -1);
    pulse.visible &&= view === 'engine';
  }
  const reach = (side) =>
      still || !live(state, side) ? -1 : front(Math.max(0, clock - (boosted(state, side) ? LAG : 0))),
    age = clock % 2;
  flame.draw({
    reach: [reach('L'), reach('R'), -1],
    fade: 1 - T.MathUtils.smoothstep(age, 1.25, 1.75),
    time: clock,
  });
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
  return views[view][5].includes(layer) && (!o.userData.only || o.userData.only === inspect);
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
    $('partText').textContent = parts[role][1];
  }
  const shown = kit?.focus(role);
  for (const [mesh, info] of meshes) {
    const lit = !shown && role && mkey(info.owner) === role;
    mesh.material.emissive.copy(info.glow);
    mesh.material.emissiveIntensity = lit ? 0.54 : info.power;
    if (lit) mesh.material.emissive.set(0x0db8d6);
  }
  dirty = true;
}
function buildLabels() {
  $('tags').replaceChildren();
  $('leaders').replaceChildren();
  marks.length = 0;
  for (const [key, side, py] of layout[view]) {
    const [title, name, pos] = anchors[key];
    if (inspect === 'R' && (key === 'late' || key === 'boost')) continue;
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
    const color = role.endsWith('L') ? 'var(--blue)' : role.endsWith('R') ? 'var(--amber)' : '#e2eaf1';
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
  view = id;
  $('wide').hidden = view !== 'mag';
  $('viewname').textContent = views[id][0].toUpperCase();
  all('[data-view]').forEach((b) => on(b, b.dataset.view === id));
  for (const obj of objects) obj.visible = visible(obj);
  buildLabels();
  choose(null);
  frame();
  if (moved) kit.arrive();
}
function lesson() {
  const { key, fault } = state;
  if (key === 'START' && view === 'mag')
    return inspect === 'L'
      ? [
          'The late contact decides',
          'The SlickSTART box connects the contact below the cam. The main contact opens first, but the coil stays grounded. The late contact opens near the top of the stroke: several strong sparks.',
        ]
      : [
          'The right magneto has no late contact',
          'Its spark comes 25° before the top, too early for a slow engine. The maker of SlickSTART wants it grounded in START. The maintenance manual calls both magnetos live.',
        ];
  if (key === 'START')
    return [
      'START turns the starter',
      'The engine cranks and the magnetos spark. The SlickSTART booster makes the spark of the left one stronger. Release, and the key springs back to BOTH.',
    ];
  if (key === 'OFF' && !grounded(state))
    return [
      'OFF · right magneto ungrounded',
      stopped ? 'The shaft is stationary. The broken right P-lead still leaves the magneto live.' :
        'The left magneto is grounded. The open right P-lead leaves the right magneto live, so the running engine continues on four plugs in this example.',
    ];
  if (key === 'OFF')
    return [
      'OFF grounds both magnetos',
      'Both P-leads connect to ground. No magneto makes a spark, so the engine runs down and stops.',
    ];
  if (stopped)
    return [
      'The engine has stopped',
      'The switch allows a spark again, but nothing turns the engine. Turn the key to START.',
    ];
  if (view === 'mag') {
    if (!live(state, inspect))
      return [
        'Grounded magneto',
        'The rotor and cam still turn. The P-lead keeps the primary grounded, so opening the points produces no firing pulse.',
      ];
    if (!demo)
      return [
        'How the magneto fires',
        'The rotating magnet builds current in the closed primary circuit. As the points open, the coil sends a high-voltage pulse to the distributor.' +
          (inspect === 'L' ? ' The contact below the cam opens later. Only the start uses it: hold START.' : ' This one has no second contact.'),
      ];
    if (t < 5)
      return [
        'The engine turns a magnet',
        'The rotating magnet changes the flux in the iron core. With the points closed, current builds in the primary winding.',
      ];
    if (t < 7)
      return [
        'The breaker points open',
        'The cam separates the points. The rapid collapse of the magnetic field induces high voltage in the secondary winding.',
      ];
    return [
      'One pulse, one cylinder',
      'The geared distributor turns at half crankshaft speed. Its finger routes the next pulse in the order 1 → 3 → 2 → 4.',
    ];
  }
  if (fault === 'open' && key === 'L')
    return [
      'No drop on L',
      'In this example the right P-lead circuit stays open. Both magnetos still fire. Zero drop can also have other causes, including ignition timing.',
    ];
  if (view === 'bore') {
    if (demo && t >= 24.75 && fault !== 'normal') {
      return {
        rough: [
          '210 and 110 RPM · 100 RPM apart',
          'The left drop exceeds 175 RPM. The 100 RPM difference also exceeds 50 RPM. The left example fluctuates to illustrate rough running.',
        ],
        split: [
          '80 and 150 RPM · 70 RPM apart',
          'Both individual drops are within 175 RPM. Their 70 RPM difference exceeds the 50 RPM limit.',
        ],
        open: [
          '0 and 120 RPM · 120 RPM apart',
          'The right magneto stayed live on L. No drop is abnormal. A grounding fault and incorrect ignition timing are possible causes.',
        ],
      }[fault];
    }
    if (demo && t >= 24.75 && fault === 'normal')
      return [
        '100 and 120 RPM · 20 RPM apart',
        'School limits at 2,000 RPM: a drop of at most 175 RPM and a difference of at most 50.',
      ];
    if (key === 'BOTH')
      return [
        'Two ignition sites',
        'Each magneto fires one plug in this cylinder. Two flame fronts travel toward each other, shortening the distance each must cover.',
      ];
    return [
      'One ignition site',
      'One plug still fires in every cylinder. The flame travels farther, so combustion takes longer and RPM typically falls.',
    ];
  }
  if (view === 'switch') {
    if (key === 'BOTH')
      return [
        'Both grounding paths open',
        'The switch leaves both P-leads ungrounded. The two engine-driven magnetos can each supply a spark to every cylinder.',
      ];
    const a = key === 'L' ? 'left' : 'right',
      b = key === 'L' ? 'right' : 'left';
    return [
      'Selecting ' + key + ' grounds the ' + b + ' magneto',
      'The ' +
        b +
        ' rotor keeps turning, but the closed grounding path disables its spark. Only the ' +
        a +
        ' magneto fires.',
    ];
  }
  if (key === 'BOTH')
    return [
      'Two magnetos, eight plugs',
      'Each color traces one magneto to all four cylinders. The flashes mark the firing plugs. Follow the sequence 1 → 3 → 2 → 4.',
    ];
  return [
    'Four plugs still fire',
    'The active harness supplies one plug in every cylinder. Rotate below the engine to see the lower plugs.',
  ];
}
const number = (n) => n.toLocaleString('en-US');
function display() {
  const { key, fault } = state;
  const n = rpm({ ...state, stopped }, clock),
    idle = grounded(state) || stopped,
    values = cases[fault],
    report = assess(values);
  const [title, caption] = lesson();
  const left = live(state, 'L'),
    right = live(state, 'R');
  $('wide').textContent = 'Inspect ' + (inspect === 'L' ? 'R' : 'L') + ' ⇄';
  $('wide').title = 'Switch cutaway to the ' + (inspect === 'L' ? 'right' : 'left') + ' magneto';
  $('viewname').textContent =
    view === 'mag' ? (inspect === 'L' ? 'LEFT' : 'RIGHT') + ' MAGNETO' : views[view][0].toUpperCase();
  $('state').textContent = title;
  $('caption').textContent = caption;
  $('event').textContent = (demo ? 'GUIDED CHECK' : 'MANUAL') + '  /  ' + key + ' SELECTED';
  $('rpm').textContent = key === 'START' ? '—' : number(n);
  $('drop').textContent = key === 'START' || idle ? '—' : limits.baseline - n;
  const heat = key === 'START' ? '—' : egt({ ...state, stopped });
  $('egt').textContent = heat;
  $('egtbox').dataset.egt = heat;
  const does = (on) => (!on ? 'Grounded' : stopped ? 'Not turning' : 'Firing');
  $('statL').textContent = 'L · ' + does(left);
  $('statR').textContent = 'R · ' + does(right);
  $('plugcount').textContent = idle ? 'No plug fires' : (left && right ? 8 : 4) + ' plugs active';
  for (const [id, v] of [
    ['L', values.L],
    ['R', values.R],
    ['diff', report.diff],
  ]) {
    $(id).textContent = v;
    $(id).classList.toggle('bad', id === 'diff' ? report.split : v > limits.drop || v === 0);
  }
  $('verdict').textContent = {
    normal: 'Within RPM limits',
    rough: 'Drop exceeds 175 RPM',
    split: 'Difference exceeds 50 RPM',
    open: 'No drop on L',
  }[fault];
  $('why').textContent = {
    normal: 'Both drops are within 175 RPM and differ by 20 RPM.',
    rough: 'The L reading fluctuates around 1,790 RPM. The difference also exceeds 50 RPM.',
    split: 'Each drop is within 175 RPM. The difference is 70 RPM.',
    open: 'The right P-lead fails to ground in this example. The right magneto stays live.',
  }[fault];
  document.documentElement.style.setProperty('--state', fault === 'normal' ? 'var(--mint)' : '#ff9979');
  all('[data-key]').forEach((b) => on(b, b.dataset.key === key));
  $('time').value = t;
  $('time').style.setProperty('--n', (100 * t) / 28 + '%');
  $('clock').innerHTML = demo ? t.toFixed(1).padStart(4, '0') + ' s<span> / 28 s</span>' : 'Live';
  $('chapter').textContent = playing ? views[view][0] : 'Paused';
  $('run').textContent = demo ? 'Guided check' : 'Manual';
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
  choose(null);
  t = clamp(value, 0, 28);
  demo = true;
  playing = run;
  stopped = false;
  spin = 1;
  clock = t;
  state = sample(program, t, $('case').value);
  if (view !== phase(t)) setView(phase(t));
  last = performance.now();
  dirty = true;
  playIcon();
  display();
}
function manual() {
  choose(null);
  demo = false;
  playing = true;
  dirty = true;
  playIcon();
}
function select(key) {
  const fault = $('case').value;
  if (!demo && key === state.key && fault === state.fault) return;
  const from = rpm({ ...state, stopped }, clock);
  manual();
  if (key === 'START') stopped = false;
  state = { key, from, when: clock, age: 0, fault };
  display();
}
// Manual running. Without spark the engine slows to a stop. The starter turns it slowly.
function advance(dt) {
  state.age = (state.age ?? clock - state.when) + dt;
  const next = drive(state, spin, stopped, dt);
  spin = next.spin;
  stopped = next.stopped;
  clock += next.travel;
  if (state.key === 'START' && state.age > 1.4 && !held && !kit.hands.active) select('BOTH');
}
function zoom(k) {
  camera.zoom = clamp(camera.zoom * k, 0.3, 10);
  camera.updateProjectionMatrix();
  dirty = true;
}
// Parts that can be operated in the 3D view. The fields are explained in kit/hands.js.
function grips() {
  // Turning a shaft by hand stops the run and moves the model clock.
  const turn = (views, node, label, at) => ({
    views,
    node,
    at,
    label,
    steps: 96,
    range: () => [clock - 1, clock + 1],
    get: () => clock,
    pose: (v) => ({ ...state, clock: v }),
    set: (v) => {
      if (demo || playing) manual();
      playing = false;
      clock = v;
      dirty = true;
      playIcon();
      display();
    },
  });
  return [
    turn(['mag'], 'Rotating_magnet', 'Rotating magnet', [0, -52, 50]),
    {
      views: ['switch'],
      node: 'Key_pointer',
      at: [0, -40, 40],
      key: 'key',
      label: 'Ignition key',
      range: [0, 4],
      stops: keyStops,
      format: (v) => keys[Math.round(v)],
      get: () => keys.indexOf(state.key),
      pose: (v) => ({ ...state, turn: v }),
      set: (v) => select(keys[v]),
    },
  ];
}
function bind() {
  all('[data-view]').forEach(
    (b) =>
      (b.onclick = () => {
        manual();
        setView(b.dataset.view);
        display();
      }),
  );
  all('[data-key]').forEach((b) => {
    b.onclick = () => select(b.dataset.key);
    // START works while the button is held, like the sprung key.
    if (b.dataset.key === 'START')
      b.onpointerdown = () => {
        held = true;
        select('START');
      };
  });
  for (const end of ['pointerup', 'pointercancel']) window.addEventListener(end, () => (held = false));
  $('case').onchange = () => {
    const mode = $('case').value;
    select(mode === 'split' ? 'R' : mode === 'normal' ? 'BOTH' : 'L');
    setView('switch');
  };
  all('[data-seek]').forEach((b) => {
    const v = Number(b.dataset.seek);
    b.style.left = (v / 28) * 100 + '%';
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
    inspect = 'L';
    seek(0, true);
    setView('engine');
  };
  $('time').oninput = (e) => seek(Number(e.target.value));
  $('label').onclick = () => {
    labels = !labels;
    on($('label'), labels);
    choose(null);
  };
  $('wide').onclick = () => {
    inspect = inspect === 'L' ? 'R' : 'L';
    manual();
    setView('mag');
  };
  $('reset').onclick = () => {
    inspect = 'L';
    $('case').value = 'normal';
    seek(0, false);
    setView('engine');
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
  if (!document.hidden && !$('guide').open) {
    if (playing) {
      if (demo) {
        t = (t + dt) % program.duration;
        clock = t;
        state = sample(program, t, $('case').value);
        if (view !== phase(t)) setView(phase(t));
      } else advance(dt);
      dirty = true;
    }
    if (orbit.enableDamping) orbit.update();
    if (dirty) {
      keyStops[4] = stopped ? 4 : 0;
      keyStops[5] = stopped ? 0 : 4;
      const still = !demo && spin === 0;
      apply({ ...state, inspect, still }, clock, kit.ease);
      ignite(still);
      if (!selected) retard.light(boosted(state, 'L'));
      for (const { mesh, owner, base } of coloured) {
        const side = owner.userData.bank;
        const active = live(state, side);
        mesh.material.color.copy(base).multiplyScalar(active ? 1 : 0.16);
        if (!selected) {
          mesh.material.emissive.set(side === 'L' ? 0x0089ff : 0xff7500);
          mesh.material.emissiveIntensity = active ? 0.12 : 0;
        }
      }
      kit.render();
      updateLabels();
      display();
      dirty = false;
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
  retard = retardContact();
  root.getObjectByName('Mag_section').add(...retard.parts);
  apply = motion(root, program);
  root.traverse((o) => {
    if (o.userData.layer) objects.push(o);
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !owner.userData.layer) owner = owner.parent;
    if (!owner) return;
    o.material = finish(o.material.clone());
    const role = owner.userData.role;
    if (owner.userData.bank && ['Blue', 'Gold'].includes(o.material.name))
      coloured.push({ mesh: o, owner, base: o.material.color.clone() });
    if (role === 'spark') o.frustumCulled = false;
    if (role === 'engine') o.material.color.multiplyScalar(0.55);
    o.castShadow = o.receiveShadow = true;
    meshes.set(o, { owner, glow: o.material.emissive.clone(), power: o.material.emissiveIntensity });
  });
  effects();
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
    view: () => view,
    labels: () => labels,
    selected: () => selected,
    current: () => state,
    apply: (s) => apply({ ...s, inspect }, s.clock ?? clock),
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
start().catch((e) => {
  console.error(e);
  $('loader').textContent = 'Open the downloaded file in a WebGL 2 browser. ' + e.message;
});
