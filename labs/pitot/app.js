import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import binary from './DA40-Pitot-Static.glb';
import { Flight } from './physics.js';
import { draw } from './draw.js';
const $ = (id) => document.getElementById(id),
  buttons = (id) => [...$(id).querySelectorAll('button')],
  put = (id, v) => {
    $(id).textContent = v;
  };
let s = new Flight(),
  paused = false,
  tour = false,
  elapsed = 0,
  dirty = true,
  last = 0,
  updateModel = () => {};
async function model() {
  const renderer = new T.WebGLRenderer({ canvas: $('model'), antialias: true, alpha: true });
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.001, 20),
    controls = new OrbitControls(cam, $('model'));
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const gen = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = gen.fromScene(room, 0.03).texture;
  gen.dispose();
  room.dispose();
  const sun = new T.DirectionalLight(0xfff6dc, 2);
  sun.position.set(-2, 3, 2);
  scene.add(sun);
  const { scene: root } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength), '');
  scene.add(root);
  const caps = [];
  root.traverse((o) => {
    if (o.userData.role?.startsWith('block')) caps.push(o);
  });
  controls.minZoom = 0.5;
  controls.maxZoom = 4;
  function render() {
    renderer.render(scene, cam);
    for (const [id, x, y, z, offset] of [
      ['tip', -0.454, 0, 0, -24],
      ['port', -0.235, -0.028, 0.034, 24],
      ['adc', 0.384, 0.12, 0.055, 0],
      ['stand', 0.371, -0.123, 0.056, 0],
    ]) {
      const p = new T.Vector3(x, y, z).project(cam),
        el = $(id);
      el.style.left =
        Math.max(36, Math.min($('stage').clientWidth - 36, ((p.x + 1) * $('stage').clientWidth) / 2)) + 'px';
      el.style.top =
        Math.max(
          10,
          Math.min($('stage').clientHeight - 10, ((1 - p.y) * $('stage').clientHeight) / 2 + offset),
        ) + 'px';
      el.hidden = Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05;
    }
  }
  function resize() {
    const w = $('stage').clientWidth,
      h = $('stage').clientHeight;
    renderer.setSize(w, h, false);
    const v = Math.max(0.47, (1.1 * h) / w);
    cam.left = (-v * w) / h / 2;
    cam.right = -cam.left;
    cam.top = v / 2;
    cam.bottom = -v / 2;
    cam.updateProjectionMatrix();
    render();
  }
  function home() {
    cam.position.set(-0.68, 0.35, 2);
    controls.target.set(0, 0, 0);
    cam.zoom = 1;
    cam.updateProjectionMatrix();
    controls.update();
    render();
  }
  $('home').onclick = home;
  controls.addEventListener('change', render);
  home();
  resize();
  new ResizeObserver(resize).observe($('stage'));
  let prev = -1;
  updateModel = () => {
    if (prev === s.mode) return;
    prev = s.mode;
    caps.forEach((o) => {
      o.scale.setScalar(1);
      o.visible = o.userData.role === 'blockP' ? [1, 2, 4].includes(s.mode) : [3, 4].includes(s.mode);
    });
    $('tip').style.color = [1, 2, 4].includes(s.mode) ? '#ff8f77' : '#6de7c1';
    $('port').style.color = [3, 4].includes(s.mode) ? '#ff8f77' : '#83bbff';
    $('adc').style.color = s.mode === 5 ? '#ff8f77' : 'white';
    render();
  };
  updateModel();
  $('loader').hidden = true;
}
function refresh() {
  const q = s.read(),
    m = s.mode;
  function active(el, b) {
    el.setAttribute('aria-pressed', b);
  }
  buttons('cases').forEach((el, i) => active(el, i === m));
  buttons('phase').forEach((el, i) => active(el, s.dir === 1 - i));
  active($('alt'), s.alt);
  for (const [id, v] of [
    ['height', s.h],
    ['speed', s.v],
    ['vs', s.rate],
  ])
    $(id).value = v;
  put('h', Math.round(s.h) + ' ft');
  put('v', Math.round(s.v) + ' kt');
  put('f', s.rate + ' fpm');
  for (const [id, p] of [
    ['pt', q.pt],
    ['ps', q.ps],
    ['diff', q.q],
  ])
    put(id, p.toFixed(1) + ' hPa');
  put('pause', paused ? 'Resume' : 'Pause');
  put('tour', tour ? 'End comparison' : 'Fly comparison');
  put('clock', tour ? Math.floor(elapsed) + ' / 140 s' : (s.dir > 0 ? '+' : '') + s.dir * s.rate + ' fpm');
  put(
    'lock',
    m >= 2 && m <= 4
      ? 'Captured at ' + Math.round(s.ref) + ' ft · ' + Math.round(s.speed) + ' kt'
      : m === 1
        ? 'Drain open'
        : m === 5
          ? 'Electrical fault'
          : 'Pressure lines clear',
  );
  put('feed', m === 5 ? 'ADC OFFLINE' : s.alt ? 'CABIN STATIC' : 'GDC 74A');
  put(
    'tag',
    (s.dir === 0 ? 'LEVEL' : s.dir > 0 ? 'CLIMB' : 'DESCENT') +
      '   /   ' +
      (s.alt ? 'CABIN STATIC' : 'PROBE STATIC'),
  );
  const titles = [
    'Both instruments follow the aircraft',
    'Inlet blocked, drain open',
    'Total pressure is trapped',
    'Static pressure is trapped',
    'Both pressures are trapped',
    'Only the digital air data is lost',
  ];
  const words = [
    'Airspeed uses the difference between total and static pressure. Altitude follows static pressure. The VSI follows how fast that pressure changes.',
    'The open drain lets total pressure fall to ambient. With a clear static source the airspeed indication falls to zero. Altitude and vertical speed still respond.',
    'As static pressure falls in a climb, indicated airspeed rises. Descending reverses the effect. Change speed in level flight and watch the airspeed stay fixed.',
    'The altimeters freeze and the VSI settles at zero. At constant baseline speed, airspeed reads low above the blockage altitude and high below it.',
    'Airspeed and altitude stay at the values captured when the lines sealed. The VSI settles at zero. Even the mechanical backups share these pressure errors.',
    'The PFD loses airspeed, altitude and vertical speed in this isolated ADC failure. The mechanical gauges still respond to pressure.',
  ];
  let lesson = words[m],
    title = titles[m];
  if (q.sealed && !s.alt && m === 2) {
    lesson =
      (s.h > s.ref + 1
        ? 'Above the blockage, static pressure has fallen. The larger pressure difference makes indicated airspeed rise.'
        : s.h < s.ref - 1
          ? 'Below the blockage, static pressure has risen. The smaller pressure difference makes indicated airspeed fall.'
          : 'At the blockage altitude, the airspeed stays at the captured value.') +
      ' In level flight, changing speed alone cannot move either airspeed indicator.';
  }
  if (s.alt) {
    title = 'Cabin pressure supplies static';
    lesson =
      'The assumed cabin pressure is 1 hPa below outside static, so indicated altitude reads slightly high. ' +
      (q.sealed
        ? 'Total pressure remains trapped, so airspeed still changes with altitude.'
        : m === 1
          ? 'The pitot inlet is still blocked. The small pressure difference comes from the cabin offset.'
          : m === 5
            ? 'The ADC is still offline. Only the backup readings respond.'
            : 'At the same total pressure, indicated airspeed also reads slightly high.');
  }
  if (q.q < -0.0001)
    lesson += ' Total pressure is below sensed static. The speed scale has reached its lower limit.';
  put('title', title);
  put('lesson', lesson);
  const err = (x) => (Math.round(x) > 0 ? '+' + Math.round(x) : String(Math.round(x)));
  put(
    'errors',
    'Standby error   ·   IAS ' +
      (q.q < -0.0001 ? 'off scale' : q.ias > 200 ? '>200 kt indicated' : err(q.ias - s.v) + ' kt') +
      '   /   ALT ' +
      err(q.altitude - s.h) +
      ' ft',
  );
  draw(s, q);
  updateModel();
}
function manual() {
  tour = false;
  dirty = true;
}
buttons('cases').forEach(
  (b, i) =>
    (b.onclick = () => {
      s.fail(i);
      dirty = true;
    }),
);
buttons('phase').forEach(
  (b, i) =>
    (b.onclick = () => {
      manual();
      s.dir = 1 - i;
      paused = false;
    }),
);
for (const [id, key] of [
  ['height', 'h'],
  ['speed', 'v'],
  ['vs', 'rate'],
])
  $(id).oninput = (e) => {
    manual();
    s[key] = +e.target.value;
    if (id === 'height') {
      s.dir = 0;
      s.vsi = 0;
    }
  };
