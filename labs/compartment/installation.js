// Installation coordinates in mm. Aircraft right is +X, up is +Y, forward is -Z.
// Stations at engine interfaces follow the existing cutaway. All intermediate
// runs and fairing contours are illustrative, not dimensioned repair data.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,mesh,V,box,cyl,pipe,rod,ring,bolt,badge,ball,sleeve,tau,pi} from '../constant-speed/workshop.js'
const {sin,cos}=Math
export const stations=[[1,-151],[-1,-61],[1,61],[-1,151]]
// Batch only fixed hardware within one selectable part. Moving subassemblies,
// paths, and hot spots are kept independent of these batches.
export function pack(parent){
 parent.updateWorldMatrix(true,true)
 const local=parent.matrixWorld.clone().invert(),sets=new Map()
 parent.traverse(o=>{
   if(!o.isMesh)return
   let g=o.geometry.clone().applyMatrix4(local.clone().multiply(o.matrixWorld))
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
   if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
   if(!sets.has(o.material))sets.set(o.material,[])
   sets.get(o.material).push(g)
 })
 parent.clear()
 for(const [m,set] of sets)mesh(parent,mergeGeometries(set),m)
}
export function panel(g,m,pts,axis,thick,offset=0,bevel=.6){
 const shape=new T.Shape(pts.map(p=>new T.Vector2(...p)))
 const geo=new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:!!bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2})
 const o=mesh(g,geo,m)
 if(axis==='x'){geo.rotateY(-pi/2);o.position.x=offset+thick/2}
 if(axis==='y'){geo.rotateX(pi/2);o.position.y=offset+thick/2}
 if(axis==='z')o.position.z=offset-thick/2
 return o
}
export function skin(g,m,rows){
 const pos=[],indices=[],uv=[]
 const w=rows[0].length
 rows.forEach((row,j)=>row.forEach((v,i)=>{
   pos.push(...v);uv.push(i/(w-1),j/(rows.length-1))
   const k=j*w+i
   if(i&&j)indices.push(k-w-1,k-w,k,k-w-1,k,k-1)
 }))
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geom.setIndex(indices);geom.computeVertexNormals()
 return mesh(g,geom,m)
}
export function run(g,m,pts,r,wire=false){
 const curve=new T.CatmullRomCurve3(pts.map(v=>V(...v))),len=curve.getLength()
 const tube=mesh(g,new T.TubeGeometry(curve,Math.max(25,pts.length*8),r,wire?22:14,false),m)
 if(wire){
   const N=Math.round(len/7.8),p=curve.computeFrenetFrames(N*11,false),v=[]
   for(let i=0;i<=N*11;i++){
     const a=tau*i/11
     v.push(curve.getPointAt(i/(N*11)).addScaledVector(p.normals[i],r*cos(a)).addScaledVector(p.binormals[i],r*sin(a)))
   }
   mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(v),N*11,1.2,5,false),wire)
 }
 return tube
}
export function ferrules(g,M,pts,r,ends=[0,1]){
 const c=new T.CatmullRomCurve3(pts.map(v=>V(...v))),len=c.getLength()
 for(const f of ends){
   const a=c.getPointAt(f)
   const joint=group(g,...a.toArray())
   joint.quaternion.setFromUnitVectors(V(0,1,0),c.getTangentAt(f).multiplyScalar(f===1?-1:1))
   for(const [y,w,k,m,n]of[[.55,1.1,1.34,M.gold,6],[1.55,.94,1.13,M.gun,18],[2.45,.9,1.18,M.silver,24],[2.25,.07,1.20,M.steel,24],[2.65,.07,1.20,M.steel,24]]){
     const scale=r>15?.30:Math.min(1,len/r/6)
     cyl(joint,m,0,y*r*scale,0,r*k,r*w*scale,'y',null,n)
   }
 }
}
export function fixture(M,add,trace){
 const wall=add('wall'),frame=add('frame'),mount=add('mount'),loom=add('loom')
 const path=[[-508,68],[-480,190],[-383,280],[-208,327],[0,343],[208,327],[383,280],[480,190],[508,68],[498,-134],[431,-300],[278,-421],[0,-457],[-278,-421],[-431,-300],[-498,-134]]
 panel(wall,M.steel,path,'z',9,572,3)
 const edge=path.map(([x,y])=>[x,y,566])
 for(let j=0;j<path.length;j++){
   const a=V(...edge[j]),b=V(...edge[(j+1)%path.length])
   rod(wall,M.nickel,a.toArray(),b.toArray(),5)
   const n=Math.round(a.distanceTo(b)/49)
   for(let k=0;k<n;k++)cyl(wall,M.silver,...a.clone().lerp(b,k/n).multiply(V(.967,.957,1)).toArray(),3.4,12,'z',null,9)
 }
 for(const s of [-1,1]){
   for(const x of [90,248,410]){
     const start=x===410?-278:-366
     box(wall,M.silver,s*x,(start+220)/2,567,13,220-start,10,null,4)
   }
   const A=[355*s,119,552],B=[205*s,-270,552],C=[155*s,112,312],D=[155*s,-118,312],O=[0,-131,550]
   for(const [p,q,r] of [[A,C,12],[A,D,10],[B,D,12],[C,D,10],[A,O,10],[D,O,9],[B,O,8],[B,C,9]]){
     rod(frame,M.mount,p,q,r)
     for(const [u,v] of [[p,q],[q,p]])rod(frame,M.gun,u,V(...u).lerp(V(...v),.13).toArray(),r+1)
   }
   for(const [x,y,z] of s<0?[A,B,O]:[A,B]){
     cyl(frame,M.dark,x,y,559,34,17,'z')
     cyl(frame,M.mount,x,y,550,30,11,'z')
     cyl(frame,M.nickel,x,y,542,18,5,'z')
     cyl(frame,M.gun,x,y,533,12,14,'z',null,6)
   }
   for(const [x,y] of [C,D]){
     for(const [z,r,l,m]of[[225,30,8,M.steel],[231,33,11,M.rubber],[288,38,24,M.rubber],[305,40,10,M.mount],[318,35,16,M.rubber],[329,32,5,M.silver],[335,14,11,M.gold]]){
       cyl(mount,m,x,y,z,r,l,'z',null,z===335?6:28)
     }
     ring(mount,M.steel,x,y,303,38,4,'z')
   }
   const p=[[s*308,211,562],[s*292,210,513],[s*188,170,467],[s*164,147,395],[s*161,116,348]]
   pipe(loom,M.rubber,p,11)
   for(const [z,r,d,m]of[[562,31,5,M.rubber],[553,22,14,M.silver],[536,18,24,M.gun],[520,19,5,M.nickel]])cyl(loom,m,s*308,211,z,r,d,'z')
   for(const [t,x] of [[.53,0],[.73,0],[.86,0]]) {
     const c=new T.CatmullRomCurve3(p.map(a=>V(...a)))
     const band=cyl(loom,M.silver,...c.getPointAt(t).toArray(),12,7,'y')
     band.quaternion.setFromUnitVectors(V(0,1,0),c.getTangentAt(t))
   }
 }
 for(const y of [112,-118])rod(frame,M.mount,[-155,y,311],[155,y,311],9)
 for(const s of [-1,1])for(const k of [0,1,2]){
   const p=[[s*161,116,348],[s*(202+k*7),82+k*8,302],[s*(233+k*14),50+k*8,255],[s*(244+k*16),-4,218],[s*(248+k*15),-87,s>0?105:195]]
   pipe(loom,[M.gold,M.black,M.steel][k],p,3.3)
 }
 const breather=add('breather'),vent=[[18,136,296],[3,172,327],[-113,182,357],[-207,147,420],[-267,50,460],[-312,-137,492],[-308,-377,483],[-282,-473,472]]
 run(breather,M.rubber,vent,11)
 ferrules(breather,M,vent,11,[0])
 for(const x of [-2,12])pipe(breather,M.silver,[[-72,-110,339],[-146,-182,340],[-252+x,-214,388],[-284+x,-330,455],[-270+x,-476,475]],3)
}


