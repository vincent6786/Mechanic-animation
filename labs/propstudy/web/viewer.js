import { stationary, drivePanel } from '../../propeller/web/shaft.js';
let savedRun = null;
let split=false;
import { cases, oral, record, history, draw, ground, runUp, RunUp } from './study.js';
import { governorOil } from '../../propeller/web/oil.js';
let shell = true,
  paused = false,
  cycle = false,
  check = null, // the propeller run-up check, while it runs
  showing = false; // true while the page moves the lever itself
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { attach, finish, isSoftware, studio } from '../../kit/index.js';
import binary from '../assets/DA40-Propeller-Study.glb';
import program from '../assets/motion.json';
import { animator, sample, advance, clamp, direction, flows, CRUISE, HIGH } from './control.js';
import { parts, anchors, layout, views } from './parts.js';
const $ = (id) => document.getElementById(id),
  all = (q) => [...document.querySelectorAll(q)];
const on = (el, b) => el.setAttribute('aria-pressed', String(b));
const V = (...a) => new T.Vector3(...a),
  ns = 'http://www.w3.org/2000/svg';
const canvas = $('model'),
  stage = $('stage'),
  scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.003, 20);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let kit, renderer, orbit, root, rotor, motion, software;
let w = 0,
  h = 0,
  view = Object.hasOwn(views, location.hash.slice(1)) ? location.hash.slice(1) : 'governor',
  labels = true,
  spin = false,
  rot = 0,
  selected = null,
  dirty = true,
  last = 0;
let demo = true,
  playing = !reduce,
  t = 0,
  clock = 0,
  state = sample(program, 0),
  example = 0;
const objects = [],
  marks = [],
  meshes = new Map();
const mkey = (o) => o.userData.role;
// The governor view ends before the hub. The pump view shows the pump and its bypass.
const shown = (kind) =>
  view === 'system' ||
  (view === 'governor' && kind !== 'shaft') ||
  (view === 'pump' && (kind === 'supply' || kind === 'bypass'));
