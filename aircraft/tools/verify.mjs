import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Vector3, Box3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { rig, SECONDS, FPS, atFrame } from '../web/motion.js';
const [UP, DOWN] = process.env.DA40_PROFILE === 'classroom' ? [18, 17] : [23, 16];
const [RIGHT, LEFT] = process.env.DA40_PROFILE === 'classroom' ? [31, 29] : [26, 24];
const input = await readFile('aircraft/assets/DA40-180.glb');
const gltf = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength), '');
const curves = JSON.parse(await readFile('aircraft/assets/channels.json', 'utf8'));
const root = gltf.scene,
  clip = gltf.animations[0],
  model = rig(gltf, curves);
const node = (name) => {
  let o = root.getObjectByName(name);
  assert.ok(o, 'Missing ' + name);
  return o;
};
const near = (a, b, tol, where) => assert.ok(Math.abs(a - b) <= tol, where + ' expected ' + b + ' got ' + a);
let triangles = 0;
root.traverse((o) => {
  if (!o.isMesh) return;
  const g = o.geometry;
  triangles += (g.index?.count || g.attributes.position.count) / 3;
  g.computeBoundingBox();
  assert.ok([...g.boundingBox.min, ...g.boundingBox.max].every(Number.isFinite), o.name);
});
const ids = new Set();
for (const track of clip.tracks) {
  ids.add(track.name.split('.')[0]);
  assert.ok(track.values.every(Number.isFinite), track.name + ' invalid');
  const size = track.getValueSize(),
    a = track.values.slice(0, size),
    b = track.values.slice(-size);
  const err = (s) => Math.hypot(...a.map((x, i) => x - s * b[i]));
  assert.ok(err(1) < 1e-5 || (size === 4 && err(-1) < 1e-5), track.name + ' open loop');
}
assert.equal(ids.size, 131);
root.updateMatrixWorld(true);
let size = new Box3().setFromObject(root, true).getSize(new Vector3());
near(size.x, 11.94, 0.005, 'Span');
near(size.z, 8.01, 0.003, 'Length');
const right = new Vector3(1, 0, 0),
  aft = new Vector3(0, 0, 1);
const rotated = (name, base) => base.clone().applyQuaternion(node(name).quaternion);
const rad = (x) => (x * Math.PI) / 180;
const def = (name) =>
  (Math.sign(node(name).quaternion.x) *
    2 *
    Math.asin(Math.min(1, Math.hypot(...node(name).quaternion.toArray().slice(0, 3)))) *
    180) /
  Math.PI;
for (let i = 0; i <= SECONDS * FPS; i++) {
  const time = i / FPS;
  model.pose(time);
  model.apply();
  const v = model.values;
  const shaft = rotated('Crankshaft', right),
    cam = rotated('Camshaft', right);
  const theta = rad(90 * time);
  near(shaft.x, Math.cos(theta), 0.0001, 'crank x');
  near(shaft.y, -Math.sin(theta), 0.0001, 'crank y');
  near(cam.y, Math.sin(theta / 2), 0.0001, 'half-speed cam');
  near(shaft.distanceTo(rotated('Propeller_hub', right)), 0, 0.0002, 'direct drive');
  near(shaft.distanceTo(rotated('Starter_ring_and_prop_flange', right)), 0, 0.0002, 'flange');
  for (let [n, s, phase] of [
    [1, 1, 0],
    [2, -1, 360],
    [3, 1, 180],
    [4, -1, 540],
  ]) {
    const a = theta - rad(phase),
      r = 0.0555625;
    const expected = s * (r * Math.cos(a) + Math.sqrt(0.193 ** 2 - (r * Math.sin(a)) ** 2));
    near(node('Piston_' + n).position.x, expected, 0.00005, 'slider ' + n);
  }
  near(def('Flap_L'), v.flaps * 42, 0.01, 'flap L');
  near(def('Flap_R'), v.flaps * 42, 0.01, 'flap R');
  near(def('Aileron_R'), -v.roll * (v.roll >= 0 ? 20 : 13), 0.01, 'right aileron');
  near(def('Aileron_L'), v.roll * (v.roll <= 0 ? 20 : 13), 0.01, 'left aileron');
  near(def('Elevator'), -v.pitch * (v.pitch >= 0 ? UP : DOWN), 0.01, 'pitch');
  near(def('Trim_tab'), v.trim * (v.trim >= 0 ? 12 : 39), 0.02, 'trim');
  near(def('Forward_canopy'), -51 * v.canopy, 0.01, 'canopy');
  const rud = node('Rudder').quaternion;
  near(
    (Math.sign(rud.y) * 2 * Math.acos(Math.min(1, rud.w)) * 180) / Math.PI,
    v.yaw * (v.yaw >= 0 ? RIGHT : LEFT),
    0.01,
    'rudder',
  );
}
assert.equal(node('Trim_tab').parent, node('Elevator'));
assert.equal(node('MT_blade_1').parent.parent, node('Propeller_hub'));
assert.equal(node('Control_stick_L').parent, node('Pitch_gimbal_L'));
assert.equal(node('Toe_brake_L_R').parent, node('Pedal_arm_L_R'));
for (const [k, c] of Object.entries(curves)) {
  let lo = Math.min(...c.map((x) => x[1])),
    hi = Math.max(...c.map((x) => x[1]));
  for (let i = 0; i <= 16; i++) {
    let x = lo + ((hi - lo) * i) / 16;
    model.set(k, x);
    model.apply();
    near(atFrame(c, model.times[k] * FPS), x, 1e-6, 'manual ' + k);
  }
}
model.pose(0);
model.set('roll', 1);
model.set('flaps', 20 / 42);
model.set('yaw', 1);
model.set('pitch', 1);
model.set('trim', -1);
model.apply();
near(def('Aileron_R'), -20, 0.005, 'right up');
near(def('Aileron_L'), 13, 0.005, 'left down');
near(def('Flap_L'), 20, 0.005, 'T/O');
near(def('Elevator'), -UP, 0.005, 'aft stick');
near(def('Trim_tab'), -39, 0.005, 'trim');
assert.ok(rotated('Rudder', aft).x > 0);
assert.equal(node('Nose_axle').quaternion.y, 0);
model.set('brakeL', 1);
model.set('caster', 1);
model.apply();
assert.ok(Math.abs(def('Toe_brake_L_L')) > 18);
near(def('Toe_brake_L_R'), 0, 0.0001, 'right pedal');
model.reset();
model.apply();
console.log({
  animatedObjects: ids.size,
  tracks: clip.tracks.length,
  independentGroups: model.groups.size,
  triangles,
  span: size.x,
  length: size.z,
});
console.log(
  'Verified all 481 playback samples, loop closure, direct drive, valve cam speed, piston travel, control signs, nested pivots and manual inputs.',
);
