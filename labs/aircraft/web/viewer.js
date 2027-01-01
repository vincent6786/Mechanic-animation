import {installGear} from '../../landing/web/airframe.js';
import {limit as casterLimit} from '../../landing/web/physics.js';
import {install} from '../../propeller/web/install.js';
let setPitch;
import {engineGas} from '../../integrated/charge.js'
let cylinders=[]
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import bytes from '../assets/DA40-180.glb';
import curves from '../assets/channels.json';
import { attach, finish, isSoftware, studio, Look, Streams } from '../../kit/index.js';
import { parts as engineCatalog } from '../../web/engine.js';
import { rig, controlTime, timeOf, SECONDS } from './motion.js';
import { dress } from './dress.js';
import { placed, reshape } from './proportions.js';
import { exterior } from '../../explorer/exterior.js';
import { forwardPair } from '../../explorer/airpaths.js';
import { lessonAir } from './lesson-air.js';
let fitExterior;
import {
  views,
  cameras,
  presets,
  choices,
  colored,
  sections,
  controls,
  notes,
  partText,
  labels,
  chapters,
} from './data.js';
import { icon } from './icons.js';

const $ = (id) => document.getElementById(id),
  $$ = (selector) => Array.from(document.querySelectorAll(selector));
const V = (...xyz) => new T.Vector3(...xyz),
  clamp = T.MathUtils.clamp;
const canvas = $('model'),
  stage = $('viewport');
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(29, 1, 0.006, 140);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const filters = { cutaway: 'rig', engine: 'cut', gear: 'bare' };
let renderer, orbit, root, model, software, kit, w, h;
let flapGoal = null; // the flap motor runs on toward this position
let mode = 'exterior',
  tab = 'flight',
  preset = 'perspective',
  focus = null,
  picked = null,
  shown = false,
  mark = false,
  redraw = true;
let playing = !reduce,
  manual = false,
  motor = false,
  rolling = false,
  time = 0,
  last = 0;
const objects = [],
  meshData = new Map(),
  pickable = [],
  pins = [],
  updates = [],
  floor = new T.Group(),
  catalog = new Map(); // part key → { title, text, category }
