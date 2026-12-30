import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {clamp} from './model.js'
import {V,group,materials} from './workshop.js'
import {buildProp} from './propulsor.js'
import {buildMount} from './mount.js'
import {buildGovernor} from './regulator.js'
import {galleries} from './circulation.js'

export const names={blade:'Blade',tip:'Tip band',ferrule:'Ferrule',balls:'Bearing balls',block:'Sliding block',pin:'Offset pin',hub:'Hub',cover:'Spinner',bulk:'Backplate',plate:'Front support',piston:'Piston',spring:'Return spring',stop:'Pitch stop',chamber:'Hub oil',shaft:'Crankshaft',lever:'Control arm',speeder:'Speeder spring',weights:'Flyweights',valve:'Pilot valve',pump:'Gear pump',relief:'Relief valve',outlet:'To pilot valve',inlet:'Engine oil',drain:'To sump',gallery:'Hub passage',drive:'Drive gear',idler:'Idler gear',flywheel:'Flywheel',case:'Housing',fork:'Piston fork',coupling:'Shaft bore'}
// Presets always operate on the same meshes. Governor and pump are removed
// from the mount and re-indexed for section views. Camera directions are
// given from the subject toward the observer.
const cameras={
 system:[[-139,13,-19],[.50,.72,-1],829,480],
 prop:[[10,0,0],[1,.07,-.57],1960,1960],
 apart:[[205,0,0],[.59,.21,-1],2060,1810],
 exterior:[[72,0,0],[.58,.29,-1],831,569],
 expanded:[[218,0,0],[.31,.27,-1],1760,857],
 hub:[[-15,7,0],[.265,.18,-1],477,305],
 root:[[0,74,3],[.56,-.68,1],220,151],
 governor:[[1,67,0],[.17,.13,1],285,188],
 pump:[[8,19,0],[0,1,.225],155,112]
}
const labelSets={
 system:[['blade','piston','shaft'],['case','lever','pump']],
 installed:[['blade','hub','flywheel'],['case','lever']],
 prop:[['cover','blade'],['tip']],
 bare:[['blade','hub'],['tip','plate']],
 back:[['blade','bulk'],['tip','hub']],
 apart:[['cover','plate','blade'],['tip','hub','bulk']],
 hub:[['spring','stop','piston'],['ferrule','chamber','coupling']],
 root:[['balls','fork','pin'],['ferrule','block']],
 governor:[['speeder','weights','valve','drain'],['lever','gallery','pump']],
 pump:[['outlet','drive','inlet'],['relief','idler']]
}
const narrow={system:['blade','piston','lever','pump'],root:['balls','ferrule','pin','block'],pump:['drive','idler','inlet','relief'],hub:['spring','piston','chamber','block'],governor:['weights','valve','lever','speeder']}
function studio(renderer,scene){
 const room=new T.Scene();room.background=new T.Color(0x38475b)
 const panel=(dir,w,h,c,power)=>{
   const light=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(power)}))
   light.position.set(...dir);light.lookAt(0,0,0);room.add(light)
 }
 panel([2,7,-3],11,3,0xfff8ea,4.8)
 panel([-6,1,-3],2,9,0xc2dfff,3.8)
 panel([6,2,2],5,11,0xf4fbff,3.2)
 panel([-1,4,6],9,1.9,0xfff6e8,5)
 panel([1,-5,1],13,7,0x88a3c6,.58)
 panel([-1,-1,-7],7,1.2,0xd6eaff,1.9)
 const pm=new T.PMREMGenerator(renderer)
 scene.environment=pm.fromScene(room,.025,.1,30).texture
 for(const o of room.children){o.geometry.dispose();o.material.dispose()}
 pm.dispose();scene.environmentIntensity=.9
 function lamp(x,y,z,c,i){
   const d=new T.DirectionalLight(c,i);d.position.set(x,y,z);scene.add(d);return d
 }
 const key=lamp(500,860,-540,0xffebd3,2.17)
 lamp(-640,350,560,0xd9ebff,1.95);lamp(-440,-340,-280,0x90b2e1,.43)
 key.castShadow=true
 key.shadow.mapSize.set(1536,1536)
 key.shadow.bias=-.00018
 scene.add(key.target)
 return (pos,width)=>{
   const r=width*.62
   key.target.position.copy(pos);key.position.copy(pos).addScaledVector(V(.5,.86,-.54),width*1.85)
   key.shadow.normalBias=.00064*width
   Object.assign(key.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:width,far:width*3.2})
   key.shadow.camera.updateProjectionMatrix();key.shadow.needsUpdate=true
 }
}
export function assembly($,select,drag){
 const canvas=$('model'),stage=$('stage'),camera=new T.OrthographicCamera(-4,4,2,-2,1,12000)
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
 const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
 const soft=!!info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
 renderer.setPixelRatio(soft?1:Math.min(devicePixelRatio,2))
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),lighting=studio(renderer,scene)
 const orbit=new OrbitControls(camera,canvas)
 orbit.enablePan=true;orbit.screenSpacePanning=true;orbit.minZoom=.42;orbit.maxZoom=12;orbit.zoomSpeed=.77
 const anchors={},M=materials()
 function mark(k,g,...a){anchors[k]=group(g,...a)}
 const prop=buildProp(scene,M,mark),mount=buildMount(scene,M,mark),reg=buildGovernor(scene,M,mark)
 const pieces=[]
 scene.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=o.receiveShadow=true
   let p=o
   while(p&&!p.userData.part)p=p.parent
   if(p)pieces.push({o,part:p.userData.part,original:o.material})
 })
 const circuit=galleries(scene,reg.gov)
 const hot=new Map()
 function brighten(m){
   if(!hot.has(m)){
      const c=m.clone()
      if(c.emissive){c.emissive.setHex(0x19b395);c.emissiveIntensity=.62}
      hot.set(m,c)
   }
   return hot.get(m)
 }
 let view='',layout='',width=0,height=0,shown=[],dirty=true,angle=0,previous=0,prevPitch,prevFocus='',direction=0
 const flag=()=>dirty=true;orbit.addEventListener('change',flag)
 let close=false
 const lens=()=>cameras[view==='prop'&&close?(layout==='apart'?'expanded':'exterior'):layout==='apart'?'apart':view]
 function frame(){
   if(!cameras[view])return
   const [pos,dir]=lens(),look=direction>0?[1,0,0]:direction<0?[-1,0,0]:dir
   camera.position.copy(V(...pos)).addScaledVector(V(...look).normalize(),4800)
   camera.up.set(0,1,0);orbit.target.set(...pos);camera.zoom=1
   lighting(orbit.target,lens()[2]);orbit.update();resize();flag()
 }
 function resize(){
   if(!cameras[view])return
   width=stage.clientWidth;height=stage.clientHeight
   if(!width||!height)return
   const a=width/height,[,,fw,fh]=lens()
   const size=Math.max(fh*(height<350?1.22:1.13),fw*(width<630?1.12:1.04)/a)
   camera.top=size/2;camera.bottom=-size/2;camera.right=size*a/2;camera.left=-size*a/2
   camera.updateProjectionMatrix();renderer.setSize(width,height,false);flag()
 }
 new ResizeObserver(resize).observe(stage)
 function labels(k){
   layout=k;shown=[];$('tags').replaceChildren();$('leaders').replaceChildren()
   if(!labelSets[k])return
   labelSets[k].forEach((keys,side)=>keys.forEach(key=>{
     const b=document.createElement('button');b.className='tag';b.textContent=names[key]
     b.onclick=()=>select(key);$('tags').append(b)
     shown.push({k:key,b,side})
   }))
 }
 function setView(v){
   view=v;direction=0;close=false;labels(v)
   if(cameras[v])frame()
 }
 function tags(opt){
   const lines=[],edges=[[],[]],limit=width<520?2:height<335?3:4
   for(let {k,b,side} of shown){
     b.hidden=true
     if(!opt.labels||!anchors[k]||layout==='apart'&&k==='cover'&&!opt.spinner)continue
     const p=anchors[k].getWorldPosition(V()).project(camera)
     const x=(p.x+1)*width/2,y=(1-p.y)*height/2
     if(x<0||x>width||y<0||y>height)continue
     if(width<520&&narrow[layout]&&!narrow[layout].includes(k)&&opt.focus!==k)continue
     const outside=x<width*.24||x>width*.76
     if(outside||view==='prop'&&layout!=='apart')side=+(x>width/2)
     edges[side].push({k,b,x,y})
   }
   edges.forEach((list,i)=>{
     list.sort((a,b)=>a.y-b.y)
     if(list.length>limit){
       const wanted=list.find(item=>item.k===opt.focus);list.splice(limit)
       if(wanted&&!list.includes(wanted))list[limit-1]=wanted
     }
     list.forEach(({k,b,x,y},j)=>{
       const ty=48+(height-96)*(j+.5)/list.length
       b.hidden=false;b.classList.toggle('focus',opt.focus===k)
       const w=b.offsetWidth,h=b.offsetHeight,left=i?width-w-14:14,at=i?left:left+w
       b.style.left=left+'px';b.style.top=ty-h/2+'px'
       const c=opt.focus===k?'#ffc36a':'#8be7d8'
       lines.push('<path d="M '+at+' '+ty+' h '+(i?-12:12)+' L '+x+' '+y+'" stroke="#b9d6e7" stroke-opacity=".7" fill="none"/><circle cx="'+x+'" cy="'+y+'" r="3.6" fill="'+c+'" stroke="#102331" stroke-width="1.5"/>')
     })
   })
   $('leaders').innerHTML=lines.join('')
 }
 function render(s,v,opt,force=false){
   if(!cameras[view])return
   const changed=prevPitch!==s.pitch,delta=Math.max(0,s.rotation-previous)
   if(!dirty&&!force&&previous===s.rotation&&!changed)return
   const aft=camera.position.x-orbit.target.x<-1800
   const next=view==='system'&&opt.intact?'installed':view==='prop'?(opt.explode?'apart':aft?'back':opt.spinner?'prop':'bare'):view
   if(next!==layout){
     const reframe=layout==='apart'||next==='apart'
     labels(next)
     if(reframe){if(next==='apart')direction=0;frame()}
   }
   if(prevFocus!==opt.focus){
     for(const {o,part,original} of pieces){
       const highlight=part===opt.focus||part==='blade'&&opt.focus==='tip'
       o.material=!highlight?original:Array.isArray(original)?original.map(brighten):brighten(original)
     }
     prevFocus=opt.focus
   }
   if(opt.spin&&!opt.explode&&delta<1)angle+=delta
   previous=s.rotation;prevPitch=s.pitch
   prop(s,v,opt,view,angle);mount(view,opt)
   reg.pose(s,v,opt,view,angle);circuit(s,v,view,opt)
   if(dirty||force||changed||!soft||view==='prop'||view==='governor')renderer.shadowMap.needsUpdate=true
   renderer.render(scene,camera)
   if(dirty||force||view==='prop'||view==='governor'||changed)tags(opt)
   dirty=false
 }

 const ray=new T.Raycaster()
 function hit(e){
   const r=canvas.getBoundingClientRect()
   ray.setFromCamera(new T.Vector2((e.clientX-r.x)*2/r.width-1,1-(e.clientY-r.y)*2/r.height),camera)
   for(const {object,point} of ray.intersectObjects(scene.children,true)){
     
     let k='',show=true
     for(let p=object;p;p=p.parent){k||=p.userData.part;show&&=p.visible}
     if(show&&k)return k==='blade'&&object.worldToLocal(point.clone()).y>837?'tip':k
   }
 }
 let start=null
 canvas.addEventListener('pointerdown',e=>{
   if(start){start=null;orbit.enabled=true;return}
   const k=hit(e);start={k,x:e.clientX,y:e.clientY,drag:k==='lever'}
   if(start.drag){orbit.enabled=false;canvas.setPointerCapture(e.pointerId)}
 },true)
 canvas.addEventListener('pointermove',e=>{if(start?.drag)drag((start.y-e.clientY)*7)})
 canvas.addEventListener('pointerup',e=>{
   orbit.enabled=true
   if(start?.k&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<5)select(start.k)
   start=null;drag(null)
 })
 canvas.addEventListener('pointercancel',()=>{orbit.enabled=true;start=null;drag(null)})
 return {render,setView,frame(){direction=0;frame()},flag,soft,keys:()=>{const items=labelSets[layout]?.flat()||[]
     const visible=items.filter(k=>{
       const p=anchors[k].getWorldPosition(V()).project(camera)
       return Math.abs(p.x)<.97&&Math.abs(p.y)<.92
     })
     return visible.length?visible:items
   },
   aim(side){direction=side;frame()},detail(active){direction=0;close=active;frame()},zoom(f){camera.zoom=clamp(camera.zoom*f,orbit.minZoom,orbit.maxZoom);camera.updateProjectionMatrix();flag()}}
}
