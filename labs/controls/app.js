import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { attach as connect, finish, isSoftware, studio } from '../kit/index.js';
import { detail, reading } from '../kit/detail.js';
import { page } from './flapdrive.js';
import { LoadPath } from './loadpath.js';
import binary from './DA40-Flight-Controls.glb';
import { dress } from '../aircraft/web/dress.js';
import { exterior } from '../explorer/exterior.js';
import { standGear } from '../landing/web/airframe.js';
import { keys, names, colors, ends, path, details, views, camera, marks, parts, partOf } from './data.js';
import { driver } from './motion.js';
const $ = (id) => document.getElementById(id),
  all = (q) => [...document.querySelectorAll(q)],
  on = (el, v) => el.setAttribute('aria-pressed', String(v)),
  V = (...p) => new T.Vector3(...p);
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.003, 80),
  stage = $('stage'),
  canvas = $('model');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches,
  cards = Object.fromEntries(Object.entries(parts).map(([k, [title, text]]) => [k, [title, text]])),
  rolePick = new Map();
let kit, software, loadPath, selected, spring, held;
// Names of the five views, as used in the page address.
const viewKeys = ['aircraft', 'path', 'cockpit', 'linkage', 'surface'];
// Axes whose path is shown. The stick moves two at once.
let live = new Set([0]),
  seen = [0, 0, 0, 0, 0, 0];
const state = [0, 0, 0, 0, 0, 0],
  detents = [0, 20 / 42, 1],
  detentNames = ['UP', 'T/O', 'LDG'];
let axis = 0,
  view = 0,
  labels = true,
  dirty = true,
  renderer,
  orbit,
  apply,
  playing = false,
  t = 0,
  last = 0,
  manual = true,
  objects = [],
  meshes = [],
  w,
  h;
