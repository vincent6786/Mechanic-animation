import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { motion, sample, phase } from '../web/control.js';
import { anchors, layout, links, parts } from '../web/parts.js';

const program = JSON.parse(await readFile('enginelab/assets/motion.json', 'utf8'));
const bytes = await readFile('enginelab/assets/DA40-Engine-Lab.glb');
const data = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
const root = data.scene,
  apply = motion(root, program),
  clip = data.animations[0];
assert.equal(clip.duration, 32);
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
for (let i = 0; i <= 768; i++) {
  const t = i / 24;
  const st = sample(program, t);
  apply(st, t);
  for (const { obj, property, interp } of tracks) {
    const a = interp.evaluate(Math.fround(t));
    const b = obj[property].toArray();
    const gap = (sign) => Math.hypot(...b.map((v, k) => v - sign * a[k]));
    const delta = property === 'quaternion' ? Math.min(gap(1), gap(-1)) : gap(1);
    assert.ok(delta < 0.00012, obj.name + ' ' + property + ' at frame ' + i + ' delta ' + delta);
  }
}
for (const t of [2, 3, 4, 5, 6, 7, 8]) {
  const dead = sample(program, t, 1);
  assert.ok(!dead.motor && !dead.mesh && !dead.relay && !dead.theta);
  const noSpark = sample(program, t, 2);
  assert.equal(noSpark.theta, noSpark.spin);
}
for (const problem of [1,2]) {
  const final = sample(program, 9.75, problem);
  assert(!final.key && !final.relay && !final.motor && !final.mesh && final.noSpark);
  assert.equal(final.theta, problem === 1 ? 0 : 360);
  assert.equal(final.theta, sample(program, 10, problem).theta);
}
assert(sample(program, 5, 1).dead);
for (const s of program.steps) {
  if (s.theta > 0 && s.theta < 360) assert.ok(s.motor && s.mesh === 1);
  if (s.theta > 360 && s.theta < 1300) assert.equal(s.spin, 360);
}
// The pinion may only start to withdraw once the key has left START.
program.steps.forEach((s, i) => {
  if (i > 0 && s.mesh < program.steps[i - 1].mesh) assert.ok(!s.key && !s.relay && !s.motor, 'frame ' + i);
});
assert.equal(phase(5), 'mesh');
assert.equal(sample(program, 28).mode, 2);
console.log('All 769 engine samples, labels, starter and fault states passed.');
