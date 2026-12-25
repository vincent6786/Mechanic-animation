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
const AMBER = 0xffa21e,
  BLUE = 0x3b9bff,
  HELD = 0xc77dff,
  IDLE = 0x50677a;

const parts = {
  wing: ['Left wing', 'The probe hangs under the left wing. Both pressure lines run through the wing to the cockpit.'],
  probe: ['Pitot-static probe', 'One heated probe under the left wing. It takes total pressure in front and static pressure through its own holes.'],
  pitot: ['Pitot opening', 'Faces forward. It catches total pressure: static pressure plus the pressure from forward speed.'],
  ports: ['Static holes', 'Small holes in the side of the flow. They sense the outside air pressure without the effect of speed.'],
  drain: ['Drain hole', 'Lets water out. In this generic model, a blocked inlet with an open drain loses its ram pressure.'],
  heater: ['Probe heater', 'Electric heat keeps ice from closing the openings. It does not change the pressures.'],
  cover: ['Inlet blockage', 'Click to block or clear the pitot opening. It stands for ice, an insect or a forgotten cover.'],
  drainplug: ['Drain blockage', 'With inlet and drain blocked, the total pressure is trapped in the line.'],
  tape: ['Static blockage', 'Covers the static holes. The static line then keeps the pressure from that moment.'],
  stall: ['Stall warning hole', 'In the left wing leading edge. It gives suction to the stall warning. It is separate from the pitot-static system.'],
  asi: ['Airspeed indicator', 'Total pressure fills the capsule. Static pressure fills the case. The difference moves the pointer.'],
  alt: ['Altimeter', 'A sealed capsule sits in a case at static pressure. Lower pressure lets the capsule expand.'],
  vsi: ['Vertical speed indicator', 'Static feeds the capsule directly and the case through a small leak. The delay shows climb or descent.'],
  adc: ['GDC 74A air data computer', 'Measures both pressures electronically and feeds the G1000 tapes.'],
  valve: ['Alternate static valve', 'Optional, under the instrument panel. It connects the instruments to cabin air instead of the probe.'],
  cabin: ['Cabin air opening', 'The alternate source. Cabin pressure here is a little below outside, so the altimeter reads high.'],
  switch: ['Pitot heat switch', 'Switches the probe heater on and off.'],
  wire: ['Heater wire', 'Carries electric power to the probe heater. It is not a pressure line.'],
  panel: ['Instrument panel', 'The instruments are shown cut open, so you can see the capsules inside.'],
  rail: ['Altitude scale', 'Drag the small aircraft up or down to climb or descend. Marks are 1,000 ft apart.'],
  total: ['Total pressure line', 'Amber. It goes from the pitot opening to the airspeed indicator and the air data computer.'],
  static: ['Static pressure line', 'Blue. It feeds all three mechanical instruments and the air data computer.'],
};

