import * as T from 'three'
import {group,mesh,V} from './workshop.js'
import {routes,stroke} from './mechanism.js'
import {mid,depth,sep} from './regulator.js'
import {pad} from './mount.js'
// Oil paths live in their parent part's coordinates. The circuit layer can
// look through castings. It never creates external pipes between parts.
const colors={supply:0x77c6ff,pump:0xffad38,feed:0xffad38,bypass:0x40cdb5,drain:0x48e7bc,leak:0xff8162,held:0xeaa346,idle:0x52728b}
const streams={supply:'inlet',pump:'pump',feed:'valve',bypass:'relief',drain:'drain',hub:'gallery',leak:'chamber'}
export function galleries(scene,gov){
 const paths=[]
 function passage(parent,kind,pts,r,views,key=streams[kind],arc=false){
   if(pts.length<2)return
   const q=group(parent,0,0,0,key),curve=new T.CurvePath()
   if(arc)curve.add(new T.CatmullRomCurve3(pts.map(a=>V(...a))))
   else for(let i=1;i<pts.length;i++)curve.add(new T.LineCurve3(V(...pts[i-1]),V(...pts[i])))
   const len=curve.getLength(),steps=Math.max(18,pts.length*9)
   const coat=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
   const tube=mesh(q,new T.TubeGeometry(curve,steps,r,12,false),coat)
   const core=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
   const a=mesh(q,new T.TubeGeometry(curve,steps,r*.53,9,false),core)
   tube.renderOrder=9;a.renderOrder=10
   const beam=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
   const count=Math.max(1,Math.floor(len/(r*12)))
   const dots=[]
   const shape=new T.ConeGeometry(r*1.13,Math.min(r*2.94,len*.45),10)
   for(let i=0;i<count;i++){
     const b=mesh(q,shape,beam);b.renderOrder=12;dots.push(b)
   }
   paths.push({q,kind,curve,len,r,views,coat,core,beam,dots,arc})
 }
 // Pump underside. Oil moves from the unmeshing side around the outside
 // in tooth spaces. The small loop bypasses the spool and the sump.
 const pump=group(gov,0,depth,0,'pump');pump.rotation.x=-Math.PI/2
 const bunch=['pump']
 const pass=(k,ps,r=1.5)=>passage(pump,k,ps.map(([x,y])=>[x,y,0]),r,bunch)
 pass('supply',[[mid,-34],[mid,-22]],1.7)
 pass('pump',[[mid,-22],[mid,-12.5]],1.6)
 pass('pump',[[mid,12.5],[mid,21]],1.6)
 pass('pump',[[mid,21],[52,21],[52,10.2]],1.45)
 passage(pump,'feed',[[mid,21,0],[mid,31,0]],1.74,bunch,'outlet')
 pass('bypass',[[52,10.2],[52,6],[63,6],[63,-22],[mid,-22]],1.45)
 for(const i of [0,1]){
   const x=i?sep:0,sign=i?1:-1
   const pts=[[mid,-12.5]]
   for(let j=0;j<=14;j++){
     const a=(j/14-.5)*Math.PI
     pts.push([x+sign*15.5*Math.cos(a),15.5*Math.sin(a)])
   }
   pts.push([mid,12.5])
   passage(pump,'pump',pts.map(([a,b])=>[a,b,4.85]),.97,['pump'],i?'idler':'drive',true)
 }
 const vg=['governor','system']
 // The hub line tees into the middle port at y=38. Pressure below the
 // land, return above it. Only the uncovered side is animated.
 passage(gov,'feed',[[mid,19,0],[mid,27.5,0],[4.25,27.5,0]],1.5,vg,'pump')
 passage(gov,'bypass',[[mid,19,-14],[39,19,-14],[39,19,12],[mid,19,12]],1.2,['governor'],'relief')
 passage(gov,'feed',[[4.25,27.5,0],[4.25,38,0]],1.44,vg)
 passage(gov,'drain',[[4.25,38,0],[4.25,48.5,0],[-27,48.5,0],[-27,0,0]],1.65,vg)
 passage(gov,'hub',[[4.25,38,0],[29,38,0],[29,0,0]],2.18,vg)
 // At the engine pad (X,Y,Z) becomes (X,Z,-Y) + pad position.
 const [x,y,z]=pad
 passage(scene,'hub',[[x+29,y,z],[x+29,y,0],[x+29,0,0],[-144,0,0]],5.5,['system'],'shaft')
 passage(scene,'hub',[[-144,0,0],[-61,0,0]],5.5,['system','hub'],'shaft')
 passage(scene,'hub',[[-191,0,0],[-144,0,0]],5.5,['hub'],'coupling')
 for(const sign of [-1,1])passage(scene,'hub',[[-61,0,0],[-61,sign*38,0]],3.14,['system','hub'],'chamber')
 passage(scene,'leak',[[-61,0,0],[-98,0,0],[-98,-27,0]],3.2,['system','hub'],'chamber')
 const yAxis=V(0,1,0)
 return (s,v,view,opt)=>{
   const r=routes(v),trace=opt.trace
   for(const {q,kind,curve,len,r:size,views,coat,core,beam,dots,arc} of paths){
     const hub=kind==='hub'
     const active=r[kind],on=!!active
     const reverse=hub&&active<0
     const tone=!on&&kind==='supply'&&r.pump?'supply':on?(hub?(reverse?'drain':'feed'):kind):hub&&r.held?'held':'idle'
     q.visible=views.includes(view)&&!(view==='system'&&opt.intact&&!trace)
        &&(!arc||trace)&&(kind!=='leak'||on)&&(on||hub||kind==='supply'||trace&&kind!=='feed'&&kind!=='drain')
     if(!q.visible)continue
     for(const m of [coat,core,beam])m.depthTest=!trace&&view!=='pump'
     coat.color.setHex(colors[tone]);coat.opacity=on?(trace?.8:.58):tone==='held'||tone==='supply'?.72:.29
     core.color.copy(coat.color);core.opacity=on?.95:tone==='held'?.8:.24
     beam.color.setHex(tone==='bypass'||tone==='drain'?0xdefef8:0xfff9e7);beam.opacity=1
     // A held state shows direction but does not advance the arrows.
     // Metered displacement is driven by piston position. Pump circulation
     // is driven by actual shaft travel instead of wall-clock time.
     const metered=hub||['feed','drain','leak'].includes(kind)
     const t=metered?Math.abs(stroke(s.pitch).x+5)*.52:s.rotation*1.7
     for(let j=0;j<dots.length;j++){
       const b=dots[j];b.visible=on
       if(!on)continue
       let u=(j+((.5+(metered&&v.travel<0?-t:t))%1+1)%1)/dots.length
       if(reverse)u=1-u
       const k=Math.min(1,Math.min(u,1-u)*len/(size*1.65))
       b.position.copy(curve.getPoint(u))
       b.quaternion.setFromUnitVectors(yAxis,curve.getTangent(u).multiplyScalar(reverse?-1:1))
       b.scale.setScalar((trace?.85:.57)*k)
     }
   }
 }
}
