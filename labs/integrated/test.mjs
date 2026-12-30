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
import { startLean, temperature, alerts, available } from './monitor.js';
import { sampleCase, cases } from './practice.js';
import { inspectAngle } from './state.js';
test('Combustion cannot be turned on retroactively by restoring ignition during expansion', () => {
  const s = setup({ mag: 'OFF' }, 'flight');
  inspectAngle(s, 330 - 360);
  advance(s, 0.21);
  assert.equal(cylinder(s, 1).j, 2);
  assert(!cylinder(s, 1).burn);
  s.mag = 'BOTH';
  advance(s, 0.12);
  assert(inputs(s).live);
  assert(!cylinder(s, 1).burn);
  inspectAngle(s, 90);
  assert(cylinder(s, 1).burn);
});
test('A charge captured at intake closure can burn after the nozzle stops', () => {
  const s = make('flight');
  inspectAngle(s, 172 - 360);
  advance(s, 0.1);
  assert.equal(cylinder(s, 1).j, 1);
  s.miss = true;
  const z = cylinder(s, 1);
  assert(!z.feed && z.charge);
  advance(s, 1.3);
  assert(cylinder(s, 1).burn);
  s.mag = 'OFF';
  assert(cylinder(s, 1).burn);
  s.mag = 'BOTH';
  for (let k = 0; k < 400; k++) {
    advance(s, 0.02);
    if (cylinder(s, 1).j === 1) break;
  }
  assert.equal(cylinder(s, 1).j, 1);
  assert(!cylinder(s, 1).charge);
  advance(s, 1.3);
  assert(!cylinder(s, 1).burn);
});
test('Spark without delivered fuel does not produce a flame', () => {
  const s = setup({ miss: true });
  inspectAngle(s, -25);
  assert(cylinder(s, 1).spark && !cylinder(s, 1).burn);
  s.mag = 'OFF';
  assert(!cylinder(s, 1).spark);
  s.gear = true;
  s.mag = 'BOTH';
  assert(!cylinder(s, 1).spark);
});
test('SlickSTART only has power while the modeled starter is engaged', () => {
  const s = setup({ start: true, mag: 'L' }, 'park');
  const cranking = inputs(s);
  assert(cranking.L && cranking.R && cranking.booster);
  advance(s, 2);
  assert(!inputs(s).booster);
  s.start = false;
  s.bat = false;
  assert(inputs(s).L && !inputs(s).R && inputs(s).live);
});
test('A single interrupted EGT signal produces a gap instead of a zero', () => {
  const s = run({ egtLost: true });
  assert.equal(temperature(s, 1).egt, null);
  assert(s.temperatures[0].egt > 1000 && temperature(s, 1).cht > 200);
  assert.equal(s.history.at(-1).values[0].egt, null);
  assert(temperature(s, 2).egt > 1000);
  s.egtLost = false;
  advance(s, 0.4);
  assert(s.history.at(-1).values[0].egt > 1000);
  assert(s.history.some((p) => p.values[0].egt === null));
});
test('Recorder captures at most 20 seconds and respects missing power', () => {
  const s = run({}, 'run', 34);
  assert.equal(s.history.length, 101);
  assert(Math.abs(s.history.at(-1).at - s.history[0].at - 20) < 0.001);
  s.bat = false;
  advance(s, 0.5);
  assert(s.history.at(-1).values.every((v) => v === null));
});
test('Cooling and spin-down use separate clocks', () => {
  const s = make(),
    t = s.temperatures[0];
  const a = t.egt,
    b = t.cht;
  s.miss = true;
  advance(s, 3);
  assert(t.egt / a < 0.2 && t.cht / b > 0.75);
  assert(s.temperatures[1].egt > 1000);
  s.mix = 0;
  advance(s, 3);
  assert.equal(s.rpm, 0);
  assert(t.cht > 65);
});
test('Lean assist records distinct peaks then clears on enrichment or reversion', () => {
  const s = make();
  startLean(s, inputs(s));
  for (let j = 100; j > 47; j--) {
    s.mix = j / 100;
    advance(s, 0.3);
  }
  assert.deepEqual(s.lean.peaks, [1, 3, 2, 4]);
  assert(s.lean.max.every((v, k) => v > s.temperatures[k].egt));
  s.mix = 0.9;
  advance(s, 0.1);
  assert(!s.lean);
  startLean(s, inputs(s));
  s.pfd = true;
  advance(s, 0.1);
  assert(!s.lean && !available(s, inputs(s)));
});
test('Unavailable oil pressure is not interpreted as a low indication', () => {
  const s = run({ oilLost: true });
  const check = () => alerts(s, inputs(s), indications(s));
  assert.equal(indications(s).oil, null);
  assert(!check().red.includes('OIL PRES LO'));
  s.oilLost = false;
  s.sensor = true;
  assert(check().red.includes('OIL PRES LO') && s.oilP > 60);
  s.pitotFail = true;
  assert(check().yellow.includes('PITOT OFF'));
  s.pitot = true;
  assert(check().yellow.includes('PITOT FAIL') && !inputs(s).pitotHeat);
  s.pitotFail = false;
  assert(inputs(s).pitotHeat);
  s.canopy = true;
  assert(check().red.includes('DOOR OPEN'));
  s.bat = false;
  assert.deepEqual(check(), { red: [], yellow: [] });
});
test('Every oral snapshot uses the same simulated indications as its model', () => {
  assert.equal(cases.length, 10);
  for (const q of cases) {
    const s = sampleCase(q),
      i = inputs(s),
      g = indications(s, i);
    assert(q.choices[q.answer] && q.why && q.ref && q.next);
    assert(Math.abs(s.time - 20) < 0.0001);
    assert.equal(s.history.length, 101);
    if (s.miss) assert(s.temperatures[0].egt < 100 && s.temperatures[1].egt > 1000);
    if (s.mfd) assert(i.rev && i.pfd && !i.mfd);
    if (s.alternator) assert(g.amps === 0 && i.main);
    if (s.egtLost) assert.equal(temperature(s, 1).egt, null);
    if (s.oilLost) assert.equal(g.oil, null);
    if (s.mag === 'OFF') assert(i.wind && !i.live && i.rot);
  }
});

