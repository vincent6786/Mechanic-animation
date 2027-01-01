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
 for(const d of s.drops.concat(manual.drops))assert(d>=250&&d<=500,d+' RPM')
 // A short pull and a pull that goes too far do not count.
 const short=preset('run');after(short,1);short.target=1880;after(short,3);short.target=2700;after(short,3)
 assert.equal(short.cycles,0);assert(short.short>50&&short.short<250,short.short)
 const deep=preset('run');after(deep,1);deep.target=1350;after(deep,4);deep.target=2700;after(deep,4)
 assert.equal(deep.cycles,0);assert(deep.deep>500)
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
import {gearProfile,gears,toothPitch,toothBevel} from './model.js'
test('Gear faces clear each other over a full tooth period, including bevels',()=>{
 const profile=(x,a)=>Array.from({length:14},(_,n)=>gearProfile.map(([q,r])=>[x+r*Math.cos(a+(n+q)*toothPitch),r*Math.sin(a+(n+q)*toothPitch)])).flat()
 function edgeDistance([x,y],poly){
   let nearest=1,inside=false
   for(let i=0;i<poly.length;i++){
     let [u,v]=poly[i],[p,q]=poly[(i+1)%poly.length],dx=p-u,dy=q-v
     const t=Math.min(1,Math.max(0,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy)))
     nearest=Math.min(nearest,Math.hypot(x-u-t*dx,y-v-t*dy))
     if((v>y)!==(q>y)&&x<u+(y-v)*dx/dy)inside=!inside
   }
   return inside?-nearest:nearest
 }
 for(let i=0;i<140;i++){
   const [a,b]=gears(toothPitch*i/280)
   const l=profile(-.341,a),r=profile(.341,b)
   const gap=Math.min(...l.filter(p=>p[0]>-.05).map(p=>edgeDistance(p,r)),...r.filter(p=>p[0]<.05).map(p=>edgeDistance(p,l)))
   assert(gap>2*toothBevel,'tooth clearance '+gap+' at sample '+i)
 }
})

import {skinPoint,radius,pitchStation,stroke,governorTurn,governorLink,routes} from './mechanism.js'
import * as T from 'three'
import {buildProp} from './propulsor.js'
import {buildMount,pad} from './mount.js'
import {buildGovernor} from './regulator.js'
import {galleries} from './circulation.js'
import {names} from './assembly.js'
import {materials} from './workshop.js'

