import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import data from '../assets/engine.glb';
import { phases, colors, order, stations, stroke, catalog, parts, visibleIn } from './engine.js';
import { icon } from './icons.js';

const $ = (id) => document.getElementById(id);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const V = (...xyz) => new T.Vector3(...xyz);
const clamp = T.MathUtils.clamp;
const canvas = $('model'),
  stage = $('viewport');
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(26, 1, 0.01, 16);
let renderer,
  controls,
  engine,
  mixer,
  duration,
  components = [],
  pickables = [];
let w = 0,
  h = 0,
  baseDistance = 2,
  theta = 63,
  last = 0,
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode = 'cutaway',
  focus = 0,
  pressed = null,
  isolated = false,
  selection = null,
  materialBank = new Map();
let software = false,
  redraw = true,
  animatingCamera = null,
  mouseStart = null,
  labelsOn = true,
  chargeOn = true;
const domMarkers = [],
  volumes = [],
  cells = [],
  pistons = [],
  fitSamples = new Map();
const defaultView = [0.66, 0.84, -1.33];
const directions = {
  angle: defaultView,
  front: [0, 0.00001, -1],
  above: [0, 1, -0.0001],
  right: [1, 0, 0],
  rear: [0, 0, 1],
  below: [0, -1, -0.0001],
};
const rays = new T.Raycaster();
const partOwners = new Map();
const ns = 'http://www.w3.org/2000/svg';

function lighting() {
  const env = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, 0.025).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();
  env.dispose();
  function light(rgb, strength, x, y, z) {
    const ob = new T.DirectionalLight(rgb, strength);
    ob.position.set(x, y, z);
    scene.add(ob);
    return ob;
  }
  const sun = light(0xfff3df, 1.82, 0.55, 1.4, -0.72);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { near: 0.05, far: 3.3, left: -0.6, right: 0.6, top: 0.6, bottom: -0.6 });
  sun.shadow.normalBias = 0.0012;
  sun.shadow.bias = -0.00035;
  sun.shadow.radius = 2;
  light(0xcee4ff, 0.88, -1, 0.35, -0.9);
  light(0xc2dbff, 1.84, -0.44, 0.95, 1);
  light(0xfff0dc, 0.36, 0.9, -0.45, 0.2);
}

function enablePlayback(on) {
  playing = on;
  last = performance.now();
  $('play').innerHTML = '<i>' + icon(on ? 'pause' : 'play') + '</i>';
  $('play').title = (on ? 'Pause' : 'Play') + ' (Space)';
  $('play').setAttribute('aria-label', on ? 'Pause' : 'Play');
  redraw = true;
}

function selectFrame(value) {
  enablePlayback(false);
  theta = clamp(value, 0, 720);
  redraw = true;
}

function updatePhase() {
  // Baked playback and the readout share exactly one crank-angle clock.
  mixer.setTime(((theta % 720) / 720) * duration);
  $('degrees').value = String(Math.floor(theta)).padStart(3, '0') + '°';
  $('angle').value = Math.floor(theta);
  $('angle').parentElement.style.setProperty('--pct', theta / 7.2 + '%');
  for (const n of order) {
    const i = stroke(theta, n),
      c = cells[n],
      vol = volumes[n];
    if (c.phase !== i) {
      c.phase = i;
      c.querySelector('.status').textContent = phases[i];
      c.style.setProperty('--stroke', colors[i]);
      c.classList.toggle('firing', !i);
      vol.material.color.set(colors[i]);
    }
    const [side, axial] = stations[n];
    const face = Math.abs(pistons[n].position.x) + 0.051,
      deck = 0.31438;
    const len = Math.max(0.0001, deck - face);
    vol.scale.y = len;
    vol.position.set(side * (face + len / 2), 0, axial);
    const progress = (theta % 180) / 180;
    vol.material.opacity = [0.59 - 0.35 * progress, 0.19, 0.32, 0.26 + 0.18 * progress][i];
    vol.visible =
      chargeOn &&
      !selection &&
      (mode === 'mechanism' || (mode === 'cutaway' && n <= 2)) &&
      (!focus || focus === n);
  }
}

