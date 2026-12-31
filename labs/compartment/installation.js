// Installation coordinates in mm. Aircraft right is +X, up is +Y, forward is -Z.
// The engine interfaces (ports, fittings, mount brackets) repeat blender/exterior.py, where y points forward.
// What hangs on them follows the figures of the DA40 general description for the Lycoming engine. Where a
// figure gives no measure, as for the exhaust pipes and the oil cooler, the run is illustrative.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,mesh,V,box,cyl,pipe,rod,ring,bolt,badge,ball,sleeve,tau,pi} from '../constant-speed/workshop.js'
const {sin,cos}=Math
export const stations=[[1,-92],[-1,-31],[1,90],[-1,151]]
const PORT=46,VALVE=31,ENTRY=[112,118,220,222]     // ports, valves and sump entries along the engine
const intakePipe=k=>{
 const [s,z]=stations[k],a=z+PORT*s,b=ENTRY[k]
 return [[331,0,-72],[331,0,-118],[322,.08,-160],[306,.27,-190],[285,.53,-215],[258,.78,-238],[228,.94,-254],[205,1,-259],[178,1,-259]].map(([x,f,y])=>[s*x,y,a+f*(b-a)])
}
// Ignition lead from the magneto to the plug, the same line as lead() in blender/exterior.py.
export function lead(n,d){
 const [s,st]=stations[n-1],y=-st,own=d>0,front=n<=2,k=(own?0:2)+(front?0:1)
 const [x,z]=[[148,40],[116,34],[154,9],[121.5,3]][k]
 const gap=s>0?1:-60,rear=s>0?-190:-252
 let p=[[305,y,62*d],[352,y,109*d]]
 if(own){
   p.push([364,y-5,124])
   if(s>0)p.push([350,y-20,134],[306,Math.min(y-42,-120),137+3*k],[262,rear,137-5*k],[222,-236,128-8*k])
   else p.push([384,y-11,134],[397,y-28,133-7*k],[396,rear+40,130-7*k],[368,rear-14,124-7*k],[290,rear-26,118-7*k])
   p.push([212,-290,112-9*k],[206,-340,96-9*k],[x+8,-432,z+22],[x,-430,z+3],[x,-412,z])
 }else{
   const e=front?1:-1
   p.push([364,y+(gap-y)*.2,-120],[384,y+(gap-y)*.62,-100],[393,gap+6*e,-40],[393,gap+5*e,50],[396,gap+e,100])
   p.push([396,gap-26,119+3*e],[395,rear+40,117+5*e],[370,rear-12,109+5*e],[290,rear-24,102+5*e])
   p.push([212,-292,100-8*k],[206,-372,60-8*k],[118,-438,-4-8*k],[0,-478,-26-8*k],[-x+18,-444,z-18],[-x,-434,z],[-x,-412,z])
 }
 return p.reverse().map(([a,b,c])=>[a*s,c,-b])
}
// Inside of the upper cowl above a point, 3 mm of play. Fitted to explorer/exterior.js.
export const roof=(x,z)=>232+.045*z-.0007*Math.max(0,-z-50)**2-58*(Math.abs(x)/400)**3.4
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
   // Two mounts on each side of the engine, two pads on each side of the firewall and one in the middle.
   const A=[355*s,22,552],B=[205*s,-270,552],O=[0,-235,550],C=[151*s,126,301],D=[151*s,-116,301]
   const c=[190*s,120,306],d=[188*s,-104,306],e=[176*s,-146,306]
   for(const [p,q,r] of [[A,c,12],[A,d,10],[B,e,12],[c,d,10],[e,O,10],[B,c,9]]){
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
     // Bolt head, engine bracket, conical and cylindrical rubber around the plate of the frame, nut.
     cyl(mount,M.gold,x,y,222,11,9,'z',null,6);cyl(mount,M.steel,x,y,228,19,3,'z')
     const cone=mesh(mount,new T.CylinderGeometry(24,38,42,32),M.rubber,x,y,265);cone.rotation.x=-pi/2
     for(const [z,r,l,m]of[[246,27,4,M.steel],[290,40,6,M.steel],[301,42,11,M.mount],[320,34,26,M.rubber],[335,32,4,M.silver],[342,13,11,M.gold]]){
       cyl(mount,m,x,y,z,r,l,'z',null,z===342?6:32)
     }
     ring(mount,M.mount,x,y,301,41,5,'z')
   }
   const p=[[s*308,211,562],[s*292,207,513],[s*240,186,455],[s*222,162,395],[s*216,138,345]]
   pipe(loom,M.rubber,p,11)
   for(const [z,r,d,m]of[[562,31,5,M.rubber],[553,22,14,M.silver],[536,18,24,M.gun],[520,19,5,M.nickel]])cyl(loom,m,s*308,211,z,r,d,'z')
   for(const [t,x] of [[.53,0],[.73,0],[.86,0]]) {
     const c=new T.CatmullRomCurve3(p.map(a=>V(...a)))
     const band=cyl(loom,M.silver,...c.getPointAt(t).toArray(),12,7,'y')
     band.quaternion.setFromUnitVectors(V(0,1,0),c.getTangentAt(t))
   }
 }
 for(const s of [-1,1])for(const k of [0,1,2]){
   const r=s>0?187:247
   pipe(loom,[M.gold,M.black,M.steel][k],[[s*216,138,345],[s*(224+7*k),92+8*k,310],[s*(238+10*k),20,r+44],[s*(248+12*k),-66,r+22],[s*(252+12*k),-112,r-20],[s*(256+13*k),-112,r-92-60*k]],3.3)
 }
 // Breather and drains. They all leave at the lower left rear.
 const breather=add('breather'),vent=[[-62,160,304],[-74,180,316],[-124,190,336],[-212,176,384],[-286,108,440],[-306,-60,482],[-296,-230,498],[-268,-380,500],[-248,-470,492]]
 run(breather,M.rubber,vent,11)
 ferrules(breather,M,vent,11,[0])
 const drains=[
   [[-60,-168,360],[-66,-196,372],[-120,-226,420],[-214,-268,474],[-244,-380,484],[-230,-474,478]],
   [[-32,186,76],[-44,192,130],[-66,196,205],[-118,190,262],[-222,160,372],[-276,96,442],[-288,-60,470],[-276,-240,482],[-246,-380,478],[-222,-474,470]],
   [[-24,-298,92],[-34,-308,98],[-132,-309,112],[-190,-312,200],[-216,-330,330],[-236,-390,462],[-214,-474,462]]]
 for(const [k,p] of drains.entries()){pipe(breather,k===2?M.silver:M.nickel,p,k===2?4:3.4,null,70);ferrules(breather,M,p,4,[0])}
}