const parts = {};
// The cabin and cooling pages reuse this viewer. They define window.thermalLesson before this script.
const lesson = typeof window.thermalLesson === 'function';
const ray = new T.Raycaster();
const isColor = (key) => ['roll', 'pitch', 'yaw', 'trim', 'flaps'].includes(key);
function setIcon(el, key) {
  el.innerHTML = icon(key);
}
function active(el, b) {
  el.setAttribute('aria-pressed', String(Boolean(b)));
}
function make(type, parent, cls, content) {
  const el = document.createElement(type);
  if (cls) el.className = cls;
  if (content) el.textContent = content;
  parent.append(el);
  return el;
}
function button(parent, cls, text, fn, title = text) {
  const b = make('button', parent, cls, text);
  b.onclick = fn;
  b.title = title;
  b.setAttribute('aria-label', title);
  return b;
}
function prepare() {
  // The studio panels are costly to prepare on a processor, and the lessons draw their own picture there.
  if (!(lesson && software)) studio(renderer, scene, 0.62);
  function light(c, p, x, y, z) {
    const l = new T.DirectionalLight(c, p);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  }
  const sun = light(0xfff2e0, 1.55, -5, 11, -5);
  light(0xc3e5ff, 0.5, 6, 2, -7);
  light(0xd7eeff, 1.1, 3, 5, 8);
  light(0xc5def3, 0.35, -1, -5, 1);
  sun.target.position.set(0, 1, 3.8);
  scene.add(sun.target);
  sun.castShadow = !software;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { near: 1, far: 32, left: -7, right: 7, top: 7, bottom: -7 });
  sun.shadow.normalBias = 0.004;
  sun.shadow.bias = -0.00024;
  // A small, soft ground contact beneath each tire and a broad ambient shadow.
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d'),
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#000e');
  gradient.addColorStop(0.5, '#0006');
  gradient.addColorStop(1, '#0000');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new T.CanvasTexture(c);
  for (const [x, z, width, depth, a] of [
    [0, 3.48, 10, 4.3, 0.3],
    [0, 3, 2.65, 7, 0.21],
    [1.485, 2.89, 0.76, 0.86, 0.56],
    [-1.485, 2.89, 0.76, 0.86, 0.56],
    [0, 1.21, 0.53, 0.6, 0.53],
  ]) {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(width, depth),
      new T.MeshBasicMaterial({
        color: 0x000000,
        map: texture,
        transparent: true,
        opacity: a,
        depthWrite: false,
      }),
    );
    mesh.position.set(x, -0.007, z);
    mesh.rotation.x = -Math.PI / 2;
    floor.add(mesh);
  }
  scene.add(floor);
  root.traverse((o) => {
    if (o.userData.layer) objects.push(o);
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !owner.userData.layer) owner = owner.parent;
    if (!owner) return;
    const layer = parseInt(owner.userData.layer);
    o.material = o.material.clone();
    const mat = o.material;
    // Painted composite skin is smooth gloss. Every other surface comes from the material name.
    if (layer >= 10 && layer <= 16 && skin.has(mat.name)) {
      mat.roughness = 0.19;
      mat.metalness = 0.08;
      mat.envMapIntensity = 1.15;
    } else finish(mat);
    const glass = mat.name === 'Canopy tint';
    if (glass) {
      mat.transparent = true;
      mat.depthWrite = false;
      mat.opacity = 0.47;
      mat.side = T.DoubleSide;
      mat.forceSinglePass = true;
      mat.roughness = 0.17;
      mat.envMapIntensity = 1.75;
      o.renderOrder = 4;
    }
    o.castShadow = !glass;
    o.receiveShadow = !glass;
    meshData.set(o, {
      owner,
      key: describe(owner),
      layer,
      color: mat.color.clone(),
      emission: mat.emissive.clone(),
      power: mat.emissiveIntensity,
    });
  });
}
const skin = new Set(['Porcelain', 'Flight blue', 'Lagoon', 'Pinstripe', 'Underwing']);
// Name, text and group of a part. Parts with one name share a key, so they light up together.
function describe(o) {
  const { role, cylinder } = o.userData,
    ref = engineCatalog[role];
  const loc = cylinder
    ? ' · No. ' + cylinder
    : /_L$/.test(o.name)
      ? ' · Left'
      : /_R$/.test(o.name)
        ? ' · Right'
        : '';
  const title = (ref ? ref[0] : role || o.name.replaceAll('_', ' ')) + loc;
  if (!catalog.has(title)) {
    const text = ref ? ref[1] : o.userData.detail || partText[role] || partText[pathway(o)] || '';
    catalog.set(title, { title, text, category: o.userData.layer.slice(2).trim().toUpperCase() });
    parts[title] = [title, text];
  }
  return title;
}
function pathway(o) {
  const data = o.userData;
  if (data.channel) return data.channel;
  if (data.role?.startsWith('Trim')) return 'trim';
  if (o.name.startsWith('Rudder_guides')) return 'yaw';
  if (o.name.includes('caliper')) return o.name.includes('Left') ? 'brakeL' : 'brakeR';
  return null;
}
function visible(o) {
  const l = parseInt(o.userData.layer),
    k = pathway(o);
  if (o.name === 'Lycoming_IO_360_M1A') return ['engine', 'cutaway'].includes(mode);
  // The ELT antenna inside the fuselage stays with its transmitter when the skin is cut away.
  if (o.name === 'ELT_antenna' && mode === 'cutaway') return filters.cutaway !== 'fuel' && !focus;
  if (mode === 'exterior') return l >= 10 && ![20, 21, 25].includes(l);
  if (mode === 'gear') return l === 22 || (l === 23 && filters.gear === 'covered');
  if (mode === 'cockpit') return [18, 19].includes(l);
  if (mode === 'engine') {
    const f = filters.engine;
    return (
      (l === 24 && preset === 'drive') || (f === 'drive' ? l === 1 : l < 6 && l !== (f === 'cut' ? 4 : 5))
    );
  }
  const f = filters.cutaway;
  if (focus && [20, 16].includes(l) && k !== focus && !(focus === 'trim' && o.name === 'Elevator'))
    return false;
  if (f === 'fuel') return [25, 21, 14, 26, 3].includes(l) || o.name.startsWith('Fuel_selector');
  if (f === 'structure') return [3, 4, 2, 1, 14, 16, 18, 19, 20, 21, 22, 24, 25, 26].includes(l);
  return [1, 2, 3, 5, 14, 16, 19, 20, 22, 24, 26].includes(l);
}
// Which tank the selector draws from. Past RIGHT it is OFF and nothing feeds.
function feedSide() {
  const v = model.values.selector;
  return v > 2 ? '' : v >= 0 ? 'R' : 'L';
}
const canRun=()=>!!feedSide() && model.values.mixture>0;
function appearance() {
  pickable.length = 0;
  for (const o of objects) o.visible = visible(o);
  for (const [o, info] of meshData) {
    const { owner, key, layer, color, emission, power } = info,
      m = o.material,
      k = pathway(owner);
    if (!owner.visible) continue;
    if (focus === 'trim' && mode === 'cutaway' && owner.name === 'Elevator') {
      m.color.copy(color).multiplyScalar(0.36);
      m.emissive.set(0);
      continue;
    }
    pickable.push(o);
    m.color.copy(color);
    m.emissive.copy(emission);
    m.emissiveIntensity = power;
    if (mode === 'cutaway') {
      if (layer === 14 || layer === 21) m.color.multiplyScalar(layer === 14 ? 0.23 : 0.56);
      if (layer === 20 && colored[m.name.toLowerCase()]) {
        m.emissive.copy(color);
        m.emissiveIntensity = 0.49;
      }
      if (layer === 16 && isColor(k)) m.color.lerp(new T.Color(colored[k]), 0.91);
      if (layer === 25 && owner.name.startsWith('Wing_tank') && filters.cutaway === 'fuel') {
        const feed = feedSide();
        if (feed && owner.name.endsWith(feed)) {
          m.emissive.set(0x13be8c);
          m.emissiveIntensity = 0.28;
        }
      }
      // With the selector OFF the line to the engine carries nothing, so its green goes dark.
      if (m.name === 'Fuel feed' && filters.cutaway === 'fuel' && !feedSide()) m.color.multiplyScalar(0.18);
    }
    if (focus && k === focus && colored[focus]) {
      m.emissive.set(colored[focus]);
      m.emissiveIntensity = 0.42;
    }
    // The full picture marks the selection itself.
    if (key === picked && !shown) {
      m.emissive.set(0xff9148);
      m.emissiveIntensity = 0.48;
    }
  }
  floor.visible = mode === 'exterior' || mode === 'gear';
  refreshPins();
  redraw = true;
}
function caption(o) {
  const { title, text, category } = catalog.get(describe(o));
  $('partCategory').textContent = category;
  $('partTitle').textContent = title;
  $('partInfo').textContent = text;
}
function choose(key) {
  picked = key || null;
  shown = kit?.focus(picked);
  $('pick').hidden = !picked;
  if (picked) {
    const { title, text, category } = catalog.get(picked);
    $('partCategory').textContent = category;
    $('partTitle').textContent = title;
    $('partInfo').textContent = text;
  }
  appearance();
}
function refreshPins() {
  $('points').replaceChildren();
  pins.length = 0;
  active($('label'), mark);
  if (!mark) return;
  for (const [name, id, ...xyz] of labels[mode]) {
    const ob = root.getObjectByName(id);
    if (!ob?.visible) continue;
    const b = button($('points'), 'marker', name, () => choose(describe(ob)));
    b.style.setProperty('--accent', colored[pathway(ob)] || '#68e6d4');
    pins.push([b, V(...xyz)]);
  }
}
function movePins() {
  const placed = [];
  for (const [el, coord] of pins) {
    const p = coord.clone().project(camera),
      x = ((1 + p.x) * w) / 2,
      y = ((1 - p.y) * h) / 2;
    const allowed =
      p.z < 1 &&
      p.z > -1 &&
      x > 45 &&
      x < w - 45 &&
      y > 58 &&
      y < h - 48 &&
      !placed.some(([a, b]) => Math.abs(y - b) < 32 && Math.abs(x - a) < 118);
    el.style.visibility = allowed ? 'visible' : 'hidden';
    el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)';
    if (allowed) placed.push([x, y]);
  }
}
// Include the wingtips, blade envelope and tail in every whole-aircraft fit.
const extents = [];
for (const s of [-1, 1]) {
  for (const [x, y, z] of [
    [6, 1.26, 3.07],
    [5.8, 1.1, 2.25],
    [5.67, 1, 3.4],
    [3.2, 0.9, 3.45],
    [1.605, 1.96, 8.05],
    [1.605, 1.93, 7.36],
    [1.6, 0, 2.9],
    [0.95, 1.15, 0.615],
    [0.57, 0.56, 1.75],
    [0.61, 1.77, 2.8],
    [0, 0.87, 8.2],
    [0, 1.94, 8.295],
    [0, 2.1, 0.615],
    [0, 0.2, 0.615],
    [0, 0, 1.2],
    [0, 1.15, 0.29],
  ])
    extents.push(V(x * s, y, z));
}
function frame(name) {
  // A camera still gliding would pull the picture away again.
  if (kit) kit.desk.run = null;
  preset = name;
  $('camera').value = name;
  const [, direction, point, width, fov] = presets[name],
    axis = V(...direction).normalize();
  camera.fov = fov || 28;
  camera.zoom = 1;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const target = V(...point),
    t = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
  const u = V(0, 1, 0).cross(axis).normalize(),
    v = axis.clone().cross(u);
  let distance = width ? Math.max(width / camera.aspect, width * 0.58) / (2 * t) : 0;
  if (name === 'panel') {
    distance = Math.min(distance, 1.43);
    if (camera.aspect < 1.04) {
      camera.fov = (2 * Math.atan(1.31 / (2 * distance * camera.aspect)) * 180) / Math.PI;
      camera.updateProjectionMatrix();
    }
  }
  if (name === 'drive') distance = Math.max(distance, 2.62 / (2 * t));
  if (!width) {
    const box = extents.map((p) => p.clone().sub(target));
    const margins = [w < 600 ? 0.91 : 0.895, h < 385 ? 0.72 : 0.806];
    const scalar = (d, a) => Math.abs(d.dot(a));
    for (const d of box)
      distance = Math.max(
        distance,
        d.dot(axis) +
          Math.max(scalar(d, u) / (t * camera.aspect * margins[0]), scalar(d, v) / (t * margins[1])),
      );
    // Center the projected silhouette, including the near wing in oblique views.
    for (const b of [u, v]) {
      const proj = box.map((d) => d.dot(b) / (distance - d.dot(axis)));
      const shift = (Math.max(...proj) + Math.min(...proj)) * distance * 0.47;
      target.addScaledVector(b, shift);
    }
  }
  orbit.target.copy(target);
  camera.position.copy(target).addScaledVector(axis, distance);
  camera.lookAt(target);
  orbit.update();
  if (mode === 'engine') appearance();
  redraw = true;
}
function resize() {
  const nextW = Math.max(1, stage.clientWidth),
    nextH = Math.max(1, stage.clientHeight);
  if (w === nextW && h === nextH) return;
  w = nextW;
  h = nextH;
  renderer.setSize(w, h, false);
  frame(preset);
}
function zoom(mult) {
  const d = camera.position.clone().sub(orbit.target);
  d.setLength(clamp(d.length() * mult, orbit.minDistance, orbit.maxDistance));
  camera.position.copy(orbit.target).add(d);
  orbit.update();
  redraw = true;
}
function view(key) {
  kit?.cut();
  mode = key;
  focus = null;
  picked = null;
  choose(null);
  $$('[data-view]').forEach((b) => active(b, b.dataset.view === mode));
  $('camera').replaceChildren(...cameras[key].map((s) => new Option(presets[s][0], s)));
  $('filters').replaceChildren();
  for (const [k, label] of Object.entries(choices[key] || {})) {
    const b = button($('filters'), '', label, () => filter(k));
    b.dataset.filter = k;
    active(b, filters[key] === k);
  }
  preset = views[key][2];
  section(views[key][3]);
  frame(preset);
  appearance();
  kit?.arrive();
}
function filter(key) {
  filters[mode] = key;
  focus = null;
  $$('[data-filter]').forEach((b) => active(b, b.dataset.filter === key));
  if (mode === 'cutaway') section(key === 'fuel' ? 'power' : 'flight');
  if (mode === 'engine' && key === 'drive') frame('crank');
  else if (mode === 'engine' && preset === 'crank') frame('motor');
  choose(null);
  note();
}
function note() {
  let key = tab;
  if (mode === 'cutaway' && tab === 'flight') key = filters.cutaway;
  if (mode === 'cutaway' && filters.cutaway === 'fuel' && tab === 'power') key = 'fuel';
  if (mode === 'cockpit' && tab === 'flight') key = 'cockpit';
  const data = focus ? [focus.toUpperCase() + ' PATH', partText[focus]] : notes[key];
  $('noteHead').textContent = data[0];
  $('noteText').textContent = data[1];
}
function highlight(key) {
  const keep = focus === key;
  if (mode !== 'cutaway') view('cutaway');
  if (filters.cutaway !== 'rig') filter('rig');
  focus = keep ? null : key;
  $$('[data-focus]').forEach((b) => active(b, b.dataset.focus === focus));
  choose(null);
  note();
}
function format(key, n) {
  const pct = Math.round(Math.abs(n) * 100) + '%';
  const deg = (a) => Math.round(Math.abs(a)) + '°';
  const center = (a, b) => (Math.abs(n) < 0.005 ? 'Neutral' : n < 0 ? a : b);
  switch (key) {
    case 'roll':
      return center('L ', 'R ') + (Math.abs(n) < 0.005 ? '' : pct);
    case 'yaw':
      return center('L ' + deg(n * 24), 'R ' + deg(n * 26));
    case 'pitch':
      return center('Down ' + deg(n * 17), 'Up ' + deg(n * 18));
    case 'trim':
      return center('DN ' + pct, 'UP ' + pct);
    case 'flaps':
      return deg(n * 42);
    case 'caster':
      return center('L ' + deg(n * casterLimit), 'R ' + deg(n * casterLimit));
    case 'engine':
      return deg(n * 720);
    case 'selector':
      return n === -1 ? 'Left' : n === 1 ? 'Right' : n === 3 ? 'Off' : 'Moving';
    default:
      return pct;
  }
}
function state(key) {
  if (key === 'flaps' && flapGoal !== null) return flapGoal;
  return key === 'engine' ? (model.times.engine === 8 ? 1 : (model.times.engine % 8) / 8) : model.values[key];
}
function fillBar(slider, n) {
  const lo = Number(slider.min),
    hi = Number(slider.max);
  slider.value = n;
  const v = ((n - lo) * 100) / (hi - lo),
    zero = (-lo * 100) / (hi - lo);
  slider.style.setProperty('--start', Math.min(zero, v) + '%');
  slider.style.setProperty('--end', Math.max(zero, v) + '%');
}
function manualMode() {
  if (!manual) {
    motor = false;
    rolling = false;
  }
  manual = true;
  playing = false;
  updatePlay();
}
function set(key, v, direct) {
  manualMode();
  if (key === 'flaps') flapGoal = direct || reduce ? null : v;
  if (key === 'engine') {
    motor = false;
    model.set(key, 8 * v);
  } else if (flapGoal === null || key !== 'flaps') model.set(key, v);
  if(!canRun())motor=false;
  if (key === 'selector') appearance();
  redraw = true;
  display();
}
function section(key) {
  tab = key;
  if (key !== 'flight' && focus) {
    focus = null;
    appearance();
  }
  $$('[data-tab]').forEach((b) => active(b, b.dataset.tab === key));
  $('tray').replaceChildren();
  updates.length = 0;
  for (const [id, name, low, high, min = -1] of controls[key]) {
    if (low === undefined) {
      if (id === 'open' || id === 'shut') {
        const b = button($('tray'), 'sectionswitch', name, () => {
          set('door', Number(id === 'open'));
          set('canopy', Number(id === 'open'));
        });
        b.dataset.control = id;
        continue;
      }
      const b = button($('tray'), 'switch', name, () => {
        const running = manual ? (id === 'spin' ? motor : rolling) : playing;
        manualMode();
        if (id === 'spin') motor = canRun() && !running;
        else rolling = !running;
        redraw = true;
        display();
      });
      if(id==='spin')updates.push(()=>{b.disabled=!canRun();b.title=canRun()?'Turn the engine':'Select a tank and move mixture out of cutoff'});
      b.dataset.control = id;
      make('i', b);
      updates.push(() => active(b, manual ? (id === 'spin' ? motor : rolling) : playing));
      continue;
    }
    const group = make('div', $('tray'), 'group');
    const row = make('div', group, 'row');
    if (colored[id]) group.style.setProperty('--accent', colored[id]);
    if (isColor(id)) {
      const dot = button(row, 'dot', '', () => highlight(id), 'Highlight ' + name.toLowerCase() + ' linkage');
      dot.dataset.focus = id;
      active(dot, focus === id);
    }
    const label = make('label', row, '', name);
    const output = make('output', row);
    updates.push(() => (output.textContent = format(id, state(id))));
    if (Array.isArray(low)) {
      const list = make('div', group, 'sectionswitch');
      low.forEach((text, i) => {
        const b = button(list, '', text, () => set(id, high[i]));
        b.dataset.control = id;
        b.dataset.value = high[i];
        updates.push(() => active(b, Math.abs(state(id) - high[i]) < 0.009));
      });
    } else {
      const input = make('input', group);
      input.type = 'range';
      input.id = 'control-' + id;
      input.dataset.control = id;
      input.min = min;
      input.max = 1;
      input.step = id === 'engine' ? 0.001 : 0.005;
      label.htmlFor = input.id;
      output.htmlFor = input.id;
      input.oninput = () => set(id, Number(input.value));
      input.ondblclick = () => set(id, 0);
      const ends = make('div', group, 'range-labels');
      make('span', ends, '', low);
      if (min === -1) button(ends, '', 'CENTER', () => set(id, 0), 'Center ' + name);
      make('span', ends, '', high);
      updates.push(() => fillBar(input, state(id)));
    }
  }
  note();
  display();
}
function updatePlay() {
  setIcon($('play'), playing ? 'pause' : 'play');
  const word = playing ? 'Pause demonstration' : 'Play demonstration';
  $('play').title = word + ' (Space)';
  $('play').setAttribute('aria-label', word);
  $('playtitle').textContent = manual ? 'Manual control' : playing ? 'Demonstration' : 'Paused';
}
function demo(t, run) {
  manual = false;
  motor = false;
  rolling = false;
  flapGoal = null;
  time = clamp(t, 0, SECONDS);
  playing = run;
  model.pose(time);
  last = performance.now();
  updatePlay();
  display();
  redraw = true;
}
function display() {
  for (const fn of updates) fn();
  fillBar($('time'), time);
  $('event').textContent = !canRun() ? 'Drive off · check fuel / mixture' : manual ? 'Play to resume' : chapters.filter(([t]) => time >= t).at(-1)[1];
  $('clock').innerHTML = '<b>' + time.toFixed(1).padStart(4, '0') + ' s</b><span> / 16.0 s</span>';
}
function wire() {
  $$('[data-icon]').forEach((e) => setIcon(e, e.dataset.icon));
  for (const [key, [label, iconName]] of Object.entries(views)) {
    const b = button($('modes'), '', label, () => view(key));
    b.dataset.view = key;
    b.insertAdjacentHTML('afterbegin', icon(iconName));
  }
  for (const [key, name] of Object.entries(sections)) {
    const b = button($('tabs'), '', name, () => {
      if (key === 'cabin') {
        if (mode !== 'exterior') view('exterior');
        frame('access');
      }
      if (key === 'ground' && !['gear', 'cockpit'].includes(mode)) view('gear');
      if (
        key === 'power' &&
        !['engine', 'cockpit'].includes(mode) &&
        !(mode === 'cutaway' && filters.cutaway === 'fuel')
      )
        view('cockpit');
      if (key === 'flight') {
        if (['engine', 'gear'].includes(mode)) view('exterior');
        if (mode === 'cutaway' && filters.cutaway === 'fuel') filter('rig');
        if (preset === 'access') frame('perspective');
      }
      section(key);
    });
    b.dataset.tab = key;
  }
  for (const [t, label] of chapters) {
    const b = button($('chapters'), '', '', () => demo(t, false), 'Jump to ' + label);
    b.style.left = (100 * t) / SECONDS + '%';
  }
  $('time').oninput = () => demo(Number($('time').value), false);
  $('play').onclick = () => demo(time >= SECONDS ? 0 : time, !playing);
  $('camera').onchange = (e) => frame(e.target.value);
  $('home').onclick = () => kit.home();
  $('zoomIn').onclick = () => zoom(0.79);
  $('zoomOut').onclick = () => zoom(1.26);
  $('reset').onclick = () => {
    demo(0, false);
    focus = null;
    choose(null);
    section(tab);
  };
  $('label').onclick = () => {
    mark = !mark;
    refreshPins();
    redraw = true;
  };
  $('clear').onclick = () => choose(null);
  $('help').onclick = () => {
    $('guide').showModal();
  };
  $('dismiss').onclick = () => $('guide').close();
  $('full').hidden = !document.fullscreenEnabled;
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $('full').hidden = true;
    }
  };
  document.onfullscreenchange = () => setIcon($('full'), document.fullscreenElement ? 'shrink' : 'expand');
  window.addEventListener('keydown', (e) => {
    if ($('guide').open || e.target.closest('input,select,button,a')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      $('play').click();
    }
    if (e.key === 'Escape') choose(null);
  });
  window.addEventListener('resize', resize);
  new ResizeObserver(resize).observe(stage);
}
let lastSide = 0;
function loop(now) {
  const dt = last ? clamp((now - last) / 1000, 0, 0.75) * Number($('rate').value) : 0;
  last = now;
  if (!document.hidden) {
    if (playing) {
      time = (time + dt) % SECONDS;
      const held=model.times.engine;
      model.pose(time);
      if(!canRun())model.set('engine', held);
      redraw = true;
    } else if (flapGoal !== null) {
      // The flaps are motor driven, so they travel and do not jump.
      const from = model.values.flaps,
        most = dt / 1.6,
        to = from + clamp(flapGoal - from, -most, most);
      model.set('flaps', to);
      if (to === flapGoal) flapGoal = null;
      redraw = true;
    }
    if (!playing && manual && (motor || rolling)) {
      if (!canRun())motor=false;
      if (motor) model.set('engine', (model.times.engine + dt) % SECONDS);
      if (rolling) {
        const {brakeL,brakeR}=model.values;
        const roll=1-(brakeL+brakeR)/2;
        for (const side of ['L', 'R', 'N']) {
          const k='wheel'+side;
          const rate=side==='N'?roll:1-model.values['brake'+side];
          model.set(k, (model.times[k]+dt*rate)%SECONDS);
        }
      }
      redraw = true;
    }
    if (orbit.enableDamping) orbit.update();
    if (redraw) {
      model.apply();
      const enabled=canRun()&&(!manual||motor)
      setPitch?.(enabled?1-model.values.governor:0,mode==='cutaway');
      const snapshot={angle:model.times.engine*90}
      const source={rot:enabled,meter:enabled,live:enabled,R:enabled,L:enabled}
      for(const showGas of cylinders)showGas(snapshot,source,(mode==='engine'&&filters.engine==='cut')||(mode==='cutaway'&&filters.cutaway==='rig'))
      if (mode === 'cutaway' && filters.cutaway === 'fuel' && lastSide !== feedSide()) {
        lastSide = feedSide();
        appearance();
      }
      const near = clamp(camera.position.distanceTo(orbit.target) * 0.015, 0.004, 0.22);
      if (near !== camera.near) {
        camera.near = near;
        camera.updateProjectionMatrix();
      }
      display();
      redraw = false;
      kit.render();
      movePins();
    }
  }
  requestAnimationFrame(loop);
}
// Parts that can be operated in the 3D view. The fields are explained in kit/hands.js.
function grips() {
  const times = (key, v) => ({ ...model.times, [key]: timeOf(curves[key], key, v) });
  const lever = (views, tab, node, key, label, at, more) => ({
    views,
    tab,
    node,
    at,
    label,
    range: [Math.min(...curves[key].map((k) => k[1])), Math.max(...curves[key].map((k) => k[1]))],
    get: () => state(key),
    pose: (v) => times(key, v),
    set: (v) => set(key, v),
    format: (v) => format(key, v),
    ...more,
  });
  const skin = ['exterior', 'cutaway'],
    surface = (node, key, label, at, more) => lever(skin, 'flight', node, key, label, at, more);
  // The flaps follow the hand and travel to the nearest setting when they are let go.
  const flap = (node, at) =>
    surface(node, 'flaps', 'Flaps', at, {
      stops: [0, 20 / 42, 1],
      set: (v, done) => set('flaps', v, !done),
    });
  const stick = (node) => ({
    views: ['cockpit'],
    tab: 'flight',
    node,
    at: [0, 0, 340],
    label: 'Control stick: roll and pitch',
    plane: true,
    range: [
      [-1, 1],
      [-1, 1],
    ],
    get: () => [state('roll'), state('pitch')],
    pose: ([r, p]) => ({ ...times('roll', r), pitch: controlTime(curves.pitch, p) }),
    set: ([r, p]) => {
      set('roll', r);
      set('pitch', p);
    },
    format: ([r, p]) => format('roll', r) + ' / ' + format('pitch', p),
  });
  // Turning the propeller turns the crank with it. The value counts revolutions, one in four clip seconds.
  const clip = (v) => (((v * 4) % SECONDS) + SECONDS) % SECONDS;
  const crank = (views, node, label, at) => ({
    views,
    tab: 'power',
    node,
    at,
    label,
    steps: 96,
    range: () => [model.times.engine / 4 - 1, model.times.engine / 4 + 1],
    get: () => model.times.engine / 4,
    pose: (v) => ({ ...model.times, engine: clip(v) }),
    set: (v) => {
      manualMode();
      motor = false;
      model.set('engine', clip(v));
      redraw = true;
      display();
    },
    format: (v) => Math.round((((v * 360) % 720) + 720) % 720) + '°',
  });
  // From the flight deck the panel hides the pedals.
  const pedal = (node, label) =>
    lever(['cockpit'], 'flight', node, 'yaw', label, [0, 0, -140], { off: () => preset !== 'pedals' });
  return [
    surface('Aileron_L', 'roll', 'Left aileron', [-1212, 81, 82]),
    surface('Aileron_R', 'roll', 'Right aileron', [1212, 81, 82]),
    // The tab sits on the elevator, so it is listed first.
    surface('Trim_tab', 'trim', 'Elevator trim tab', [222, -95, 2]),
    surface('Elevator', 'pitch', 'Elevator', [-982, -165, 5]),
    surface('Rudder', 'yaw', 'Rudder', [-4, -446, 410]),
    flap('Flap_L', [-1119, -317, 60]),
    flap('Flap_R', [1119, -317, 60]),
    lever(skin, 'cabin', 'Forward_canopy', 'canopy', 'Front canopy', [-118, -1238, 704]),
    lever(skin, 'cabin', 'Left_rear_door', 'door', 'Rear door', [24, -836, -163]),
    crank(['exterior', 'engine'], 'Propeller_hub', 'Propeller', [-55, -28, 512]),
    {
      ...crank(['engine'], 'Starter_ring_and_prop_flange', 'Ring gear: turns the crankshaft', [0, 300, 150]),
      roles: [describe(root.getObjectByName('Crankshaft'))],
    },
    pedal('Pedal_arm_L_L', 'Left rudder pedal'),
    pedal('Pedal_arm_L_R', 'Right rudder pedal'),
    stick('Control_stick_L'),
    stick('Control_stick_R'),
    lever(['cockpit'], 'power', 'Throttle_lever', 'throttle', 'Throttle lever', [0, 0, 190]),
    lever(['cockpit'], 'power', 'Governor_lever', 'governor', 'RPM lever', [0, 0, 190]),
    lever(['cockpit'], 'power', 'Mixture_lever', 'mixture', 'Mixture lever', [0, 0, 190]),
    lever(['cockpit'], 'power', 'Fuel_selector', 'selector', 'Fuel selector', [0, 45, 0], {
      range: [-1, 3], // OFF lies past RIGHT, outside the demonstration
      stops: [-1, 1, 3],
    }),
    lever(['gear'], 'ground', 'Caster_fork', 'caster', 'Nose fork', [0, -110, -209]),
  ];
}
// Zoom to part for a perspective camera: the kit's own version assumes an orthographic one.
function zoomTo(list) {
  const box = this.bounds(list);
  if (!box) return;
  const from = this.save();
  this.back ??= from;
  const centre = box.getCenter(V()),
    half = Math.tan(T.MathUtils.degToRad(camera.fov / 2)),
    fit = (box.getSize(V()).length() / 2 / (half * Math.min(1, camera.aspect))) * 1.25,
    distance = clamp(fit, 0.32, from.p.distanceTo(from.t)),
    card = $('pick'),
    low = card.hidden || card.classList.contains('kit-high') ? 0 : card.offsetHeight;
  // The open card covers the bottom of the stage, so the part sits above the middle.
  centre.addScaledVector(V(0, 1, 0).applyQuaternion(camera.quaternion), -(low / h) * distance * half);
  const away = from.p.clone().sub(from.t).setLength(distance);
  this.glide(from, { p: centre.clone().add(away), t: centre, z: 1 });
}
// Everything the lesson pages need, under readable names.
const runtime = () => ({
  setIcon,
  forwardPair,
  cabinFactory: __THERMAL__ ? lessonAir : undefined,
  fitExterior,
  icon,
  GLTFLoader,
  Vector: T.Vector3,
  placed,
  reshape,
  canvas,
  stage,
  scene,
  camera,
  renderer,
  orbit,
  root,
  model,
  software,
  objects,
  meshData,
  floor,
  ray,
  zoom,
  caption,
  finish,
  Look,
  Streams,
  Group: T.Group,
  Mesh: T.Mesh,
  BoxGeometry: T.BoxGeometry,
});
function createRenderer() {
  renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  software = isSoftware(renderer);
  renderer.setPixelRatio(software ? 1 : Math.min(2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
}
async function start() {
  try {
    createRenderer();
  } catch (err) {
    // A lesson can draw with the processor alone.
    if (!lesson) throw err;
    renderer = null;
    software = true;
  }
  const gltf = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
  root = dress(gltf).scene;
  model = rig(gltf, curves);
  fitExterior = exterior(root, {}, false, true, __THERMAL__ && lesson);
  setPitch=await install(root);
  if(lesson)installGear(root,model,curves,()=>({visible:floor.visible,fair:true}));
  else{
    installGear(root,model,curves,()=>({
      visible:mode==='exterior'||mode==='gear'||(mode==='cutaway'&&filters.cutaway!=='fuel'),
      fair:mode==='exterior'||(mode==='gear'&&filters.gear==='covered')
    }));
  }
  scene.add(root);
  orbit = new OrbitControls(camera, canvas);
  orbit.minDistance = 0.095;
  orbit.maxDistance = 96;
  orbit.enableDamping = !software && !reduce;
  orbit.dampingFactor = 0.135;
  orbit.addEventListener('change', () => {
    redraw = true;
  });
  prepare();
  if(!lesson)cylinders=engineGas(root);
  if (lesson) return window.thermalLesson(runtime());
  wire();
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
    meshes: meshData,
    parts,
    role: (owner) => describe(owner),
    wake: () => (redraw = true),
    view: () => mode,
    labels: () => true,
    selected: () => picked,
    current: () => ({ ...model.times }),
    apply: (times) => {
      Object.assign(model.times, times);
      model.apply();
    },
    choose,
    frame: () => frame(views[mode][2]),
    // A grabbed part stops the demonstration and brings its slider into view.
    hold: (handle) => {
      flapGoal = null;
      manualMode();
      if (handle && tab !== handle.tab) section(handle.tab);
      display();
      redraw = true;
    },
    handles: grips(),
  });
  kit.desk.zoomTo = zoomTo;
  resize();
  view('exterior');
  demo(0, playing);
  kit.render();
  $('loader').hidden = true;
  requestAnimationFrame(loop);
}
start().catch((err) => {
  console.error(err);
  window.thermalFallback?.(err);
  $('loader').textContent =
    'The aircraft could not load. Open the downloaded HTML in a browser with WebGL 2 enabled. ' + err.message;
});