function fitPoints(part) {
  // A compact set of local surface samples for fitting all preset camera angles.
  if (!fitSamples.has(part)) {
    const a = [];
    part.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const pos = mesh.geometry.attributes.position;
      const toLocal = part.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
      for (let j = 0; j < pos.count; j += Math.max(1, Math.floor(pos.count / 35))) {
        a.push(V().fromBufferAttribute(pos, j).applyMatrix4(toLocal));
      }
    });
    fitSamples.set(part, a);
  }
  return fitSamples.get(part);
}

function frameCamera(direction = 'angle', smooth = true) {
  if (!engine || !h || !w) return;
  const vector = V(...directions[direction]).normalize();
  const right = V().crossVectors(camera.up, vector).normalize();
  const up = V().crossVectors(vector, right).normalize();
  engine.updateMatrixWorld(true);
  const portrait = w < 721 && h > 370;
  const padTop = portrait ? 82 : 0;
  const padBottom = selection
    ? Math.min(h * 0.44, $('note').offsetHeight + (w < 721 && h > 365 ? 64 : 23))
    : portrait
      ? 50
      : w > 1100 && h >= 365
        ? 30
        : 0;
  const short = h < 370;
  const tan = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
  const limits = {
    x: tan * (w / h) * (portrait ? 0.9 : w < 960 ? 0.72 : 0.665),
    y: tan * (1 - (padTop + padBottom) / h) * (short ? 0.83 : 0.856),
  };
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  const projected = [];
  // Fit isolated moving pieces across the whole cycle, not just one sampled pose.
  const sampleCount = isolated ? 16 : 1;
  for (let index = 0; index < sampleCount; index++) {
    if (isolated) {
      mixer.setTime((duration * index) / sampleCount);
      engine.updateMatrixWorld(true);
    }
    for (const part of components) {
      if (!part.visible) continue;
      for (const sample of fitPoints(part)) {
        const v = sample.clone().applyMatrix4(part.matrixWorld);
        const x = v.dot(right),
          y = v.dot(up),
          z = v.dot(vector);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
        projected.push([x, y, z]);
      }
    }
  }
  if (isolated) {
    mixer.setTime((duration * (theta % 720)) / 720);
    engine.updateMatrixWorld(true);
  }
  if (!projected.length) return;
  let cx = (minX + maxX) / 2,
    cy = (minY + maxY) / 2;
  const target = V();
  let distance = 0.18;
  for (let iter = 0; iter < 3; iter++) {
    let l = Infinity,
      r = -Infinity,
      t = -Infinity,
      b = Infinity;
    distance = 0.16;
    for (const [x, y, z] of projected)
      distance = Math.max(distance, z + Math.abs(x - cx) / limits.x, z + Math.abs(y - cy) / limits.y);
    for (const [x, y, z] of projected) {
      const dx = (x - cx) / (distance - z),
        dy = (y - cy) / (distance - z);
      l = Math.min(l, dx);
      r = Math.max(r, dx);
      t = Math.max(t, dy);
      b = Math.min(b, dy);
    }
    cx += 0.45 * distance * (l + r);
    cy += 0.45 * distance * (t + b);
  }
  target.addScaledVector(right, cx).addScaledVector(up, cy + (tan * distance * (padTop - padBottom)) / h);
  if (isolated || focus) distance *= 1.1;
  const pos = target.clone().addScaledVector(vector, distance);
  baseDistance = distance;
  controls.minDistance = Math.min(0.13, distance * 0.38);
  controls.maxDistance = Math.max(4.8, distance * 2.2);
  $('camera').value = direction;
  if (smooth && !software && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    animatingCamera = {
      start: performance.now(),
      from: camera.position.clone(),
      to: pos,
      origin: controls.target.clone(),
      target,
    };
  } else {
    animatingCamera = null;
    camera.position.copy(pos);
    controls.target.copy(target);
    controls.update();
  }
  redraw = true;
}