// Path keys are evaluated against the shared simulation in flow.js. Each
// visual hose and its animated stream use the very same centerline.
export function plumbing(M,add,trace,act){
 const fuel=add('supply'),meter=add('meter'),cables=add('cables')
 const intake=add('inlet'),sleeves=add('alternate'),body=add('valveBody')
 const hose=(g,m,p,r,k)=>{run(g,m,p,r);ferrules(g,M,p,r);if(k)trace(k,p)}
 hose(fuel,M.fire,[[-182,-192,565],[-186,-193,487],[-173,-134,411],[-111,-90,386],[-96,-68,365]],9,'feed')
 hose(fuel,M.fire,[[-134,-58,349],[-174,-66,349],[-189,-132,312],[-159,-232,226],[-148,-254,12],[-144,-250,-189],[-92,-208,-226]],9,'feed')
 hose(meter,M.redbraid,[[-77,-187,-212],[-113,-188,-200],[-172,-141,-163],[-190,-38,-134],[-192,79,-87],[-169,163,-51],[-127,197,-3],[-65,198,20],[0,195,26]],6,'meter')
 trace('meter',[[0,195,26],[0,201,57]])
 for(const [k,[s,z]] of stations.entries()){
   const n=k+1,j=n<=2?1:-1,d=z+34*s
   trace('breathe'+n,[[300*s,-102,d],[318*s,-47,d],[319*s,-14,d],[296*s,0,d],[263*s,0,d]])
   trace('expel'+n,[[272*s,0,z-34*s],[315*s,-1,z-34*s],[307*s,-49,z-34*s],[293*s,-107,z-34*s]])
   trace('fuel'+n,[[0,197,57],[49*s,195,57-j*16],[86*s,199,57-24*j],[157*s,183,z+70*s],[223*s,164,z+96*s],[279*s,110,z+102*s],[301*s,0,z+103*s],[327*s,-82,z+98*s],[342*s,-112,z+68*s],[342*s,-99,d],[342*s,-77,d],[320*s,-48,d]])
   const a=d+(n<=2?130:80)
   trace('intake'+n,[[-25,-193,-165],[0,-184,-98],[24*s,-174,a],[92*s,-172,a],[144*s,-173,a],[192*s,-176,a],[266*s,-170,d+8],[298*s,-132,d],[298*s,-79,d],[318*s,-45,d],[313*s,-12,d],[284*s,0,d]])
   for(const f of [-1,1]){
     const b=f>0?[[282*s,143,z],[270*s,174,z-5],[206*s,174,z+14],[(169+17*j)*s,166,j>0?191:226],[(132+17*j)*s,159,306],[(77+17*j)*s,133,407],[(72+17*j)*s,94,437],[(72+17*j)*s,81,421]]:
       [[282*s,-143,z],[259*s,-166,z+6],[210*s,-139,z+41],[(182+14*j)*s,-103,z+80],[(159+14*j)*s,-76,j>0?206:258],[(178+15*j)*s,-18,331],[(100+17*j)*s,22-11*n,436],[0,22-11*n,452+6*n],[-(72+17*j)*s,32,440],[-(72+17*j)*s,47,422]]
     trace((f>0?'top':'low')+n,[...b.reverse(),[282*s,90*f,z],[282*s,56*f,z]])
   }
 }
 for(const [s,end] of [[1,[45,-192,-236]],[-1,[-98,-207,-241]]]){
   hose(cables,M.gun,[[s*108,-276,561],[s*106,-275,413],[s*140,-255,195],[s*119,-257,-80],end],4)
 }
 hose(cables,M.rubber,[[-110,221,562],[-160,225,395],[-167,214,249],[-156,202,130],[-173,182,-77],[-182,152,-188]],4)
 // A conical, fluted paper element and its flexible housing seal.
 const x=-25,y=-197
 const rows=[[-403,43],[-342,55]].map(([z,r])=>Array.from({length:145},(_,k)=>{
   const a=k*tau/144,q=r-6*(k%2)
   return [x+cos(a)*q,y+sin(a)*q,z]
 }))
 skin(intake,M.paper,rows)
 cyl(intake,M.rubber,x,y,-403,44,5,'z')
 for(const [z,r,l,m]of[[-348,56,10,M.rubber],[-346,57,5,M.nickel],[-338,60,7,M.rubber]]){
   cyl(intake,m,x,y,z,r,l,'z')
 }
 box(intake,M.black,x,y,-336,162,132,8,null,4)
 for(const s of [-1,1])for(const d of [-1,1]){
   cyl(intake,M.steel,x+s*54,y+d*42,-312,4,52,'z')
   cyl(intake,M.nickel,x+s*54,y+d*42,-343,5,5,'z',null,6)
 }
 const sleeveAt=(parent,rad,mat)=>{
   const strip=group(parent,x,y,-310)
   for(let i=0;i<6;i++){
     const a=i*tau/6
     const pts=[]
     for(let k=0;k<=48;k++){
       const t=k*tau/48
       pts.push([sin(t)*11,cos(t)*12])
     }
     // Unroll each curved sector, cut a radial window, then wrap it again.
     const w=rad*pi/6
     const rect=new T.Shape([[-w,-22],[w,-22],[w,22],[-w,22]].map(p=>new T.Vector2(...p)))
     rect.holes.push(new T.Path(pts.map(p=>new T.Vector2(...p))))
     const geo=new T.ExtrudeGeometry(rect,{depth:1.6,bevelEnabled:false})
     const p=geo.attributes.position
     for(let k=0;k<p.count;k++){
       let theta=p.getX(k)/rad+a,r=rad+p.getZ(k)
       p.setXYZ(k,sin(theta)*r,cos(theta)*r,p.getY(k))
     }
     geo.computeVertexNormals();mesh(strip,geo,mat)
   }
   return strip
 }
 sleeveAt(sleeves,49,M.silver)
 const inner=sleeveAt(body,46,M.gold)
 cyl(sleeves,M.dark,x,y,-310,43,45,'z')
 for(const z of [-331,-290])ring(sleeves,M.gun,x,y,z,50,4,'z')
 rod(inner,M.gold,[0,-47,17],[0,-70,17],4)
 const arm=group(cables)
 const bowden=[[-75,-287,562],[-82,-287,237],[-84,-283,50],[-102,-274,-233],[-111,-267,-293]]
 run(cables,M.black,bowden,4)
 const cable=rod(arm,M.silver,bowden.at(-1),[x,y-70,-293],2)
 act.push((s)=>{
   inner.rotation.z=s.alternate?0:pi/6
   const a=V(...bowden.at(-1)),b=V(x+70*sin(inner.rotation.z),y-70*cos(inner.rotation.z),-293)
   cable.position.copy(a.clone().lerp(b,.5))
   cable.scale.y=b.distanceTo(a)/86
   cable.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize())
 })
 trace('normal',[[-25,-258,-466],[-25,-253,-389],[-25,-227,-371],[x,y,-336],[x,y,-307]])
 trace('alternate',[[x-45,y-106,-219],[x-21,y-88,-292],[x,y-51,-310],[x,y,-310]])
 trace('intake',[[x,y,-310],[x,y,-245],[x,y,-165]])
}


