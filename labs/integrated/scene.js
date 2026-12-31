import {gearModel} from '../landing/web/model.js';
import {install} from '../propeller/web/install.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import intakebytes from '../induction/assets/DA40-Induction.glb';
import passages from '../induction/assets/motion.json';
import {motion as airMotion,rates as airRates,around} from '../induction/web/control.js';
import {bankGas} from './charge.js';
import bytes from '../aircraft/assets/DA40-180.glb';
import fuelbytes from '../fuel/assets/DA40-Fuel.glb';
import curves from '../aircraft/assets/channels.json';
import program from '../fuel/assets/motion.json';
import { rig } from '../aircraft/web/motion.js';
import { dress } from '../aircraft/web/dress.js';
import { placed } from '../aircraft/web/proportions.js';
import { exterior } from '../explorer/exterior.js';
import { motion } from '../fuel/web/control.js';
import { Streams } from '../kit/flow.js';
import { studio } from '../kit/look.js';
import { cylinder, phase } from './state.js';
import { engineGas, portGas } from './charge.js';
import { glass } from './glass.js';
const V = (...args) => new T.Vector3(...args);
const load = async (b) =>
  new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '');
export const cameras = {
  intake: [[0,.035,0],[.067,.12,1],1.34,.72],
  runners: [[0,-.105,1.355],[.045,-1,.29],1.17,.94],
  aircraft: [[0, 1.06, 3.72], [-0.76, 0.5, -1.05], 12.2, 6.8],
  cutaway: [[0, 1, 3.8], [0.14, 1.3, 0.82], 13.4, 8.6],
  engine: [[0, 1.15, 1.02], [0.27, 1.4, -0.49], 1.3, 1.08],
  drive: [[0, 1.15, 0.83], [-0.53, 0.29, -1], 2.18, 2.17],
  cylinder: [[-3.1, 0.992, 5.45], [0.01, 0.015, 1], 1.04, 0.89],
  fuel: [[0.021, 0.918, 9], [0.04, 0.12, 1], 2.12, 0.97],
  servo: [[3.05, 0.935, 5.45], [0.074, 0.125, 1], 0.98, 0.72],
  cockpit: [[0, 1.15, 2.15], [0, 0.38, 1], 1.42, 1.1],
  controls: [[0, 1, 3.82], [0.01, 1, 0.02], 13.6, 9.4],
  gear: [[0, 0.36, 2.24], [-0.5, 0.43, -1], 4.3, 2.88],
};
const look = (kind, key) => {
  if (key.startsWith('Bench_drain')) return { type: 'none' };
  if (kind === 'spray' || kind === 'charge' || key === 'Port_mist')
    return {
      type: 'spray',
      count: 190,
      color: kind === 'charge' ? 0x73ddff : 0x52ffd2,
      drop: 0.52,
      spread: 3.4,
      period: 0.6,
    };
  if (kind === 'air')
    return { type: 'air', color: 0x41baff, core: 0xdaf7ff, grow: 0.35, lines: 7, reach: 18, period: 1.3 };
  return { type: 'liquid', color: kind === 'out' ? 0x3ef5bd : 0xffa51f, core: 0xfff3d8, period: 2 };
};
export async function scene(canvas, onPick) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  const sw = renderer.getContext().getExtension('WEBGL_debug_renderer_info');
  const slow =
    sw && /swiftshader|llvmpipe/i.test(renderer.getContext().getParameter(sw.UNMASKED_RENDERER_WEBGL));
  renderer.setPixelRatio(slow ? 0.8 : Math.min(1.6, devicePixelRatio));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  const world = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.003, 120),
    orbit = new OrbitControls(cam, canvas);
  let dirty = true;
  orbit.addEventListener('change', () => {
    dirty = true;
  });
  orbit.minZoom = 0.55;
  orbit.maxZoom = 7;
  const [air, fu, induction] = await Promise.all([load(bytes), load(fuelbytes), load(intakebytes)]);
  const intake=induction.scene;
  const applyAir=airMotion(intake,passages),volumes=bankGas(intake);
  const lines=new Streams(intake,passages,(kind,key)=>({type:'air',color:kind==='bay'?0xffad49:0x36c9ff,core:0xf2faff,grow:.39,lines:5,reach:17,period:1.3}));
  const layers=[], runners=[];
  intake.traverse(o=>{
    if(o.userData.layer)layers.push(o);
    if(!o.isMesh||o.material.isShaderMaterial)return;
    let owner=o;
    while(owner&&!owner.userData.layer)owner=owner.parent;
    if(!owner)return;
    const m=o.material=o.material.clone();
    if(/^Cylinder_(Full|Lower)/.test(owner.name)){m.transparent=true;m.opacity=.19;m.depthWrite=false}
    if(owner.userData.route?.startsWith('runner'))runners.push([m,owner.userData.route]);
  });
  world.add(intake);
  const body = dress(air).scene,
    bench = fu.scene,
    airmotion = rig(air, curves),
    pump = motion(bench, program);
  const streams = new Streams(bench, program, look);
  exterior(body, {});
  const pitch=await install(body);
  const undercarriage = gearModel();
  world.add(body, bench, undercarriage.root);
  studio(renderer, world, 0.72);
  for (const [c, k, x, y, z] of [
    [0xfff0de, 1.85, -3, 8, -4],
    [0x9bcdff, 1.3, 3, 5, 8],
    [0xc3e3ff, 0.64, 1, -2, 1],
    [0xffffff, 0.8, 0, 1, 5],
  ]) {
    const light = new T.DirectionalLight(c, k);
    light.position.set(x, y, z);
    world.add(light);
  }
  const groups = [],
    meshes = [];
  for (const root of [body, bench])
    root.traverse((o) => {
      if (o.userData.layer) groups.push(o);
      if (!o.isMesh || o.material.isShaderMaterial) return;
      let owner = o;
      while (owner && !owner.userData.layer) owner = owner.parent;
      if (!owner) return;
      const m = (o.material = o.material.clone());
      if (
        m.name === 'Canopy tint' ||
        /Bench glass|Bench fuel|Bench bowl fuel|Bench tank fuel|Water/.test(m.name)
      ) {
        m.transparent = true;
        m.depthWrite = false;
        m.opacity = m.name === 'Canopy tint' ? 0.32 : 0.4;
        m.side = T.DoubleSide;
      }
      if (m.metalness > 0.8) m.metalness = 0.72;
      meshes.push([o, owner, m.color.clone()]);
    });
  const chamber = portGas(bench);
  const gases = engineGas(body);
  const screens = [-1, 1].map((side) => {
    const c = document.createElement('canvas');
    c.width = 608;
    c.height = 384;
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const display = new T.Mesh(
      new T.PlaneGeometry(0.302, 0.192),
      new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
    );
    display.position.set(...placed([side * 0.232, 1.161, 1.836]));
    body.getObjectByName('Instrument_panel').parent.add(display);
    return { c, tex, display };
  });
  let view = '',
    width = 0,
    height = 0;
  function fit(reset = true) {
    if (!view) return;
    dirty = true;
    width = Math.max(10, canvas.clientWidth);
    height = Math.max(10, canvas.clientHeight);
    renderer.setSize(width, height, false);
    const [to, dir, w, h] = cameras[view],
      aspect = width / height,
      scale = Math.max(h, w / aspect) / 2;
    Object.assign(cam, { top: scale, bottom: -scale, left: -scale * aspect, right: scale * aspect });
    if (reset) {
      cam.zoom = 1;
      orbit.target.set(...to);
      cam.position.copy(orbit.target).addScaledVector(V(...dir).normalize(), 22);
    }
    cam.updateProjectionMatrix();
    orbit.update();
  }
  const tanks = [];
  function select(key) {
    view = key;
    fit();
    undercarriage.root.visible=['aircraft','controls','cutaway','gear'].includes(view);
    const layer = { fuel: 38, cylinder: 37, servo: 36 }[view];
    bench.visible = !!layer;
    intake.visible = view==='intake'||view==='runners';
    body.visible = !layer && !intake.visible;
    for(const o of layers){
      const n=parseInt(o.userData.layer);
      o.visible=view==='intake'?n>=61 && n<=63:n===64;
    }
    for (const o of groups) {
      const n = parseInt(o.userData.layer);
      o.visible =
        n >= 30
          ? n === layer
          : view === 'aircraft'
            ? n >= 10 && ![20, 21, 25, 26].includes(n)
            : view === 'cutaway'
              ? [1, 2, 3, 4, 14, 16, 18, 19, 20, 21, 22, 24, 25, 26].includes(n)
              : view === 'controls'
                ? [14, 16, 19, 20, 21, 22].includes(n)
                : view === 'cockpit'
                  ? [18, 19].includes(n)
                  : view === 'engine'
                    ? [1, 2, 3, 5, 26].includes(n)
                    : view === 'drive'
                      ? [1, 2, 3, 4, 24, 26].includes(n)
                      : view === 'gear'
                        ? n === 22
                        : false;
      if (n === 22 || n === 23) o.visible=false; // replaced by the shared ATA 32 model
      if (n === 26 && (view === 'drive' || view === 'engine')) o.visible = o.name === 'Lycoming_IO_360_M1A';
    }
    tanks.length = 0;
    for (const [mesh, o, c] of meshes) {
      const m = mesh.material,
        n = parseInt(o.userData.layer);
      m.color.copy(c);
      if ((view === 'cutaway' || view === 'controls') && [14, 21].includes(n)) m.color.multiplyScalar(0.43);
      if (n === 25 || (n === 38 && o.name.includes('tank'))) tanks.push([mesh, o, c]);
      if (n === 16 && view === 'controls')
        m.color.set(
          { flaps: 0xffb74d, roll: 0x35b9ff, pitch: 0xff8255, yaw: 0xff7aaf, trim: 0xa9a0ff }[
            o.userData.channel
          ] || 0xb0c2ce,
        );
    }
    for (const { display } of screens) display.visible = view === 'cockpit';
  }
  const ray = new T.Raycaster();
  let mouse = null;
  canvas.addEventListener('pointerdown', (e) => (mouse = [e.clientX, e.clientY]));
  canvas.addEventListener('pointerup', (e) => {
    if (!mouse || Math.hypot(e.clientX - mouse[0], e.clientY - mouse[1]) > 5) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 },
      cam,
    );
    const list = [];
    world.traverseVisible((o) => {
      if (o.isMesh && !o.userData.stream) list.push(o);
    });
    let h = ray.intersectObjects(list, false)[0]?.object;
    while (h && !h.userData.role) h = h.parent;
    if (h) onPick(h.userData.part?h.userData.role:h.name.replaceAll('_', ' '), h.userData.detail || h.userData.role);
  });
  new ResizeObserver(() => fit(false)).observe(canvas);
  let last = -1,
    prevTime = -1;
  function render(s, i, n, g, force = false) {
    if (!view || (!dirty && !force && s.time === prevTime)) return;
    dirty = false;
    prevTime = s.time;
    // This console models static ground / airborne state. Rolling has its own timebase in the gear lab.
    if(undercarriage.root.visible)undercarriage.pose({
      load:s.flight?[0,0,0]:[.55,.55,.55],angle:[0,0,0],
      pressure:[s.brakeL,s.brakeR],caster:0,defect:'none'
    },'overview',0,view==='aircraft');
    const a = phase(s, n),
      t = a / 180,
      c = cylinder(s, n, i);
    if (intake.visible){
      const st={alt:+s.alternate,block:+s.filter,throttle:s.throttle},time=s.angle/180;
      applyAir(st,time);
      const q=airRates(st,time);
      const tint=new T.Color(0x36c9ff).lerp(new T.Color(0xffad49),q.bay/Math.max(.001,q.bay+q.outside));
      for(const {key,kind} of lines.list){
        if(kind==='main'||kind.startsWith('runner'))lines.tint(key,tint);
        const side=passages.paths[key].throat;
        if(side)lines.warp(key,s.throttle,p=>p.setY(around(side,s.throttle,p.x)));
      }
      lines.update(s.time,kind=>!i.rot||!i.air||kind==='charge'||kind==='exhaust'?0:q[kind]??0);
      for(const [m,k] of runners){m.emissive.copy(tint);m.emissiveIntensity=i.rot?q[k]*.87:0}
      if(view==='runners')volumes.forEach((fill,k)=>{
        const z=cylinder(s,k+1,i);fill(z.a/180,{fuel:z.charge,air:z.air,lit:z.burn,spark:z.spark});
      });
    } else if (body.visible) {
      for (const k of [
        'pitch',
        'roll',
        'yaw',
        'trim',
        'flaps',
        'throttle',
        'mixture',
        'governor',
        'selector',
        'engine',
        'canopy',
        'door',
        'brakeL',
        'brakeR',
      ]) {
        airmotion.set(
          k,
          {
            mixture: s.mix,
            governor: s.prop,
            selector: s.tank === 'L' ? -1 : s.tank === 'R' ? 1 : 3,
            engine: s.angle / 90,
          }[k] ?? s[k],
        );
      }
      airmotion.apply();
      pitch(s.blade, view==='cutaway'|| (view==='drive' && s.section));
      for (const f of gases) f(s, i, view === 'engine');
      if (view === 'cockpit' && (force || Math.abs(last - s.time) > 0.16)) {
        screens.forEach(({ c, tex }, j) => {
          glass(c, j, s, i, g);
          tex.needsUpdate = true;
        });
        last = s.time;
      }
    } else {
      const rate = i.meter && (i.rot || i.boost) ? (0.19 + 0.81 * s.throttle) * s.mix : 0;
      const v = {
        throttle: s.throttle,
        mixture: s.mix,
        pump: i.boost,
        tank: s.tank === 'L' ? -1 : s.tank === 'R' ? 1 : 0,
        emptyL: s.empty || !s.left,
        emptyR: !s.right,
        rotorAngle: -s.spin * 7,
        flowTurns: s.flowTurns,
        driveClock: s.angle / 450,
        delivery: rate,
      };
      pump(v, view === 'cylinder' ? t : s.angle / 180);
      if (view === 'cylinder') chamber(t, c.charge, c.burn, i.rot, c.flameTop, c.flameBottom, c.air, c.spark,
        s.alternate?(s.filter?1:.38):0, .19+.81*s.throttle);
      streams.update(s.time, (kind, key) => {
        if (key.startsWith('Bench_')) {
          if (
            (key.endsWith('left') && v.tank !== -1) ||
            (key.endsWith('right') && v.tank !== 1) ||
            (key === 'Bench_pump' && !i.boost) ||
            (key === 'Bench_bypass' && i.boost)
          )
            return 0;
          if (key.startsWith('Bench_vent') && !key.endsWith(s.tank)) return 0;
          if (s.mechanical && !i.boost) return 0;
          return rate;
        }
        if (kind === 'charge') return 0; // Only the live poppet paths cross the seat.
        if (kind === 'air') return i.rot && i.air ? 0.19 + 0.81 * s.throttle : 0;
        if (view === 'cylinder' && !c.feed) return 0;
        if (key === 'Port_mist') return rate * (t < 1 ? 1 - c.p : 0.28 + 0.23 * (t - 1));
        return rate;
      });
    }
    for (const [m, o, col] of tanks)
      if (o.name.startsWith('Wing_tank'))
        m.material.color
          .copy(col)
          .lerp(new T.Color(0x27e5b4), i.supply && o.name.endsWith(s.tank) ? 0.82 : 0.1);
    renderer.render(world, cam);
  }
  return {
    select,
    render,
    fit,
    zoom: (k) => {
      dirty = true;
      cam.zoom = T.MathUtils.clamp(cam.zoom * k, 0.55, 7);
      cam.updateProjectionMatrix();
    },
  };
}
