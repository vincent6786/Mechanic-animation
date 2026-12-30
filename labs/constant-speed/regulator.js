import * as T from 'three'
import {pi,tau,V,group,mesh,box,cyl,ball,ring,pipe,rod,turn,sleeve,bolt,coil,badge} from './workshop.js'
import {gearProfile,toothPitch,toothBevel,gears} from './model.js'
import {governorLink,governorTurn,routes} from './mechanism.js'
import {pad} from './mount.js'

export const pumpScale=38, sep=.682*pumpScale, mid=sep/2, depth=19
// Pump plane is XY here with +Z pointing out of the engine pad. At the
// common pitch point both teeth move down, so inlet below, outlet above.
function pumpingSet(g,M,mark){
 const plane=group(g,0,depth,0,'pump');plane.rotation.x=-pi/2
 const cut=[pi/2,pi*1.5,M.cut]
 const base=group(plane)
 box(base,M.case,6,0,-12,96,83,9,'pump',4.2)
 box(base,M.steel,6,0,-7.8,92,79,1.6,'pump',.5)
 const face=group(plane)
 box(face,M.casting,18,0,-6.9,103,72,3,'pump',1.35)
 // A machined figure-eight recess around both gears. Oil is carried in
 // the clearance outside the tooth spaces, away from the meshing line.
 const contour=new T.Shape()
 const r=14.72,a=Math.acos(mid/r)
 contour.absarc(0,0,r,a,tau-a,false)
 contour.absarc(sep,0,r,pi+a,3*pi-a,false)
 contour.closePath()
 const race=new T.Shape()
 race.moveTo(-18,-18.5);race.lineTo(43.7,-18.5);race.lineTo(43.7,18.5);race.lineTo(-18,18.5);race.closePath()
 race.holes.push(contour)
 mesh(face,new T.ExtrudeGeometry(race,{depth:8.25,bevelSegments:2,bevelThickness:.35,bevelSize:.24,curveSegments:44}),M.gun,0,0,-4.7,'pump')
 for(const [x,start] of [[0,a],[sep,pi+a]]){
   const trim=new T.TorusGeometry(14.97,.23,8,60,tau-2*a)
   mesh(face,trim,M.steel,x,0,3.84,'pump').rotation.z=start
 }
 for(const x of [-27]){
   box(face,M.steel,x,0,-3.2,9,31,5,'pump',2.3)
   for(const y of [-10,10])bolt(face,M,x,y,-.6,2.43,'z','pump','socket')
 }
 box(face,M.case,50,0,-8.7,39,64,6.4,'relief',3)
 for(const y of [-22,21])box(face,M.gun,34,y,-3.1,47,6.5,4.2,'pump',1.55)
 box(face,M.gun,63,-7,-3,6.8,35,4.2,'relief',1)
 box(face,M.gun,mid,-29,-3,6.1,16,4.7,'inlet',1.2)
 cyl(face,M.dark,mid,-34,-.4,4.23,1,'z','inlet')
 ring(face,M.nickel,mid,-34,.22,4.52,.52,'z','inlet')
 badge(face,'IN',10,4,mid-10,-33,-4.95,'#d0e5f3','#2a4254','inlet')
 for(const x of [-29,55])for(const y of [-30,29])bolt(face,M,x,y,-5.4,3.7,'z','pump','socket')
 box(face,M.gun,13,0,-4.99,62,34,1.8,'pump',.85)
 
 badge(face,'TO VALVE',17,4,-1,29.5,-4.93,'#d0e5f3','#2a4254','outlet')
 box(face,M.gun,mid,27.5,-3,6.7,17,4.2,'outlet',1.1)
 cyl(face,M.dark,mid,31,-.4,4.23,1,'z','outlet')
 ring(face,M.nickel,mid,31,.22,4.52,.52,'z','outlet')
 mark('outlet',plane,mid,31,.4)
 const pockets=[]
 const film=M.oil.clone();film.color.setHex(0xf0a731);film.emissive.setHex(0x823c03)
 function gear(x,k){
   const root=group(plane,x,0,0,k),shape=new T.Shape()
   for(let i=0;i<14;i++)for(const [f,r] of gearProfile){
     const a=(i+f)*toothPitch
     shape[i===0&&f===0?'moveTo':'lineTo'](Math.cos(a)*r*pumpScale,Math.sin(a)*r*pumpScale)
   }
   shape.closePath()
   const bevel=pumpScale*toothBevel
   mesh(root,new T.ExtrudeGeometry(shape,{depth:9,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2}),k==='drive'?M.steel:M.silver,0,0,-4.15)
   cyl(root,M.gun,0,0,5,9.9,.5,'z')
   ring(root,M.nickel,0,0,5.22,9.73,.2,'z')
   cyl(root,M.steel,0,0,5.45,8.64,.49,'z')
   ring(root,M.gold,0,0,5.71,6.3,.52,'z')
   for(let i=0;i<6;i++){
     const a=tau*i/6
     cyl(root,M.dark,7.55*Math.cos(a),7.55*Math.sin(a),5.72,.71,.11,'z',k,12)
   }
   cyl(root,M.nickel,0,0,0,5.2,13,'z')
   cyl(root,M.gun,0,0,6.55,3.9,.28,'z')
   if(k==='drive')cyl(root,M.dark,0,0,6.75,2.38,.17,'z')
   else box(root,M.rubber,0,0,6.86,4.6,1,.24)
   for(let i=0;i<14;i++){
     const a=(i+.845)*toothPitch
     const pocket=ball(root,film,.333*pumpScale*Math.cos(a),.333*pumpScale*Math.sin(a),.33,1.27,k)
     pocket.rotation.z=a;pocket.scale.set(1.14,1,3.49)
     pockets.push({pocket,a,sign:x?1:-1})
   }
   return root
 }
 const drive=gear(0,'drive'),idler=gear(sep,'idler')
 const valve=group(plane,52,0,0,'relief')
 sleeve(valve,M.steel,-20,20,7.95,6,'y','relief',cut)
 sleeve(valve,M.nickel,9,15,6,3.8,'y','relief',cut)
 cyl(valve,M.steel,0,-20,0,8,4,'y','relief',6)
 cyl(valve,M.nickel,0,-16.8,0,6.1,2,'y','relief')
 const spring=coil(valve,M.brass,3.6,.65,18,7.2,'y','relief')
 spring.position.y=-15
 const relief=group(valve,0,0,0,'relief')
 cyl(relief,M.gold,0,5.9,0,5.89,6.2,'y')
 cyl(relief,M.nickel,0,1.61,0,2.57,2.6,'y')
 ring(relief,M.gun,0,7.5,0,5.72,.4,'y')
 mark('inlet',plane,mid,-34,0);mark('drive',drive,0,0,5);mark('idler',idler,0,0,5)
 mark('relief',relief,0,6,1);mark('pump',plane,25,-7,4)
 return function animate(s,v,view,opt){
   const r=routes(v),[a,b]=gears(s.rotation)
   drive.rotation.z=a;idler.rotation.z=b
   face.visible=view==='pump';valve.visible=view==='pump'
   film.emissiveIntensity=opt.trace?1.1:.53
   for(const {pocket,a,sign} of pockets)pocket.visible=r.pump&&sign*Math.cos(a+pocket.parent.rotation.z)>-.60
   relief.position.y=r.bypass?-4.9:0
   spring.scale.y=(17.2+relief.position.y)/18
 }
}
function housing(g,M,solid){
 const shell=group(g,0,0,0,'case')
 const half=solid?null:[pi/2,1.5*pi,M.cut]
 const bodies=group(shell)
 box(bodies,M.case,3,27,solid?0:-27,96,50,solid?81:27,'pump',7)
 for(let i=0;i<4;i++){
   const x=i%2?44:-44,z=(i<2?1:-1)*41
   cyl(bodies,M.casting,x,13,z,9.1,16,'y','case',28)
   bolt(bodies,M,x,21,z,6.2,'y','case','stud')
 }
 turn(shell,M.case,[[49,39],[51,45],[53,45],[54,41],[60,40],[63,38],[91,38],[95,42],[99,42],[99,33],[63,33],[52,31],[54,11],[49,11]],'y','case',half)
 turn(shell,M.casting,[[99,42],[104,42],[105,38],[108,37],[111,27],[124,26],[130,24],[133,17],[134,16],[134,8],[129,8],[125,21],[111,22],[105,31],[103,33],[99,33]],'y','case',half)
 for(const [y,r,h,m] of [[52,44,2,M.steel],[95,43,3,M.silver],[98,42,.9,M.rubber],[100,43,3,M.silver],[128,25,2,M.steel],[133,17,2,M.nickel]]){
   sleeve(shell,m,y,y+h,r,r-3,'y','case',half,.4)
 }
 for(let j=0;j<6;j++){
   const a=(j+.5)*tau/6,carrier=group(shell)
   carrier.rotation.y=a
   if(!solid&&Math.cos(a)>.01)continue
   cyl(carrier,M.case,0,98,40.4,6.3,14,'y','case')
   bolt(carrier,M,0,105,40.4,4.3,'y','case','socket')
   box(carrier,M.case,0,76,37.4,6,41,5,'case',2)
 }
 if(solid){
   const data=box(shell,M.dark,0,76,38.4,41,18,2,'case')
   badge(data,'GOVERNOR',37,12,0,0,1.1,'#d5dfdf','#213644','case')
   for(const x of [-18,18])bolt(data,M,x,0,1.15,1.25,'z','case','cross')
 }
 return shell
}
export function buildGovernor(scene,M,mark){
 const gov=group(scene);gov.name='Governor · pad frame'
 const base=group(gov,0,0,0,'case')
 box(base,M.steel,0,1,0,105,4,100,'case',1.8)
 box(base,M.casting,0,6,0,105,7,100,'case',3.1)
 const input=group(base,0,0,0,'drive')
 cyl(input,M.gun,0,-7,0,9,25,'y')
 for(let i=0;i<12;i++){
   const a=tau*i/12
   box(input,M.steel,9*Math.cos(a),-10,9*Math.sin(a),2.2,15,1.9,'drive',.3).rotation.y=-a
 }
 const gearsPose=pumpingSet(gov,M,mark)
 const body=group(gov);body.name='Speed sensor and pilot spool'
 const solid=housing(body,M,true),section=housing(body,M,false)
 const cut=[pi/2,pi*1.5,M.cut]
 const cage=group(body,0,0,0,'weights')
 // Stepped pilot sleeve shares its axis with the pump and carrier.
 for(const [a,b] of [[24,26],[29,36],[40,47],[50,65]]){
   sleeve(body,M.steel,a,b,10.4,6.28,'y','valve',cut)
   sleeve(body,M.brass,a,b,7.64,6.27,'y','valve',cut)
 }
 const liner=group(body,0,0,0,'valve')
 for(const y of [27.5,38,48.5]){
   const side=y>45?-1:1
   const ledge=group(liner,side*10,y,0,'valve')
   sleeve(ledge,M.nickel,0,side>0?21:18,4.1,2.04,side>0?'x':'-x','valve',cut)
   ring(ledge,M.gold,side*2,0,0,4.2,.52,'x')
 }
 for(const [x,h,key] of [[-27,48.5,'drain'],[29,38,'gallery']]){
   const bore=group(liner,x,0,0,key)
   sleeve(bore,M.steel,0,h+3,4.63,2.42,'y',key,cut)
   for(const cy of [10,h-4])ring(bore,M.nickel,0,cy,0,4.77,.62,'y',key)
   cyl(bore,M.gun,0,h+3,0,5.13,2.3,'y',key,6)
 }
 const plunger=group(body,0,0,0,'valve')
 cyl(plunger,M.nickel,0,48,0,2.63,55,'y')
 for(const [y,l] of [[20,5],[38,4],[55,5]]){
   cyl(plunger,M.green,0,y,0,6.13,l,'y')
   ring(plunger,M.nickel,0,y+l*.28,0,5.98,.26,'y')
 }
 cyl(plunger,M.nickel,0,75.23,0,10.1,1.84,'y')
 cyl(plunger,M.steel,0,77,0,9.2,1.95,'y')
 ring(plunger,M.gold,0,77.55,0,9,.61,'y')
 cyl(plunger,M.brass,0,78.52,0,12.6,1.25,'y','speeder')
 cyl(plunger,M.steel,0,81.14,0,6.4,4.3,'y')
 sleeve(cage,M.gun,61,66,31,8,'y','weights')
 sleeve(cage,M.steel,64.8,66.9,30.4,10.9,'y','weights')
 const weights=[]
 for(const sign of [-1,1]){
   const px=20*sign
   for(const z of [-7.5,7.5])box(cage,M.steel,px,70,z,9,12,3,'weights',1.2)
   const w=group(cage,px,72.6,0,'weights')
   cyl(w,M.nickel,0,0,0,3.18,21,'z')
   for(const z of [-10.6,10.6])cyl(w,M.dark,0,0,z,1.67,1.3,'z')
   box(w,M.steel,-sign*6.65,0,0,14.6,3.7,8,'weights',1)
   cyl(w,M.nickel,-sign*13,0,0,1.72,7.66,'z')
   box(w,M.gold,0,10.4,0,7.2,22.4,10.2,'weights',2)
   box(w,M.brass,0,15.5,0,8.1,12.1,11.5,'weights',2.5)
   for(const z of [-5.81,5.81])cyl(w,M.copper,0,14,z,2.4,.41,'z')
   weights.push([w,sign])
 }
 sleeve(cage,M.steel,55,63,13,7.8,'y','weights',cut)
 const spring=coil(body,M.nickel,10.22,1.53,39,6.4,'y','speeder')
 const top=group(body,0,0,0,'speeder')
 cyl(top,M.gold,0,1.6,0,13.3,3.2,'y')
 cyl(top,M.steel,0,-1,0,7.6,3,'y')
 cyl(top,M.steel,0,9.3,0,6,12.6,'y')
 // Cockpit cable turns a control arm. The screw and follower change the
 // upper seat height while the lower seat follows flyweight toe lift.
 const crank=group(body,0,135,0,'lever')
 cyl(crank,M.nickel,0,1,0,8,15,'y')
 cyl(crank,M.gun,0,4,0,10,6,'y')
 box(crank,M.steel,0,5,22,12,6,47,'lever',2)
 box(crank,M.blue,0,5,40,12.8,6.8,21,'lever',2.1)
 bolt(crank,M,0,7,0,6,'y','lever','stud')
 bolt(crank,M,0,8.4,46,4.5,'y','lever','stud')
 for(const x of [-18,18])bolt(body,M,x,129,0,3.5,'y','lever','stud')
 const clevis=group(body,0,140,46,'lever')
 for(const y of [-5,5])box(clevis,M.nickel,-6,y,0,18,2.45,10,'lever',1.25)
 cyl(clevis,M.nickel,-18,0,0,5.8,12,'x')
 cyl(clevis,M.steel,-28,0,0,4.2,16,'x',null,6)
 const extension=cyl(clevis,M.nickel,-54,0,0,2.55,54,'x')
 const cable=group(body,-65,140,39,'lever')
 cyl(cable,M.nickel,-19,0,0,5.9,36,'x','lever')
 cyl(cable,M.blue,-59,0,0,5,47,'x','lever')
 for(const x of [-32,-38])cyl(cable,M.gun,x,0,0,7.4,4.8,'x','lever',6)
 mark('lever',crank,0,9,43);mark('speeder',body,10,100,0)
 mark('weights',cage,22,86,0);mark('valve',plunger,0,38,6)
 mark('drain',body,-27,26,0);mark('gallery',body,28,39,0)
 return {gov,pose(s,v,opt,view,spin){
   const installed=view==='system'
   gov.visible=installed||view==='governor'||view==='pump'
   if(!gov.visible)return
   gov.position.set(...(installed?pad:[0,0,0]));gov.rotation.x=installed?-pi/2:0
   body.visible=view!=='pump';solid.visible=installed&&opt.intact;section.visible=!solid.visible
   gearsPose(s,v,view,opt)
   const {tipAngle,lift,selection,seat}=governorLink(s,v)
   plunger.position.y=lift;top.position.y=seat
   spring.position.y=80.64+lift;spring.scale.y=(seat-82.15-lift)/39
   input.rotation.y=governorTurn(s.rotation)
   cage.rotation.y=view==='governor'&&opt.spin?governorTurn(spin):0
   for(const [w,sign] of weights)w.rotation.z=-sign*tipAngle
   crank.rotation.y=selection*.61
   clevis.position.set(46*Math.sin(crank.rotation.y),140,46*Math.cos(crank.rotation.y))
   const run=Math.hypot(65+clevis.position.x,39-clevis.position.z)
   extension.scale.y=(run-27)/54;extension.position.x=-31-(run-27)/2
   clevis.rotation.y=Math.atan2(39-clevis.position.z,65+clevis.position.x)
 }}
}
