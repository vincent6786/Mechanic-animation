// Load the actual runtime asset through Three.js, including the meshopt decoder.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AnimationMixer, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { order, stations, stroke, parts, visibleIn } from '../web/engine.js';
const input = await readFile('assets/engine.glb');
const gltf = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength), '');
const root = gltf.scene;
const node = (name) => {
  const ob = root.getObjectByName(name);
  assert.ok(ob, 'Missing ' + name);
  return ob;
};
const clip = gltf.animations[0];
assert.equal(gltf.animations.length, 1);
assert.equal(clip.duration, 8);
assert.equal(clip.tracks.length, 52);
// Include the end keys, since playback at exactly clip.duration wraps to zero.
for (const track of clip.tracks) {
  const size = track.getValueSize();
  const first = track.values.slice(0, size),
    last = track.values.slice(-size);
  const err = Math.hypot(...first.map((x, i) => x - last[i]));
  const negErr = Math.hypot(...first.map((x, i) => x + last[i]));
  assert.ok(err < 0.00001 || (size === 4 && negErr < 0.00001), track.name + ' does not loop');
}
const mixer = new AnimationMixer(root);
mixer.clipAction(clip).play();
let nodes = 0,
  meshes = 0,
  triangles = 0;
const roles = new Set();
const groups = { assembled: 0, cutaway: 0, mechanism: 0 };
root.traverse((o) => {
  if (o.userData.role) {
    assert.ok(o.userData.role in parts, 'Unknown part ' + o.name);
    nodes++;
    roles.add(o.userData.role);
    for (const mode of Object.keys(groups)) groups[mode] += Number(visibleIn(o, mode));
  }
  if (o.isMesh) {
    meshes++;
    const g = o.geometry;
    triangles += (g.index?.count || g.attributes.position.count) / 3;
    g.computeBoundingBox();
    assert.ok(Number.isFinite(g.boundingBox.min.x + g.boundingBox.max.z), 'Invalid mesh ' + o.name);
  }
});
assert.equal(roles.size, Object.keys(parts).length);
assert.ok(groups.assembled > groups.cutaway && groups.cutaway > groups.mechanism && groups.mechanism >= 42);

function within(value, expected, tolerance, where) {
  const delta = Math.abs(value - expected);
  assert.ok(
    delta < tolerance,
    where + ' error ' + delta + ' (actual ' + value + ', expected ' + expected + ')',
  );
}
// Front accessories: present, with a name and a text, and shown only outside the mechanism view.
for (const [name, role] of [
  ['Propeller_governor', 'governor'],
  ['Alternator', 'alternator'],
  ['Alternator_pulley', 'alternator'],
  ['Alternator_belt', 'belt'],
]) {
  const ob = node(name);
  assert.equal(ob.userData.role, role);
  assert.ok(parts[role][0] && parts[role][1], role + ' has no text');
  assert.ok(visibleIn(ob, 'assembled') && !visibleIn(ob, 'mechanism'), name);
}
const X = new Vector3(1, 0, 0);
for (let angle = 0; angle <= 720; angle++) {
  const rad = (angle * Math.PI) / 180;
  mixer.setTime(angle / 90);
  const crank = X.clone().applyQuaternion(node('Crankshaft').quaternion);
  const cam = X.clone().applyQuaternion(node('Camshaft').quaternion);
  within(crank.x, Math.cos(rad), 0.0001, 'crank cosine');
  within(crank.y, -Math.sin(rad), 0.0001, 'crank direction');
  // One idler gear between crankshaft and camshaft: the cam turns the same way, at half the speed.
  within(cam.x, Math.cos(rad / 2), 0.0001, 'cam cosine');
  within(cam.y, -Math.sin(rad / 2), 0.0001, 'cam direction');
  for (const [name, turns] of [
    ['idlerL', -0.5],
    ['idlerR', -0.5],
    ['magnetoL', 1],
    ['magnetoR', 1],
  ]) {
    const gear = X.clone().applyQuaternion(node('Gear_' + name).quaternion);
    within(gear.x, Math.cos(turns * rad), 0.0002, name + ' cosine');
    within(gear.y, -Math.sin(turns * rad), 0.0002, name + ' direction');
  }
  // The belt turns the alternator three times as fast, the same way round as the crankshaft.
  const fast = X.clone().applyQuaternion(node('Alternator_pulley').quaternion);
  within(fast.x, Math.cos(3 * rad), 0.0002, 'alternator cosine');
  within(fast.y, -Math.sin(3 * rad), 0.0002, 'alternator direction');
  within(
    node('Starter_ring_and_prop_flange').quaternion.angleTo(
      node('Crankshaft').quaternion.clone().normalize(),
    ),
    0,
    0.001,
    'drive',
  );
  assert.deepEqual(order.map((c) => stroke(angle, c)).sort(), [0, 1, 2, 3]);
  for (const n of order) {
    const [side, axial] = stations[n],
      fire = order.indexOf(n) * 180;
    const local = (angle + 720 - fire) % 720,
      phi = (local * Math.PI) / 180;
    const rod = node('Rod_' + n),
      p = node('Piston_' + n);
    const y = -side * 0.0555625 * Math.sin(phi);
    const wrist = side * (0.0555625 * Math.cos(phi) + Math.sqrt(0.193 ** 2 - y * y));
    within(p.position.x, wrist, 0.000038, 'piston ' + n);
    within(p.position.z, axial, 0.000001, 'station ' + n);
    within(rod.position.x, side * 0.0555625 * Math.cos(phi), 0.00003, 'journal ' + n);
    within(rod.position.y, y, 0.00003, 'pin ' + n);
    const end = new Vector3(side * 0.193, 0, 0).applyQuaternion(rod.quaternion).add(rod.position);
    within(end.distanceTo(p.position), 0, 0.00004, 'rod end ' + n);
    for (const [name, from] of [
      ['Exhaust', 180],
      ['Intake', 360],
    ]) {
      const open = local >= from && local < from + 180;
      const lift = open ? 0.011 * Math.sin(phi) ** 2 : 0;
      const id = name + '_' + n;
      within(node('Valve_' + id).position.x, -side * lift, 0.000012, 'valve ' + id);
      within(node('Pushrod_' + id).position.x, side * lift, 0.000012, 'pushrod ' + id);
      within(0.041 * (1 - node('Spring_' + id).scale.x), lift, 0.000012, 'spring ' + id);
      const rocker = new Vector3(0, 0.032, 0).applyQuaternion(node('Rocker_' + id).quaternion);
      within(rocker.x, side * lift, 0.000012, 'rocker ' + id);
    }
  }
}
console.log({ nodes, meshes, triangles, groups, roles: roles.size, tracks: clip.tracks.length });
console.log('All 721 samples passed, including the loop boundary.');