$('alt').onclick = () => {
  const prev = s.read().altitude;
  s.toggle();
  s.vsi += ((s.read().altitude - prev) * 60) / 1.6;
  dirty = true;
};
$('reset').onclick = () => {
  manual();
  s = new Flight();
  paused = false;
  $('rate').value = 5;
  $('home').click();
};
$('pause').onclick = () => {
  paused = !paused;
  dirty = true;
};
$('guide').onclick = () => $('help').showModal();
$('tour').onclick = () => {
  if (tour) {
    manual();
    s.dir = 0;
    return;
  }
  tour = true;
  elapsed = 0;
  s = new Flight(s.mode);
  s.dir = 1;
  paused = false;
  dirty = true;
};
function loop(now) {
  const dt = Math.min(0.25, (now - last) / 1000) * Number($('rate').value);
  last = now;
  if (!paused && !document.hidden && !$('help').open && (tour || s.dir || Math.abs(s.vsi) > 0.1)) {
    if (tour) {
      elapsed = Math.min(140, elapsed + dt);
      let a = elapsed;
      s.dir = a < 30 ? 1 : a < 60 ? 0 : a < 120 ? -1 : 0;
      s.h = a < 30 ? 3000 + 10 * a : a < 60 ? 3300 : a < 120 ? 3300 - 10 * (a - 60) : 2700;
      s.v = a < 30 ? 100 : a < 45 ? 100 + (a - 30) * 2 : a < 60 ? 130 - (a - 45) * 2 : 100;
      s.vsi += ((s.read().trap ? 0 : s.dir * 600) - s.vsi) * (1 - Math.exp(-dt / 1.6));
      if (a >= 140) {
        tour = false;
        s.vsi = 0;
      }
    } else s.advance(dt);
    dirty = true;
  }
  if (dirty) {
    refresh();
    dirty = false;
  }
  requestAnimationFrame(loop);
}
model().catch((e) => {
  put('loader', '3D view needs WebGL 2');
  console.error(e);
});
requestAnimationFrame(loop);
