import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {studio} from '../../kit/look.js';
import {gearModel} from './model.js';
import {setup,step,clamp} from './physics.js';
import {descriptions,questions} from './parts.js';
import {cite} from '../../integrated/questions.js';

const $=id=>document.getElementById(id),all=q=>Array.from(document.querySelectorAll(q));
const on=(el,v)=>el.setAttribute('aria-pressed',String(v)), val=(id,v)=>{const el=$(id);if(el.textContent!==v)el.textContent=v};
const V=(...v)=>new T.Vector3(...v);
const views={
 overview:['Fixed tricycle',[-.20,.39,2.40],[-.76,.47,-1],3.65,1.98,'32-00','Three wheels, two spring systems','Follow the steel main legs and the tubular nose leg. Select Landing to see the mains take load first. Choose a label to identify a part.'],
 main:['Left main',[-.82,.408,2.84],[.32,.31,.99],1.86,1.03,'32-10','A cantilever spring with two mounts','Change vertical load. The outer end bends upward while the inboard bolt and outer saddle transfer opposing reactions into the fuselage.'],
 nose:['Nose assembly',[0,.48,1.45],[-1,.28,-.43],1.12,1.13,'32-20','One leg, two independent pivots','The aft journal lets the strut move vertically. The lower fork casters with the rolling path. Select Taxi and add a little left or right brake to see the difference.'],
 pack:['Lycoming pack',[0,.74,1.51],[-.64,.16,-1],.57,.62,'32-20 · Fig. 2','Five main elements and one lower element','Vary vertical load and compare the elastomer thickness with the rigid spacer plates. Explode the stack to identify the separate lower element below the trunnion.'],
 wheel:['Main wheel',[-1.485,.205,2.89],[-1,.32,-.64],.66,.58,'32-40 · Fig. 1','A split hub and two bearings','Choose Section to see the tube. Explode reveals the two hub halves, seals and tapered bearings. Three wheel bolts also secure the disc, hidden here for inspection.'],
 brake:['Left brake',[-1.385,.205,2.91],[.86,.41,.92],.475,.35,'32-40 · Fig. 4','A rotating disc and a sliding caliper','Apply the left toe brake. The piston pushes the pressure plate against the disc. Reaction draws in the back plate. The tire and rim are hidden.'],
 taxi:['Plan view',[0,.28,2.04],[0,1,.012],3.95,2.56,'32-20','The nose wheel follows the turn','In Taxi, apply light pressure on one side. That wheel travels on the shorter path. The trailing fork follows the turn without a mechanical steering link.'],
};
let view=Object.hasOwn(views,location.hash.slice(1))?location.hash.slice(1):'overview';
let s=setup('taxi'),play=!matchMedia('(prefers-reduced-motion: reduce)').matches,seat=0,split=false,section=false,fair=false,labels=true,expansion=0,selected='',dirty=true;
const gear=gearModel(),{root,nose,mains,anchors:a}=gear,stage=$('stage'),canvas=$('model'),scene=new T.Scene();
const camera=new T.OrthographicCamera(-1,1,1,-1,.001,55);
const rig=new T.Group();scene.add(rig);rig.add(root);
const overlay=new T.Group();scene.add(overlay);
const grid=new T.GridHelper(9,36,0x486d88,0x496581);grid.material.transparent=true;grid.material.opacity=.25;grid.material.depthWrite=false;overlay.add(grid);
const arrows=[0,1,2].map(k=>{
 const arrow=new T.ArrowHelper(V(0,1,0),V(),.35,0x75f1cb,.075,.045);overlay.add(arrow);
 const puck=new T.Mesh(new T.RingGeometry(.13,.14,64),new T.MeshBasicMaterial({color:0x58d7c6,transparent:true,opacity:.7,side:T.DoubleSide}));
 puck.rotation.x=-Math.PI/2;overlay.add(puck);
 return {arrow,puck};
});
const pathLine=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:32},()=>V())),new T.LineDashedMaterial({color:0x79e6d3,dashSize:.08,gapSize:.04}));
pathLine.frustumCulled=false;overlay.add(pathLine);
const tagData={
 overview:[
  ['spring','Main spring',mains[1].g,[940,411,-28],0,.31],
  ['block','Inner mount',mains[0].g,[146,684,-110],0,.62],
  ['element','Elastomer',nose.pucks[2],[0,0,0],1,.23],
  ['fork','Trailing fork',nose.swivel,[0,-99,27],1,.69]],
 main:[['tyre','Main wheel',mains[0].end,[0,156,20],0,.36],['axleBolts','Axle bolts',a.axleBolts,[-159,-34,30],0,.73],
  ['innerBolt','Inner bolt',a.innerBolt,[0,126,0],1,.22],['retainer','Outer bar',a.retainer,[0,0,0],1,.51],['spring','Leaf spring',mains[0].g,[885,431,-31],1,.79]],
 nose:[['journal','Journal',nose.pins,[-142,0,0],0,.27],['tube','Steel tube',nose.strut,[0,-238,-448],0,.57],['frontAxle','Axle',nose.end,[-96,0,0],0,.78],
  ['element','Spring pack',nose.pucks[2],[0,0,0],1,.24],['post','Swivel',nose.swivel,[0,0,0],1,.51],['fork','Fork',nose.swivel,[-82,-135,47],1,.74]],
 pack:[['eye','Upper eye',a.eye,[0,0,0],0,.17],['element','Elastomer',nose.pucks[1],[-28,0,0],0,.43],['trunnion','Trunnion',a.trunnion,[0,0,0],0,.71],
  ['cap','Top cap',a.cap,[0,0,0],1,.23],['spacer','Spacer',nose.discs[2],[0,0,-37],1,.54],['snubber','Lower element',a.snubber,[0,-35,0],1,.84]],
 wheel:[['rim','Inner half',a.rimIn,[-42,42,0],0,.23],['bearing','Bearing',a.bearingIn,[-36,12,0],0,.49],['seal','Seal',a.sealIn,[-51,-10,0],0,.71],
  ['rim','Outer half',a.rim,[49,69,0],1,.24],['valve','Valve',a.valve,[13,0,0],1,.55],['ties','Wheel bolts',a.ties,[26,43,0],1,.78]],
 brake:[['torque','Torque plate',a.torque,[-134,47,9],0,.22],['disc','Disc',a.disc,[-92,20,-78],0,.49],['axle','Axle',a.axle,[36,0,0],0,.76],
  ['caliper','Caliper',a.caliper,[-131,39,100],1,.21],['piston','Piston',a.piston,[0,0,0],1,.42],['pad','Pad',a.pad,[0,0,0],1,.62],['back','Back plate',a.back,[0,0,0],1,.81]],
 taxi:[['fork','Caster',nose.swivel,[0,-143,52],0,.27],['caliper','Left brake',mains[0].end,[-116,40,95],0,.6],['tyre','Right wheel',mains[1].end,[0,190,0],1,.69]],
};
let orbit,renderer,W=0,H=0,markers=[],slow=false;
const compact=()=>W<535||H<320;
function fit(home=false){
 const [,center,dir,x,y]=views[view],wide=W/H;
 const isSide=view==='wheel'&&split;
 const gap=view==='brake'&&section;
 const width=gap?.215:isSide?1.01:view==='brake'&&split?.78:x;
 const height=gap?.162:view==='brake'&&split?.48:y;
 const size=Math.max(height*H/Math.max(130,H-100),width/wide*(labels&&W>500?1.18:1.045));
 Object.assign(camera,{left:-wide*size/2,right:wide*size/2,top:size/2,bottom:-size/2});
 if(home){
   camera.zoom=1;orbit.target.set(...(gap?[-1.389,.205,2.984]:center));
   camera.position.copy(orbit.target).addScaledVector(V(...(gap?[.06,.16,1]:isSide?[-.42,.29,-1]:view==='brake'&&split?[.37,.18,.98]:dir)).normalize(),8);
   camera.lookAt(orbit.target);orbit.update()
 }
 camera.updateProjectionMatrix();dirty=true
}
function resize(){
 W=stage.clientWidth;H=stage.clientHeight;renderer.setSize(W,H,false);fit();
}
function choose(key=''){
 selected=selected===key?'':key;
 for(const part of gear.parts)for(const o of part.children){
   if(!o.isMesh)continue;
   if(o.userData.saved){o.material.dispose();o.material=o.userData.saved;delete o.userData.saved}
   if(part.userData.part===selected){o.userData.saved=o.material;o.material=o.material.clone();o.material.emissive.set(0x19857d);o.material.emissiveIntensity=.65}
 }
 $('dismiss').hidden=!selected;dirty=true;caption()
}
function caption(){
 const d=views[view];let title=d[6],desc=d[7];
 if(selected)[title,desc]=descriptions[selected];
 else if(view==='brake'&&section){title='Left caliper · '+Math.round(s.pressure[0]*100)+'%';desc='Move the left brake slider. The piston advances the pressure plate. The caliper moves the other way to pull the back plate in. Gaps are enlarged for clarity.'}
 else if(s.defect==='creep'&&view==='wheel'){title='The tire has moved relative to the rim';desc=descriptions.marks[1]}
 else if(s.mode==='land'&&view==='overview'){
   [title,desc]=!s.contact[0]?['Approach · gear remains extended','All wheels are clear. The springs carry the hanging gear. Watch for main-wheel spin-up at contact.']:!s.contact[2]?['Main wheels in contact','Both main tires spin up and the leaves flex. The nose is still raised, so the nose wheel is not yet driven by ground motion.']:['Nose wheel settled','All three wheels have contacted the ground. The elastomer compresses as the nose leg swings up. Apply equal toe pressure in this model to slow the rollout.'];
 }else if(s.mode==='flight'&&['overview','main','nose'].includes(view)){
   title='Unloaded · fixed gear extended';desc=view==='nose'?'The hanging nose gear pulls down on the engine mount through the pack. The journal reaction reverses.':'The hanging spring pushes up at the inner bolt and pulls down at the outer retaining bar. The gear stays extended in flight.';
 }
 val('ref','AMM '+d[5]+(selected?'  /  PART INSPECTION':''));val('state',title);val('note',desc)
}
function tags(){
 $('tags').replaceChildren();$('lines').replaceChildren();
 let items=tagData[view];
 if(view==='brake'&&section)items=[
  ['pad','Pressure plate',a.pad,[0,19,0],1,.20],['back','Back plate',a.back,[0,0,0],0,.75],
  ['piston','Piston',a.piston,[0,0,0],0,.32],['caliper','Caliper',a.caliper,[-132,-25,100],1,.68]];
 if(view==='wheel'&&!split)items=[
  [section?'inner':'tyre',section?'Tube':'Tread',mains[0].end,[0,section?163:198,0],0,.28],
  ['marks','Slip marks',a.marks,[65,106,0],0,.68],
  ['valve','Valve',a.valve,[13,0,0],1,.28],['rim','Hub',a.rim,[54,60,0],1,.65]];
 if(section&&view==='wheel')items=items.filter(m=>m[0]!=='marks');
 if(fair&&['main','nose','taxi','overview'].includes(view))items=items.filter(m=>!['axleBolts','frontAxle','caliper','tyre','fork'].includes(m[0]));
 markers=items.map(([key,txt,node,pt,side,y])=>{
   const btn=document.createElement('button');btn.textContent=txt;btn.onclick=()=>choose(key);$('tags').append(btn);
   const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
   let line=svg('path'),dot=svg('circle');dot.setAttribute('r','3.4');$('lines').append(line,dot);
   return {btn,line,dot,node,pt,side,y}
 })
}
function lead(){
 $('lines').style.display=$('tags').style.display=(!labels||selected)?'none':'block';if(!labels||selected)return;
 markers.forEach(({btn,line,dot,node,pt,side,y})=>{
  const p=V(...pt).applyMatrix4(node.matrixWorld).project(camera),x=(1+p.x)*W/2,z=(1-p.y)*H/2;
  const bx=side?W-btn.offsetWidth-12:12,by=53+(H-106)*y;
  btn.style.left=bx+'px';btn.style.top=(by-btn.offsetHeight/2)+'px';
  const sx=side?bx:bx+btn.offsetWidth;
  line.setAttribute('d','M'+sx+' '+by+' L'+(sx+(side?-10:10))+' '+by+' L'+x+' '+z);
  dot.setAttribute('cx',x);dot.setAttribute('cy',z)
 })
}
function setView(v){
 view=v;split=false;section=false;expansion=0;choose();
 $('viewname').textContent=views[v][0];$('split').hidden=!['wheel','main','pack','brake'].includes(v);
 $('cut').hidden=v!=='wheel'&&v!=='brake';val('cut',v==='brake'?'Pad gap':'Section');$('fair').hidden=['pack','wheel','brake'].includes(v);
 all('[data-view]').forEach(b=>on(b,b.dataset.view===v));
 tags();fit(true);display()
 if(parent!==window)parent.postMessage({view:v},'*');
 else if(location.hash!=='#'+v)try{history.replaceState(null,'','#'+v)}catch{}
}
window.addEventListener('hashchange',()=>{
 const v=location.hash.slice(1);if(Object.hasOwn(views,v))setView(v);
})
function adjust(){
 for(const [i,id] of ['left','right'].entries())$(id).value=Math.round((seat?s.other:s.pedal)[i]*100);
 $('bias').value=s.weight*100;$('load').value=s.compression*100;
 $('fault').value=s.defect;all('[data-seat]').forEach(o=>on(o,+o.dataset.seat===seat));
 dirty=true;display()
}
function display(){
 on($('split'),split);on($('fair'),fair);on($('cut'),section);on($('label'),labels);
 all('[data-case]').forEach(b=>on(b,b.dataset.case===s.mode));
 for(const id of ['left','right'])val(id+'val',$(id).value+'%');
 val('biasval',s.weight?(s.weight>0?'Right ':'Left ')+Math.round(Math.abs(s.weight)*100)+'%':'Even');
 val('loadval',s.mode==='flight'?'Unloaded':$('load').value+'%');
 $('load').disabled=$('bias').disabled=s.mode==='flight';
 val('phase',s.phase);val('movement',(Math.abs(s.caster)<.45?'Centered':Math.abs(s.caster).toFixed(1)+'° '+(s.caster<0?'L':'R'))+' · fork');
 [0,2,1].forEach((id,k)=>{
  const el=$('readings').children[k];const pct=Math.round(s.load[id]*100);
  el.children[1].textContent=s.contact[id]?pct+'%':'Clear';el.children[2].style.setProperty('--p',pct+'%')
 });
 val('pressure','L '+Math.round(s.pressure[0]*100)+'%   R '+Math.round(s.pressure[1]*100)+'%');
 on($('lock'),s.lock);on($('release'),!s.lock);
 val('hint',({upstream:'Switch seats. Copilot left input is lost while pilot left input remains available in this case.',leak:'Both seats lose the left caliper. Compare equal pedal inputs with the two pressure readings.',shimmy:'Select Taxi to see fork oscillation with rolling contact. Low pivot friction is one possible cause.',creep:'The red reference lines should align. Inspect before flight. Refer a discrepancy to maintenance.'})[s.defect]||
  (s.lock?(s.held.some(Boolean)?'Pressure retained. Feet off removes pedal input. Release opens the valve.':'Lock alone creates no hydraulic pressure. Try Press both, then Feet off.'):!s.speed&&s.mode==='taxi'?'Taxi roll stopped. Release the pedals and any trapped pressure to roll again.':'Pressure and compression are shown on relative scales. Drag either pedal or try a case.'));
 val('play',play?'Ⅱ':'▶');$('play').setAttribute('aria-label',play?'Pause':'Play');
 val('run',play?s.phase:'Paused');$('timeline').hidden=s.mode!=='land';$('facts').hidden=!$('timeline').hidden;
 $('timeline').firstChild.style.setProperty('--p',Math.min(100,s.t/5*100)+'%');
 const fact={overview:'Track 2.97 m   /   Wheelbase 1.68 m',taxi:'Caster stops ±30°   /   No pedal linkage',main:'Two mounts   /   Six axle bolts',nose:'Trailing fork   /   Caster ±30°',pack:'5 main elements   /   1 lower element',brake:'2 independent circuits   /   Main wheels only',wheel:'6.00-6 main   /   5.00-5 nose · example'};
 val('facts',fact[view]);caption()
}
function setMode(mode){
 s=setup(mode);seat=0;choose();play=mode==='taxi'||mode==='land';adjust()
}
function pedals(){
 step(s,0);dirty=true;display();
}
function wire(){
 all('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
 all('[data-case]').forEach(b=>b.onclick=()=>setMode(b.dataset.case));
 all('[data-seat]').forEach(b=>b.onclick=()=>{seat=+b.dataset.seat;adjust()});
 for(const [i,id] of ['left','right'].entries())$(id).oninput=()=>{(seat?s.other:s.pedal)[i]=+$(id).value/100;pedals()};
 $('load').oninput=()=>{s.compression=+$('load').value/100;refreshLoad()};
 $('bias').oninput=()=>{s.weight=+$('bias').value/100;refreshLoad()};
 $('lock').onclick=()=>{s.lock=true;pedals()};$('release').onclick=()=>{s.lock=false;pedals()};
 $('both').onclick=()=>{(seat?s.other:s.pedal).fill(1);pedals();adjust()};
 $('feet').onclick=()=>{s.pedal.fill(0);s.other.fill(0);pedals();adjust()};
 $('fault').onchange=()=>{
   const fault=$('fault').value;
   if(fault==='creep'){setMode('park');setView('wheel');fair=false}
   if(fault==='shimmy'){setMode('taxi');setView('nose');fair=false}
   if(['leak','upstream'].includes(fault))setView('brake');
   s.defect=fault;choose();pedals();adjust()
 };
 all('[data-time]').forEach(b=>b.onclick=()=>{
   const {compression,weight}=s;
   s=Object.assign(setup('land'),{compression,weight});
   seat=0;play=false;step(s,+b.dataset.time);choose();adjust()
 });
 $('reset').onclick=()=>{fair=false;labels=true;setMode('taxi');setView('overview')};
 $('replay').onclick=()=>{let d=s.defect;setMode(s.mode);s.defect=d;adjust()};
 $('play').onclick=()=>{play=!play;display()};
 $('split').onclick=()=>{split=!split;if(split){play=false;section=false}tags();fit(true);display()};
 $('cut').onclick=()=>{section=!section;split=false;choose();tags();fit(true);display()};
 $('fair').onclick=()=>{fair=!fair;choose();tags();display()};
 $('label').onclick=()=>{labels=!labels;choose();fit();display()};
 $('home').onclick=()=>{choose();fit(true)};
 $('in').onclick=()=>zoom(1.22);$('out').onclick=()=>zoom(1/1.22);
 $('dismiss').onclick=()=>choose();
 $('guide').onclick=()=>{$('content').innerHTML=$('info').innerHTML;$('dialog').showModal();$('dialog').scrollTop=0};
 $('oral').onclick=()=>{quiz(0);$('dialog').showModal()};
 $('close').onclick=()=>$('dialog').close();
 window.onkeydown=e=>{if(e.code==='Space'&&!$('dialog').open&&!e.target.closest('button,select,input')){e.preventDefault();$('play').click()}};
 const ray=new T.Raycaster();let start;
 canvas.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY]});
 canvas.addEventListener('pointerup',e=>{
  if(!start||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)return;
  let rect=canvas.getBoundingClientRect();ray.setFromCamera({x:2*(e.clientX-rect.left)/W-1,y:1-2*(e.clientY-rect.top)/H},camera);
  let list=[];root.traverseVisible(o=>{if(o.isMesh)list.push(o)});
  let el=ray.intersectObjects(list,false)[0]?.object;
  while(el&&!el.userData.part)el=el.parent;
  choose(el?.userData.part)
 })
}
function refreshLoad(){
 step(s,0);dirty=true;display()
}
function zoom(k){camera.zoom=clamp(camera.zoom*k,.45,9);camera.updateProjectionMatrix();dirty=true}
function quiz(i){
 const [q,answer,source,v]=questions[i];
 $('content').innerHTML='<small>STAGE CHECK &nbsp; '+(i+1)+' / '+questions.length+'</small><h2>'+q+'</h2><p>Explain the mechanism aloud before checking.</p><p id="answer" hidden>'+answer+'<br><small>'+cite(source)+'</small></p><button id="reveal">Check answer</button><button id="inspect">Inspect in 3D</button><button id="next">'+(i===questions.length-1?'Restart':'Next →')+'</button>';
 $('reveal').onclick=()=>{$('answer').hidden=false;$('reveal').hidden=true};
 $('next').onclick=()=>quiz((i+1)%questions.length);
 $('inspect').onclick=()=>{$('dialog').close();setView(v);if(i===0)setMode('land');if(i===1)setMode('flight');if(i===2)setMode('taxi');if(i===6)setMode('park');if(i===7||i===8||i===9){$('fault').value=i===7?'upstream':i===8?'creep':'shimmy';$('fault').onchange()}};
 $('dialog').scrollTop=0
}
function animateGround(){
 const wide=view==='overview'||view==='taxi';
 overlay.visible=wide;
 // A short ground plane fit keeps the contact patches at the same elevation under asymmetric loading.
 const roll=Math.atan2((s.load[0]-s.load[1])*.061,2.97);
 const axle=nose.end.localToWorld(V()).applyMatrix4(root.matrixWorld.clone().invert()).multiplyScalar(.001);
 const y=((s.load[0]+s.load[1])/2-.55)*.061;
 root.position.z=-2.89;rig.position.z=2.89;
 const pitch=Math.atan2(y+.166-axle.y-Math.sin(roll)*axle.x,2.89-axle.z);
 rig.rotation.set(wide?s.attitude+pitch:0,0,wide?roll:0);
 rig.position.y=wide?s.height-y:0;
 grid.position.set(0,-.002,2+s.travel%.25);
 root.updateWorldMatrix(true,true);
 if(wide){
  for(let i=0;i<3;i++){
    const {puck,arrow}=arrows[i],p=(i===2?nose.end:mains[i].end).getWorldPosition(V());
    puck.visible=s.contact[i];puck.position.set(p.x,.001,p.z);
    arrow.visible=puck.visible&&s.load[i]>.01&&view==='overview';
    arrow.position.set(p.x+(i===0?-.28:.28),.012,p.z);arrow.setLength(.16+.36*s.load[i],.066,.043);
  }
  pathLine.visible=view==='taxi'&&s.speed>0;
  const line=pathLine.geometry.attributes.position;
  for(let i=0;i<32;i++){
    const d=i/30*1.32,k=Math.tan(s.caster*Math.PI/180)/1.68;
    line.setXYZ(i,k*(1.68*d+.5*d*d),.007,1.21-d)
  }
  line.needsUpdate=true;pathLine.computeLineDistances();
 }
}
let last=0,paint=0,frame=0;
function loop(now){
 requestAnimationFrame(loop);
 if(document.hidden||$('dialog').open){last=now;return}
 if(slow&&now-frame<48&&!dirty)return;
 frame=now;
 const dt=Math.min(.18,(now-last)/1000);last=now;
 if(play){step(s,dt*+$('rate').value);dirty=true}
 if(Math.abs(expansion-Number(split))>.001){
  expansion=blendExp(expansion,Number(split),dt);dirty=true
 }
 if(!dirty)return;
 gear.pose(s,view,expansion,fair);
 if(view==='wheel'&&section)mains[0].wheelKit.tyre.visible=false;
 if(view==='brake'&&section){
  const q=mains[0].brakeKit;q.plate.visible=q.hardware.visible=q.mount.visible=false;
 }
 animateGround();renderer.render(scene,camera);lead();
 if(now-paint>78){display();paint=now}
 dirty=false
}
function blendExp(x,target,dt){return Math.abs(x-target)<.005?target:x+(target-x)*(1-Math.exp(-dt*9))}
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
 slow=!!(ext&&/swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)));
 renderer.setPixelRatio(slow?1:Math.min(2,devicePixelRatio));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
 studio(renderer,scene,.94);
 for(const [color,power,x,y,z] of [[0xfff2e0,2.2,4,8,-4],[0xd4eaff,1.5,-4,3,5],[0xe8f6ff,.87,-1,3,-6]]){
  const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light)
 }
 scene.add(new T.HemisphereLight(0xd4e9ff,0x536780,.62));
 orbit=new OrbitControls(camera,canvas);orbit.minZoom=.45;orbit.maxZoom=9;orbit.addEventListener('change',()=>dirty=true);
 resize();wire();setView(view);adjust();new ResizeObserver(resize).observe(stage);
 $('loader').hidden=true;last=performance.now();requestAnimationFrame(loop)
}catch(e){console.error(e);val('loader','WebGL 2 is needed for this model. '+e.message)}
