import {build,defaults,labels} from './scene.js'
import {views} from './guide.js'
import {legends,palette} from './flow.js'
import {setup,engage,tick,read,faultKeys,phases} from './controls.js'
import {inputs,inspectAngle,faults,governorRpm} from '../integrated/state.js'
const $=id=>document.getElementById(id),small=matchMedia('(max-width:630px)')
const write=(name,t)=>{if($(name).textContent!==t)$(name).textContent=t}
const active=(b,v)=>b.setAttribute('aria-pressed',!!v)
const button=(parent,id,name,onClick)=>{
 const b=document.createElement('button');b.id=id;b.textContent=name;b.onclick=onClick
 $(parent).append(b);return b
}
let s=setup('run'),view='bay',opt,model,chosen='',changed=true,old=0
let atRest=false
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
const flags={labels:!small.matches,flow:true,warm:true}
const keys=Object.keys(views)
small.addEventListener('change',()=>{flags.labels=!small.matches;refresh()})
const refresh=()=>{changed=true}
function pick(id){
 chosen=id===chosen?'':id
 const item=labels[chosen],v=views[view]
 write('section',item?'Part inspection  /  '+v[0]:'0'+(keys.indexOf(view)+1)+'  /  '+v[0])
 write('title',item?item[0]:v[6]);write('text',item?item[1]:v[7])
 write('next',item?'Back to view':view==='drive'?'Installation':'Next view  →')
 model.select(chosen)
}
function toolbar(){
 $('tools').replaceChildren()
 const add=(id,name,value,fn)=>{
   const b=button('tools','tool-'+id,name,()=>{fn();model.apply(view,opt,false);toolbar();pick('')})
   active(b,value);return b
 }
 const toggle=(id,name,reset=false)=>add(id,name,opt[id],()=>{
   opt[id]=!opt[id];if(reset)model.fit()
 })
 if(view==='bay'){
   toggle('frame','Mount');toggle('wall','Firewall')
   button('tools','cowls','Fit cowling →',()=>change('cowl'))
 }else if(view==='cowl'){
   toggle('top','Upper cowl');toggle('bottom','Lower cowl')
   add('door','Oil door open',opt.door,()=>{opt.top=true;opt.door=!opt.door})
   toggle('prop','Propeller',true)
 }else if(view==='core'){
   for(const n of [0,1,2,3,4])add('cyl'+n,n?'No. '+n:'All four',n===opt.focus,()=>{opt.focus=n;model.fit()})
   toggle('strip','Mechanism',true)
 }else if(view==='fuel'){
   add('filter','Block filter',s.filter,()=>fault(s.filter?'':'filter'))
   add('alternate','Alternate air',s.alternate,()=>{s.alternate=!s.alternate})
   add('pump','Boost pump',s.pump,()=>{s.pump=!s.pump})
 }else if(view==='ignition'){
   for(const k of ['OFF','R','L','BOTH'])add('ign'+k,k,s.mag===k,()=>s.mag=k)
   add('plug','Foul No. 1 upper',s.plug,()=>fault(s.plug?'':'plug'))
 }else if(view==='oil'){
   for(const [warm,t] of [[false,'Cold bypass'],[true,'Warm cooler']])add(t.split(' ')[0],t,flags.warm===warm,()=>flags.warm=warm)
   toggle('frame','Mount')
 }else if(view==='exhaust'){
   toggle('heater','Heat shroud');toggle('frame','Mount')
 }else if(view==='cooling'){
   toggle('top','Upper cowl');toggle('bottom','Lower cowl');toggle('frame','Mount')
 }else{
   toggle('prop','Propeller',true)
   toggle('spinner','Spinner').disabled=!opt.prop
   add('alternator','Fail alternator',s.alternator,()=>fault(s.alternator?'':'alternator'))
 }
}
function change(key){
 view=Object.hasOwn(views,key)?key:'bay'
 opt=defaults(view)
 for(const k of keys)active($('v-'+k),k===view)
 const nav=$('views'),b=$('v-'+view)
 if(b.offsetLeft<nav.scrollLeft||b.offsetLeft+b.offsetWidth>nav.scrollLeft+nav.clientWidth)nav.scrollLeft=b.offsetLeft-28
 $('flow').hidden=!legends[view];$('labels').hidden=false
 model.apply(view,opt)
 toolbar();pick('')
 $('legend').dataset.value='';$('legend').innerHTML=Object.entries(legends[view]||{}).map(([k,t])=>'<span style="--c:#'+palette[k].toString(16)+'">'+t+'</span>').join('')
 if(parent!==window)parent.postMessage({view},location.origin==='null'?'*':location.origin)
 else if(location.hash!=='#'+view)history.replaceState(null,'','#'+view)
}
function fault(value){
 for(const key of faultKeys)s[key]=key===value
 if(s.gear){s.rpm=0;s.chambers={};s.start=false}
 $('fault').value=value;refresh()
}
function preset(key){
 if(!key)return
 s=setup(key);$('preset').value='';$('fault').value=''
 paused=false;old=0;toolbar();pick('')
}
function setPause(next){
 paused=next
 if(next)s.start=false
 old=0;refresh()
}
function controls(){
 for(const [id,data] of Object.entries(views))button('views','v-'+id,data[0],()=>change(id)).dataset.view=id
 for(const id of ['labels','flow'])$(id).onclick=()=>{flags[id]=!flags[id];refresh()}
 $('next').onclick=()=>chosen?pick(''):change(keys[(keys.indexOf(view)+1)%keys.length])
 $('preset').onchange=e=>preset(e.target.value)
 $('play').onclick=()=>setPause(!paused)
 $('step').onclick=()=>{
   if(!inputs(s).rot)return
   setPause(true);inspectAngle(s,s.angle+15)
 }
 $('reset').onclick=()=>model.fit()
 $('in').onclick=()=>model.zoom(1.24)
 $('out').onclick=()=>model.zoom(.81)
 $('camera').onchange=e=>{
   model.fit(({front:[0,.002,-1],left:[-1,.05,0],right:[1,.05,0],aft:[0,.002,1],above:[0,1,-.001],below:[0,-1,-.001]})[e.target.value])
   e.target.value=''
 }
 const start=()=>{
   if(engage(s)){paused=false;old=0;refresh()}
 }
 const stop=()=>{s.start=false;refresh()}
 $('start').onpointerdown=e=>{if(e.button===0){e.target.setPointerCapture(e.pointerId);start()}}
 for(const ev of ['pointerup','pointercancel','lostpointercapture','blur'])$('start').addEventListener(ev,stop)
 $('start').onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)start()}}
 $('start').onkeyup=stop
 window.addEventListener('blur',stop)
 document.addEventListener('visibilitychange',()=>{old=0;if(document.hidden)stop()})
 $('cut').onclick=()=>{s.mix=s.mix?0:1;setPause(false)}
 for(const [key,t,m] of [['rpm','Shaft','RPM'],['ff','Fuel flow','GPH'],['oil','Oil pressure','psi'],['volts','DC bus','V']]){
   $('readouts').insertAdjacentHTML('beforeend','<div><label>'+t+'</label><strong id="g-'+key+'"></strong><span>'+m+'</span></div>')
 }
 for(const [k,t,c] of [['throttle','Throttle','#c1d0dd'],['prop','Propeller RPM','#6bbaff'],['mix','Mixture','#ff867a']]){
   $('levers').insertAdjacentHTML('beforeend','<label style="--knob:'+c+'"><output id="o-'+k+'"></output>'+t+'<input id="l-'+k+'" aria-label="'+t+'" type="range" min="0" max="100" step="1"></label>')
   $('l-'+k).oninput=e=>{s[k]=e.target.value/100;refresh()}
 }
 for(const k of ['OFF','R','L','BOTH'])button('mag','m-'+k,k,()=>{s.mag=k;toolbar();refresh()})
 for(const [id,t] of Object.entries({bat:'Master',alt:'Alternator',pump:'Boost pump',alternate:'Alternate air',wind:'Wind drive'})){
   button('options','sw-'+id,t,()=>{s[id]=!s[id];toolbar();refresh()})
 }
 button('options','tank','Tank L',()=>{s.tank=({L:'R',R:'OFF',OFF:'L'})[s.tank];refresh()})
 for(const key of faultKeys)$('fault').append(new Option(faults[key],key))
 $('fault').onchange=e=>{fault(e.target.value);toolbar()}
 window.addEventListener('hashchange',()=>change(location.hash.slice(1)))
 window.addEventListener('keydown',e=>{
   if(e.target.tagName!=='CANVAS')return
   if(e.key===' '){e.preventDefault();setPause(!paused)}
   if(e.key==='Home')model.fit()
   if(e.key==='ArrowRight')$('step').click()
 })
}
function panel({i,g,title,why}){
 const rpm=Math.round(s.rpm)
 write('state',title);write('play',paused?'▷  Play':'Ⅱ  Pause')
 write('clock',String(Math.floor(s.angle)).padStart(3,'0')+'° / 720°')
 write('reason',why);write('cut',s.mix?'Cut mixture':'Full rich')
 document.body.style.setProperty('--signal',i.live?'var(--sea)':i.rot?'var(--accent)':'#899fae')
 write('g-rpm',rpm);write('g-ff',g.ff.toFixed(1));write('g-oil',Math.round(g.oil));write('g-volts',g.volts.toFixed(1))
 $('step').disabled=!i.rot
 $('start').disabled=s.flight||s.gear||rpm>=450||!i.essential
 write('start',i.starter?'Cranking…':'Hold starter')
 for(const k of ['throttle','prop','mix']){
   const pct=Math.round(100*s[k])
   $('l-'+k).value=pct;write('o-'+k,k==='prop'?Math.round(governorRpm(s.prop))+' RPM':k==='mix'&&!pct?'Cutoff':pct+'%')
 }
 for(const k of ['OFF','R','L','BOTH'])active($('m-'+k),s.mag===k)
 for(const k of ['alt','bat','pump','alternate','wind'])active($('sw-'+k),s[k])
 $('sw-wind').hidden=!s.flight;write('tank','Tank '+s.tank)
 active($('labels'),flags.labels);active($('flow'),flags.flow)
 $('flow').disabled=false;$('labels').disabled=!!opt.focus
 const legend=$('legend')
 if(view==='core'){
   const html=phases(s,i).filter(([n])=>!opt.focus||opt.focus===n).map(([n,t,c])=>'<span style="--c:'+c+'">'+n+' · '+t+'</span>').join('')
   if(legend.dataset.value!==html){legend.dataset.value=html;legend.innerHTML=html}
 }else if(!legends[view]){
   write('legend',small.matches?'Drag to turn · Tap a part':'Drag to turn  ·  Scroll to zoom  ·  Select a part')
 }
 legend.hidden=!!legends[view]&&!flags.flow&&view!=='core'
}

