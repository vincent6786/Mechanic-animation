import { bench,portGas,bankGas } from '../../integrated/charge.js'
const shaft=bench('air')
let chamber,bank
const supplied=()=>rates(state,clock).main > .001
shaft.button.onclick=()=>{if(supplied()){shaft.restart(); manual()}}
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { attach, finish, isSoftware, studio, Streams } from '../../kit/index.js';
import binary from '../assets/DA40-Induction.glb';
import program from '../assets/motion.json';
import { motion, sample, clamp, phase, rates, around } from './control.js';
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
const routes = [],
  hot = new T.Color(0xff8c18),
  shade = new T.Color();
let flow;
// How each kind of flow is drawn. See kit/flow.js.
const breeze = { type: 'air', color: 0x2fb4ff, core: 0xe4f7ff, grow: 0.2, lines: 7, reach: 21 },
  warm = { type: 'air', color: 0xff8f22, core: 0xffe9c4, grow: 0.36, lines: 6, reach: 15 },
  smoke = { type: 'air', color: 0x9aa7b4, core: 0xffffff, grow: 0.6, lines: 6, reach: 18 },
  feed = { type: 'liquid', color: 0x2fe0b6, core: 0xe9fff9, grow: 0.8 },
  mist = { type: 'spray', color: 0x48e8c0, core: 0xffffff, count: 90, drop: 0.55, spread: 5, period: 0.55 },
  charge = { type: 'spray', color: 0x7fdcff, core: 0xffffff, count: 120, drop: 0.36, spread: 3, period: 1 };
