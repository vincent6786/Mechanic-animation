import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export const V=(...v)=>new T.Vector3(...v), pi=Math.PI,tau=2*pi
const Y=V(0,1,0)
export function install(g,o,x=0,y=0,z=0,key){
 g.add(o);o.position.set(x,y,z)
 if(key){o.userData.part=key;o.name=key}
 return o
}
export function group(g,...args){return install(g,new T.Group(),...args)}
export function mesh(g,geo,m,...args){return install(g,new T.Mesh(geo,m),...args)}
export function box(g,m,x,y,z,w,h,d,key,r=1){
 return mesh(g,new RoundedBoxGeometry(w,h,d,2,Math.min(r,w*.45,h*.45,d*.45)),m,x,y,z,key)
}
export function ball(g,m,x,y,z,r,key){
 return mesh(g,new T.SphereGeometry(r,20,14),m,x,y,z,key)
}
function axis(o,dir){
 if(dir==='x')o.rotation.z=-pi/2
 if(dir==='z')o.rotation.x=pi/2
 if(dir==='-z')o.rotation.x=-pi/2
 if(dir==='-y')o.rotation.x=pi
 if(dir==='-x')o.rotation.z=pi/2
 return o
}
export function cyl(g,m,x,y,z,r,len,dir='x',key,n=48){
 return axis(mesh(g,new T.CylinderGeometry(r,r,len,n),m,x,y,z,key),dir)
}
export function ring(g,m,x,y,z,r,t,dir='x',key,n=56){
 const geo=new T.TorusGeometry(r,t,9,n);geo.rotateX(pi/2)
 return axis(mesh(g,geo,m,x,y,z,key),dir)
}
export function rod(g,m,a,b,r,key,n=12){
 const v=V(...b).sub(V(...a)),mid=V(...a).addScaledVector(v,.5)
 const o=cyl(g,m,...mid.toArray(),r,v.length(),'y',key,n)
 o.quaternion.setFromUnitVectors(Y,v.normalize());return o
}
export function pipe(g,m,points,r,key,n=36){
 const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)))
 return mesh(g,new T.TubeGeometry(curve,n,r,9,false),m,0,0,0,key)
}
export function coil(g,m,r,wire,len,n,dir,key,closed=true){
 const pts=[],steps=Math.ceil(22*n)
 for(let i=0;i<=steps;i++){
   const t=i/steps,a=t*tau*n
   const u=closed?Math.max(0,Math.min(1,(t-.055)/.89)):t
   pts.push(V(r*Math.sin(a),u*len,r*Math.cos(a)))
 }
 const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts),steps,wire,10,false)
 return axis(mesh(g,geo,m,0,0,0,key),dir)
}
// Revolve a closed axial section. Keep crisp normals at tool shoulders,
// smoothly varying normals around the axis, and capped cut surfaces.
export function turn(g,m,profile,dir='x',key,cut=null,n=64){
 const parent=axis(group(g,0,0,0,key),dir)
 const [start,end,edge]=cut||[0,tau,null]
 const pos=[],uv=[],idx=[]
 const push=(r,h,a,u,v)=>{pos.push(r*Math.sin(a),h,r*Math.cos(a));uv.push(u,v)}
 for(let j=0;j<profile.length;j++){
   const [a,r]=profile[j],[b,s]=profile[(j+1)%profile.length]
   const base=pos.length/3
   for(let i=0;i<=n;i++){
     const angle=start+(end-start)*i/n
     push(r,a,angle,i/n*2.4,a*.04+r*.08);push(s,b,angle,i/n*2.4,b*.04+s*.08)
     const k=base+i*2
     if(i<n)idx.push(k,k+2,k+1,k+1,k+2,k+3)
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 // Weld the seam of a full revolution.
 if(!cut){
   const nor=geo.attributes.normal
   for(let i=0;i<nor.count;i+=2*n+2)for(let j=i;j<i+2;j++){
     const opposite=j+2*n
     const avg=V().fromBufferAttribute(nor,j).add(V().fromBufferAttribute(nor,opposite)).normalize()
     for(const q of [j,opposite])nor.setXYZ(q,avg.x,avg.y,avg.z)
   }
 }
 mesh(parent,geo,m)
 if(edge){
   const shape=new T.Shape(profile.map(([h,r])=>new T.Vector2(r,h)))
   for(const a of [start,end]){
     const face=new T.ShapeGeometry(shape)
     const t=face.attributes.uv
     for(let j=0;j<t.count;j++)t.setXY(j,t.getX(j)/38,t.getY(j)/38)
     face.rotateY(a-pi/2);mesh(parent,face,edge)
   }
 }
 return parent
}
export function sleeve(g,m,a,b,ro,ri,dir='x',key,cut=null,c=.5,n=64){
 c=Math.min(c,(ro-ri)*.38,(b-a)*.32)
 return turn(g,m,[[a,ro-c],[a+c,ro],[b-c,ro],[b,ro-c],[b,ri+c],[b-c,ri],[a+c,ri],[a,ri+c]],dir,key,cut,n)
}
export function bolt(g,M,x,y,z,r,dir='x',key,type='hex'){
 const root=axis(group(g,x,y,z,key),dir)
 cyl(root,M.rubber,0,0,0,r*1.36,r*.11,'y',null,20)
 cyl(root,M.steel,0,r*.15,0,r*1.28,r*.23,'y',null,24)
 if(type==='cross'){
   cyl(root,M.nickel,0,r*.39,0,r,r*.32,'y',null,20)
   for(const a of [0,pi/2])box(root,M.dark,0,r*.56,0,1.22*r,.04*r,.24*r,null,.04).rotation.y=a
 }else{
   const sides=type==='socket'?24:6
   const head=mesh(root,new T.CylinderGeometry(.94*r,r,.84*r,sides),M.nickel,0,.66*r,0)
   head.rotation.y=pi/6
   if(type==='socket')cyl(root,M.rubber,0,1.082*r,0,r*.52,.02*r,'y',null,6)
   else if(type==='stud'){
     cyl(root,M.dark,0,1.1*r,0,r*.65,r*.15,'y',null,16)
     cyl(root,M.steel,0,1.32*r,0,r*.55,r*.46,'y',null,16)
     for(let i=0;i<3;i++)ring(root,M.nickel,0,(1.1+i*.18)*r,0,r*.55,r*.04,'y',null,16)
   }
 }
 return root
}
function canvas(size,draw){
 const el=document.createElement('canvas');el.width=el.height=size
 const c=el.getContext('2d');draw(c,size)
 const t=new T.CanvasTexture(el);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 return t
}
export function materials(){
 let seed=943
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const grain=brush=>canvas(256,(c,s)=>{
   const d=c.createImageData(s,s)
   for(let y=0;y<s;y++){
     const base=brush?149+rnd()*85:175
     for(let x=0;x<s;x++){
       const k=(y*s+x)*4,l=base+(rnd()-.5)*(brush?30:133)
       d.data[k]=d.data[k+1]=d.data[k+2]=l;d.data[k+3]=255
     }
   }
   c.putImageData(d,0,0)
 })
 const cut=canvas(128,(c,s)=>{
   c.fillStyle='#efefef';c.fillRect(0,0,s,s)
   c.strokeStyle='#989898';c.lineWidth=2
   for(let i=-s;i<s;i+=14){c.beginPath();c.moveTo(i,0);c.lineTo(i+s,s);c.stroke()}
 })
 const lathe=grain(true),cast=grain(false)
 function mat(color,metalness=.7,roughness=.37,roughnessMap=null,bumpScale=0){
   return new T.MeshStandardMaterial({color,metalness,roughness,roughnessMap,
     bumpMap:bumpScale?roughnessMap:null,bumpScale,side:T.DoubleSide})
 }
 const M={
   silver:mat(0xb9c5d1,.78,.39,lathe,.022), nickel:mat(0xdbe1e5,.85,.30,lathe,.013),
   steel:mat(0x748499,.83,.44,lathe,.015),gun:mat(0x3a4b5b,.74,.38,lathe),
   dark:mat(0x162632,.62,.45),rubber:mat(0x121821,.16,.64,cast),
   casting:mat(0x687886,.59,.7,cast,.115),case:mat(0x3a535f,.52,.66,cast,.09),
   gold:mat(0xd89b42,.75,.41,lathe,.018),brass:mat(0xf0c476,.77,.31,lathe),
   copper:mat(0xb4693a,.72,.39,lathe), black:mat(0x202630,.24,.42,cast,.002),
   green:mat(0x29b59c,.5,.35,lathe), enamel:mat(0xeff4f5,.18,.23),
   // Fleet aircraft: polished spinner, silver blade fronts, matt black backs.
   polish:mat(0xeef1f3,.86,.2), satin:mat(0xa9afb4,.42,.36),
   blue:mat(0x2266bd,.4,.3),red:mat(0xd7442e,.33,.29),
   cut:mat(0xbecbd1,.58,.44),bronzeCut:mat(0xf2b25c,.55,.34),
   cutCase:mat(0x546e79,.39,.62),cutSteel:mat(0x8b9bae,.67,.35),
   polymer:mat(0xe2b576,.13,.48,cast,.003),shim:mat(0x466da0,.25,.56),
   oil:mat(0xf1991d,.17,.21),white:mat(0xf4f7fa,.13,.33),
   ink:mat(0x132436,.27,.32),rim:mat(0x243545,.66,.46,cast,.08),
 }
 M.cut.map=M.bronzeCut.map=M.cutCase.map=M.cutSteel.map=cut
 return M
}
export function badge(g,words,w,h,x,y,z,ink='#e7ecee',bg='#142128',key){
 const t=canvas(512,(c,s)=>{
   c.fillStyle=bg;c.fillRect(0,0,s,s);c.fillStyle=c.strokeStyle=ink
   c.lineWidth=3;c.strokeRect(9,9,s-18,s-18)
   c.scale(1,w/h);c.textAlign='center';c.textBaseline='middle'
   c.font='bold '+Math.min(340*h/w,720/words.length)+'px monospace'
   c.fillText(words,256,264*h/w)
 })
 t.colorSpace=T.SRGBColorSpace
 const m=new T.MeshStandardMaterial({map:t,roughness:.47,metalness:.28})
 return mesh(g,new T.PlaneGeometry(w,h),m,x,y,z,key)
}