function tween(t) {
  if (!animatingCamera) return;
  const a = animatingCamera,
    u = clamp((t - a.start) / 420, 0, 1);
  const k = u * u * (3 - 2 * u);
  const start = a.from.clone().sub(a.origin),
    end = a.to.clone().sub(a.target);
  const radius = T.MathUtils.lerp(start.length(), end.length(), k);
  const rot = new T.Quaternion().setFromUnitVectors(start.normalize(), end.normalize());
  start.applyQuaternion(new T.Quaternion().slerp(rot, k));
  controls.target.lerpVectors(a.origin, a.target, k);
  camera.position.copy(controls.target).addScaledVector(start, radius);
  controls.update();
  if (u >= 1) animatingCamera = null;
}

function resize() {
  w = stage.clientWidth;
  h = stage.clientHeight;
  if (!w || !h || !renderer) return;
  renderer.setPixelRatio(
    Math.min(2, window.devicePixelRatio || 1, Math.sqrt((software ? 830000 : 3000000) / (w * h))),
  );
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (engine) frameCamera($('camera').value === 'free' ? 'angle' : $('camera').value, false);
  redraw = true;
}

function zoom(factor) {
  animatingCamera = null;
  const delta = camera.position.clone().sub(controls.target);
  delta.setLength(clamp(delta.length() * factor, controls.minDistance, controls.maxDistance));
  camera.position.copy(controls.target).add(delta);
  controls.update();
  redraw = true;
}

function refreshParts() {
  const show = (part) =>
    visibleIn(part, mode) && (!focus || !part.userData.cylinder || part.userData.cylinder === focus);
  pickables = [];
  for (const part of components) {
    const hit =
      selection &&
      part.userData.role === selection.role &&
      (!selection.num || selection.num === part.userData.cylinder);
    part.visible = show(part) && (!isolated || hit);
    part.traverse((mesh) => {
      if (!mesh.isMesh) return;
      if (part.visible) pickables.push(mesh);
      const pair = materialBank.get(mesh);
      mesh.material = hit ? pair.active : pair.normal;
    });
  }
  for (const b of $$('[data-role]')) b.classList.toggle('active', b.dataset.role === selection?.role);
  for (const b of $$('[data-view]')) {
    b.classList.toggle('active', b.dataset.view === mode);
    b.setAttribute('aria-pressed', b.dataset.view === mode);
  }
  for (const n of order) {
    cells[n].classList.toggle('focus', focus === n);
    cells[n].setAttribute('aria-pressed', focus === n);
  }
  $('allCyl').hidden = !focus || !!selection;
  $('allCyl').querySelector('span').textContent = 'Cylinder ' + focus + ' · Show all';
  $('gas').disabled = mode === 'assembled' || !!selection;
  $('labels').disabled = !!selection;
  $('note').hidden = !selection;
  document.querySelector('.hint').hidden = !!selection;
  $('isolate').textContent = isolated ? 'Show assembly' : 'Isolate part';
  redraw = true;
}

function changeView(view) {
  selection = null;
  isolated = false;
  mode = view;
  focus = 0;
  refreshParts();
  frameCamera($('camera').value === 'free' ? 'angle' : $('camera').value);
}

let previousView = 'cutaway';
function setFocus(n) {
  if (focus === n || !n) {
    changeView(previousView);
    return;
  }
  if (!focus) previousView = mode;
  mode = 'mechanism';
  focus = n;
  selection = null;
  isolated = false;
  refreshParts();
  frameCamera('angle');
}