const near=(x,y,eps=1e-8)=>assert(Math.abs(x-y)<eps,x+' ≠ '+y)
test('Handedness and blade datum agree with the airflow model at multiple radii',()=>{
 assert.equal(radius*2,1830);assert.equal(pitchStation,686.25)
 const top=new T.Vector3(0,1,0)
 assert(top.applyAxisAngle(new T.Vector3(1,0,0),.01).z>0)
 for(const beta of [11,18,24,30])for(const r of [.4,.55,.75,.9]){
   const le=skinPoint(radius*r,0,1,beta),te=skinPoint(radius*r,1,1,beta)
   assert(le[2]>te[2]&&le[0]>te[0],'leading edge into motion and forward')
   const chord=Math.atan2(le[0]-te[0],le[2]-te[2])*180/Math.PI
   near(chord,section(initial({pitch:beta}),r).beta)
 }
})
test('Pin travels in a circular arc. Forward piston stroke increases pitch and compresses the spring',()=>{
 let prev=-10
 for(let b=11;b<=30;b+=.1){
   const {x,z}=stroke(b)
   near(Math.hypot(x,z),29);assert(x>prev);prev=x
   assert(53.1-x>0&&24+x>0)
 }
 near(stroke(11).x,-stroke(30).x)
})
test('Governor and pump are clockwise viewed into the pad. Idler is opposite',()=>{
 const [a,b]=gears(0),[c,d]=gears(2*Math.PI)
 near((c-a)/(2*Math.PI),-.947);near(c,governorTurn(2*Math.PI))
 near(b-d,c-a)
 assert(pad[1]>0&&pad[2]<0)
 for(const rpm of [2020,2400,2630]){
   const s=initial({rpm}),v=sense(s),link=governorLink(s,v)
   assert(Math.sign(link.lift)===v.ask)
 }
})
test('Spool command, blocked port, relief, leak and held oil are distinct',()=>{
 const route=extra=>routes(sense(initial(extra)))
 const on=route({}),over=route({rpm:2600}),under=route({rpm:2200})
 assert(on.bypass&&on.held&&!on.hub&&!on.supply)
 assert(over.feed&&over.hub===1&&over.supply&&!over.drain&&!over.bypass)
 assert(under.drain&&under.hub===-1&&!under.feed&&under.bypass)
 for(const r of [route({rpm:2700,pitch:30}),route({rpm:2000,pitch:11}),route({rpm:2600,fault:'jam'})]){
   assert(!r.hub&&!r.feed&&!r.drain&&r.bypass)
 }
 const leak=route({fault:'loss',rpm:2600})
 assert(leak.leak&&!leak.hub&&!leak.drain&&!leak.pump&&!leak.bypass)
 const stopped=route({rpm:0,pitch:11})
 assert(!Object.values(stopped).some(Boolean))
})
test('As-built parts have finite coordinates and UVs, continuous drive alignment and stable stopped transforms',()=>{
 // The canvas stub is used only for procedural paint. Mesh generation,
 // matrices and animation run on the production Three.js geometry.
 const ctx=new Proxy({createImageData:()=>({data:[]})},{get:(o,k)=>o[k]||(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{
   const scene=new T.Scene(),M=materials(),anchors={}
   const mark=(k,p,...v)=>{const o=new T.Object3D();p.add(o);o.position.set(...v);anchors[k]=o}
   const prop=buildProp(scene,M,mark),mount=buildMount(scene,M,mark),reg=buildGovernor(scene,M,mark),oil=galleries(scene,reg.gov)
   const pose=(s,view)=>{
     const v=sense(s),opt={trace:true,spin:true,spinner:true}
     prop(s,v,opt,view,s.rotation);mount(view,opt);reg.pose(s,v,opt,view,s.rotation);oil(s,v,view,opt)
     scene.updateMatrixWorld(true)
   }
   let meshes=0
   scene.traverse(o=>{
     if(!o.isMesh)return
     meshes++
     for(const key of ['position','uv','normal']){
       const a=o.geometry.attributes[key]
       if(a)assert(a.array.every(Number.isFinite),'invalid '+key+' in '+o.name)
     }
     for(let p=o;p;p=p.parent)if(p.userData.part){assert(parts[p.userData.part]&&names[p.userData.part],p.userData.part);break}
   })
   assert(meshes>300)
   for(const [name] of Object.entries(parts))assert(anchors[name]&&names[name],name)
   const point=name=>anchors[name].getWorldPosition(new T.Vector3())
   for(const pitch of [11,18,21,30]){
     pose(initial({pitch}),'root')
     near(point('pin').x,stroke(pitch).x+4*Math.sin((pitch-20.5)*Math.PI/180))
     near(point('block').x-6,stroke(pitch).x)
     pose(initial({pitch}),'system')
     assert(point('lever').z<pad[2]&&point('pump').z<pad[2])
   }
   const s=after(preset('stop'),5)
   const snapshot=(view)=>{
     pose(s,view)
     const values=[]
     scene.traverseVisible(o=>{if(o.isMesh)values.push(...o.matrixWorld.elements)})
     assert(values.every(Number.isFinite)&&values.length>0)
     return values
   }
   for(const view of ['system','prop','hub','root','governor','pump']){
     const frozen=snapshot(view);step(s,.85);assert.deepEqual(snapshot(view),frozen,view)
   }
 }finally{delete globalThis.document}
})
