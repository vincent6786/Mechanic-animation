import * as T from 'three'
import {V,mesh,group,rod} from '../constant-speed/workshop.js'
import {cylinder} from '../integrated/state.js'
export const palette={air:0x52d5ff,fuel:0xffb555,oil:0xffae48,return:0x42e5bf,hot:0xff8055,live:0xf7d96b,high:0xe1acff,cold:0x9fb7d4}
export const legends={
 core:{air:'Intake',high:'Compress',fuel:'Burn',cold:'Exhaust'},
 fuel:{air:'Air',fuel:'Fuel',hot:'Alternate air'},
 ignition:{live:'Left mag',high:'Right mag',air:'Booster'},
 oil:{oil:'Supply',return:'Return'},
 cooling:{air:'Cooling air',hot:'Warm air'},
 exhaust:{hot:'Exhaust gas',air:'Heater air',cold:'Unburned'},
 drive:{live:'Starter',return:'Alternator'}
}
export function active(key,view,s,i,warm){
 const n=Number(key.at(-1)),c=n?cylinder(s,n,i):null
 const air=i.rot&&i.air,oil=i.rot&&!s.oil,ram=i.rot||s.flight
 if(view==='core'&&c){
   if(key.startsWith('spray')&&i.meter&&!(s.miss&&n===1))return 'fuel'
   if(key.startsWith('breathe')&&air&&c.j===0)return 'air'
   if(key.startsWith('expel')&&i.rot&&c.j===3&&c.air)return c.burn?'hot':'cold'
 }
 if(view==='fuel'){
   if(key==='feed'&&i.pressure&&i.meter)return 'fuel'
     if(key==='meter'&&i.meter)return 'fuel'
     if(key==='normal'&&air&&!s.filter&&!s.alternate)return 'air'
     if(key==='alternate'&&air&&s.alternate)return 'hot'
     if(key==='intake'&&air)return 'air'
   if(key.startsWith('fuel')&&i.meter&&!(s.miss&&n===1))return 'fuel'
   if(c&&key.startsWith('intake')&&air&&c.j===0)return 'air'
 }
 if(view==='ignition'&&c&&i.rot&&c.spark){
   if(key.startsWith('top')&&c.flameTop)return n%2?'high':'live'
   if(key.startsWith('low')&&c.flameBottom)return n%2?'live':'high'
 }
 if(view==='ignition'&&key.startsWith('boost')&&i.booster)return 'air'
 if(view==='oil'&&oil){
   if(key==='pump'||key==='pressure'||key==='governor'||key===(warm?'hot':'bypass'))return 'oil'
   if(key==='return')return 'return'
 }
 if(view==='drive'&&((key==='start'&&i.starter)||(key==='generate'&&i.gen)))return i.starter?'live':'return'
 if(view==='exhaust'&&key.startsWith('out')&&i.rot&&c.j===3&&c.air)return c.burn?'hot':'cold'
 if(ram){
   if(view==='cooling'&&(key==='cool'||key==='ram'))return 'air'
   if(view==='cooling'&&key==='warm')return 'hot'
   if(['exhaust','cooling'].includes(view)&&key==='heater')return 'air'
 }
 return null
}
// These are X-ray teaching overlays. They do not carry energy or drive
// the model. Every packet has a direction even when time is paused.
export function routes(parent){
 const paths=[]
 const add=(key,points)=>{
   const curve=new T.CatmullRomCurve3(points.map(v=>V(...v)))
   const len=curve.getLength(), count=Math.max(1,Math.round(len/90))
   const g=group(parent)
   const m=new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,opacity:.74})
   const lead=mesh(g,new T.TubeGeometry(curve,58,2.7,6,false),m)
   lead.renderOrder=6
   const mat=m.clone();mat.opacity=1
   const tips=new T.InstancedMesh(new T.ConeGeometry(7,21,8),mat,count)
   tips.frustumCulled=false;tips.renderOrder=7;g.add(tips)
   paths.push({curve,key,len,g,m,mat,tips})
 }
 const p=new T.Object3D(),axis=V(0,1,0)
 function draw(view,s,i,warm,on,focus=0){
   for(const {curve,key,len,g,m,mat,tips} of paths){
     const color=on&&(!focus||Number(key.at(-1))===focus)&&active(key,view,s,i,warm)
     g.visible=!!color
     if(!color)continue
     const flash=view==='ignition'&&!key.startsWith('boost'),phase=flash?0:s.time*(view==='fuel'?.98:1.6)
     m.color.setHex(palette[color]);mat.color.setHex(palette[color])
     m.opacity=flash?1:.86
     for(let j=0;j<tips.count;j++){
       const t=(j+.46+phase%1)/tips.count
       const u=t%1
       p.position.copy(curve.getPointAt(u))
       p.quaternion.setFromUnitVectors(axis,curve.getTangentAt(u))
       p.scale.setScalar(view==='core'?.72:1)
       p.updateMatrix();tips.setMatrixAt(j,p.matrix)
     }
     tips.instanceMatrix.needsUpdate=true
   }
 }
 return {add,draw}
}

// The engine has continuous-flow nozzles upstream of the intake valves.
// The cone ends at the port. Only the air/charge crosses the open valve.
export function nozzles(root,M,stations){
 const heads=stations.map(([sign,z],idx)=>{
   const id=idx+1,port=group(root)
   const a=V(372*sign,-50,z+62*sign),b=V(346*sign,-62,z+46*sign),end=V(322*sign,-22,z+36*sign)
   port.userData.key='fuel'
   const m=new T.MeshBasicMaterial({color:0xffae35,toneMapped:false,transparent:true,opacity:.97,depthTest:false,depthWrite:false})
   const drops=new T.InstancedMesh(new T.SphereGeometry(1.42,6,4),m,36)
   drops.frustumCulled=false;drops.renderOrder=8;port.add(drops)
   rod(port,M.gold,a.toArray(),b.toArray(),6.5,null,6)
   rod(port,M.steel,a.toArray(),a.clone().lerp(b,.18).toArray(),8,null,6)
   const bead=new T.Object3D()
   return (s,i,view,on,opt)=>{
     port.visible=view==='core'&&!opt.strip&&(!opt.focus||opt.focus===id)
     drops.visible=port.visible&&on&&!!active('spray'+id,'core',s,i)
     if(!drops.visible)return
     for(let j=0;j<drops.count;j++){
       const p=(j*.618+s.flowTurns*.22)%1,a=j*2.399+1.24,r=p*(4+j%8)
       bead.position.copy(b).lerp(end,p)
       bead.position.x+=r*.7*Math.sin(a)*sign;bead.position.y+=r*.58*Math.sin(a)
       bead.position.z+=r*Math.cos(a)
       bead.scale.setScalar((.93+.24*Math.sin(a))*Math.min(1.3,4*(1-p)))
       bead.updateMatrix();drops.setMatrixAt(j,bead.matrix)
     }
     drops.instanceMatrix.needsUpdate=true
   }
 })
 return (...args)=>heads.forEach(f=>f(...args))
}
