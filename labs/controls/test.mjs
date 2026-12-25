import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { Vector3 } from 'three';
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
console.log('All axes, combined trim and pitch, selector travel and 101 combined poses passed.');
