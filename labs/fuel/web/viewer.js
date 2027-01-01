import { bench,portGas,bankGas } from '../../integrated/charge.js'
const shaft=bench('fuel')
let chamber,bank
const supplied=()=>fuelled(state) && state.mixture > 0
shaft.button.onclick=()=>{if(supplied()){shaft.restart(); manual()}}
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { attach, finish, isSoftware, studio, Streams } from '../../kit/index.js';
import { detail, reading } from '../../kit/detail.js';
import { page } from './feed.js';
import binary from '../assets/DA40-Fuel.glb';
import program from '../assets/motion.json';
import { motion, sample, rates, benchRates, clamp, phase, fuelled, feeds, valveAngle } from './control.js';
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
  mist = { type: 'spray', color: 0x48e8c0, core: 0xffffff, count: 150, drop: 0.42, spread: 3.2, period: 0.55 },
  haze = { type: 'spray', color: 0x9af2da, core: 0xffffff, count: 340, drop: 0.46, spread: 6, period: 5 },
  charge = { type: 'spray', color: 0x7fdcff, core: 0xffffff, count: 120, drop: 0.36, spread: 3, period: 1 },
  water = { type: 'spray', color: 0x6fc4ff, core: 0xffffff, count: 60, drop: 1.7, spread: 1.1, period: 0.6 },
  tankFuel = { ...water, color: 0xffa51f, core: 0xfff2c8 },
  // Air through a bench tank vent: a narrow bundle, small enough for the valve.
  sip = { type: 'air', color: 0x2f9dff, core: 0xe4f3ff, grow: 0.75, lines: 5, reach: 9, period: 1 };
// Supply bench: the stretches from the selector to the engine, in the order they run dry.
// prettier-ignore
const supplyOrder = { feed: 0, gas: 1, approach: 1, pumpin: 2, pump: 3, bypass: 3, pumpout: 4, mid: 4,
  chamber: 5, out: 6, meter: 6, toservo: 6 };
const stretches = 7;
const bowls = { Bench_gascolator_fuel: 1, Bench_boost_fill: 3, Bench_pump_fill: 5, Bench_meter_fill: 6 };
const drains = ['drain', 'drainL', 'drainR'];
// Translucent bench materials: clear pipe walls, fuel and water that show the parts inside.
const seeThrough = { 'Bench glass': 0.2, 'Bench fuel': 0.75, 'Bench bowl fuel': 0.34, 'Bench tank fuel': 0.55, Water: 0.62 };
let dry = 0,
  seen = 0;
const drainUntil = {};
// A glass below each bench drain takes the sample: height of its foot below the drain, height and radius.
const glassOf = { drain: [0.137, 0.07, 0.03], drainL: [0.091, 0.05, 0.022], drainR: [0.091, 0.05, 0.022] };
const samples = {};
let bowlWater = 1, // what is left of the water in the gascolator bowl
  bowl;