import {recorder, passage} from './breath.js';
test('Intake and exhaust only cross their own open valve, clear of the piston',()=>{
  for(let deg=0;deg<720;deg++){
    const t=deg/180, x=.065-.14*Math.cos(Math.PI*t);
    const p=passage(t,x,true,true,true);
    const flowing=deg>0 && deg<180 || deg>540;
    assert.equal(p.lift>1e-10,flowing);
    if(flowing)assert.equal(p.intake,deg<180);
    assert.ok(p.end<=x);
    assert.equal(passage(t,x,false,true,true).lift,0);
    assert.equal(passage(t,x,true,false,true).lift,0);
  }
});
test('A trapped charge survives cutoff and a dead shaft cannot replay combustion',()=>{
  const sample=recorder();
  assert.equal(sample(.5,true,true,true).lit,false);
  assert.equal(sample(1.1,true,true,true).fuel,true);
  assert.equal(sample(1.7,true,false,true).fuel,true);
  assert.equal(sample(1.88,true,false,true).spark,true);
  assert.equal(sample(2.6,true,false,true).lit,true);
  assert.equal(sample(3.6,true,false,true).lit,true);
  assert.equal(sample(4.1,true,false,true).fuel,false);
  assert.equal(sample(6.1,true,false,true).lit,false);
  assert.deepEqual(sample(6.1,true,true,false),{air:false,fuel:false,lit:false,spark:false});
  assert.equal(sample(8.1,false,true,true).fuel,false);
  assert.equal(sample(9.1,false,true,true).fuel,false);
  assert.equal(sample(10.1,true,true,true).lit,false);
});

test('Stationary shaft across propeller labs, with an independent pitch jam', async () => {
  const { stationary } = await import('../propeller/web/shaft.js');
  for (const lab of ['propeller', 'propstudy']) {
    const { advance, flows } = await import('../' + lab + '/web/control.js');
    for (const fault of ['', 'jam', 'loss']) {
      const running = { actual: 2400, power: .6, signal: .2, pitch: 19, target: 2350, fault };
      const parked = stationary(running);
      advance(parked, 20);
      assert.equal(parked.actual, 0);
      assert.equal(parked.pitch, fault === 'jam' ? 19 : 11);
      assert(Object.values(flows(parked)).every(x => x === 0));
      assert.equal(running.actual, 2400);
      assert.equal(running.pitch, 19);
    }
  }
});
test('Fuel bench can prime the port independently of suction, subject to selector and mixture',async()=>{
  const { benchRates } = await import('../fuel/web/control.js');
  const s = { throttle:.25, mixture:1, tank:-1, pump:true };
  assert.equal(benchRates(s,false).air,0);
  assert(benchRates(s,false).flow>0);
  for(const cut of [{mixture:0},{tank:0},{emptyL:true},{pump:false}])
    assert.deepEqual(benchRates({...s,...cut},false),{air:0,flow:0});
  assert(benchRates({...s,pump:false},true).flow>0);
});
test('Stopped airframe, integrated engine and manually positioned crank have no moving charge',()=>{
  for(const n of order)for(let angle=0;angle<720;angle+=3){
    for(const s of [{angle,rpm:0},{angle,rpm:0,chambers:{}}]){
      const c=cylinder(s,n,{rot:false,air:true,meter:false,L:true,R:true,live:false});
      assert(!c.charge && !c.burn && !c.air && !c.spark);
    }
  }
});
test('No-power and no-spark examples retain a stationary shaft after release', async()=>{
  const { sample } = await import('../enginelab/web/control.js');
  const { readFile } = await import('node:fs/promises');
  const script=JSON.parse(await readFile(new URL('../enginelab/assets/motion.json',import.meta.url),'utf8'));
  for(const fault of [1,2]){
    const crank=sample(script,7,fault), held=sample(script,9.75,fault);
    assert.equal(!!crank.dead,fault===1);
    assert.equal(crank.theta,fault===1?0:sample(script,7,0).theta);
    assert(crank.key && (fault===1 ? !crank.motor : crank.motor && crank.theta>0));
    assert(held.noSpark && !held.key && !held.motor && !held.mesh && !held.relay);
    assert.equal(held.theta,sample(script,11,fault).theta);
  }
});
test('Battery power and external power have no alternator output at rest',async()=>{
  const {rates,turning}=await import('../electrical/web/control.js');
  for(const src of [0,1,2,3]){
    const s={ parked:true,src,ext:1 };
    assert(!turning(s) && !rates(s).alt);
  }
});
