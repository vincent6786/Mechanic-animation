import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { motion, sample, assess, cases, rpm, live, order } from '../web/control.js';
import { anchors, layout, links, parts } from '../web/parts.js';

const program = JSON.parse(await readFile('ignition/assets/motion.json', 'utf8'));
const bytes = await readFile('ignition/assets/DA40-Ignition.glb');
const data = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
const root = data.scene,
  apply = motion(root, program),
  clip = data.animations[0];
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
    const a = interp.evaluate(Math.fround(t));
    const b = obj[property].toArray();
    const gap = (sign) => Math.hypot(...b.map((v, k) => v - sign * a[k]));
    const delta = property === 'quaternion' ? Math.min(gap(1), gap(-1)) : gap(1);
    assert.ok(delta < 0.00012, obj.name + ' ' + property + ' at frame ' + i + ' delta ' + delta);
  }
}
assert.deepEqual(order, [1, 3, 2, 4]);
for (const [t, r] of [
  [0, 2000],
  [10.8, 1900],
  [14.8, 2000],
  [17.8, 1880],
  [21.8, 2000],
]) {
  assert.equal(rpm(sample(program, t), t), r);
}
assert.deepEqual(assess({ L: 175, R: 125 }), { drop: false, split: false, zero: false, diff: 50 });
assert.ok(assess({ L: 176, R: 125 }).drop);
assert.ok(assess({ L: 175, R: 124 }).split);
assert.ok(assess(cases.open).zero);
assert.ok(assess(cases.rough).drop);
assert.ok(!assess(cases.split).drop && assess(cases.split).split);
const objects = [];
root.traverse((o) => {
  if (o.userData.drive) objects.push(o);
});
assert.equal(objects.length, tracks.length);
const visible = (kind, side) =>
  objects.filter(
    (o) => o.userData.drive === kind && (!side || o.userData.bank === side) && o.scale.x > 0.1,
  );
for (const fault of Object.keys(cases))
  for (const key of ['L', 'BOTH', 'R']) {
    const st = { fault, key, when: 0, prev: 'BOTH' };
    for (const [idx, number] of order.entries()) {
      apply(st, 0.5 * idx + 0.03);
      for (const bank of ['L', 'R']) {
        const on = key === bank || key === 'BOTH' || (fault === 'open' && bank === 'R');
        assert.equal(live(st, bank), on);
        assert.deepEqual(
          visible('flash', bank).map((o) => o.userData.index),
          on ? [number] : [],
        );
        assert.equal(visible('grounded', bank).length, on ? 0 : 1);
      }
    }
    apply(st, 0.72);
    assert.equal(visible('far').length > 0, key !== 'BOTH' && !(fault === 'open' && key === 'L'));
  }
console.log(
  tracks.length +
    ' animated parts match for all 673 samples. Verified plug order, grounding, flame travel, 12 switch cases and RPM limits.',
);
for (const time of [10, 14, 17, 21]) {
  const before = sample(program, time - 0.01);
  const after = sample(program, time);
  assert.notEqual(before.key, after.key);
  assert.equal(rpm(before, time - 0.01), rpm(after, time));
}