function inspect(role, num = 0, sub = '') {
  const wasIsolated = isolated;
  isolated = false;
  if (role) {
    selection = { role, num };
    if (
      !components.some(
        (p) => p.userData.role === role && visibleIn(p, mode) && (!num || num === p.userData.cylinder),
      )
    ) {
      mode = components.some((p) => p.userData.role === role && p.userData.layer.startsWith('01'))
        ? 'mechanism'
        : 'assembled';
      focus = 0;
    }
    $('partTitle').textContent = (sub ? sub + ' ' : '') + parts[role][0] + (num ? ' · Cylinder ' + num : '');
    $('partDetail').textContent = parts[role][1];
    if (innerWidth <= 900) $('drawer').hidden = true;
  } else selection = null;
  $('parts').setAttribute('aria-pressed', !$('drawer').hidden);
  refreshParts();
  if (wasIsolated || $('camera').value !== 'free')
    frameCamera($('camera').value === 'free' ? 'angle' : $('camera').value);
}

function setupParts() {
  for (const [name, entries] of Object.entries(catalog)) {
    const group = document.createElement('div');
    group.className = 'groupTitle';
    group.textContent = name;
    $('list').append(group);
    for (const [role, [title]] of Object.entries(entries)) {
      const b = document.createElement('button');
      b.dataset.role = role;
      b.innerHTML = title + '<i>' + icon('arrow') + '</i>';
      b.onclick = () => inspect(role);
      $('list').append(b);
    }
  }
  for (const n of order) {
    const btn = document.createElement('button');
    btn.className = 'cell';
    btn.title = 'Follow cylinder ' + n;
    btn.innerHTML = '<span class="cellStart">Cyl. ' + n + '</span><span class="status"></span>';
    cells[n] = btn;
    btn.onclick = () => setFocus(n);
    $('cylinders').append(btn);
    if (n !== 4)
      $('cylinders').insertAdjacentHTML('beforeend', '<i class="cellArrow">' + icon('arrow') + '</i>');
    const geo = new T.CylinderGeometry(0.064, 0.064, 1, 56);
    const mat = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      toneMapped: false,
    });
    const m = new T.Mesh(geo, mat);
    m.rotation.z = Math.PI / 2;
    scene.add(m);
    volumes[n] = m;
  }
}

function pick(event) {
  const r = canvas.getBoundingClientRect();
  rays.setFromCamera(
    { x: (2 * (event.clientX - r.left)) / w - 1, y: 1 - (2 * (event.clientY - r.top)) / h },
    camera,
  );
  const hit = rays.intersectObjects(pickables, false)[0];
  if (!hit) {
    inspect(null);
    return;
  }
  const d = partOwners.get(hit.object).userData;
  if (isolated) return;
  inspect(d.role, d.cylinder, d.role === 'valve' ? d.valveType : '');
}

