import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { attach, finish, isSoftware, studio } from '../../kit/index.js';
import binary from '../assets/DA40-Engine-Lab.glb';
import program from '../assets/motion.json';
import { motion, sample, clamp, phase } from './control.js';
import { parts, anchors, layout, views, links, small, pilot, facts } from './parts.js';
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
  selected = null,
  dirty = true,
  last = 0;
let demo = true,
  playing = !reduce,
  t = 0,
  clock = 0,
  state = sample(program, 0),
  pausedToRead = false;
import { charge, graph } from './combustion.js';
import { cableRuns } from './runs.js';
import { Arc, Flame } from '../../ignition/web/fire.js';
let flame,
  cables = [],
  flowed = 0,
  problem = 0,
  cylinder = 1;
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
// The charge, the flame and the plug sparks in the end view.
const arcs = [];
function effects() {
  flame = new Flame([
    [-125, 0],
    [125, 0],
    [0, 113],
  ]);
  flame.position.z = 0.0105;
  flame.userData = { layer: '44', role: 'burn' };
  root.getObjectByName('Bore_section').add(flame);
  objects.push(flame);
  meshes.set(flame, { owner: flame, glow: new T.Color(0), power: 0 });
  for (const node of [...objects]) {
    if (node.userData.drive !== 'arc') continue;
    node.traverse((o) => {
      if (!o.isMesh) return;
      // The node may be the mesh itself, so hide the material and keep the node as the carrier.
      o.material.visible = false;
      meshes.delete(o);
    });
    const d = node.userData.bank === 'L' ? -1 : 1,
      arc = new Arc(V(0, 0, 0), V(0.011 * d, 0, 0), {
        width: 0.009,
        jag: 0.02,
        glow: 0.062,
        front: true,
      });
    node.add(arc);
    arcs.push({ arc, n: d < 0 ? 0 : 17 });
  }
}
function paint() {
  const look = charge(state);
  flame.draw(look);
  // Detonation shakes the charge.
  flame.position.x = look.wave >= 0 ? Math.sin(state.angle * 5.1) * 0.0025 * Math.exp(-look.wave * 2) : 0;
  for (const { arc, n } of arcs) arc.strike(Math.floor(state.angle * 2) + n);
}
function visible(o) {
  const layer = parseInt(o.userData.layer);
  if (view === 'starter' && layer === 1) return mkey(o) === 'crank';
  return views[view][5].includes(layer);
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
    if (lit && !mesh.material.emissiveMap) mesh.material.emissive.set(0x0db8d6);
    if (mesh.material.emissiveMap) mesh.material.emissiveIntensity = 1;
  }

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
    const color = ['battery', 'plugL', 'piston', 'key'].includes(role)
      ? 'var(--blue)'
      : ['pinion', 'hot', 'plugR', 'fork'].includes(role)
        ? 'var(--amber)'
        : ['flange', 'cam', 'rim'].includes(role)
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
    if (key === 'hot')
      button.textContent = state.mode === 2 ? 'Hot spot' : state.mode === 1 ? 'End gas' : 'Charge';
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

  $('viewname').textContent = views[id][0].toUpperCase();
  all('[data-view]').forEach((b) => on(b, b.dataset.view === id));
  for (const obj of objects) obj.visible = visible(obj);
  buildLabels();
  choose(null);

  frame();
  if (moved) kit.arrive();
}
const isStart = () => view === 'starter' || view === 'mesh' || (!demo && problem > 0);
const limit = () => (problem ? 9.75 : 10.6);
const cases = ['Normal combustion', 'Detonation', 'Preignition', 'Single plug', 'Misfire'];
const strokes = ['Power', 'Exhaust', 'Intake', 'Compression'];
const deg = (a) =>
  Math.abs(Math.round(a)) + '° ' + (Math.round(a) < 0 ? 'BTDC' : Math.round(a) > 0 ? 'ATDC' : 'TDC');
