import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { descriptions } from './parts.js';
import { track, base, clamp, limit } from './physics.js';

// Right-handed aircraft frame. +X starboard, +Y up, -Z forward. Build in millimetres.
// AMM 06-00-00 normal-load reference stations and 32-10/-20/-40 assembly order.
// Other dimensions, elastic deflections and exposed sections are illustrative.
const V=(...p)=>new T.Vector3(...p),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),A=[X,Y,Z],pi=Math.PI,TAU=pi*2;
const palette={
 Alloy:[0xc7d2dd,.72,.32],Bright:[0xf3f9ff,.85,.21],Steel:[0x667992,.72,.32],Paint:[0xe4ebf0,.16,.31],
 Bronze:[0xda9b57,.67,.31],Gold:[0xf5c375,.63,.26],Tread:[0x212b38,.04,.74],Wall:[0x182230,.02,.61],
 Dark:[0x0b111b,.08,.64],Grip:[0x485566,.01,.8],Slate:[0x344965,.48,.48],Aqua:[0x32c4b4,.44,.34],
 Navy:[0x174d89,.26,.35],Line:[0x47abe8,.4,.34],Red:[0xed6247,.24,.36],Amber:[0xffaf55,.23,.32],
 Disc:[0x99a8b9,.86,.32],Lining:[0x634633,.2,.64],Rubber:[0x303948,.04,.64],Blue:[0x3e83c1,.4,.3],
};
function group(parent,name,p=[0,0,0]){
 const o=new T.Group();o.position.set(...p);o.name=name;parent?.add(o);return o;
}
const safe=s=>s.replace(/[^a-zA-Z0-9_]/g,'_');
function builder(){
 const mats={},geo=new Map(),ids={},parts=[],shifts=[],anchors={};
 for(const [name,[color,metalness,roughness]] of Object.entries(palette))
   mats[name]=new T.MeshStandardMaterial({name,color,metalness,roughness,side:T.DoubleSide});
 const use=(k,fn)=>{if(!geo.has(k))geo.set(k,fn());return geo.get(k)};
 function part(parent,key,p=[0,0,0],dx=[0,0,0],alias){
   const entry=descriptions[key];if(!entry)throw Error(key);
   const id=(ids[key]=(ids[key]||0)+1);
   const a=group(parent,safe(key)+'_'+id,p);
   a.userData={part:key,role:entry[0],detail:entry[1]};
   anchors[alias||key]??=a;
   parts.push(a);
   if(dx.some(x=>x))shifts.push([a,a.position.clone(),V(...dx)]);
   return a;
 }
 function put(a,g,m,c,axis=1){
   const o=new T.Mesh(g,mats[m]);o.name=a.name+'_'+m+'_'+a.children.length;
   o.position.set(...c);if(axis!==1)o.quaternion.setFromUnitVectors(Y,typeof axis==='number'?A[axis]:axis);
   a.add(o);return o;
 }
 function box(a,c,size,m,r=0){
   return put(a,use('box'+[...size,r],()=>r?new RoundedBoxGeometry(...size,2,r):new T.BoxGeometry(...size)),m,c);
 }
 function lathe(a,c,axis,points,m,n=64,arc=TAU){
   return put(a,use('lathe'+JSON.stringify([points,n,arc]),()=>new T.LatheGeometry(points.map(([s,r])=>new T.Vector2(r,s)),n,0,arc)),m,c,axis);
 }
 function tube(a,c,axis,r,h,m,hole=0,n=32){
   const b=Math.min(1.4,h*.18,(r-hole)*.14),l=h/2;
   if(!hole)return put(a,use('cyl'+[r,h,n],()=>new T.CylinderGeometry(r,r,h,n)),m,c,axis);
   return lathe(a,c,axis,[[-l,hole],[-l,r-b],[-l+b,r],[l-b,r],[l,r-b],[l,hole],[-l,hole]],m,n)
 }
 function ring(a,c,axis,r,w,m,n=48){
   const g=use('ring'+[r,w,n],()=>new T.TorusGeometry(r,w,8,n).rotateX(pi/2));return put(a,g,m,c,axis);
 }
 function bar(a,p,q,r,m,n=20){
   const v=V(...q).sub(V(...p));return tube(a,V(...p).addScaledVector(v,.5).toArray(),v.clone().normalize(),r,v.length(),m,0,n);
 }
 function hose(a,pts,r,m){
   return put(a,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),32,r,9,false),m,[0,0,0]);
 }
 function bolt(a,p,axis,r,sign=1,m='Bright'){
   const at=t=>V(...p).addScaledVector(A[axis],t*sign).toArray();
   tube(a,at(.09*r),axis,1.24*r,.18*r,'Steel',0,20);
   tube(a,at(.54*r),axis,r,.8*r,m,0,6);
   tube(a,at(.95*r),axis,.42*r,.05*r,'Slate',0,6);
 }
 // Merge stationary details within a part. Sliding components retain independent transforms.
 function finish(){
  for(const a of parts){
    const bins=new Map();
    for(const o of [...a.children]){
      if(!o.isMesh||o.morphTargetInfluences)continue;
      const k=o.material.name;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o);
    }
    for(const [key,set] of bins){
      if(set.length<2)continue;
      const chunks=set.map(o=>{
        o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
        g.applyMatrix4(o.matrix);a.remove(o);return g;
      });
      put(a,mergeGeometries(chunks),key,[0,0,0]);for(const g of chunks)g.dispose();
    }
  }
 }
 return {parts,anchors,shifts,mats,part,box,lathe,tube,ring,bar,hose,bolt,put,finish};
}