// Path keys are evaluated against the shared simulation in flow.js. Each
// visual hose and its animated stream use the very same centerline.
export function plumbing(M,add,trace,act){
 const fuel=add('supply'),meter=add('meter'),cables=add('cables')
 const intake=add('inlet'),sleeves=add('alternate'),body=add('valveBody')
 const hose=(g,m,p,r,k)=>{run(g,m,p,r);ferrules(g,M,p,r);if(k)trace(k,p)}
 // Feed from the firewall to the right side of the engine pump, outlet on its left, then along the left side
 // of the sump to the injector. The metered fuel goes up between cylinders 2 and 4 to the divider.
 hose(fuel,M.fire,[[150,-232,565],[146,-226,500],[104,-196,440],[40,-152,392],[12,-139,364],[-2,-138,360]],9,'feed')
 hose(fuel,M.fire,[[-118,-138,360],[-152,-160,366],[-196,-186,342],[-212,-160,270],[-232,-139,200],[-238,-138,110],[-226,-140,46],[-176,-176,16],[-104,-218,22],[-52,-224,22]],9,'feed')
 const metered=[[-44,-199,-64],[-60,-190,-52],[-100,-186,-24],[-150,-150,20],[-196,-100,60],[-200,0,60],[-196,120,60],[-130,158,40],[-60,172,0],[-18,178,14]]
 hose(meter,M.redbraid,metered,6,'meter')
 trace('meter',[[-18,178,14],[0,182,40],[0,200,61]])
 for(const [k,[s,z]] of stations.entries()){
   const n=k+1,a=z+PORT*s,v=z+VALVE*s,e=61+(n<=2?-13:13)
   trace('breathe'+n,[[331*s,-104,a],[331*s,-70,a],[322*s,-28,z+39*s],[308*s,-4,v],[288*s,0,v],[256*s,0,z+18*s]])
   trace('expel'+n,[[272*s,0,z-24*s],[308*s,-4,z-VALVE*s],[324*s,-28,z-39*s],[331*s,-70,z-PORT*s],[331*s,-122,z-PORT*s]])
   trace('fuel'+n,[[0,198,61],[20*s,186,e],[47*s,183,e],[86*s,176,61+(e-61)*1.6],[150*s,142,z+8*s],[250*s,118,z+6*s],[330*s,98,z+34*s],[362*s,62,z+72*s],[360*s,10,z+82*s],[362*s,-34,z+76*s],[368*s,-46,z+66*s],[350*s,-66,z+48*s],[331*s,-56,a],[318*s,-22,z+37*s]])
   trace('intake'+n,[[0,-259,-26],[4*s,-259,ENTRY[k]-90],[60*s,-259,ENTRY[k]-24],[130*s,-259,ENTRY[k]],...intakePipe(k).reverse(),[322*s,-28,z+39*s],[308*s,-4,v],[284*s,0,v]])
   trace('top'+n,lead(n,1));trace('low'+n,lead(n,-1))
 }
 // Throttle on the right along the bottom of the sump. Mixture and RPM pass above the cylinders and
 // through grommets in the baffle.
 hose(cables,M.gun,[[108,-240,561],[106,-262,480],[106,-298,390],[106,-311,300],[106,-311,120],[90,-309,64],[60,-291,34]],4)
 hose(cables,M.gun,[[-150,221,562],[-160,222,440],[-164,208,330],[-168,200,240],[-172,192,60],[-176,184,-60],[-176,158,-140],[-168,60,-141],[-164,-60,-138],[-146,-176,-112],[-112,-236,-92],[-82,-249,-80]],4)
 hose(cables,M.rubber,[[-110,221,562],[-140,226,440],[-150,214,330],[-160,206,240],[-184,197,90],[-206,184,-50],[-214,164,-118],[-216,134,-145]],4)
 // A conical, fluted paper element and its flexible housing seal.
 const x=0,y=-259
 const rows=[[-205,40],[-143,54]].map(([z,r])=>Array.from({length:145},(_,k)=>{
   const a=k*tau/144,q=r-6*(k%2)
   return [x+cos(a)*q,y+sin(a)*q,z]
 }))
 skin(intake,M.paper,rows)
 cyl(intake,M.rubber,x,y,-205,41,5,'z')
 for(const [z,r,l,m]of[[-149,55,10,M.rubber],[-147,56,5,M.nickel],[-139,59,7,M.rubber]]){
   cyl(intake,m,x,y,z,r,l,'z')
 }
 box(intake,M.black,x,y,-137,140,122,7,null,4)
 // The flexible seal closes the gap between the filter housing and the opening in the lower cowl.
 for(const [q,w] of [[-322,70],[-196,58]])box(intake,M.steel,x,q,-142,2*w,5,10,null,2)
 skin(intake,M.rubber,[[-141,-322,74],[-162,-330,80],[-190,-332,82],[-214,-322,72]].map(([z,q,w])=>Array.from({length:13},(_,i)=>[w*(i/6-1),q,z])))
 for(const s of [-1,1])skin(intake,M.rubber,[[-141,-322,-262,74],[-162,-330,-266,80],[-190,-332,-270,82],[-214,-322,-276,72]].map(([z,a,b,w])=>[[s*w,a,z],[s*w,b,z]]))
 for(const s of [-1,1])for(const d of [-1,1]){
   cyl(intake,M.steel,x+s*52,y+d*48,-113,4,50,'z')
   cyl(intake,M.nickel,x+s*52,y+d*48,-143,5,5,'z',null,6)
 }
 box(intake,M.silver,x,y,-91,112,104,8,null,4)
 const sleeveAt=(parent,rad,mat)=>{
   const strip=group(parent,x,y,-113)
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
 cyl(sleeves,M.dark,x,y,-113,43,44,'z')
 for(const z of [-134,-95])ring(sleeves,M.gun,x,y,z,50,4,'z')
 rod(inner,M.gold,[0,-47,17],[0,-70,17],4)
 const arm=group(cables)
 const bowden=[[-96,-250,562],[-108,-280,440],[-114,-311,320],[-114,-311,60],[-114,-306,-20],[-104,-318,-72],[-84,-322,-96]]
 run(cables,M.black,bowden,4)
 const cable=rod(arm,M.silver,bowden.at(-1),[x,y-70,-96],2),slack=cable.geometry.parameters.height
 act.push((s)=>{
   inner.rotation.z=s.alternate?0:pi/6
   const a=V(...bowden.at(-1)),b=V(x+70*sin(inner.rotation.z),y-70*cos(inner.rotation.z),-96)
   cable.position.copy(a.clone().lerp(b,.5))
   cable.scale.y=b.distanceTo(a)/slack
   cable.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize())
 })
 trace('normal',[[0,-336,-372],[0,-316,-280],[0,-288,-220],[x,y,-166],[x,y,-113]])
 trace('alternate',[[x-70,y+92,-52],[x-66,y+66,-100],[x-46,y+22,-113],[x,y,-113]])
 trace('intake',[[x,y,-113],[x,y,-50],[x,y,20]])
}


