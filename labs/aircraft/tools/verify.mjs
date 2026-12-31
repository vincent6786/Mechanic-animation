import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Vector3, Box3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { rig, SECONDS, FPS, atFrame } from '../web/motion.js';
import { controls } from '../web/data.js';
const [UP, DOWN] = process.env.DA40_PROFILE === 'published' ? [23, 16] : [18, 17];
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
assert.equal(ids.size, 138);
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
// The actuator is left of the centreline. Its fixed-length spindle pulls out of the gearbox face,
// and the fork stays on the idler pin. Model millimetres (x, y, z) are (x, z, -y) here.
const face = new Vector3(-0.08, 0.612, 3.06);
function flapDrive() {
  root.updateMatrixWorld(true);
  const end = node('Flap_jackscrew').localToWorld(new Vector3(0, 0.24, 0)),
    pin = node('Flap_drive').localToWorld(new Vector3(-0.092, -0.032, 0));
  near(end.distanceTo(pin), 0, 0.001, 'spindle on idler pin');
  return end.distanceTo(face);
}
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
  near(cam.y, -Math.sin(theta / 2), 0.0001, 'half-speed cam, same direction');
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
  near(def('Flap_torsion_tube'), v.flaps * 42, 0.01, 'torsion tube');
  flapDrive();
  near(def('Aileron_R'), -v.roll * (v.roll >= 0 ? 20 : 13), 0.01, 'right aileron');
  near(def('Aileron_L'), v.roll * (v.roll <= 0 ? 20 : 13), 0.01, 'left aileron');
  near(def('Elevator'), -v.pitch * (v.pitch >= 0 ? UP : DOWN), 0.01, 'pitch');
  near(def('Trim_tab'), v.trim * (v.trim >= 0 ? 12 : 39), 0.02, 'trim');
  near(def('Forward_canopy'), -51 * v.canopy, 0.01, 'canopy');
  const rud = node('Rudder').quaternion;
  near(
    (Math.sign(rud.y) * 2 * Math.acos(Math.min(1, rud.w)) * 180) / Math.PI,
    v.yaw * (v.yaw >= 0 ? 26 : 24),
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
    // The selector is posed by its value, not by a time in the clip.
    near(k === 'selector' ? model.times[k] : atFrame(c, model.times[k] * FPS), x, 1e-6, 'manual ' + k);
  }
}
const reach = (flaps) => {
  model.set('flaps', flaps);
  model.apply();
  return flapDrive();
};
const up = reach(0),
  takeoff = reach(20 / 42),
  landing = reach(1);
assert.ok(up < takeoff && takeoff < landing);
assert.ok(landing - up > 0.05 && landing - up < 0.075, 'spindle travel ' + (landing - up));
for (const n of ['Flap_motor', 'Flap_jackscrew', 'Flap_switches', 'Flap_cam'])
  for (const flaps of [0, 1]) {
    reach(flaps);
    assert.ok(new Box3().setFromObject(node(n), true).max.x < 0, n + ' is left of the centreline');
  }
// Three selector stops, OFF past RIGHT.
assert.deepEqual(
  controls.power.find((c) => c[0] === 'selector').slice(2),
  [['LEFT', 'RIGHT', 'OFF'], [-1, 1, 3]],
);
for (const v of [-1, 1, 3]) {
  model.set('selector', v);
  model.apply();
  const pointer = new Vector3(0, 0, -1).applyQuaternion(node('Fuel_selector').quaternion);
  near(Math.atan2(pointer.x, -pointer.z), rad(55 * v), 0.001, 'selector angle ' + v);
}
assert.ok(node('Pitot_static_probe') && node('Stall_warning_opening'));
// The ELT sits inside the tail cone behind the cabin, its whip on top of the skin above it.
const boxOf = (n) => new Box3().setFromObject(node(n), true),
  elt = boxOf('ELT_transmitter'),
  whip = boxOf('ELT_antenna');
assert.ok(elt.min.z > 3.8 && elt.max.z < 4.3 && Math.max(-elt.min.x, elt.max.x) < 0.41, 'ELT place');
assert.ok(elt.max.y < whip.min.y + 0.03 && whip.max.y > elt.max.y + 0.15, 'whip above the ELT');
assert.equal(controls.power.find((c) => c[0] === 'governor')[1], 'RPM lever');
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
