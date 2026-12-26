// The 3D teaching layout: probe, lines, cutaway instruments and the parts the student operates.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { attach, finish, isSoftware, studio } from '../kit/index.js';
import binary from './DA40-Pitot-Static.glb';

const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// Layout positions are in mm: x aft, z up, y away from the viewer.
const V = (x, z, y = 0) => new T.Vector3(x, z, -y).multiplyScalar(0.001);
// Hose colours as on the aircraft: pitot green, static blue.
const GREEN = 0x2fc974,
  BLUE = 0x3b9bff,
  HELD = 0xffa21e,
  DATA = 0xcfe0ec,
  IDLE = 0x50677a;

const parts = {
  wing: ['Left wing', 'The probe hangs under the left wing. Both pressure lines run through the wing to the wing root and on to the cockpit.'],
  probe: ['Pitot-static probe', 'One heated blade under the left wing. It has one opening for total pressure and two for static pressure.'],
  skin: ['Pitot-static probe', 'The probe from outside. All three openings are in its edges. Press Cut open to look inside again.'],
  pitot: ['Pitot opening', 'In the leading edge of the blade. It faces forward and catches total pressure: static pressure plus the pressure from forward speed.'],
  ports: ['Static holes', 'One is in the lower edge of the blade and one in the rear edge. Together they give the static pressure.'],
  drain: ['Drain hole', 'Lets water out of the pitot channel. The flight manual description does not name one. It is here to compare a blocked inlet with an open drain and with a closed one.'],
  heater: ['Probe heater', 'Electric heat warms the whole blade and keeps ice from closing the openings. It does not change the pressures.'],
  cover: ['Inlet blockage', 'Click to block or clear the pitot opening. It stands for ice, an insect or a forgotten cover.'],
  drainplug: ['Drain blockage', 'With inlet and drain blocked, the total pressure is trapped in the line.'],
  tape: ['Static blockage', 'Closes both static holes. The static line then keeps the pressure from that moment.'],
  filter: ['Filters', 'They keep dirt and water away from the instruments. On the aircraft you can reach them at the wing root.'],
  tee: ['T-pieces', 'Plastic push-fit connectors join the flexible hoses.'],
  trap: ['Water trap', 'At the lowest part of each hose, below the pilot’s seat, two T-pieces make a second run. Water stays in the lower run. The pressure goes through the upper run.'],
  stall: ['Stall warning hole', 'In the left wing leading edge. It gives suction to the stall warning. It is separate from the pitot-static system.'],
  asi: ['Standby airspeed indicator', 'Total pressure fills the capsule. Static pressure fills the case. The difference moves the pointer. It needs no electricity to measure.'],
  alt: ['Standby altimeter', 'A sealed capsule sits in a case at static pressure. Lower pressure lets the capsule expand. It needs no electricity to measure.'],
  pfd: ['Primary flight display', 'Shows airspeed, altitude and vertical speed from the air data computer. No pressure line goes to it. The aircraft has no standby instrument for vertical speed.'],
  data: ['Data cable', 'Carries the measured values to the PFD as digital data. It is not a pressure line.'],
  adc: ['GDC 74A air data computer', 'Measures both pressures electronically and sends the values to the PFD. On the aircraft it sits behind the instrument panel.'],
  valve: ['Alternate static valve', 'Optional, below the instrument panel on the pilot’s side. Closed: the lever lies along the aircraft. Open: the static hose takes cabin air. The placard says to close the emergency window and the cockpit vent then.'],
  cabin: ['Cabin air opening', 'The alternate source. Cabin pressure here is a little below outside, so the altimeter reads high.'],
  switch: ['Pitot heat switch', 'Switches the probe heater on and off. With the heat off, the PFD shows PITOT OFF.'],
  breaker: ['Pitot heat breaker', 'Protects the heater circuit. Click it to pull it. The heater then has no power and the PFD shows PITOT FAIL.'],
  wire: ['Heater wire', 'Carries electric power to the probe heater. It is not a pressure line.'],
  panel: ['Instrument panel', 'The two standby instruments are shown cut open, so you can see the capsules inside.'],
  rail: ['Altitude scale', 'Drag the small aircraft up or down to climb or descend. Marks are 1,000 ft apart.'],
  total: ['Pitot hose', 'Green, as on the aircraft. It carries total pressure from the pitot opening to the standby airspeed indicator and the air data computer.'],
  static: ['Static hose', 'Blue, as on the aircraft. It carries static pressure to both standby instruments and the air data computer.'],
};

