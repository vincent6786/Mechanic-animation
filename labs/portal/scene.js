// Draws the pictures of the system map on the home page: the painted aircraft and one close-up for each
// system inside a glass aircraft. All pictures share one camera, so the page can glide from the whole
// aircraft into a close-up. portal/build.mjs opens this page, saves the pictures and writes map.json with
// the positions of labels and moving lines.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { finish, studio } from '../kit/look.js';
import fuelMotion from '../fuel/assets/motion.json';
import airPaths from '../build/portal/paths.json';

const V = (...a) => new T.Vector3(...a);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(20, 1, 0.5, 80),
  renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.autoClear = false;
document.body.append(renderer.domElement);
const nodes = new Map(); // model:name → meshes

async function load(url) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return (await loader.parseAsync(await (await fetch(url)).arrayBuffer(), '')).scene;
}
const key = new T.DirectionalLight(0xfff3e2, 2.3),
  sun = new T.DirectionalLight(0xffffff, 0);
function lights() {
  for (const [l, p] of [
    [key, [-6, 9, -3.5]],
    [sun, [-1.2, 12, 2.2]],
  ]) {
    l.position.set(...p);
    l.target.position.set(0, 0.6, 3.6);
    l.castShadow = true;
    l.shadow.mapSize.set(4096, 4096);
    Object.assign(l.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 26 });
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.012;
    scene.add(l, l.target);
  }
  const fill = new T.DirectionalLight(0xb9d8ff, 0.7),
    rim = new T.DirectionalLight(0xffffff, 1.3);
  fill.position.set(-7, 1.5, -8);
  rim.position.set(5, 5, 13);
  scene.add(fill, rim);
}
const layerOf = (o) => {
  for (; o; o = o.parent) if (o.userData.layer) return parseInt(o.userData.layer);
  return 0;
};

// Glass: bright where the surface turns away from the camera. Only the nearest surface counts.
const shell = new T.ShaderMaterial({
  transparent: true,
  side: T.DoubleSide,
  uniforms: { tint: { value: new T.Color(0x6fc3f2) } },
  vertexShader: `varying vec3 vN; varying vec3 vP;
void main(){ vec4 p = modelViewMatrix * vec4( position, 1.0 ); vP = p.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform vec3 tint; varying vec3 vN; varying vec3 vP;
void main(){
  float f = 1.0 - abs( dot( normalize( vN ), normalize( vP ) ) );
  float a = 0.05 + 0.2 * pow( f, 1.7 ) + 0.9 * pow( f, 5.0 );
  gl_FragColor = vec4( mix( tint * 0.75, vec3( 0.86, 0.96, 1.0 ), pow( f, 2.6 ) ), min( a, 1.0 ) );
  #include <colorspace_fragment>
}`,
});
const depthOnly = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });

// Lists in millimetres: right, aft, up.
const mm = (list) => list.map(([x, aft, up]) => V(x, up, aft).multiplyScalar(0.001));
const tube = (points, r, color, glow = 0.35) => {
  const m = new T.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2, emissive: color, emissiveIntensity: glow });
  return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points, false, 'centripetal'), 200, r, 12), m);
};
const block = (at, size, color, r = 0.012) => {
  const m = new T.Mesh(new RoundedBoxGeometry(...size, 3, r), new T.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.15 }));
  m.position.copy(at);
  return m;
};

const drum = (at, r, long, color) => {
  const m = new T.Mesh(
    new T.CylinderGeometry(r, r, long, 36).rotateX(Math.PI / 2),
    new T.MeshStandardMaterial({ color, metalness: 0.8, roughness: 0.32 }),
  );
  m.position.copy(at);
  return m;
};

async function start() {
  const [air, fuel, cabin] = await Promise.all([
    load('/aircraft/assets/DA40-180.glb'),
    load('/fuel/assets/DA40-Fuel.glb'),
    load('/build/portal/DA40-Cabin.glb'),
  ]);
  studio(renderer, scene, 0.6);
  lights();
  for (const [name, root] of Object.entries({ air, fuel, cabin })) {
    scene.add(root);
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isMesh) return;
      const glass = o.material.transparent || o.material.transmission > 0;
      o.material = o.material.clone();
      if (!glass) finish(o.material);
      o.castShadow = !glass;
      o.receiveShadow = true;
      let owner = o;
      while (owner.parent && !owner.userData.role && !owner.userData.layer && owner.parent !== root) owner = owner.parent;
      Object.assign(o.userData, { layerNo: layerOf(o), base: o.material, owner: owner.name || o.name, part: owner.userData.role });
      const id = name + ':' + o.userData.owner;
      if (!nodes.has(id)) nodes.set(id, []);
      nodes.get(id).push(o);
    });
  }
  window.ready = true;
}