const set = (id, v) => {
  if ($(id).textContent !== v) $(id).textContent = v;
};
function pistonInset(a, b) {
  const phi = (a * Math.PI) / 180,
    radius = 26.84,
    length = (radius * 193) / 55.5625;
  const cx = 161 - radius * Math.cos(phi),
    cy = 34 + radius * Math.sin(phi);
  const px = cx - Math.sqrt(length * length - (cy - 34) ** 2);
  const shift = px - (161 - radius - length) + 18;
  $('slider').setAttribute('transform', 'translate(' + shift + ' 0)');
  $('bigend').setAttribute('cx', cx);
  $('bigend').setAttribute('cy', cy);
  $('link').setAttribute('d', 'M' + (shift + 23) + ' 34L' + cx + ' ' + cy);
  $('web').setAttribute('d', 'M161 34L' + cx + ' ' + cy);
  $('swept').setAttribute('width', shift - 8);
  $('swept').setAttribute(
    'fill',
    (b === 2 && a >= -55) || (b === 1 && a >= 6) ? '#fb6941' : a >= -25 && b !== 4 ? '#ffab40' : '#367aaa',
  );
  set('direction', Math.abs(a) < 0.5 ? 'TDC' : a < 0 ? '← Toward TDC' : 'Away from TDC →');
}
function display() {
  const fire = view === 'fire',
    start = isStart(),
    { angle: a, mode: b, theta } = state;
  const u = !demo && theta === 720 ? 720 : (theta + 1440) % 720;
  const cycle = (i) => strokes[Math.floor(((u - [0, 0, 360, 180, 540][i] + 720) % 720) / 180)];
  const running = !start || (!problem && clock >= 9);
  const range = fire ? [-75, 105, a] : start ? [2, limit(), clock] : [0, 720, u];
  const [l, h, j] = range;
  const scrub = $('scrub');
  scrub.min = l;
  scrub.max = h;
  scrub.value = j;
  scrub.style.setProperty('--n', (100 * (j - l)) / (h - l) + '%');
  set('low', fire ? '75° BTDC' : start ? 'Rest' : '0°');
  set('mid', fire ? 'TDC' : start ? 'Mesh' : '360°');
  set('high', fire ? '105° ATDC' : start ? (problem ? 'Stopped' : 'Run') : '720°');
  set('prev', start ? '‹ Step' : '−5°');
  set('next', start ? 'Step ›' : '+5°');
  $('mid').style.transform = fire ? 'translateX(-55%)' : '';
  set('scaleName', fire ? 'CYLINDER 1' : start ? 'STARTER' : 'CRANK');
  set('read', fire ? deg(a) : start ? (clock - 2).toFixed(1) + ' s' : Math.floor(u) + '° / 720°');
  $('feed').hidden = !start;
  $('cyl').hidden = fire || start;
  $('traceP').hidden = $('pilot').hidden = !fire;
  if (fire) ['cause', 'see', 'todo'].forEach((id, i) => set(id, pilot[b][i]));
  const [fact, source = ''] = facts[view] || [''];
  $('fact').hidden = !fact;
  set('factText', fact);
  set('factSource', source);
  let title, cap, why, event, met, val;
  $('stroke').hidden = !fire || !!selected || camera.zoom > 1.2 || !labels;
  if (fire) pistonInset(a, b);
  if (start) {
    let q = clock;
    const seq =
      q < 2.35
        ? ['At rest', 'The small pinion is clear of the ring. Follow the switch, relay and starter drive.']
        : problem === 1
          ? [
              'No electrical power',
              'The key moves, but the relay has no supply. The pinion stays out and the crankshaft remains still.',
            ]
          : q < 2.85
            ? ['The key selects START', 'The blue control circuit commands the starter relay.']
            : q < 4
              ? [
                  'The relay closes',
                  'The relay passes battery power to the starter assembly. The motor is still stationary.',
                ]
              : q < 5.6
                ? [
                    'The pinion slides forward',
                    'The solenoid moves the fork. Watch the small gold pinion slide into the ring gear.',
                  ]
                : q < 6
                  ? [
                      'Teeth in mesh',
                      'The drive is engaged. Motor rotation begins only after the pinion moves into position.',
                    ]
                  : problem === 2
                    ? [
                        'Cranking without ignition',
                        'The starter turns the engine. With no spark in this example, combustion never takes over.',
                      ]
                    : q < 9
                      ? [
                          'The motor turns the crankshaft',
                          'The pinion drives the ring gear in the opposite direction. The flange and crankshaft rotate together.',
                        ]
                      : q < 9.25
                        ? [
                            'The engine takes over',
                            'The engine outruns the starter. Release the key now. The pinion stays in mesh until the key leaves START.',
                          ]
                        : q < 9.97
                          ? [
                              'The starter disengages',
                              'The key is back at BOTH. The solenoid loses power and the pinion withdraws.',
                            ]
                          : [
                              'Running independently',
                              'The key has left START. The relay opens and the starter is clear of the rotating ring.',
                            ];
    [title, cap] = problem && q >= 9
      ? ['Attempt ended · shaft stopped', problem === 1
        ? 'The key moved without electrical power. The relay and starter stayed off.'
        : 'The starter is off. The pinion withdraws and the engine remains stopped. Select Normal for a fresh start example.']
      : seq;
    event =
      problem === 1
        ? 'START FAULT · DEAD SUPPLY'
        : problem === 2
          ? 'START FAULT · NO SPARK'
          : 'STARTER · SLOW MOTION';
    met = 'PINION';
    val = state.mesh >= 0.999 ? 'In mesh' : state.mesh > 0 ? 'Moving' : 'Clear';
    [state.key, state.relay, state.mesh >= 0.999, state.motor, running].forEach((v, i) =>
      $('f' + i).classList.toggle('live', v),
    );
    set(
      'electric',
      problem === 1
        ? 'No crank. The supply is absent in this case.'
        : problem === 2
          ? 'Crank, no start. Ignition is absent in this case.'
          : 'Blue shows the switch circuit. Red shows the power feed. Bright runs mark live wires.',
    );
    why = 'Select Pinion for the gear close-up. Use Step to inspect engagement before the motor starts.';
  } else if (fire) {
    title = cases[b];
    met = 'CRANK ANGLE';
    val = deg(a);
    event = 'CYLINDER 1 · ' + (a < -0.5 ? 'COMPRESSION' : a < 0.5 ? 'TOP DEAD CENTER' : 'EXPANSION');
    const normal =
      a < -25
        ? 'The piston is compressing the unburned charge, shown in blue. Both plugs are waiting to fire.'
        : a < -16
          ? 'Both plugs fire at 25° before top dead center. Two flame fronts begin to spread.'
          : a < 24
            ? 'The two flame fronts travel toward each other. The blue region is the remaining unburned charge.'
            : 'The burned gases expand and push the piston away from the cylinder head.';
    cap = [
      normal,
      a < 6
        ? 'The plugs fire normally first. Watch the last unburned gas near the top of the chamber.'
        : 'After the spark, unburned end gas autoignites ahead of the flame front. The rings show pressure waves.',
      a < -55
        ? 'A glowing deposit is heating the mixture. The scheduled spark is still ahead.'
        : a < -25
          ? 'A hot spot has already ignited the charge. Pressure rises while the piston is still compressing it.'
          : 'The spark arrives after combustion has already begun. Early pressure can oppose the rising piston.',
      a < -25
        ? 'Only plug A will fire in this example. Compare flame travel with Normal.'
        : 'One flame front crosses the bore from plug A. The charge takes longer to burn in this example.',
      'Neither plug fires in this example. The charge compresses and expands without a combustion pressure rise.',
    ][b];
    why = [
      'Pause at the spark, then step past TDC. Peak pressure follows TDC in this example.',
      'Compare with Preignition. Here the abnormal event follows the spark. These faults can coexist.',
      'At 40° BTDC, look for the first flame before either plug fires.',
      'Compare the size of the blue region at the same angle with both plugs firing.',
      'This example assumes complete loss of spark in one cylinder. Other causes of misfire are possible.',
    ][b];
    graph($('chart'), b, a);
  } else {
    met = 'CYLINDER ' + cylinder;
    val = cycle(cylinder);
    event = 'LYCOMING · IO-360-M1A';
    title =
      demo && t < 2
        ? 'From starter to combustion'
        : view === 'engine'
          ? 'Four opposed cylinders'
          : view === 'cut'
            ? 'Two revolutions per cycle'
            : 'The cam turns at half speed';
    cap =
      demo && t < 2
        ? 'Follow the drive into the engine, then compare three burns inside cylinder 1.'
        : view === 'train'
          ? 'The cam lifts the pushrod, the rocker pivots and the valve opens. The spring closes it as the cam rotates.'
          : view === 'cut'
            ? 'Watch each piston change direction as its connecting rod turns the crank. The firing order is 1, 3, 2, 4.'
            : 'Drag to orbit the engine. Select Cutaway to expose the crankshaft, or Starter to follow the electrical and mechanical drive.';
    for (let i = 1; i <= 4; i++) set('c' + i, cycle(i));
    set(
      'valves',
      'Cylinder ' +
        cylinder +
        ' · ' +
        (val === 'Intake'
          ? 'Intake valve opens.'
          : val === 'Exhaust'
            ? 'Exhaust valve opens.'
            : 'Both valves closed.') +
        ' Simplified timing.',
    );
    why =
      'Select a cylinder to pause halfway through its power stroke. Step 5° at a time or drag the crank slider.';
  }
  set('event', event);
  set('state', title);
  set('caption', cap);
  set('metricName', met);
  set('metricValue', val);
  set('why', why);
  all('[data-cyl]').forEach((el) => on(el, +el.dataset.cyl === cylinder));
  all('[data-start]').forEach((el) => on(el, start && +el.dataset.start === problem));
  all('[data-burn]').forEach((el) => on(el, fire && +el.dataset.burn === b));
  $('time').value = t;
  $('time').style.setProperty('--n', (100 * t) / 32 + '%');
  $('clock').innerHTML = demo ? t.toFixed(1).padStart(4, '0') + ' s<span> / 32 s</span>' : 'Live';
  set('chapter', playing ? views[view][0] : 'Paused');
  set('run', demo ? 'Guided tour' : 'Manual');
  document.body.classList.toggle('tour', demo);
}
function manual(run) {
  choose(null);
  demo = false;
  playing = run;
  dirty = true;
  playIcon();
  last = performance.now();
}
function startCase(i) {
  manual(true);
  problem = i;
  clock = 2;
  state = sample(program, clock, i);
  if (!['starter', 'mesh'].includes(view) || i === 1) setView('starter');
}
function burn(i, at = -75, run = true) {
  problem = 0; // Explicitly entering the separate combustion experiment.
  manual(run);
  state = { ...sample(program, 17), angle: at, mode: i, theta: 1440 + at };
  if (view !== 'fire') setView('fire');
}
function scrubTo(n) {
  manual(false);
  if (view === 'fire') {
    state.angle = clamp(n, -75, 105);
    state.theta = 1440 + state.angle;
  } else if (isStart()) {
    clock = clamp(n, 2, limit());
    state = sample(program, clock, problem);
  } else state.theta = n === 720 ? 720 : (n + 720) % 720;
}
function increment(d) {
  if (isStart()) {
    const stops = [2, 2.6, 3.3, 4.8, 5.8, 6.5, 8.1, 9.12, 9.6, 10.2, limit()]
      .filter((x) => x <= limit())
      .sort((a, b) => a - b);
    scrubTo(
      d > 0
        ? (stops.find((v) => v > clock + 0.001) ?? limit())
        : (stops.reverse().find((v) => v < clock - 0.001) ?? 2),
    );
  } else scrubTo((view === 'fire' ? state.angle : state.theta) + 5 * d);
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
  t = clamp(value, 0, 32);
  problem = 0;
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
function zoom(k) {
  camera.zoom = clamp(camera.zoom * k, 0.3, 10);
  camera.updateProjectionMatrix();
  dirty = true;
}
// Parts that can be operated in the 3D view. The fields are explained in kit/hands.js.
function grips() {
  const crank = (views, node, label, at) => ({
    views,
    node,
    at,
    label,
    steps: 96,
    off: () => problem > 0,
    range: () => [state.theta - 720, state.theta + 720],
    format: (v) => Math.round(((v % 720) + 720) % 720) + '°',
    get: () => state.theta,
    pose: (v) => ({ ...state, theta: v }),
    set: (v) => {
      scrubTo(((v % 720) + 720) % 720);
      display();
    },
  });
  return [
    crank(['cut', 'train'], 'Crankshaft', 'Crankshaft', [55, 151, 0]),
    crank(['engine'], 'Starter_ring_and_prop_flange', 'Propeller flange', [0, 334, 146]),
    {
      views: ['starter'],
      node: 'Key',
      at: [0, 7, 28],
      label: 'Key switch, START',
      stops: [0, 1],
      pose: (v) => ({ ...state, key: v > 0.5 }),
      format: () => 'Start sequence',
      get: () => +!!state.key,
      // The run waits while the key is dragged, or the key would move on by itself under the hand.
      set: (v, done) => (done ? startCase(problem) : manual(false)),
    },
    {
      views: ['mesh'],
      node: 'Starter_pinion',
      at: [0, 8, 13],
      label: 'Starter pinion',
      range: [2.4, 3.6],
      get: () => clamp(clock, 2.4, 3.6),
      pose: (v) => ({ ...sample(program, v, problem), clock: v }),
      set: (v) => {
        scrubTo(v);
        display();
      },
    },
  ];
}
function bind() {
  all('[data-seek]').forEach((el) => {
    el.style.left = (+el.dataset.seek / 32) * 100 + '%';
    if (el.dataset.seek === '0') el.style.transform = 'none';
  });
  all('[data-view]').forEach(
    (el) =>
      (el.onclick = () => {
        const id = el.dataset.view;
        if (id === 'fire') {
          if (view !== 'fire') burn(0);
          else {
            manual(playing);
            frame();
          }
          return;
        }
        if (!demo && problem) {
          // Changing cameras never clears an unsuccessful start or drives the crank.
          setView(id);
          display();
          return;
        }
        if (id === 'starter' || id === 'mesh') {
          if (!isStart()) startCase(0);
          else manual(playing);
        } else {
          const old = state.theta;
          manual(playing || isStart() || view === 'fire');
          state = sample(program, 11);
          state.theta = old;
          clock = 11;
        }
        setView(id);
      }),
  );
  all('[data-start]').forEach((el) => (el.onclick = () => startCase(+el.dataset.start)));
  all('[data-burn]').forEach(
    (el) =>
      (el.onclick = () =>
        view === 'fire' && !playing ? burn(+el.dataset.burn, state.angle, false) : burn(+el.dataset.burn)),
  );
  all('[data-cyl]').forEach(
    (el) =>
      (el.onclick = () => {
        cylinder = +el.dataset.cyl;
        scrubTo([0, 0, 360, 180, 540][cylinder] + 90);
        if (view === 'engine') setView('cut');
      }),
  );
  $('compare').onclick = () => {
    let i = view === 'fire' ? state.mode : 1;
    burn(i, [0, 13, -40, 11, 10][i], false);
  };
  $('scrub').oninput = (e) => scrubTo(+e.target.value);
  $('prev').onclick = () => increment(-1);
  $('next').onclick = () => increment(1);
  $('replay').onclick = () => {
    if (isStart()) startCase(problem);
    else if (view === 'fire') burn(state.mode);
    else {
      scrubTo(0);
      manual(true);
    }
  };
  all('[data-seek]').forEach((el) => (el.onclick = () => seek(+el.dataset.seek, true)));
  $('play').onclick = () => {
    const run = !playing;
    choose(null);
    if (!demo && isStart() && clock >= limit() && run) {
      startCase(problem);
      return;
    }
    playing = run;
    last = performance.now();
    playIcon();
    dirty = true;
  };
  $('tour').onclick = () => {
    seek(0, true);
    frame();
  };
  $('time').oninput = (e) => seek(Number(e.target.value));
  $('label').onclick = () => {
    labels = !labels;
    on($('label'), labels);
    choose(null);
  };
  $('reset').onclick = () => {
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
        state = sample(program, t);
        if (view !== phase(t)) setView(phase(t));
      } else {
        if (isStart()) {
          clock = Math.min(limit(), clock + dt);
          state = sample(program, clock, problem);
          if (clock >= limit()) {
            playing = false;
            playIcon();
          }
        } else if (view === 'fire') {
          state.angle = ((state.angle + 75 + dt * 36) % 180) - 75;
          state.theta = 1440 + state.angle;
        } else state.theta = (state.theta + dt * 125.625) % 720;
      }
      dirty = true;
    }
    if (orbit.enableDamping) orbit.update();
    if (dirty) {
      apply(state, clock);
      if (view === 'fire') paint();
      for (const cable of cables) cable.update(state, clock - flowed);
      flowed = clock;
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
  apply = motion(root, program);
  cables = cableRuns(root);
  root.traverse((o) => {
    if (cables.some((c) => c.run === o)) return;
    if (o.userData.layer) objects.push(o);
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !owner.userData.layer) owner = owner.parent;
    if (!owner) return;
    o.material = finish(o.material.clone());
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
    apply: (s) => apply(s, s.clock ?? clock),
    choose,
    frame,
    hold: () => manual(playing),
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
