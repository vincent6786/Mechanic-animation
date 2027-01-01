import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { motion, sample, assess, cases, rpm, live, boosted, LAG, order, keys, front, egt } from '../web/control.js';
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
  [10.8, 1880],
  [14.8, 2000],
  [17.8, 1900],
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
  for (const key of keys) {
    const st = { fault, key, when: 0, prev: 'BOTH' };
    for (const [idx, number] of order.entries()) {
      for (const bank of ['L', 'R']) {
        // During the start the left spark is late.
        apply(st, 0.5 * idx + (boosted(st, bank) ? LAG + 0.01 : 0.1));
        const on = key === bank || key === 'BOTH' || key === 'START' || (fault === 'open' && bank === 'R');
        assert.equal(live(st, bank), on);
        assert.deepEqual(
          visible('flash', bank).map((o) => o.userData.index),
          on ? [number] : [],
        );
        assert.equal(visible('grounded', bank).length, on ? 0 : 1);
      }
    }
    // The left magneto in START: nothing before the late contact opens, then three sparks.
    if (key === 'START')
      for (const [idx, number] of order.entries()) {
        let sparks = 0;
        for (let k = 0, was = false; k < 0.5; k += 0.005) {
          apply(st, 0.5 * idx + k);
          const now = visible('flash', 'L').some((o) => o.userData.index === number);
          if (k < LAG) assert(!now, 'too early');
          if (now && !was) sparks++;
          was = now;
        }
        assert.equal(sparks, 3);
      }
    apply({ ...st, still: true }, 0.1);
    assert.equal(visible('flash').length + visible('arc').length + visible('post').length, 0);
  }
const { drive, grounded } = await import('../web/control.js');
for (const fault of ['normal', 'open']) {
  const state = { key:'OFF', fault, when:0, age:3, from:2000 };
  let p = { spin:1, stopped:false };
  for(let n=0;n<180;n++) p=drive(state,p.spin,p.stopped,1/60);
  assert.equal(grounded(state), fault==='normal');
  assert.equal(p.stopped, fault==='normal');
  assert.equal(p.spin, fault==='normal'?0:1);
  assert.equal(rpm(state,3), fault==='normal'?0:1880);
  assert.equal(egt(state), fault==='normal'?'falls':'rises');
  assert.equal(drive({...state,key:'BOTH'},0,true,.1).travel,0);
  assert(drive({...state,key:'START'},0,true,.1).travel>0);
}
// OFF runs the engine down, and it does not run again without the starter.
const run = { fault: 'normal', when: 0, from: 2000, age: 2 };
assert.equal(rpm({ ...run, key: 'OFF' }, 0), 0);
assert.equal(rpm({ ...run, key: 'BOTH', stopped: true, from: 0 }, 0), 0);
assert.equal(rpm({ ...run, key: 'BOTH' }, 0), 2000);
// EGT: hotter on one magneto, falls without a spark. A live P-lead fault keeps both magnetos firing on L.
assert.deepEqual(
  keys.slice(0, 4).map((key) => egt({ key, fault: 'normal' })),
  ['falls', 'rises', 'rises', 'normal'],
);
assert.equal(egt({ key: 'L', fault: 'open' }), 'normal');
assert.equal(egt({ key: 'BOTH', fault: 'normal', stopped: true }), 'falls');
assert.ok(front(0.02) < 0 && front(0.5) > 125);
console.log(
  tracks.length +
    ' animated parts match for all 673 samples. Verified plug order, five switch positions, grounding and RPM.',
);
for (const time of [10, 14, 17, 21]) {
  const before = sample(program, time - 0.01);
  const after = sample(program, time);
  assert.notEqual(before.key, after.key);
  assert.equal(rpm(before, time - 0.01), rpm(after, time));
}