// [text, x, z, views, colour, shown on a narrow screen]
const labels = [
  ['Pitot opening', -374, 4, 'system probe', '#86ecb0', 1],
  ['Static hole', -172, 10, 'probe', '#8ec4ff', 1],
  ['Static hole', -226, -68, 'probe', '#8ec4ff', 1],
  ['Static holes', -166, -20, 'system', '#8ec4ff', 1],
  ['Drain hole', -322, -80, 'probe', '#dfe9f2'],
  ['Heater', -198, 70, 'probe', '#dfe9f2'],
  ['Left wing', -330, 240, 'system probe', '#dfe9f2', 1],
  ['Stall warning · separate', -458, 146, 'system probe', '#c8d5df'],
  ['Filters', 24, 156, 'system', '#dfe9f2'],
  ['Water traps', -84, -196, 'system', '#dfe9f2', 1],
  ['Pitot hose', -76, 6, 'traps', '#86ecb0', 1],
  ['Upper run', 13, -18, 'traps', '#dfe9f2', 1],
  ['Lower run', 13, -110, 'traps', '#dfe9f2', 1],
  ['Static hose', -138, -96, 'traps', '#8ec4ff', 1],
  ['Lower run', -36, -192, 'traps', '#dfe9f2', 1],
  ['Below the pilot’s seat', -36, -213, 'traps', '#c8d5df', 1],
  ['Airspeed', 165, 80, 'system instruments', '#fff', 1],
  ['Altimeter', 310, 80, 'system instruments', '#fff', 1],
  ['Standby', 238, -74, 'system instruments', '#c8d5df', 1],
  ['PFD', 455, 80, 'system instruments', '#fff', 1],
  ['GDC 74A', 588, 84, 'system instruments', '#fff', 1],
  ['Pitot hose', 310, 133, 'system instruments', '#86ecb0'],
  ['Static hose', 440, -143, 'system instruments', '#8ec4ff', 1],
  ['Alternate static', 66, -230, 'system instruments', '#fff', 1],
  ['Alternate static', 196, -160, 'traps', '#fff', 1],
  ['Breaker', 262, -238, 'system instruments', '#dfe9f2'],
  ['Pitot heat', 484, -190, 'system instruments', '#fff', 1],
  ['Drag to climb', 670, 200, 'system', '#8fe9d8'],
];
// Centre and size in mm of each view.
const frames = {
  system: [146, 2, 1190, 500],
  probe: [-270, 44, 330, 312],
  traps: [-2, -88, 330, 260],
  instruments: [335, -50, 620, 390],
};