// ------------------------------------------------------------------------------------ what to show
const BODY = [10, 11, 12, 13, 14, 15, 16, 23, 24];
const named = (model, test) =>
  [...nodes].flatMap(([k, list]) => (k.startsWith(model + ':') && test(k.slice(model.length + 1), list[0]) ? list : []));
const layer = (model, ...n) => named(model, (_, m) => n.includes(m.userData.layerNo));
const box = (list) => list.reduce((b, m) => b.expandByObject(m, true), new T.Box3());
const middle = (id) => box(nodes.get(id)).getCenter(V());
// Both ends of a straight rod.
const ends = (id) => {
  const p = [],
    far = (from) => p.reduce((a, b) => (b.distanceToSquared(from) > a.distanceToSquared(from) ? b : a), p[0]);
  for (const m of nodes.get(id)) {
    const a = m.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) p.push(V().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld));
  }
  const a = far(p[0]);
  return [a, far(a)];
};
const nearFirst = (list, to) => (list[0].distanceTo(to) > list[1].distanceTo(to) ? [list[1], list[0]] : list);
const fuelPath = (k) => fuelMotion.paths[k].points.map(([x, y, z]) => V(x, z, -y).multiplyScalar(0.001));
const airflow = (kinds) => airPaths.flows.filter((f) => kinds.includes(f.kind)).map((f) => f.p.map(([x, y, z]) => V(x, z, -y)));

const AMBER = 0xffb84d,
  BLUE = 0x5db8ff;
// Wire and line routes that the aircraft model does not have. The routes are illustrative.
const routes = {
  battery: mm([[330, 1130, 960], [300, 1230, 900], [180, 1400, 960], [90, 1600, 1060]]),
  alternator: mm([[170, 600, 850], [330, 760, 830], [340, 1060, 850], [250, 1300, 900], [120, 1600, 1040]]),
  starter: mm([[320, 1100, 960], [300, 860, 820], [120, 520, 880]]),
  flaps: mm([[60, 1700, 960], [40, 1900, 640], [30, 2400, 590], [30, 3060, 610]]),
  lightL: mm([[0, 2300, 600], [-560, 2600, 610], [-2400, 2760, 750], [-5560, 2640, 1060]]),
  lightR: mm([[0, 2300, 600], [560, 2600, 610], [2400, 2760, 750], [5560, 2640, 1060]]),
  total: mm([[-3300, 2700, 700], [-2300, 2600, 712], [-620, 2420, 612], [-360, 1960, 760], [-300, 1740, 1080]]),
  steady: mm([[-3300, 2750, 690], [-2300, 2665, 700], [-600, 2480, 596], [-320, 2010, 750], [-240, 1750, 1080]]),
};
const brake = (d) =>
  [
    [[272 + d * 92, 1497, 768], [272 + d * 92, 1449, 850], [202 + d * 92, 1449, 878], [-202 + d * 92, 1449, 878], [-272 + d * 92, 1449, 850], [-272 + d * 92, 1497, 768]],
    [[-272 + d * 92, 1497, 676], [-272 + d * 92, 1560, 628], [d * 80 - 60, 1700, 622 + d * 8], [d * 30, 1826, 622]],
    [[d * 30, 1884, 622], [d * 92, 1990, 578], [d * 263, 2232, 572], [d * 390, 2930, 612]],
  ].map(mm);
const cable = (s) =>
  mm([[s * 364, 1500, 795], [s * 369, 1843, 692], [s * 302, 2573, 596], [s * 245, 3410, 679], [s * 145, 4440, 914], [s * 89, 5700, 996], [s * 69, 7110, 1025], [s * 105, 7560, 1040]]);
