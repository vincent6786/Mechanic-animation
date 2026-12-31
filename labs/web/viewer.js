import {gas} from '../integrated/charge.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import data from '../assets/engine.glb';
import { phases, colors, order, stations, stroke, catalog, parts, visibleIn } from './engine.js';
import { icon } from './icons.js';
import { attach, finish, isSoftware, studio } from '../kit/index.js';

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
  chosen = [],
  kit;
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
  shown = false,
  selection = null,
  materialBank = new Map();
let software = false,
  redraw = true,
  animatingCamera = null,
  labelsOn = true,
  chargeOn = true, shaftStopped = false;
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
// Part cards for the kit: one for each cylinder and valve, so a single part lights up.
const cards = {},
  meshes = new Map();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ns = 'http://www.w3.org/2000/svg';

function lighting() {
  studio(renderer, scene, 0.62);
  function light(rgb, strength, x, y, z) {
    const ob = new T.DirectionalLight(rgb, strength);
    ob.position.set(x, y, z);
    scene.add(ob);
    return ob;
  }
  const sun = light(0xfff3df, 1.5, 0.55, 1.4, -0.72);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { near: 0.05, far: 3.3, left: -0.6, right: 0.6, top: 0.6, bottom: -0.6 });
  sun.shadow.normalBias = 0.0012;
  sun.shadow.bias = -0.00035;
  sun.shadow.radius = 2;
  light(0xcee4ff, 0.55, -1, 0.35, -0.9);
  light(0xc2dbff, 1.1, -0.44, 0.95, 1);
  light(0xfff0dc, 0.36, 0.9, -0.45, 0.2);
}

