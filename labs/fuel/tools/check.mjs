import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { motion, sample, rates, feeds, valveAngle, catchLift } from '../web/control.js';
import { anchors, layout, links, parts } from '../web/parts.js';
import * as supply from '../web/feed.js';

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
// Every part of the model can be read about.
root.traverse((o) => {
  const { role, layer } = o.userData;
  if (layer && role && !['flow', 'mount'].includes(role)) assert.ok(parts[role], 'No part text for ' + role);
});
const node = (name) => root.getObjectByName(name);
// A tank vent opens, and air moves through it, only while that tank feeds.
apply({ tank: 0, mixture: 1, throttle: 0.5, pump: false }, 5);
const shut = { L: node('Bench_vent_ball_L').position.x, R: node('Bench_vent_ball_R').position.x };
for (const tank of [-1, 0, 1])
  for (const emptyL of [false, true])
    for (const emptyR of [false, true])
      for (const mixture of [0, 1]) {
        const st = { tank, emptyL, emptyR, mixture, throttle: 0.5, pump: false };
        apply(st, 5);
        for (const [key, side] of Object.entries({ L: -1, R: 1 })) {
          const open = tank === side && !(side < 0 ? emptyL : emptyR) && mixture > 0;
          assert.equal(feeds(st, side), open);
          assert.equal(node('Bench_vent_ball_' + key).position.x > shut[key] + 0.005, open);
          assert.equal(active('Bench_vent_' + key), open);
        }
      }
// The sensor wheel turns only with flow, and faster with more flow.
const spin = (st) => {
  apply(st, 10);
  const from = node('Bench_meter_wheel').rotation.z;
  apply(st, 10.2);
  return node('Bench_meter_wheel').rotation.z - from;
};
const cruise = { tank: -1, pump: false, throttle: 0.4, mixture: 1 };
assert.ok(spin(cruise) > 0);
assert.ok(spin({ ...cruise, throttle: 1 }) > spin(cruise));
assert.equal(spin({ ...cruise, tank: 0 }), 0);
assert.equal(spin({ ...cruise, emptyL: true }), 0);
assert.equal(spin({ ...cruise, mixture: 0 }), 0);
// OFF is reached only past RIGHT: clockwise from 220 over 140 to 0, and the handle stays in that range.
const [atLeft, atRight, atOff] = [-1, 1, 0].map((tank) => valveAngle({ tank }));
assert.deepEqual([atLeft, atRight, atOff], [220, 140, 0]);
for (let i = 0; i <= 672; i++) {
  const angle = valveAngle(sample(program, i / 24));
  assert.ok(angle >= 0 && angle <= 220);
}
assert.equal(catchLift(atLeft), 0);
assert.equal(catchLift(atRight), 0);
assert.equal(catchLift(atOff), 0);
assert.equal(catchLift(27), 1);
// The core points at the port of the selected tank. Its path runs from that port to the middle.
const port = (name) => {
  const { points } = program.paths['Bench_core_' + name],
    [x, , z] = points[0],
    [cx, , cz] = points.at(-1);
  return ((Math.atan2(z - cz, x - cx) * 180) / Math.PI + 360) % 360;
};
for (const [name, tank] of [['left', -1], ['right', 1]]) {
  apply({ ...cruise, tank }, 0);
  const turned = (node('Bench_selector_core').rotation.z * 180) / Math.PI;
  assert.ok(Math.abs(turned - port(name)) < 1, name + ' port ' + port(name) + ', core ' + turned);
  // The tank of that name sits on the same side of the selector as its port.
  const level = node('Bench_level_' + name[0].toUpperCase()).position.y;
  assert.equal(level > node('Bench_selector_core').position.y, port(name) < 180);
}
// The aircraft handle keeps the same order: one direction from left over right to off.
const turns = [-1, 1, 0].map((tank) => {
  let angle;
  apply({ ...cruise, tank }, 0, (key, v) => (key === 'selector' ? (angle = v) : v));
  return angle;
});
assert.ok(turns[0] > turns[1] && turns[1] > turns[2]);
console.log(
  'Verified ' + tracks.length + ' tracks across 673 tour samples and ' + total + ' manual settings.',
);

// The page about pumps and vents: the end state of each case.
{
  const settle = (s) => {
    const q = { pump: 'off', fault: 'none', vents: 'open', p: 24, vac: 0, ...s };
    for (let i = 0; i < 4000; i++) supply.tick(q, 0.02);
    return supply.solve(q);
  };
  for (const [s, psi, runs, low] of [
    [{}, 24, true, false],
    [{ pump: 'on' }, 28, true, false],
    [{ pump: 'on', fault: 'engine' }, 26, true, false],
    [{ fault: 'engine' }, 0, false, true],
    [{ pump: 'on', fault: 'electric' }, 24, true, false],
    [{ pump: 'on', fault: 'leak' }, 11, true, true],
    [{ pump: 'on', fault: 'sensor' }, 6, true, true],
    [{ vents: 'check' }, 24, true, false],
    [{ vents: 'cap' }, 24, true, false],
  ]) {
    const q = settle(s);
    assert.deepEqual([Math.round(q.psi), q.runs, q.on.low], [psi, runs, low], JSON.stringify(s));
  }
  assert.ok(settle({ pump: 'on', fault: 'leak' }).gph > 15 && settle({ pump: 'on', fault: 'sensor' }).gph < 11, 'the fuel flow tells a leak from a wrong indication');
  assert.ok(!settle({ pump: 'on', vents: 'both' }).runs, 'both vents blocked');
}
