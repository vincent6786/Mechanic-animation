import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { motion, sample, rates, phase, manualStep } from '../web/control.js';
import { anchors, layout, links, parts } from '../web/parts.js';

const program = JSON.parse(await readFile('brakes/assets/motion.json', 'utf8'));
const bytes = await readFile('brakes/assets/DA40-Brakes.glb');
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
// The two pedal sets share a wheel circuit but only copilot pressure
// traverses the link between the two master cylinders.
for (const co of [0, 1])
  for (const l of [0, 0.5, 1])
    for (const r of [0, 0.5, 1]) {
      const s = { ...sample(program, 0), co, l, r };
      manualStep(s, 0.01, 0);
      apply(s);
      assert.equal(s.L, l);
      assert.equal(s.R, r);
      assert.equal(rates(s).linkL, co * l);
      assert.equal(rates(s).linkR, co * r);
      assert.equal(root.getObjectByName('pilot_toe_L').rotation.x, -0.44 * l * (1 - co));
      assert.equal(root.getObjectByName('copilot_toe_R').rotation.x, -0.44 * r * co);
      const piston = root.getObjectByName('Piston_and_pressure_plate').position.x;
      const bridge = root.getObjectByName('Floating_caliper').position.x;
      assert.ok(Math.abs(piston + bridge) < 1e-6);
      assert.ok(Math.abs(piston - 0.017 * Math.min(1, l * 2.4)) < 1e-6);
      manualStep(s, 1, 1);
      s.l = s.r = 0;
      manualStep(s, 1, 1);
      assert.equal(s.L, l);
      assert.equal(s.R, r);
      manualStep(s, 1, 0);
      assert.equal(s.L, 0);
      assert.equal(s.R, 0);
    }
const at = (t) => sample(program, t);
for (const [t, key] of [
  [1, 'system'],
  [5, 'master'],
  [8, 'disc'],
  [14, 'taxi'],
  [17, 'system'],
  [21, 'park'],
  [24, 'system'],
])
  assert.equal(phase(t), key);
assert.ok(at(13).L > at(13).R && at(15).R > at(15).L);
assert.equal(at(20.5).L, 0);
assert.equal(at(22).l, 0);
assert.ok(at(22).L > 0);
assert.ok(at(24).L > at(22).L && at(24).l === 0 && at(24).r === 0);
assert.equal(at(27).L, 0);
assert.equal(at(27).R, 0);
console.log(
  'Verified',
  tracks.length,
  'tracks at 673 samples, 18 manual input combinations, caliper clearance and parking hold.',
);