// Several paths cross the filter, each with few lines.
const sheet = { ...breeze, lines: 3, reach: 12 };
const style = (kind, key) =>
  key.startsWith('Mist')
    ? mist
    : key.startsWith('Outside')
    ? sheet
    : ({ fuel: feed, charge, exhaust: smoke, bay: warm }[kind] ?? breeze);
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
    const color = ['lever', 'cable', 'sleeve', 'flange'].includes(role)
      ? 'var(--amber)'
      : ['inlet', 'filter', 'venturi', 'intake', 'plenum'].includes(role)
        ? 'var(--blue)'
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
  $('advance').hidden = !['engine', 'port'].includes(view);
  $('advance').textContent = view === 'engine' ? 'Next intake →' : 'Next stroke →';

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
let target = null;
function routeStep() {
  const { block, alt } = state;
  return [
    [
      ['inlet'],
      'Outside air enters below the cowl',
      'The lower intake duct leads to the filter housing. Blue streamlines trace this normal source.',
    ],
    [
      ['filter', 'block'],
      'The paper filter screens the air',
      'Try Blocked. Air cannot pass through the normal inlet in this example. Select Open to see the other route.',
    ],
    [
      ['lever', 'cable'],
      'The lever moves the cable',
      'Select Open or Closed. The cable connects the cockpit control to the arm on the rotating valve body.',
    ],
    [
      ['sleeve', 'flange'],
      alt > 0.85 ? 'Six openings line up' : 'The rotary valve',
      alt > 0.85
        ? 'Warm air enters downstream of the filter. This air comes from the engine bay and is unfiltered.'
        : 'The holes in the two layers are offset when closed. Open alternate air and watch the sleeve turn.',
    ],
    [
      ['venturi'],
      'Both sources share the servo',
      'Air speeds up inside the venturi. The fuel servo uses the pressure difference to meter fuel for the nozzles.',
    ],
    [
      ['throttle'],
      'The throttle controls the opening',
      'Move the throttle slider. Air passes around the butterfly on its way to the common plenum. Switch to Engine to see the four runners.',
    ],
  ][stepIndex];
}
function highlight() {
  const targets = stepIndex >= 0 ? routeStep()[0] : [];
  document.body.classList.toggle('tracing', stepIndex >= 0);
  $('trace').hidden = view !== 'system';
  $('trace').textContent = stepIndex < 0 ? 'Trace air →' : stepIndex === 5 ? 'Finish ✓' : 'Next →';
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
const strokes = ['Intake', 'Compression', 'Power', 'Exhaust'];
function lesson() {
  if (!shaft.state.speed) return ['Shaft stopped',supplied()?'Supply restored. Restart model represents a separate starter input.':'No combustion. The piston, valves and mechanical drive have stopped. Restore the supply, then restart the model.'];
  if(!supplied())return ['Coasting','No new fuel-air charge enters. A trapped charge can complete its cycle as the shaft slows.'];
  if (stepIndex >= 0) return routeStep().slice(1);
  const { alt, block } = state,
    f = rates(state, clock);
  if (view === 'valve') {
    if (alt < 0.01)
      return [
        'Ports offset · alternate air closed',
        'The body and flange holes are offset. ' +
          (block === 1
            ? 'With the filter blocked, neither path is available. Manifold pressure falls and the engine loses power.'
            : 'Air enters through the filtered passage.'),
      ];
    if (alt < 0.99)
      return [
        'The cable turns the valve',
        'The cockpit lever moves a Bowden cable. Its operating arm rotates the inner valve body to align the six inlet holes.',
      ];
    return [
      'Six ports admit engine-bay air',
      'Warm, unfiltered air enters through the aligned openings downstream of the normal air filter.',
    ];
  }
  if (f.main < 0.001)
    return [
      'Normal inlet blocked',
      'The blocked filter cuts off the normal supply. Try Open to see the bypass. After a full stop, use Restart model to turn the shaft.',
    ];
  if (view === 'servo')
    return [
      'Both routes use the same throttle',
      'The servo senses airflow at the venturi. Turning the butterfly changes the opening. Fuel enters at the cylinder intake ports.',
    ];
  if (view === 'engine')
    return [
      'Four runners share one plenum',
      'Each runner brightens on intake in the sequence 1 → 3 → 2 → 4. Blue draws in, violet compresses, orange expands and gray leaves.',
    ];
  if(view==='port' && f.stroke===2 && !shaft.cycle(clock+2,supplied()).lit)
    return ['Expansion without combustion','Air was unavailable at intake closure. New air enters on the next intake stroke.'];
  if (view === 'port')
    return [
      [
        'Intake · cylinder 1',
        'The piston moves away from the head. Air picks up fuel in the port and the mixture enters through the open valve.',
      ],
      [
        'Compression · cylinder 1',
        'Both valves close. The piston moves back toward the cylinder head and compresses the charge.',
      ],
      [
        'Power · cylinder 1',
        'After ignition, expanding gas drives the piston away from the head. Both valves remain closed.',
      ],
      [
        'Exhaust · cylinder 1',
        'The exhaust valve opens. The piston pushes spent gas out through the lower port. Fuel continues to enter the intake port.',
      ],
    ][f.stroke];
  if (alt > 0.99 && block > 0.99)
    return [
      'Airflow resumes around the blockage',
      'The filter remains blocked. Amber streamlines follow the new path from the engine bay through the fuel servo toward the cylinders.',
    ];
  if (alt > 0.01)
    return [
      'Two paths to the same engine',
      'With the filter clear, the model shows both flow paths available. Only the normal route filters the air.',
    ];
  if (block > 0.01)
    return [
      'The normal air supply narrows',
      'An obstruction limits the air crossing the filter. The alternate ports are still closed.',
    ];
  return [
    'Normal induction · filtered air',
    'Follow the blue air from the lower cowl inlet through the paper filter, then through the servo toward the engine.',
  ];
}
function display() {
  const { alt, block, throttle } = state,
    flow = rates(state, clock);
  if (!shaft.state.speed)flow.main=0;
  const status = alt === 0 ? 'Closed' : alt === 1 ? 'Open' : 'Moving';
  const filter = block === 0 ? 'Clear' : block === 1 ? 'Blocked' : 'Restricted';
  const source =
    flow.main < 0.001
      ? 'None'
      : flow.bay < 0.001
        ? 'Filtered'
        : flow.outside < 0.001
          ? 'Engine bay'
          : 'Both paths';
  const [title, caption] = lesson();
  $('viewname').textContent = views[view][0].toUpperCase();
  if (view === 'engine') $('viewname').textContent = shaft.state.speed ? 'INTAKE · NO. ' + flow.active : 'SHAFT STOPPED';
  $('state').textContent = title;
  $('caption').textContent = caption;
  $('event').textContent =
    stepIndex >= 0
      ? 'AIR PATH  /  ' + (stepIndex + 1) + ' OF 6'
      : (demo ? 'GUIDED TOUR' : 'MANUAL') + '  /  ' + views[view][0].toUpperCase();
  $('temp').textContent = filter;
  $('bypass').textContent = status;
  $('air').value = Math.round(throttle * 100);
  $('air').style.setProperty('--n', throttle * 100 + '%');
  $('airValue').textContent = throttle < 0.33 ? 'Low' : throttle < 0.7 ? 'Mid' : 'High';
  $('heat').textContent =
    flow.main < 0.001 ? 'None' : flow.main < 0.36 ? 'Low' : flow.main < 0.68 ? 'Moderate' : 'High';
  $('path').textContent = source;
  $('indicator').style.width = 100 * flow.main + '%';
  $('verdict').textContent =
    view === 'port'
      ? strokes[flow.stroke] + ' stroke'
      : view === 'engine'
        ? 'Intake stroke · No. ' + flow.active
        : alt > 0.99
          ? 'Alternate ports open'
          : alt === 0
            ? 'Alternate ports closed'
            : 'Valve moving';
  if(!shaft.state.speed)$('verdict').textContent='Shaft stopped';
  $('why').textContent =
    !shaft.state.speed ? caption : flow.main < 0.001
      ? 'No open supply path. The engine animation is illustrative.'
      : alt > 0.01
        ? 'Warm air without a filter. The checklists open it in ice or when manifold pressure falls. For start and take-off it is CLOSED.'
        : block > 0.01
          ? 'Less outside air passes the filter and manifold pressure falls. Ice or dirt does this. Open alternate air.'
          : 'Outside air reaches the servo through the paper element.';
  $('current').textContent = flow.main < 0.001 ? 'No flow' : 'No. ' + flow.active;
  document.documentElement.style.setProperty(
    '--state',
    alt > 0 ? '#ffad57' : flow.main < 0.001 ? '#ff8875' : '#72d6ff',
  );
  all('[data-key]').forEach((b) => on(b, b.dataset.key === filter));
  all('[data-alt]').forEach((b) => on(b, Number(b.dataset.alt) === (target ?? alt)));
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
  target = null;
  stepIndex = -1;
  highlight();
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
  if (demo && state.alt > 0 && state.alt < 1) target = 1;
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
  return [
    {
      views: ['system', 'valve'],
      node: 'Alternate_air_lever',
      at: [0, -21, 122],
      label: 'Alternate air',
      stops: [0, 1],
      format: (v) => (v < 0.5 ? 'Closed' : 'Open'),
      get: () => state.alt,
      pose: (v) => ({ ...state, alt: v }),
      set: (v, done) => {
        manual();
        target = done ? v : null;
        if (!done) state.alt = v;
        display();
      },
    },
    {
      views: ['system', 'servo'],
      node: 'Throttle_butterfly',
      at: [0, -60, 56],
      label: 'Throttle plate',
      format: percent,
      get: () => state.throttle,
      pose: (v) => ({ ...state, throttle: v }),
      set: (v) => {
        manual();
        state.throttle = v;
        display();
      },
    },
    {
      views: ['system'],
      roles: ['filter', 'block'],
      at: [-272, -13, -83],
      label: 'Air filter',
      stops: [0, 0.68, 1],
      format: (v) => (v < 0.3 ? 'Clear' : v < 0.9 ? 'Restricted' : 'Blocked'),
      get: () => state.block,
      pose: () => state,
      set: (v, done) => {
        if (!done) return;
        manual();
        state.block = v;
        display();
      },
    },
    turn(['engine'], 'Crankshaft', 'Crankshaft', [55, 92, 0]),
    turn(['port'], 'Crank_throw', 'Crankshaft', [-81, -34, 0]),
  ];
}
function bind() {
  $('advance').onclick = () => {
    if(!shaft.state.speed)return;
    manual();
    // Stop at the next mid-stroke sample while preserving source and throttle.
    clock = Math.floor(clock + 0.500001) + 0.5;
    if (target !== null) {
      state.alt = target;
      target = null;
    }
    playing = false;
    dirty = true;
    playIcon();
    display();
  };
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
  all('[data-key]').forEach(
    (b) =>
      (b.onclick = () => {
        manual();
        state.block = { Clear: 0, Restricted: 0.68, Blocked: 1 }[b.dataset.key];
        display();
      }),
  );
  all('[data-alt]').forEach(
    (b) =>
      (b.onclick = () => {
        manual();
        target = Number(b.dataset.alt);
        display();
      }),
  );
  $('air').oninput = (e) => {
    manual();
    state.throttle = Number(e.target.value) / 100;
    display();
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
        state = sample(program, t);
        // Tour cuts between running examples. Restoring a feed in Manual never restarts the shaft.
        if(supplied()){if (!shaft.state.speed) shaft.resetCycle();shaft.state.speed=1;clock=t;shaft.state.electric+=dt}
        else clock+=shaft.step(dt,false);
        if (view !== phase(t)) setView(phase(t));
      } else {
        clock += shaft.step(dt,supplied());
        if (target !== null) {
          state.alt += clamp(target - state.alt, -dt * 0.82, dt * 0.82);
          if (Math.abs(target - state.alt) < 0.0001) {
            state.alt = target;
            target = null;
          }
        }
      }
      dirty = true;
    }
    if (orbit.enableDamping) orbit.update();
    if (dirty) {
      const running=!!shaft.state.speed;
      $('advance').disabled=!running;
      const t1=clock+2;
      const charge=shaft.cycle(t1,supplied());
      shaft.show(view==='port',t1,supplied(),demo,charge)
      apply(state, clock);
      const rate = rates(state, clock);
      // A restricted filter passes only a few of the lines.
      flow.update(clock, (kind, key) =>
        kind==='charge' || kind==='exhaust' || !running || !supplied() || kind === 'outside' && state.block > 0.4 && Number(key.split('_')[1]) > 1 ? 0 : rate[kind],
      );
      // Air from the engine bay is warmer, and the mix keeps its colour on the way to the cylinders.
      shade.set(0x36c9ff).lerp(hot, rate.bay / Math.max(0.01, rate.bay + rate.outside));
      for (const { key, kind } of flow.list) {
        if (kind === 'main' || kind.startsWith('runner')) flow.tint(key, shade);
        const { throat } = program.paths[key];
        if (throat) flow.warp(key, state.throttle, (p) => p.setY(around(throat, state.throttle, p.x)));
      }
      if (!selected && stepIndex < 0)
        for (const { mesh, route, base } of routes) {
          const n = running ? rate[route] || 0 : 0;
          mesh.material.color.copy(base).multiplyScalar(0.4 + 0.7 * n);
          mesh.material.emissive.set(0x28b6ee).lerp(hot, rate.bay);
          mesh.material.emissiveIntensity = 0.04 + 0.72 * n;
        }
      if(view==='port') chamber(t1,charge.fuel,charge.lit,running,true,true,charge.air,charge.spark,rate.bay/Math.max(.001,rate.bay+rate.outside),rate.main);
      for(const [index,n] of [1,3,2,4].entries()){
        const local=t1-index;
        const z=n===1?charge:shaft.cycle(local,supplied(),n);
        if(view==='engine')bank[n-1](local,z);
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
  flow = new Streams(root, program, style);
  root.traverse((o) => {
    if (o.userData.layer) objects.push(o);
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !owner.userData.layer) owner = owner.parent;
    if (!owner) return;
    o.material = finish(o.material.clone());
    const role = owner.userData.role;
    const { route } = owner.userData;
    if (route?.startsWith('runner')) routes.push({ mesh: o, route, base: o.material.color.clone() });
    if (role === 'head') o.material.color.multiplyScalar(0.56);
    o.castShadow = o.receiveShadow = role !== 'flow';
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
  chamber=portGas(root);
  bank=bankGas(root);
  // Ghost the barrel walls so the new gas volumes remain visible from below.
  for(const [mesh,info] of meshes) if(/^Cylinder_(Full|Lower)/.test(info.owner.name)){
    mesh.material.transparent=true;mesh.material.opacity=.19;mesh.material.depthWrite=false;
    mesh.castShadow=false;
  }
  bind();
  resize();
  setView(view);
  seek(0, playing);
  if(location.hash==='#port'){
    manual();
    clock=2.5;
    setView('port');
    playing=!reduce;
    $('rate').value='.5';
    playIcon();
  }
  kit.desk.open(); // Resolve the requested view before the first visible pose.
  $('loader').hidden = true;
  step(performance.now());
}
start().catch((e) => {
  console.error(e);
  $('loader').textContent = 'Open the downloaded file in a WebGL 2 browser. ' + e.message;
});