let moveOil;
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
  const [, center, normal, x, y] = views[view];
  const axis=view==='prop' && split ? [.28,.155,1] : normal;
  const narrow = w < 635;
  const margin = h < 295 ? 61 : h < 450 ? 85 : 99;
  const vertical = Math.max(
    (y * h) / Math.max(0.42 * h, h - margin),
    (x * h) / (w * (view === 'system' ? (narrow ? 0.83 : 0.745) : narrow ? 0.83 : 0.76)),
  );
  camera.left = ((-vertical * w) / h) * 0.5;
  camera.right = -camera.left;
  camera.top = vertical * 0.5;
  camera.bottom = -camera.top;
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  orbit.target.set(...center);
  camera.position.copy(orbit.target).addScaledVector(V(...axis).normalize(), 3);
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
  if (['hub','system','root'].includes(view) && ['Blade_station_2','Slide_station_2'].includes(o.name)) return false;
  const layer = parseInt(o.userData.layer);
  if (mkey(o) === 'spinner' && !shell) return false;
  if (view === 'root' && ['Blade_station_2', 'Blade_station_3'].includes(o.name)) return false;
  if (view === 'system') return layer !== 8;
  if (view === 'governor' || view === 'pump') return layer <= 4;
  if (view === 'hub' || view === 'root') return layer === 6 || layer === 7;
  return layer >= 5 && layer <= 8;
}
function choose(role) {
  selected = role;
  $('pick').hidden = !role;
  if (role) {
    $('partTitle').textContent = parts[role][0];
    $('partText').textContent = parts[role][1];
  }
  const shown = kit?.focus(role);
  for (const [mesh, info] of meshes) {
    const lit = !shown && role && ((role === 'pin' && mkey(info.owner) === 'blade') || mkey(info.owner) === role);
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
    const button = document.createElement('button');
    button.className = 'tag';
    button.textContent = title;
    button.onclick = () => choose(key);
    $('tags').append(button);
    const path = document.createElementNS(ns, 'path'),
      pt = document.createElementNS(ns, 'circle');
    pt.setAttribute('r', 3.6);
    $('leaders').append(path, pt);
    const color =
      key === 'lever'
        ? 'var(--blue)'
        : ['piston', 'valve', 'flyweights'].includes(key)
          ? 'var(--state)'
          : '#d5e4ee';
    button.style.setProperty('--tag', color);
    pt.style.fill = color;
    const pin=name?root.getObjectByName(name):null;
    const point=V(...pos).multiplyScalar(.001);
    if(pin && ['spinner','support','backplate'].includes(key)){
      point.x-=pin.userData.homeX;
      point.divide(pin.scale);
    }
    marks.push({
      button,
      path,
      pt,
      key,
      side,
      py,
      pos: point,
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
    const hide =
      x < 5 ||
      x > w - 5 ||
      y < 10 ||
      y > h - 10 ||
      (compact &&
        ((view === 'system' && !['flyweights', 'valve', 'piston', 'pin'].includes(key)) ||
          (view === 'hub' && ['bearing', 'chamber'].includes(key)) ||
          (view === 'governor' && key === 'drain')));
    button.hidden = hide;
    path.style.display = pt.style.display = hide ? 'none' : 'block';
    if (hide) continue;
    const tw = button.offsetWidth;
    let left = side < 0 ? tx : tx - tw;
    let by = ty;
    if (compact && view === 'system') {
      if (key === 'flyweights') by = pad + 8;
      if (key === 'pin') by = pad + 18;
      if (key === 'valve') by = h - pad - 11;
      if (key === 'piston') by = h - pad - 13;
    }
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
  const apart=view==='prop' && split;
  spin = view === 'prop' && !reduce && !apart;
  $('shell').hidden = $('split').hidden = view !== 'prop';
  on($('shell'),shell);
  on($('split'),apart);
  for(const [name,dx] of [['Spinner_dome',.55],['Front_support',.155],['Rear_bulkhead',-.235]])
  {
    const o=rotor.getObjectByName(name);
    o.userData.homeX??=o.position.x;
    o.position.x=o.userData.homeX+(apart?dx:0);
  }
  layout.prop=apart?[['backplate',-1,.66],['support',1,.29],['spinner',1,.61]]:[[shell?'spinner':'hub',1,.18]];
  const plot = view === 'air' || view === 'trend';
  $('model').hidden = plot;
  $('plot').hidden = !plot;
  document.querySelector('.bottomline').hidden = plot;
  $('radius').hidden = view !== 'air';
  $('label').hidden = plot;

  $('spin').hidden = view !== 'prop' && view !== 'governor';
  on($('spin'), spin && !state.stopped);
  $('viewname').textContent = views[id][0].toUpperCase();
  all('[data-view]').forEach((b) => on(b, b.dataset.view === id));
  for (const obj of objects) obj.visible = visible(obj);
  buildLabels();
  choose(null);
  frame();
  if (moved) kit.arrive();
  drivePanel($, state, apart);
}
const colors = ['#62d8ff', '#71e3cf', '#ffb052'];
const words = [
  ['Inward', 'Down', 'To sump', 'Finer'],
  ['Balanced', 'Centered', 'Held', 'Steady'],
  ['Outward', 'Up', 'To hub', 'Coarser'],
];
function slider(el, n) {
  el.value = n;
  el.style.setProperty('--n', (100 * (n - Number(el.min))) / (Number(el.max) - Number(el.min)) + '%');
}
function phase(t) {
  return t < 2
    ? 'Cruise at 2,400 RPM'
    : t < 6
      ? 'Power increases'
      : t < 8
        ? 'New balance'
        : t < 12
          ? 'Power decreases'
          : t < 14
            ? 'New balance'
            : t < 17
              ? 'Select HIGH RPM'
              : 'Back to 2,400 RPM';
}
const read = (v) => Math.round(v).toLocaleString('en-US');
const rpmText = (v) => (v >= HIGH - 5 ? 'HIGH RPM' : read(Math.round(v / 10) * 10) + ' RPM');
function display() {
  const { target, actual, pitch, power, stop } = state;
  const dir = direction(state),
    i = dir + 1;
  let event = demo
    ? phase(t)
    : $('test').value === 'cycle'
      ? cycle
        ? 'Select lower RPM'
        : 'Restore RPM'
      : 'Manual control';
  const comparison = dir > 0 ? 'above' : dir < 0 ? 'below' : 'at';
  $('event').textContent =
    event.toUpperCase() + '   /   ' + (stop ? 'PITCH LIMIT' : comparison.toUpperCase() + ' TARGET');
  $('state').textContent = stop
    ? stop === 'fine'
      ? 'Fine-pitch stop'
      : 'Coarse-pitch stop'
    : ['Underspeed', 'On speed', 'Overspeed'][i];
  let msg =
    dir > 0
      ? 'Flyweights swing out and lift the valve. Oil enters the hub, turning the blades coarser to absorb more power.'
      : dir < 0
        ? 'Flyweights move in and the valve drops. Oil drains to the sump. Finer blades reduce load so RPM can rise.'
        : 'The flyweights balance the spring. The pilot valve holds the oil in the hub, keeping blade pitch steady.';
  if (demo && t > 5.96 && t < 8.02 && dir === 0)
    msg = 'The governor holds the original RPM at a coarser blade angle. The blades now absorb more power.';
  if (demo && t >= 14 && dir < 0)
    msg =
      'The lever goes to HIGH RPM and loads the spring. The valve opens the return passage. Finer blades let RPM rise to 2,700.';
  if (demo && t >= 17 && dir > 0)
    msg =
      'The lever comes back and unloads the spring. The flyweights lift the valve and oil turns the blades coarser. RPM falls to 2,400.';
  if (!demo && $('test').value === 'cycle' && dir)
    msg =
      dir > 0
        ? 'Lower spring preload lets the weights lift the pilot valve. Oil enters the hub. Pitch increases and RPM falls.'
        : 'Restored preload pushes the valve down. Oil leaves the hub, pitch decreases and RPM rises.';
  if (stop)
    msg =
      stop === 'fine'
        ? 'The blades cannot turn any finer. RPM stays below the setting. Now it depends on throttle and airspeed only.'
        : 'The blades cannot turn any coarser. RPM stays above the setting. Less throttle or less airspeed brings it down.';
  if (check) {
    msg = check.text(state, showing);
    $('event').textContent =
      'RUN-UP CHECK   /   ' + (check.cycles < 3 ? 'CYCLE ' + (check.cycles + 1) + ' OF 3' : 'COMPLETE');
  }
  if (state.fault === 'loss') {
    $('state').textContent = 'Hub pressure lost';
    msg =
      (stop ? 'At the fine stop. ' : 'Spring and twisting force drive pitch finer. ') +
      (dir > 0
        ? 'The valve calls for oil, but there is no pressure. ' +
          (actual > HIGH + 5
            ? 'RPM is above the 2,700 limit. Less throttle or less airspeed brings it down.'
            : 'RPM tends high.')
        : 'The hub cannot build pressure. RPM now depends on power and airspeed.');
  } else if (state.fault === 'jam') {
    $('state').textContent = 'Pitch locked';
    msg =
      'Pitch stays fixed even as the governor senses speed. Change power or airspeed to see RPM respond without a pitch correction.';
  }
  if (state.fault) $('event').textContent = 'FAULT   /   ' + comparison.toUpperCase() + ' TARGET';
  if (state.indication) {
    $('event').textContent = 'INDICATION FAULT   /   EIS  2,400 RPM';
    msg =
      'Display stuck at 2,400 RPM. Move the blue lever and compare Actual RPM. The governor still senses shaft speed.';
  }
  $('caption').textContent = msg;
  document.documentElement.style.setProperty('--state', colors[i]);
  $('target').textContent = read(target);
  $('actual').textContent = read(actual);
  // The tape runs from 1,400 to 3,000 RPM.
  const place = (rpm) => clamp((rpm - 1400) / 16, 0.8, 99.2) + '%';
  $('bug').style.left = place(target);
  $('needle').style.left = place(actual);
  $('degrees').textContent = pitch.toFixed(1) + '°';
  $('foil').setAttribute('transform', 'rotate(' + -pitch + ' 77 38)');
  const a = (pitch * Math.PI) / 180;
  $('arc').setAttribute(
    'd',
    'M 123 38 A 46 46 0 0 0 ' + (77 + 46 * Math.cos(a)) + ' ' + (38 - 46 * Math.sin(a)),
  );
  const keys = ['weights', 'valve', 'oil', 'pitch'];
  keys.forEach(
    (id, j) => ($(id).textContent = stop && j >= 2 ? (j === 2 ? 'No travel' : 'At stop') : words[i][j]),
  );
  if (state.fault) {
    $('oil').textContent = state.fault === 'loss' ? 'No pressure' : 'Unmodeled';
    $('pitch').textContent = state.fault === 'jam' ? 'Locked' : stop ? 'Fine stop' : 'Finer';
  }
  slider($('tas'), state.tas);
  $('kt').textContent = state.tas + ' kt';
  $('hold').disabled = demo;
  $('hold').textContent = paused ? 'Resume' : 'Freeze';
  slider($('lever'), target);
  slider($('power'), power * 100);
  slider($('time'), t);
  $('command').textContent = rpmText(target);
  $('amount').textContent = check
    ? 'Set for 2,000 RPM'
    : Math.abs(power) < 0.01
      ? 'Reference'
      : power > 0
        ? 'Higher'
        : 'Lower';
  $('clock').innerHTML = demo
    ? t.toFixed(1).padStart(4, '0') + ' s<span> / 20.0 s</span>'
    : clock.toFixed(1) + ' s';
  $('run').textContent = demo ? (playing ? 'Guided demo' : 'Paused') : paused ? 'Frozen' : 'Live model';
  $('chapter').textContent = demo ? phase(t) : 'Replay demo';
  all('[data-time]').forEach((b) => on(b, example === Number(b.dataset.time) && demo && !playing));
  drivePanel($, state, view === 'prop' && split);
}
function playIcon() {
  const status = demo && playing;
  const caption = status ? 'Pause demo' : demo ? 'Play demo' : 'Replay demo';
  $('play').setAttribute('aria-label', caption);
  $('play').title = caption + ' (Space)';
  $('play').innerHTML =
    '<svg viewBox="0 0 24 24"><path d="' +
    (status ? 'M5.5 4H10V20H5.5ZM14 4H18.5V20H14Z' : 'M6 3L21 12L6 21Z') +
    '"/></svg>';
}
function seek(value, run = false, snapshot = null) {
  cycle = false;
  check = null;
  paused = false;
  history.length = 0;
  $('test').value = '';
  savedRun = null;
  t = clamp(value, 0, 20);
  for (let a = Math.max(0, t - 12); a < t; a += 0.05) record(a, sample(program, a));
  demo = true;
  playing = run;
  clock = t;
  example = snapshot;
  state = sample(program, t);
  on($('spin'), spin);
  last = performance.now();
  dirty = true;
  playIcon();
  display();
}
function edit(id, value) {
  if (state.stopped) return;
  if (demo) {
    state.target = Math.round(state.target / 10) * 10;
    example = null;
    demo = false;
    playing = false;
    playIcon();
  }
  cycle = false;
  // Taking the lever during the run-up check hands it over to the student.
  if (check && id === 'target') {
    showing = false;
    $('test').value = 'practise';
  } else check = null;
  state[id] = value;
  if (!check && !state.fault && !state.indication) $('test').value = '';
  if (!paused) advance(state, 0.001);
  dirty = true;
  display();
}
function zoom(k) {
  camera.zoom = clamp(camera.zoom * k, 0.3, 10);
  camera.updateProjectionMatrix();
  dirty = true;
}
// Parts that can be operated in the 3D view. The fields are explained in kit/hands.js.
function grips() {
  return [
    {
      views: ['system', 'governor'],
      node: 'Speed_lever',
      off: () => state.stopped,
      at: [125, -41, 0],
      label: 'RPM lever',
      range: [Number($('lever').min), HIGH],
      format: rpmText,
      get: () => state.target,
      pose: (v) => ({ ...state, target: v }),
      set: (v) => edit('target', Math.round(v / 10) * 10),
    },
  ];
}
function bind() {
  $('shaft').onclick = () => {
    choose(null);
    if (state.stopped) {
      state = savedRun;
      savedRun = null;
    } else {
      savedRun = state;
      state = stationary(state);
    }
    last = performance.now();
    on($('spin'), spin && !state.stopped);
    dirty = true;
    display();
  };
  oral($);
  $('radius').onchange = () => (dirty = true);
  $('tas').oninput = (e) => edit('tas', Number(e.target.value));
  $('split').onclick = () => {
    split = !split;
    shell = true;
    if(split)rot=0;
    setView('prop');
  };
  $('shell').onclick = () => {
    split=false;
    const active = spin;
    shell = !shell;
    setView('prop');
    spin = active;
    on($('spin'), spin && !state.stopped);
  };
  $('hold').onclick = () => {
    paused = !paused;
    dirty = true;
  };
  $('test').onchange = (e) => {
    const name = e.target.value;
    if (name === 'restore') {
      state.indication = null;
      cycle = false;
      check = null;
      state.fault = '';
      state.stop = '';
      $('test').value = '';
      paused = false;
      dirty = true;
      return;
    }
    cycle = name === 'cycle';
    showing = name === 'runup';
    check = showing || name === 'practise' ? new RunUp() : null;
    choose(null);
    demo = false;
    playing = false;
    paused = false;
    example = null;
    t = clock = 0;
    history.length = 0;
    state = sample(program, 0);
    if (check) Object.assign(state, ground);
    record(0, state);
    if (!check) Object.assign(state, cases[name]);
    advance(state, 0.001);
    last = performance.now();
    playIcon();
    display();
    dirty = true;
  };
  all('[data-view]').forEach((b) => (b.onclick = () => setView(b.dataset.view)));
  all('[data-time]').forEach(
    (b) =>
      (b.onclick = () => {
        choose(null);
        const v = Number(b.dataset.time);
        seek(v, false, v);
      }),
  );
  all('[data-seek]').forEach((b) => {
    const v = Number(b.dataset.seek);
    b.style.left = v * 5 + '%';
    b.onclick = () => seek(v, true);
  });
  $('lever').oninput = (e) => edit('target', Number(e.target.value));
  $('power').oninput = (e) => edit('power', Number(e.target.value) / 100);
  $('play').onclick = () => seek(!demo || t >= 20 ? 0 : t, !playing);
  $('time').oninput = (e) => seek(Number(e.target.value));
  $('label').onclick = () => {
    labels = !labels;
    on($('label'), labels);
    choose(null);
  };
  $('spin').onclick = () => {
    spin = !spin;
    if(spin && demo && !playing){playing=true;playIcon();}
    on($('spin'), spin && !state.stopped);
    dirty = true;
  };
  $('reset').onclick = () => {
    choose(null);
    seek(0, false, 0);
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
    if ($('guide').open || $('oral').open) return;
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
  if (!document.hidden && !$('guide').open && !$('oral').open) {
    if (!state.stopped && demo && playing) {
      t = (t + dt) % 20;
      clock = t;
      state = sample(program, t);
      dirty = true;
    }
    if (!state.stopped && !demo && !paused) {
      clock += dt;
      if (check && showing) state.target = runUp(clock);
      if (cycle && clock >= 5) {
        state.target = CRUISE;
        cycle = false;
      }
      advance(state, dt);
      check?.step(state.actual);
      dirty = true;
    }
    if (!state.stopped && spin && !paused && (!demo || playing)) {
      rot = (rot + (1.28 * dt * state.actual) / CRUISE) % (2 * Math.PI);
      dirty = true;
    }
    if (orbit.enableDamping) orbit.update();
    if (dirty) {
      if (demo && !state.stopped) motion.baked(t);
      else motion.manual(state, clock);
      root.getObjectByName('Flyweight_carrier').rotation.y = view === 'governor' && (spin || state.stopped) ? rot : 0;
      rotor.rotation.x = view === 'prop' ? rot : 0;
      if (!state.stopped) record(clock, state);
      if (!$('plot').hidden) draw($('plot'), view, state, clock, parseInt($('radius').value), w, h);
      else {
        moveOil(state, state.stopped || paused || (demo&&!playing) ? 0 : dt, shown);
        kit.render();
      }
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
  rotor = root.getObjectByName('Propeller_rotor');
  motion = animator(g);
  moveOil = governorOil(root, flows, { bypass: program.bypass.map(([x, , z]) => [x, -52, z]) });
  root.traverse((o) => {
    if (o.userData.layer) objects.push(o);
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !owner.userData.layer) owner = owner.parent;
    if (!owner) return;
    o.material = finish(o.material.clone());
    o.castShadow = o.receiveShadow = owner.userData.role !== 'flow';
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
    role: mkey,
    alias: { pin: 'blade' },
    wake: () => (dirty = true),
    view: () => view,
    labels: () => labels,
    selected: () => selected,
    current: () => state,
    apply: (s) => motion.manual(s, clock),
    choose,
    frame,
    hold: () => {},
    handles: grips(),
  });
  bind();
  resize();
  setView(view);
  seek(0, playing, 0);
  kit.desk.open(); // Resolve the requested view before the first visible pose.
  $('loader').hidden = true;
  step(performance.now());
}
start().catch((e) => {
  console.error(e);
  $('loader').textContent = 'Open the downloaded file in a WebGL 2 browser. ' + e.message;
});