// A tube along straight runs with rounded corners.
function tube(points, radius) {
  const path = new T.CurvePath(),
    p = points.map(([x, z, y]) => V(x, z, y ?? 0));
  let from = p[0];
  for (let i = 1; i < p.length; i++) {
    const end = p[i];
    if (i === p.length - 1) path.add(new T.LineCurve3(from, end));
    else {
      const cut = (a) => {
        const d = a.clone().sub(end);
        return end.clone().add(d.setLength(Math.min(0.012, d.length() / 2)));
      };
      const a = cut(from),
        b = cut(p[i + 1]);
      path.add(new T.LineCurve3(from, a));
      path.add(new T.QuadraticBezierCurve3(a, end, b));
      from = b;
    }
  }
  return new T.TubeGeometry(path, Math.ceil(path.getLength() * 500), radius / 1000, 12, false);
}
function lineMaterial(length) {
  return new T.ShaderMaterial({
    uniforms: {
      color: { value: new T.Color() },
      level: { value: 0.5 },
      phase: { value: 0 },
      run: { value: 0 },
      length: { value: length },
      water: { value: -1000 },
    },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying float vH;
void main() {
  vUv = uv;
  vH = position.y * 1000.0;
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `uniform vec3 color;
uniform float level, phase, run, length, water;
varying vec2 vUv; varying vec3 vN; varying float vH;
void main() {
  float face = abs(vN.z);
  float k = fract((vUv.x * length - phase) / 0.085);
  float dash = run * smoothstep(0.35, 0.8, k) * (1.0 - smoothstep(0.86, 0.98, k));
  vec3 c = color * (0.22 + 0.9 * level) * (0.5 + 0.5 * face) + vec3(pow(face, 12.0) * 0.18);
  c = mix(c, vec3(1.0), dash * 0.85);
  // Water that stays in the lower run, below the height given in mm.
  float wet = 1.0 - smoothstep(water - 0.5, water + 0.5, vH);
  c = mix(c, vec3(0.6, 0.86, 0.98) * (0.4 + 0.6 * face) + pow(face, 10.0) * 0.25, wet * 0.86);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
}
// [group, role, points, radius, top of the water]. Each runs from its source toward the instruments.
const runs = [
  ['total', 'total', [[-306, -22], [-288, -22], [-288, 190], [-30, 190], [-30, -40], [56, -40], [56, 114], [588, 114], [588, 58]], 6.5],
  ['total', 'total', [[-288, -52], [-288, -22]], 3.6],
  ['total', 'trap', [[-10, -40], [-10, -88], [36, -88], [36, -40]], 6.5, -68],
  ['total', 'total', [[56, -20], [138, -20]], 6.5],
  ['static', 'static', [[-250, -47], [-250, 174], [-92, 174], [-92, -122], [588, -122], [588, -58]]],
  ['static', 'static', [[-216, 10], [-250, 10]], 3.6],
  ['static', 'trap', [[-62, -122], [-62, -170], [-10, -170], [-10, -122]], 6, -150],
  ['static', 'static', [[165, -122], [165, -58]]],
  ['static', 'static', [[310, -122], [310, -58]]],
  ['static', 'static', [[60, -122], [60, -142]]],
  ['cabin', 'cabin', [[60, -194], [60, -176]]],
  ['data', 'data', [[550, 34, 18], [536, 34, 18], [536, 14, 18], [520, 14, 18]], 3],
];

export async function scene3d({ flight, power, operate, manual }) {
  const canvas = $('model'),
    stage = $('stage'),
    reduce = matchMedia('(prefers-reduced-motion: reduce)').matches,
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }),
    software = isSoftware(renderer),
    scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20),
    orbit = new OrbitControls(camera, canvas);
  renderer.setPixelRatio(software ? 1 : Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  studio(renderer, scene);
  const sun = new T.DirectionalLight(0xfff2dc, 1.5);
  sun.position.set(-1, 2, 2);
  scene.add(sun);
  const { scene: root } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength), '');
  scene.add(root);
  root.updateMatrixWorld(true);

  const meshes = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !owner.userData.role) owner = owner.parent;
    if (!owner) return;
    o.material = finish(o.material.clone());
    const role = owner.userData.role;
    if (role === 'wing') {
      Object.assign(o.material, { transparent: true, opacity: 0.2, depthWrite: false });
    }
    meshes.set(o, { owner, role });
  });
  // Moving parts turn about their own point, so each gets a pivot there.
  const piv = (name, x, z, y = 0) => {
    const g = new T.Group();
    g.name = name + '_pivot';
    g.position.copy(V(x, z, y));
    root.add(g);
    g.updateMatrixWorld();
    g.attach(root.getObjectByName(name));
    g.userData.home = g.position.clone();
    return g;
  };
  const cover = piv('Cover', -312, -22),
    plug = piv('Drain_plug', -288, -61),
    tape = piv('Tape', -214.8, -36),
    lever = piv('Alt_lever', 60, -160, -21),
    rocker = piv('Switch_rocker', 362, -176, -2),
    button = piv('Breaker_button', 262, -190, 4),
    plane = piv('Plane', 680, -30, -6),
    capsules = ['asi', 'alt'].map((k, i) => piv('Capsule_' + k, [136, 281][i], -20)),
    needles = ['asi', 'alt'].map((k, i) => piv('Needle_' + k, [165, 310][i], 12, -8)),
    skin = [...meshes].find(([, m]) => m.role === 'skin')[0];

  const lines = runs.map(([group, role, points, radius = 6, water]) => {
    const geometry = tube(points, radius),
      length = geometry.parameters.path.getLength(),
      mesh = new T.Mesh(geometry, lineMaterial(length));
    mesh.userData.role = role;
    root.add(mesh);
    meshes.set(mesh, { owner: mesh, role: mesh.userData.role });
    return { group, u: mesh.material.uniforms, water, low: Math.min(...points.map((p) => p[1])) - radius - 1 };
  });
  const heater = [...meshes].filter(([, m]) => m.role === 'heater').map(([mesh]) => mesh);
  for (const mesh of heater) mesh.material.emissive.set(0xff5a14);

  // The picture on the PFD: the flat drawing of the page above a plain compass.
  const sheet = document.createElement('canvas'),
    pen = sheet.getContext('2d'),
    picture = new T.CanvasTexture(sheet),
    screen = new T.Mesh(new T.PlaneGeometry(0.112, 0.082), new T.MeshBasicMaterial({ map: picture, toneMapped: false }));
  sheet.width = 560;
  sheet.height = 410;
  picture.colorSpace = T.SRGBColorSpace;
  picture.anisotropy = 4;
  screen.position.copy(V(455, 8, 3.8));
  screen.userData.role = 'pfd';
  root.add(screen);
  meshes.set(screen, { owner: screen, role: 'pfd' });
  function paint() {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = '#0b1119';
    pen.fillRect(0, 0, 560, 410);
    pen.drawImage($('pfd'), 18, 24, 1164, 432, 0, 0, 560, 212);
    pen.translate(253, 318);
    pen.strokeStyle = pen.fillStyle = '#f7fcff';
    pen.textAlign = 'center';
    pen.font = '500 17px Plex, monospace';
    for (let i = 0; i < 36; i++) {
      pen.fillRect(-1, -84, 2, i % 3 ? 7 : 12);
      if (i % 9 === 0) pen.fillText('NESW'[i / 9], 0, -56);
      pen.rotate(Math.PI / 18);
    }
    pen.beginPath();
    pen.moveTo(0, -20);
    pen.lineTo(0, 20);
    pen.moveTo(-17, -3);
    pen.lineTo(17, -3);
    pen.moveTo(-8, 17);
    pen.lineTo(8, 17);
    pen.lineWidth = 3;
    pen.stroke();
    picture.needsUpdate = true;
  }

  let kit,
    view = 'system',
    selected = null,
    showLabels = true,
    dirty = true,
    closed = false,
    wet = false;
  const wake = () => (dirty = true);
  const current = () => ({
    h: flight().h,
    inlet: +flight().inlet,
    drain: +flight().drain,
    port: +flight().port,
    alt: +flight().alt,
    heat: +power().heat,
    cb: +power().out,
    skin: +closed,
    water: +wet,
  });
  // Places the moving parts for a state. Also used by the kit to find the path of a grabbed part.
  function apply(s) {
    const live = kit && s.live;
    const at = (key) => (live ? kit.ease(key, s[key]) : s[key]);
    const park = (g, k, x, z) => g.position.copy(g.userData.home).add(V(x * (1 - k), z * (1 - k)));
    park(cover, at('inlet'), -48, -34);
    park(plug, at('drain'), -6, -42);
    park(tape, at('port'), 46, -52);
    const cloth = at('skin');
    skin.visible = cloth > 0.02;
    skin.material.transparent = cloth < 1;
    skin.material.opacity = cloth;
    lever.rotation.z = (-Math.PI / 2) * at('alt');
    rocker.rotation.x = 0.26 * (1 - 2 * at('heat'));
    button.position.y = button.userData.home.y + 0.013 * at('cb');
    const flood = at('water');
    for (const line of lines) if (line.water) line.u.water.value = line.low + (line.water - line.low) * flood;
    plane.position.y = (-150 + ((s.h - 1000) / 5000) * 300) / 1000;
    root.updateMatrixWorld(true);
  }

  const items = labels.map(([text, x, z, where, colour, narrow]) => {
    const el = document.createElement('span');
    el.textContent = text;
    el.style.color = colour;
    el.className = narrow ? '' : 'minor';
    $('labels').append(el);
    return { el, p: V(x, z), views: where.split(' ') };
  });
  // Writes the state of a part into its label.
  const name = (start, text) => {
    for (const i of items) if (i.el.textContent.startsWith(start) && i.el.textContent !== text) i.el.textContent = text;
  };
  function place() {
    const w = stage.clientWidth,
      h = stage.clientHeight,
      taken = [];
    for (const { el, p, views } of items) {
      const q = p.clone().project(camera);
      el.hidden = !showLabels || !!selected || !views.includes(view) || Math.abs(q.x) > 0.98 || Math.abs(q.y) > 0.96;
      if (el.hidden) continue;
      const x = clamp(((q.x + 1) * w) / 2, el.offsetWidth / 2 + 4, w - el.offsetWidth / 2 - 4);
      const y = ((1 - q.y) * h) / 2,
        [wide, tall] = [el.offsetWidth, el.offsetHeight];
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      // On a small stage a later label gives way to an earlier one.
      el.hidden = taken.some(([a, b, c]) => Math.abs(x - a) < (wide + c) / 2 && Math.abs(y - b) < tall);
      if (!el.hidden) taken.push([x, y, wide]);
    }
  }
  function frame() {
    const [x, z, wide, tall] = frames[view],
      w = stage.clientWidth,
      h = stage.clientHeight,
      size = Math.max(tall / 1000 / Math.max(0.5, 1 - 70 / h), wide / 1000 / (w / h));
    camera.left = (-size * w) / h / 2;
    camera.right = -camera.left;
    camera.top = size / 2;
    camera.bottom = -size / 2;
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    orbit.target.copy(V(x, z));
    camera.position.copy(orbit.target).add(new T.Vector3(-0.12, 0.16, 1).setLength(3));
    orbit.update();
    wake();
  }
  function choose(role) {
    if (role && !parts[role]) return;
    selected = role;
    $('pick').hidden = !role;
    if (role) {
      $('partTitle').textContent = parts[role][0];
      $('partText').textContent = parts[role][1];
    }
    kit?.focus(role);
    wake();
  }
  function setView(id) {
    if (id === view) return frame();
    kit?.cut();
    choose(null);
    view = id;
    document.querySelectorAll('nav [data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === id));
    corner();
    frame();
    kit?.arrive();
    wake();
  }
  const block = (key, node, label) => ({
    node: node.name,
    at: [0, 0, 0],
    label,
    key,
    stops: [0, 1],
    get: () => +flight()[key],
    pose: (v) => ({ ...current(), [key]: v }),
    format: (v) => (v > 0.5 ? 'Blocked' : 'Clear'),
    set: (v) => operate.block({ [key]: v > 0.5 }),
  });
  const handles = [
    block('inlet', cover, 'Pitot opening'),
    block('drain', plug, 'Drain hole'),
    block('port', tape, 'Static holes'),
    {
      node: lever.name,
      at: [40, -5, 0],
      label: 'Alternate static valve',
      key: 'alt',
      stops: [0, 1],
      get: () => +flight().alt,
      pose: (v) => ({ ...current(), alt: v }),
      format: (v) => (v > 0.5 ? 'Open' : 'Closed'),
      set: (v) => operate.alt(v > 0.5),
    },
    {
      node: rocker.name,
      at: [0, -8, -14],
      label: 'Pitot heat',
      key: 'heat',
      stops: [0, 1],
      get: () => +power().heat,
      pose: (v) => ({ ...current(), heat: v }),
      format: (v) => (v > 0.5 ? 'On' : 'Off'),
      set: (v) => operate.power({ heat: v > 0.5 }),
    },
    {
      node: button.name,
      at: [0, -8, 8],
      label: 'Pitot heat breaker',
      key: 'cb',
      stops: [0, 1],
      get: () => +power().out,
      pose: (v) => ({ ...current(), cb: v }),
      format: (v) => (v > 0.5 ? 'Pulled' : 'In'),
      set: (v) => operate.power({ out: v > 0.5 }),
    },
    {
      node: plane.name,
      at: [-4, -10, 0],
      label: 'Aircraft',
      range: [1000, 6000],
      get: () => flight().h,
      pose: (v) => ({ ...current(), h: v }),
      format: (v) => Math.round(v / 10) * 10 + ' ft',
      set: (v) => operate.height(v),
    },
  ];

  orbit.minZoom = 0.6;
  orbit.maxZoom = 5;
  orbit.addEventListener('change', wake);
  frame();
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
    role: (o) => o.userData.role,
    wake,
    view: () => view,
    labels: () => showLabels,
    selected: () => selected,
    current,
    apply,
    choose,
    frame,
    hold: manual,
    handles,
  });
  document.querySelectorAll('nav [data-view]').forEach((b) => (b.onclick = () => setView(b.dataset.view)));
  $('dismiss').onclick = () => choose(null);
  $('home').onclick = () => {
    choose(null);
    kit.home();
  };
  $('label').onclick = () => {
    showLabels = !showLabels;
    $('label').setAttribute('aria-pressed', showLabels);
    wake();
  };
  // Each view shows only the button that belongs to it.
  const corner = () => {
    $('skin').hidden = view === 'traps' || view === 'instruments';
    $('water').hidden = view !== 'traps';
  };
  function flood(on) {
    wet = on;
    $('water').setAttribute('aria-pressed', on);
    wake();
  }
  $('water').onclick = () => flood(!wet);
  function close(on) {
    closed = on;
    $('skin').textContent = on ? 'Cut open' : 'Close probe';
    wake();
  }
  $('skin').onclick = () => close(!closed);
  window.addEventListener('keydown', (e) => e.key === 'Escape' && selected && choose(null));
  new ResizeObserver(() => {
    renderer.setSize(stage.clientWidth, stage.clientHeight, false);
    frame();
  }).observe(stage);
  $('loader').hidden = true;

  // Pressure in each line, and how fast it changes. Air only moves while the pressure changes.
  const state = {};
  let drawn = '';
  return {
    home: () => (choose(null), setView('system'), frame()),
    reset: () => (close(false), flood(false)),
    // dt is in real seconds. q is the reading of the flight model.
    update(q, vsi, dt) {
      const f = flight(),
        sealed = f.inlet && f.drain;
      const groups = {
        total: [q.pt, sealed ? HELD : GREEN, 1],
        static: [q.ps, f.port && !f.alt ? HELD : BLUE, 1],
        cabin: [q.outside - 1, f.alt ? BLUE : IDLE, f.alt ? 1 : 0],
        // The cable carries numbers, so it only shows whether they arrive.
        data: [q.adc ? 790 : 960, q.adc ? IDLE : DATA, 0],
      };
      let moving = false;
      for (const [key, [p, colour, open]] of Object.entries(groups)) {
        const g = (state[key] ??= { p, rate: 0, phase: 0 }),
          raw = dt > 0 ? (p - g.p) / dt : 0;
        g.p = p;
        g.rate += (clamp(raw, -12, 12) - g.rate) * (1 - Math.exp(-dt / 0.25));
        const run = colour === HELD || !open ? 0 : clamp((Math.abs(g.rate) - 0.05) / 0.5);
        if (run > 0) {
          moving = true;
          if (!reduce) g.phase += Math.sign(g.rate) * (0.05 + 0.04 * Math.min(2, Math.abs(g.rate))) * dt;
        }
        for (const line of lines)
          if (line.group === key) {
            line.u.color.value.set(colour);
            line.u.level.value = colour === IDLE ? 0.3 : clamp((p - 790) / 240);
            line.u.run.value = run;
            line.u.phase.value = g.phase % 8.5;
          }
      }
      // Capsules grow with the pressure inside them compared with the case.
      const size = [0.85 + (0.45 * clamp(q.q, -8, 45)) / 34, 0.82 + (0.45 * (1013 - q.ps)) / 220];
      const turn = [-64 + 128 * clamp(q.ias / 200), -64 + 128 * clamp(q.altitude / 8000)];
      capsules.forEach((c, i) => (c.scale.x = size[i]));
      needles.forEach((n, i) => (n.rotation.z = (-turn[i] * Math.PI) / 180));
      for (const mesh of heater) mesh.material.emissiveIntensity = power().heat && !power().out ? 0.9 : 0;
      const gdc = items.find((i) => i.el.textContent.startsWith('GDC')).el;
      gdc.textContent = q.adc ? 'GDC 74A · failed' : 'GDC 74A';
      gdc.style.color = q.adc ? '#ff8f77' : '#fff';
      name('Pitot heat', power().heat ? 'Pitot heat · on' : 'Pitot heat · off');
      name('Breaker', power().out ? 'Breaker · pulled' : 'Breaker');
      name('Alternate static', f.alt ? 'Alternate static · open' : 'Alternate static · closed');
      const key = JSON.stringify([current(), size, turn, q.pt, q.ps, q.adc, Math.round(vsi), f.dir]);
      if (key !== drawn) {
        dirty = true;
        paint();
      }
      drawn = key;
      if (dirty || moving) {
        dirty = false;
        apply({ ...current(), live: true });
        kit.render();
        place();
      }
    },
  };
}
