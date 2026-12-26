const presets=[[105,0,0,0],[80,700,7,0],[95,-600,-4,0],[105,0,2,25]]
const inputs=[
 ['ias','Airspeed',45,185,1,' kt'],['alt','Altitude',500,10500,100,' ft'],['vs','Vertical speed',-1500,1500,100,' fpm'],['pitch','Pitch',-15,15,1,'°'],['bank','Bank',-45,45,1,'°'],['heading','Heading',0,359,1,'°'],
 ['mp','Manifold pressure',13,29,.5,' inHg','#c4d4df'],['rpm','Propeller speed',2000,2700,10,' RPM','#66aaff'],['mix','Mixture · richer to leaner',0,100,1,'% travel','#ff776c']]
for(let [id,name,min,max,step,unit,color] of inputs){
 let d=document.createElement('div')
 d.innerHTML='<label for="sim'+id+'">'+name+'</label><output id="out'+id+'" for="sim'+id+'"></output><input type="range" id="sim'+id+'" style="--fill:'+(color||mint)+'" min="'+min+'" max="'+max+'" step="'+step+'">'
 $(color?'engineSliders':'flightSliders').append(d)
 $('sim'+id).oninput=e=>{if(id==='mix')sweep=false;sim[id]=+e.target.value;render()}
}
function syncInputs(){
 for(let [id,name,min,max,step,unit] of inputs){
 let input=$('sim'+id),v=sim[id]
 if(+input.value!==v)input.value=v
 $('out'+id).value=id==='heading'?bearing(v):v+unit
 input.style.setProperty('--frac',100*(v-min)/(max-min)+'%')
 }
 $('time').style.setProperty('--frac',5*t+'%')
}
// The three round standby instruments. They read the flight itself, so a G1000 fault does not reach them.
const polar=(r,a)=>xy(r,a-90)
function sbyFace(face){
 return circle(0,0,98,'#35495a')+circle(0,0,94,'#0a1017')+circle(0,0,88,'#111820','#82909b',2)+face
}
const sbyNeedle=(a,len,w,c=white)=>'<g class="needle" transform="rotate('+a+')">'+path('M0 14V'+-len,c,w)+'</g>'+circle(0,0,6,'#82909b')
function sbyTicks(n,from,step,label){
 let s=''
 for(let i=0;i<n;i++){
  const a=from+i*step,major=i%5===0
  s+=path('M'+polar(84,a)+'L'+polar(major?73:78,a),white,major?2:1)
  const name=label(i)
  if(name!==''){const [x,y]=polar(60,a);s+=text(x,y+4,name,white,12)}
 }
 return s
}
function airspeedDial(ias){
 const at=v=>v*1.5-150,band=(r,lo,hi,c,w)=>path('M'+polar(r,at(lo))+'A'+r+' '+r+' 0 '+(at(hi)-at(lo)>180?1:0)+' 1 '+polar(r,at(hi)),c,w)
 return sbyFace(band(82,52,129,green,6)+band(82,129,178,yellow,6)+band(76,49,91,white,4)+path('M'+polar(68,at(178))+'L'+polar(87,at(178)),warn,4)
  +sbyTicks(41,-150,7.5,i=>i%4?'':i*5)+text(0,38,'KIAS',gray,11)+sbyNeedle(at(clamp(ias,0,200)),72,4))
}
function attitudeDial(){
 const k=3
 let card=box(-200,-260,400,260,'#2f74c0')+box(-200,0,400,260,'#6d4524')+box(-200,-1,400,2,white)
 for(let p of [-20,-15,-10,-5,5,10,15,20]){
  const w=p%10?10:22
  card+=box(-w,-p*k-1,2*w,2,white)
  if(!(p%10))card+=text(-w-11,-p*k+4,Math.abs(p),white,10)+text(w+11,-p*k+4,Math.abs(p),white,10)
 }
 let marks=''
 for(let a of [-60,-45,-30,-20,-10,0,10,20,30,45,60])marks+=path('M'+polar(a%30?79:74,a)+'L'+polar(87,a),white,a?2:3)
 return sbyFace('<clipPath id="ball"><circle r="87"/></clipPath><g clip-path="url(#ball)"><g id="horizonCard" transform="rotate('+(-sim.bank)+')"><g transform="translate(0 '+sim.pitch*k+')">'+card+'</g>'+path('M0 -73l-7 13h14Z',white,1,white)+'</g></g>'
  +marks+path('M-52 0h30l10 9M52 0h-30l-10 9',yellow,4)+circle(0,0,4,yellow))
}
// The standby altimeter has its own pressure setting. The G1000 does not change it.
let sbyBaro=29.92,qnh=null
function altimeterDial(alt){
 return sbyFace(sbyTicks(50,0,7.2,i=>i%5?'':i/5)+text(0,-24,'ALT · FT',gray,11)+rect(16,-10,46,20,3,ink,'#82909b')+text(39,5,sbyBaro.toFixed(2),white,12)
  +sbyNeedle(alt/10000*360,42,7,'#c4d4df')+sbyNeedle(alt%1000*.36,76,3))
}
const gauges=[
 ['airspeed','Airspeed','Pitot and static pressure. No electrical power.'],
 ['attitude','Attitude','Electric gyro. The emergency battery drives it for about 1 h 30 min.'],
 ['altimeter','Altimeter','Static pressure. No electrical power. Turn the knob to set the pressure.']]