function enablePlayback(on) {
  if (on && shaftStopped) return;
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
    if (c.phase !== i || c.stopped !== shaftStopped) {
      c.stopped = shaftStopped;
      c.phase = i;
      c.querySelector('.status').textContent = shaftStopped ? 'Stopped' : phases[i];
      c.style.setProperty('--stroke', shaftStopped ? '#91a1af' : colors[i]);
      c.classList.toggle('firing', !shaftStopped && !i);

    }
    // The standalone lab uses power TDC as zero. The chamber starts at intake TDC.
    const sinceIntake = ((theta - order.indexOf(n) * 180 + 1080) % 720) / 180;
    const firing = sinceIntake >= 335 / 180;
    vol.fill(sinceIntake, Math.abs(pistons[n].position.x), true, firing, true, true, true,
      firing && sinceIntake < 345 / 180);
    vol.holder.visible =
      !shaftStopped && chargeOn &&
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
  // A camera still gliding would pull the picture away again.
  if (kit) kit.desk.run = null;
  const vector = V(...directions[direction]).normalize();
  const right = V().crossVectors(camera.up, vector).normalize();
  const up = V().crossVectors(vector, right).normalize();
  engine.updateMatrixWorld(true);
  const portrait = w < 721 && h > 370;
  const padTop = portrait ? 82 : 0;
  const padBottom = selection
    ? Math.min(h * (portrait ? 0.5 : 0.44), $('pick').offsetHeight + (w < 721 && h > 365 ? 64 : 23))
    : portrait
      ? 50
      : w > 1100 && h >= 365
        ? 30
        : 0;
  const short = h < 370;
  const tan = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
  let across = portrait ? 0.9 : w < 960 ? 0.72 : 0.665;
  // Seen along the shaft, the upper cylinder reaches the height of the title. It has to stay beside it.
  const title = $('identity');
  if (!portrait && (direction === 'front' || direction === 'rear'))
    across = Math.min(across, 1 - (2 * (title.offsetLeft + title.offsetWidth + 12)) / w);
  const limits = {
    x: tan * (w / h) * across,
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
  chosen = [];
  for (const part of components) {
    const hit =
      selection &&
      part.userData.role === selection.role &&
      (!selection.num || selection.num === part.userData.cylinder);
    part.visible = show(part) && (!isolated || hit);
    part.traverse((mesh) => {
      if (!mesh.isMesh) return;
      if (hit && part.visible) chosen.push(mesh);
      const pair = materialBank.get(mesh);
      // The full picture marks the selection itself. The plain one tints it.
      mesh.material = hit && !shown ? pair.active : pair.normal;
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
  $('label').disabled = !!selection;
  $('pick').hidden = !selection;
  $('hint').hidden = !!selection;
  $('isolate').textContent = isolated ? 'Show assembly' : 'Isolate part';
  if (shown) kit.look.focus(chosen);
  redraw = true;
}

const keyOf = (role, num = 0, sub = '') => [role, num, sub].filter(Boolean).join('|');
function select(next) {
  selection = next;
  // Returns false without the full picture, then refreshParts tints the part.
  shown = !!kit?.focus(next ? keyOf(next.role, next.num, next.sub) : null) && !!next;
}
// Moves the picture to another arrangement of the engine with a short fade.
function arrange(change, direction = $('camera').value === 'free' ? 'angle' : $('camera').value) {
  kit?.cut();
  change();
  refreshParts();
  frameCamera(direction, !kit);
  kit?.arrive();
}

function changeView(view) {
  arrange(() => {
    select(null);
    isolated = false;
    mode = view;
    focus = 0;
  });
}

let previousView = 'cutaway';
function setFocus(n) {
  if (focus === n || !n) {
    changeView(previousView);
    return;
  }
  if (!focus) previousView = mode;
  arrange(() => {
    mode = 'mechanism';
    focus = n;
    select(null);
    isolated = false;
  }, 'angle');
}

const title = (role, num, sub) =>
  (sub ? sub + ' ' : '') + parts[role][0] + (num ? ' · Cylinder ' + num : '');

function inspect(role, num = 0, sub = '') {
  const wasIsolated = isolated;
  isolated = false;
  if (role) {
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
    $('partTitle').textContent = title(role, num, sub);
    $('partDetail').textContent = parts[role][1];
    if (innerWidth <= 900) $('drawer').hidden = true;
  }
  $('parts').setAttribute('aria-pressed', !$('drawer').hidden);
  // The card must be on screen before the kit places it.
  $('pick').hidden = !role;
  select(role ? { role, num, sub } : null);
  refreshParts();
  if (wasIsolated || $('camera').value !== 'free') {
    frameCamera($('camera').value === 'free' ? 'angle' : $('camera').value);
    // On a phone the engine is framed above the card, so the card stays low and the title stays clear.
    // The kit moves the card in the next frame, so this has to run after that.
    if (innerWidth <= 720) requestAnimationFrame(() => $('pick').classList.remove('kit-high'));
  }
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
    const holder = new T.Group();
    holder.position.z = stations[n][1];
    if(stations[n][0] < 0)holder.rotation.y = Math.PI;
    scene.add(holder);
    volumes[n] = {holder, fill:gas(holder,false)};
  }
}

// A label is left out while its part is behind another one. The rays are slow on a weak machine, so they
// run only after the camera has come to rest or the view has changed.
const sight = new T.Raycaster();
let outOfSight = new Set(),
  sightKey = '',
  sightTimer = 0;
function checkSight(items) {
  const place = [...camera.position.toArray(), ...controls.target.toArray()].map((v) => v.toFixed(3));
  const key = [mode, focus, isolated, w, h, ...place].join();
  if (key === sightKey) return;
  sightKey = key;
  clearTimeout(sightTimer);
  sightTimer = setTimeout(() => {
    const shownParts = components.filter((p) => p.visible);
    const hidden = ([role, , point]) => {
      const way = point.clone().sub(camera.position),
        reach = way.length();
      sight.set(camera.position, way.normalize());
      const hit = sight.intersectObjects(shownParts)[0];
      return !!hit && hit.distance < reach - 0.02 && meshes.get(hit.object)?.owner.userData.role !== role;
    };
    outOfSight = new Set(items.filter(hidden).map(([role]) => role));
    redraw = true;
  }, 200);
}

// Labels attach to model coordinates. Reassign sides on orbit to reduce crossings.
function setupLeaders() {
  const svg = document.createElementNS(ns, 'svg');
  $('leaders').append(svg);
  for (let i = 0; i < 6; i++) {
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
  const cam = ['cam', 0, V(0, 0.127, 0.06)],
    flange = ['flange', 0, V(0.03, 0.03, -0.325)];
  const crank = ['crank', 0, V(0, 0.028, -0.17)];
  const head = ['head', 2, V(-0.268, 0.105, -0.031)];
  const box = ['cover', 1, V(0.42, 0.05, -0.12)];
  const o = focus || 2;
  const rocker = ['rocker', o, V(0.401 * stations[o][0], 0.04, stations[o][1] + 0.031 * stations[o][0])];
  let items =
    mode === 'cutaway'
      ? [cam, piston(1), head, flange]
      : mode === 'mechanism'
        ? [cam, piston(focus || 1), rocker, crank]
        : [['fuel', 0, V(0, 0.205, 0.061)]];
  // The assembled engine names what a pilot is asked about first.
  if (mode === 'assembled')
    items = [
      ['governor', 0, V(-0.19, 0.1, -0.203)],
      ['alternator', 0, V(0.165, -0.13, -0.18)],
      ['starter', 0, V(-0.108, -0.165, -0.19)],
      items[0],
      head,
      flange,
      box,
    ];
  else if (tiny) items = [items[1], items[2]];
  checkSight(items);
  // A label goes to the half of the picture where its part is. A full side gives up its most central one.
  const room = tiny ? 1 : 3,
    sides = [[], []];
  let free = 2 * room;
  // In the order of importance, so that a small screen keeps the first ones.
  for (const [role, n, v] of items) {
    // The rocker cover is named only where the governor is out of sight and leaves room.
    const spare = mode === 'assembled' && role === 'cover' && !outOfSight.has('governor');
    if (spare || outOfSight.has(role)) continue;
    const u = v.clone().project(camera);
    const x = ((u.x + 1) * w) / 2,
      y = ((1 - u.y) * h) / 2;
    if (free > 0 && x >= 5 && x <= w - 5 && y >= 10 && y <= h - 5 && free--)
      sides[x < w / 2 ? 0 : 1].push({ role, n, x, y });
  }
  sides.forEach((list, side) => {
    list.sort((a, b) => Math.abs(b.x - w / 2) - Math.abs(a.x - w / 2));
    sides[1 - side].push(...list.splice(room));
  });
  sides.forEach((list) => list.splice(room));
  let used = 0;
  sides.forEach((list, side) => {
    // The highest part gets the highest label, so that the leaders of one side do not cross.
    list.sort((a, b) => a.y - b.y);
    list.forEach((pt, i) => placeLeader(domMarkers[used++], pt, side, i, list.length, tiny));
  });
  domMarkers.forEach(({ path, dot, label }, i) => {
    label.hidden = i >= used;
    path.style.display = dot.style.display = i >= used ? 'none' : '';
  });
}
function placeLeader({ path, dot, label }, { x, y, role, n }, side, i, count, tiny) {
  if (label.dataset.key !== role) {
    label.textContent = parts[role][0];
    label.dataset.key = role;
  }
  label.dataset.num = n;
  label.hidden = false;
  const bw = label.offsetWidth,
    bh = label.offsetHeight;
  let tx = side ? w / 2 + Math.min(h * 0.79, w * 0.385) : w / 2 - Math.min(h * 0.79, w * 0.385) - bw;
  // Labels of a side are spread evenly below the title. A single one stays level with its part.
  const top = Math.max(h * 0.322, 144),
    bottom = h * 0.727;
  let ty = count > 1 ? top + (i / (count - 1)) * (bottom - top) : clamp(y, top, bottom);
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

function wire() {
  $$('[data-view]').forEach((b) => (b.onclick = () => changeView(b.dataset.view)));
  $('parts').onclick = () => {
    $('drawer').hidden = !$('drawer').hidden;
    $('parts').setAttribute('aria-pressed', !$('drawer').hidden);
  };
  $('closeParts').onclick = () => $('parts').click();
  $('unpick').onclick = () => inspect(null);
  $('isolate').onclick = () => {
    arrange(() => (isolated = !isolated), 'angle');
  };
  $('allCyl').onclick = () => setFocus(0);
  $('info').onclick = () => $('guide').showModal();
  $('closeInfo').onclick = () => $('guide').close();
  $('screen').hidden = !document.fullscreenEnabled;
  $('screen').onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  };
  document.addEventListener('fullscreenchange', () => {
    $('screen').innerHTML = '<i>' + icon(document.fullscreenElement ? 'shrink' : 'expand') + '</i>';
    $('screen').title = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
  });
  $('label').onclick = () => {
    labelsOn = !labelsOn;
    $('label').setAttribute('aria-pressed', labelsOn);
    redraw = true;
  };
  $('shaft').onclick = () => {
    shaftStopped = !shaftStopped;
    $('shaft').textContent = shaftStopped ? 'Run shaft' : 'Stop shaft';
    $('shaft').setAttribute('aria-pressed', String(shaftStopped));
    $('play').disabled = $('gas').disabled = shaftStopped;
    enablePlayback(!shaftStopped);
  };
  $('gas').onclick = () => {
    chargeOn = !chargeOn;
    $('gas').setAttribute('aria-pressed', chargeOn);
    redraw = true;
  };
  $('home').onclick = () => kit.home();
  $('zoomIn').onclick = () => zoom(0.81);
  $('zoomOut').onclick = () => zoom(1 / 0.81);
  $('camera').onchange = (e) => frameCamera(e.target.value);
  $('angle').oninput = (e) => selectFrame(+e.target.value);
  $('play').onclick = () => enablePlayback(!playing);
  $('back').onclick = () => selectFrame((Math.round(theta) + 705) % 720);
  $('next').onclick = () => selectFrame((Math.round(theta) + 15) % 720);
  enablePlayback(playing);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('guide').open) {
      if (selection) inspect(null);
      else if (!$('drawer').hidden) $('parts').click();
      else if (focus) setFocus(0);
    }
    if ($('guide').open || e.target.matches('input, select') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' && (e.target.tagName !== 'BUTTON' || e.target.id === 'play')) {
      e.preventDefault();
      enablePlayback(!playing);
    }
    if (e.key.toLowerCase() === 'r') kit.home();
    if (e.key === 'ArrowRight') $('next').click();
    if (e.key === 'ArrowLeft') $('back').click();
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
  redraw = false;
  kit.render();
  moveLeaders();
}

// Parts that can be operated in the 3D view. The fields are explained in kit/hands.js.
function grips() {
  const turn = (v) => ((v % 720) + 720) % 720;
  const crank = (node, at, label, more) => ({
    node,
    at,
    label,
    steps: 96,
    range: () => [theta - 360, theta + 360],
    get: () => theta,
    pose: (v) => v,
    set: (v) => selectFrame(turn(v)),
    format: (v) => Math.round(turn(v)) + '°',
    ...more,
  });
  return [
    crank('Starter_ring_and_prop_flange', [0, 300, 150], 'Ring gear: turns the crankshaft'),
    // The mechanism view has no ring gear, so the shaft itself is the handle there.
    crank('Crankshaft', [0, 300, 40], 'Crankshaft', { views: ['mechanism'] }),
  ];
}
// Zoom to part for a perspective camera: the kit's own version assumes an orthographic one.
function zoomTo() {
  const box = this.bounds(chosen);
  if (!box) return;
  animatingCamera = null;
  const from = this.save();
  this.back ??= from;
  const centre = box.getCenter(V()),
    half = Math.tan(T.MathUtils.degToRad(camera.fov / 2)),
    fit = (box.getSize(V()).length() / 2 / (half * Math.min(1, camera.aspect))) * 1.25,
    distance = clamp(fit, 0.16, from.p.distanceTo(from.t)),
    card = $('pick'),
    low = card.classList.contains('kit-high') ? 0 : card.offsetHeight;
  // The open card covers the bottom of the stage, so the part sits above the middle.
  centre.addScaledVector(V(0, 1, 0).applyQuaternion(camera.quaternion), -(low / h) * distance * half);
  const away = from.p.clone().sub(from.t).setLength(distance);
  this.glide(from, { p: centre.clone().add(away), t: centre, z: 1 });
}
const crankTo = (angle) => {
  mixer.setTime(((((angle % 720) + 720) % 720) / 720) * duration);
  engine.updateMatrixWorld(true);
};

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
  software = isSoftware(renderer);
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
        const active = finish(mesh.material.clone());
        active.emissive.set(0xff630e);
        active.emissiveIntensity = 0.66;
        mats.set(mesh.material, { normal: finish(mesh.material.clone()), active });
      }
      materialBank.set(mesh, mats.get(mesh.material));
      mesh.material = materialBank.get(mesh).normal;
      meshes.set(mesh, { owner: p });
    });
  });
  const cardOf = ({ userData: d }) => {
    const sub = d.role === 'valve' ? d.valveType : '',
      key = keyOf(d.role, d.cylinder, sub);
    cards[key] ??= [title(d.role, d.cylinder, sub), parts[d.role][1]];
    return key;
  };
  components.forEach(cardOf);
  setupParts();
  setupLeaders();
  wire();
  kit = attach({
    canvas,
    stage,
    renderer,
    scene,
    camera,
    orbit: controls,
    root: engine,
    software,
    reduce,
    meshes,
    parts: cards,
    role: cardOf,
    wake: () => (redraw = true),
    view: () => mode,
    labels: () => true,
    selected: () => (selection ? keyOf(selection.role, selection.num, selection.sub) : null),
    current: () => theta,
    apply: crankTo,
    choose: (key) => {
      if (isolated) return;
      const [role, num, sub] = key ? key.split('|') : [];
      inspect(role, Number(num) || 0, sub);
    },
    frame: () => frameCamera('angle', false),
    hold: () => enablePlayback(false),
    handles: grips(),
  });
  kit.desk.zoomTo = zoomTo;
  refreshParts();
  updatePhase();
  resize();
  new ResizeObserver(resize).observe(stage);
  kit.render();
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