function reading(){
 const dialog=$('reading')
 $('close').onclick=()=>dialog.close()
 $('learn').onclick=()=>{
   write('dialogTag',views[view][0]+'  /  Oral check')
   $('content').innerHTML='<h2>'+views[view][8]+'</h2><p>Answer aloud, then use the model to explain your reasoning.</p><button id="reveal">Show answer</button><p hidden id="answer">'+views[view][9]+'</p>'
   $('reveal').onclick=()=>{$('reveal').hidden=true;$('answer').hidden=false}
   dialog.showModal()
 }
 $('sources').onclick=()=>{
   write('dialogTag','DA40-180  /  Reference notes')
   $('content').innerHTML='<h2>Engine installation</h2><h3>Diamond DA 40 Series AMM</h3><p>Document 6.02.01, revision 7. Lycoming IO-360-M1A sections only.</p><p>71-00 powerplant and connection drawings · 71-10 cowling · 71-20 mount · 71-60 induction · 73-00 injection · 74-00 ignition · 75-00 cooling · 78-00 exhaust · 79-00 lubrication · 80-00 starter.</p><h3>Lycoming operation and installation manual</h3><p>(L)IO-360-M1A, publication 60297-36, pp. 9–10. IO version, four-cylinder sequence and accessory drives.</p><h3>Model limits</h3><p>This is a teaching reconstruction of one DA40-180 configuration. The hose paths, part shapes, clearances and fittings are illustrative. Colored traces show direction through opaque surfaces. Layer controls change visibility only.</p><p>Operating states, heat, ignition timing, indications, pitch response and fault effects are simplified. Cold and warm select routing examples. Airflow represents a path, not a calculated mass flow. The shaft is deliberately slowed. The simulation does not establish an operating limit, maintenance method or checklist.</p><p>Use the approved AFM and applicable supplements for your aircraft.</p>'
   dialog.showModal()
 }
}
function frame(now){
 const dt=old?Math.min((now-old)/1000,.18):0
 if(!changed&&(paused||dt<(model.soft?.048:.015))){requestAnimationFrame(frame);return}
 old=now
 if(!paused)tick(s,dt*Number($('speed').value))
 const status=read(s,view,flags.warm)
 panel(status)
 // Static inspection needs no repeated 3D work. A stopped shaft may
 // still have powered fuel delivery or moving ram air in flight.
 const steady=!status.i.rot&&!status.i.starter&&!status.i.wind&&!s.flight&&!status.i.meter
 if(changed||!steady||!atRest)model.render(s,status.i,flags)
 atRest=steady;changed=false
 requestAnimationFrame(frame)
}
async function init(){
 model=await build($,pick,refresh)
 controls();reading()
 change(location.hash.slice(1))
 frame(performance.now());$('loading').hidden=true
}
init().catch(err=>{console.error(err);write('loading','The 3D scene could not start. Check WebGL 2 support and reload.')})
