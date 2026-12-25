import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { attach, finish, isSoftware, studio, Streams } from '../../kit/index.js';
import binary from '../assets/DA40-Fuel.glb';
import program from '../assets/motion.json';
import { motion, sample, rates, clamp, phase } from './control.js';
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
  view = 'aircraft',
  labels = true,
  wide = false,
  selected = null,
  dirty = true,
  last = 0;
let demo = true,
  playing = !reduce,
  t = 0,
  clock = 0,
  state = sample(program, 0),
  pausedToRead = false;
const coloured = new Map();
let flow;
// How each kind of flow is drawn. See kit/flow.js.
const amber = { type: 'liquid', color: 0xffa51f, core: 0xfff2c8, grow: 0.8, period: 2 },
  mint = { type: 'liquid', color: 0x2fe0b6, core: 0xe9fff9, grow: 0.8, period: 2 },
  breeze = { type: 'air', color: 0x2f9dff, core: 0xe4f3ff, grow: 0.3, lines: 7, reach: 24, period: 1.4 },
  mist = { type: 'spray', color: 0x48e8c0, core: 0xffffff, count: 90, drop: 0.55, spread: 5, period: 0.55 },
  charge = { type: 'spray', color: 0x7fdcff, core: 0xffffff, count: 120, drop: 0.36, spread: 3, period: 1 };
