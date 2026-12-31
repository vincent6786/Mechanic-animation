import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { attach, finish, isSoftware, studio } from '../../kit/index.js';
import { Run, cableRuns } from './runs.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import binary from '../assets/DA40-Engine-Lab.glb';
import program from '../assets/motion.json';
import { motion, sample, clamp, phase } from './control.js';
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
let renderer, orbit, root, apply, software, kit;
let selected = null,
  pausedToRead = false,
  cables = [],
  flowed = 0;
let w = 0,
  h = 0,
  view = 'engine',
  dirty = true;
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
  if (view === 'starter' && layer === 1) return mkey(o) === 'crank';
  return views[view][5].includes(layer);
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
  lights();
  orbit = new OrbitControls(camera, canvas);
  orbit.minZoom = 0.3;
  orbit.maxZoom = 10;
  orbit.enableDamping = !software && !reduce;
  orbit.dampingFactor = 0.14;
  orbit.addEventListener('change', () => (dirty = true));
  setup();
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
    role: mkey,
    wake: () => (dirty = true),
    view: () => view,
    labels: () => true,
    selected: () => selected,
    current: () => ({ t }),
    apply: (s) => pose(s),
    choose,
    frame,
    hold: () => seek(t),
    handles: grips(),
  });
  bind();
  resize();
  new ResizeObserver(resize).observe(stage);
  $('loader').hidden = true;
  openAt();
  window.addEventListener('hashchange', openAt);
  loop(performance.now());
}
const stops = [0, 4, 6, 8, 11, 14],
  names = ['Prime', 'Relay', 'Engage', 'Crank', 'First fire', 'Running'];
// Names for links, as in DA40-Starting.html#relay. The page around the lab is told what was selected.
const stageLinks = ['prime', 'relay', 'engage', 'crank', 'catch', 'run'],
  caseLinks = ['cold', 'warm', 'flooded', 'nospark', 'nopower'];
let t = 0,
  mode = 0,
  playing = !reduce,
  last = 0,
  current = '',
  fuel = [],
  glows = [];
