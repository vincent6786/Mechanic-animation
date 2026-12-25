import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { motion, sample, rates } from '../web/control.js';
import { anchors, layout, links, parts } from '../web/parts.js';

const program = JSON.parse(await readFile('fuel/assets/motion.json', 'utf8'));
const bytes = await readFile('fuel/assets/DA40-Fuel.glb');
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
const markers = {};
root.traverse((o) => {
  if (o.userData.path) (markers[o.userData.path] ??= []).push(o);
});
const active = (key) => markers[key].some((o) => o.scale.x > 0.002);
for (let i = 0; i <= 672; i++) {
  const t = i / 24;
  const st = sample(program, t);
  apply(st, t);
  for (const { obj, property, interp } of tracks) {
    if (obj.userData.drive === 'flow' && i % 3) continue;
    const a = interp.evaluate(t);
    const b = obj[property].toArray();
    const gap = (sign) => Math.hypot(...b.map((v, k) => v - sign * a[k]));
    const delta = property === 'quaternion' ? Math.min(gap(1), gap(-1)) : gap(1);
    assert.ok(delta < 0.00012, obj.name + ' ' + property + ' at frame ' + i + ' delta ' + delta);
  }
  for (let k = 1; k <= 4; k++) assert.equal(active('Line_' + k), st.mixture > 0);
  assert.equal(active('Left_pickup'), st.tank === -1 && st.mixture > 0);
  assert.equal(active('Right_pickup'), st.tank === 1 && st.mixture > 0);
  assert.equal(active('Mist_1'), st.mixture > 0);
  assert.equal(active('Breath_0'), st.mixture > 0 && t % 4 > 0 && t % 4 < 1);
}
let total = 0;
for (const tank of [-1, 0, 1])
  for (const pump of [true, false])
    for (const mixture of [0, 0.45, 1])
      for (const throttle of [0, 0.38, 1]) {
        const state = { tank, pump, throttle, mixture };
        apply(state, 20.5);
        const flowing = Boolean(tank && mixture);
        for (const key of ['Outlet', 'Line_1', 'Line_2', 'Line_3', 'Line_4', 'Mist_0'])
          assert.equal(active(key), flowing);
        assert.equal(active('Left_pickup'), flowing && tank === -1);
        assert.equal(active('Right_pickup'), flowing && tank === 1);
        assert.equal(root.getObjectByName('Boost_status').scale.x > 0.1, pump);
        assert.equal(rates(state).flow, rates({ ...state, pump: !pump }).flow);
        assert.equal(rates(state).air, rates({ ...state, mixture: 1 }).air);
        total++;
      }
console.log(
  'Verified ' + tracks.length + ' tracks across 673 tour samples and ' + total + ' manual settings.',
);