function fairing(b,parent,nose){
 const a=b.part(parent,'fairing');
 const stations=[[-256,.02,77],[-244,.34,78],[-216,.61,84],[-148,.89,92],[-62,1,95],[34,1,89],[142,.91,70],[238,.75,52],[354,.53,32],[456,.28,25],[510,.06,17],[514,.015,16]];
 const strips=[[-2.12,-.43,'Paint'],[-.43,-.28,'Navy'],[-.28,-.215,'Line'],[-.215,.215,'Paint'],[.215,.28,'Line'],[.28,.43,'Navy'],[.43,2.12,'Paint']];
 for(let [start,end,mat] of strips){
  const p=[],idx=[],n=14;
  for(const [z,w,y] of stations)for(let k=0;k<=n;k++){
   const f=start+(end-start)*k/n;p.push(139*w*Math.sin(f),y+167*w*Math.cos(f),z);
   if(k&&z!==stations[0][0]){const i=p.length/3-1;idx.push(i-n-2,i-1,i,i-n-2,i,i-n-1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
  b.put(a,g,mat,[0,0,0]);
 }
 if(nose)a.scale.set(.87,.82,.83);
 return a;
}
function wheel(b,parent,k){
 const {part,ring,tube,bolt,bar,lathe}=b,nose=k===2,q=nose?.81:1;
 const spin=group(parent,'Rolling_'+k);spin.scale.setScalar(q);
 const tyre=part(spin,'tyre',[0,0,0],[0,0,0],nose?'frontTyre':'tyre');
 // Grooved tread, rounded shoulders, rim beads and one visible circumferential slip mark.
 const profile=[[-52,85],[-62,91],[-71,113],[-77,142],[-75,166],[-68,185],[-56,198],[-43,202]];
 for(const x of [-32,-10,10,32])profile.push([x-4,204],[x-3,201],[x-2,196],[x+2,196],[x+3,201],[x+4,204]);
 profile.push([43,202],[56,198],[68,185],[75,166],[77,142],[71,113],[62,91],[52,85],[46,85],[55,111],[64,142],[60,171],[50,182],[36,188],[-36,188],[-50,182],[-60,171],[-64,142],[-55,111],[-46,85],[-52,85]);
 lathe(tyre,[0,0,0],0,profile,'Tread',96);
 for(let x of [-32,-10,10,32])tube(tyre,[x,0,0],0,196.5,4,'Dark',193,80);
 const stripe=part(tyre,'marks');
 for(let f of [-1,1]){
  for(const [x,r,w] of [[75,162,1.3],[76.7,144,.9],[70,112,1.45],[73,122,1.1],[62,97,1.2],[66,101,1]])
   ring(tyre,[f*x,0,0],0,r,w,'Wall',72);
  for(let j=0;j<32;j++){
   const t=j*TAU/32;
   bar(tyre,[76*f,132*Math.cos(t),132*Math.sin(t)],[76*f,137*Math.cos(t),137*Math.sin(t)],.9,'Grip',6)
  }
  bar(stripe,[61*f,93,0],[73*f,120,0],3,'Red')
 }
 const inner=part(spin,'inner',[0,0,0],[0,0,0]);
 const innerGeom=new T.TorusGeometry(139,44,20,64).rotateY(pi/2).scale(1.32,1,1);
 b.put(inner,innerGeom,'Grip',[0,0,0]);
 const halves=[],rings=[];
 for(const f of [-1,1]){
   const half=part(spin,'rim',[0,0,0],[142*f,0,0],f>0?'rim':'rimIn');
   const pts=[[0,27],[0,76],[42,76],[47,80],[49,92],[55,94],[58,93],[57,82],[52,73],[47,70],[23,65],[18,58],[16,39],[20,33],[48,33],[49,27],[0,27]];
   lathe(half,[0,0,0],0,pts.map(([x,r])=>[x*f,r]),'Alloy',72);
   ring(half,[f*56,0,0],0,91,1.7,'Bright');
   bar(half,[f*56,92,0],[f*56,80,0],3,'Red');
   for(let j=0;j<6;j++){
    let t=TAU*j/6;
    const rib=b.box(half,[f*20,49*Math.cos(t),49*Math.sin(t)],[9,34,6],'Alloy',2);rib.rotation.x=t;
   }
   if(f>0){
    const stem=part(half,'valve',[31,0,-57]);
    tube(stem,[0,0,0],0,5,32,'Bronze');tube(stem,[15,0,0],0,6.5,12,'Dark');ring(stem,[8,0,0],0,6,1,'Gold');
   }
   const race=part(parent,'bearing',[0,0,0],[f*222*q,0,0],f>0?'bearing':'bearingIn');race.scale.setScalar(q);
   tube(race,[f*35,0,0],0,26.8,21,'Steel',23,44);
   tube(race,[f*35,0,0],0,17,21,'Bright',13,44);
   const cage=part(race,'rollers');
   for(let j=0;j<16;j++){
    const t=TAU*j/16;
    bar(cage,[f*27,19*Math.cos(t),19*Math.sin(t)],[f*43,21*Math.cos(t),21*Math.sin(t)],3,'Gold',10);
   }
   const seal=part(parent,'seal',[0,0,0],[f*274*q,0,0],f>0?'seal':'sealIn');seal.scale.setScalar(q);
   tube(seal,[f*48,0,0],0,26,5,'Dark',13);ring(seal,[f*51,0,0],0,24,1.6,'Bright');
   rings.push(cage);halves.push(half)
 }
 const tie=part(spin,'ties',[0,0,0],[323,0,0]);
 for(let j=0;j<3;j++){
  const t=TAU*j/3, y=48*Math.cos(t),z=48*Math.sin(t);
  tube(tie,[nose?0:-29,y,z],0,5,nose?57:121,'Steel');bolt(tie,[25,y,z],0,10);
  bolt(tie,[nose?-24:-86,y,z],0,9,-1,'Gold');
 }
 const shell=fairing(b,parent,nose);
 return {spin,tyre,inner,stripe,rings,shell,halves};
}
function brake(b,parent){
 const {part,tube,box,bolt,bar,ring}=b;
 const axle=part(parent,'axle',[0,0,0],[-64,0,0]);
 tube(axle,[-36,0,0],0,12.9,223,'Bright');tube(axle,[-100,0,0],0,24,64,'Steel',13);tube(axle,[-126,0,0],0,58,12,'Alloy',20);
 const nut=part(parent,'nut',[0,0,0],[357,0,0]);
 tube(nut,[66,0,0],0,24,18,'Steel',13,6);ring(nut,[57,0,0],0,22,2,'Bright');bar(nut,[77,-13,0],[77,14,0],1.9,'Gold');
 const plate=part(parent,'torque',[0,0,0],[-150,0,0]);
 tube(plate,[-137,0,0],0,63,10,'Steel',23);
 box(plate,[-137,0,52],[12,83,99],'Steel',8);
 const mount=part(parent,'mountPlate',[0,0,0],[-202,0,0]);
 box(mount,[-146,0,0],[6,124,199],'Alloy',5);
 for(const f of [-1,1])for(const z of [-78,78])bolt(mount,[-150,42*f,z],0,7,-1);
 const hardware=part(parent,'axleBolts',[0,0,0],[-252,0,0]);
 for(let i=0;i<6;i++){
  const a=TAU*i/6,y=45*Math.cos(a),z=45*Math.sin(a);
  tube(hardware,[-150,y,z],0,5,72,'Alloy');bolt(hardware,[-119,y,z],0,8,1);bolt(hardware,[-178,y,z],0,9,-1,'Gold')
 }
 const disc=part(parent,'disc',[0,0,0],[54,0,0]);
 tube(disc,[-91,0,0],0,112,8,'Disc',68,88);
 for(const r of [73,82,88,92,98,102,107,110])ring(disc,[-95,0,0],0,r,.35,'Steel',68)
 tube(disc,[-84,0,0],0,78,12,'Steel',34,60);
 tube(disc,[-49,0,0],0,40,57,'Disc',34,60);
 for(let i=0;i<3;i++){let a=i*TAU/3;bolt(disc,[-90,48*Math.cos(a),48*Math.sin(a)],0,8,-1)}
 const carrier=group(parent,'Sliding_caliper');
 const body=part(carrier,'caliper',[0,0,0],[-85,0,70]);
 box(body,[-130,0,102],[38,95,51],'Aqua',9);tube(body,[-151,0,93],0,28,13,'Aqua',0,40);
 ring(body,[-158,0,93],0,21,2,'Alloy');
 for(const y of [-35,35]){
  tube(body,[-112,y,124],0,7,72,'Bright');bolt(body,[-151,y,124],0,8,-1);
  tube(body,[-141,y,74],0,9,40,'Bright');
 }
 const fitting=part(body,'fitting',[-131,46,103]);
 tube(fitting,[0,2,0],1,7,14,'Bronze',0,6);tube(fitting,[0,-102,0],1,5,15,'Gold',0,6);
 const piston=part(carrier,'piston',[-116,0,91],[-40,0,42]);
 tube(piston,[0,0,0],0,22,17,'Bright');ring(piston,[-3,0,0],0,21,2,'Dark');
 const pad=part(carrier,'pad',[-105,0,95],[0,0,52]);
 const back=part(carrier,'back',[-80,0,95],[149,0,52]);
 for(const [a,f] of [[pad,1],[back,-1]]){
  box(a,[0,0,0],[5,74,37],'Alloy',2);box(a,[3*f,0,-3],[3,67,30],'Lining',1);
 }
 box(back,[2,0,27],[6,86,17],'Steel',2);
 return {disc,carrier,piston,pad,back,axle,plate,hardware,mount,nut};
}

function mainGear(b,parent,k){
 const {part,box,tube,bolt,bar}=b;
 const g=group(parent,k?'Right_main':'Left_main',[0,0,2890]);
 g.scale.x=k?1:-1;
 const block=part(g,'block',[146,687,-110],[0,155,0]);
 box(block,[-46,0,0],[12,137,211],'Slate',4);
 box(block,[0,0,0],[76,92,99],'Alloy',8);
 for(let y of [-23,23])for(let z of [-32,32])bolt(block,[38,y,z],0,8)
 const inner=part(g,'innerBolt',[146,603,-110],[0,68,0]);
 tube(inner,[0,17,0],1,11,245,'Bright');bolt(inner,[0,133,0],1,19)
 const washers=part(g,'washers',[146,620,-110],[0,72,0]);
 for(let i=0;i<5;i++)tube(washers,[0,i*4,0],1,26,3.7,i%2?'Steel':'Bronze',12);
 const castle=part(g,'castle',[146,566,-110],[0,-114,0]);
 for(const [dy,r] of [[11,25],[4,23],[-3,22]])tube(castle,[0,dy,0],1,r,7,'Steel',11);
 tube(castle,[0,-19,0],1,20,22,'Gold',11,6);
 for(let a=0;a<6;a++)box(castle,[15*Math.cos(a*pi/3),-33,15*Math.sin(a*pi/3)],[9,10,9],'Gold',1);
 bar(castle,[0,-37,-30],[0,-37,29],1.7,'Bright');
 const rib=part(g,'rib',[461,664,-91],[0,118,0]);
 box(rib,[0,44,0],[36,94,276],'Slate',9);
 for(let f of [-1,1]){box(rib,[0,4,112*f],[75,113,47],'Steel',9);bolt(rib,[0,66,112*f],1,15)}
 const ins=part(g,'insert',[461,608,-91],[0,34,0]);
 box(ins,[0,4,0],[78,19,175],'Paint',3);box(ins,[0,-52,0],[72,9,178],'Rubber',2);
 const ret=part(g,'retainer',[461,540,-91],[0,-93,0]);
 box(ret,[0,0,0],[76,24,267],'Alloy',4);
 for(let f of [-1,1]){tube(ret,[0,82,f*110],1,8,210,'Bright');bolt(ret,[0,-13,f*110],1,13,-1,'Gold')}
 const lg=part(g,'spring');
 // A changing curvature, with its neutral section retained between the mounts.
 const points=[[83,601,-110],[146,601,-110],[320,597,-107],[461,581,-91],[575,558,-72],
  [739,503,-53],[987,407,-25],[1220,303,-7],[1306,249,0],[1321,205,0],[1321,150,0]];
 const curve=new T.CatmullRomCurve3(points.map(p=>V(...p))),verts=[],loaded=[],indices=[],count=66;
 for(let i=0;i<=count;i++){
  const p=curve.getPointAt(i/count),v=curve.getTangentAt(i/count),u=clamp((p.x-461)/860);
  const lift=61*u*u*(2-u);
  for(let j=0;j<8;j++){
   const [a,c]=[[-1,-.94],[-.79,-1],[.79,-1],[1,-.94],[1,.94],[.79,1],[-.79,1],[-1,.94]][j];
   const sample=[p.x-v.y*a*14,p.y+v.x*a*14,p.z+c*(75-22*u)];
   verts.push(...sample);loaded.push(0,lift,0);
   if(i){const ix=8*i+j,next=8*i+(j+1)%8;indices.push(ix-8,next-8,next,ix-8,next,ix)}
  }
 }
 const leafGeo=new T.BufferGeometry();
 leafGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));leafGeo.setIndex(indices);leafGeo.computeVertexNormals();
 leafGeo.morphTargetsRelative=true;leafGeo.morphAttributes.position=[new T.Float32BufferAttribute(loaded,3)];
 const leaf=b.put(lg,leafGeo,'Paint',[0,-.55*61,0]);leaf.position.y=0;
 // The design spline already represents the normal static shape.
 for(let i=1;i<verts.length;i+=3)leafGeo.attributes.position.array[i]-=.55*loaded[i];
 leafGeo.computeVertexNormals();leafGeo.computeBoundingSphere();
 const line=part(g,'line');
 const pipe=b.hose(line,[[446,594,0],[573,559,8],[794,480,27],[1058,375,42],[1250,283,72],[1315,261,92],[1354,264,103]],4.3,'Red');
 const cable=pipe.geometry,disp=[];
 for(let i=0;i<cable.attributes.position.count;i++){
   let u=clamp((cable.attributes.position.getX(i)-461)/860);
   let lift=61*u*u*(2-u);disp.push(0,lift,0);
   cable.attributes.position.array[i*3+1]-=.55*lift;
 }
 cable.morphTargetsRelative=true;cable.morphAttributes.position=[new T.Float32BufferAttribute(disp,3)];pipe.updateMorphTargets();
 const end=group(g,'Main_station_'+k,[track*500,205,0]);
 const wheelKit=wheel(b,end,k),brakeKit=brake(b,end);
 return {g,end,leaf,pipe,wheelKit,brakeKit,lg};
}
function noseGear(b,parent){
 const {part,box,tube,ring,bar,bolt}=b;
 const z=2890-base*1000;
 const g=group(parent,'Nose_gear');
 const pins=part(g,'journal',[0,756,z+606]);
 tube(pins,[0,0,0],0,31,293,'Steel',16);
 for(const f of [-1,1]){
   box(pins,[155*f,16,0],[18,123,142],'Slate',9);
   tube(pins,[143*f,0,0],0,37,22,'Alloy',16);
   tube(pins,[163*f,0,0],0,29,14,'Bronze',16);bolt(pins,[173*f,0,0],0,17,f);
   for(let j of [-1,1])bolt(pins,[164*f,51,j*51],0,8,f);
 }
 const strut=group(g,'Pitch_journal',pins.position.toArray());
 const leg=part(strut,'tube'); const v=[0,-381,-716];
 bar(leg,[0,0,0],v,36,'Paint',36);
 for(let t of [.065,.44,.86,.93]){
   let a=V(...v).multiplyScalar(t);
   bar(leg,a.toArray(),a.addScaledVector(V(...v),.012).toArray(),38,'Steel',32)
 }
 const mount=part(strut,'bracket',[0,-173,-316]);
 for(const f of [-1,1]){
   box(mount,[31*f,13,0],[9,81,75],'Paint',5);
   bar(mount,[30*f,39,16],[17*f,79,177],9,'Alloy');
 }
 tube(mount,[0,38,0],0,14,106,'Bright');bolt(mount,[53,38,0],0,15);bolt(mount,[-53,38,0],0,15,-1);
 const stack=group(g,'Elastomer_pack');
 const upper=V(0,897,z+288);
 const eye=part(stack,'eye',[0,0,0],[0,125,0]);
 tube(eye,[0,0,0],0,20,28,'Alloy',9);
 tube(eye,[0,0,0],0,11,33,'Bronze',7);
 tube(eye,[0,-30,0],1,10,34,'Bright');tube(eye,[0,-33,0],1,17,12,'Gold',9,6);
 const top=part(stack,'cap',[0,-44,0],[0,73,0]);
 tube(top,[0,0,0],1,47,10,'Alloy',9);ring(top,[0,1,0],1,46,1.7,'Bright');
 const shaft=part(stack,'core',[0,-174,0]);
 tube(shaft,[0,0,0],1,9,261,'Steel',5);for(let i of [-112,113])tube(shaft,[0,i,0],0,3,29,'Gold')
 const pucks=[],discs=[];
 for(let i=0;i<5;i++){
  let a=part(stack,'element',[0,0,0]),p=part(stack,'spacer',[0,0,0]);
  tube(a,[0,0,0],1,43,35,'Rubber',10,48);
  for(let y of [-14,14])ring(a,[0,y,0],1,42.5,1.2,'Dark');
  tube(p,[0,0,0],1,48,4.4,'Alloy',10,44);
  ring(p,[0,0,0],1,47,.9,'Bright');pucks.push(a);discs.push(p);
 }
 const low=part(stack,'trunnion');
 tube(low,[0,17,0],1,44,11,'Alloy',12);tube(low,[0,0,0],0,15,54,'Steel',8);
 tube(low,[0,0,0],0,10,55,'Gold',7);
 const snub=part(stack,'snubber');
 tube(snub,[0,-32,0],1,22,24,'Rubber',8);for(let y of [-18,-46])tube(snub,[0,y,0],1,25,4,'Alloy',8);
 tube(snub,[0,-54,0],1,15,13,'Gold',8,6);tube(snub,[0,-34,0],1,7,70,'Steel');
 const frame=part(g,'frame',upper.toArray());
 for(let f of [-1,1]){
  bar(frame,[f*32,0,0],[f*211,42,254],13,'Slate');
  box(frame,[f*19,8,0],[8,56,44],'Alloy',4);bolt(frame,[24*f,0,0],0,12,f);
 }
 const post=part(strut,'post',v);
 tube(post,[0,0,0],1,34,103,'Paint',14);
 tube(post,[0,-53,0],1,38,12,'Steel',12);
 tube(post,[0,6,0],1,14,146,'Bright');
 const swivel=group(strut,'Caster_axis',v);
 const fork=part(swivel,'fork');
 // Its crown stays clear of the tyre
 tube(fork,[0,-64.5,-6],1,26,11,'Alloy',14);
 bar(fork,[-87,-66,-8],[87,-66,-8],16,'Alloy');
 for(let f of [-1,1]){
  const x=f*85;
  for(let [a,h] of [[[x,-74,-12],[x,-209,110]],[[x,-107,-30],[x,-209,110]],[[x,-74,-12],[x,-107,-30]]])bar(fork,a,h,10,'Alloy');
  bar(fork,[x,-87,-21],[x,-129,47],9,'Bright');
  bar(fork,[x,-129,47],[x,-209,110],9,'Bright');
  tube(fork,[x,-209,110],0,21,24,'Alloy',10);
 }
 const stop=part(strut,'stops',v);
 for(let f of [-1,1])box(stop,[f*27,-63,-38],[13,33,14],'Bronze',3)
 box(fork,[0,-72,-39],[10,21,13],'Amber',2);
 const friction=part(strut,'friction',v);
 for(let i of [0,1,2])tube(friction,[0,55+4*i,0],1,25,3,'Steel',12);
 tube(friction,[0,75,0],1,20,14,'Gold',10,6);bar(friction,[0,83,-21],[0,83,21],1.5,'Bright');
 const end=group(swivel,'Nose_station',[0,-209,110]);
 const hub=part(end,'frontAxle');
 tube(hub,[0,0,0],0,10.5,202,'Steel');for(let f of [-1,1])bolt(hub,[97*f,0,0],0,15,f);
 const kit=wheel(b,end,2);
 return {g,pins,strut,stack,pucks,discs,low,snub,upper,swivel,end,kit,leg,frame,mount,post};
}
export function gearModel(){
 const b=builder(),root=group(null,'DA40_landing_gear');
 root.scale.setScalar(.001);
 const mains=[0,1].map(i=>mainGear(b,root,i));
 const nose=noseGear(b,root);
 const wheels=[...mains.map(m=>m.wheelKit),nose.kit];
 b.finish();
 const tags={};
 for(const o of b.parts)(tags[o.userData.part]??=[]).push(o);
 function pose(s,v='overview',e=0,fair=false){
  const all=v==='overview'||v==='taxi';
  const pack=v==='pack', main=v==='main',wView=v==='wheel',brakeView=v==='brake';
  for(const [o,p,d] of b.shifts){
   const key=o.userData.part;
   const amount=(pack&&['eye','cap'].includes(key))||(main&&['block','innerBolt','washers','castle','insert','rib','retainer'].includes(key))||
    (wView&&['rim','bearing','ties','nut','seal'].includes(key))||(brakeView&&['caliper','piston','pad','back','disc','axleBolts','mountPlate','torque','axle'].includes(key))?e:0;
   o.position.copy(p).addScaledVector(d,amount);
  }
  for(let i=0;i<2;i++){
   let {g,end,leaf,pipe,brakeKit:q,lg}=mains[i];
   g.visible=all||(i===0&&(main||wView||brakeView));
   for(const item of g.children)if(item!==end)item.visible=all||main;
   end.position.y=205+(s.load[i]-.55)*61;
   leaf.morphTargetInfluences[0]=pipe.morphTargetInfluences[0]=s.load[i];
   q.disc.rotation.x=s.angle[i];
   // Enlarged release gaps. Piston advances relative to the moving body.
   for(const o of end.children)if(['seal','bearing'].includes(o.userData.part))o.visible=!brakeView;
   q.carrier.position.x=-s.pressure[i]*2.5;
   q.pad.position.x+=8*s.pressure[i];q.piston.position.x+=8*s.pressure[i];
   q.nut.visible=!brakeView;q.carrier.visible=!wView;q.disc.visible=!wView;
   q.plate.visible=q.mount.visible=q.hardware.visible=!wView;
  }
  for(const [i,w] of wheels.entries()){
    w.spin.rotation.x=s.angle[i];for(const f of w.rings)f.rotation.x=s.angle[i]*.47;
    w.spin.visible=!brakeView;
    w.shell.visible=fair&&!wView&&!brakeView;
    w.tyre.visible=!wView||e<.12;
    w.inner.visible=!wView||e<.5;
    w.stripe.rotation.x=i===0&&s.defect==='creep'?.29:0;
  }
  nose.g.visible=all||v==='nose'||pack;
  const bend=(s.load[2]-.55)*.081;
  nose.strut.rotation.x=bend;nose.swivel.rotation.y=-clamp(s.caster,-limit,limit)*pi/180;
  const lower=V(0,-135,-316).applyAxisAngle(X,bend).add(nose.pins.position);
  const up=nose.upper,span=up.distanceTo(lower),m=(span-71-5*4.4)/5;
  const ext=pack?e:0;
  nose.stack.position.copy(up);nose.stack.quaternion.setFromUnitVectors(Y,up.clone().sub(lower).normalize());
  for(let i=0;i<5;i++){
    const p=nose.pucks[i],d=nose.discs[i];
    p.position.y=-49-i*(m+4.4)-m/2+(2-i)*ext*27;
    p.scale.set(Math.sqrt(35/m),m/35,Math.sqrt(35/m));
    d.position.y=-49-(i+1)*(m+4.4)+2.2+(1.5-i)*ext*27;
  }
  nose.low.position.y=-span-81*ext;nose.snub.position.y=-span-116*ext;
  nose.frame.visible=nose.pins.visible=nose.strut.visible=!pack;
  return {span,bend};
 }
 return {root,mains,nose,wheels,pose,parts:b.parts,tags,anchors:b.anchors};
}
