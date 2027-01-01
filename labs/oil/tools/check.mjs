import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Matrix4, Vector3 } from 'three';
import { Pockets } from '../../kit/flow.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { motion, sample, rates, phase } from '../web/control.js';
import { anchors, layout, links, parts, views } from '../web/parts.js';
import { simulate, sample as sampleCase } from '../web/trouble.js';

const program = JSON.parse(await readFile('oil/assets/motion.json', 'utf8'));
const bytes = await readFile('oil/assets/DA40-Oil.glb');
const data = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
const root = data.scene,
  apply = motion(root, program),
  clip = data.animations[0];
// The local axial station must coincide with its crank throw, even before animation.
for(const [i,z] of [-.092,-.031,.09,.151].entries()){
  for(const name of ['Piston_', 'Rod_']){
    const node=root.getObjectByName(name+(i+1));
    assert.ok(Math.abs(node.position.z-z)<1e-6, node.name+' at wrong station');
  }
}
assert.equal(clip.duration, 28);
assert.equal(data.animations.length, 1);
for (const marks of Object.values(layout))
  for (const [key] of marks) {
    const [, node] = anchors[key];
    if (node) assert.ok(root.getObjectByName(node), node);
    assert.ok(parts[links[key] || key], key);
  }
// Before the first pose, no unscaled gas cylinder can cover the circuit.
const charges = [];
root.traverse(o => {
  if (o.isMesh && o.material.isShaderMaterial && o.material.uniforms.orientation) charges.push(o);
});
assert.equal(charges.length, 4);
const visibleCharges = () => {
  const found = [];
  root.traverseVisible(o => { if (charges.includes(o)) found.push(o); });
  return found;
};
assert.equal(visibleCharges().length, 0);
const tracks = clip.tracks.map((track) => {
  assert.ok(track.values.every(Number.isFinite), track.name);
  const [name, property] = track.name.split('.');
  const obj = root.getObjectByName(name);
  assert.ok(obj, name);
  return { obj, property, interp: track.createInterpolant() };
});
for (let i = 0; i <= 672; i++) {
  const t = i / 24;
  const st = sample(program, t);
  apply(st, t);
  // Check both ends of each fill against its own moving piston and fixed head.
  for (const [k, body] of charges.entries()) {
    const piston = root.getObjectByName('Piston_' + (k + 1));
    const crown = Math.abs(piston.position.x) + .051;
    assert.equal(body.scale.x, .063);
    assert.equal(body.scale.z, .063);
    assert.ok(Math.abs(body.position.x - body.scale.y / 2 - crown) < 1e-6);
    assert.ok(Math.abs(body.position.x + body.scale.y / 2 - .31438) < 1e-6);
  }
  for (const { obj, property, interp } of tracks) {
    if (obj.userData.drive === 'flow' && i % 2) continue;
    const a = interp.evaluate(Math.fround(t));
    const b = obj[property].toArray();
    const gap = (sign) => Math.hypot(...b.map((v, k) => v - sign * a[k]));
    const delta = property === 'quaternion' ? Math.min(gap(1), gap(-1)) : gap(1);
    assert.ok(delta < 0.00012, obj.name + ' ' + property + ' at frame ' + i + ' delta ' + delta);
  }
}
const markers = [];
root.traverse((o) => {
  if (o.userData.path) markers.push(o);
});
const active = (name) => markers.some((o) => o.userData.path === name && o.scale.x > 0.001);
for (const w of [0, 0.53, 1])
  for (const a of [0, 0.25, 1])
    for (const block of [false, true]) {
      const st = { w, a, block };
      apply(st, 2.23);
      assert.equal(active('Hot_hose'), !block);
      assert.equal(active('Cool_hose'), !block);
      assert.equal(active('Shortcut'), block || w < 1);
      assert.equal(active('Valve_gap'), block || w < 1);
      assert.equal(active('Cooler_detour'), !block);
      assert.equal(active('Crossflow_1_1'), a > 0);
      for (const pipe of [
        'Suction',
        'Discharge',
        'To_filter',
        'Filtered_oil',
        'Pressure_gallery',
        'Case_drain_0',
        'Hollow_rod_1',
      ])
        assert.ok(active(pipe), pipe);
      assert.equal(rates(st).exchange > 0, !block && a > 0 && w > 0);
    }
