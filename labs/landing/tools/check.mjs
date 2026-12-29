import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { gearModel } from '../web/model.js';
import { setup, step, hydraulics } from '../web/physics.js';
import { questions } from '../web/parts.js';
const gear = gearModel();
const [left,right] = gear.mains;
const nose = gear.nose, brake = left.brakeKit;
const pos = o=>o.getWorldPosition(new Vector3());
const close = (a,b,tol=1e-6)=>assert(Math.abs(a-b)<tol, a+' vs '+b);
let s=setup('park');
gear.pose(s);
close(pos(right.end).x-pos(left.end).x,2.97);
close(pos(left.end).z-pos(nose.end).z,1.68);
assert.equal(nose.pucks.length,5);assert.equal(nose.discs.length,5);
assert.equal(gear.tags.snubber.length,1);
let span=Infinity;
for (const load of [0,.1,.45,.55,.89,1]){
 s.load.fill(load);
 const result=gear.pose(s);
 assert(result.span<span);span=result.span;
 close(nose.discs[0].scale.y,1);
 close(left.leaf.morphTargetInfluences[0],load);
 const target=nose.mount.localToWorld(new Vector3(0,38,0));
 close(target.distanceTo(pos(nose.low)),0);
}
for(const view of ['main','nose','pack','wheel','brake','overview','taxi']){
 for(const expansion of [0,.5,1]){
  gear.pose(s,view,expansion,true);gear.root.updateMatrixWorld(true);
  gear.root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
 }
}
s=setup('land');step(s,1.15);
assert.deepEqual(s.angle,[0,0,0]);assert.deepEqual(s.load,[0,0,0]);
step(s,.55);assert.deepEqual(s.contact,[true,true,false]);
assert(s.rate[0]>0&&s.load[1]>0&&s.rate[2]===0&&s.load[2]===0);
step(s,1.85);assert(s.rate.every(a=>a>0)&&s.load.every(x=>x>0));gear.pose(s);
close(brake.disc.rotation.x,left.wheelKit.spin.rotation.x);
assert(brake.disc.rotation.x<0);close(brake.axle.rotation.x,0);close(brake.plate.rotation.x,0);
s.pedal.fill(1);step(s,3);assert.equal(s.speed,0);
const stopped=[...s.angle];step(s,2);assert.deepEqual(s.angle,stopped);
gear.pose(s);gear.pose(s);
close(brake.pad.position.x+4.5+brake.carrier.position.x,-95);
close(brake.back.position.x-4.5+brake.carrier.position.x,-87);
s=setup('taxi');s.pedal[0]=.3;step(s,.6);assert(s.caster<0&&s.rate[0]<s.rate[1]);
s.pedal=[0,.3];step(s,.6);assert(s.caster>0&&s.rate[0]>s.rate[1]);
s.defect='shimmy';s.pedal[1]=1;
for(let i=0;i<200;i++){step(s,.02);assert(Math.abs(s.caster)<=30)}
for(const mode of ['park','flight']){
 s=setup(mode);s.pedal[1]=1;step(s,5);assert.deepEqual(s.angle,[0,0,0]);assert.equal(s.caster,0)
}
s=setup('park');s.pedal[0]=.25;s.other[0]=.35;hydraulics(s);close(s.pressure[0],.60);
s=setup('park');s.lock=true;hydraulics(s);assert.deepEqual(s.pressure,[0,0]);
s.pedal=[.8,.4];hydraulics(s);s.pedal.fill(0);step(s,10);assert.deepEqual(s.pressure,[.8,.4]);
s.lock=false;hydraulics(s);assert.deepEqual(s.pressure,[0,0]);
s.other=[1,.9];s.defect='upstream';hydraulics(s);assert.deepEqual(s.pressure,[0,.9]);
s.pedal[0]=.5;hydraulics(s);assert.deepEqual(s.pressure,[.5,.9]);
s.defect='leak';hydraulics(s);assert.deepEqual(s.pressure,[0,.9]);
s=setup('taxi');s.compression=.9;step(s,0);
assert.deepEqual(s.angle,[0,0,0]);close(s.load[2],.9);
assert.equal(questions.length,12);
console.log('Landing gear checks passed · '+gear.parts.length+' part groups, seven views, contact, brakes, mounting, flex, failure cases');
