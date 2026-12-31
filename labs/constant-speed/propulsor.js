import * as T from 'three'
import {rad,skinPoint,radius,stroke,pitchStation} from './mechanism.js'
import {V,pi,tau,group,mesh,box,cyl,ring,rod,pipe,ball,turn,sleeve,coil,bolt,badge} from './workshop.js'

// Loft each face independently so the trailing edge stays sharp. Use extra
// cosine-spaced samples at the nose and the tip, continuous spanwise UVs.
function bladeSkin(g,M,short){
 const rows=[96,114,134,152,174,190,210,240,260]
 if(!short)rows.push(291,320,340,370,400,435,460,480,520,560,575,610,650,pitchStation,710,742,770,795,812,827,835,855,871,878,891,899,904,909,912,914,915)
 const pos=[],uv=[],idx=[],geo=new T.BufferGeometry()
 const steps=56,byMaterial=[[],[],[],[],[],[]]
 for(const face of [1,-1]){
   const base=pos.length/3
   for(const [i,r] of rows.entries()){
     for(let j=0;j<=steps;j++){
       const u=.5-.5*Math.cos(Math.PI*j/steps)
       pos.push(...skinPoint(r,u,face));uv.push(u,r/radius)
       if(!i||!j)continue
       const p=base+i*(steps+1)+j,a=p-1,b=p-steps-2,c=p-steps-1
       if(face===1)idx.push(b,c,a,c,p,a)
       else idx.push(b,a,c,c,a,p)
       // Tip bands: black, white, black. The metal strip covers the leading edge.
       const band=r>795,front=face===1&&r>240
       const mat=band?(r>835&&r<=878?1:0):j<=11&&r>400?3:j<=9&&r>210?4:front?2:0
       byMaterial[mat].push(...idx.splice(-6))
     }
   }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 for(const [i,list] of byMaterial.entries()){
   if(list.length){geo.addGroup(idx.length,list.length,i);idx.push(...list)}
 }
 geo.setIndex(idx);geo.computeVertexNormals()
 // Blend the two leading-edge normals.
 const norm=geo.attributes.normal,half=norm.count/2
 for(let i=0;i<half;i+=steps+1){
   const n=V().fromBufferAttribute(norm,i).add(V().fromBufferAttribute(norm,i+half)).normalize()
   for(const j of [i,i+half])norm.setXYZ(j,n.x,n.y,n.z)
 }
 const blade=mesh(g,geo,[M.black,M.white,M.satin,M.nickel,M.gun],0,0,0,'blade')
 blade.name=short?'Root section':'Wood / composite blade'
 if(short){
   const path=[]
   for(let i=0;i<=2*steps;i++){
     const [x,,z]=skinPoint(260,.5-.5*Math.cos(pi*i/steps),i<steps?1:-1)
     path.push(new T.Vector2(x,z))
   }
   const cap=new T.ShapeGeometry(new T.Shape(path));cap.rotateX(pi/2)
   mesh(g,cap,M.bronzeCut,0,260,0,'blade')
 }
 return blade
}
// Dome is a surface with three aft-opening U cutouts. Each notch is paired
// with a fitted aft closure. No coincident shell behind a turning blade.
function spinner(g,M){
 const dome=group(g,0,0,0,'cover')
 const points=[[-122,168.8],[-86,168.2],[-44,165],[0,159],[32,152],[62,143],[81,136],[118,120],[158,99],[194,78],[228,60],[256,46],[272,27],[283,12],[286,6],[287,0]]
 function shape(x){
   let i=1
   while(i<points.length-1&&points[i][0]<x)i++
   const [a,r]=points[i-1],[b,s]=points[i],p=points[Math.max(0,i-2)],q=points[Math.min(points.length-1,i+1)]
   const t=(x-a)/(b-a)
   return r+(s-r)*t*t*(3-2*t)+(b-a)*t*(1-t)*((1-t)*(s-p[1])/(b-p[0])-t*(q[1]-r)/(q[0]-a))
 }
 function sector(root,x0,x1,range,ny,m,key){
   const pos=[],uv=[],idx=[],n=54
   for(let j=0;j<=ny;j++){
     const t=j/ny,x=x0+(x1-x0)*t,r=shape(x)
     const [a,b]=range(x,r)
     for(let i=0;i<=n;i++){
       const ang=a+(b-a)*i/n
       pos.push(x,r*Math.cos(ang),r*Math.sin(ang));uv.push(t,i/n)
       const u=j*(n+1)+i
       if(i&&j)idx.push(u-n-2,u-n-1,u-1,u-1,u-n-1,u)
     }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.setIndex(idx);geo.computeVertexNormals()
   mesh(root,geo,m,0,0,0,key)
 }
 function half(x,r){return Math.asin(Math.sqrt(Math.max(0,46**2-Math.max(0,x)**2))/r)}
 for(let j=0;j<3;j++){
   const q=group(dome);q.rotation.x=tau*j/3
   sector(q,-122,46,(x,r)=>[half(x,r),tau/3-half(x,r)],112,M.polish,'cover')
   sector(q,46,287,()=>[0,tau/3],98,M.polish,'cover')
   sector(q,-121.5,-.8,(x,r)=>{
     const a=half(x,r)-.003,b=Math.asin(Math.sqrt(Math.max(0,46**2-x*x))/r)
     return [-a,-Math.min(a,b)]
   },86,M.silver,'cover')
   sector(q,-121.5,-.8,(x,r)=>{
     const a=half(x,r)-.003,b=Math.asin(Math.sqrt(Math.max(0,46**2-x*x))/r)
     return [Math.min(a,b),a]
   },86,M.silver,'cover')
   const rim=[]
   for(let i=0;i<=80;i++){
     const x=46*Math.sin(tau*i/80),z=46*Math.cos(tau*i/80)
     rim.push([x,Math.sqrt(shape(x)**2-z*z),z])
   }
   pipe(q,M.rubber,rim,1.45,'cover',88)
   for(const [x,a] of [[-110,25],[-110,60],[-110,95],[81,30],[81,90]]){
     const socket=group(q);socket.rotation.x=a*rad
     const r=shape(x)
     const b=bolt(socket,M,x,r-.8,0,3.8,'y','cover','cross')
     b.rotation.z=x>0?-.335:-.017
   }
 }
 ring(dome,M.steel,-121.5,0,0,168.2,1.4)
 return dome
}
function support(g,M,fore){
 const key=fore?'plate':'bulk',body=group(g,0,0,0,key)
 const section=fore?[[76,60],[78,130],[72,136],[73,137],[85,134.9],[86,134],[80,134],[81,60]]
 :[[-118,167],[-88,166],[-83,158],[-79,94],[-77,92],[-77,68],[-80,68],[-83,91],[-87,157],[-90,162],[-118,164]]
 turn(body,M.silver,section,'x')
 const r=fore?72:88,x=fore?80:-83
 ring(body,M.nickel,x,0,0,fore?118:143,1)
 for(let i=0;i<6;i++){
   const a=(i+.5)*tau/6
   bolt(body,M,x,r*Math.cos(a),r*Math.sin(a),4,fore?'x':'-x',key,'socket')
   if(i%2===0){
     const edge=x+(fore?3.4:-3.4)
     for(const d of [-.48,.48]){
       const points=[]
       for(let j=0;j<=22;j++){
         const b=a+tau/6*j/22
         const rr=r+Math.sin(j*pi/2)*d
         points.push([edge+d*Math.cos(j*pi/2),rr*Math.cos(b),rr*Math.sin(b)])
       }
       pipe(body,M.nickel,points,.46,key,36)
     }
   }
 }
 if(fore){
   // Representative balance hardware on the front support.
   for(const y of [101,107])cyl(body,M.steel,83,y,36,10,3,'x',key)
   bolt(body,M,85,104,36,4.2,'x',key,'cross')
 }
 return body
}

function spindle(g,M,i,mark){
 const station=group(g);station.rotation.x=tau*i/3
 const pitch=group(station,0,0,0,'ferrule')
 const whole=group(pitch),stub=group(pitch)
 bladeSkin(whole,M,false);bladeSkin(stub,M,true)
 turn(pitch,M.steel,[[40,36],[42,45],[52,45],[58,41],[66,40],[71,43],[88,43],[91,42],[111,42],[115,40],[115,37],[44,37],[44,0],[40,0]],'y','ferrule')
 sleeve(pitch,M.nickel,87,95,44,39,'y','ferrule',null,.8)
 ring(pitch,M.rubber,0,96,0,41.7,1.6,'y')
 sleeve(pitch,M.silver,99,111,42.3,39,'y')
 ring(pitch,M.brass,0,111.5,0,41,1.05,'y')
 for(let j=0;j<3;j++){
   const band=group(pitch);band.rotation.y=j*tau/3
   box(band,M.red,0,105.6,42.37,3.4,9.7,.62,'ferrule',.23)
 }
 for(let j=0;j<10;j++){
   const a=j*tau/10
   cyl(pitch,M.gun,34*Math.sin(a),44,34*Math.cos(a),2.6,8,'y','ferrule',12)
 }
 const outer=group(station,0,0,0,'hub')
 const exposed=group(station,0,0,0,'balls')
 const raceCut=group(exposed)
 const race=[[43,52],[44,55],[77,55],[81,52],[88,52],[90,51],[90,44.3],[77,44.3],[71,47],[64,51],[55,51],[49,46.5],[43,46]]
 turn(outer,M.casting,race,'y')
 turn(raceCut,M.steel,race,'y','balls',[1.37,4.91,M.cut])
 sleeve(raceCut,M.shim,71,76,50,43.35,'y','ferrule',[1.37,4.91,M.bronzeCut])
 sleeve(raceCut,M.rubber,77,80,49,43,'y','ferrule',[1.37,4.91,M.cut])
 // Split inner race on the ferrule, shim and packing under the cap.
 for(const a of [.02,pi+.02]){
   turn(pitch,M.nickel,[[49,44.9],[52,45.3],[54,44],[57.5,41.25],[60,40.65],[63.6,41.55],[66,44.25],[69,45],[71,45],[71,40],[50,40]],'y','balls',[a,a+pi-.04,M.cutSteel],40)
 }
 sleeve(outer,M.steel,80,88,53,44,'y')
 for(let j=0;j<26;j++){
   const a=j*tau/26
   ball(exposed,M.nickel,46.2*Math.sin(a),60.2,46.2*Math.cos(a),5.36,'balls')
 }
 // The eccentric is clocked to neutral at mid-stroke. The polymer shoe
 // follows its tangential coordinate and the crosshead carries its X.
 const arm=group(pitch);arm.rotation.y=-20.5*rad
 cyl(arm,M.steel,0,34,29,6,23,'y','pin')
 cyl(arm,M.nickel,0,23,29,5.5,3,'y','pin')
 ring(arm,M.gun,0,24.5,29,5.9,.56,'y','pin')
 const shoe=group(station,0,0,0,'block')
 sleeve(shoe,M.polymer,24.5,37.7,10.3,6.18,'y','block',[.76,tau-.76,M.polymer])
 sleeve(arm,M.nickel,25,38.8,6.08,4.9,'y','pin').position.z=29
 for(const sign of [-1,1])box(shoe,M.polymer,sign*8.33,31,0,3.5,13.1,16,'block',.8)
 // Two straight guide faces capture the flats of each sliding block.
 const fork=group(station,0,0,0,'piston')
 for(const sign of [-1,1]){
   box(fork,M.steel,sign*13.45,29,24,6.5,20,31,'piston',1.45)
   box(fork,M.nickel,sign*13.45,22,10,6.5,30,10,'piston',1.8)
 }
 if(!i){
   mark('blade',pitch,0,190,0);mark('tip',pitch,0,866,0)
   mark('pin',arm,0,24,33);mark('balls',station,-22,60,40)
   mark('block',shoe,6,33,7);mark('ferrule',pitch,10,101,0);mark('fork',fork,-13.5,16,12)
 }
 return {station,pitch,whole,stub,outer,exposed,raceCut,shoe,fork}
}

function housing(g,M,section){
 const cut=section?[-1.61,1.61,M.cut]:null
 const shell=group(g,0,0,0,'hub')
 turn(shell,M.silver,[[-122,67],[-119,72],[-100,72],[-97,67],[-97,45],[-79,45],[-79,81],[-77,84],[-71,83],[-67,78],[-58,76],[56,76],[62,73],[71,60],[87,49],[99,47],[102,43],[102,14],[91,14],[91,39],[83,43],[68,44],[57,60],[-64,60],[-66,44],[-111,44],[-111,22],[-122,22]],'x','hub',cut,84)
 sleeve(shell,M.gun,-84,-80,83,74,'x','hub',cut)
 sleeve(shell,M.nickel,-68,-60,77.8,73,'x','hub',cut)
 sleeve(shell,M.steel,59,63,74.5,64,'x','hub',cut)
 sleeve(shell,M.steel,78,84,58,50,'x','hub',cut)
 sleeve(shell,M.dark,97,99,47.4,42,'x','hub',cut)
 for(let i=0;i<6;i++){
   const a=tau*(i+.5)/6
   if(section&&Math.sin(a)<0)continue
   const mount=group(shell);mount.rotation.x=a
   cyl(mount,M.steel,-120,55,0,6,62,'x','hub',16)
   bolt(mount,M,-97,55,0,10,'x','hub','stud')
   for(let j=0;j<6;j++){
     const b=tau*j/6
     box(mount,M.nickel,-85.8,55+7.4*Math.cos(b),7.4*Math.sin(b),2.65,3.2,4.7,'hub',.38).rotation.x=b
   }
   pipe(mount,M.gold,[[-83,62,4],[-84,64,6],[-86,62,2],[-86,55,0],[-86,44,-3],[-90,44,-5]],.81,'hub',17)
 }
 return shell
}
export function buildProp(g,M,mark){
 const rotor=group(g);rotor.name='MTV-12-B · rotor'
 const cut=[-pi/2,pi/2,M.cut]
 const dome=spinner(rotor,M),front=support(rotor,M,true),back=support(rotor,M,false)
 const open=housing(rotor,M,true),closed=housing(rotor,M,false)
 const fitting=group(rotor,0,0,0,'shaft')
 turn(fitting,M.steel,[[-191,32],[-188,36],[-151,36],[-147,49],[-143,53],[-127,53],[-125,42],[-122,34],[-122,11],[-191,11]],'x','shaft',[-2.14,2.14,M.cutSteel])
 sleeve(fitting,M.nickel,-168,-161,38,32,'x','shaft',[-2.14,2.14,M.cut])
 sleeve(fitting,M.rubber,-127,-123,36,29,'x','shaft',cut)
 mark('coupling',fitting,-161,18,-23)
 const internal=group(rotor);internal.name='Pitch actuator'
 const spindleSet=Array.from({length:3},(_,i)=>spindle(rotor,M,i,mark))
 const yoke=group(internal,0,0,0,'piston')
 // Sleeve sealed at the aft bulkhead, fed by a central bore and radial
 // passages. The moving piston slides forward against the return spring.
 turn(internal,M.steel,[[-121,22],[-102,26],[-94,35],[-89,51],[-84,57],[-70,57],[-68,49],[-68,17],[-53,17],[-52,10],[-121,10]],'x','shaft',cut)
 sleeve(internal,M.nickel,-70,16,58,53.5,'x','piston',cut)
 sleeve(internal,M.rubber,-72,-69,55,30,'x','chamber',cut)
 const externalStop=group(rotor,0,0,0,'stop')
 cyl(externalStop,M.steel,116,0,0,9,35,'x')
 for(const x of [106,115])cyl(externalStop,M.nickel,x,0,0,15,8,'x','stop',6)
 const charge=group(internal,0,0,0,'chamber')
 turn(charge,M.oil,[[0,53.4],[1,53.4],[1,16.9],[0,16.9]],'x','chamber',[-1.568,1.568,M.oil])
 charge.position.x=-68
 const pistonCut=[-2.48,2.48,M.bronzeCut]
 const piston=turn(yoke,M.gold,[[-44,49],[-43,53.4],[-36,53.4],[-34,52],[-31,53.4],[-26,53.4],[-23,50],[-23,39],[-14,34],[14,34],[20,30],[23,12],[23,0],[-44,0]],'x','piston',pistonCut)
 sleeve(piston,M.brass,-44,-39,53.65,49,'x','piston',pistonCut)
 sleeve(piston,M.rubber,-36,-32,53.55,49,'x','piston',pistonCut)
 sleeve(piston,M.nickel,-30,-26,53.6,49,'x','piston',pistonCut)
 sleeve(piston,M.steel,15,25,34,12,'x','piston',pistonCut)
 sleeve(piston,M.nickel,22,27,25,11,'x','piston',cut)
 cyl(yoke,M.steel,73,0,0,10,105,'x','piston')
 // Machine stop sleeve and locknuts. Limits coincide with the actual stroke.
 const limit=stroke(30).x
 sleeve(internal,M.gun,27+limit,92,17,10.15,'x','stop',cut)
 sleeve(internal,M.nickel,87,92,38,10.15,'x','stop',cut)
 sleeve(internal,M.steel,98,103,15,10.15,'x','stop',cut)
 cyl(yoke,M.steel,125,0,0,8,30,'x','stop',32)
 const thread=coil(yoke,M.nickel,8,.65,22,11,'x','stop',false);thread.position.x=117
 for(const x of [107+limit,116+limit])cyl(yoke,M.nickel,x,0,0,14,8,'x','stop',6)
 const bias=coil(internal,M.copper,29,4.45,55,4.4,'x','spring')
 const seat=group(yoke)
 sleeve(seat,M.nickel,23,25,37,18,'x','spring',cut)
 mark('hub',rotor,45,-47,-46);mark('cover',dome,204,0,-81)
 mark('plate',front,80,92,0);mark('bulk',back,-86,125,0)
 mark('stop',yoke,116,0,-11);mark('chamber',internal,-60,-32,-1)
 mark('piston',yoke,-28,-34,-32);mark('spring',internal,55,-5,-29)
 return function pose(s,v,opt,view,angle){
   const prop=view==='prop',root=view==='root',system=view==='system',apart=prop&&opt.explode
   const exterior=prop||system&&opt.intact
   rotor.visible=exterior||system||view==='hub'||root
   if(!rotor.visible)return
   const {x,z}=stroke(s.pitch)
   rotor.rotation.x=prop&&!apart?angle:system&&!exterior?.38:0
   fitting.visible=view==='hub';dome.visible=prop&&opt.spinner;front.visible=back.visible=prop
   front.position.x=apart?248:0;back.position.x=apart?-310:0;dome.position.x=apart?600:0
   externalStop.visible=exterior;open.visible=!exterior&&!root;closed.visible=exterior
   internal.visible=!exterior&&!root
   yoke.position.x=x;bias.position.x=29.45+x;bias.scale.y=(53.1-x)/55
   charge.scale.x=24+x
   M.oil.color.setHex(v.loss||!v.moving?0x584d3c:v.flow==='drain'?0x24b794:0xeb8e21)
   M.oil.emissive.setHex(v.loss||!v.moving?0x000000:v.flow==='drain'?0x0f634d:0x70340a)
   for(const [i,b] of spindleSet.entries()){
     b.station.visible=exterior||i===0||!root&&i===1
     b.whole.visible=prop;b.stub.visible=!prop
     b.pitch.rotation.y=s.pitch*rad
     b.shoe.position.set(x,0,z);b.fork.position.x=x
     b.outer.visible=exterior||i!==0
     b.exposed.visible=!b.outer.visible;b.raceCut.rotation.y=root?0:pi
     b.shoe.visible=b.fork.visible=!exterior&&i===0
   }
 }
}
