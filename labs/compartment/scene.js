import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {MeshoptDecoder} from 'meshoptimizer/meshopt_decoder.module.js'
import data from '../assets/engine.glb'
import {visibleIn,parts} from '../web/engine.js'
import {engineGas} from '../integrated/charge.js'
import {buildProp} from '../constant-speed/propulsor.js'
import {V,group,materials,cyl,box,pi,tau} from '../constant-speed/workshop.js'
import {fixture,plumbing,thermal,exhaust,pack,stations} from './installation.js'
import {studio,softLights} from './light.js'
import {cowl} from './cowl.js'
import {views,info,pins} from './guide.js'
import {routes,nozzles} from './flow.js'

export const labels={...parts,...info}
export const defaults=v=>({
 top:v==='cowl',bottom:v==='cowl',door:false,prop:['drive','cowl'].includes(v),
 wall:v==='cowl'||v==='bay',frame:v==='bay'||v==='oil'||v==='cowl'||v==='cooling'||v==='drive',
 heater:true,spinner:true,focus:0,strip:false
})
const role=p=>({
 Magneto_L:'magL',Magneto_R:'magR',Oil_filler:'filler',Engine_fuel_pump:'pump'
})[p.name]??(p.userData.role==='ignition'?p.name.endsWith('top')?'topPlug':'lowerPlug':p.userData.role)
const aliases={valveBody:'alternate'}
// The fitted lower cowl covers these.
const below=['inlet','valveBody','alternate','scat','pipes','muffler','heater','supply','meter','cables']
const hidden={
 bay:[],cowl:[],core:[],
 fuel:['duct','scat','baffle','loom','cables','cooler','oil','pipes','heater','muffler','power','breather'],
 ignition:['supply','meter','cooler','oil','duct','scat','baffle','loom','cables','pipes','heater','muffler','power','breather'],
 oil:['duct','scat','baffle','loom','cables','pipes','heater','muffler','power','breather'],
 cooling:['loom','cables','power','breather'],exhaust:['cooler','power','cables','loom','breather','supply','meter','baffle','oil','duct'],
 drive:['loom','breather','scat','duct','baffle']
}
export async function build($,pick,refresh){
 const canvas=$('model'),stage=$('stage'),camera=new T.OrthographicCamera(-2,2,2,-2,1,14000)
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 const soft=new URLSearchParams(location.search).get('look')!=='full'&&!!ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
 renderer.setPixelRatio(soft?.92:Math.min(devicePixelRatio,1.8))
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04
 renderer.shadowMap.enabled=!soft;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),light=soft?()=>{}:studio(renderer,scene),world=group(scene),overlay=routes(scene)
 const orbit=new OrbitControls(camera,canvas)
 orbit.enablePan=true;orbit.screenSpacePanning=true;orbit.minZoom=.45;orbit.maxZoom=9;orbit.zoomSpeed=.78
 orbit.addEventListener('change',refresh)
 const M=materials(),bodies={},act=[],objects=[]
 for(const [k,m,c] of [['mount','case',0x575e5e],['fire','polymer',0xa94023],['redbraid','rubber',0xb44b31],['dryer','polymer',0xb44325],['braid','rubber',0x572720],['hot','steel',0x997659],['paper','polymer',0xe5c998]]){
   M[k]=M[m].clone();M[k].color.setHex(c)
 }
 const add=id=>{
   if(bodies[id])return bodies[id]
   const g=group(world,0,0,0,id)
   g.userData.key=aliases[id]||id;objects.push(g)
   return bodies[id]=g
 }
 const load=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer,'')
 for(const make of [fixture,thermal,exhaust,plumbing])make(M,add,overlay.add,act)
 const lid=cowl(add)
 bodies.wall.scale.y=.8;bodies.wall.position.y=-28 // the measured height of the fuselage here
 for(const [id,p] of Object.entries(bodies))if(!['valveBody','cables'].includes(id))pack(p)
 const aircraft=group(world,0,0,-446);aircraft.rotation.y=pi/2
 aircraft.userData.key='prop';objects.push(aircraft)
 const pose=buildProp(aircraft,M,()=>{})
 const {scene:engine,animations:[clip]}=await load
 world.add(engine);engine.scale.setScalar(1000)
 const engineParts=[]
 engine.traverse(o=>{
   if(!o.userData.layer)return
   o.userData.key=role(o)
   // The engine-only graphic includes a shortcut between the engine pump
   // and divider. This installation connects both through the servo.
   if(o.name==='Fuel_flow_divider')o.traverse(c=>{if(c.material?.name==='Hose')c.visible=false})
   objects.push(o);engineParts.push(o)
 })
 // The base asset sections only the front two barrels. Fit identical
 // split shells at the same-bank rear stations for the four-way cutaway.
 for(const n of [3,4]){
   const rear=engine.getObjectByName('Cylinder_Full_'+n)
   const lower=engine.getObjectByName('Cylinder_Lower_'+(n-2)).clone()
   lower.name='Section_'+n
   lower.position.z+=(stations[n-1][1]-stations[n-3][1])/1000
   lower.userData.cylinder=n;lower.userData.section=true
   rear.parent.add(lower);objects.push(lower);engineParts.push(lower)
 }
 const spray=nozzles(world,M,stations)
 const gases=engineGas(engine),mixer=new T.AnimationMixer(engine)
 mixer.clipAction(clip).play()
 const pulley=engine.getObjectByName('Alternator_pulley')
 // Pinion of the starter: 9 teeth on the 149 of the ring gear, a ratio of 16.6.
 const startGear=group(world,-75,-149.5,-262)
 startGear.userData.key='starter';objects.push(startGear)
 cyl(startGear,M.steel,0,0,0,8,12,'z')
 for(let i=0;i<9;i++){
   const a=i*tau/9
   box(startGear,M.nickel,9*Math.cos(a),9*Math.sin(a),0,5,3,11,null,.45).rotation.z=a
 }
 // Cache material overrides for selecting large and small parts alike.
 const convert=soft?softLights():m=>m
 const accent=new Map(),normal=new WeakMap()
 world.traverse(o=>{
   if(!o.isMesh||o.material.isShaderMaterial)return
   o.castShadow=!o.isInstancedMesh;o.receiveShadow=true
   o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);normal.set(o,o.material)
 })
 let view='bay',opt=defaults(view),selected='',target,w,h,cw,ch,direction,altAngle=0,last=0
 function select(key){
   selected=key
   for(const o of objects)o.traverse(k=>{
     const m=normal.get(k)
     if(!m)return
     if(!key||o.userData.key!==key||!m.color){k.material=m;return}
     if(!accent.has(m)){
       const a=m.clone();if(a.emissive){a.emissive.set(0x087e84);a.emissiveIntensity=.88}else a.color.set(0x4be9d5)
       accent.set(m,a)
     }
     k.material=accent.get(m)
   })
   refresh()
 }
 function size(){
   w=stage.clientWidth;h=stage.clientHeight
   if(!w||!h)return
   const span=Math.max(ch,cw*h/w)*(w<620?1.06:1),x=span*w/h
   Object.assign(camera,{left:-x/2,right:x/2,top:span/2,bottom:-span/2})
   camera.updateProjectionMatrix();renderer.setSize(w,h,false);refresh()
 }
 function fit(dir){
   const v=views[view],n=opt.focus
   let [,center,axis,width,height]=v
   if(view==='drive'&&!opt.prop){center=[0,-54,-132];axis=[.22,.12,-1];width=1170;height=880}
   if(view==='cowl'&&!opt.prop){center=[0,-66,64];width=1540;height=1260}
   if(view==='core'&&n){
     const [s,z]=stations[n-1]
     center=[s*226,32,z];axis=[.03,1,-.32*s];width=540;height=452
   }
   if(view==='core'&&opt.strip&&!n)height=645
   target=V(...center);cw=width;ch=height
   direction=dir||axis;camera.up.set(0,1,0)
   camera.position.copy(V(...direction).normalize().multiplyScalar(4500).add(target))
   orbit.target.copy(target);camera.zoom=1;orbit.update();size()
 }
 function apply(v,options,reset=true){
   view=v;opt=options
   const core=view==='core',closed=opt.top&&opt.bottom
   for(const [key,g] of Object.entries(bodies)){
     g.visible=!core&&!hidden[v].includes(key)
     if(['frame','mount'].includes(key))g.visible=opt.frame&&!core
     if(key==='wall')g.visible=opt.wall&&!core
     if(key==='upper')g.visible=opt.top
     if(key==='lower')g.visible=opt.bottom
     if(key==='door')g.visible=opt.top
     if(key==='heater')g.visible=g.visible&&opt.heater
     if(opt.bottom&&below.includes(key)||closed&&!['upper','lower','door'].includes(key))g.visible=false
   }
   lid.rotation.z=opt.door?-1.9:0
   aircraft.visible=opt.prop
   startGear.visible=!core
   for(const o of engineParts){
     const d=o.userData
     o.visible=visibleIn(o,!core?'assembled':opt.strip?'mechanism':'cutaway')
     if(d.section&&!core||opt.bottom&&d.role==='servo')o.visible=false
     // Through the open oil door only the crankcase and the filler show.
     if(closed&&(!opt.door||['cover','ignition','flange','belt'].includes(d.role)))o.visible=false
     if(core&&(o.name.startsWith('Cylinder_Full_')||d.role==='cover'||d.role==='head'))o.visible=false
     if(core&&(opt.focus&&d.cylinder&&opt.focus!==d.cylinder||['alternator','belt','starter','servo','governor','ignition','accessories','magnetos','filter','sump','intake','exhaust','flange'].includes(d.role)))o.visible=false
   }
   if(reset)fit()
   light(V(0,-45,42),opt.prop?2170:1600)
   refresh()
 }
 function zoom(x){
   camera.zoom=T.MathUtils.clamp(camera.zoom*x,orbit.minZoom,orbit.maxZoom)
   camera.updateProjectionMatrix();orbit.update();refresh()
 }
 function render(s,i,flags){
   const rad=s.angle*pi/180
   const delta=(s.angle-last+1080)%720-360
   if(i.rot)altAngle=(altAngle-delta*pi/180*3.2)%tau
   last=s.angle
   mixer.setTime(s.angle*clip.duration/720)
   pulley.rotation.z=altAngle
   startGear.position.z=i.starter?-284:-262
   if(i.starter)startGear.rotation.z+=delta*pi/180*149/9
   if(opt.prop)pose({pitch:11+19*s.blade},{moving:i.rot,flow:'hold'},{spinner:opt.spinner,explode:false},'prop',rad)
   for(const update of act)update(s,i)
   for(const [n,show] of gases.entries())show(s,i,view==='core'&&i.rot&&(!opt.focus||opt.focus===n+1))
   spray(s,i,view,flags.flow,opt)
   overlay.draw(view,s,i,flags.warm,flags.flow,opt.focus)
   if(!soft&&i.rot&&opt.prop)renderer.shadowMap.needsUpdate=true
   renderer.render(scene,camera)
   project(flags)
 }
 let down=null
 canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]})
 canvas.addEventListener('pointerup',e=>{
   if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||e.button!==0)return
   const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster()
   ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/w*2-1,1-(e.clientY-rect.top)/h*2),camera)
   const hits=[]
   world.traverseVisible(o=>{if(o.isMesh&&!o.material.isShaderMaterial&&!o.isInstancedMesh)hits.push(o)})
   const hit=ray.intersectObjects(hits,false)[0]
   let g=hit?.object
   while(g&&!g.userData.key)g=g.parent
   pick(g?.userData.key||'')
 })
 const markers=new Map()
 for(const [id,p] of Object.entries(pins)){
   const b=document.createElement('button')
   b.textContent=labels[id]?.[0]||id;b.onclick=()=>pick(id)
   const path=document.createElementNS('http://www.w3.org/2000/svg','path')
   $('tags').append(b);$('leaders').append(path)
   markers.set(id,{id,b,path,p:V(...p)})
 }
 function project(flags){
   const layout=[[],[]]
   const allowed=views[view][5]
   for(const item of markers.values()){
     const {id,p,b,path}=item
     const pt=p.clone().project(camera)
     const x=(pt.x+1)*w/2,y=(1-pt.y)*h/2
     const ok=flags.labels&&!opt.focus&&allowed.includes(id)&&x>=6&&x<=w-6&&y>20&&y<h-32&&
       (id!=='prop'||opt.prop)&&(id!=='door'&&id!=='upper'||opt.top)&&(id!=='lower'||opt.bottom)&&(id!=='heater'||opt.heater)&&!(opt.bottom&&below.includes(id))
     b.hidden=!ok;path.style.display=ok?'':'none'
     if(!ok)continue
     item.x=x;item.y=y;layout[+(x>w*.5)].push(item)
     b.classList.toggle('chosen',id===selected)
   }
   for(const [side,list] of layout.entries()){
     list.sort((a,b)=>a.y-b.y)
     const gap=w<570?30:38
     let prev=53
     for(const [k,{x,y,b,path}] of list.entries()){
       const top=Math.max(prev,Math.min(h-79-(list.length-k-1)*gap,y-14))
       prev=top+gap
       b.style.top=top+'px';b.style.left=side?'auto':'13px';b.style.right=side?'13px':'auto'
       const end=side?w-14-b.offsetWidth:b.offsetWidth+14,ty=top+b.offsetHeight/2
       path.setAttribute('d','M'+x+' '+y+'L'+(end+(side?-14:14))+' '+ty+'H'+end+'M'+(x-3)+' '+y+'a3 3 0 1 0 6 0a3 3 0 1 0 -6 0')
     }
   }
   const eye=camera.position.clone().sub(orbit.target).normalize()
   $('direction').textContent=(Math.abs(eye.y)>.88?eye.y>0?'Above':'Below':(Math.abs(eye.z)>.34?eye.z<0?'Front ':'Rear ':'')+(Math.abs(eye.x)>.28?eye.x>0?'right':'left':'')).trim()
 }
 new ResizeObserver(size).observe(stage)
 return {apply,fit,zoom,select,render,soft}
}
