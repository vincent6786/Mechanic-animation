import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { attach, finish, isSoftware, studio } from '../../kit/index.js';
import binary from '../assets/DA40-Brakes.glb';
import program from '../assets/motion.json';
import { motion, sample, clamp, phase, rates, manualStep } from './control.js';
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
    const color = role.endsWith('R')
      ? 'var(--amber)'
      : role.endsWith('L')
        ? 'var(--blue)'
        : ['valve', 'arm', 'cable', 'gate', 'lever'].includes(role)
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
let target = 0,
  pumping = null;
function routeStep() {
  return [
    [
      ['pilotL', 'copilotL', 'pilotR', 'copilotR'],
      'Toe input',
      'Select Left or Right. The top of that pedal pivots to press its master cylinder.',
    ],
    [
      ['reservoir', 'linkL', 'linkR'],
      'Two reservoirs, two circuits',
      'The reservoirs sit at the copilot pedals. Copilot pressure passes through the resting pilot cylinders.',
    ],
    [
      ['master', 'inL', 'inR'],
      'Master cylinders build pressure',
      'The pilot outlets feed the parking valve. A brighter line shows pressure, not continuous flow.',
    ],
    [
      ['valve'],
      'A separate passage for each side',
      'Select Lock, then Pump both. The pedals come back up while pressure stays on the wheel side.',
    ],
    [
      ['outL', 'outR'],
      'Compare the wheel lines',
      'Select Release and the wheel lines relax. In the aircraft, press the toe pedals, then push the lever up.',
    ],
    [
      ['wheelL', 'wheelR', 'caliper'],
      'Friction at the main wheels',
      'Open Caliper and change Left toe to see the piston and back plate squeeze the rotating disc.',
    ],
  ][stepIndex];
}
function highlight() {
  const targets = stepIndex >= 0 ? routeStep()[0] : [];
  document.body.classList.toggle('tracing', stepIndex >= 0);
  $('trace').hidden = view !== 'system';
  $('trace').textContent = stepIndex < 0 ? 'Trace pressure →' : stepIndex === 5 ? 'Finish ✓' : 'Next →';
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
const level = (x) => (x < 0.005 ? 'Off' : x < 0.37 ? 'Low' : x < 0.72 ? 'Medium' : 'High');
function lesson() {
  if (stepIndex >= 0) return routeStep().slice(1);
  const { l, r, L, R, co, lock } = state;
  const side = L > R ? 'left' : 'right',
    same = Math.abs(L - R) < 0.01,
    held = L > l + 0.005 || R > r + 0.005;
  if (demo) {
    if (t < 2.95)
      return [
        'Left toe · left main wheel',
        'The pilot presses the left toe pedal. The blue line brightens as pressure builds, then dims as the pedal returns.',
      ];
    if (t < 4.5)
      return [
        'Right toe · copilot seat',
        'Follow the amber line through the resting pilot master cylinder to the right wheel.',
      ];
    if (t >= 7.5 && t < 12)
      return [
        'Two linings squeeze one disc',
        'The piston pushes right as the caliper slides left. Watch both gaps close, then reopen as pressure falls.',
      ];
    if (t >= 12 && t < 16.5)
      return [
        'Differential braking · left, then right',
        'Drag at one main wheel turns the nose toward that side. The nosewheel is free to caster. Arrows show relative braking.',
      ];
    if (t >= 16.5 && t < 19)
      return [
        'Both main brakes',
        'Equal inputs build pressure on both sides. The braking forces balance and add no turning moment.',
      ];
    if (t >= 19 && t < 20.65)
      return [
        'The lever selects lock',
        'Moving the lever down operates both passages. Pressure stays at zero until the pedals move.',
      ];
    if (t >= 20.65 && t < 24)
      return [
        'The pedals build pressure',
        'Watch the two strokes. The lines above the valve dim between strokes while the lower lines stay bright.',
      ];
    if (t >= 24 && t < 25.65)
      return [
        'Feet off · pressure held',
        'Both toe pedals have returned. The valve retains pressure at the two main wheels.',
      ];
    if (t >= 25.65)
      return [
        'Release · pressure falls',
        'The lever moves up and pressure falls. In the aircraft, press the toe pedals before you move it.',
      ];
  }
  if (view === 'master')
    return co
      ? [
          'Pilot piston at rest',
          'Copilot pressure passes through the resting pilot cylinder. The internal bypass passage is omitted.',
        ]
      : [
          'Left toe drives the master piston',
          'The pedal pushes the rod and piston forward. This displaces fluid toward the parking valve and the left brake.',
        ];
  if (view === 'disc')
    return L < 0.005
      ? [
          'Linings clear of the disc',
          'The disc turns with the wheel. The gap on each side is enlarged so you can see the clamp close.',
        ]
      : [
          'Two linings squeeze one disc',
          'Pressure pushes the piston to the right. The caliper slides left, pulling the back lining against the opposite face.',
        ];
  if (view === 'taxi')
    return lock > 0.01
      ? [
          'Parking selected',
          'This rolling comparison assumes the parking brake is released. Select Release to compare toe inputs.',
        ]
      : same
        ? [
            'No differential braking moment',
            'The two brake inputs are equal. The nosewheel is free to caster and has no toe brake.',
          ]
        : [
            'Yaw tendency · ' + side,
            'More drag at the ' +
              side +
              ' main wheel turns the nose that way during a roll. The nosewheel follows. Arrows show relative braking.',
          ];
  if (lock > 0.001 && lock < 0.999 && target === 0)
    return [
      'Releasing pressure',
      'The lever moves up and opens the return paths. In the aircraft, press the toe pedals first.',
    ];
  if (held && lock > 0.001)
    return [
      Math.max(l, r) < 0.005 ? 'Feet off · pressure held' : 'Wheel pressure held',
      'Compare the lines above and below the valve. Toe pressure drops while the valve retains pressure at the main wheels.',
    ];
  if (view === 'park' || lock > 0.01) {
    if (lock < 0.001)
      return [
        'Parking brake released',
        'The upper lever position lets pressure relax when you lift your toes. Blue and amber identify separate circuits.',
      ];
    if (lock < 0.99)
      return [
        'The lever moves the cable',
        'One lever operates two valve passages. The mint bars represent the return paths.',
      ];
    if (Math.max(L, R) < 0.01)
      return [
        'Lock alone creates no pressure',
        'The valve can hold brake pressure. The toe pedals still have to build it.',
      ];
    return [
      'Toe pressure reaches the calipers',
      'Successive pedal strokes build pressure. Each side holds independently when the pedals return.',
    ];
  }
  if (co)
    return [
      'Copilot · ' + (same ? 'brake input' : side + ' brake'),
      'Pressure travels through the resting pilot master cylinder and the parking valve to the corresponding wheel.',
    ];
  if (same)
    return L > 0.005
      ? [
          'Both main brakes applied',
          'Both pedals drive their own circuits. Equal braking adds drag without a differential braking moment.',
        ]
      : [
          'Two independent brake circuits',
          'Either seat can apply either main-wheel disc brake. The blue circuit serves the left wheel and the amber circuit serves the right.',
        ];
  return [
    'Pilot · ' + side + ' brake',
    'The ' +
      side +
      ' toe pedal builds pressure in its own circuit. The brighter line connects the master cylinder to the corresponding caliper.',
  ];
}
function display() {
  const { l, r, L, R, lock, co } = state;
  const [title, caption] = lesson();
  $('state').textContent = title;
  $('caption').textContent = caption;
  $('event').textContent =
    stepIndex >= 0
      ? 'PRESSURE PATH  /  ' + (stepIndex + 1) + ' OF 6'
      : (demo ? 'GUIDED TOUR' : 'MANUAL') + '  /  ' + views[view][0].toUpperCase();
  for (const [input, val, k, v, p] of [
    ['l', 'left', 'L', l, L],
    ['r', 'right', 'R', r, R],
  ]) {
    $(input).value = Math.round(v * 100);
    $(input).style.setProperty('--n', v * 100 + '%');
    $(val).textContent = Math.round(v * 100) + '%';
    $('p' + k).textContent = level(p);
    $('bar' + k).style.width = p * 100 + '%';
  }
  $('seat').textContent = co ? 'Copilot' : 'Pilot';
  $('val').textContent = lock < 0.001 ? 'Release' : lock > 0.999 ? 'Lock' : 'Moving';
  $('why').textContent = {
    system: 'Change seats with Left selected. Watch the line between the two left master cylinders.',
    master: 'Select Pilot and move Left toe. Compare the pushrod and the volume ahead of the piston.',
    disc: 'Move Left toe slowly. Watch the two linings approach opposite faces of the disc.',
    taxi: 'Compare Left, Both and Right. Watch the white fork and the direction of the nosewheel.',
    park: 'Choose Feet off, Lock, then Pump both. Compare the toe sliders with the pressure bars. Then try Release.',
  }[view];
  all('[data-seat]').forEach((b) => on(b, +b.dataset.seat === co));
  all('[data-lock]').forEach((b) => on(b, +b.dataset.lock === (demo ? Math.round(lock) : target)));
  all('[data-toe]').forEach((b) =>
    on(b, +b.dataset.toe === (l > 0.005 ? (r > 0.005 ? 2 : 1) : r > 0.005 ? 3 : 0)),
  );
  $('time').value = t;
  $('time').style.setProperty('--n', (100 * t) / 28 + '%');
  $('clock').innerHTML = demo ? t.toFixed(1).padStart(4, '0') + ' s<span> / 28 s</span>' : 'Live';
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
  pumping = null;
  stepIndex = -1;
  highlight();
  choose(null);
  t = clamp(value, 0, 28);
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
function manual() {
  if (demo) target = Math.round(state.lock);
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
const percent = (v) => Math.round(v * 100) + '%';
// Parts that can be operated in the 3D view. The fields are explained in kit/hands.js.
function grips() {
  const press = (change) => {
    manual();
    pumping = null;
    Object.assign(state, change);
    manualStep(state, 0, target);
    display();
  };
  const toe = (views, node, label, seat, key, at) => ({
    views,
    node,
    at,
    label,
    format: percent,
    get: () => (state.co === seat ? state[key] : 0),
    pose: (v) => ({ ...state, co: seat, [key]: v }),
    set: (v) => press({ co: seat, [key]: v }),
  });
  const park = (views, node, at) => ({
    views,
    node,
    at,
    label: 'Parking brake',
    stops: [0, 1],
    format: (v) => (v < 0.5 ? 'Released' : 'Locked'),
    get: () => state.lock,
    pose: (v) => ({ ...state, lock: v }),
    set: (v, done) => {
      manual();
      pumping = null;
      target = v;
      if (!done) state.lock = v;
      display();
    },
  });
  const hold = (side, key) => ({
    views: ['taxi'],
    node: 'Taxi_main_' + side,
    label: (key === 'l' ? 'Left' : 'Right') + ' main wheel brake',
    push: true,
    range: [0, 0.9],
    format: (v) => (v ? 'Braking' : ''),
    get: () => state[key],
    pose: (v) => ({ ...state, [key]: v }),
    set: (v) => press({ [key]: v }),
  });
  return [
    toe(['system'], 'pilot_toe_L', 'Pilot, left toe', 0, 'l'),
    toe(['system'], 'pilot_toe_R', 'Pilot, right toe', 0, 'r'),
    toe(['system'], 'copilot_toe_L', 'Copilot, left toe', 1, 'l'),
    toe(['system'], 'copilot_toe_R', 'Copilot, right toe', 1, 'r'),
    toe(['master'], 'Toe_plate', 'Left toe pedal', 0, 'l', [-25, -35, 191]),
    { ...toe(['disc'], 'Piston_and_pressure_plate', 'Brake piston', 0, 'l'), range: [0, 0.42] },
    park(['system'], 'Parking_index', [0, -13, 60]),
    park(['park'], 'Park_lever', [99, -65, 89]),
    hold('L', 'l'),
    hold('R', 'r'),
  ];
}
function bind() {
  $('trace').onclick = () => trace(stepIndex === 5 ? -1 : stepIndex + 1);
  $('back').onclick = () => trace(Math.max(0, stepIndex - 1));
  $('endTrace').onclick = () => trace(-1);

  all('[data-view]').forEach(
    (b) =>
      (b.onclick = () => {
        manual();
        setView(b.dataset.view);
        if (stepIndex >= 0) {
          choose(null);
          highlight();
        }
        display();
      }),
  );
  function input(fn) {
    manual();
    pumping = null;
    fn();
    manualStep(state, 0, target);
    display();
  }
  all('[data-seat]').forEach((b) => (b.onclick = () => input(() => (state.co = +b.dataset.seat))));
  all('[data-toe]').forEach(
    (b) =>
      (b.onclick = () =>
        input(() => {
          const n = +b.dataset.toe;
          state.l = n === 1 || n === 2 ? 0.9 : 0;
          state.r = n === 2 || n === 3 ? 0.9 : 0;
        })),
  );
  all('[data-lock]').forEach((b) => (b.onclick = () => input(() => (target = +b.dataset.lock))));
  for (const k of ['l', 'r']) $(k).oninput = (e) => input(() => (state[k] = +e.target.value / 100));
  $('pump').onclick = () => {
    manual();
    pumping = { start: clock, peak: target ? Math.min(1, Math.max(state.L, state.R) + 0.5) : 0.95 };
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
  if (!document.hidden && !$('guide').open) {
    if (playing) {
      if (demo) {
        t = (t + dt) % program.duration;
        clock = t;
        state = sample(program, t);
        if (view !== phase(t)) setView(phase(t));
      } else {
        clock += dt;
        if (pumping) {
          const age = clock - pumping.start;
          state.l = state.r = pumping.peak * clamp(Math.min(age, 1.4 - age) * 2.3);
          if (age >= 1.4) pumping = null;
        }
        manualStep(state, dt, target);
      }
      dirty = true;
    }
    if (orbit.enableDamping) orbit.update();
    if (dirty) {
      apply(state, clock);
      const pressure = rates(state);
      for (const { mesh, owner, base } of coloured) {
        const x = pressure[owner.userData.route];
        mesh.material.color.copy(base).multiplyScalar(0.16 + 0.84 * x);
        if (!selected && stepIndex < 0) {
          mesh.material.emissive.copy(base);
          mesh.material.emissiveIntensity = 0.012 + 0.94 * x;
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
  apply = motion(root, program);
  root.traverse((o) => {
    if (o.userData.layer) objects.push(o);
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !owner.userData.layer) owner = owner.parent;
    if (!owner) return;
    o.material = finish(o.material.clone());
    if (owner.userData.route) coloured.push({ mesh: o, owner, base: o.material.color.clone() });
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
    view: () => view,
    labels: () => labels,
    selected: () => selected,
    current: () => state,
    apply: (s) => apply(s, clock),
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
