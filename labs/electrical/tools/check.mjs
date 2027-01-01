import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { motion, sample, rates, phase, presets, branches, closed, selectExternal, turning } from '../web/control.js';
import { anchors, layout, links, parts } from '../web/parts.js';
import { solve as regulator } from '../web/regulator.js';

const program = JSON.parse(await readFile('electrical/assets/motion.json', 'utf8'));
const bytes = await readFile('electrical/assets/DA40-Electrical.glb');
const data = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
const root = data.scene,
  apply = motion(root, program),
  clip = data.animations[0];
assert.equal(clip.duration, 32);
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
for (let i = 0; i <= 768; i++) {
  const t = i / 24;
  const st = sample(program, t);
  apply(st, t);
  for (const { obj, property, interp } of tracks) {
    const a = interp.evaluate(Math.fround(t));
    const b = obj[property].toArray();
    const gap = (sign) => Math.hypot(...b.map((v, k) => v - sign * a[k]));
    const delta = property === 'quaternion' ? Math.min(gap(1), gap(-1)) : gap(1);
    assert.ok(delta < 0.00012, obj.name + ' ' + property + ' at frame ' + i + ' delta ' + delta);
  }
}
for (const [id, [src, av, iso, emg]] of presets.entries()) {
  const q = rates({ src, av, iso, emg });
  const result = ['ess', 'main', 'av', 'composite', 'alarm', 'standby'].map((k) => +q[k]).join('');
  assert.equal(result, ['110001', '111001', '111011', '100111', '000000', '000001'][id]);
}
let cases = 0;
for (const src of [0, 1, 2, 3])
  for (const av of [0, 1])
    for (const iso of [0, 1])
      for (const emg of [0, 1]) {
        if (src === 1 && iso) continue;
        const q = rates({ src, av, iso, emg });
        assert.equal(!!q.av, !!(av && q.main));
        assert.equal(q.main, src !== 3 && !iso);
        assert.equal(q.ess, src !== 3);
        assert.equal(!!q.standby, src !== 3 || !!emg);
        assert.equal(q.composite, src !== 3 && !!iso);
        assert.equal(q.alarm, src === 2);
        cases++;
      }
// A pulled breaker cuts only its own branch.
const all = { src: 1, av: 1, iso: 0, emg: 0, ...closed };
for (const key of branches) {
  const q = rates({ ...all, ['cb_' + key]: 1 });
  for (const other of branches) assert.equal(!!q[other], other !== key, key + ' breaker, ' + other);
  assert.ok(q.ess && q.main && q.av);
}
// School checklist, smoke, last step: BATT and ESS TIE pulled. The alternator alone feeds Main and Avionics.
{
  const q = rates({ ...all, cb_tie: 1 });
  assert.ok(q.alt && q.main && q.av && q.mfd && q.gia2 && q.backup);
  assert.ok(!q.ess && !q.bat && !q.tie && !q.pfd && !q.gia1 && !q.composite);
  const none = rates({ ...all, src: 2, cb_tie: 1 });
  assert.ok(!none.ess && !none.main && !none.av);
}
// A display that is alone shows flight and engine data.
assert.ok(rates({ ...all, cb_pfd: 1 }).backup && !rates({ ...all, cb_pfd: 1 }).composite);
// External power feeds the buses with the engine stopped, and is ignored with it running.
assert.ok(rates({ ...all, src: 3, ext: 1 }).ess);
assert.ok(!rates({ ...all, src: 3, ext: 1 }).bat);
assert.ok(!rates({ ...all, src: 2, ext: 1 }).ext);
assert.ok(!rates({ ...all, src: 0, iso: 1, ext: 1 }).main);
for (const run of program.runs) assert.ok(run.route in rates(all), run.route);
for (const [sec, v] of [
  [1, 'system'],
  [9, 'panel'],
  [12, 'panel'],
  [14, 'system'],
  [17, 'system'],
  [19, 'loads'],
  [23, 'panel'],
  [26, 'panel'],
  [28, 'standby'],
])
  assert.equal(phase(sec), v);
console.log(
  'Verified',
  cases,
  'switch combinations, six presets,',
  tracks.length,
  'tracks and 769 samples per track.',
);

for(const src of [0,1,2,3]){
  const source={...all,src};
  assert.equal(turning(source),src!==0);
  selectExternal(source,true);
  assert.equal(!!rates(source).ext,src===0||src===3);
  assert.equal(turning(source),src===1||src===2);
  selectExternal(source,false);
  assert.equal(turning(source),src===1||src===2);
}

// The page about the voltage regulator.
{
  const at = (s) => regulator({ sw: 'alt', fault: 'none', rpm: 2400, load: 32, ...s });
  const near = (a, b, gap, say) => assert.ok(Math.abs(a - b) <= gap, say + ': ' + a);
  near(at({}).volts, 28, 0.01, 'normal');
  assert.equal(at({}).on.low || at({}).on.out_, false);
  assert.ok(at({ rpm: 650 }).on.low, 'LOW VOLTS at idle with load');
  assert.equal(at({ rpm: 1200, load: 10 }).on.low, false);
  for (const fault of ['belt', 'cb', 'open', 'flat']) {
    assert.equal(at({ fault }).amps, 0, fault);
    assert.equal(at({ fault }).on.out_, fault !== 'flat', fault);
  }
  assert.ok(at({ fault: 'full', load: 10 }).volts > 32);
  near(at({ fault: 'full', sw: 'bat', load: 10 }).amps, 0, 0, 'ALT OFF stops a stuck regulator');
  for (const sw of ['off', 'bat', 'alt'])
    for (const fault of ['none', 'cb', 'belt', 'open', 'full', 'flat'])
      for (let rpm = 0; rpm <= 2700; rpm += 90)
        for (let load = 5; load <= 65; load += 10) {
          const q = at({ sw, fault, rpm, load });
          assert.ok([q.volts, q.amps, q.percent].every(Number.isFinite) && q.amps <= 70.01 && q.percent <= 100 && q.now, [sw, fault, rpm, load].join());
        }
}
