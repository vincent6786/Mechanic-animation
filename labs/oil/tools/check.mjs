import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { motion, sample, rates, phase } from '../web/control.js';
import { anchors, layout, links, parts } from '../web/parts.js';

const program = JSON.parse(await readFile('oil/assets/motion.json', 'utf8'));
const bytes = await readFile('oil/assets/DA40-Oil.glb');
const data = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
const root = data.scene,
  apply = motion(root, program),
  clip = data.animations[0];
// The local axial station must coincide with its crank throw, even before animation.
for(const [i,z] of [-.151,-.061,.061,.151].entries()){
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
