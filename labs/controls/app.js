import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import binary from './DA40-Flight-Controls.glb';
import { keys, names, colors, ends, path, details, views, camera, marks } from './data.js';
import { driver } from './motion.js';
const $ = (id) => document.getElementById(id),
  all = (q) => [...document.querySelectorAll(q)],
  on = (el, v) => el.setAttribute('aria-pressed', String(v)),
  V = (...p) => new T.Vector3(...p);
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.003, 80),
  stage = $('stage'),
  canvas = $('model');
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
    const stick = (axis === 0 || axis === 1) && /Pitch_gimbal|Control_stick/.test(o.name);
    const carrier = axis === 4 && o.name === 'Elevator';
    let show = true;
    if (view === 0) show = l !== 20;
    if (view === 1) show = rig ? i === axis || stick : [10, 11, 13, 15, 16].includes(l);
    if (view === 2) show = l === 19 || (l === 20 && i === axis);
    if (view === 3) show = (l === 20 && i === axis) || (surf && (i === axis || carrier));
    if (view === 4)
      show = axis === 0 || axis === 3 ? [13, 14, 16].includes(l) : l === 15 || (surf && i !== 0 && i !== 3);
    o.visible = show;
  }
  for (const { mesh, o, base, glow, intensity, opacity, trans, depth } of meshes) {
    const l = parseInt(o.userData.layer),
      i = channel(o),
      mat = mesh.material;
    const ghost = (view === 1 && l !== 20 && l !== 19 && i !== axis) || (view === 3 && l === 16);
    const active = i === axis || (axis === 1 && o.name.startsWith('Control_stick'));
    mat.color.copy(base);
    mat.emissive.copy(glow);
    mat.emissiveIntensity = intensity;
    if (active && l !== 20) {
      mat.color.set(colors[axis]);
      mat.emissive.set(colors[axis]);
      mat.emissiveIntensity = 0.24;
    }
    mat.opacity = ghost ? (l === 16 ? 0.19 : 0.105) : opacity;
    mat.transparent = ghost || trans;
    mat.depthWrite = ghost ? false : depth;
    mat.needsUpdate = true;
  }
  all('#views button').forEach((b, i) => on(b, i === view));
  all('#chapters button').forEach((b, i) => on(b, i === axis));
  all('[data-axis]').forEach((b) => b.closest('.axis').classList.toggle('active', +b.dataset.axis === axis));
  $('scene').textContent = names[axis].toUpperCase() + ' / ' + views[view].toUpperCase();
  $('path').textContent = path[axis];
  $('detail').textContent = details[axis];
  if (reframe) frame();
  dirty = true;
}
const attachments = {};
function attach() {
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
  if (!labels) return;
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
    lines +=
      '<path d="M' +
      xx +
      ' ' +
      by +
      ' L' +
      (xx + (j ? -15 : 15)) +
      ' ' +
      by +
      ' L' +
      x +
      ' ' +
      y +
      '"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="3.4" fill="' +
      colors[axis] +
      '"/>';
  });
  $('lines').innerHTML = lines;
}
function manualMode() {
  playing = false;
  manual = true;
  dirty = true;
}
function select(i, v = view, stop = true) {
  if (stop) manualMode();
  let changed = view !== v || axis !== i;
  axis = i;
  view = v;
  if (changed) arrange();
  dirty = true;
}
function profile() {
  const box = $('profile');
  box.hidden = !(view === 4 || view === 0) || !labels;
  if (box.hidden) return;
  const pitch = state[1] * (state[1] > 0 ? -23 : -16);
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
  $('timeline').value = t;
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
  all('#views button').forEach((b, i) => (b.onclick = () => select(axis, i)));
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
  $('home').onclick = frame;
  $('reset').onclick = () => {
    manualMode();
    state.fill(0);
    t = 0;
  };
  $('guide').onclick = () => $('help').showModal();
  $('play').onclick = () => {
    if (!playing && (manual || t >= 25)) tour(0);
    playing = !playing;
    dirty = true;
  };
  $('timeline').oninput = (e) => {
    playing = false;
    tour(+e.target.value);
  };
  window.onkeydown = (e) => {
    if (e.code === 'Space' && e.target === document.body && !$('help').open) {
      e.preventDefault();
      $('play').click();
    }
  };
  $('tags').onclick = () => {
    labels = !labels;
    on($('tags'), labels);
    dirty = true;
  };
  on($('tags'), labels);
  for (let j = 0; j < 2; j++) {
    let el = document.createElement('button');
    el.id = 'tag' + j;
    el.onclick = () => select(axis, view === 0 ? 1 : view === 1 ? 3 : view === 3 ? 4 : 0);
    $('labels').append(el);
  }
  const ray = new T.Raycaster();
  let down;
  canvas.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    let r = canvas.getBoundingClientRect();
    ray.setFromCamera({ x: (2 * (e.clientX - r.left)) / w - 1, y: 1 - (2 * (e.clientY - r.top)) / h }, cam);
    let hits = [];
    scene.traverseVisible((o) => {
      if (o.isMesh && o.axisIndex >= 0) hits.push(o);
    });
    let hit = ray.intersectObjects(hits, false)[0];
    if (hit) select(hit.object.axisIndex);
  });
}
function loop(now) {
  const dt = last ? Math.min(0.25, (now - last) / 1000) * Number($('rate').value) : 0;
  last = now;
  if (!document.hidden && !$('help').open) {
    if (playing) {
      tour(Math.min(25, t + dt));
      if (t >= 25) playing = false;
    }
    if (manual && state[3] !== state[5]) {
      state[3] += clamp(state[5] - state[3], -dt * 0.32, dt * 0.32);
      dirty = true;
    }
    if (dirty) {
      apply(state);
      renderer.render(scene, cam);
      annotate();
      show();
      dirty = false;
    }
  }
  requestAnimationFrame(loop);
}
async function start() {
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  const gen = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = gen.fromScene(room, 0.03).texture;
  gen.dispose();
  room.dispose();
  scene.environmentIntensity = 0.7;
  for (const [x, y, z, p] of [
    [-3, 6, 4, 2],
    [4, 1, -3, 1.4],
    [1, -3, 2, 0.9],
  ]) {
    const sun = new T.DirectionalLight(0xf4f9ff, p);
    sun.position.set(x, y, z);
    scene.add(sun);
  }
  const g = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength), '');
  scene.add(g.scene);
  apply = driver(g);
  g.scene.traverse((mesh) => {
    if (mesh.userData.layer) objects.push(mesh);
    if (!mesh.isMesh) return;
    let o = mesh;
    while (o && !o.userData.layer) o = o.parent;
    if (!o) return;
    mesh.axisIndex = channel(o);
    const m = (mesh.material = mesh.material.clone());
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
  });
  orbit = new OrbitControls(cam, canvas);
  orbit.minZoom = 0.25;
  orbit.maxZoom = 9;
  orbit.addEventListener('change', () => (dirty = true));
  attach();
  bind();
  resize();
  arrange();
  new ResizeObserver(resize).observe(stage);
  $('loader').hidden = true;
  loop(performance.now());
}
start().catch((e) => {
  console.error(e);
  $('loader').textContent = e.message;
});