export function thermal(M,add,trace){
 const cooler=add('cooler'),oil=add('oil'),baffle=add('baffle'),air=add('duct')
 const stack=group(cooler,259,-182,353)
 stack.rotation.x=-.38
 box(stack,M.dark,0,0,0,161,148,59,null,4)
 for(let y=-69;y<=70;y+=6)box(stack,M.silver,0,y,0,153,1.3,61)
 for(let x=-72;x<=72;x+=4)box(stack,M.steel,x,0,0,1,139,60)
 for(const s of [-1,1]){
   box(stack,M.casting,90*s,0,0,26,156,68,null,8)
   box(stack,M.silver,0,79*s,0,209,6,73,null,2)
   for(const k of [-1,1]){
     box(stack,M.steel,102*s,63*k,0,21,24,5)
     bolt(stack,M,108*s,63*k,-4,4,'-z')
   }
 }
 for(const k of [-1,1]){
   rod(cooler,M.mount,[259+105*k,-124,329],[k===1?294:155,k===1?0:-118,k===1?442:308],6)
   rod(cooler,M.mount,[259+105*k,-240,377],[213,-247,530],6)
 }
 const hot=[[89,-5,296],[133,-18,333],[182,-27,370],[271,-43,401],[326,-85,393],[348,-132,363]]
 const cold=[[346,-229,404],[339,-242,454],[238,-236,476],[126,-219,421],[97,-180,380],[86,-129,306]]
 for(const p of [hot,cold]){run(oil,M.rubber,p,11);ferrules(oil,M,p,11)}
 trace('pump',[[38,-233,132],[28,-200,228],[21,-130,251],[20,-65,265],[44,-8,278],[89,-5,296]])
 trace('bypass',[[89,-5,296],[67,-21,313],[45,-61,345]])
 trace('hot',[...hot,[262,-176,353],...cold,[45,-61,345]])
 trace('pressure',[[45,-61,345],[45,-62,432],[27,-80,342],[18,-72,261],[55,5,193],[65,31,32],[67,31,-188],[12,4,-202]])
 trace('governor',[[67,31,-188],[8,55,-180],[-86,104,-188],[-117,157,-188]])
 for(const [s,z] of stations){
   trace('return',[[65*s,31,z],[159*s,62,z],[335*s,80,z],[404*s,53,z],[377*s,-34,z],[180*s,-99,z],[68*s,-157,z],[42*s,-235,135]])
   trace('cool',[[306*s,44,-398],[305*s,49,-302],[285*s,160,-223],[232*s,187,z-14],[219*s,80,z],[220*s,-73,z]])
   trace('warm',[[220*s,-73,z],[280*s,-240,z+97],[241*s,-319,271],[165*s,-382,455],[152*s,-535,511]])
 }
 // Raised upper plenum perimeter. A riveted retainer grips each elastomer strip.
 for(const s of [-1,1]){
   let front=s===1?-254:-167,rear=s===1?161:249
   panel(baffle,M.casting,[[118*s,10],[160*s,124],[295*s,155],[384*s,155],[384*s,5],[354*s,-19],[167*s,-30]],'z',2,rear)
   panel(baffle,M.casting,[[152*s,2],[192*s,44],[283*s,40],[367*s,51],[381*s,21],[358*s,-20],[184*s,-32]],'z',2,front)
   // A rolled inlet, upper and lower ramps and a dark flexible lip.
   const stations=[-305,-294,-283,front]
   const rings=stations.map((z,i)=>Array.from({length:49},(_,k)=>{
     const t=i/3,a=k*tau/48
     return [s*(297+(91+6*t)*cos(a)),33+(56-11*t)*sin(a)+56*t,z]
   }))
   skin(baffle,M.casting,rings)
   pipe(baffle,M.black,rings[0],6,null,56)
   pipe(baffle,M.nickel,rings[1],2.5,null,56)
   pipe(baffle,M.gun,rings[3],3,null,56)
   for(let k=0;k<48;k+=4)ball(baffle,M.nickel,...rings[1][k],3.3)
   const rim=[[167*s,119,-273],[246*s,136,front],[353*s,155,front+28],[372*s,157,front+88],[372*s,157,rear-36],[344*s,162,rear],[174*s,178,rear],[s*106,193,252],[0,192,252]]
   for(let j=1;j<rim.length;j++){
     const a=V(...rim[j-1]),b=V(...rim[j])
     const top=(v,h)=>[v.x,v.y+h,v.z]
     skin(baffle,M.silver,[[top(a,-45),top(b,-45)],[top(a,4),top(b,4)]])
     skin(baffle,M.rubber,[[top(a,2),top(b,2)],[top(a,23),top(b,23)],[top(a,32),top(b,32)].map(([x,y,z])=>[x*.976,y,z*.985])])
     rod(baffle,M.nickel,top(a,4),top(b,4),3.2)
     for(let i=0,n=Math.ceil(a.distanceTo(b)/35);i<n;i++)ball(baffle,M.gun,...top(a.clone().lerp(b,i/n),4),4)
   }
 }
 
 // Separate duct kept outboard of the induction runners.
 const path=[[340,37,-287],[337,-21,-268],[357,-94,-251],[390,-137,-202],[389,-138,-71],[386,-147,160],[358,-142,238],[273,-159,298]]
 run(air,M.dark,path,31,M.gun);ferrules(air,M,path,31,[1]);cyl(air,M.black,340,37,-291,31,8,'z')
 trace('ram',[[340,45,-405],...path,[260,-188,368],[239,-239,441],[160,-499,483]])
}