console.log(
  tracks.length,
  'tracks. Validated all mechanics at 24 Hz and',
  markers.length,
  'tracers at 12 Hz plus 18 manual configurations.',
);

for(const block of [true,false])for(const w of [0,.5,1])
  assert.deepEqual(rates({w,block,a:.73,stopped:true}),{core:0,short:0,air:.73,relief:0,exchange:0});


// Exercise the full tour including the first Circuit frame and return from Engine.
const layers = [];
root.traverse(o => { if (o.userData.layer) layers.push(o); });
for (const t of [0, 3.99, 4, 8, 14, 21, 25, 0]) {
  const view = phase(t);
  for (const node of layers) node.visible = views[view][5].includes(parseInt(node.userData.layer));
  apply(sample(program, t), t);
  const visible = visibleCharges();
  assert.equal(visible.length, ['system','engine'].includes(view) ? 4 : 0, view);
  assert.equal(root.getObjectByName('Pump_mount').visible, view === 'pump');
}
apply({ ...sample(program, 0), stopped: true }, 0);
for (const body of charges) {
  for (const key of ['hot','rich','air','flash']) assert.equal(body.material.uniforms[key].value, 0);
}

// A front-on view must show circulating oil only around the outside of the gears.
for (const [side, turn, phaseOffset] of [['left',1,0], ['right',-1,Math.PI / 12]]) {
  const gear = root.getObjectByName('53_' + side + '_gear');
  const pockets = new Pockets(gear, {teeth:12, tip:95, root:65.6, depth:53,
    phase:phaseOffset, from:180, to:0, turn});
  const m = new Matrix4(), scale = new Vector3();
  for (let frame=0; frame<48; frame++) {
    const time = frame/24;
    apply(sample(program, time), time);
    pockets.update();
    for (let k=0; k<12; k++) {
      const angle = phaseOffset + (k+.5)*Math.PI/6 - gear.rotation.z;
      const outer = -turn * Math.sin(angle);
      pockets.mesh.getMatrixAt(k,m);
      scale.setFromMatrixScale(m);
      if (outer > .3) assert.ok(scale.x > .99 && scale.y > .99);
      if (outer < -.3) assert.ok(scale.x < .001 && scale.y < .001);
    }
  }
}
console.log('Oil circuit, bore boundaries, pump isolation, shutoff and two gear rotations passed.');

// The page about oil pressure: which value moves first, and which cases look alike.
{
  const at = (fault, time, act = 'on') => sampleCase({ fault, act, time }),
    first = (fault, test) => simulate(fault, 'on').find(test)?.t ?? Infinity;
  const calm = at('none', 15);
  assert.ok(calm.psi > 55 && calm.psi < 95 && Math.abs(calm.temp - 185) < 4 && calm.rpm === 2400);
  assert.ok(first('leak', (q) => q.temp > 205) < first('leak', (q) => q.psi < 55), 'leak: temperature first');
  assert.ok(first('leak', (q) => q.psi < 25) < first('leak', (q) => q.dead));
  assert.ok(at('leak', 10.6).rpm > 2450 && at('leak', 15).dead);
  assert.ok(simulate('leak', 'less').find((q) => q.psi < 55).t > first('leak', (q) => q.psi < 55), 'less power gives time');
  for (const fault of ['open', 'sender']) {
    const q = at(fault, 8);
    assert.ok(q.psi < 55 && Math.abs(q.temp - 185) < 4 && Math.abs(q.head - calm.head) < 4 && q.rpm === 2400, fault);
  }
  assert.ok(at('sender', 8).real > 70 && at('open', 8).real < 55);
  assert.ok(Math.abs(at('sender', 8).psi - at('open', 8).psi) < 1.5, 'the gauge shows the same for both');
  assert.ok(at('shut', 8).psi > 98 && at('heat', 8).shown === 317);
  assert.ok(first('cooler', (q) => q.temp > 245) < first('cooler', (q) => q.psi < 55), 'cooler: temperature first');
}