// Labels attach to model coordinates. Reassign sides on orbit to reduce crossings.
function setupLeaders() {
  const svg = document.createElementNS(ns, 'svg');
  $('leaders').append(svg);
  for (let i = 0; i < 4; i++) {
    const path = document.createElementNS(ns, 'path'),
      dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('r', '3.4');
    svg.append(path, dot);
    const label = document.createElement('button');
    $('leaders').append(label);
    label.onclick = () => inspect(label.dataset.key, Number(label.dataset.num));
    domMarkers.push({ path, dot, label });
  }
}
function moveLeaders() {
  const root = $('leaders');
  const tiny = w < 730 || h < 365;
  root.hidden =
    !labelsOn || !!selection || controls.getDistance() < baseDistance * 0.68 || w < 330 || h < 240;
  if (root.hidden) return;
  const piston = (n) => [
    'piston',
    n,
    pistons[n].position.clone().add(V(0.012 * stations[n][0], 0.05, -0.039)),
  ];
  const cam = ['cam', 0, V(0, 0.136, 0.057)],
    flange = ['flange', 0, V(0.027, 0.03, -0.331)];
  const crank = ['crank', 0, V(0, 0.012, -0.255)];
  const head = ['head', 2, V(-0.333, 0.08, -0.116)];
  const box = ['cover', 1, V(0.435, 0.117, -0.176)];
  const o = focus || 2;
  const rocker = ['rocker', o, V(0.403 * stations[o][0], 0.06, stations[o][1] - 0.034)];
  let items =
    mode === 'cutaway'
      ? [cam, piston(1), head, flange]
      : mode === 'mechanism'
        ? [cam, piston(focus || 1), rocker, crank]
        : [['fuel', 0, V(0, 0.218, 0.057)], box, head, flange];
  if (tiny) items = [items[1], items[2]];
  const points = items
    .map(([role, n, v]) => {
      const u = v.project(camera);
      return { role, n, x: ((u.x + 1) * w) / 2, y: ((1 - u.y) * h) / 2 };
    })
    .sort((a, b) => a.x - b.x);
  const count = points.length / 2;
  for (let i = 0; i < 4; i++) {
    const { path, dot, label } = domMarkers[i];
    const side = i < count ? 0 : 1;
    const entries = points.slice(side * count, side * count + count).sort((a, b) => a.y - b.y);
    const pt = i < points.length ? entries[i % count] : null;
    const hide = !pt || pt.x < 5 || pt.x > w - 5 || pt.y < 5 || pt.y > h - 5;
    label.hidden = hide;
    path.style.display = dot.style.display = hide ? 'none' : '';
    if (hide) continue;
    const { x, y, role, n } = pt;
    if (label.dataset.key !== role) {
      label.textContent = parts[role][0];
      label.dataset.key = role;
    }
    label.dataset.num = n;
    const bw = label.offsetWidth,
      bh = label.offsetHeight;
    let tx = side ? w / 2 + Math.min(h * 0.79, w * 0.385) : w / 2 - Math.min(h * 0.79, w * 0.385) - bw;
    let ty = i % count === 0 ? Math.max(h * 0.322, 144) : h * 0.727;
    if (tiny) {
      tx = side ? w - bw - 15 : 15;
      ty = h < 365 ? (side ? h * 0.37 : h * 0.65) : (side ? 0.245 : 0.778) * h;
    }
    tx = clamp(tx, 16, w - bw - 16);
    ty = clamp(ty, w < 720 && h > 360 ? 103 : 65, h - 72);
    const edge = tx + (side ? 0 : bw);
    const bend = edge + (side ? -1 : 1) * Math.min(36, Math.abs(edge - x) * 0.45);
    label.style.transform = 'translate(' + Math.round(tx) + 'px,' + Math.round(ty - bh / 2) + 'px)';
    path.setAttribute('d', 'M' + x + ' ' + y + ' L' + bend + ' ' + ty + ' H' + edge);
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);
  }
}

