import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { Vector3 } from 'three';
import { animator, sample, advance, direction, flows } from '../web/control.js';
const motion = JSON.parse(await readFile('propstudy/assets/motion.json', 'utf8'));
const bytes = await readFile('propstudy/assets/DA40-Propeller-Study.glb');
const data = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
const root = data.scene,
  obj = (id) => root.getObjectByName(id),
  a = animator(data);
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
  if (t <= 14) assert.equal(st.target, 2400);
  assert.ok(st.target < 2700.5, 'the tour stays within the limit');
  if (t >= 10) assert.equal(st.power, 0);
  if (t >= 4 && t <= 8) near(st.power, 240 / 350, 1e-6, 'power held');
  a.baked(t);
  root.updateMatrixWorld();
  for (let n = 1; n <= 3; n++) {
    const pin = obj('Blade_root_' + n).localToWorld(new Vector3(0, 0.078, 0.067));
    near(pin.x, 0.193 + obj('Pitch_yoke').position.x, 0.000003, 'pin ' + n);
  }
  near(obj('Piston').position.x - 0.398, obj('Pitch_yoke').position.x, 0.000003, 'piston');
  near(st.signal * 180, st.actual - st.target, 0.00001, 'rpm error');
  // The roller of the lever stays on the spring seat.
  const roller = obj('Speed_lever').localToWorld(new Vector3(0.055, 0, 0));
  near(roller.y - obj('Speeder_seat').getWorldPosition(new Vector3()).y, 0.039, 0.00001, 'roller on the seat');
  const poses = drives.map((o) => [o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
  a.manual(st, t);
  drives.forEach((d, i) => {
    const [p, q, s] = poses[i];
    near(d.position.distanceTo(p), 0, 0.000004, d.name);
    near(d.quaternion.angleTo(q), 0, 0.0001, d.name);
    near(d.scale.distanceTo(s), 0, 0.00002, d.name);
  });
  const oil = flows(st);
  assert.equal(oil.drain > 0, direction(st) < 0);
  assert.equal(oil.supply > 0, direction(st) > 0);
  assert.equal(Math.sign(oil.hub), direction(st));
  if (frame > 0 && Math.abs(st.signal) > 0.02) {
    assert.equal(Math.sign(st.pitch - sample(motion, t - 1 / 24).pitch), direction(st));
  }
}
for (let target of [1400, 2100, 2400, 2700]) {
  for (let power of [-1, -0.32, 0, 0.42, 1]) {
    const state = { ...sample(motion, 0), target, power };
    advance(state, 16);
    const pitch = 18 + (2400 + power * 525 - target) / 60;
    if (pitch < 11.0) assert.equal(state.stop, 'fine');
    else if (pitch > 30) assert.equal(state.stop, 'coarse');
    else near(state.actual, target, 1, 'governed rpm');
    near(state.pitch, Math.max(11.0, Math.min(30, pitch)), 0.03, 'pitch');
  }
}
console.log(
  '481 motion samples and 20 manual settings passed. Verified 3 pins, piston travel, spring height, valve direction, flow, pitch stops and clip seam.',
);
import { cases, section, ground, runUp, RunUp } from '../web/study.js';
import { parts } from '../web/parts.js';
root.traverse((o) => {
  if (o.userData.role) assert.ok(parts[o.userData.role], o.name);
});
for (const [key, change] of Object.entries(cases)) {
  const st = { ...sample(motion, 0), ...change };
  advance(st, 1);
  if (st.fault) assert.ok(Object.values(flows(st)).every((v) => v === 0));
  else if (
    key === 'fast' ||
    key === 'powerUp' ||
    key === 'less' ||
    key === 'coarse' ||
    key === 'cycle' ||
    key === 'tach'
  )
    assert.ok(st.pitch > 18 && direction(st) === 1);
  else assert.ok(st.pitch < 18 && direction(st) === -1);
  advance(st, 15);
  if (key === 'loss') assert.ok(st.pitch === 11.0 && st.actual > st.target);
  else if (key === 'jam') assert.ok(st.pitch === 18 && st.actual > st.target);
  else if (['fine', 'coarse'].includes(key)) assert.equal(st.stop, key);
  else near(st.actual, st.target, 1, 'governing');
  if (key === 'tach') assert.ok(st.indication === 2400 && st.actual === 2100);
  if (key === 'cycle') st.target = 2400;
  if (st.fault || key === 'cycle') {
    st.fault = '';
    advance(st, 15);
    near(st.actual, st.target, 1, 'recovery');
  }
  for (let r of [40, 60, 75, 90]) {
    const v = section(st, r);
    near(v.beta - v.phi, v.alpha, 1e-9, 'local angle');
    if (r === 75) near((v.beta * 180) / Math.PI, st.pitch, 1e-8, 'pitch reference');
  }
}
assert.ok(flows(sample(motion, 0)).bypass > 0);
// Run-up check: 2,000 RPM on the fine stop, three lever cycles, a drop of 250 to 500 each time.
const run = { ...sample(motion, 0), ...ground },
  check = new RunUp();
const seen = { min: 9999, hub: false, back: false, lines: new Set() };
advance(run, 0.001);
assert.ok(run.stop === 'fine' && Object.entries(flows(run)).every(([k, v]) => k === 'bypass' || v === 0));
for (let s = 0; s < 27; s += 1 / 30) {
  run.target = runUp(s);
  advance(run, 1 / 30);
  check.step(run.actual);
  seen.lines.add(check.text(run, true).replace(/\d+/g, '#'));
  seen.min = Math.min(seen.min, run.actual);
  seen.hub ||= flows(run).hub > 0;
  seen.back ||= flows(run).hub < 0;
}
assert.ok(seen.hub && seen.back, 'run-up check moves oil both ways');
assert.ok(2000 - seen.min >= 250 && 2000 - seen.min <= 500, 'drop ' + (2000 - seen.min));
assert.equal(check.cycles, 3);
near(run.actual, 2000, 1, 'run-up recovery');
assert.equal(run.target, 2700);
assert.ok(/Three cycles done/.test(check.text(run, true)) && seen.lines.size >= 6);
// The student's own cycles: too small and too large drops do not count.
for (const [target, seconds, cycles, last] of [
  [2100, 4, 0, ''],
  [1850, 6, 0, 'short'],
  [1650, 6, 1, 'good'],
  [1400, 8, 1, 'deep'],
  [1550, 8, 2, 'good'],
]) {
  const own = (seen.own ??= new RunUp());
  for (const value of [target, 2700]) {
    run.target = value;
    for (let s = 0; s < seconds; s += 1 / 30) {
      advance(run, 1 / 30);
      own.step(run.actual);
    }
  }
  assert.deepEqual([own.cycles, own.last], [cycles, last], 'lever at ' + target);
}
console.log('All 12 cases, the run-up check, fault clearing, local blade angles and component roles passed.');