const axis = [
  [/^(Aileron|Roll|Stick_output|Lateral|Control_stick)/, 0x40cff6],
  [/^(Elevator|Pitch_(?!trim)|Pitch_gimbal)/, 0xff9b56],
  [/^(Rudder|Cable_|Pedal|Toe_brake)/, 0xff83af],
  [/^Flap/, 0xf5ce62],
  [/^(Trim|Pitch_trim)/, 0xbf9afc],
];

// crop: centre in percent of the picture and zoom. lines: [colour, points]. labels: [text, point, side].
const systems = {
  engine: {
    crop: [33, 60, 2.5],
    parts: () => layer('air', 1, 2, 3, 4),
    labels: [['Rocker cover', 'air:Rocker_cover_2', 'r'], ['Magnetos', 'air:Magneto_L', 't'], ['Crankcase', 'air:Split_crankcase', 't'], ['Oil sump', 'air:Wet_sump', 'b']],
  },
  propeller: {
    crop: [31, 61, 2.1],
    parts: () => [...layer('air', 24), ...named('air', (n) => /^(governor_|Governor)/.test(n))],
    colour: (n) => /^(governor|Governor)/.test(n) && 0x8fb4ff,
    glow: 0.4,
    lines: () => [[0x8fb4ff, Array.from({ length: 61 }, (_, i) => V(Math.sin(i * 0.10472) * 0.96, 1.12 + Math.cos(i * 0.10472) * 0.96, 0.27))]],
    labels: [['Blade', 'air:MT_blade_1', 'l'], ['Hub and spinner', 'air:Spinner', 'l'], ['Propeller lever', 'air:Governor_lever', 'r']],
  },
  fuel: {
    crop: [46, 55, 1.72],
    parts: () => layer('fuel', 32, 33, 34, 35).filter((m) => !/flow/.test(m.userData.owner)),
    colour: (n) => /_cells/.test(n) && AMBER,
    glow: 0.3,
    lines: () => [
      ...['Left_pickup', 'Selected_feed', 'Filtered_supply', 'Pump_inlet', 'Unmetered', 'Metered_feed'].map((k) => [AMBER, fuelPath(k)]),
      ...[1, 2, 3, 4].map((i) => [0x7debd3, fuelPath('Line_' + i)]),
    ],
    labels: [['Right tank', 'fuel:Right_cells', 't'], ['Left tank', 'fuel:Left_cells', 'r'], ['Selector', 'fuel:Selector_handle', 't'], ['Gascolator', 'fuel:Gascolator', 'b'], ['Electric pump', 'fuel:Electric_boost', 'b'], ['Fuel servo', 'fuel:Fuel_servo', 'b']],
  },
  controls: {
    crop: [50, 50, 1.08],
    parts: () => [
      ...named('air', (n, m) => [16, 20].includes(m.userData.layerNo) && !/^(Brake|Parking|throttle|governor|mixture)/.test(n)),
      ...named('air', (n) => /^(Control_stick|Pitch_gimbal|Pedal_arm|Toe_brake|Pitch_trim)/.test(n)),
    ],
    colour: (n) => axis.find(([r]) => r.test(n))?.[1],
    glow: 0.42,
    lines: () => {
      const hub = V(0, 0.65, 2.6);
      return [
        ...['L', 'R'].map((s) => [0x40cff6, nearFirst(ends('air:Aileron_span_' + s), hub)]),
        ...[1, 2, 3].map((i) => [0xff9b56, nearFirst(ends('air:Elevator_pushrod_' + i), V(0.05, 0.6, 2.1))]),
        ...[-1, 1].map((s) => [0xff83af, cable(s)]),
      ];
    },
    labels: [['Aileron', 'air:Aileron_L', 't'], ['Flap', 'air:Flap_L', 't'], ['Elevator', 'air:Elevator', 't'], ['Rudder', 'air:Rudder', 'r'], ['Sticks', 'air:Control_stick_L', 't'], ['Pedals', 'air:Pedal_arm_L_L', 'l'], ['Aileron', 'air:Aileron_R', 't']],
  },
  electrical: {
    crop: [46, 56, 1.3],
    parts: () => named('air', (n) => /^(Starter_motor|Flight_display|Map_display|Instrument_panel|Flap_motor|Upturned_tip)/.test(n)),
    glow: 0.12,
    extra: () => [
      block(V(0.33, 1.02, 1.12), [0.13, 0.17, 0.2], 0x2f6fb5),
      block(V(0.33, 1.115, 1.12), [0.134, 0.03, 0.204], 0x16222d),
      drum(V(0.17, 0.85, 0.55), 0.072, 0.13, 0xc9d4da),
      ...Object.entries(routes).filter(([k]) => !/total|steady/.test(k)).map(([k, p]) => tube(p, 0.011, k === 'battery' || k === 'starter' ? BLUE : 0x71e3cf, 0.8)),
    ],
    lines: () => [[0xffffff, routes.battery], [0xffffff, routes.alternator], [0xffffff, routes.flaps], [0xffffff, routes.lightL], [0xffffff, routes.lightR]],
    labels: [['Alternator', V(0.17, 0.85, 0.55), 'b'], ['Battery', V(0.33, 1.05, 1.12), 't'], ['G1000 displays', 'air:Flight_display', 't'], ['Flap motor', 'air:Flap_motor', 't'], ['Position light', V(-5.9, 1.12, 2.62), 't']],
  },
  avionics: {
    crop: [51, 60, 1.42],
    parts: () => layer('air', 18),
    glow: 0.1,
    extra: () => [tube(routes.total, 0.012, AMBER, 0.8), tube(routes.steady, 0.012, BLUE, 0.8)],
    lines: () => [[0xffffff, routes.total], [0xffffff, routes.steady]],
    labels: [['PFD', 'air:Flight_display', 't'], ['MFD', 'air:Map_display', 'l'], ['Pitot-static probe', V(-3.3, 0.7, 2.7), 'b']],
  },
  brakes: {
    crop: [47, 60, 2],
    parts: () => named('air', (n, m) => (m.userData.layerNo === 22 && !/Nose|Caster/.test(n)) || /^(Brake|Parking|Toe_brake|Pedal_arm)/.test(n)),
    colour: (n) => /line|Parking/.test(n) && 0xff7f73,
    glow: 0.35,
    lines: () => [-1, 1].flatMap((d) => brake(d).map((p) => [0xffffff, p])),
    labels: [['Toe pedals', 'air:Toe_brake_R_R', 't'], ['Parking valve', 'air:Parking_brake_valve', 'b'], ['Disc brake', 'air:Left_caliper', 'r'], ['Disc brake', 'air:Right_caliper', 't']],
  },
  cabin: {
    crop: [42, 50, 2.05],
    parts: () => [...named('cabin', () => true), ...named('air', (n) => /^Seat|^Cabin_floor/.test(n))],
    glow: 0.04,
    lines: () => [
      ...airflow(['heated', 'admit', 'glass', 'floor']).map((p) => [0xff9a4d, p]),
      ...airflow(['vent']).map((p) => [0x7bd0ff, p]),
    ],
    labels: [['Heat exchanger', V(0, 0.7, 0.9), 'l'], ['Heat valve', V(-0.117, 0.816, 1.2), 'l'], ['Canopy defrost', V(0, 1.45, 1.62), 't'], ['Fresh air inlet', V(-0.82, 0.625, 2.2), 'b'], ['Roll bar outlets', V(0, 1.76, 2.75), 't']],
  },
};
const spots = {
  engine: V(0, 1.36, 0.72),
  propeller: V(0, 1.12, 0.12),
  fuel: V(-1.75, 0.86, 2.55),
  controls: V(-0.02, 1.62, 7.72),
  electrical: V(-0.42, 1.06, 1.22),
  avionics: V(-0.1, 1.42, 1.72),
  brakes: V(-1.42, 0.34, 2.72),
  cabin: V(0.05, 1.72, 2.6),
};