function setup() {
  for (const [i, d, y, f] of [
    [1, 1, 92, 0],
    [2, -1, 31, 360],
    [3, 1, -90, 180],
    [4, -1, -151, 540],
  ]) {
    const off = i < 3 ? 13 : -13,
      q = -d;
    const path = new T.CatmullRomCurve3(
      [
        [47, -61 + off, 183],
        [86, -61 + off * 1.6, 176],
        [150, y + 8 * q, 142],
        [250, y + 6 * q, 118],
        [330, y + 34 * q, 98],
        [362, y + 72 * q, 62],
        [360, y + 82 * q, 10],
        [362, y + 76 * q, -34],
        [368, y + 66 * q, -46],
        [350, y + 48 * q, -66],
      ].map(([a, b, c]) => V(a * d, c, -b).multiplyScalar(0.001)),
      false,
      'catmullrom',
    );
    // Fuel from the divider to the intake port of this cylinder.
    const line = new Run(path, 0.0055);
    line.set(false, 0xffa02c);
    scene.add(line);
    fuel.push(line);
    const m = new T.Mesh(
      new T.SphereGeometry(1, 24, 16),
      new T.MeshBasicMaterial({
        color: 0xffa11c,
        transparent: true,
        opacity: 0.81,
        depthTest: false,
        toneMapped: false,
      }),
    );
    m.position.set(0.29 * d, 0.04, -y * 0.001);
    m.renderOrder = 99;
    scene.add(m);
    glows.push([m, f, i, d]);
  }
}
// The mechanism time that goes with the animation time.
function mechanism(t) {
  if (t < 4) return 2;
  if (t < 6) return 2.4 + (t - 4) * 0.8;
  if (t < 11) return t - 2;
  return t < 12 ? 9 + 0.25 * (t - 11) : 9.25 + Math.min(1.35, t - 12);
}
// Moves the model for the kit while it finds the path of a grabbed part. key overrides the switch.
function pose({ t: at, key }) {
  const clock = mechanism(at),
    s = sample(program, clock, mode === 4 ? 1 : 0);
  if (key !== undefined) s.key = key;
  apply(s, clock);
}
const turned = () => +!!sample(program, mechanism(t), mode === 4 ? 1 : 0).key;
function choose(role) {
  if (role && !parts[role]) return;
  if (role && !selected) {
    pausedToRead = playing;
    playing = false;
  }
  if (!role && selected && pausedToRead) playing = true;
  selected = role;
  $('pick').hidden = !role;
  if (role) {
    $('partTitle').textContent = parts[role][0];
    $('partText').textContent = parts[role][1];
  }
  const shown = kit?.focus(role);
  if (!shown)
    for (const [mesh, { owner }] of meshes)
      if (role && mkey(owner) === role) mesh.material.emissive.set(0x0db8d6);
  last = performance.now();
  dirty = true;
}
function grips() {
  return [
    {
      views: ['starter'],
      node: 'Key',
      at: [0, 7, 28],
      label: 'Ignition key',
      stops: [0, 1],
      format: (v) => (v > 0.5 ? 'START' : 'Released'),
      get: turned,
      pose: (v) => ({ t, key: v > 0.5 }),
      // START begins the sequence at the relay. Letting the key go jumps to the release.
      set: (v, done) => {
        if (!done || v === turned()) return;
        if (v) seek(4, true);
        else seek(12.2, true);
      },
    },
    {
      views: ['starter', 'mesh'],
      node: 'Starter_pinion',
      at: [0, 8, 13],
      label: 'Starter pinion',
      range: [6, 7.6],
      off: () => mode === 4,
      format: (v) => (v > 7.3 ? 'In mesh' : v < 6.3 ? 'Clear' : 'Sliding'),
      get: () => clamp(t, 6, 7.6),
      pose: (v) => ({ t: v }),
      set: (v) => seek(v),
    },
  ];
}
function seek(value, run = false) {
  t = clamp(value, 0, 22);
  playing = run;
  dirty = true;
  last = performance.now();
}
function tell(view) {
  if (parent !== window) parent.postMessage({ view }, location.origin === 'null' ? '*' : location.origin);
}
function openStage(i) {
  seek(stops[i] + [1, 1, 1.15, 1, 0.24, 1][i]);
}
function openCase(i, run) {
  mode = i;
  $('camera').value = 'auto';
  seek(0, run);
}
function openAt() {
  const name = location.hash.slice(1);
  if (stageLinks.includes(name)) {
    openCase(0, false);
    openStage(stageLinks.indexOf(name));
  } else if (caseLinks.includes(name)) openCase(caseLinks.indexOf(name), !reduce);
}
function index() {
  return stops.filter((x) => x <= t).length - 1;
}
function bind() {
  $('steps').innerHTML = names
    .map((n, i) => '<button><i>0' + (i + 1) + '</i><span>' + n + '</span></button>')
    .join('');
  all('#cases button').forEach(
    (b, i) =>
      (b.onclick = () => {
        openCase(i, true);
        tell(i ? caseLinks[i] : '');
      }),
  );
  all('#steps button').forEach(
    (b, i) =>
      (b.onclick = () => {
        openStage(i);
        // The first stage of a cold start is what the lab opens with. Another example is named instead of its stage.
        tell(mode ? caseLinks[mode] : i ? stageLinks[i] : '');
      }),
  );
  $('data').innerHTML = ['Fuel pump', 'Throttle', 'Mixture', 'Starter', 'Spark', 'Crankshaft', 'Oil pressure']
    .map((x) => '<div>' + x + '<b></b></div>')
    .join('');
  $('time').oninput = (e) => seek(+e.target.value);
  $('play').onclick = () => seek(t >= 22 ? 0 : t, !playing);
  $('prev').onclick = () => seek(stops[Math.max(0, index() - 1)] + 0.02);
  $('next').onclick = () => seek(stops[Math.min(5, index() + 1)] + 0.02);
  $('camera').onchange = () => {
    dirty = true;
    current = '';
  };
  $('home').onclick = () => {
    choose(null);
    kit.home();
  };
  $('dismiss').onclick = () => choose(null);
  window.addEventListener('keydown', (e) => e.key === 'Escape' && choose(null));
  $('info').onclick = () => {
    $('guide').showModal();
    seek(t);
  };
  window.onkeydown = (e) => {
    if (e.code === 'Space' && !$('guide').open && e.target === document.body) {
      e.preventDefault();
      $('play').click();
    }
  };
}
function draw() {
  const k = index(),
    dead = mode === 4,
    wet = mode === 2,
    miss = mode === 3,
    // A flooded engine starts too, with its own lever positions and without priming.
    ok = mode < 3,
    caught = ok && t >= 11,
    cranking = !dead && t >= 8 && t < 11,
    prime = !dead && !wet && t < (mode === 1 ? 1.5 : 3.2),
    pump = !dead && !wet && t < 3.8,
    fire = caught || (cranking && !miss),
    auto = dead
      ? 'starter'
      : t < 4
        ? 'engine'
        : t < 6
          ? 'starter'
          : t < 8
            ? 'mesh'
            : t < 9.3
              ? 'starter'
              : t < 12
                ? 'cut'
                : t < 14 && ok
                  ? 'mesh'
                  : t < 17
                    ? 'train'
                    : 'cut';
  view = $('camera').value === 'auto' ? auto : $('camera').value;
  if (current !== view) {
    const moved = kit && current !== '';
    if (moved) kit.cut();
    current = view;
    for (const o of objects) o.visible = visible(o);
    frame();
    if (moved) kit.arrive();
  }
  const clock = mechanism(t),
    s = sample(program, clock, dead ? 1 : miss ? 2 : 0);
  if (caught) s.theta = 360 + (t - 11) * 235;
  if (!ok && t >= 11)
    Object.assign(s, {
      theta: dead ? 0 : 360,
      spin: dead ? 0 : 360,
      key: false,
      motor: false,
      relay: false,
      mesh: dead ? 0 : clamp(1 - (t - 11) * 2),
    });
  s.noSpark = !fire;
  apply(s, !ok && t >= 11 ? 8.99 : clock);
  for (const line of fuel) {
    line.visible = view === 'engine' && (prime || caught);
    line.advance((t - flowed) * 2);
  }
  for (const cable of cables) cable.update(s, t - flowed);
  flowed = t;
  const active = all('#firing b');
  for (const [m, f, i, d] of glows) {
    const phase = (s.theta + 720 - f) % 720,
      lit = caught && phase < 145;
    m.visible = lit && ['train', 'cut'].includes(view);
    m.scale.set(0.017 + (0.04 * phase) / 145, 0.047, 0.046);
    m.position.x = d * (0.304 - (0.048 * phase) / 145);
    active.find((o) => +o.textContent === i).classList.toggle('lit', lit);
  }
  for (const [m, { owner, glow, power }] of meshes) {
    const role = mkey(owner);
    if (!['fuel', 'motor', 'solenoid', 'pinion', 'magnetos', 'ignition'].includes(role)) continue;
    const bright =
      role === 'fuel'
        ? prime || caught
        : role === 'motor'
          ? s.motor
          : ['solenoid', 'pinion'].includes(role)
            ? s.mesh > 0
            : fire;
    if (selected) continue;
    m.material.emissive.copy(glow);
    m.material.emissiveIntensity = power;
    if (bright) {
      m.material.emissive.set(
        role === 'fuel' ? 0x00aaff : ['magnetos', 'ignition'].includes(role) ? 0x526cda : 0xff8b21,
      );
      m.material.emissiveIntensity = 0.65;
    }
  }
  const limits = 'Starter: at most 10 s, then 20 s to cool.';
  let text = [
    [
      mode === 1 ? 'Warm engine · shorter prime' : 'Fuel reaches the intake ports',
      mode === 1
        ? 'Strobe ON, pump ON, throttle 3 cm. Mixture RICH for 1 to 3 seconds, then LEAN.'
        : 'Strobe ON, pump ON, throttle 3 cm. Mixture RICH for 3 to 5 seconds, then LEAN.',
    ],
    [
      'The starter relay closes',
      (mode === 1
        ? 'Throttle stays at 3 cm. Turn the pump OFF, then START.'
        : 'Set the throttle back to 1 cm. Turn the pump OFF, then START.') +
        ' The relay sends battery power to the starter solenoid. ' +
        limits,
    ],
    [
      'The pinion engages',
      'The solenoid slides the gold pinion into the flywheel ring gear. Motor contacts close after the teeth engage.',
    ],
    [
      'The starter turns the engine',
      'The ring gear turns the crankshaft. Pistons draw in and compress the charge. Engine rotation also drives the magnetos.',
    ],
    [
      t < 12 ? 'The first charge fires' : 'The starter disengages',
      t < 12
        ? 'A spark ignites the charge. Move the mixture rapidly to RICH, then release the key.'
        : 'Release the key. The pinion stays in mesh until you do. Then the solenoid loses power and it withdraws.',
    ],
    [
      'Combustion keeps the crank turning',
      'Set 1,000 RPM. Oil pressure must be green within 15 s. Then switch the alternator ON.',
    ],
  ][k];
  if (wet && k < 2)
    text = [
      [
        'Excess fuel is already present',
        'Flooded start: pump OFF, mixture LEAN, throttle half open. Do not prime.',
      ],
      ['The starter relay closes', 'START with the pump OFF and the mixture LEAN. ' + limits],
    ][k];
  if (wet && k === 3)
    text = [
      'Cranking clears the excess fuel',
      'The mixture is LEAN and the throttle is half open. More air enters until the charge can burn.',
    ];
  if (wet && k === 4 && t < 12)
    text = [
      'The first charge fires',
      'Bring the throttle toward idle. Move the mixture rapidly to RICH, then release the key.',
    ];
  if (dead)
    text =
      t < 4
        ? [
            'No battery supply',
            'The electric pump is silent. Compare this case with No spark, where the starter can still turn.',
          ]
        : [
            'No crank',
            'The switch moves but the relay receives no power. The pinion stays clear, so neither the crankshaft nor the magnetos turn.',
          ];
  if (miss && k === 3)
    text = [
      'Cranking without spark',
      'The crankshaft turns and compresses the charge. Ignition energy is absent in this example, so there is no power stroke.',
    ];
  if (!ok && k >= 4)
    text = [
      'Attempt ended · engine stopped',
      (dead
        ? 'No starter movement occurred. The supply was absent in this example. '
        : 'The crankshaft turned, but neither plug fired in this example. ') +
        limits +
        ' After 6 tries, wait 30 minutes.',
    ];
  const set = (id, v) => {
    if ($(id).textContent !== v) $(id).textContent = v;
  };
  set('title', text[0]);
  set('cap', text[1]);
  set(
    'event',
    '0' + (k + 1) + ' / 06   ·   ' + ['COLD ENGINE', 'WARM ENGINE', 'FLOODED', 'NO SPARK', 'NO POWER'][mode],
  );
  set('viewname', views[view][0].toUpperCase());
  set(
    'hint',
    {
      engine: 'Amber runs show fuel delivery  ·  Drag to orbit',
      mesh: 'Drag the gold pinion to slide it',
      starter: 'Turn the key to START  ·  Blue control, red feed',
      cut: 'Amber pulses mark power strokes',
      train: 'Amber pulses mark power strokes',
    }[view],
  );
  // Throttle positions of the school's start. Idle after the start is set by RPM.
  let throttle = mode === 1 || t < 3.2 ? '3 cm' : '1 cm';
  if (wet) throttle = caught ? 'Toward idle' : 'Half';
  if (k === 5 && ok) throttle = '1,000 RPM';
  const data = [
    pump ? 'On' : 'Off',
    throttle,
    dead ? '—' : prime ? 'Rich · prime' : caught ? 'Rich' : 'Lean',
    s.motor ? 'Powered' : s.mesh > 0 ? 'Shifting' : 'Off',
    fire ? 'Available' : miss && cranking ? 'Missing' : '—',
    caught ? 'Self-driven' : cranking ? 'Cranking' : 'Stopped',
    caught ? (t < 14 ? 'Building' : 'Established') : '—',
  ];
  all('#data b').forEach((b, i) => {
    b.textContent = data[i];
    b.style.color = ['On', 'Powered', 'Available', 'Self-driven', 'Established'].includes(data[i])
      ? '#76ead0'
      : data[i] === 'Missing'
        ? '#ff956a'
        : '';
  });
  all('#cases button').forEach((b, i) => on(b, i === mode));
  all('#steps button').forEach((b, i) => {
    on(b, i === k);
    b.lastChild.textContent =
      !ok && i >= 4 ? (i === 4 ? 'No start' : 'Stopped') : i === 0 && wet ? 'Set up' : names[i];
  });
  set('play', playing ? 'Pause' : t >= 22 ? 'Replay' : 'Play');
  $('time').value = t;
  set('read', t.toFixed(1) + ' s');
  kit.render();
}
function loop(now) {
  if (playing && !document.hidden) {
    t = Math.min(22, t + clamp((now - last) / 1000, 0, 0.3) * Number($('rate').value));
    if (t === 22) playing = false;
    dirty = true;
  }
  last = now;
  orbit.update();
  if (dirty) {
    draw();
    dirty = false;
  }
  requestAnimationFrame(loop);
}
start().catch((e) => {
  $('loader').textContent = e.message;
  console.error(e);
});
