import {initial,step,preset,sense,explain,setDrive,clamp} from './model.js'
import {assembly,names} from './assembly.js'
import {parts,guide,questions,tour} from './teaching.js'
import {plots} from './plots.js'
const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)]
const fmt=n=>Math.round(n).toLocaleString('en-US')
function value(id,text){if($(id).textContent!==text)$(id).textContent=text}
function on(el,yes){if(el.getAttribute('aria-pressed')!==String(yes))el.setAttribute('aria-pressed',String(yes))}
const tabs=all('[data-view]'),charts=plots($),motion=matchMedia('(prefers-reduced-motion: reduce)')
const stamps={system:'Oil circuit · section',prop:'MTV-12-B · 1.83 m',hub:'Hub · section',root:'Blade retention',governor:'Speed control',pump:'Governor pump'}
const icons=[
 '<path d="M16 3v25M6 24h20M12 22 7 12M20 22l5-10"/><rect x="3" y="6" width="7" height="9" rx="2" transform="rotate(-18 6 10)"/><rect x="22" y="6" width="7" height="9" rx="2" transform="rotate(18 26 10)"/>',
 '<path d="M16 2v28M9 4v10H4M23 4v10h5M9 28V18H4M23 28V18h5"/><rect x="11" y="11" width="10" height="10" rx="2"/>',
 '<path d="M16 3C14 8 6 15 6 20a10 10 0 0020 0c0-5-8-12-10-17Z M10 20q1 6 6 6"/>',
 '<path d="M3 25h26M5 22q-3-6 1-8 5-4 22-8L10 21q-3 2-5 1ZM20 16q4 3 4 8"/>']
