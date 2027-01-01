import test from 'node:test'
import assert from 'node:assert/strict'
import {active,routes} from './flow.js'
import {read,engage,setup,tick,phases} from './controls.js'
import {inputs,indications,cylinder,inspectAngle} from '../integrated/state.js'
import {views,pins} from './guide.js'
import * as T from 'three'
import {readFile} from 'node:fs/promises'
const flow=(s,view,k,warm=true)=>active(k,view,s,inputs(s),warm)
const run=(s,seconds)=>{for(let i=0;i<Math.round(60*seconds);i++)tick(s,1/60)}
const stopChecks=s=>{
 const a=s.angle,beta=s.blade
 run(s,2)
 assert.equal(s.rpm,0)
 assert.equal(s.angle,a)
 assert.equal(s.blade,beta)
 assert.equal(inputs(s).rot,false)
 assert.equal(indications(s).ff,0)
 assert.equal(flow(s,'oil','pressure'),null)
 assert.equal(flow(s,'core','breathe1'),null)
 assert.equal(flow(s,'drive','generate'),null)
 assert(phases(s,inputs(s)).every(v=>v[1]==='Stopped'))
 for(const n of [1,2,3,4]){
   const c=cylinder(s,n)
   assert(!c.burn&&!c.spark&&!c.air)
 }
}
for(const [k,v]of [['mag','OFF'],['mix',0],['filter',true],['mechanical',true],['tank','OFF'],['noSpark',true],['gear',true]]){
 test('Ground shutdown by '+k+' coasts to a complete stop',()=>{
   const s=setup('run'),value=s[k]
   s[k]=v;run(s,3);stopChecks(s)
   assert.equal(flow(s,'cooling','cool'),null)
   s[k]=value;stopChecks(s)
   assert.equal(s.oilP,0)
 })
}
test('Cranking needs a powered starter and releases after catch',()=>{
 const s=setup('cold')
 assert(!engage(s));s.bat=true
 assert(engage(s));run(s,1)
 assert(inputs(s).starter&&inputs(s).booster&&inputs(s).rot&&!inputs(s).live)
 assert.equal(flow(s,'drive','start'),'live')
 assert.equal(flow(s,'ignition','boostFeed'),'air')
 s.start=false;run(s,3);stopChecks(s)
 const ready=setup('park')
 assert(engage(ready));run(ready,3)
 assert(inputs(ready).live&&!ready.start)
 assert(!engage(ready));assert.equal(flow(ready,'drive','start'),null)
 assert.equal(flow(ready,'ignition','boostFeed'),null)
})
test('Wind drive sustains shaft motion and ventilation without fuel',()=>{
 const s=setup('wind'),before=s.angle
 run(s,1);assert.notEqual(s.angle,before)
 assert(!inputs(s).live);assert.equal(flow(s,'cooling','cool'),'air')
 assert.equal(flow(s,'oil','hot'),'oil')
 assert.equal(flow(s,'fuel','meter'),null)
 assert(!engage(s))
 s.wind=false;run(s,3);stopChecks(s)
 assert.equal(flow(s,'cooling','cool'),'air')
 s.mix=1;stopChecks(s)
 s.wind=true;run(s,3);assert(inputs(s).live)
})
test('Stationary boost delivery never turns a crank or drives oil',()=>{
 const s=setup('park');s.pump=true;const a=s.angle
 run(s,1);assert.equal(s.angle,a);assert(inputs(s).pressure)
 assert.equal(flow(s,'fuel','meter'),'fuel')
 assert.equal(flow(s,'oil','pressure'),null)
 assert.equal(flow(s,'fuel','intake'),null)
 s.mix=0;assert.equal(flow(s,'fuel','fuel1'),null)
})
test('Boost backs up mechanical loss and alternate air bypasses obstruction',()=>{
 const s=setup('run');s.mechanical=true;assert(!inputs(s).live)
 s.pump=true;assert(inputs(s).live);s.filter=true;assert(!inputs(s).live)
 assert.equal(flow(s,'fuel','normal'),null)
 s.alternate=true;assert(inputs(s).live)
 assert.equal(flow(s,'fuel','alternate'),'hot')
 assert.equal(flow(s,'fuel','normal'),null)
})
test('Cold and warm routing, false indication and loss of pressure',()=>{
 const s=setup('run')
 assert.equal(flow(s,'oil','hot',false),null);assert.equal(flow(s,'oil','bypass',false),'oil')
 assert.equal(flow(s,'oil','hot'),'oil');assert.equal(flow(s,'oil','bypass'),null)
 s.sensor=true
 assert.equal(read(s,'oil',true).g.oil,12)
 assert.equal(flow(s,'oil','pressure'),'oil')
 s.sensor=false;s.oil=true;run(s,3);assert(s.oilP<1)
 assert.equal(flow(s,'oil','pressure'),null)
})
test('The belt keeps rotating without output and bus power is not ignition',()=>{
 const s=setup('run');assert.equal(flow(s,'drive','generate'),'return')
 s.alternator=true;run(s,2);assert(inputs(s).rot&&!inputs(s).gen)
 s.bat=false;assert(inputs(s).live&&!inputs(s).essential)
})
test('1, 3, 2, 4 spark events, individual leads and nozzle effects',()=>{
 const s=setup('run')
 for(const [j,n] of [1,3,2,4].entries()){
   inspectAngle(s,180*j-21)
   assert.equal(flow(s,'ignition','top'+n),n%2?'high':'live')
   assert.equal(flow(s,'ignition','low'+n),n%2?'live':'high')
   assert(cylinder(s,n).burn)
   assert.equal(flow(s,'core','spray'+n),'fuel')
   inspectAngle(s,180*j+446)
   assert.equal(flow(s,'core','breathe'+n),'air')
 }
 inspectAngle(s,699);s.plug=true
 assert.equal(flow(s,'ignition','top1'),null);assert(cylinder(s,1).burn)
 s.mag='R';assert(!cylinder(s,1).burn)
 s.mag='BOTH';s.miss=true
 assert.equal(flow(s,'core','spray1'),null);assert(!cylinder(s,1).burn)
 assert.equal(flow(s,'fuel','fuel2'),'fuel')
})
test('Projected routes hide at zero RPM and preserve a paused direction',()=>{
 const root=new T.Group(),r=routes(root),s=setup('run')
 r.add('hot',[[0,0,0],[20,70,110]])
 const paint=()=>r.draw('oil',s,inputs(s),true,true)
 paint();assert(root.children[0].visible)
 const a=root.children[0].children[1].instanceMatrix
 const before=a.array.slice();paint();assert.deepEqual(before,a.array)
 run(s,.2);paint();assert.notDeepEqual(before,a.array)
 s.mix=0;run(s,3);paint();assert(!root.children[0].visible)
})
test('All nine portal links, label anchors and oral answers exist',async()=>{
 const source=await readFile(new URL('../../public/app.js',import.meta.url),'utf8')
 const names=source.match(/\n compartment:\{([^}]+)\}/)[1]
 assert.deepEqual([...names.matchAll(/(\w+):'/g)].map(x=>x[1]),Object.keys(views))
 assert.equal(Object.keys(views).length,9)
 for(const v of Object.values(views)){
   for(const k of v[5])assert.equal(pins[k].length,3)
   assert(v[8].endsWith('?')&&v[9].length>36)
 }
})