// [text, x, z, views, colour, shown on a narrow screen]
const labels = [
  ['Pitot opening', -436, 30, 'system probe', '#ffc15e', 1],
  ['Static holes', -240, -66, 'system probe', '#8ec4ff', 1],
  ['Drain hole', -404, -92, 'probe', '#dfe9f2'],
  ['Heater', -212, -58, 'probe', '#dfe9f2'],
  ['Left wing', -330, 236, 'system probe', '#dfe9f2', 1],
  ['Stall warning hole · separate', -388, 138, 'system probe', '#c8d5df'],
  ['Airspeed', 45, 80, 'system instruments', '#fff', 1],
  ['Altimeter', 190, 80, 'system instruments', '#fff', 1],
  ['Vertical speed', 335, 80, 'system instruments', '#fff', 1],
  ['GDC 74A', 468, 84, 'system instruments', '#fff', 1],
  ['Total pressure', -130, 176, 'system', '#ffc15e'],
  ['Static pressure', 120, -143, 'system instruments', '#8ec4ff', 1],
  ['Alternate static valve', -48, -215, 'system instruments', '#fff', 1],
  ['Pitot heat', 235, -215, 'system instruments', '#fff', 1],
  ['Drag to climb', 556, 200, 'system', '#8fe9d8'],
];
// Centre and size in mm of each view.
const frames = {
  system: [60, -5, 1100, 480],
  probe: [-305, 40, 340, 330],
  instruments: [215, -55, 610, 345],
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
    },
    vertexShader: `varying vec2 vUv; varying vec3 vN;
void main() {
  vUv = uv;
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `uniform vec3 color;
uniform float level, phase, run, length;
varying vec2 vUv; varying vec3 vN;
void main() {
  float face = abs(vN.z);
  float k = fract((vUv.x * length - phase) / 0.085);
  float dash = run * smoothstep(0.35, 0.8, k) * (1.0 - smoothstep(0.86, 0.98, k));
  vec3 c = color * (0.22 + 0.9 * level) * (0.5 + 0.5 * face) + vec3(pow(face, 12.0) * 0.18);
  gl_FragColor = vec4(mix(c, vec3(1.0), dash * 0.85), 1.0);
  #include <colorspace_fragment>
}`,
  });
}
// [group, role, points]. Each runs from its source toward the instruments.
const runs = [
  ['total', 'total', [[-430, 0], [-262, 0], [-262, 150], [-120, 150], [-80, 114], [468, 114], [468, 58]]],
  ['total', 'total', [[45, 114], [45, 86], [12, 54], [12, -20], [18, -20]]],
  ['probe', 'static', [[-305, -30], [-305, -18], [-228, -18, -4], [-228, 162], [-110, 162], [-92, 134], [-92, -122], [-66, -122]]],
  ['static', 'static', [[-48, -122], [468, -122], [468, -58]]],
  ['static', 'static', [[45, -122], [45, -58]]],
  ['static', 'static', [[190, -122], [190, -58]]],
  ['static', 'static', [[335, -122], [335, -96], [296, -62], [296, -20], [306, -20]]],
  ['static', 'static', [[357, -122], [357, -44]]],
  ['cabin', 'cabin', [[-48, -186], [-48, -140]]],
];

export async function scene3d({ flight, operate, manual }) {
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
  const cover = piv('Cover', -438, 0),
    plug = piv('Drain_plug', -390, -36, -4),
    tape = piv('Tape', -290, -40, -6),
    lever = piv('Alt_lever', -48, -122, -20),
    toggle = piv('Switch_toggle', 235, -172, -7),
    plane = piv('Plane', 566, -30, -6),
    capsules = ['asi', 'alt', 'vsi'].map((k, i) => piv('Capsule_' + k, [16, 161, 306][i], -20)),
    needles = ['asi', 'alt', 'vsi'].map((k, i) => piv('Needle_' + k, [45, 190, 335][i], 12, -8));

  const lines = runs.map(([group, role, points]) => {
    const geometry = tube(points, group === 'total' ? 6.5 : 6),
      length = geometry.parameters.path.getLength(),
      mesh = new T.Mesh(geometry, lineMaterial(length));
    mesh.userData.role = role === 'cabin' ? 'cabin' : role;
    root.add(mesh);
    meshes.set(mesh, { owner: mesh, role: mesh.userData.role });
    return { group, u: mesh.material.uniforms };
  });
  const heater = [...meshes].filter(([, m]) => m.role === 'heater').map(([mesh]) => mesh);
  for (const mesh of heater) mesh.material.emissive.set(0xff5a14);

  let kit,
    view = 'system',
    selected = null,
    showLabels = true,
    dirty = true,
    heat = false,
    gauge = { asi: 0, alt: 0, vsi: 0 };
  const wake = () => (dirty = true);
  const current = () => ({
    h: flight().h,
    inlet: +flight().inlet,
    drain: +flight().drain,
    port: +flight().port,
    alt: +flight().alt,
    heat: +heat,
  });
  // Places the moving parts for a state. Also used by the kit to find the path of a grabbed part.
  function apply(s) {
    const live = kit && s.live;
    const at = (key) => (live ? kit.ease(key, s[key]) : s[key]);
    const park = (g, k, x, z) => g.position.copy(g.userData.home).add(V(x * (1 - k), z * (1 - k)));
    park(cover, at('inlet'), -30, -66);
    park(plug, at('drain'), 0, -36);
    park(tape, at('port'), 0, -46);
    lever.rotation.z = (-Math.PI / 2) * at('alt');
    toggle.rotation.x = 1.63 * (1 - at('heat'));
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
      at: [34, -6, 0],
      label: 'Alternate static valve',
      key: 'alt',
      stops: [0, 1],
      get: () => +flight().alt,
      pose: (v) => ({ ...current(), alt: v }),
      format: (v) => (v > 0.5 ? 'Alternate (cabin)' : 'Normal (probe)'),
      set: (v) => operate.alt(v > 0.5),
    },
    {
      node: toggle.name,
      at: [0, -18, 19],
      label: 'Pitot heat',
      key: 'heat',
      stops: [0, 1],
      get: () => +heat,
      pose: (v) => ({ ...current(), heat: v }),
      format: (v) => (v > 0.5 ? 'On' : 'Off'),
      set: (v) => {
        heat = v > 0.5;
        wake();
      },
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
    reset() {
      heat = false;
    },
    // dt is in real seconds. q is the reading of the flight model.
    update(q, vsi, dt) {
      const f = flight(),
        sealed = f.inlet && f.drain;
      const groups = {
        total: [q.pt, sealed ? HELD : AMBER, 1],
        probe: [f.port ? f.holdS : q.outside, f.port ? HELD : BLUE, f.alt ? 0 : 1],
        static: [q.ps, f.port && !f.alt ? HELD : BLUE, 1],
        cabin: [q.outside - 1, f.alt ? BLUE : IDLE, f.alt ? 1 : 0],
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
      const size = [
        0.85 + (0.45 * clamp(q.q, -8, 45)) / 34,
        0.82 + (0.45 * (1013 - q.ps)) / 220,
        1 - 0.28 * clamp(vsi / 1200, -1, 1),
      ];
      const turn = [-64 + 128 * clamp(q.ias / 200), -64 + 128 * clamp(q.altitude / 8000), 64 * clamp(vsi / 1500, -1, 1)];
      capsules.forEach((c, i) => (c.scale.x = size[i]));
      needles.forEach((n, i) => (n.rotation.z = (-turn[i] * Math.PI) / 180));
      for (const mesh of heater) mesh.material.emissiveIntensity = heat ? 0.9 : 0;
      const gdc = items.find((i) => i.el.textContent.startsWith('GDC')).el;
      gdc.textContent = q.adc ? 'GDC 74A · failed' : 'GDC 74A';
      gdc.style.color = q.adc ? '#ff8f77' : '#fff';
      const key = JSON.stringify([current(), size, turn, q.pt, q.ps]);
      if (key !== drawn) dirty = true;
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
