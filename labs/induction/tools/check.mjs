import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { motion, sample, rates, phase } from '../web/control.js';
import { anchors, layout, links, parts } from '../web/parts.js';

const program = JSON.parse(await readFile('induction/assets/motion.json', 'utf8'));
const bytes = await readFile('induction/assets/DA40-Induction.glb');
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
assert.equal(Object.values(program.paths).filter((p) => p.kind === 'bay').length, 6);
for (const block of [0, 0.68, 1])
  for (const alt of [0, 1])
    for (const throttle of [0, 0.5, 1]) {
      const st = { block, alt, throttle };
      for (const [i, cyl] of [1, 3, 2, 4].entries()) {
        const t = 2.5 + i;
        const air = block < 1 || alt === 1;
        apply(st, t);
        assert.equal(rates(st, t).active, cyl);
        assert.equal(active('Outside_0'), block < 1);
        assert.equal(active('Meter_-1'), air);
        for (let j = 0; j < 6; j++) assert.equal(active('Bay_' + j), alt === 1);
        for (let n = 1; n <= 4; n++) assert.equal(active('Runner_' + n), air && n === cyl);
        assert.equal(active('Breath_0'), air && cyl === 1);
        assert.equal(active('Exhaust_gas_0'), air && i === 3);
        const rot = root.getObjectByName('Rotary_valve_body').rotation.x;
        const cable = root.getObjectByName('Bowden_wire').position.y;
        assert.ok(Math.abs(cable + 0.138 * Math.sin(rot)) < 1e-6);
        assert.ok(Math.abs(rot + Math.PI / 12 - (alt === 0 ? Math.PI / 6 : 0)) < 1e-6);
      }
    }
assert.equal(rates(sample(program, 6), 6).main, 0);
assert.ok(rates(sample(program, 13), 13).main > 0);
console.log(
  tracks.length,
  'tracks. Verified 673 mechanical samples, 337 flow samples per tracer, 18 manual settings, six ports and all four intake strokes.',
);
