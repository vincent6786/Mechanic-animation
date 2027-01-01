import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { Box3, Vector3 } from 'three';
import { driver } from './motion.js';
import * as flaps from './flapdrive.js';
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

// The page about the flap drive: where the flaps stop in each case.
{
  const travel = (want, fault, pos) => {
    const s = { want, fault, pos, dir: 1, stall: 0, tripped: false };
    flaps.changed(s, { want, fault });
    let n = 0;
    while (flaps.tick(s, 0.02) && n++ < 2000);
    assert.ok(n < 2000, want + ' ' + fault + ' never ends');
    return [Math.round(s.pos * 10) / 10, s.tripped, flaps.lights(s)];
  };
  const one = (k) => ({ up: k === 'up', to: k === 'to', ldg: k === 'ldg' }),
    dark = one('');
  for (const [want, fault, from, pos, tripped, lamps] of [
    ['to', 'none', 0, 20, false, one('to')],
    ['ldg', 'none', 20, 42, false, one('ldg')],
    ['up', 'none', 42, 0, false, one('up')],
    ['to', 'none', 42, 20, false, one('to')],
    ['ldg', 'power', 12, 12, false, dark],
    ['ldg', 'motor', 0, 0, false, one('up')],
    ['ldg', 'ldg', 20, flaps.LIMIT[1], false, one('ldg')],
    ['ldg', 'both', 20, flaps.STOP[1], true, dark],
    ['to', 'to', 0, flaps.LIMIT[1], false, one('ldg')],
    ['to', 'to', 42, flaps.LIMIT[0], false, one('up')],
    ['up', 'to', 42, 0, false, one('up')],
    ['to', 'light', 0, 20, false, dark],
  ])
    assert.deepEqual(travel(want, fault, from), [pos, tripped, lamps], [want, fault, from].join());
  const held = { want: 'ldg', fault: 'both', pos: 20, dir: 1, stall: 0, tripped: false };
  while (flaps.tick(held, 0.02));
  held.want = 'up';
  flaps.changed(held, { want: 'up' });
  assert.ok(held.tripped && !flaps.tick(held, 0.02), 'a tripped breaker stays out');
  assert.deepEqual(flaps.lights({ pos: 10, fault: 'none' }), { up: true, to: true, ldg: false });
  assert.deepEqual(flaps.lights({ pos: 30, fault: 'none' }), { up: false, to: true, ldg: true });
}
