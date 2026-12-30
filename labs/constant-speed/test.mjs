import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {step,sense,initial,preset,section,setDrive,cases} from './model.js'
import {questions,tour,parts} from './teaching.js'
const after=(s,seconds=10,dt=.025)=>{
 for(let i=0;i<Math.round(seconds/dt);i++)step(s,dt)
 return s
}
const balanced=s=>{
 assert(Math.abs(s.rpm-s.target)<2.1)
 assert.equal(sense(s).flow,'hold')
}
test('At balance the pump rotates without a net flow through the hub',()=>{
 const s=initial(), v=sense(s)
 assert(v.moving && v.pump && !v.travel)
 assert.equal(v.valve,'Centered')
 assert.equal(v.oil,'Trapped')
 after(s);balanced(s);assert.equal(s.pitch,18)
})
for(const [name,sign] of Object.entries({powerUp:1,powerDown:-1,fast:1,slow:-1,less:1,more:-1})){
 test(name+' gives the correct feedback sign and converges',()=>{
   const s=preset(name)
   step(s,.17)
   assert.equal(sense(s).flow,sign===1?'feed':'drain')
   assert.equal(Math.sign(s.pitch-18),sign)
   after(s)
   balanced(s)
   assert.equal(Math.sign(s.pitch-18),sign)
 })
}
for(const [name,angle] of [['fine',11],['coarse',30]]){
 test(name+' stop limits travel even with a persistent RPM error',()=>{
  const s=after(preset(name))
  assert.equal(s.pitch,angle);assert.notEqual(sense(s).ask,0);assert.equal(sense(s).travel,0)
 })
}
test('No oil, pitch jam and frozen indication give different evidence',()=>{
 const loss=after(preset('loss')),jam=after(preset('jam')),tach=after(preset('tach'))
 assert.equal(loss.pitch,11);assert(loss.rpm>2700)
 assert.equal(jam.pitch,18);assert(jam.rpm>2700);assert(!sense(jam).travel)
 assert.equal(sense(tach).display,2400);balanced(tach);assert(tach.pitch>18)
 for(const s of [jam,loss,tach]){s.fault='';after(s);balanced(s)}
})
test('Spin-down reaches a true stationary state and holds it through control inputs',()=>{
 const s=preset('stop')
 step(s,.25);assert(s.rpm>0&&s.rpm<2400)
 after(s,4)
 const freeze=s.rotation
 s.target=1500;s.tas=120;s.power=100
 after(s)
 assert.equal(s.rotation,freeze);assert.equal(s.rpm,0);assert(!sense(s).pump);assert.equal(s.pitch,11)
 setDrive(s,'windmill');after(s);assert(s.rotation>freeze&&sense(s).moving)
 s.tas=0;after(s,5);assert.equal(s.rpm,0)
})
test('Pitch jam can remain on a stationary shaft',()=>{
 const s=after(initial({fault:'jam',drive:'off'}))
 assert.equal(s.pitch,18);assert.equal(s.rpm,0);assert(!sense(s).pump)
 s.fault='';after(s);assert.equal(s.pitch,11)
})
test('Run-up counts three separate reductions and recoveries',()=>{
 const s=after(preset('watch'),30)
 assert.equal(s.cycles,3);assert.equal(s.target,2700);assert.equal(s.drops.length,3)
 const manual=preset('run')
 after(manual,1);assert.equal(manual.cycles,0)
 for(let n=1;n<=3;n++){
   manual.target=1700;after(manual,3)
   assert.equal(manual.cycles,n-1)
   manual.target=2700;after(manual,3)
   assert.equal(manual.cycles,n)
 }
})
test('Blade section uses local radius, reference pitch and vector angle',()=>{
 const s=initial()
 assert.equal(section(s).beta,18);assert(section(s,.9).phi<section(s,.4).phi)
 assert.equal(section(s).alpha,18-section(s).phi)
 assert.equal(section(initial({rpm:0,tas:0})).alpha,null)
})
test('Every scenario stays bounded at slow and fast frame rates',()=>{
 for(const name of Object.keys(cases)){
   const a=after(preset(name),8,.2),b=after(preset(name),8,.01)
   assert(Math.abs(a.rpm-b.rpm)<4,name);assert(a.pitch>=11&&a.pitch<=30)
   assert(Number.isFinite(a.rotation)&&a.rpm>=0)
 }
})
test('Training sequence and practice material are present',()=>{
 assert.equal(tour.length,11);assert.equal(questions.length,22);assert(Object.keys(parts).length>=24)
})
test('Restoring modeled engine drive starts the shaft and pump again',()=>{
 const s=after(preset('stop'),4)
 assert.equal(s.rpm,0)
 setDrive(s,'running');after(s)
 assert(sense(s).pump);balanced(s)
})