const clamp = (x, a = -1, b = 1) => Math.max(a, Math.min(b, x));
function frame() {
  const [center, direction, x, y] = camera(view, axis);
  let size = Math.max((y * h) / Math.max(1, h - 78), (x * h) / (w * 0.89));
  cam.left = (-size * w) / h / 2;
  cam.right = -cam.left;
  cam.top = size / 2;
  cam.bottom = -cam.top;
  cam.zoom = 1;
  cam.updateProjectionMatrix();
  orbit.target.set(...center);
  cam.position.copy(orbit.target).addScaledVector(V(...direction).normalize(), 26);
  orbit.update();
  dirty = true;
}
function resize() {
  w = stage.clientWidth;
  h = stage.clientHeight;
  renderer.setSize(w, h, false);
  frame();
}
function channel(o) {
  let d = o.userData,
    k = d.path || d.channel;
  if (o.name.startsWith('Toe_brake')) k = 'yaw';
  if (o.name === 'Trim_horn') k = 'trim';
  return keys.indexOf(k);
}
function arrange(reframe = true) {
  document.body.style.setProperty('--accent', colors[axis]);
  for (const o of objects) {
    const l = parseInt(o.userData.layer),
      i = channel(o),
      rig = l === 19 || l === 20,
      surf = l === 16;
    const stick = (live.has(0) || live.has(1)) && /Pitch_gimbal|Control_stick/.test(o.name);
    const carrier = live.has(4) && o.name === 'Elevator';
    let show = true;
    if (view === 0) show = l !== 20 && !o.name.startsWith('Spars_ribs');
    if (view === 1) show = rig ? live.has(i) || stick : [10, 11, 13, 15, 16].includes(l);
    // The cabin stays as a faint outline, so the controls do not float.
    if (view === 2) show = l === 19 || l === 17 || l === 18 || (l === 20 && live.has(i));
    if (view === 3) show = (l === 20 && live.has(i)) || (surf && (live.has(i) || carrier));
    if (view === 4)
      show = axis === 0 || axis === 3 ? [13, 14, 16].includes(l) : l === 15 || (surf && i !== 0 && i !== 3);
    o.visible = show;
  }
  for (const { mesh, o, base, glow, intensity, opacity, trans, depth } of meshes) {
    const l = parseInt(o.userData.layer),
      i = channel(o),
      mat = mesh.material;
    const cabin = view === 2 && (l === 17 || l === 18);
    const ghost = (view === 1 && l !== 20 && l !== 19 && !live.has(i)) || (view === 3 && l === 16) || cabin;
    const stick = o.name.startsWith('Control_stick') && (live.has(0) || live.has(1));
    const active = live.has(i) || stick;
    const tone = live.has(i) ? i : axis;
    mat.color.copy(base);
    mat.emissive.copy(glow);
    mat.emissiveIntensity = intensity;
    if (active && l !== 20) {
      mat.color.set(colors[tone]);
      mat.emissive.set(colors[tone]);
      mat.emissiveIntensity = 0.2;
    }
    mat.opacity = ghost ? (l === 16 ? 0.19 : cabin ? 0.14 : 0.105) : opacity;
    mat.transparent = ghost || trans;
    mat.depthWrite = ghost ? false : depth;
    mat.needsUpdate = true;
  }
  all('#views button').forEach((b, i) => on(b, i === view));
  all('#chapters button').forEach((b, i) => on(b, i === axis));
  all('[data-axis]').forEach((b) => b.closest('.axis').classList.toggle('active', +b.dataset.axis === axis));
  $('scene').textContent = names[axis].toUpperCase() + ' / ' + views[view].toUpperCase();
  $('chain').textContent = path[axis];
  $('detail').textContent = details[axis];
  if (reframe) frame();
  dirty = true;
}
const attachments = {};
function anchorLabels() {
  const map = {
    'Left aileron': 'Aileron_L',
    'Right aileron': 'Aileron_R',
    Aileron: 'Aileron_R',
    Elevator: 'Elevator',
    Rudder: 'Rudder',
    'Left flap': 'Flap_L',
    'Right flap': 'Flap_R',
    Flap: 'Flap_R',
    'Trim tab': 'Trim_tab',
    'Tab horn': 'Trim_tab',
    'Pilot stick': 'Control_stick_L',
    'Right stick': 'Control_stick_R',
    'Left pedal': 'Pedal_arm_L_L',
    'Right pedal': 'Pedal_arm_L_R',
    'Flap selector': 'Flap_switch',
    'Rudder horn': 'Rudder_quadrant',
    'Control horn': 'Aileron_horn_R',
  };
  apply(state);
  scene.updateMatrixWorld(true);
  for (const [k, n] of Object.entries(map)) {
    const obj = scene.getObjectByName(n);
    if (obj) attachments[k] = { obj, inverse: obj.matrixWorld.clone().invert() };
  }
}
function project(label, coords) {
  const p = V(...coords),
    ref = attachments[label];
  if (ref) p.applyMatrix4(ref.inverse).applyMatrix4(ref.obj.matrixWorld);
  return p.project(cam);
}
function annotate() {
  $('labels').hidden = !labels;
  $('lines').style.display = labels ? 'block' : 'none';
  $('labels').hidden ||= !!selected;
  if (selected) $('lines').style.display = 'none';
  if ($('labels').hidden) return;
  let lines = '';
  const pair = marks(view, axis)
    .map(([label, ...coords]) => [label, project(label, coords)])
    .sort((a, b) => a[1].x - a[1].y - (b[1].x - b[1].y));
  pair.forEach(([name, p], j) => {
    const el = $('tag' + j);
    el.textContent = name;
    el.hidden = Math.abs(p.x) > 1 || Math.abs(p.y) > 1;
    if (el.hidden) return;
    let x = ((p.x + 1) * w) / 2,
      y = ((1 - p.y) * h) / 2;
    const by = j ? h - 64 : 74,
      left = j ? w - el.offsetWidth - 12 : 12;
    el.style.left = left + 'px';
    el.style.top = by + 'px';
    const xx = j ? left : left + el.offsetWidth;
    const line = `M${xx} ${by} L${xx + (j ? -15 : 15)} ${by} L${x} ${y}`;
    // The dark edge keeps the line readable in front of a part with the same colour.
    lines += `<path class="edge" d="${line}"/><path d="${line}"/><circle cx="${x}" cy="${y}" r="4" fill="${colors[axis]}"/>`;
  });
  $('lines').innerHTML = lines;
}
function manualMode() {
  playing = false;
  manual = true;
  spring = null;
  dirty = true;
}
function select(i, v = view, stop = true) {
  if (stop) manualMode();
  const moved = view !== v,
    changed = moved || axis !== i || live.size > 1;
  if (moved) kit?.cut();
  if (changed && selected) choose(null);
  axis = i;
  view = v;
  live = new Set([i]);
  if (changed) arrange();
  if (moved) kit?.arrive();
  dirty = true;
}
// A control grabbed on the model keeps the camera where it is.
function follow(i, both) {
  const next = both ?? [i];
  if (i === axis && next.length === live.size && next.every((a) => live.has(a))) return;
  axis = i;
  live = new Set(next);
  arrange(false);
}
function choose(role) {
  if (role && !parts[role]) return;
  selected = role;
  $('pick').hidden = !role;
  if (role) {
    manualMode();
    $('partTitle').textContent = parts[role][0];
    $('partText').textContent = parts[role][1];
    const i = parts[role][2];
    if (i !== undefined && !live.has(i)) follow(i);
  }
  kit?.focus(role);
  dirty = true;
}
function profile() {
  const box = $('profile');
  box.hidden = !(view === 4 || view === 0) || !labels || !!selected;
  if (box.hidden) return;
  const pitch = state[1] * (state[1] > 0 ? -18 : -17);
  const a = [
    state[0] * (state[0] > 0 ? -20 : -13),
    pitch,
    -state[2] * (state[2] > 0 ? 26 : 24),
    42 * state[3],
    pitch,
  ][axis];
  const tab = state[4] * (state[4] > 0 ? 12 : 39);
  const titles = ['RIGHT WING', 'ELEVATOR', 'RUDDER · NOSE LEFT', 'FLAP', 'ELEVATOR + TAB'];
  const line = (deg, y, col) =>
    '<g transform="rotate(' +
    deg +
    ' 85 ' +
    y +
    ')"><path d="M85 ' +
    y +
    'h78" stroke="' +
    col +
    '" stroke-width="8" stroke-linecap="round"/><circle cx="85" cy="' +
    y +
    '" r="4" fill="#11253a"/>' +
    (axis === 4
      ? '<path d="M163 60H199" stroke="' +
        colors[4] +
        '" stroke-width="7" stroke-linecap="round" transform="rotate(' +
        tab +
        ' 163 60)"/>'
      : '') +
    '</g>';
  box.innerHTML =
    '<small>' +
    titles[axis] +
    '</small><svg viewBox="0 0 220 128"><path d="M8 60Q11 42 81 54V66Q11 78 8 60" fill="#9fb7cd"/><path d="M85 60H215" stroke="#84a3b5" stroke-dasharray="4 5"/>' +
    line(a, 60, axis === 4 ? colors[1] : colors[axis]) +
    '</svg>';
}
function show() {
  profile();
  const percent = (v) => Math.round(Math.abs(v) * 100) + '%';
  const val = (i, a, b) =>
    Math.abs(state[i]) < 0.005 ? 'Neutral' : (state[i] > 0 ? a : b) + ' ' + percent(state[i]);
  const status = [
    val(0, 'Right', 'Left'),
    val(1, 'Aft', 'Forward'),
    val(2, 'Right', 'Left'),
    '',
    val(4, 'Nose up', 'Nose down'),
  ];
  for (const i of [0, 1, 2, 4]) {
    $('range' + i).value = state[i] * 100;
    $('out' + i).textContent = status[i];
  }
  const flap = state[3],
    target = state[5],
    near = (v) => Math.abs(flap - v) < 0.0001;
  all('#switch button').forEach((el, i) => {
    on(el, target === detents[i]);
    el.classList.toggle(
      'lit',
      near(detents[i]) ||
        (!detents.some(near) &&
          (i === 1 || (i === 0 && flap < detents[1]) || (i === 2 && flap > detents[1]))),
    );
  });
  $('status').textContent = near(target)
    ? detentNames[detents.indexOf(target)]
    : target > flap
      ? 'Extending'
      : 'Retracting';
  let dot = $('stick').firstElementChild;
  dot.style.left = 50 + state[0] * 41 + '%';
  dot.style.top = 50 + state[1] * 41 + '%';
  const words = [
    state[0] > 0 ? 'Right aileron up · left down' : 'Left aileron up · right down',
    state[1] > 0 ? 'Elevator up · nose-up tendency' : 'Elevator down · nose-down tendency',
    state[2] > 0 ? 'Rudder right · nose right' : 'Rudder left · nose left',
    near(0)
      ? 'Both flaps retracted'
      : near(target)
        ? 'Both flaps at ' + $('status').textContent
        : 'Both flaps moving together',
    state[4] > 0 ? 'Tab down · nose-up trim' : 'Tab up · nose-down trim',
  ];
  $('title').textContent =
    axis !== 3 && status[axis] === 'Neutral'
      ? ['Differential ailerons', 'Elevator at neutral', 'Rudder at neutral', '', 'Trim tab aligned'][axis]
      : words[axis];
  $('time').value = t;
  $('play').textContent = playing ? 'Pause' : manual || t >= 25 ? 'Play tour' : 'Resume';
}
function tour(x) {
  manual = false;
  t = x;
  const i = Math.min(4, Math.floor(x / 5)),
    f = x - 5 * i;
  state.fill(0);
  if (i === 3) {
    state[5] = f < 2 ? detents[1] : f < 3.65 ? 1 : 0;
    state[3] =
      f < 2
        ? detents[1] * clamp(f, 0, 1)
        : f < 3.65
          ? detents[1] + (1 - detents[1]) * clamp(f - 2, 0, 1)
          : clamp((5 - f) / 1.35, 0, 1);
  } else state[i] = Math.sin((2 * Math.PI * f) / 5);
  select(i, f < 1.6 ? 1 : f < 3 ? 3 : 4, false);
}
// World point on a part, as the millimetre position on the part that the kit expects.
function markOn(name, where) {
  const o = scene.getObjectByName(name),
    box = new T.Box3().setFromObject(o),
    mid = box.getCenter(V());
  const p = o.worldToLocal(where(box, mid, o));
  return [p.x * 1000, -p.z * 1000, p.y * 1000];
}
// Point on the trailing edge of a surface, a little ahead of it. The edge runs between the hindmost
// points of the two ends. k goes from one end (0) to the other (1).
function edge(o, axis, k) {
  const box = new T.Box3().setFromObject(o),
    span = box.max[axis] - box.min[axis],
    ends = [V(0, 0, -1e9), V(0, 0, -1e9)],
    v = V();
  o.traverse((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      m.localToWorld(v.fromBufferAttribute(p, i));
      const f = (v[axis] - box.min[axis]) / span,
        end = f < 0.04 ? ends[0] : f > 0.96 ? ends[1] : null;
      if (end && v.z > end.z) end.copy(v);
    }
  });
  return ends[0].lerp(ends[1], k).add(V(0, 0, -0.03));
}
function zoom(k) {
  cam.zoom = clamp(cam.zoom * k, 0.25, 9);
  cam.updateProjectionMatrix();
  dirty = true;
}
// Parts that can be operated in the 3D view. The fields are explained in kit/hands.js.
function grips() {
  const percent = (v) => Math.round(Math.abs(v) * 100) + '%',
    say = (v, plus, minus) => (Math.abs(v) < 0.005 ? 'Neutral' : (v > 0 ? plus : minus) + ' ' + percent(v));
  const store = (i, v) => {
    held = true;
    manualMode();
    state[i] = v;
    if (i === 3 || i === 5) state[5] = v;
    follow(i === 5 ? 3 : i);
  };
  // The stick and the surfaces linked to it spring back when let go.
  const release = (list) => {
    held = false;
    spring = { list, from: list.map((i) => state[i]), at: performance.now() };
  };
  const one = (i, node, label, plus, minus, more) => ({
    node,
    label,
    range: [-1, 1],
    get: () => state[i],
    pose: (v) => state.with(i, v),
    format: (v) => say(v, plus, minus),
    set: (v, done) => {
      store(i, v);
      if (done) more?.spring ? release([i]) : (held = false);
    },
    ...more,
  });
  const aft = (box, mid, o) => edge(o, 'x', 0.5),
    top = (box, mid) => V(mid.x, box.max.y - 0.02, mid.z);
  const stick = (node, label) => ({
    views: ['path', 'cockpit'],
    node,
    label,
    at: markOn(node, top),
    roles: ['stick'],
    plane: true,
    range: [
      [-1, 1],
      [-1, 1],
    ],
    get: () => [state[0], state[1]],
    pose: ([r, p]) => state.with(0, r).with(1, p),
    format: ([r, p]) => say(r, 'Right', 'Left') + ' · ' + say(p, 'aft', 'forward'),
    set: ([r, p], done) => {
      held = true;
      manualMode();
      state[0] = r;
      state[1] = p;
      follow(Math.abs(r) >= Math.abs(p) ? 0 : 1, [0, 1]);
      if (done) release([0, 1]);
    },
  });
  const pedal = (node, label, role) =>
    one(2, node, label, 'Right rudder', 'Left rudder', { views: ['path', 'cockpit'], roles: [role], at: markOn(node, (b, m) => V(m.x, m.y, m.z)) });
  const surface = (i, node, label, plus, minus, role, more) =>
    one(i, node, label, plus, minus, { roles: [role], at: markOn(node, aft), ...more });
  return [
    stick('Control_stick_L', 'Control stick'),
    stick('Control_stick_R', 'Right seat stick'),
    pedal('Pedal_arm_L_L', 'Left pedal', 'pedalL'),
    pedal('Pedal_arm_L_R', 'Right pedal', 'pedalR'),
    one(4, 'Pitch_trim_wheel', 'Trim wheel', 'Nose up', 'Nose down', {
      views: ['path', 'cockpit'],
      at: markOn('Pitch_trim_wheel', top),
    }),
    {
      views: ['path', 'cockpit'],
      node: 'Flap_switch',
      label: 'Flap selector',
      key: 'flap',
      stops: detents,
      range: [0, 1],
      get: () => state[5],
      pose: (v) => state.with(5, v),
      format: (v) => detentNames[detents.indexOf(kit.hands.near({ stops: detents }, v))],
      set: (v) => store(5, v),
    },
    surface(0, 'Aileron_L', 'Left aileron', 'Right roll', 'Left roll', 'aileronL', { spring: true }),
    surface(0, 'Aileron_R', 'Right aileron', 'Right roll', 'Left roll', 'aileronR', { spring: true }),
    surface(4, 'Trim_tab', 'Trim tab', 'Nose up', 'Nose down', 'tab'),
    surface(1, 'Elevator', 'Elevator', 'Stick aft', 'Stick forward', 'elevator', {
      spring: true,
      at: markOn('Elevator', (b, m, o) => edge(o, 'x', 0.72)),
    }),
    surface(2, 'Rudder', 'Rudder', 'Right rudder', 'Left rudder', 'rudder', {
      at: markOn('Rudder', (b, m, o) => edge(o, 'y', 0.5)),
    }),
  ];
}
function bind() {
  for (let i = 0; i < 5; i++) {
    const b = document.createElement('button');
    b.style.setProperty('--col', colors[i]);
    b.textContent = names[i];
    b.onclick = () => select(i);
    $('chapters').append(b);
    if (i === 3) {
      $('flap').style.setProperty('--col', colors[i]);
      continue;
    }
    const d = document.createElement('div');
    d.className = 'axis';
    d.style.setProperty('--col', colors[i]);
    d.innerHTML =
      '<div class="row"><button data-axis="' +
      i +
      '">' +
      names[i] +
      '</button><b id="out' +
      i +
      '"></b></div><input id="range' +
      i +
      '" aria-label="' +
      names[i] +
      '" type="range" min="-100" max="100" value="0"><div class="row"><span>' +
      ends[i][0] +
      '</span><span>' +
      ends[i][1] +
      '</span></div>';
    $(i === 4 ? 'trim' : 'axes').append(d);
    const r = $('range' + i);
    r.oninput = () => {
      select(i);
      state[i] = +r.value / 100;
    };
    r.ondblclick = () => {
      select(i);
      state[i] = 0;
    };
  }
  all('[data-axis]').forEach((b) => (b.onclick = () => select(+b.dataset.axis)));
  all('#views button').forEach((b, i) => (b.onclick = () => (choose(null), select(axis, i))));
  all('#switch button').forEach(
    (b, i) =>
      (b.onclick = () => {
        select(3);
        state[5] = detents[i];
      }),
  );
  $('center').onclick = () => {
    manualMode();
    state[0] = state[1] = 0;
  };
  const stick = $('stick');
  function move(e) {
    let r = stick.getBoundingClientRect(),
      x = clamp(((e.clientX - r.left) / r.width - 0.5) / 0.41),
      y = clamp(((e.clientY - r.top) / r.height - 0.5) / 0.41);
    state[0] = x;
    state[1] = y;
    select(Math.abs(x) > Math.abs(y) ? 0 : 1);
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId);
    move(e);
  };
  stick.onpointermove = (e) => {
    if (stick.hasPointerCapture(e.pointerId)) move(e);
  };
  $('home').onclick = () => {
    choose(null);
    kit.home();
  };
  $('out').onclick = () => zoom(0.8);
  $('in').onclick = () => zoom(1.25);
  $('dismiss').onclick = () => choose(null);
  $('reset').onclick = () => {
    manualMode();
    state.fill(0);
    t = 0;
  };
  $('help').onclick = () => $('guide').showModal();
  $('play').onclick = () => {
    choose(null);
    if (!playing && (manual || t >= 25)) tour(0);
    playing = !playing;
    dirty = true;
  };
  $('time').oninput = (e) => {
    choose(null);
    playing = false;
    tour(+e.target.value);
  };
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && selected) choose(null);
    if (e.code === 'Space' && !e.target.closest('button,input,select,a') && !$('guide').open) {
      e.preventDefault();
      $('play').click();
    }
  });
  $('label').onclick = () => {
    labels = !labels;
    on($('label'), labels);
    dirty = true;
  };
  on($('label'), labels);
  for (let j = 0; j < 2; j++) {
    let el = document.createElement('button');
    el.id = 'tag' + j;
    el.onclick = () => select(axis, view === 0 ? 1 : view === 1 ? 3 : view === 3 ? 4 : 0);
    $('labels').append(el);
  }
}
// Draws a state. The flap switch glides between its positions.
function draw(values) {
  const v = values.slice();
  if (values === state && kit) v[5] = kit.ease('flap', state[5]);
  apply(v);
}
// A run of light starts along the path of every control that moved.
function carry() {
  const from = held && /aileron|elevator|rudder|tab/i.test(kit.hands.active?.h.roles ?? '') ? -1 : 1;
  for (let i = 0; i < 5; i++) {
    const d = i === 3 ? state[3] - seen[3] || state[5] - seen[5] : state[i] - seen[i];
    if (Math.abs(d) > 1e-4) loadPath.push(i, Math.sign(d), from);
  }
  seen = state.slice();
}
function loop(now) {
  const real = last ? Math.min(0.25, (now - last) / 1000) : 0,
    dt = real * Number($('rate').value);
  last = now;
  if (!document.hidden && !document.querySelector('dialog[open]')) {
    if (playing) {
      tour(Math.min(25, t + dt));
      if (t >= 25) playing = false;
    }
    if (manual && state[3] !== state[5]) {
      state[3] += clamp(state[5] - state[3], -dt * 0.32, dt * 0.32);
      dirty = true;
    }
    if (spring) {
      const k = reduce ? 1 : Math.min(1, (now - spring.at) / 300),
        left = (1 - k) ** 2 * (1 + 2 * k);
      spring.list.forEach((i, n) => (state[i] = spring.from[n] * left));
      if (k === 1) spring = null;
      dirty = true;
    }
    carry();
    const moving = loadPath.busy;
    if (dirty || moving) {
      draw(state);
      scene.updateMatrixWorld(true);
      loadPath.update(real, {
        shown: (i) => view === 0 || view === 4 || live.has(i),
        xray: view === 0 || view === 4,
        thin: (2.4 * (cam.top - cam.bottom)) / cam.zoom / Math.max(1, h),
        // Close to a surface, a full-width path would hide it.
        wide: view === 4 ? 0.5 : 1,
        still: reduce,
      });
      dirty = false;
      kit.render();
      annotate();
      show();
    }
  }
  requestAnimationFrame(loop);
}
async function start() {
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  software = isSoftware(renderer);
  renderer.setPixelRatio(software ? 1 : Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  studio(renderer, scene);
  for (const [x, y, z, p] of [
    [-3, 6, 4, 1.6],
    [4, 1, -3, 1.3],
    [1, -3, 2, 0.7],
  ]) {
    const sun = new T.DirectionalLight(0xf4f9ff, p);
    sun.position.set(x, y, z);
    scene.add(sun);
  }
  const g = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength), '');
  dress(g);
  exterior(g.scene, {});
  standGear(g.scene);
  scene.add(g.scene);
  apply = driver(g);
  g.scene.traverse((mesh) => {
    if (mesh.userData.layer) objects.push(mesh);
    if (!mesh.isMesh) return;
    let o = mesh;
    while (o && !o.userData.layer) o = o.parent;
    if (!o) return;
    const m = (mesh.material = finish(mesh.material.clone()));
    meshes.push({
      mesh,
      o,
      base: m.color.clone(),
      glow: m.emissive.clone(),
      intensity: m.emissiveIntensity,
      opacity: m.opacity,
      trans: m.transparent,
      depth: m.depthWrite,
    });
    // Only control parts answer the pointer, so a skin never blocks the rod behind it.
    const role = partOf(o.name);
    if (role) rolePick.set(mesh, { owner: o });
  });
  orbit = new OrbitControls(cam, canvas);
  orbit.minZoom = 0.25;
  orbit.maxZoom = 9;
  orbit.addEventListener('change', () => (dirty = true));
  apply(state);
  scene.updateMatrixWorld(true);
  loadPath = new LoadPath(scene, g.scene, colors);
  anchorLabels();
  kit = connect({
    canvas,
    stage,
    renderer,
    scene,
    camera: cam,
    orbit,
    root: g.scene,
    software,
    reduce,
    meshes: rolePick,
    parts: cards,
    role: (o) => partOf(o.name),
    wake: () => (dirty = true),
    view: () => !reading() && viewKeys[view],
    labels: () => labels,
    selected: () => selected,
    current: () => state,
    apply: (s) => {
      draw(s);
      scene.updateMatrixWorld(true);
    },
    choose,
    frame,
    hold: manualMode,
    handles: grips(),
  });
  bind();
  resize();
  arrange();
  new ResizeObserver(resize).observe(stage);
  $('loader').hidden = true;
  loop(performance.now());
}
detail({ ...page, back: () => viewKeys[view], wake: () => (dirty = true) });
start().catch((e) => {
  console.error(e);
  $('loader').textContent = e.message;
});