const knobArt='<svg id="sbyKnob" viewBox="-22 -22 44 44" tabindex="0" role="slider" aria-label="Pressure setting of the standby altimeter" aria-valuemin="28" aria-valuemax="31"><title>Turn: standby pressure setting</title>'
 +circle(0,0,20,'#0a1017','#82909b',1.5)+'<g id="sbyGrip">'+Array.from({length:18},(_,i)=>path('M'+polar(15,i*20)+'L'+polar(19,i*20),'#6d7d8a',2)).join('')+circle(0,0,14,'#2b3843','#82909b',1)+path('M0 -5V-13',white,2.5)+'</g></svg>'
$('gauges').innerHTML=gauges.map(([id,name,line])=>'<figure><div class="dial"><svg id="sby-'+id+'" viewBox="-100 -100 200 200" role="img" aria-label="Standby '+name.toLowerCase()+' indicator"></svg>'+(id==='altimeter'?knobArt:'')+'</div><figcaption>'+line+'</figcaption></figure>').join('')
function drawStandby(v){
 const {alt,hdg}=aircraft(),own=alt+Math.round((sbyBaro-baro)*100)*10
 $('sby-airspeed').innerHTML=airspeedDial(v.ias)
 $('sby-attitude').innerHTML=attitudeDial()
 $('sby-altimeter').innerHTML=altimeterDial(own)
 $('compassLine').textContent='Compass '+bearing(hdg)
 $('sbyKnob').setAttribute('aria-valuenow',sbyBaro.toFixed(2))
 const dark=dead(),a=baro.toFixed(2),b=sbyBaro.toFixed(2),both=a===b&&b===qnh
 $('baroText').textContent=(qnh?both?'Both set to '+qnh+'. ':'Altimeter '+qnh+'. Set both: the BARO knob of the PFD and the knob of the standby altimeter. ':'')
  +(dark?'Standby '+b+'. The G1000 is dark.':'G1000 '+a+' · standby '+b+(a===b?both?' · they agree.':'':' · they read '+Math.abs(own-alt)+' ft apart.'))
 $('baroText').className=both?'good':a===b||dark?'':'off'
}
function turnStandby(steps){sbyBaro=clamp(Math.round(sbyBaro*100+steps)/100,28,31);render()}
{
 // Drag around the knob: 0.01 in for every 10 degrees. A click on its right or left half, the wheel and the arrow keys work too.
 const knob=$('sbyKnob');let last=null,sum=0,done=0,turned=0
 const angle=e=>{const b=knob.getBoundingClientRect();return Math.atan2(e.clientY-b.top-b.height/2,e.clientX-b.left-b.width/2)*180/Math.PI}
 const show=()=>$('sbyGrip').setAttribute('transform','rotate('+turned+')')
 const step=n=>{turned+=n*10;show();turnStandby(n)}
 knob.onpointerdown=e=>{if(e.button)return;last=angle(e);sum=done=0;knob.setPointerCapture(e.pointerId)}
 knob.onpointermove=e=>{
  if(last===null)return
  const a=angle(e),d=(a-last+540)%360-180
  last=a;sum+=d;turned+=d;show()
  const n=Math.trunc(sum/10)
  if(n!==done){turnStandby(n-done);done=n}
 }
 knob.onpointerup=e=>{
  if(last!==null&&Math.abs(sum)<4){const b=knob.getBoundingClientRect();step(e.clientX<b.left+b.width/2?-1:1)}
  last=null
 }
 knob.onpointercancel=()=>{last=null}
 knob.onkeydown=e=>{
  const n={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:10,PageDown:-10}[e.key]
  if(n){e.preventDefault();step(n)}
 }
 knob.addEventListener('wheel',e=>{e.preventDefault();step(e.deltaY<0?1:-1)},{passive:false})
}
$('baroTask').onclick=()=>{
 do qnh=(29.4+Math.floor(Math.random()*111)/100).toFixed(2);while(qnh===baro.toFixed(2)||qnh===sbyBaro.toFixed(2))
 render()
}
function selectTab(name,navigate=true){
 tab=name
 for(let el of document.querySelectorAll('[data-tab]')){
  let on=el.dataset.tab===name
  el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on))
 }
 for(let el of document.querySelectorAll('.area'))el.hidden=name!==el.id
 $('review').hidden=name!=='study'
 $('tip').hidden=['study','standby','inspect'].includes(name)
 if(!navigate)return
 tell()
 const f=values(t).f
 if(name==='motor'&&!back&&!failed(f)){
  if($('deck').dataset.layout==='pfd')setLayout(innerWidth<680?'mfd':'both')
  if(school())schoolPage='ENGINE'
  else page='ENGINE'
 }
 if(name==='radios'&&$('deck').dataset.layout==='mfd'&&!back&&!failed(f))setLayout(innerWidth<680?'pfd':'both')
 render()
}
function activeSide(){
 const lost=failed(values(t).f)
 return lost===9?1:lost===10?0:back&&$('deck').dataset.layout==='pfd'?0:1
}
function showLean(force){
 const i=activeSide(),combo=back||!!failed(values(t).f)
 if(combo||school()){
  if(combo)rev[i]='LEAN';else schoolPage='LEAN'
  assist[i]=force||!assist[i]
 }else{page='ENGINE';lev=force||!lev}
 if(!combo&&$('deck').dataset.layout==='pfd')setLayout(innerWidth<680?'mfd':'both')
 render()
}
function setRadioUI(){
 for(let mode of ['COM','NAV']){
 const d=rx[mode]
 for(let i=0;i<2;i++){
 const id=mode+i
 $(id+'sel').classList.toggle('on',i===d.tune)
 $(id+'value').textContent=dead()||failed(values(t).f)===9+i?'×':freq(mode,d.channels[i][1])
 }
 }
 if(xpOff()&&(menu==='xp'||menu==='digits'))closeMenu()
 const d=menu==='digits'?['0','1','2','3','4','5','6','7','BKSP','BACK']:menu==='xp'?['STBY','ON','ALT','GND','CODE','BACK']:[]
 let html=d.map(n=>'<button data-xp="'+n+'">'+n+'</button>').join('')
 if($('digits').innerHTML!==html)$('digits').innerHTML=html
 $('identBtn').disabled=xp.mode==='STBY'||xpOff();$('xpBtn').disabled=$('vfrBtn').disabled=xpOff()
 $('xpBtn').textContent=xpDisplay()
}
function updatePanel(v,combo){
 syncInputs()
 if(tab==='standby')drawStandby(v)
 if(tab==='radios')setRadioUI()
 const i=activeSide(),pk=peaks(v)
 const enabled=combo?rev[i]==='LEAN'&&assist[i]:school()?schoolPage==='LEAN'&&assist[i]:page==='ENGINE'&&lev
 $('leanKey').classList.toggle('on',enabled)
 $('sweep').textContent=sweep?'Pause sweep':'Run sweep'
 $('sweep').disabled=v.bad||v.f===3||dead()
 $('peakText').textContent=v.bad||dead()?'EGT unavailable':!enabled?'Leaning assist':pk.delta===null?'Scanning EGT':pk.order.length+'/4 peaks   •   Δ '+pk.delta+' °F'
 $('tip').textContent=tab==='motor'?'Use LEAN and move the mixture slider, or run a sweep. The curves are illustrative. The sliders set a baseline and the selected failure can override it.':tab==='radios'?'Tune standby with the MHz and kHz controls. Press ↔ to swap. On the bezel, click the knob center for 1/2, the rim for MHz and the inner ring for kHz.':'Set independent indications or choose a preset. Play advances altitude and heading with vertical speed and bank. The HDG and ALT knobs move the selected bugs.'
 if(!blind&&tab==='study')$('tip').hidden=true
 $('engineKey').textContent=combo?'EIS menu':page==='ENGINE'||schoolPage?'Map':'ENGINE'
 $('engineKey').classList.toggle('on',!!(combo?rev[i]:page==='ENGINE'||schoolPage))
 $('prompt').textContent=menu==='digits'?(xp.draft.length===4?'Code entered. Activation follows in 5 seconds.':'Enter four digits from 0 to 7. Incomplete entries cancel after 10 seconds.'):dead()?'Both displays are dark. Use the standby instruments and the compass.':combo?'Composite display · ENGINE opens the engine strip menu on the working screen.':school()?'School menu study · ENGINE then SYSTEM for fuel and time. Key positions are illustrative.':page==='ENGINE'?'Engine page · Compare all four cylinders. LEAN displays simulated peaks. ENGINE returns to the map.':'Select ENGINE for the full engine page. Use the bezel knobs, softkeys or practice panels below.'
 if(blind)$('prompt').textContent='Blind challenge · Compare the instruments, then submit an answer in Case review.'
}
function clearAll(){
 sweep=false;destination=2;routePanel='';sim={...defaults};rx=makeRadios();mic=0;listen=[true,false,true,false];audio()
 hdg=220;setAlt=3500;baro=sbyBaro=29.92;qnh=null;source=0;inset=winds=false;brg=[false,false];resetXP()
 range=2;terrain=roads=true;declutter=0;page='MAIN';schoolPage='';fuelEst=32;spent=8.2
 $('profile').value='guide';selectTab('flight',false);start(0);playing=false;setLayout(innerWidth<680?'pfd':'both');render()
}
$('panels').onclick=e=>{if(e.target.dataset.tab)selectTab(e.target.dataset.tab)}
$('flight').onclick=e=>{
 let n=e.target.dataset.pose
 if(n==null)return
 ;[sim.ias,sim.vs,sim.pitch,sim.bank]=presets[+n];render()
}
$('restore').onclick=clearAll
$('leanKey').onclick=()=>{sweep=false;showLean(false)}
$('sweep').onclick=()=>{sweep=!sweep;if(sweep){if(sim.mix===100)sim.mix=0;showLean(true)}render()}
$('rich').onclick=()=>{sweep=false;sim.mix=0;render()}
for(let mode of ['COM','NAV'])for(let i=0;i<2;i++){
 const id=mode+i,d=document.createElement('div')
 d.className='row'
 d.innerHTML='<button id="'+id+'sel">'+mode+(i+1)+'</button><b id="'+id+'value"></b>'+['M-','M+','k-','k+','swap'].map((cmd,j)=>'<button data-cmd="'+cmd+'" aria-label="'+id+' '+cmd+'">'+['− MHz','+ MHz','− k','+ k','↔'][j]+'</button>').join('')
 $('radioControls').append(d)
 d.onclick=e=>{if(e.target.tagName!=='BUTTON')return;rx[mode].tune=i;if(e.target.dataset.cmd)radioKey(mode+':'+e.target.dataset.cmd);render()}
}
function xpPress(n){if(!dead())xpAction(n);render()}
$('xpBtn').onclick=()=>xpPress('XPDR')
$('identBtn').onclick=()=>xpPress('IDENT')
$('vfrBtn').onclick=()=>xpPress('VFR')
$('digits').onclick=e=>{if(e.target.dataset.xp)xpPress(e.target.dataset.xp)}
setInterval(()=>{
 const time=now();let repaint=menu==='timer'&&timerOn
 if(xp.due&&xp.due<=time){
  if(xp.draft.length===4){xp.code=xp.draft;xp.old=''}
  closeMenu();repaint=true
 }
 if(xp.ident&&xp.ident<=time){xp.ident=0;repaint=true}
 if(sweep&&!document.hidden){
  sim.mix=Math.min(100,sim.mix+1)
  if(sim.mix===100)sweep=false
  repaint=true
 }
 if(repaint)render()
},100)
document.addEventListener('keydown',e=>{
 if(e.target.closest('input,select,button,dialog')||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return
 if(menu==='digits'&&/^[0-7]$/.test(e.key)){xpPress(e.key);return}
 const key=e.key.toLowerCase()
 if(key===' '){e.preventDefault();$('play').click()}
 if(key==='e')$('engineKey').click()
 if(key==='b')$('backup').click()
 if(['1','2','3'].includes(key)){setLayout(['both','pfd','mfd'][+key-1]);render()}
})
selectTab('flight',false)
if(innerWidth<680)setLayout('pfd')