export function thermal(M,add,trace){
 const cooler=add('cooler'),oil=add('oil'),baffle=add('baffle'),air=add('duct')
 // On the right at the rear, carried by the engine mount. The exact place is not in the documents used.
 const at=[290,-205,362],stack=group(cooler,...at)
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
   rod(cooler,M.mount,[at[0]+100*k,-136,336],[k===1?318:196,k===1?4:-112,k===1?474:308],6)
   rod(cooler,M.mount,[at[0]+100*k,-264,386],[210,-268,536],6)
 }
 // From the fitting at the lower right of the housing to the cooler, and from there up to the return fitting.
 const hot=[[38,-26,331],[50,-40,356],[92,-66,400],[180,-84,440],[300,-104,436],[366,-124,398],[384,-150,372]]
 const cold=[[380,-254,412],[364,-272,452],[262,-272,482],[128,-242,474],[24,-196,456],[-46,-92,452],[-62,0,446],[-70,66,424],[-73,93,372],[-73,96,323]]
 for(const p of [hot,cold]){run(oil,M.rubber,p,11);ferrules(oil,M,p,11)}
 trace('pump',[[60,-214,306],[44,-178,288],[26,-130,270],[24,-68,276],[30,-30,300],[38,-26,331]])
 trace('bypass',[[38,-26,331],[22,0,314],[4,26,340],[0,38,392]])
 trace('hot',[...hot,at,...cold,[-44,84,322],[0,38,392]])
 trace('pressure',[[0,38,392],[0,38,462],[14,48,392],[44,66,300],[68,58,220],[67,31,60],[67,31,-188],[12,4,-205]])
 trace('governor',[[67,31,-188],[20,34,-200],[-60,56,-203],[-111,72,-203],[-150,72,-203]])
 for(const [s,z] of stations){
   trace('return',[[65*s,31,z],[120*s,102,z+VALVE*s],[250*s,88,z+VALVE*s],[372*s,68,z+VALVE*s],[402*s,34,z],[384*s,-26,z],[300*s,-92,z],[170*s,-128,z],[88*s,-150,Math.max(z,70)],[50*s,-214,160]])
   // The left inlet feeds the space above all four cylinders. The air goes down between the fins, beside each barrel.
   trace('cool',s<0?[[-336,4,-330],[-336,10,-214],[-318,120,-150],[-292,168,z-32],[-234,172,z+26],[-230,118,z+72],[-225,0,z+80],[-221,-84,z+70]]:
     [[-336,4,-330],[-332,14,-210],[-290,150,-130],[-160,196,-70],[40,200,z*.4],[190,184,z-22],[232,168,z+24],[231,118,z+72],[226,0,z+80],[222,-84,z+70]])
   trace('warm',[[222*s,-84,z+70],[226*s,-150,z+62],[212*s,-240,Math.max(z+120,150)],[190*s,-340,330],[172*s,-420,440],[156*s,-545,540]])
 }
 // A small part of the air from the right inlet goes to the same space.
 trace('cool',[[336,4,-330],[330,30,-212],[318,96,-200],[306,140,-150],[290,160,-104],[250,130,-96]])
 // One box of sheet metal around the four cylinders. A rubber strip on its top edge meets the upper cowl.
 const lerp=T.MathUtils.lerp
 const case_=x=>{
   const rows=[[0,154],[28,154],[52,140],[104,106],[129,58],[138,-30]];x=Math.abs(x)
   for(let i=1;i<rows.length;i++)if(x<=rows[i][0]){const [[a,p],[b,q]]=[rows[i-1],rows[i]];return p+(x-a)/(b-a)*(q-p)}
   return -40
 }
 const nose=x=>Math.min(case_(x*1.3),130)+2
 // Edge around the rocker cover, which stays outside the baffle
 const cover=(u)=>{const d=Math.abs(u);return d>73?-28:d<26?100:d<54?lerp(100,86,(d-26)/28):lerp(86,60,(d-54)/19)}
 const wall=(pts,low,seal=true)=>{
   const way=[],mid=pts.reduce((a,p)=>[a[0]+p[0]/pts.length,a[1]+p[1]/pts.length],[0,0])
   for(let j=1;j<pts.length;j++){
     const [a,b]=[pts[j-1],pts[j]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/6))
     for(let i=j===1?0:1;i<=n;i++)way.push([lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n)])
   }
   const top=way.map(([x,z])=>roof(x,z)),base=way.map(([x,z])=>low(x,z))
   const line=f=>way.map(([x,z],i)=>[x,f(i),z])
   skin(baffle,M.silver,[line(i=>base[i]),line(i=>(base[i]+top[i]-26)/2),line(i=>top[i]-26)])
   run(baffle,M.nickel,line(i=>base[i]).filter((_,i)=>i%2===0||i===way.length-1),1.8)
   if(!seal)return
   // The strip bends inwards, the pressure of the air holds it against the cowl.
   const lean=(h,d)=>way.map(([x,z],i)=>[x-Math.sign(x)*d*Math.min(1,Math.abs(x)/200),top[i]-h,z+(z<0?d:-d)*.8])
   skin(baffle,M.rubber,[line(i=>top[i]-38),line(i=>top[i]-22),lean(10,3),lean(3,12),lean(5,20)])
   run(baffle,M.steel,line(i=>top[i]-31).filter((_,i)=>i%3===0||i===way.length-1),2.4)
   way.forEach(([x,z],i)=>{if(i%6===3)ball(baffle,M.gun,x*1.004,top[i]-31,z+(z<0?-1:1),3.6)})
 }
 // Right side, rear with the step behind cylinder 3, left side, front.
 wall([[378,-188],[378,187]],(x,z)=>cover(z+92)>-28?cover(z+92):cover(z-90))
 wall([[-378,247],[-378,-126]],(x,z)=>cover(z+31)>-28?cover(z+31):cover(z-151))
 wall([[378,187],[132,187],[104,206],[-132,206],[-180,220],[-238,226],[-242,247],[-378,247]],(x,z)=>Math.abs(x)<132?case_(x):x<0&&x>-240?62:-40)
 wall([[-196,-127],[-104,-127],[104,-127],[136,-142],[174,-188],[378,-188]],(x,z)=>Math.abs(x)<104?nose(x):x>290?56:-40)
 // Duct from the left inlet up over cylinder 2. Its floor is a ramp, the upper cowl closes it at the top.
 const tilt=-27*pi/180,mouth=(s,k,z)=>Array.from({length:61},(_,i)=>{
   const a=i*tau/60,x=74*k*cos(a),y=47*k*sin(a)
   return [s*(336+x*cos(tilt)-y*sin(tilt)),x*sin(tilt)+y*cos(tilt),z-10*cos(a)]
 })
 const trough=[]
 for(let j=0;j<=12;j++){
   const t=j/12,e=t*t*(3-2*t),z=lerp(-206,-127,t),l=lerp(-408,-378,e),r=lerp(-264,-196,e),floor=lerp(-50,109,t**1.35)
   trough.push(Array.from({length:41},(_,i)=>{
     const v=i/40,a=pi+pi*v,x=(l+r)/2-(l-r)/2*cos(a)*-1,rim=lerp(20,roof(x,z)-26,e)
     const k=Math.max(0,1+sin(a))**.55
     return [x,lerp(floor+lerp(26,0,t)*(1-Math.abs(sin(a))),rim,k),z]
   }))
 }
 skin(baffle,M.silver,trough)
 for(const i of [0,40])for(const [d,m,r] of [[0,M.rubber,6]])run(baffle,m,trough.map(p=>[p[i][0],p[i][1]+d,p[i][2]]),r)
 run(baffle,M.black,mouth(-1,1.08,-211),7);run(baffle,M.nickel,mouth(-1,1.1,-204),2.5)
 // Sheets between the cylinders of a side and the tie rods underneath keep the air close to the fins.
 for(const [s,z] of [[1,-1],[-1,60]]){
   skin(baffle,M.silver,[[-34,-108],[-14,-88],[0,-72],[14,-88],[34,-108]].map(([d,y])=>[[158*s,y,z+d],[364*s,y,z+d]]))
   const [a,b]=s>0?[-188,187]:[-127,247]
   for(const x of [152,238]){
     rod(baffle,M.steel,[x*s,-112,a],[x*s,-112,b],2.6)
     for(const q of [a,b])box(baffle,M.silver,x*s,-76,q,20,78,2,null,1)
   }
 }
 // Rubber grommets: RPM and mixture cables, drain of the flow divider, leads of the upper plugs.
 for(const [x,y,z,r,d] of [[-168,200,221,8,'z'],[-164,206,216,8,'z'],[-66,196,206,7,'z'],[262,136,188,15,'z'],[-212,170,-127,8,'z'],[-176,164,-127,8,'z'],[-378,133,-12,9,'x'],[-378,133,171,9,'x']])ring(baffle,M.black,x,y,z,r,3.4,d,null,24)

 // The right inlet has three outlets: a small one to the engine, the duct to the oil cooler and a Y piece.
 const scoop=[mouth(1,1.02,-212)]
 for(const [x,y,z,w,h,q] of [[338,-30,-203,66,20,.62],[352,-64,-199,56,19,.94],[378,-92,-190,44,24,1]])
   scoop.push(Array.from({length:61},(_,i)=>{const a=i*tau/60;return [x+w*cos(a),y+h*sin(a)*(1-q)-w*cos(a)*.35,z+h*sin(a)*q]}))
 skin(air,M.dark,scoop)
 run(air,M.black,mouth(1,1.08,-213),7);run(air,M.nickel,mouth(1,1.1,-206),2.5)
 const path=[[384,-94,-190],[404,-110,-168],[417,-116,-120],[420,-119,-20],[420,-123,120],[404,-133,220],[352,-150,284],[304,-180,306]]
 run(air,M.dark,path,30,M.gun);ferrules(air,M,path,30,[1])
 const bleed=[[322,30,-201],[318,66,-209],[316,100,-208],[314,122,-189]]
 run(air,M.dark,bleed,12);ring(air,M.black,314,122,-189,13,3,'z')
 trace('ram',[[340,4,-405],[338,0,-222],...path,at,[262,-262,452],[176,-470,500]])
}


