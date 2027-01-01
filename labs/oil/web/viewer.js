import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { attach, finish, isSoftware, studio, Pockets, Streams } from '../../kit/index.js';
import { detail, reading } from '../../kit/detail.js';
import { page } from './trouble.js';
import binary from '../assets/DA40-Oil.glb';
import program from '../assets/motion.json';
import { motion, sample, clamp, phase, rates } from './control.js';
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
  flowTime = 0,
  state = sample(program, 0),
  pausedToRead = false;
const routes = [],
  hot = 0xff5118,
  shade = [new T.Color(), new T.Color()],
  tone = new T.Color();
let flow;
const gears = [];
// How each kind of flow is drawn. See kit/flow.js.
const amber = { type: 'liquid', color: 0xffa02c, core: 0xfff3cf, grow: 0.7 },
  mint = { type: 'liquid', color: 0x35dcb4, core: 0xe8fff8, grow: 0.7 },
  drops = { type: 'spray', color: 0x35dcb4, core: 0xf0fffb, count: 22, drop: 0.85, spread: 1, speed: 0.75 },
  breeze = { type: 'air', color: 0x2fb4ff, core: 0xe4f7ff, grow: 0.2, lines: 5, reach: 21 };
const style = (kind, key) =>
  key.endsWith('_pockets') ? { type: 'none' } : key.startsWith('Case_drain') ? drops : kind === 'air' ? breeze : kind === 'drain' ? mint : amber;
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
    const color =
      role === 'air'
        ? 'var(--blue)'
        : ['sump', 'return', 'relief'].includes(role)
          ? 'var(--mint)'
          : ['core', 'gallery', 'bypass', 'wax', 'valves', 'screen'].includes(role)
            ? 'var(--amber)'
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
  // A snapshot of the circuit must never cover the new close-up's labels.
  if (moved) kit.cut({ fade: false });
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
function routeStep() {
  const { w, block } = state;
  const route = block || w < 0.04 ? ['bypass'] : w < 0.99 ? ['bypass', 'core', 'fins'] : ['core', 'fins'];
  return [
    [
      ['sump'],
      'Oil collects in the wet sump',
      'This reservoir sits below the engine. Oil returning from the bearings and rocker boxes collects here for another trip around the circuit.',
    ],
    [
      ['screen'],
      'The suction screen catches debris',
      'Follow the line from the sump to the pump. The coarse screen catches larger particles before oil enters the gears.',
    ],
    [
      ['pump'],
      'The pump moves the oil',
      'The gears carry oil around their outer edges. Follow the discharge up to the junction where the route divides.',
    ],
    [
      route,
      ...(block
        ? [
            'The bypass carries the flow',
            'The cooler oil path is blocked. Pressure across the restriction pushes the bypass open so oil can continue to the filter.',
          ]
        : w < 0.04
          ? [
              'Cold oil can take the shortcut',
              'The bypass is open. Change the oil state to Hot to see the route move through the cooler, then change it back.',
            ]
          : w < 0.99
            ? [
                'Two parallel paths',
                'The bypass is partly open. Oil through the cooler and oil through the shortcut come back together upstream of the filter.',
              ]
            : [
                'Oil crosses the cooler',
                'The seated Vernatherm closes the bypass. Oil gives up heat through the plates and fins before continuing to the filter.',
              ]),
    ],
    [
      ['filter'],
      'Both routes lead to the filter',
      'The pressure-side filter catches smaller particles before the oil enters the engine galleries.',
    ],
    [
      ['relief'],
      'Excess oil can return to the sump',
      'The relief valve regulates oil pressure. Excess oil returns along the green branch. Cold, thick oil opens the valve more.',
    ],
    [
      ['gallery', 'journal', 'cam', 'valves'],
      'The galleries divide the flow',
      'Parallel passages feed the crankshaft and cam bearings and the valve train. The hollow pushrods carry oil to the rockers.',
    ],
    [
      ['return', 'sump'],
      'Gravity brings oil back',
      'Follow the green oil from the rocker boxes and crankcase back into the sump. The engine-driven pump keeps the loop going.',
    ],
  ][stepIndex];
}
function highlight() {
  const targets = stepIndex >= 0 ? routeStep()[0] : [];
  document.body.classList.toggle('tracing', stepIndex >= 0);
  $('trace').hidden = view !== 'system';
  $('trace').textContent = stepIndex < 0 ? 'Trace oil →' : stepIndex === 7 ? 'Finish ✓' : 'Next →';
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
function lesson() {
  if (stepIndex >= 0) return routeStep().slice(1);

  const { w, a, block } = state;
  if (view === 'pump')
    return [
      'How the gears move oil',
      'Teeth separate at the bottom, drawing oil in. Oil travels around each gear in pockets. The teeth mesh at the top, forcing oil out.',
    ];
  if (view === 'engine')
    return [
      'Oil reaches the moving parts',
      'Galleries feed the crankshaft and cam bearings. Oil flows through tappets and hollow pushrods to the rockers, then drains by gravity.',
    ];
  if (block)
    return [
      'The cooler route is blocked',
      'Pressure across the restriction can push the bypass open. Oil still reaches the filter and bearings, but the cooler can no longer carry heat away.',
    ];
  if (view === 'valve') {
    if (w < 0.04)
      return [
        'Cold oil takes the shortcut',
        'The Vernatherm is retracted. The short passage is open, so oil can bypass the cooler and continue to the filter.',
      ];
    if (w < 0.99)
      return [
        'The Vernatherm extends',
        'As the oil warms, the thermostatic element lengthens. Its tapered tip approaches the seat, reducing flow through the bypass.',
      ];
    return [
      'The bypass closes',
      'The cone is seated. Oil must now pass through the external cooler on its way to the filter.',
    ];
  }
  if (view === 'core') {
    if (w < 0.04)
      return [
        'The bypass is open',
        'Cold oil can take the shorter route. Select Hot to send oil through the cooler, then use the airflow slider to compare heat transfer.',
      ];
    if (a < 0.5)
      return [
        'Less air carries away less heat',
        'Oil still travels through the core. With less air crossing the fins, the outlet oil stays warmer. The bypass responds to oil temperature.',
      ];
    if (demo && t >= 19)
      return [
        'Cooling airflow recovers',
        'With more air passing through the fins, more heat leaves the oil. The two fluids stay separated by metal walls.',
      ];
    return [
      'How the cooler transfers heat',
      'Oil flows left to right inside flat channels. Air crosses between them, picking up heat through the metal. The air streams turn from blue to orange as they warm.',
    ];
  }
  if (demo && t >= 25)
    return [
      'Gravity closes the loop',
      'Oil drains back to the wet sump. The pressure relief valve can also return excess oil directly to the sump to regulate pressure.',
    ];
  if (!demo)
    return [
      'Two paths, one filter',
      'Pump output goes through the cooler or its bypass. The paths rejoin before filtration. Follow the amber supply to the bearings and the green return to the sump.',
    ];
  return [
    'Start at the wet sump',
    'Follow the amber markers left through the suction screen to the engine-driven pump. The green paths carry oil back to the sump.',
  ];
}
function display() {
  const { w, a, block } = state,
    flow = rates(state);
  const temp = w < 0.04 ? 'Cold' : w < 0.99 ? 'Warming' : 'Hot';
  const status = block ? 'Open' : temp === 'Cold' ? 'Open' : temp === 'Hot' ? 'Seated' : 'Partial';
  const air = a < 0.33 ? 'Low' : a < 0.72 ? 'Medium' : 'High';
  const heat =
    flow.exchange < 0.01
      ? 'Minimal'
      : flow.exchange < 0.33
        ? 'Low'
        : flow.exchange < 0.72
          ? 'Moderate'
          : 'High';
  const [title, caption] = state.stopped ?
    ['Shaft stopped','The engine-driven pump and crankshaft are stationary. The airflow control represents an independent airstream through the cooler.'] : lesson();
  $('shaft').textContent=state.stopped?'Run shaft':'Stop shaft';
  $('trace').disabled=!!state.stopped;
  $('viewname').textContent = views[view][0].toUpperCase();
  $('state').textContent = title;
  $('caption').textContent = caption;
  $('event').textContent =
    stepIndex >= 0
      ? 'FOLLOW THE OIL  /  ' + (stepIndex + 1) + ' OF 8'
      : (demo ? 'GUIDED TOUR' : 'MANUAL') + '  /  ' + views[view][0].toUpperCase();
  $('temp').textContent = temp;
  $('bypass').textContent = status;
  $('air').value = Math.round(a * 100);
  $('air').style.setProperty('--n', a * 100 + '%');
  $('airValue').textContent = air;
  $('heat').textContent = heat;
  $('path').textContent = block ? 'Blocked' : w < 0.04 ? 'Bypass' : w < 0.99 ? 'Both' : 'Cooler';
  $('block').checked = block;
  $('why').textContent = block
    ? 'The bypass carries oil around the blocked core.'
    : w < 0.04
      ? 'The open shortcut lets cold oil reach the filter without passing through the core.'
      : w < 0.99
        ? 'Both routes carry oil as the bypass narrows.'
        : a < 0.5
          ? 'The oil route is unchanged. Less airflow reduces heat removal.'
          : 'The seated valve directs oil through the cooler.';
  $('indicator').style.width = flow.exchange * 100 + '%';
  $('verdict').textContent = block
    ? 'Cooler flow blocked'
    : w < 0.04
      ? 'Bypass open'
      : w < 0.99
        ? 'Flow dividing'
        : 'Cooler in circuit';
  document.documentElement.style.setProperty('--state', block ? '#ffa387' : 'var(--mint)');
  all('[data-key]').forEach((b) => on(b, b.dataset.key === temp));
  if(state.stopped){
    $('verdict').textContent='No pump delivery';
    $('path').textContent='No flow';
    $('why').textContent='A warm valve can stay seated after the pump stops. Oil retained in passages and residual drainage are simplified.';
    $('heat').textContent='No circulation';
  }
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
  stepIndex = -1;
  highlight();
  choose(null);
  t = clamp(value, 0, 28);
  demo = true;
  playing = run;
  clock = flowTime = t;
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
  return [
    turn(['pump'], '53_left_gear', 'Drive gear', [0, -58, 64]),
    turn(['engine'], 'Crankshaft', 'Crankshaft', [55, 92, 0]),
    {
      views: ['valve'],
      node: 'Cone',
      at: [20, -39, 0],
      label: 'Thermal element, moved by oil temperature',
      format: (v) => (v < 0.2 ? 'Cold oil' : v < 0.8 ? 'Warming' : 'Hot oil'),
      get: () => state.w,
      pose: (v) => ({ ...state, w: v }),
      set: (v) => {
        manual();
        state = { ...state, w: v };
        display();
      },
    },
  ];
}
function bind() {
  $('trace').onclick = () => trace(stepIndex === 7 ? -1 : stepIndex + 1);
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
        state = { ...state, w: { Cold: 0, Warming: 0.53, Hot: 1 }[b.dataset.key] };
        if (stepIndex >= 0) {
          choose(null);
          highlight();
        }
        display();
      }),
  );
  $('air').oninput = (e) => {
    manual();
    state = { ...state, a: Number(e.target.value) / 100 };
    display();
  };
  $('block').onchange = (e) => {
    manual();
    state = { ...state, block: e.target.checked };
    if (stepIndex >= 0) {
      choose(null);
      highlight();
    }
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
  $('shaft').onclick=()=>{
    manual();
    stepIndex=-1;
    state={...state,stopped:!state.stopped};
    highlight();
    display();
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
      } else if(!state.stopped) clock += dt;
      flowTime=demo?clock:flowTime+dt;
      dirty = true;
    }
    if (orbit.enableDamping) orbit.update();
    if (dirty) {
      apply(state, clock);
      const rate = rates(state);
      flow.update(flowTime, (kind,key)=>state.stopped && kind!=='air' ? 0 : key==='Relief_return'?rate.relief:rate[kind]);
      for (const g of gears){g.mesh.visible=!state.stopped;g.update();}
      for (const { mesh, route, base } of routes) {
        mesh.material.color.copy(base).multiplyScalar(0.11 + 0.89 * (state.stopped && route!=='air'?0:rate[route] ?? 1));
        if (!selected && stepIndex < 0) mesh.material.emissiveIntensity = 0.18 * (state.stopped && route!=='air'?0:rate[route] ?? 1);
      }
      // Oil gives its heat to the cooling air on the way through the core.
      for (const { key, kind, points } of flow.list) {
        const air = kind === 'air';
        if (!air && !key.startsWith('55')) continue;
        [points[0], points.at(-1)].forEach((p, i) => {
          const u = clamp((air ? p.z * -2.5 : p.x * 1.9) + 0.5);
          shade[i]
            .set(air ? 0x41c5ff : 0xffe07a)
            .lerp(tone.set(hot), air ? u * rate.exchange : state.w * (1 - u * rate.exchange));
        });
        flow.tint(key, ...shade);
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
  flow = new Streams(root, program, style);
  // The pump in the circuit is the detailed pump at 0.52 scale.
  for (const [layer, k] of [[51, 0.52], [53, 1]])
    for (const [side, turn, phase] of [['left', 1, 0], ['right', -1, Math.PI / 12]])
      gears.push(
        new Pockets(root.getObjectByName(layer + '_' + side + '_gear'), {
          teeth: 12, tip: 95 * k, root: 65.6 * k, depth: 53 * k, phase, from: 180, to: 0, turn,
        }),
      );
  root.traverse((o) => {
    if (o.userData.layer) objects.push(o);
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !owner.userData.layer) owner = owner.parent;
    if (!owner) return;
    o.material = finish(o.material.clone());
    const role = owner.userData.role;
    const { route } = owner.userData;
    if (route) routes.push({ mesh: o, route, base: o.material.color.clone() });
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
  // Mount procedural fills after registering selectable hardware and its materials.
  apply = motion(root, program);
  for(const [mesh,info] of meshes) if(/^Cylinder_(Full|Lower)/.test(info.owner.name)){
    mesh.material.transparent=true;
    mesh.material.opacity=.19;
    mesh.material.depthWrite=false;
    mesh.castShadow=false;
  }
  bind();
  resize();
  const requested = location.hash.slice(1);
  if (requested !== 'system' && Object.hasOwn(views, requested)) {
    demo = false;
    setView(requested);
    display();
  } else {
    setView(view);
    seek(0, playing);
  }
  $('loader').hidden = true;
  step(performance.now());
}
detail({ ...page, back: () => view, wake: () => (dirty = true) });
start().catch((e) => {
  console.error(e);
  $('loader').textContent = 'Open the downloaded file in a WebGL 2 browser. ' + e.message;
});
