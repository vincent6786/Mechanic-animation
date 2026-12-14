import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { Vector3 } from 'three';
import { animator, sample, advance, direction } from '../web/control.js';
const motion = JSON.parse(await readFile('propeller/assets/motion.json', 'utf8'));
const bytes = await readFile('propeller/assets/DA40-Propeller.glb');
const data = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
const root = data.scene,
  obj = (id) => root.getObjectByName(id),
  a = animator(data, motion);
const clip = data.animations[0];
const near = (x, y, tol, msg) => assert.ok(Math.abs(x - y) <= tol, msg + ' expected ' + y + ' actual ' + x);
const drives = [];
root.traverse((o) => {
  if (o.userData.drive && o.userData.drive !== 'flow') drives.push(o);
});
assert.equal(clip.duration, 20);
assert.equal(drives.length, 15);
for (const tr of clip.tracks) {
  assert.ok(tr.values.every(Number.isFinite), tr.name);
  const len = tr.getValueSize(),
    head = tr.values.slice(0, len),
    tail = tr.values.slice(-len);
  const dist = (sign) => Math.hypot(...head.map((v, i) => v - sign * tail[i]));
  assert.ok(dist(1) < 0.00005 || (len === 4 && dist(-1) < 0.00005), tr.name + ' seam');
}
for (let frame = 0; frame <= 480; frame++) {
  const t = frame / 24,
    st = sample(motion, t);
  if (t <= 14) assert.equal(st.target, 2300);
  if (t >= 10) assert.equal(st.power, 0);
  if (t >= 4 && t <= 8) near(st.power, 240 / 350, 1e-6, 'power held');
  a.baked(t);
  root.updateMatrixWorld();
  for (let n = 1; n <= 3; n++) {
    const pin = obj('Blade_root_' + n).localToWorld(new Vector3(0, 0.078, 0.067));
    near(pin.x, 0.193 + obj('Pitch_yoke').position.x, 0.000003, 'pin ' + n);
  }
  near(obj('Piston').position.x - 0.398, obj('Pitch_yoke').position.x, 0.000003, 'piston');
  near(st.signal * 120, st.actual - st.target, 0.00001, 'rpm error');
  const poses = drives.map((o) => [o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
  a.manual(st, t);
  drives.forEach((d, i) => {
    const [p, q, s] = poses[i];
    near(d.position.distanceTo(p), 0, 0.000004, d.name);
    near(d.quaternion.angleTo(q), 0, 0.0001, d.name);
    near(d.scale.distanceTo(s), 0, 0.00002, d.name);
  });
  a.arrows(st, t);
  const count = (key) => obj(key + '_arrow_1').visible;
  assert.equal(count('Return'), direction(st) < 0);
  assert.equal(count('Pressure'), direction(st) > 0);
  if (frame > 0 && Math.abs(st.signal) > 0.02) {
    assert.equal(Math.sign(st.pitch - sample(motion, t - 1 / 24).pitch), direction(st));
  }
}
for (let target of [2100, 2200, 2300, 2500]) {
  for (let power of [-1, -0.32, 0, 0.42, 1]) {
    const state = { ...sample(motion, 0), target, power };
    advance(state, 16);
    const pitch = 18 + (2300 + power * 350 - target) / 40;
    if (pitch < 10.5) assert.equal(state.stop, 'fine');
    else if (pitch > 30) assert.equal(state.stop, 'coarse');
    else near(state.actual, target, 1, 'governed rpm');
    near(state.pitch, Math.max(10.5, Math.min(30, pitch)), 0.03, 'pitch');
  }
}
console.log(
  '481 motion samples and 20 manual settings passed. Verified 3 pins, piston travel, spring height, valve direction, flow, pitch stops and clip seam.',
);