// ------------------------------------------------------------------------------------------ camera
const view = { dir: V(-0.98, 0.6, -1.12), target: V(-0.25, 0.7, 3.35), width: 11.9 },
  ASPECT = 2.1;
function aim() {
  camera.aspect = ASPECT;
  const d = view.width / ASPECT / (2 * Math.tan((camera.fov * Math.PI) / 360));
  camera.position.copy(view.target).addScaledVector(view.dir.clone().normalize(), d);
  camera.lookAt(view.target);
  camera.clearViewOffset();
  camera.updateMatrixWorld(true);
}
const spot = (p) => {
  const v = (typeof p === 'string' ? middle(p) : p.clone()).project(camera);
  return [50 + v.x * 50, 50 - v.y * 50];
};
const round = (n) => +n.toFixed(2),
  hex = (c) => '#' + c.toString(16).padStart(6, '0');
// Everything app.js needs to know about the pictures, in percent of the whole picture.
window.map = () => {
  aim();
  const line = (points) => {
    const p = points.map(spot),
      out = [p[0]];
    for (const q of p.slice(1)) if (Math.hypot(q[0] - out.at(-1)[0], q[1] - out.at(-1)[1]) > 0.35) out.push(q);
    if (out.length < 2) out.push(p.at(-1));
    return 'M' + out.map((q) => round(q[0]) + ' ' + round(q[1] / ASPECT)).join('L');
  };
  return Object.fromEntries(
    Object.entries(systems).map(([k, s]) => [
      k,
      {
        spot: spot(spots[k]).map(round),
        crop: s.crop,
        labels: s.labels.map(([t, p, side]) => [t, ...spot(p).map(round), side]),
        lines: (s.lines?.() ?? []).map(([c, p]) => [hex(c), line(p)]),
      },
    ]),
  );
};