const style = (kind, key) => {
  if (key.startsWith('Bench_drain')) return /drain[LR]/.test(key) ? tankFuel : water;
  if (key.startsWith('Bench_vent')) return sip;
  if (key === 'Port_mist') return haze;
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
    // The bench labels sit above and below the parts, so it needs no side columns.
    (x * h) / (w * (narrow ? 0.885 : view === 'supply' ? 0.92 : 0.743)),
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
  // dx moves a label of side 0 sideways, as a share of the stage width.
  for (const [key, side, py, dx = 0] of layout[view]) {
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
            links[key] || key,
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
      dx,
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
  for (const { button, path, pt, key, side, py, dx, pos, node } of marks) {
    const p = pos.clone();
    if (node) p.applyMatrix4(node.matrixWorld);
    p.project(camera);
    const x = ((p.x + 1) * w) / 2,
      y = ((1 - p.y) * h) / 2;
    const pad = h < 300 ? 32 : 42;
    const ty = pad + py * (h - 2 * pad);
    const hide = x < 5 || x > w - 5 || y < 10 || y > h - 10 || (compact && !small[view].includes(key));
    button.hidden = hide;
    path.style.display = pt.style.display = hide ? 'none' : 'block';
    if (hide) continue;
    const tw = button.offsetWidth,
      edge = w < 600 ? 5 : 18;
    // Side -1 and 1 are the two label columns. Side 0 sits straight above or below its part.
    const left =
      side < 0 ? edge : side > 0 ? w - edge - tw : clamp(x + (compact ? 0 : dx * w) - tw / 2, 4, w - tw - 4);
    let by = ty;
    if (compact) by = small[view].indexOf(key) % 2 ? h - pad - 11 : pad + 12;
    button.style.left = left + 'px';
    button.style.top = by - button.offsetHeight * 0.5 + 'px';
    if (!side) {
      path.setAttribute('d', 'M' + (left + tw / 2) + ' ' + (by + (by > y ? -10 : 10)) + ' L' + x + ' ' + y);
      pt.setAttribute('cx', x);
      pt.setAttribute('cy', y);
      continue;
    }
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
  $('advance').hidden = view!=='port';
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
  if (!shaft.state.speed && state.pump && supplied()) return ['Electric pump · shaft stopped','Fuel can reach the intake port. There is no piston suction, combustion or mechanical pump motion. Restart model is a separate drive input.'];
  if (!shaft.state.speed) return ['Shaft stopped',supplied()?'Supply restored. Restart model represents a separate starter input.':'No combustion. The piston, valves and mechanical drive have stopped. Restore the supply, then restart the model.'];
  if(!supplied())return ['Coasting','No new fuel-air charge enters. A trapped charge can complete its cycle as the shaft slows.'];
  const { tank, pump, mixture } = state;
  if (!tank)
    return [
      'Selector off',
      view === 'supply'
        ? 'The core connects neither tank. The lines run dry from the selector to the engine. The mechanical pump stops with the shaft.'
        : 'Both wing tanks are isolated, so fuel flow stops. A running engine would stop from fuel starvation.',
    ];
  if (!fuelled(state))
    return [
      'Selected tank empty',
      'No fuel leaves this tank. The lines run dry and the drive coasts to rest. Select the other tank.',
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
        side + ' tank · electric pump on',
        'The lit band marks the electric pump. Follow the fuel from the selected wing into the common line.',
      ];
    return [
      side + ' wing tank',
      'Follow the amber fuel through the outlet screen and selector. Only the selected wing feeds the engine.',
    ];
  }
  if (view === 'supply')
    return pump
      ? [
          'Electric pump on',
          'The motor turns the pumping element. It pushes fuel through to the engine-driven pump. The bypass stays closed.',
        ]
      : [
          'Engine-driven pump',
          'The electric pump is off, so the bypass is open. The engine-driven pump draws fuel through it.',
        ];
  if (view === 'lines')
    return [
      'One inlet, four outlets',
      'The flow divider feeds four individual lines. Each ends at a nozzle in a cylinder’s intake port.',
    ];
  if (view === 'port') {
    const retained=shaft.cycle(clock,supplied());
    if(!retained.fuel && clock%4>=1)return ['No trapped fuel','Delivery resumed after intake closure. This cylinder must take a fresh charge before it can fire.'];
    const stroke = ['Intake', 'Compression', 'Power', 'Exhaust'][Math.floor(clock % 4)];
    return [
      stroke + ' stroke',
      stroke === 'Intake'
        ? 'The intake valve is open. Air carries the spray and the waiting mist into the cylinder.'
        : stroke==='Compression'?'Both valves close. The violet charge compresses. Spark starts the burn before top dead center.':
          stroke==='Power'?'Hot orange gas expands against the piston. The fuel nozzle still sprays into the intake port.':
          'The piston pushes spent gas through the open exhaust valve. Fresh fuel waits in the intake port.',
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
  const { air, flow } = benchRates(state, shaft.state.speed);
  const [title, caption] = (view === 'supply' && sampleText()) || lesson();
  $('state').textContent = title;
  $('caption').textContent = caption;
  $('event').textContent =
    (demo ? 'GUIDED TOUR' : 'LIVE MODEL') +
    '  /  ' +
    (view === 'port' ? 'CONTINUOUS INJECTION' : views[view][0].toUpperCase());
  document.documentElement.style.setProperty('--state', flow ? 'var(--mint)' : '#ffa793');
  $('valve').textContent = flow ? 'Open' : 'Closed';
  $('spray').textContent = flow ? (shaft.state.speed ? 'Continuous' : 'Priming') : 'Stopped';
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
  shaft.reset();if(!supplied())shaft.state.speed=0;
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
// The bench selector handle stops at left (220 degrees), right (140) and OFF (0).
function turnValve(v) {
  edit('tank', v === 220 ? -1 : v === 140 ? 1 : 0);
}
// A drain stays open until its glass is full and then closes by itself.
function openDrain(key, open) {
  edit(key, open);
  drainUntil[key] = open ? performance.now() + 3400 : 0;
  if (open) Object.assign(samples[key], { water: 0, fuel: 0 });
}
function addGlasses() {
  const material = (name) => {
    let found;
    root.traverse((o) => o.isMesh && o.material.name === name && (found = o.material));
    return found;
  };
  const o = root.getObjectByName('Bench_gascolator_water');
  bowl = { o, base: new T.Box3().setFromObject(o).min.y, y: o.position.y, scale: o.scale.y };
  for (const [key, [drop, height, radius]] of Object.entries(glassOf)) {
    const tap = root.getObjectByName({ drain: 'Bench_drain', drainL: 'Bench_tankdrain_L', drainR: 'Bench_tankdrain_R' }[key]),
      group = new T.Group(),
      glass = new T.Group();
    const add = (geometry, name) => {
      const o = new T.Mesh(geometry, material(name));
      glass.add(o);
      return o;
    };
    // Columns of liquid with a height of 1, standing on the bottom. pour() scales them.
    const column = (name) => add(new T.CylinderGeometry(radius * 0.93, radius * 0.93, 1, 32).translate(0, 0.5, 0), name);
    add(new T.CylinderGeometry(radius, radius, height, 32, 1, true).translate(0, height / 2, 0), 'Bench glass');
    add(new T.TorusGeometry(radius, radius * 0.05, 8, 40).rotateX(Math.PI / 2).translate(0, height, 0), 'Nickel');
    add(new T.CylinderGeometry(radius * 1.12, radius * 1.12, radius * 0.16, 32).translate(0, -radius * 0.08, 0), 'Nickel');
    samples[key] = { glass, height, water: 0, fuel: 0, until: 0, parts: [column('Water'), column('Bench tank fuel')] };
    group.name = 'Bench_sample_' + key;
    group.userData = { layer: tap.userData.layer, role: tap.userData.role };
    group.position.copy(tap.getWorldPosition(new T.Vector3()));
    group.position.y -= drop;
    glass.visible = false;
    group.add(glass);
    root.add(group);
  }
}
// What the glass shows, as long as it is on the bench.
function sampleText() {
  const key = drains.find((k) => samples[k]?.glass.visible);
  if (!key) return null;
  if (samples[key].water > 0.04)
    return ['Water in the sample', 'Water is heavier than fuel, so it lies at the bottom of the glass. Drain again until the sample is clean.'];
  if (!samples[key].fuel) return ['No fuel at this drain', 'The tank or the line above the drain is empty.'];
  return ['Clean sample', 'Only fuel, no water and no dirt. Take a sample at all three drains: left tank, right tank and gascolator.'];
}
// Fills the glasses. Water is heavier than fuel: it leaves the bowl first and stays at the bottom of the glass.
function pour(real, now) {
  let busy = false;
  for (const key of drains) {
    const s = samples[key],
      open = benchFlow(key) > 0;
    if (open) {
      const wetSample = key === 'drain' && bowlWater > 0,
        more = Math.min(reduce ? 1 : real / 2.6, 0.82 - s.water - s.fuel);
      s[wetSample ? 'water' : 'fuel'] += more;
      if (wetSample) bowlWater = Math.max(0, bowlWater - more / 0.3);
      s.until = now + 4500;
      flow.byKey.get('Bench_' + key + '_0').u.color.value.set(wetSample ? water.color : tankFuel.color);
      flow.byKey.get('Bench_' + key + '_1').u.color.value.set(wetSample ? water.color : tankFuel.color);
    }
    const shown = open || now < s.until;
    busy ||= open || shown !== s.glass.visible;
    s.glass.visible = shown;
    if (!shown) continue;
    const [low, high] = s.parts;
    for (const [o, from, size] of [
      [low, 0, s.water],
      [high, s.water, s.fuel],
    ]) {
      o.visible = size > 0.005;
      o.scale.y = Math.max(size, 0.001) * s.height;
      o.position.y = from * s.height;
    }
  }
  // The rest in the bowl sinks with each sample.
  const { o, base, y, scale } = bowl;
  o.visible = bowlWater > 0.02;
  o.scale.y = scale * Math.max(bowlWater, 0.02);
  o.position.y = base - bowlWater * (base - y);
  return busy;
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
      clock = v; shaft.resetCycle();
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
      node: 'Bench_selector_handle',
      at: [104, -48, 0],
      key: 'valve',
      label: 'Fuel selector',
      range: [0, 220],
      steps: 22,
      stops: [220, 140, 0],
      format: (v) => (v > 180 ? 'Left' : v > 70 ? 'Right' : 'Off'),
      get: () => valveAngle(state),
      pose: (v) => ({ ...state, valve: v }),
      set: turnValve,
    },
    ...[
      ['drain', 'Bench_drain', [0, -24, -16], 'Gascolator drain'],
      ['drainL', 'Bench_tankdrain_L', [0, -15, -9], 'Left tank drain'],
      ['drainR', 'Bench_tankdrain_R', [0, -15, -9], 'Right tank drain'],
    ].map(([key, node, at, label]) => ({
      views: ['supply'],
      node,
      at,
      label,
      stops: [0, 1],
      format: (v) => (v > 0.5 ? 'Open' : 'Closed'),
      get: () => +!!state[key],
      pose: (v) => ({ ...state, [key]: v > 0.5 }),
      set: (v, done) => done && openDrain(key, v > 0.5),
    })),
    ...[
      ['left', 'emptyL', -215, 'Left tank'],
      ['right', 'emptyR', 215, 'Right tank'],
    ].map(([role, key, z, label]) => ({
      views: ['supply'],
      roles: [role],
      at: [-772, -9004, 900 + z],
      label,
      stops: [0, 1],
      format: (v) => (v > 0.5 ? 'Empty' : 'Has fuel'),
      get: () => +!!state[key],
      pose: () => state,
      set: (v, done) => done && edit(key, v > 0.5),
    })),
    {
      views: ['supply'],
      roles: ['boost'],
      at: [188, -8982, 1018],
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
  $('advance').onclick=()=>{
    if(!shaft.state.speed)return;
    manual();clock=Math.floor(clock+.500001)+.5; playing=false;
    dirty=true;playIcon();display();
  };
  $('wide').onclick = () => {
    manual();
    wide = !wide;
    setView('aircraft');
  };
  $('reset').onclick = () => {
    wide = false;
    bowlWater = 1;
    for (const key of drains) samples[key].until = 0;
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
// Runs dry one stretch after another in about two seconds. Fuel comes back at once.
function starve(real) {
  const target = fuelled(state) ? 0 : 1;
  if (dry === target) return false;
  dry = target && !reduce && view === 'supply' ? Math.min(1, dry + real / 2) : target;
  return true;
}
const wet = (stretch) => dry <= (stretch + 0.5) / stretches;
// Strength of the fuel in one stretch of the bench.
function benchFlow(name) {
  // An empty tank gives nothing at its drain.
  if (name.startsWith('drainL')) return state.drainL && !state.emptyL ? 1 : 0;
  if (name.startsWith('drainR')) return state.drainR && !state.emptyR ? 1 : 0;
  if (name.startsWith('drain')) return state.drain && (bowlWater > 0 || wet(1)) ? 1 : 0;
  if (name.startsWith('vent')) {
    const side = name.endsWith('L') ? -1 : 1;
    return feeds(state, side) ? rates(state).flow : 0;
  }
  const fuel = rates({ ...state, tank: 1, emptyR: false }).flow;
  if (name.endsWith('left')) return state.tank === -1 && !state.emptyL ? fuel : 0;
  if (name.endsWith('right')) return state.tank === 1 && !state.emptyR ? fuel : 0;
  if ((name === 'pump' && !state.pump) || (name === 'bypass' && state.pump)) return 0;
  return wet(supplyOrder[name]) ? fuel : 0;
}
// Standing fuel stays visible without flow, until its stretch runs dry.
function benchFills() {
  for (const [name, stretch] of Object.entries({ ...supplyOrder, ...bowls })) {
    const node = root.getObjectByName(name in bowls ? name : 'Bench_fill_' + name);
    if (node) node.visible = wet(stretch);
  }
  root.getObjectByName('Bench_selector_passage').visible = fuelled(state);
  root.getObjectByName('Bench_fill_left').visible = !state.emptyL;
  root.getObjectByName('Bench_fill_right').visible = !state.emptyR;
}
// The spray cone is bent toward the intake valve while air streams past the nozzle.
const cones = [];
function bendSpray(open) {
  if (!cones.length)
    for (let j = 0; j < 4; j++) {
      const path = flow.byKey.get('Mist_' + j).u.path.value;
      cones.push([path, path.map((p) => p.clone())]);
    }
  for (const [path, rest] of cones)
    path.forEach((p, i) => {
      const t = i / (path.length - 1);
      p.copy(rest[i]);
      p.x += open * 0.055 * t * t;
      p.y += open * 0.008 * t * t;
    });
}
// Mist builds up behind the closed valve, then the next intake stroke carries it in.
function waiting() {
  const p = ((clock % 4) + 4) % 4;
  return p < 1 ? Math.max(0, 1 - p / 0.7) : 0.2 + (0.8 * (p - 1)) / 3;
}
function step(now) {
  const real = seen ? Math.min(0.1, (now - seen) / 1000) : 0;
  seen = now;
  const dt = last ? clamp((now - last) / 1000, 0, 0.33) * Number($('rate').value) : 0;
  last = now;
  if (!document.hidden && !document.querySelector('dialog[open]')) {
    if (playing) {
      if (demo) {
        t = (t + dt) % program.duration;
        state = sample(program, t);
        // Tour cuts between running examples. Restoring a feed in Manual never restarts the shaft.
        if(supplied()){if (!shaft.state.speed) shaft.resetCycle();shaft.state.speed=1;clock=t;shaft.state.electric+=dt}
        else clock+=shaft.step(dt,false);
        if (view !== phase(t)) setView(phase(t));
      } else clock += shaft.step(dt,supplied());
      dirty = true;
    }
    if(playing && state.pump)shaft.state.rotor+=dt;
    if (orbit.enableDamping) orbit.update();
    if (starve(real)) dirty = true;
    for (const key of drains)
      if (state[key] && drainUntil[key] && now > drainUntil[key]) {
        state[key] = false;
        drainUntil[key] = 0;
        dirty = true;
      }
    if (pour(real, now)) dirty = true;
    if (dirty) {
      const running=!!shaft.state.speed;
      $('advance').disabled=!running;
      const t1=clock;
      const charge=shaft.cycle(t1,supplied());
      shaft.show(view==='port',t1,supplied(),demo,charge)
      const rate = benchRates(state,running);
      apply({...state,delivery:rate.flow,meterTime:shaft.state.electric,rotorAngle:-7*shaft.state.rotor}, clock, kit.ease);
      for (const [mesh, info] of coloured) {
        const active = info.side === state.tank;
        mesh.material.color.set(active ? 0xd4751d : 0x10616b);
        mesh.material.emissive.set(active ? 0x3d1c05 : 0x00171b);
      }
      const intake = running && ((clock%4)+4)%4 < 1 ? Math.sin(clock * Math.PI) ** 2 : 0;
      if (view === 'supply') benchFills();
      bendSpray(intake);
      flow.update(shaft.state.electric, (kind, key) => {
        if(key.startsWith('Bench_drain'))return benchFlow(key.slice(6));
        if(!running && !rate.flow)return 0;
        if(kind==='charge')return 0;
        if(!supplied()&&kind!=='air')return 0;
        if (key.startsWith('Bench_')) return benchFlow(key.slice(6));
        if (key === 'Port_mist') return rate.flow ? (running ? waiting() : 0.4) : 0;
        if (kind === 'air') return rate.air;
        if (kind === 'left') return state.tank === -1 ? rate.flow : 0;
        if (kind === 'right') return state.tank === 1 ? rate.flow : 0;
        return rate.flow;
      });
      if(view==='port')chamber(t1,charge.fuel,charge.lit,running,true,true,charge.air,charge.spark,0,rate.air)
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
  addGlasses();
  root.traverse((o) => {
    if (o.userData.layer) objects.push(o);
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !owner.userData.layer) owner = owner.parent;
    if (!owner) return;
    o.material = finish(o.material.clone());
    const role = owner.userData.role,
      opacity = seeThrough[o.material.name];
    if (opacity) Object.assign(o.material, { transparent: true, opacity, depthWrite: false });
    if (['left', 'right'].includes(role) && ['Tank', 'Fuel'].includes(o.material.name))
      coloured.set(o, { side: role === 'left' ? -1 : 1 });
    if (role === 'airframe') {
      if (o.material.name === 'Shell') o.material.depthWrite = false;
      if (o.material.name === 'Underwing') o.material.color.set(0x436181);
      if (o.material.name === 'Porcelain') o.material.color.set(0x88a5bf);
    }
    if (role === 'engine') o.material.color.multiplyScalar(0.39);
    o.castShadow = o.receiveShadow = owner.userData.role !== 'flow' && !opacity;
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
    apply: (s) => apply(s, s.clock ?? clock),
    choose,
    frame,
    hold: manual,
    handles: grips(),
  });
  chamber=portGas(root);
  bind();
  resize();
  setView(view);
  seek(0, playing);
  if(location.hash==='#port'){
    manual();
    clock=.5;
    setView('port');
    playing=!reduce;
    $('rate').value='.5';
    playIcon();
  }
  kit.desk.open(); // Resolve the requested view before the first visible pose.
  $('loader').hidden = true;
  step(performance.now());
}
detail({ ...page, back: () => view, wake: () => (dirty = true) });
start().catch((e) => {
  console.error(e);
  $('loader').textContent = 'Open the downloaded file in a WebGL 2 browser. ' + e.message;
});
