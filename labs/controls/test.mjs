import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { Box3, Vector3 } from 'three';
import { driver } from './motion.js';
const data = await readFile('controls/DA40-Flight-Controls.glb');
const g = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
const apply = driver(g),
  get = (n) => g.scene.getObjectByName(n);
const test = (s) => {
  apply(s);
  g.scene.updateMatrixWorld(true);
};
const pos = (n, x = 0, y = 0, z = 0.15) => new Vector3(x, y, z).applyMatrix4(get(n).matrixWorld);
const y = (n) => pos(n).y;
test([0, 0, 0, 0, 0, 0]);
let neutrals = ['Aileron_L', 'Aileron_R', 'Flap_L', 'Flap_R', 'Elevator', 'Trim_tab'];
const neutral = Object.fromEntries(neutrals.map((n) => [n, y(n)]));
const delta = (n) => y(n) - neutral[n];
for (let sign of [-1, 1]) {
  test([sign, sign, sign, 1, 0, 1]);
  assert.ok(delta('Aileron_L') * sign < 0 && delta('Aileron_R') * sign > 0);
  assert.ok(delta('Elevator') * sign > 0);
  assert.ok(pos('Rudder').x * sign > 0);
  assert.ok(delta('Flap_L') < 0 && delta('Flap_R') < 0);
  assert.ok(pos('Control_stick_L', 0, 0.3, 0).x * sign > -0.272 * sign);
  const base = y('Trim_tab');
  test([sign, sign, sign, 1, sign, 1]);
  assert.ok((y('Trim_tab') - base) * sign < 0);
  assert.ok(pos('Pedal_arm_L_R', 0, -0.143, 0).z * sign < 1.561 * sign);
}
test([0, 0, 0, 0, 0, 1]);
const angle = get('Flap_switch').quaternion.clone();
assert.ok(Math.abs(delta('Flap_R')) < 0.0001);
test([0, 0, 0, 20 / 42, 0, 1]);
assert.ok(angle.angleTo(get('Flap_switch').quaternion) < 0.001);
assert.ok(delta('Flap_R') < 0);
for (let i = 0; i <= 100; i++) {
  const u = i / 100;
  test([2 * u - 1, 1 - 2 * u, 2 * u - 1, u, 2 * u - 1, 1]);
  g.scene.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
}
// Flap actuator: left of the centreline, spindle pulls out 50 to 75 mm, fork stays on the idler pin,
// torsion tube turns with the flaps. Model millimetres (x, y, z) are (x, z, -y) here.
const face = new Vector3(-0.08, 0.612, 3.06),
  angleOf = (n) => 2 * Math.acos(Math.min(1, Math.abs(get(n).quaternion.w)));
const reach = [];
for (const flap of [0, 20 / 42, 1]) {
  test([0, 0, 0, flap, 0, flap]);
  const end = get('Flap_jackscrew').localToWorld(new Vector3(0, 0.24, 0)),
    pin = get('Flap_drive').localToWorld(new Vector3(-0.092, -0.032, 0));
  assert.ok(end.distanceTo(pin) < 0.001, 'spindle left the idler pin');
  reach.push(end.distanceTo(face));
  for (const n of ['Flap_motor', 'Flap_jackscrew', 'Actuator_drive', 'Flap_switches', 'Flap_cam'])
    assert.ok(new Box3().setFromObject(get(n), true).max.x < 0, n + ' is not left of the centreline');
  for (const n of ['Flap_torsion_tube', 'Flap_L', 'Flap_R'])
    assert.ok(Math.abs(angleOf(n) - (flap * 42 * Math.PI) / 180) < 0.001, `${n} angle ${(angleOf(n) * 180) / Math.PI} at ${flap}`);
}
assert.ok(reach[0] < reach[1] && reach[1] < reach[2]);
assert.ok(reach[2] - reach[0] > 0.05 && reach[2] - reach[0] < 0.075, 'spindle travel');
console.log('All axes, combined trim and pitch, selector travel and 101 combined poses passed.');