const floor = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 1 }));
floor.receiveShadow = true;
scene.add(floor);
const shot = (w, h) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
    g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  return { c, g };
};
const pass = (show, over = null) => {
  for (const m of [...nodes.values()].flat()) m.visible = show.has(m);
  scene.overrideMaterial = over;
  renderer.render(scene, camera);
  scene.overrideMaterial = null;
};
window.draw = (name, w, h, over = 2) => {
  aim();
  const s = systems[name],
    { c, g } = shot(w, h);
  if (s) {
    // The close-up is an exact cut-out of the whole picture. It is taller, for narrow screens.
    const full = w * s.crop[2] * 0.92,
      fh = full / ASPECT;
    camera.setViewOffset(full, fh, (full * s.crop[0]) / 100 - w / 2, (fh * s.crop[1]) / 100 - h / 2, w, h);
  }
  renderer.setPixelRatio(1);
  renderer.setSize(w * over, h * over, false);
  renderer.setClearColor(0, 0);
  for (const m of [...nodes.values()].flat()) m.material = m.userData.base;
  floor.visible = false;
  if (!s) {
    const show = new Set(layer('air', ...BODY, 17, 18, 19, 22, 26));
    // Shadow on the ground from above, softened, below the aircraft.
    renderer.clear();
    floor.visible = true;
    key.castShadow = false;
    sun.castShadow = true;
    sun.intensity = 1;
    const hide = [...show].map((m) => [m, m.material]);
    for (const [m] of hide) m.material = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    pass(show);
    for (const [m, was] of hide) m.material = was;
    g.filter = `blur(${w / 170}px)`;
    g.globalAlpha = 0.55;
    g.drawImage(renderer.domElement, 0, 0, w, h);
    g.filter = 'none';
    g.globalAlpha = 1;
    floor.visible = false;
    key.castShadow = true;
    sun.castShadow = false;
    sun.intensity = 0;
    renderer.clear();
    pass(show);
    g.drawImage(renderer.domElement, 0, 0, w, h);
    return c.toDataURL('image/png');
  }
  const show = new Set(s.parts());
  for (const m of show) {
    const tint = s.colour?.(m.userData.owner);
    m.material = m.userData.base.clone();
    m.material.onBeforeCompile = m.userData.base.onBeforeCompile;
    m.material.customProgramCacheKey = m.userData.base.customProgramCacheKey;
    if (tint) {
      m.material.color.set(tint);
      m.material.emissive.set(tint);
    } else if (s.glow && !m.material.transparent) m.material.emissive.copy(m.material.color);
    if (s.glow && !m.material.transparent) m.material.emissiveIntensity = s.glow;
  }
  const more = s.extra?.() ?? [];
  scene.add(...more);
  sun.castShadow = false;
  renderer.clear();
  pass(show);
  scene.remove(...more);
  g.drawImage(renderer.domElement, 0, 0, w, h);
  const body = new Set(layer('air', ...BODY, 22));
  renderer.clear();
  pass(body, depthOnly);
  pass(body, shell);
  g.drawImage(renderer.domElement, 0, 0, w, h);
  return c.toDataURL('image/png');
};
window.systems = Object.keys(systems);
window.names = () => [...nodes.keys()];
start().catch((e) => {
  console.error(e);
  window.failed = String(e);
});
