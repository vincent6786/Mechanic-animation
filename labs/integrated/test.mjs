import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { make, advance, inputs, indications, cylinder, order, describe, faults, phase } from './state.js';
import { questions } from './questions.js';
const setup = (patch = {}, mode = 'run') => Object.assign(make(mode), patch);
const run = (patch = {}, mode = 'run', seconds = 4) => advance(setup(patch, mode), seconds);
const status = (s) => describe(s)[0];
for (const loss of [
  { tank: 'OFF' },
  { mix: 0 },
  { mag: 'OFF' },
  { noSpark: true },
  { mechanical: true },
  { empty: true },
  { filter: true },
  { left: 0 },
]) {
  test('No torque and no autonomous restart ' + JSON.stringify(loss), () => {
    let s = setup(loss);
    assert.equal(status(s), 'Coasting');
    assert.ok(order.every((n) => !cylinder(s, n).hot));
    advance(s, 4);
    assert.equal(s.rpm, 0);
    assert.equal(s.oilP, 0);
    const a = s.angle;
    for (const k in loss) s[k] = make()[k];
    advance(s, 4);
    assert.equal(status(s), 'Stopped');
    assert.equal(s.angle, a);
    assert.equal(inputs(s).mechanical, false);
    assert.equal(inputs(s).gen, false);
  });
}
test('Prepared starter needs energy and cranking before firing', () => {
  const s = setup({ start: true }, 'park');
  assert.equal(status(s), 'Cranking');
  advance(s, 0.09);
  assert(!inputs(s).live);
  advance(s, 1);
  s.start = false;
  assert(inputs(s).live);
  assert.equal(run({ bat: false, start: true }, 'park').rpm, 0);
  const dry = run({ start: true, noSpark: true }, 'park');
  assert(dry.rpm > 0 && !inputs(dry).live);
  dry.start = false;
  advance(dry, 3);
  assert.equal(dry.rpm, 0);
});
test('Windmill can rotate but cannot light an unfueled charge. Lock overrides airflow.', () => {
  const s = run({ mix: 0 }, 'flight');
  assert.equal(status(s), 'Windmilling');
  assert.ok(inputs(s).mechanical);
  assert(!cylinder(s, 3).hot);
  s.wind = false;
  advance(s, 4);
  assert.equal(s.rpm, 0);
  const locked = run({ gear: true, start: true }, 'flight');
  assert.equal(locked.rpm, 0);
  assert.equal(locked.angle, make('flight').angle);
});
test('Supply paths, boost and stationary rotor separation', () => {
  assert(inputs(run({ mechanical: true, pump: true })).live);
  assert(inputs(run({ empty: true, tank: 'R' })).live);
  assert(inputs(run({ filter: true, alternate: true })).live);
  const s = run({ pump: true, mix: 0 }, 'park');
  assert(s.spin > 0 && s.angle === 0 && inputs(s).pressure);
  assert.equal(s.flowTurns, 0);
  assert(!inputs(s).mechanical);
  const f = s.spin;
  s.bat = false;
  advance(s, 3);
  assert.equal(s.spin, f);
  assert(!inputs(s).pressure);
});
test('Electrical isolation, independent sources, flaps and display loss', () => {
  const s = run({ bat: false, flapTarget: 1 });
  assert(inputs(s).live && !inputs(s).pfd && !inputs(s).mfd);
  assert.equal(s.flaps, 0);
  s.bat = true;
  s.ess = true;
  s.pump = true;
  advance(s, 1);
  const e = inputs(s);
  assert(e.essential && e.pfd && e.rev && !e.gen && !e.mfd && !e.av && !e.boost);
  assert(s.flaps > 0 && s.flaps < 1);
  const x = s.flaps;
  s.bat = false;
  advance(s, 1);
  assert.equal(s.flaps, x);
  const alt = run({ alternator: true });
  assert(alt.energy < 1 && inputs(alt).main && inputs(alt).av && !inputs(alt).gen);
  assert(inputs(run({ pfd: true })).rev && inputs(run({ mfd: true })).rev);
  assert(!inputs(run({ pfd: true, mfd: true })).rev);
});
test('Magneto wiring, phase offsets and local cylinder faults', () => {
  for (const [j, n] of order.entries()) {
    const s = setup({ angle: 180 * j, mag: 'L' });
    assert.equal(phase(s, n), 360);
    assert.equal(cylinder(s, n).top, n % 2 === 0);
    assert.equal(cylinder(s, n).bottom, n % 2 === 1);
    s.angle -= 25;
    assert(cylinder(s, n).spark);
    s.angle -= 1;
    assert(!cylinder(s, n).spark);
  }
  const s = run({ miss: true });
  assert(inputs(s).live && !cylinder(s, 1).hot && cylinder(s, 3).hot);
  assert(!cylinder(run({ mag: 'R', plug: true }), 1).hot);
  assert(cylinder(run({ mag: 'L', plug: true }), 1).hot);
  assert(!cylinder(run({ mag: 'OFF' }, 'flight'), 1).fired);
});
test('Pressure loss differs from faulty indication under governor load', () => {
  const a = run({ sensor: true, throttle: 1, prop: 0 }),
    b = run({ oil: true, throttle: 1, prop: 0 });
  assert(indications(a).oil <= 12 && a.oilP > 60);
  assert(b.oilP < 1 && b.rpm > a.rpm && b.blade < a.blade);
});
test('Every quiz demonstration loads its expected behavior', () => {
  const expected = [
    'Stopped',
    'Windmilling',
    'Running',
    'Single mag',
    'Running',
    'Running',
    'Running',
    'Rough',
    'Running',
    'Stopped',
  ];
  assert.equal(questions.length, expected.length);
  questions.forEach(([title, , options, correct, why, source, prompt, mode, patch, view], k) => {
    assert(options[correct] && source && why && prompt && view);
    assert.equal(status(run(patch, mode)), expected[k], title);
  });
});
test('Sweep every pair of fault switches in each preset', () => {
  for (const mode of ['run', 'check', 'cold', 'park', 'flight'])
    for (const a in faults)
      for (const b in faults) {
        const s = run({ [a]: true, [b]: true }, mode, 2.5),
          i = inputs(s);
        for (const x of Object.values({ ...s, ...indications(s) }))
          if (typeof x === 'number') assert(Number.isFinite(x));
        assert(!i.live || (i.rot && i.meter && i.spark && i.air && !s.gear));
        assert(!i.boost || i.main);
        assert(!i.gen || i.rot);
        assert(!i.mechanical || i.rot);
        assert(!s.gear || s.rpm === 0);
        for (const n of order) assert(!cylinder(s, n, i).hot || i.live);
      }
});