export function exhaust(M,add,trace){
 const down=add('pipes'),muff=add('muffler'),cover=add('heater'),fresh=add('scat'),start=add('power')
 // The heads and the fact that four pipes meet in one muffler with a heat shroud below the sump come from
 // the manuals. The course of the pipes is illustrative.
 const [my,mz]=[-390,215]
 const runs=[
   [[331,-150,-138],[338,-200,-114],[345,-248,-58],[326,-276,22],[290,-300,92],[240,-332,150],[196,-366,190],[160,my+20,194]],
   [[-331,-150,15],[-336,-200,32],[-334,-254,84],[-292,-302,142],[-230,-342,180],[-160,my+20,194]],
   [[331,-150,44],[336,-200,62],[334,-256,112],[290,-318,176],[226,-372,224],[160,my-18,238]],
   [[-331,-150,197],[-336,-206,214],[-318,-276,240],[-256,-344,252],[-204,-386,246],[-160,my-18,238]]]
 for(const [k,[s,z]] of stations.entries()){
   const n=k+1,d=z-PORT*s,path=runs[k]
   run(down,M.hot,path,21)
   for(const y of [-150,-172,-190]){
     cyl(down,y===-172?M.gun:M.steel,331*s,y,d+(d<0?2:0),23.6,y===-172?26:7,'y')
     ring(down,M.copper,331*s,y+4,d,23,1.7,'y')
   }
   cyl(down,M.gun,354*s,-160,d,5,17,'x',null,6)
   pipe(down,M.black,[[362*s,-160,d],[378*s,-150,d+10],[384*s,-128,d+44],[352*s,-116,d+92],[262*s,-114,d+130],[246*s,-112,s>0?170:230]],2)
   trace('out'+n,[[272*s,0,z-20*s],[308*s,-4,z-VALVE*s],[328*s,-40,z-PORT*s],...path,[90*s,my,mz],[88,my-6,226],[96,-424,268],[97,-450,320],[95,-458,410],[95,-484,540],[95,-572,708],[95,-625,810]])
 }
 cyl(muff,M.hot,0,my,mz,60,312,'x')
 for(const s of [-1,1]){
   cyl(muff,M.steel,157*s,my,mz,59,3,'x')
   ring(muff,M.nickel,156*s,my,mz,59,3,'x')
   for(const [y,z] of [[my+20,194],[my-18,238]])ring(muff,M.copper,163*s,y,z,23,3,'x')
 }
 // The tail pipe runs aft below the engine and leaves behind the chin of the lower cowling.
 const tail=[[88,my-16,232],[96,-424,268],[97,-450,320],[95,-458,410],[95,-484,540],[95,-572,708]]
 run(muff,M.hot,tail,33)
 const tip=group(muff,95,-572,708)
 tip.quaternion.setFromUnitVectors(V(0,1,0),V(0,-90,168).normalize())
 ring(tip,M.silver,0,0,0,32,1.6,'y');cyl(tip,M.rubber,0,-1,0,31,1,'y')
 const sh=group(cover,0,my,mz)
 sleeve(sh,M.silver,-142,142,69,66,'x')
 for(const s of [-1,1]){
   ring(sh,M.steel,s*124,0,0,69,3,'x')
   ring(sh,M.nickel,s*139,0,0,68,3,'x')
   box(sh,M.steel,0,s*61,33,276,4,20)
   for(let j=-120;j<=120;j+=40)bolt(sh,M,j,s*64,32,3,'y')
 }
 // Fresh air enters the shroud at the front right and leaves it at the rear left.
 cyl(cover,M.steel,80,my+4,143,30,36,'z')
 cyl(cover,M.steel,-86,my,288,34,34,'z')
 const split=[246,-160,-176]
 const p=[[284,-26,-203],[264,-52,-212],[250,-104,-204],split]
 const q=[split,[250,-212,-128],[240,-268,-56],[222,-300,20],[166,-346,86],[104,-380,116],[80,my+4,134]]
 const f=[[-86,my,300],[-90,-384,344],[-128,-348,408],[-160,-312,470],[-184,-284,519],[-204,-270,561]]
 const a=[split,[238,-152,-128],[214,-158,-98],[176,-174,-84],[142,-190,-94]]
 for(const [line,r] of [[p,21],[q,25],[f,31],[a,14]]){
   run(fresh,M.dryer,line,r,M.braid)
   ferrules(fresh,M,line,r,line===p?[1]:[0,1])
 }
 ball(fresh,M.steel,...split,27)
 trace('ram',[[326,-4,-405],[318,-8,-226],...p])
 trace('ram',a)
 trace('heater',[...q,[80,my-2,166],[60,my-62,196],[10,my-66,228],[-40,my-58,254],[-80,my-20,276],...f])
 // Separate high-current cable and alternator output connection.
 for(const [name,pts] of [
   ['start',[[-255,44,557],[-272,30,497],[-262,-70,372],[-222,-126,250],[-206,-129,120],[-206,-130,-20],[-172,-136,-96],[-126,-124,-122],[-109,-124,-136]]],
   ['generate',[[146,-166,-94],[160,-156,-66],[208,-133,-10],[216,-130,110],[206,-128,226],[226,-84,310],[222,-26,430],[208,30,562]]]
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
