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
function selectTab(name,navigate=true){
 tab=name
 for(let el of document.querySelectorAll('[data-tab]')){
  let on=el.dataset.tab===name
  el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on))
 }
 for(let el of document.querySelectorAll('.area'))el.hidden=name!==el.id
 $('review').hidden=name!=='study'
 $('tip').hidden=['study','inspect'].includes(name)
 if(!navigate)return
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
 $(id+'value').textContent=failed(values(t).f)===9+i?'×':freq(mode,d.channels[i][1])
 }
 }
 const d=menu==='digits'?['0','1','2','3','4','5','6','7','BKSP','BACK']:menu==='xp'?['STBY','ON','ALT','GND','CODE','BACK']:[]
 let html=d.map(n=>'<button data-xp="'+n+'">'+n+'</button>').join('')
 if($('digits').innerHTML!==html)$('digits').innerHTML=html
 $('identBtn').disabled=xp.mode==='STBY'
 $('xpBtn').textContent=xpDisplay()
}
function updatePanel(v,combo){
 syncInputs()
 if(tab==='radios')setRadioUI()
 const i=activeSide(),pk=peaks(v)
 const enabled=combo?rev[i]==='LEAN'&&assist[i]:school()?schoolPage==='LEAN'&&assist[i]:page==='ENGINE'&&lev
 $('leanKey').classList.toggle('on',enabled)
 $('sweep').textContent=sweep?'Pause sweep':'Run sweep'
 $('sweep').disabled=v.bad||v.f===3
 $('peakText').textContent=v.bad?'EGT unavailable':!enabled?'Leaning assist':pk.delta===null?'Scanning EGT':pk.order.length+'/4 peaks   •   Δ '+pk.delta+' °F'
 $('tip').textContent=tab==='motor'?'Use LEAN and move the mixture slider, or run a sweep. The curves are illustrative. The sliders set a baseline and the selected failure can override it.':tab==='radios'?'Tune standby with the MHz and kHz controls. Press ↔ to swap. On the bezel, click the knob center for 1/2, the rim for MHz and the inner ring for kHz.':'Set independent indications or choose a preset. Play advances altitude and heading with vertical speed and bank. The HDG and ALT knobs move the selected bugs.'
 if(!blind&&tab==='study')$('tip').hidden=true
 $('engineKey').textContent=combo?'EIS menu':page==='ENGINE'||schoolPage?'Map':'ENGINE'
 $('engineKey').classList.toggle('on',!!(combo?rev[i]:page==='ENGINE'||schoolPage))
 $('prompt').textContent=menu==='digits'?(xp.draft.length===4?'Code entered. Activation follows in 5 seconds.':'Enter four digits from 0 to 7. Incomplete entries cancel after 10 seconds.'):combo?'Composite display · ENGINE opens the engine strip menu on the working screen.':school()?'FTA menu study · ENGINE then SYSTEM for fuel and time. Key positions are illustrative.':page==='ENGINE'?'Engine page · Compare all four cylinders. LEAN displays simulated peaks. ENGINE returns to the map.':'Select ENGINE for the full engine page. Use the bezel knobs, softkeys or practice panels below.'
 if(blind)$('prompt').textContent='Blind challenge · Compare the instruments, then submit an answer in Case review.'
}
function clearAll(){
 sweep=false;destination=2;routePanel='';sim={...defaults};rx=makeRadios();mic=0;listen=[true,false,true,false];audio()
 hdg=220;setAlt=3500;baro=29.92;source=0;inset=winds=false;brg=[false,false];resetXP()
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
function xpPress(n){xpAction(n);render()}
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