const style = (kind, key) => {
  if (kind === 'air') return breeze;
  if (kind === 'spray') return mist;
  if (kind === 'charge') return charge;
  const front = [32, 33].includes(parseInt(layerOf.get(key)));
  return { ...(kind === 'out' ? mint : amber), front };
};
const layerOf = new Map();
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
  if (view === 'aircraft' && wide) {
    center = [0, 1, 3.78];
    axis = [0.32, 0.95, 0.75];
    x = 12.35;
    y = 7.5;
  }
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
  if (
    view === 'aircraft' &&
    (o.name.includes('Nose_') || o.name.includes('Nosewheel') || o.name.includes('Cabin_arch'))
  )
    return false;
  if (view === 'supply' && layer === 32) return o.userData.stream || o.name.includes('_pickup');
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
    const color = ['throttle', 'venturi', 'impact', 'airdisc'].includes(key)
      ? 'var(--blue)'
      : ['left', 'right', 'mechanical', 'gascolator', 'boost', 'selector', 'strainer', 'mixture'].includes(
            key,
          )
        ? 'var(--amber)'
        : ['divider', 'spray', 'tip', 'ball', 'metered', 'jet'].includes(key)
          ? 'var(--mint)'
          : '#e1ecf4';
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
  $('wide').hidden = view !== 'aircraft';
  on($('wide'), wide);
  $('viewname').textContent = (view === 'aircraft' && wide ? 'DA40-180' : views[id][0]).toUpperCase();
  all('[data-view]').forEach((b) => on(b, b.dataset.view === id));
  for (const obj of objects) obj.visible = visible(obj);
  buildLabels();
  choose(null);
  frame();
  if (moved) kit.arrive();
}
function slider(el, n) {
  el.value = n;
  el.style.setProperty('--n', n + '%');
}
function lesson() {
  const { tank, pump, mixture } = state;
  if (!tank)
    return [
      'Selector off',
      'Both wing tanks are isolated. The moving fuel markers stop. Airflow and piston motion remain independently driven for inspection.',
    ];
  if (mixture === 0)
    return [
      'Idle cutoff',
      'The mixture plate closes the fuel path. Metered flow stops, the divider closes and the four nozzles stop spraying.',
    ];
  if (view === 'aircraft') {
    const side = tank < 0 ? 'Left' : 'Right';
    if (pump)
      return [
        side + ' tank · boost on',
        'The illuminated band identifies the electric pump. Follow the moving dots from the selected wing into the common supply line.',
      ];
    return [
      side + ' wing tank',
      'Follow the amber dots through the tank outlet screen and selector. Only the selected wing feeds the common line.',
    ];
  }
  if (view === 'supply')
    return pump
      ? [
          'Electric pump on',
          'Fuel passes through the gascolator and the electric pump on its way to the engine-driven pump. The green band shows electrical power.',
        ]
      : [
          'Engine-driven pump',
          'The mechanical pump supplies the servo with pressurized fuel. Flow continues through the supply line with the electric pump off.',
        ];
  if (view === 'lines')
    return [
      'One inlet, four outlets',
      'The flow divider feeds four individual lines. Each ends at a nozzle in a cylinder’s intake port.',
    ];
  if (view === 'port') {
    const stroke = ['Intake', 'Compression', 'Power', 'Exhaust'][Math.floor(clock % 4)];
    return [
      stroke + ' stroke',
      stroke === 'Intake'
        ? 'The intake valve opens and the piston draws in the fuel-air charge. Watch the spray as the valve closes.'
        : 'The intake valve is closed. Fuel still sprays into the port, ready for the next intake stroke.',
    ];
  }
  if (demo && t >= 23)
    return t < 26
      ? [
          'Moving to idle cutoff',
          'The red mixture plate rotates toward closed. Watch the green flow decrease until the divider shuts off.',
        ]
      : [
          'Fuel path restored',
          'The model returns to the left tank and the rich setting for the next tour.',
        ];
  if (!demo)
    return [
      'Air and fuel balance',
      'Change the throttle to move the butterfly and idle linkage. Move the mixture independently to vary metered fuel at the same throttle setting.',
    ];
  if (mixture < 0.999 || (demo && t >= 12))
    return [
      'Leaning at fixed throttle',
      'The mixture plate restricts fuel. Airflow stays steady while metered fuel flow falls.',
    ];
  return [
    'How the servo meters fuel',
    'Opening the throttle increases airflow. The air diaphragm pulls the ball off its seat. Fuel pressure opposes that motion through the linked stem.',
  ];
}
function display() {
  const { tank, pump, throttle, mixture } = state;
  const { air, flow } = rates(state);
  const [title, caption] = lesson();
  $('state').textContent = title;
  $('caption').textContent = caption;
  $('event').textContent =
    (demo ? 'GUIDED TOUR' : 'LIVE MODEL') +
    '  /  ' +
    (view === 'port' ? 'CONTINUOUS INJECTION' : views[view][0].toUpperCase());
  document.documentElement.style.setProperty('--state', flow ? 'var(--mint)' : '#ffa793');
  $('valve').textContent = flow ? 'Open' : 'Closed';
  $('spray').textContent = flow ? 'Continuous' : 'Stopped';
  $('airbar').style.transform = 'scaleX(' + air + ')';
  $('fuelbar').style.transform = 'scaleX(' + flow + ')';
  all('[data-tank]').forEach((b) => on(b, Number(b.dataset.tank) === tank));
  $('boost').setAttribute('aria-checked', String(pump));
  $('boost').querySelector('span').textContent = pump ? 'On' : 'Off';
  slider($('throttle'), 100 * throttle);
  slider($('mixture'), 100 * mixture);
  $('airlevel').textContent = throttle === 0 ? 'Idle' : Math.round(throttle * 100) + '%';
  $('mixlevel').textContent =
    mixture === 0 ? 'Cutoff' : mixture === 1 ? 'Full rich' : Math.round(mixture * 100) + '%';
  $('time').value = t;
  $('time').style.setProperty('--n', (100 * t) / 28 + '%');
  $('clock').innerHTML = demo ? t.toFixed(1).padStart(4, '0') + ' s<span> / 28 s</span>' : 'Live';
  $('chapter').textContent = playing ? views[view][0] : 'Paused';
  $('run').textContent = demo ? 'Guided tour' : 'Live model';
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
  clock = t;
  state = sample(program, t);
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
function edit(k, v) {
  manual();
  state[k] = v;
  display();
}
function zoom(k) {
  camera.zoom = clamp(camera.zoom * k, 0.3, 10);
  camera.updateProjectionMatrix();
  dirty = true;
}
const percent = (v) => Math.round(v * 100) + '%';
// Parts that can be operated in the 3D view. The fields are explained in kit/hands.js.
function grips() {
  // Turning a shaft by hand stops the run and moves the model clock.
  const turn = (views, node, label, at) => ({
    views,
    node,
    at,
    label,
    steps: 96,
    range: () => [clock - 4, clock + 4],
    format: (v) => Math.round((((v * 180) % 720) + 720) % 720) + '°',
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
  const slide = (views, node, key, label, at) => ({
    views,
    node,
    at,
    label,
    format: percent,
    get: () => state[key],
    pose: (v) => ({ ...state, [key]: v }),
    set: (v) => edit(key, v),
  });
  return [
    {
      views: ['supply'],
      node: 'Selector_handle',
      at: [80, 0, 30],
      key: 'tank',
      label: 'Fuel selector',
      range: [-1, 1],
      stops: [-1, 0, 1],
      format: (v) => (v < -0.4 ? 'Left' : v > 0.4 ? 'Right' : 'Off'),
      get: () => state.tank,
      pose: (v) => ({ ...state, tank: v }),
      set: (v) => edit('tank', v),
    },
    {
      views: ['supply'],
      roles: ['boost'],
      at: [0, -1417, 740],
      label: 'Electric fuel pump',
      stops: [0, 1],
      format: (v) => (v > 0.5 ? 'On' : 'Off'),
      get: () => +!!state.pump,
      pose: () => state,
      set: (v, done) => done && edit('pump', v > 0.5),
    },
    slide(['servo'], 'Throttle_plate', 'throttle', 'Throttle plate', [0, -60, 56]),
    slide(['servo'], 'Idle_plate', 'throttle', 'Idle valve, linked to the throttle', [0, -70, -58]),
    slide(['servo'], 'Mixture_plate', 'mixture', 'Mixture plate', [0, -56, 50]),
    turn(['port'], 'Crank_throw', 'Crankshaft', [-81, -34, 0]),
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
  all('[data-tank]').forEach((b) => (b.onclick = () => edit('tank', Number(b.dataset.tank))));
  all('[data-seek]').forEach((b) => {
    const v = Number(b.dataset.seek);
    b.style.left = (v / 28) * 100 + '%';
    b.onclick = () => seek(v, true);
  });
  $('throttle').oninput = (e) => edit('throttle', Number(e.target.value) / 100);
  $('mixture').oninput = (e) => edit('mixture', Number(e.target.value) / 100);
  $('boost').onclick = () => edit('pump', !state.pump);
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
    wide = false;
    seek(0, true);
    setView('aircraft');
  };
  $('time').oninput = (e) => seek(Number(e.target.value));
  $('label').onclick = () => {
    labels = !labels;
    on($('label'), labels);
    choose(null);
  };
  $('wide').onclick = () => {
    manual();
    wide = !wide;
    setView('aircraft');
  };
  $('reset').onclick = () => {
    wide = false;
    seek(0, false);
    setView('aircraft');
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
      } else clock += dt;
      dirty = true;
    }
    if (orbit.enableDamping) orbit.update();
    if (dirty) {
      apply(state, clock, kit.ease);
      for (const [mesh, info] of coloured) {
        const active = info.side === state.tank;
        mesh.material.color.set(active ? 0xd4751d : 0x10616b);
        mesh.material.emissive.set(active ? 0x3d1c05 : 0x00171b);
      }
      const rate = rates(state),
        intake = clock % 4 < 1 ? Math.sin(clock * Math.PI) ** 2 : 0;
      flow.update(clock, (kind) => {
        if (kind === 'air') return rate.air;
        if (kind === 'left') return state.tank === -1 ? rate.flow : 0;
        if (kind === 'right') return state.tank === 1 ? rate.flow : 0;
        return kind === 'charge' ? rate.air * intake : rate.flow;
      });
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
  root.traverse((o) => o.userData.path && layerOf.set(o.userData.path, o.userData.layer));
  flow = new Streams(root, program, style);
  root.traverse((o) => {
    if (o.userData.layer) objects.push(o);
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !owner.userData.layer) owner = owner.parent;
    if (!owner) return;
    o.material = finish(o.material.clone());
    const role = owner.userData.role;
    if (['left', 'right'].includes(role) && ['Tank', 'Fuel'].includes(o.material.name))
      coloured.set(o, { side: role === 'left' ? -1 : 1 });
    if (role === 'airframe') {
      if (o.material.name === 'Shell') o.material.depthWrite = false;
      if (o.material.name === 'Underwing') o.material.color.set(0x436181);
      if (o.material.name === 'Porcelain') o.material.color.set(0x88a5bf);
    }
    if (role === 'engine') o.material.color.multiplyScalar(0.39);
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
    hold: manual,
    handles: grips(),
  });
  bind();
  resize();
  setView(view);
  seek(0, playing);
  $('loader').hidden = true;
  step(performance.now());
}
start().catch((e) => {
  console.error(e);
  $('loader').textContent = 'Open the downloaded file in a WebGL 2 browser. ' + e.message;
});