function wire() {
  $$('[data-view]').forEach((b) => (b.onclick = () => changeView(b.dataset.view)));
  $('parts').onclick = () => {
    $('drawer').hidden = !$('drawer').hidden;
    $('parts').setAttribute('aria-pressed', !$('drawer').hidden);
  };
  $('closeParts').onclick = () => $('parts').click();
  $('unpick').onclick = () => inspect(null);
  $('isolate').onclick = () => {
    isolated = !isolated;
    refreshParts();
    frameCamera('angle');
  };
  $('allCyl').onclick = () => setFocus(0);
  $('info').onclick = () => $('about').showModal();
  $('closeInfo').onclick = () => $('about').close();
  $('screen').hidden = !document.fullscreenEnabled;
  $('screen').onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  };
  document.addEventListener('fullscreenchange', () => {
    $('screen').innerHTML = '<i>' + icon(document.fullscreenElement ? 'shrink' : 'expand') + '</i>';
    $('screen').title = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
  });
  $('labels').onclick = () => {
    labelsOn = !labelsOn;
    $('labels').setAttribute('aria-pressed', labelsOn);
    redraw = true;
  };
  $('gas').onclick = () => {
    chargeOn = !chargeOn;
    $('gas').setAttribute('aria-pressed', chargeOn);
    redraw = true;
  };
  $('home').onclick = () => frameCamera();
  $('zoomIn').onclick = () => zoom(0.81);
  $('zoomOut').onclick = () => zoom(1 / 0.81);
  $('camera').onchange = (e) => frameCamera(e.target.value);
  $('angle').oninput = (e) => selectFrame(+e.target.value);
  $('play').onclick = () => enablePlayback(!playing);
  $('back').onclick = () => selectFrame((Math.round(theta) + 705) % 720);
  $('next').onclick = () => selectFrame((Math.round(theta) + 15) % 720);
  enablePlayback(playing);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('about').open) {
      if (selection) inspect(null);
      else if (!$('drawer').hidden) $('parts').click();
      else if (focus) setFocus(0);
    }
    if ($('about').open || e.target.matches('input, select') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' && (e.target.tagName !== 'BUTTON' || e.target.id === 'play')) {
      e.preventDefault();
      enablePlayback(!playing);
    }
    if (e.key.toLowerCase() === 'r') frameCamera();
    if (e.key === 'ArrowRight') $('next').click();
    if (e.key === 'ArrowLeft') $('back').click();
  });
  canvas.addEventListener('pointerdown', (e) => {
    mouseStart = e.isPrimary ? [e.clientX, e.clientY] : null;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (mouseStart && e.button === 0 && Math.hypot(e.clientX - mouseStart[0], e.clientY - mouseStart[1]) < 4)
      pick(e);
    mouseStart = null;
  });
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
  });
  controls.addEventListener('start', () => {
    animatingCamera = null;
    pressed = true;
  });
  controls.addEventListener('change', () => {
    if (pressed) $('camera').value = 'free';
    redraw = true;
  });
  controls.addEventListener('end', () => {
    pressed = false;
  });
}

function draw(time) {
  requestAnimationFrame(draw);
  if (playing && !document.hidden) {
    theta = (theta + Math.max(0, time - last) * 0.09 * Number($('speed').value)) % 720;
    redraw = true;
  }
  last = time;
  if (animatingCamera) {
    tween(time);
    redraw = true;
  }
  if (!redraw) return;
  updatePhase();
  renderer.render(scene, camera);
  moveLeaders();
  redraw = false;
}

async function init() {
  $$('[data-icon]').forEach((e) => (e.innerHTML = icon(e.dataset.icon)));
  renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  const gl = renderer.getContext(),
    dbg = gl.getExtension('WEBGL_debug_renderer_info');
  software =
    !!dbg && /SwiftShader|llvmpipe|software rasterizer/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false;
  controls.enablePan = true;
  controls.zoomSpeed = 0.72;
  controls.rotateSpeed = 0.65;
  controls.minPolarAngle = 0.0001;
  controls.maxPolarAngle = Math.PI - 0.0001;
  lighting();
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer, '');
  engine = gltf.scene;
  scene.add(engine);
  const clip = gltf.animations[0];
  duration = clip.duration;
  mixer = new T.AnimationMixer(engine);
  mixer.clipAction(clip).play();
  const mats = new Map();
  engine.traverse((p) => {
    if (!p.userData.layer) return;
    components.push(p);
    if (p.userData.role === 'piston') pistons[p.userData.cylinder] = p;
    p.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.castShadow = mesh.receiveShadow = true;
      if (!mats.has(mesh.material)) {
        const active = mesh.material.clone();
        active.emissive.set(0xff630e);
        active.emissiveIntensity = 0.66;
        mats.set(mesh.material, { normal: mesh.material, active });
      }
      materialBank.set(mesh, mats.get(mesh.material));
      partOwners.set(mesh, p);
    });
  });
  setupParts();
  setupLeaders();
  wire();
  refreshParts();
  updatePhase();
  resize();
  new ResizeObserver(resize).observe(stage);
  renderer.render(scene, camera);
  moveLeaders();
  redraw = false;
  $('loader').hidden = true;
  document.body.classList.add('loaded');
  last = performance.now();
  requestAnimationFrame(draw);
}

init().catch((e) => {
  console.error(e);
  $('loader').textContent =
    'Unable to display the 3D model. Open this file in a browser with WebGL 2 and hardware acceleration enabled.';
});
