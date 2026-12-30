import * as T from 'three'
import {V,group,mesh,cyl,rod,ring,pipe,pi,tau} from '../constant-speed/workshop.js'
import {skin} from './installation.js'
const {sin,cos,sqrt,abs}=Math
const row=(a,b,n,f)=>Array.from({length:n+1},(_,j)=>f(a+(b-a)*j/n))
// Intersect both skins at the same longitudinal seam. Punch the filler
// access opening into the upper surface in station / azimuth coordinates.
function point(t,z,upper,lift=0){
 const v=(z+321)/893
 const u=Math.max(0,Math.min(1,v))
 const sweep=1-(1-u)**6
 const shoulder=1-Math.sqrt(1-Math.max(0,1-u*13)**2)
 const width=446+47*sweep+15*u-29*shoulder
 const y0=110-76*u
 const crown=177+137*sweep+30*u-17*shoulder
 const x=sin(t)*width
 const h=y0+(crown-y0)*Math.pow(Math.max(0,cos(t)),.65)
 const lower=y0-(413+120*sweep-36*u-31*shoulder)*Math.max(0,cos(t))**.5
 return [x,(upper?h:lower)+lift,z+12*Math.exp(-((u*16)**2))*Math.abs(sin(t))**4]
}
function ellipse(x,y,z,w,h){
 return row(0,tau,72,a=>[x+w*cos(a),y+h*sin(a),z])
}
export function cowl(M,add){
 const top=add('upper'),bottom=add('lower'),lid=add('door')
 const t=.436,z=209,delta=.17,span=77
 function patch(p,a,b,c,d,up){
   const list=row(c,d,27,o=>o)
   if(c===-321)list.push(-320,-317,-312,-305,-297,-281,-265)
   skin(p,M.enamel,list.sort((x,y)=>x-y).map(f=>row(a,b,Math.ceil(44*(b-a)),i=>point(i,f,up))))
 }
 patch(bottom,-pi/2,pi/2,-321,572,false)
 patch(top,-pi/2,t-delta,-321,572,true)
 patch(top,t+delta,pi/2,-321,572,true)
 for(const [a,b]of[[-321,z-span],[z+span,572]])patch(top,t-delta,t+delta,a,b,true)
 const edge=(h=0,r=1)=>row(0,tau,84,a=>point(t+cos(a)*.126*r,z+60*r*sin(a),true,h))
 const square=row(0,tau,84,a=>{
   const w=Math.max(abs(cos(a)),abs(sin(a)))
   return point(t+delta*cos(a)/w,z+span*sin(a)/w,true)
 })
 skin(top,M.enamel,[edge(),square])
 pipe(top,M.steel,edge(-.5),1.7,null,84)
 const hinge=V(...point(t,z+60,true,2))
 lid.position.copy(hinge)
 skin(lid,M.enamel,[.001,.36,.7,.97].map(r=>edge(1,r).map(a=>V(...a).sub(hinge).toArray())))
 const loop=edge(1,.971).map(a=>V(...a).sub(hinge).toArray())
 pipe(lid,M.silver,loop,1.8,null,84)
 rod(lid,M.steel,[-17,2,0],[17,-2,0],3)
 cyl(lid,M.gun,...loop[63],5,5,'y')
 for(const s of [-1,1]){
   const seam=row(-321,572,55,o=>point(s*pi/2,o,true))
   pipe(top,M.steel,seam,2.6)
   for(let i=0;i<8;i++){
     const a=point(s*pi/2,-274+116*i,true)
     cyl(top,M.steel,a[0],a[1]+12,a[2],5.6,7,'x')
     cyl(top,M.nickel,a[0]+4*s,a[1]+12,a[2],3.5,2,'x')
   }
   for(const y of [0,-1]){
     const line=row(-309,559,42,a=>point(s*(1.29+.025*y-.085*(a+309)/870),a,false))
     pipe(bottom,y?M.gold:M.blue,line,4)
   }
 }
 for(const [p,up] of [[top,true],[bottom,false]]){
   const shape=new T.Shape(row(-pi/2,pi/2,136,t=>{
     const [x,y]=point(t,-321,up)
     return new T.Vector2(x,y)
   }))
   if(!up){
     const hole=new T.Path();hole.absellipse(0,0,95,95,0,tau,false)
     shape.holes.push(hole)
     ring(p,M.steel,0,0,-321,97,3,'z')
     skin(p,M.rubber,[ellipse(0,0,-321,95,95),ellipse(0,0,-296,92,92)])
   }
   if(!up)for(const s of [-1,1]){
     const hole=new T.Path()
     hole.absellipse(297*s,33,94,58,0,tau,false)
     shape.holes.push(hole)
   }
   const face=new T.ShapeGeometry(shape,48)
   const pos=face.attributes.position
   for(let k=0;k<pos.count;k++)pos.setZ(k,12*(pos.getX(k)/446)**4)
   face.computeVertexNormals()
   mesh(p,face,M.enamel,0,0,-321)
   for(const z of [-320,565]){
     pipe(p,z===565?M.steel:M.white,row(-pi/2,pi/2,84,t=>point(t,z,up)),z===565?3:4,null,84)
   }
   for(const v of [-1.32,-.94,-.48,0,.48,.94,1.32]){
     const a=point(v,547,up)
     const o=cyl(p,M.steel,...a,5.7,6,'y')
     o.rotation.z=(up?-1:1)*v
   }
 }
 // Rolled inlet lips turn back into the two lower-cowl ducts.
 for(const x of [-297,297]){
   const path=(z,w,h)=>ellipse(x,33,z,w,h)
   skin(bottom,M.enamel,[path(-311,107,70),path(-329,100,65),path(-330,95,60),path(-326,91,56),path(-310,90,55)])
   skin(bottom,M.rubber,[path(-310,90,55),path(-281,87,54)])
   pipe(bottom,M.gun,path(-308,91,56),2,null,72)
 }
 const scoop=(z,w,h,y=-205)=>ellipse(-25,y,z,w,h)
 skin(bottom,M.enamel,[scoop(-413,85,73),scoop(-382,94,83),scoop(-314,136,95),scoop(-219,150,70,-216)])
 pipe(bottom,M.white,scoop(-413,85,73),4,null,72)
 skin(bottom,M.gun,[scoop(-413,83,72),scoop(-337,82,65,-197)])
 // Aft lower exit fairing.
 skin(bottom,M.steel,[ellipse(0,-428,495,174,48),ellipse(0,-459,555,182,52)])
 return lid
}