export function exhaust(M,add,trace){
 const down=add('pipes'),muff=add('muffler'),cover=add('heater'),fresh=add('scat'),start=add('power')
 for(const [k,[s,z]] of stations.entries()){
   const n=k+1,d=z-34*s,adj=k<2?-1:1
   const path=[[293*s,-167,d],[293*s,-220,d],[289*s,-284,d+adj*16],[257*s,-328,63+adj*83],[218*s,-338,66+adj*33],[186*s,-338,66],[148*s,-338,66]]
   run(down,M.hot,path,21)
   for(const y of [-188,-217,-237]){
     cyl(down,y===-217?M.gun:M.steel,293*s,y,d,23.6,y===-217?30:7,'y')
     ring(down,M.copper,293*s,y+4,d,23,1.7,'y')
   }
   cyl(down,M.gun,316*s,-185,d,5,17,'x',null,6)
   pipe(down,M.black,[[324*s,-185,d],[346*s,-176,d],[363*s,-134,d+42],[371*s,-83,d+75],[341*s,-80,184],[261*s,-82,236]],2)
   trace('out'+n,[[276*s,0,d],[316*s,-20,d],[293*s,-84,d],...path,[0,-338,66],[90,-341,89],[100,-406,140],[98,-446,290],[95,-455,410],[95,-484,540],[95,-572,708],[95,-625,810]])
 }
 cyl(muff,M.hot,0,-338,66,64,333,'x')
 for(const s of [-1,1]){
   cyl(muff,M.steel,168*s,-338,66,63,3,'x')
   ring(muff,M.nickel,167*s,-338,66,63,3,'x')
   ring(muff,M.copper,176*s,-338,66,24,3,'x')
 }
 // The tail pipe runs aft below the engine and leaves behind the chin of the lower cowling.
 const tail=[[87,-365,82],[100,-406,140],[98,-446,290],[95,-455,410],[95,-482,540],[95,-572,708]]
 run(muff,M.hot,tail,33)
 const tip=group(muff,95,-572,708)
 tip.quaternion.setFromUnitVectors(V(0,1,0),V(0,-90,168).normalize())
 ring(tip,M.silver,0,0,0,32,1.6,'y');cyl(tip,M.rubber,0,-1,0,31,1,'y')
 const sh=group(cover,0,-338,66)
 sleeve(sh,M.silver,-151,151,77,74,'x')
 for(const s of [-1,1]){
   ring(sh,M.steel,s*132,0,0,77,3,'x')
   ring(sh,M.nickel,s*148,0,0,76,3,'x')
   box(sh,M.steel,0,s*69,33,294,4,20)
   for(let j=-120;j<=120;j+=40)bolt(sh,M,j,s*73,32,3,'y')
 }
 cyl(cover,M.steel,-86,-338,-22,36,50,'z')
 cyl(cover,M.steel,-76,-338,156,36,49,'z')
 const split=[189,-231,-220]
 const p=[[246,20,-287],[247,-33,-282],[259,-101,-255],[242,-186,-234],split]
 const q=[split,[176,-278,-175],[112,-329,-129],[19,-329,-125],[-75,-340,-99],[-86,-338,-32]]
 const f=[[-76,-338,166],[-67,-334,237],[-120,-308,323],[-122,-293,448],[-173,-277,519],[-204,-270,561]]
 const a=[split,[206,-213,-199],[199,-184,-163],[175,-159,-158]]
 for(const [line,r] of [[p,23],[q,28],[f,33],[a,17]]){
   run(fresh,M.dryer,line,r,M.braid)
   ferrules(fresh,M,line,r,line===p?[1]:[0,1])
 }
 cyl(fresh,M.black,246,20,-288,23,5,'z');ring(fresh,M.steel,246,20,-292,21,2,'z');ball(fresh,M.steel,...split,29)
 trace('ram',[[246,20,-406],...p])
 trace('ram',a)
 trace('heater',[...q,[-86,-338,-6],[-86,-389,18],[-88,-405,72],[-79,-383,121],[-77,-338,135],...f])
 // Separate high-current cable and alternator output connection.
 for(const [name,pts] of [
   ['start',[[-255,44,557],[-275,30,497],[-280,-67,338],[-197,-124,248],[-177,-157,143],[-181,-129,8],[-157,-98,-68],[-114,-96,-81]]],
   ['generate',[[124,-141,-163],[140,-168,-97],[175,-203,6],[198,-228,169],[186,-214,281],[181,-92,415],[208,30,562]]]
 ]){
   run(start,M.redbraid,pts,6);ferrules(start,M,pts,6)
   trace(name,pts)
 }
 for(const x of [-255,208]){
   const y=x===208?30:44
   cyl(start,M.rubber,x,y,554,28,22,'z')
   cyl(start,M.red,x,y,538,18,20,'z')
   bolt(start,M,x,y,527,9,'-z')
 }
}