$('path').innerHTML=['Flyweights','Pilot valve','Hub oil','Blade pitch'].map((x,i)=>'<button data-link="'+['governor','governor','hub','root'][i]+'" style="color:'+['#f7bd70','#6fe5ce','#ffc467','#94c5ff'][i]+'"><svg viewBox="0 0 32 32">'+icons[i]+'</svg><span>'+x+'</span><b id="stage'+i+'"></b></button>').join('')
let s=initial(),view='',paused=motion.matches,slow=false,focus='',quiz=null,lesson=-1,snapshot='',dragBase,arm=null,dirty=true,lastUpdate=-1
const opt={intact:false,trace:false,labels:true,spin:true,spinner:true,explode:false}
const run=()=>['watch','run'].includes(s.exercise)
const flat=()=>view==='air'||view==='trend'
const invalidate=()=>{dirty=true;arm?.flag()}
const notice=()=>{if(parent!==window)parent.postMessage({view},location.origin==='null'?'*':location.origin)}
function change(v,manual=false){
 if(quiz)opt.labels=true
 if(!tabs.some(b=>b.dataset.view===v))v='system'
 view=v;focus='';quiz=null
 if(manual)lesson=-1
 for(const b of tabs){
   on(b,b.dataset.view===v)
   if(b.dataset.view===v)b.parentElement.scrollLeft=b.offsetLeft-b.parentElement.clientWidth/2+b.clientWidth/2
 }
 for(const k of ['model','leaders','tags','stamp','hint'])$(k).hidden=flat()||!arm
 for(const k of ['.zoom','.tools'])document.querySelector(k).hidden=flat()||!arm
 $('plot').hidden=!flat()
 on($('detail'),false)
 $('intact').hidden=v!=='system'
 $('orient').hidden=v!=='prop'||!arm
 $('spinner').hidden=$('explode').hidden=v!=='prop'
 $('spin').hidden=!['prop','governor'].includes(v)
 $('trace').hidden=!['system','hub','governor','pump'].includes(v)
 $('flowKey').hidden=flat()||!opt.trace||$('trace').hidden||!arm
 if(flat()){charts.init(v);$('probe').addEventListener('input',invalidate)}
 else value('stamp',stamps[v])
 arm?.setView(v)
 if(!arm&&!flat()){
   $('plot').hidden=false
   $('plot').innerHTML='<h2>'+stamps[v]+'</h2><p>3D requires WebGL 2. Explore the part descriptions below, or open Airflow and Trends for live diagrams.</p><div id="fallback"></div>'
   for(const [k,[page]] of Object.entries(parts))if(page===view||view==='system'){
     const b=document.createElement('button');b.textContent=names[k];b.onclick=()=>inspect(k);$('fallback').append(b)
   }
 }
 if(parent===window){try{history.replaceState(null,'','#'+v)}catch{}}
 notice();invalidate()
}
function inspect(k){
 if(!parts[k])return
 if(quiz){
   if(quiz.correct)return
   quiz.result=quiz.key===k?'Correct. '+parts[k][1]:'That is the '+names[k].toLowerCase()+'. Try again.'
   quiz.correct=quiz.key===k
   if(quiz.correct){focus=k;opt.labels=true}
 }else{focus=k;lesson=-1}
 invalidate()
}
function find(){
 let list=arm.keys().filter(k=>view!=='prop'||opt.spinner||k!=='cover')
 if(quiz&&list.length>1)list=list.filter(k=>k!==quiz.key)
 quiz={key:list[Math.floor(Math.random()*list.length)],result:'Select it on the 3D assembly. Drag to turn the model.'}
 focus='';opt.labels=false;lesson=-1;invalidate()
}
function endInfo(){if(quiz)opt.labels=true;quiz=null;focus='';lesson=-1;invalidate()}
function reset(next=initial(),hold=false){
 endInfo();s=next;paused=hold;snapshot='';charts.reset()
 opt.intact=false;opt.explode=false;opt.spinner=true;opt.trace=false
 $('test').value=s.exercise;$('faultMenu').hidden=true
}
function sample(c){
 const keepTrace=opt.trace
 const error=c==='under'?-220:c==='over'?220:0
 reset(initial({rpm:2400+error,target:2400,power:60+(240+error)/17,pitch:21}),true)
 snapshot=c;opt.trace=keepTrace
}
function startLesson(i){
 if(i>=tour.length){reset();slow=false;change('system');return}
 const [v,,,c]=tour[i]
 if(c==='over'||c==='under'){
   reset(initial({target:c==='over'?2100:2700}),true)
 }else reset(c==='prop'||c==='on'||c==='balanced'?initial():preset(c))
 slow=['over','under','loss','tach'].includes(c)
 change(v);lesson=i;opt.labels=true;opt.trace=[1,3,5,6,9].includes(i);readout(sense(s));invalidate()
}
function handleLever(offset){
 if(offset===null){dragBase=null;return}
 if($('lever').disabled||Math.abs(offset)<18)return
 dragBase??=s.target
 $('lever').value=clamp(dragBase+offset,1500,2700);$('lever').dispatchEvent(new Event('input'))
}
function toggle(){
 paused=!paused
 if(!paused)snapshot=''
 invalidate()
}
function action(label,f,bright=false){
 const b=document.createElement('button');b.textContent=label;if(bright)b.className='bright';b.onclick=f;$('extra').append(b)
}
let prevInfo=''
function readout(v){
 let title=v.mode,why=explain(s,v),kicker='GOVERNOR RESPONSE'
 if(run()){
   title=s.cycles===3?'Three cycles complete':'Cycle '+(s.cycles+1)+' of 3'
   kicker=s.exercise==='watch'?'RUN-UP  /  DEMONSTRATION':'RUN-UP  /  YOUR TURN'
   why=s.cycles===3?'Simulated RPM drops of '+s.drops.join(', ')+'. All are between 250 and 500 RPM, as the flight manual wants them. The school’s checklist says at most 500.':s.exercise==='watch'?'Watch the lever move back, then return to HIGH. Compare shaft speed, pilot valve and blade angle.':s.low<1500?'Too far: the drop is more than 500 RPM. Return the lever to HIGH RPM.':s.low<1950?(s.low>1750?'Go on until the drop is at least 250 RPM: below 1,750.':'Enough. Return the lever fully to HIGH RPM and wait for speed to recover.'):s.short?'A drop of only '+s.short+' RPM does not count. The flight manual wants 250 to 500 RPM. Pull the lever further back.':s.deep?'A drop of '+s.deep+' RPM does not count. The limit is 500 RPM. Move the lever back sooner.':'Pull the lever back until its selection falls below the 2,000 RPM shaft speed. Observe pitch and RPM.'
 }
 if(lesson>=0){title=tour[lesson][1];why=tour[lesson][2];kicker='GUIDED TOUR  /  '+(lesson+1)+' OF '+tour.length}
 if(focus){title=names[focus];why=parts[focus][1];kicker='PART INSPECTION'}
 if(quiz){title=names[quiz.key];why=quiz.result;kicker=quiz.correct?'PART FOUND':'FIND THIS PART'}
 value('state',title);value('why',why);value('kicker',kicker)
 const alert=s.rpm>2700.5
 value('limit',alert?'ABOVE 2,700 RPM':snapshot?'HELD · RESUME TO RUN':s.fault==='tach'?'FROZEN DISPLAY':'')
 const code=[lesson,focus,quiz?.key,quiz?.correct,run(),s.exercise,view].join('-')
 if(code===prevInfo)return
 prevInfo=code;$('extra').replaceChildren()
 if(lesson>=0){
   if(lesson>0)action('← Back',()=>startLesson(lesson-1))
   action(lesson===tour.length-1?'Finish':'Next →',()=>startLesson(lesson+1),true)
   action('End tour',()=>{endInfo();slow=false})
 }else if(quiz){
   if(quiz.correct)action('Another part',find,true)
   else action('Show me',()=>{const k=quiz.key;endInfo();inspect(k)})
   action('Done',endInfo)
 }else if(focus){
   const [dest]=parts[focus]
   if(dest!==view)action('Open '+tabs.find(b=>b.dataset.view===dest).textContent+' →',()=>{const k=focus;change(dest);inspect(k)},true)
   action('Back to response',endInfo)
 }else if(run()){
   action(s.exercise==='watch'?'Your turn':'Watch demo',()=>reset(preset(s.exercise==='watch'?'run':'watch')),true)
   action('Exit run-up',()=>reset())
 }
}
function read(v){
 if(!flat())value('stamp',view==='system'?(opt.intact?'Left front · installed':'Left front · section'):view==='pump'?'Looking toward drive pad':view==='governor'?'Governor · upright section':stamps[view])
 value('status',paused?'Paused':s.drive==='off'&&!v.moving?'Stationary':s.drive==='windmill'?'Air drive':'Live model')
 value('selected',fmt(s.target));value('actual',fmt(s.rpm));value('angle',s.pitch.toFixed(1)+'°')
 value('indicated','Indicated '+fmt(v.display)+' RPM');value('delta',(v.error>0?'+':'')+fmt(v.error)+' RPM')
 $('actual').style.color=$('strip').style.background=s.rpm>2700.5?'#ff9582':'var(--mint)'
 $('indicated').style.color=s.fault==='tach'?'#efb3ff':''
 $('strip').style.width=Math.min(100,s.rpm/30)+'%';$('needle').style.left=s.target/30+'%'
 for(const [id,n,t] of [['lever',s.target,fmt(s.target)+' RPM'],['power',s.power,s.drive==='running'?Math.round(s.power)+'%':'Off'],['tas',s.tas,s.tas+' kt']]){
   const el=$(id);el.value=n;el.style.setProperty('--fill',100*(n-el.min)/(el.max-el.min)+'%')
   value(id+'Value',t)
   el.disabled=s.exercise==='watch'||run()&&id!=='lever'||id==='power'&&s.drive!=='running'
 }
 $('quick').value=$('lever').value;$('quick').disabled=$('lever').disabled
 $('quick').style.setProperty('--fill',$('lever').style.getPropertyValue('--fill'))
 value('quickValue',fmt(s.target));value('quickPause',paused?'Resume':'Pause')
 $('flowKey').hidden=flat()||!opt.trace||$('trace').hidden||!arm
 if(!$('flowKey').hidden){
   $('flowKey').querySelector('span').textContent=!v.pump?'Pump stopped':v.loss?'Pressure lost':view==='pump'?(v.flow==='feed'?'Outlet → valve':'Relief → inlet'):v.flow==='feed'?'Pump → hub':v.flow==='drain'?'Hub → sump':view==='hub'?'No net flow':'Relief → inlet'
   $('flowKey').querySelector('b').textContent=view==='pump'&&v.pump&&!v.loss?'Hub · '+v.oil.toLowerCase():v.oil
   $('flowKey').style.color=v.loss?'#ff8768':v.flow==='feed'?'var(--amber)':'var(--mint)'
 }
 for(const b of all('[data-drive]'))on(b,s.drive===b.dataset.drive)
 for(const b of all('[data-cond]'))on(b,snapshot===b.dataset.cond)
 for(const key of Object.keys(opt))on($(key),opt[key])
 on($('slow'),slow)
 $('spin').disabled=!v.moving||opt.explode&&view==='prop'
 if($('spin').disabled)on($('spin'),false)
 value('pause',paused?'▷  Resume':'Ⅱ  Pause')
 $('clear').hidden=!s.fault
 if(s.fault)value('clear','Clear '+({loss:'pressure loss',jam:'pitch jam',tach:'frozen indication'})[s.fault]+' ×')
 ;[v.weights,v.valve,v.oil,v.pitch].forEach((x,i)=>value('stage'+i,x))
 readout(v)
 if(flat())charts.draw(view,s)
}
function simulate(dt){
 step(s,dt);charts.record(s,sense(s));invalidate()
}
let then=performance.now(),next=0
function animate(now){
 const elapsed=Math.min(arm?.soft ? .4 : .12,(now-then)/1000);then=now
 if(!paused&&!$('modal').open&&!document.hidden)step(s,Math.max(0,elapsed)*(slow?.25:1))
 const v=sense(s)
 charts.record(s,v)
 if(dirty||now-lastUpdate>=80&&(!paused||flat())){read(v);lastUpdate=now}
 if(!flat()&&arm&&(dirty||now>=next)){
   arm.render(s,v,{...opt,focus,trace:opt.trace&&!$('trace').hidden,explode:view==='prop'&&opt.explode},dirty);next=now+1000/(arm.soft?15:45)
 }
 dirty=false;requestAnimationFrame(animate)
}
function modal(title,body){
 value('modalLabel',title);$('content').innerHTML=body
 if(!$('modal').open)$('modal').showModal()
}
let q=0
function ask(){
 const [prompt,answer]=questions[q]
 modal('ORAL PRACTICE  /  '+(q+1)+' OF '+questions.length,'<h2>'+prompt+'</h2><p id="answer" hidden>'+answer+'</p><button id="reveal" class="bright">Show answer</button><button id="prevQ">← Back</button><button id="nextQ">Next →</button>')
 $('reveal').onclick=()=>{$('answer').hidden=false;$('reveal').hidden=true}
 $('prevQ').onclick=()=>{q=(q+questions.length-1)%questions.length;ask()}
 $('nextQ').onclick=()=>{q=(q+1)%questions.length;ask()}
}
$('guide').onclick=()=>modal('MODEL GUIDE  /  REFERENCES',guide)
$('oral').onclick=ask;$('close').onclick=()=>$('modal').close()
$('tour').onclick=()=>startLesson(0)
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
for(const b of tabs)b.onclick=()=>change(b.dataset.view,true)
for(const b of all('[data-link]'))b.onclick=()=>{change(b.dataset.link,true);inspect(['weights','valve','chamber','pin'][all('[data-link]').indexOf(b)])}
for(const b of all('[data-drive]'))b.onclick=()=>{
  if(run())reset()
  endInfo();snapshot='';$('test').value='';setDrive(s,b.dataset.drive);paused=false
  if(s.drive==='off')s.tas=0
  if(s.drive==='windmill'&&s.tas===0)s.tas=95
}
for(const b of all('[data-cond]'))b.onclick=()=>sample(b.dataset.cond)
for(const b of all('[data-fault]'))b.onclick=()=>{
  endInfo();snapshot='';s.exercise='';s.fault=b.dataset.fault;s.frozen=s.rpm;paused=false;$('test').value='';$('faultMenu').hidden=true
}
$('clear').onclick=()=>{s.fault='';s.exercise='';$('test').value='';endInfo();paused=false}
$('test').onchange=()=>{reset(preset($('test').value))}
$('runup').onclick=()=>reset(preset('run'))
$('faults').onclick=()=>{$('faultMenu').hidden=!$('faultMenu').hidden;if(!$('faultMenu').hidden)$('faultMenu').scrollIntoView({block:'nearest'})}
$('pause').onclick=toggle
$('step').onclick=()=>{paused=true;snapshot='';simulate(.2)}
$('slow').onclick=()=>{slow=!slow;invalidate()}
$('reset').onclick=()=>{reset();slow=false;opt.labels=true;opt.spin=true;change(view)}
$('plus').onclick=()=>arm.zoom(1.2);$('minus').onclick=()=>arm.zoom(1/1.2);$('center').onclick=()=>arm.frame()
$('find').onclick=find
$('detail').onclick=()=>{const yes=$('detail').getAttribute('aria-pressed')!=='true';on($('detail'),yes);arm.detail(yes);invalidate()}
for(const [id,dir] of [['nose',1],['pilot',-1]])$(id).onclick=()=>{opt.explode=false;invalidate();arm.aim(dir)}
for(const key of Object.keys(opt))$(key).onclick=()=>{
 if(quiz)endInfo()
 if(focus&&['intact','spinner','explode'].includes(key))endInfo()
 opt[key]=!opt[key]
 if(key==='explode'&&opt.explode)opt.spinner=true
 if(key==='trace'){slow=opt.trace;if(opt.trace)opt.intact=false}
 if(key==='intact'&&opt.intact&&opt.trace){opt.trace=false;slow=false}
 invalidate()
}
for(const [key,id] of [['target','lever'],['power','power'],['tas','tas']])$(id).oninput=e=>{
 if(!run()){s.exercise='';$('test').value=''}
 s[key]=Number(e.target.value);paused=false;snapshot='';invalidate()
}
document.addEventListener('keydown',e=>{
 if($('modal').open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select,input'))return
 const k=e.key.toLowerCase()
 if(k===' '&&!e.target.matches('button')){e.preventDefault();toggle()}
 if(k==='l'&&arm)$('labels').click()
 if(k==='h'&&arm)arm.frame()
 if(k==='escape')endInfo()
 if(/^[1-8]$/.test(k))tabs[Number(k)-1].click()
})
$('quick').oninput=()=>{$('lever').value=$('quick').value;$('lever').dispatchEvent(new Event('input'))}
$('quickPause').onclick=toggle;$('quickStep').onclick=()=>$('step').click()
try{arm=assembly($,inspect,handleLever)}catch(e){console.warn('Using the diagram and part index.',e)}
function route(){change(location.hash.slice(1)||'system',true)}
window.addEventListener('hashchange',route);window.addEventListener('resize',invalidate)
route();$('loader').hidden=true;requestAnimationFrame(animate)
