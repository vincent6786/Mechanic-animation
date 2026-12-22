'use strict'
const $=id=>document.getElementById(id)
const icons={
 share:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8',
 hangar:'M3 21V9l9-6 9 6v12h-4V11H7v10H3ZM7 15h10M7 19h10',
 save:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
 book:'M12 6c-3-2-6-2-10-2v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2Zm0 0v15',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9.2 9a2.9 2.9 0 1 1 4.2 2.6c-1.1.6-1.4 1.2-1.4 2.2M12 17h.01',
 cube:'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
 panel:'M3 4h18a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm9 0v15M5 8h4v5H5zM15 8h4v5h-4zM6 16h2m8 0h2',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
 chevron:'m6 9 6 6 6-6',download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 full:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
 close:'M5 5l14 14M19 5 5 19',play:'M6 4v16l13-8Z'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
const aeroLessons=['flow','prop','spin','ground','yaw','slip','cg','load','power']
const validTopic=t=>typeof t==='string'&&/^[a-z]+(?:\/[1-9])?$/.test(t)&&aeroLessons.includes(t.split('/')[0])
const navLessons=['vor','hsi','ils','gps','hold','arc','track','wind','compass']
const validNav=t=>typeof t==='string'&&/^[a-z]+(?:\/[1-9])?$/.test(t)&&navLessons.includes(t.split('/')[0])
const systems=[
 ['nav','Instrument & Navigation Lab','Avionics','9 lessons and 27 instrument flight cases','Navigation','navigation.webp','IFR instrument navigation training G1000 PFD softkeys CDI VOR HSI arc HSI bearing pointer BRG1 BRG2 ADF NDB GPS WAAS LPV LNAV integrity ILS glide slope glideslope glidepath localizer hold holding patterns direct parallel teardrop arc wind crosswind compass magnetic OBS heading radial intercept tracking transponder XPDR nearest airports inset map traffic minimums'],
 ['aero','Aerodynamics Lab','Aerodynamics','9 experiments and 24 student flight cases','Aerodynamics','aerodynamics.webp','student flight cases loading arm flare baggage CG balance pitch stability boundary layer laminar turbulent flow separation angle of attack AOA left turning tendencies torque gyroscopic precession spiraling slipstream P-factor adverse yaw aileron rudder coordination stall spin autorotation load factor steep turns forward slip sideslip crosswind CG center of gravity stability ground effect wingtip vortices induced drag float power curves reversed command best glide endurance'],
 ['g1000','G1000 Simulator','Avionics','Dual displays and failure scenarios','G1000-Simulator','g1000.png','Garmin PFD MFD EIS radio transponder XPDR alternator avionics'],
 ['architecture','G1000 Architecture','Avionics','Trace sensor data and inject failures','Architecture','architecture.webp','GIA GRS GDC GEA ADC AHRS magnetometer GPS backup PFD MFD sensors avionics'],
 ['engine','IO-360-M1A Engine','Engine','Four-stroke engine cycle','engine','IO-360-M1A.webp','lycoming piston camshaft crankshaft cylinder cutaway'],
 ['propeller','Constant-Speed Propeller','Propeller','Blade pitch and governor action','Propeller','prop.webp','rpm hub oil prop'],
 ['controls','Flight Controls','Airframe','Ailerons, elevator, rudder and trim','Flight-Controls','','primary secondary flaps linkages stick'],
 ['electrical','Electrical System','Electrical','Battery, alternator and bus power','Electrical','','G1000 PFD MFD failure generator voltage'],
 ['fuel','Fuel & Injection','Engine','Fuel tanks, selector and injection servo','Fuel','','pump mechanical electric fuel flow'],
 ['ignition','Dual Magnetos','Engine','Ignition timing and mag checks','Ignition','','spark plugs ignition'],
 ['oil','Oil System','Engine','Oil circulation, cooler and bypass','Oil','','lubrication pressure temperature'],
 ['cabin','Cabin Heat, Ventilation & CO','Airframe','Trace airflow and a muffler leak','Cabin','cabin.webp','carbon monoxide cabin heat exhaust fresh air ventilation defrost'],
 ['cooling','Engine Cooling & Exhaust','Engine','Baffles, cylinder fins and exhaust flow','Cooling','cooling.webp','baffle plenum CHT cooling shroud muffler exhaust'],
 ['starting','Engine Starting','Engine','Cold, warm and flooded starts','Starting','starter.webp','hot starter no spark crank'],
 ['drive','Starter & Combustion','Engine','Starter drive, detonation and preignition','Engine-Lab','','pre-ignition solenoid pinion'],
 ['induction','Induction & Alternate Air','Engine','Intake flow and filter blockage','Induction','','intake bypass alternate air'],
 ['governor','Propeller Governor','Propeller','Governor internals and oil pressure','Propeller-Study','','rpm constant speed flyweights hub'],
 ['pitot','Pitot-Static System','Avionics','Pressure changes and instrument faults','Pitot-Static','','ADC altimeter airspeed VSI blockage climb descent standby instruments'],
 ['brakes','Brake System','Airframe','Toe brakes and parking brake circuit','Brakes','','wheel hydraulics pedal'],
 ['aircraft','DA40-180 Airframe','Airframe','Explore the aircraft in 3D','180','aircraft.webp','diamond landing gear cockpit canopy wings tail']
].map(([id,name,category,desc,base,img,tags])=>{
 const file=base==='engine'?'engine':'DA40-'+base
 const model=({nav:null,aero:null,architecture:null,g1000:null,starting:null,engine:'IO-360-M1A'})[id]
 return {id,name,category,desc,file,img:img||file+'.webp',tags,model:model===undefined?file:model}
})
const byId=id=>systems.find(s=>s.id===id)
const html=s=>'systems/'+s.file+'.html'
const art=s=>'<div class="art '+s.id+'"><img loading="lazy" src="images/'+s.img+'" alt=""></div>'
const categories=['All systems','Engine','Propeller','Airframe','Avionics','Electrical','Aerodynamics']
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('da40:'+key))??fallback}catch{return fallback}}
const store=(key,val)=>{try{localStorage.setItem('da40:'+key,JSON.stringify(val))}catch{}}
let saved=new Set(read('saved',[]).filter(byId)),mode=read('view','grid'),category=0,page='hangar',current=null,returnPage='hangar',previousScroll=0
function favButton(s,btn){
 const yes=saved.has(s.id)
 btn.classList.add('bookmark')
 btn.title=(yes?'Remove from saved • ':'Save ')+s.name
 btn.setAttribute('aria-label',btn.title)
 btn.setAttribute('aria-pressed',String(yes))
 btn.innerHTML=icon('save')
 btn.onclick=()=>{
  if(saved.has(s.id))saved.delete(s.id)
  else saved.add(s.id)
  store('saved',[...saved])
  favButton(s,btn)
  $('savedCount').textContent=saved.size||''
  if(page==='saved'&&!current)library()
 }
}
function layout(view){
 mode=view==='list'?'list':'grid'
 $('cards').className=mode
 for(const v of ['grid','list'])$(v).setAttribute('aria-pressed',String(mode===v))
 store('view',mode)
}
function library(){
 const term=$('search').value.trim().toLowerCase()
 $('savedCount').textContent=saved.size||''
 $('heading').textContent=page==='saved'?'Saved systems':term?'Search results':'System library'
 $('hero').hidden=page!=='hangar'||!!term
 $('filters').innerHTML=categories.map((name,i)=>'<button data-filter="'+i+'" aria-pressed="'+(category===i)+'">'+name+'</button>').join('')
 const matches=systems.filter(s=>(page!=='saved'||saved.has(s.id))&&(!category||s.category===categories[category])&&term.split(/\s+/).every(q=>Object.values(s).join(' ').toLowerCase().includes(q)))
 $('count').textContent=matches.length
 $('cards').innerHTML=''
 for(const s of matches){
  const card=document.createElement('article')
  card.className='card'
  card.innerHTML='<a href="#lab/'+s.id+'">'+art(s)+'<div class="desc"><h3>'+s.name+'</h3><p>'+s.desc+'</p></div></a><button class="icon save"></button>'
  favButton(s,card.querySelector('button'))
  $('cards').append(card)
 }
 if(!matches.length){
  const empty=page==='saved'&&saved.size===0
  $('cards').innerHTML='<div class="empty"><h3>'+(empty?'No saved systems yet':'No matching systems')+'</h3>'+(empty?'Use the bookmark on any system to keep it here.<a class="btn" href="#hangar">Browse systems</a>':'Try a different search or category.<button class="btn" id="clear">Clear filters</button>')+'</div>'
  if($('clear'))$('clear').onclick=()=>{category=0;$('search').value='';library()}
 }
 layout(mode)
}
$('filters').onclick=e=>{
 const btn=e.target.closest('button')
 if(btn){category=Number(btn.dataset.filter);library();$('filters').children[category].focus({preventScroll:true})}
}
$('grid').onclick=()=>layout('grid')
$('list').onclick=()=>layout('list')
$('search').oninput=()=>{
 if(page==='resources'){category=0;location.hash='hangar'}
 else {library();window.scrollTo(0,0)}
}
$('help').onclick=()=>$('guide').showModal()
function show(s,topic){
 if(!current){previousScroll=scrollY;returnPage=page}
 current=s
 document.title=s.name+' · DA40 Systems Lab'
 $('home').hidden=true
 $('viewer').hidden=false
 $('jump').querySelector('span').textContent=s.name
 $('download').href=html(s)
 $('download').download=s.file+'.html'
 favButton(s,$('fav'))
 const frame=document.createElement('iframe')
 frame.title=s.name
 frame.allowFullscreen=true
 frame.src=html(s)+(topic?'#'+topic:'')
 $('stage').replaceChildren(frame)
 $('choices').innerHTML=systems.map(l=>'<a href="#lab/'+l.id+'" '+(s===l?'aria-current="page"':'')+'>'+art(l)+l.name+'</a>').join('')
 window.scrollTo(0,0)
}
function route(){
 const hash=location.hash.slice(1)
 document.querySelectorAll('dialog[open]').forEach(d=>d.close())
 const [path,...parts]=hash.slice(4).split('/'),topic=parts.join('/')
 const s=hash.startsWith('lab/')&&byId(path)
 if(s){show(s,(s.id==='aero'&&validTopic(topic)||s.id==='nav'&&validNav(topic))?topic:'');return}
 const dest=['saved','resources'].includes(hash)?hash:'hangar'
 const restore=current&&dest===returnPage
 if(!restore){
  category=0
  if(page!=='resources'||dest!=='hangar')$('search').value=''
 }
 if(document.fullscreenElement===$('viewer'))document.exitFullscreen().catch(()=>{})
 current=null
 page=dest
 $('stage').replaceChildren()
 $('viewer').hidden=true
 $('home').hidden=false
 $('catalog').hidden=page==='resources'
 $('resources').hidden=page!=='resources'
 document.title=(page==='hangar'?'Hangar':page==='resources'?'Resources':'Saved')+' · DA40 Systems Lab'
 document.querySelectorAll('[data-page]').forEach(a=>{
  if(a.dataset.page===page)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
 library()
 window.scrollTo(0,restore?previousScroll:0)
}
// The offline viewer owns the experiment, while the shell owns the share URL.
window.addEventListener('message',e=>{
 if(!['nav','aero'].includes(current?.id)||e.origin!==location.origin||e.source!==$('stage').querySelector('iframe')?.contentWindow)return
 if(current.id==='nav'){
  if(validNav(e.data?.navigation))history.replaceState(null,'','#lab/nav/'+e.data.navigation)
  return
 }
 const topic=e.data?.lesson
 if(validTopic(topic))history.replaceState(null,'','#lab/aero/'+topic)
})
$('return').onclick=()=>{location.hash=returnPage}
$('jump').onclick=()=>$('switcher').showModal()
$('choices').onclick=e=>{if(e.target.closest('a'))$('switcher').close()}
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await $('viewer').requestFullscreen()}catch{$('full').hidden=true}
}
document.addEventListener('fullscreenchange',()=>{
 if(document.fullscreenElement===$('viewer')&&!current)document.exitFullscreen()
})
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('[data-dismiss]').onclick=()=>d.close()
 d.onclick=e=>{
  const r=d.getBoundingClientRect()
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()
 }
})
document.querySelectorAll('nav a,.logo').forEach(a=>a.onclick=()=>{
 if(a.hash===location.hash){category=0;$('search').value='';library();window.scrollTo(0,0)}
})
document.addEventListener('keydown',e=>{
 if(current||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='/'&&e.target!==$('search')){e.preventDefault();$('search').focus();$('search').select()}
 if(e.key==='Escape'&&e.target===$('search')){$('search').value='';$('search').blur();library()}
})
for(const id of ['controls','electrical','ignition','governor']){
 const s=byId(id)
 const btn=document.createElement('button')
 btn.innerHTML=art(s)+'<span>'+icon('play')+s.name+'</span>'
 btn.onclick=()=>{
  const v=$('movie').querySelector('video')
  v.src='films/'+s.file+'.mp4'
  $('movie').querySelector('h2').textContent=s.name
  $('movie').showModal()
  v.play().catch(()=>{})
 }
 $('movies').append(btn)
}
$('movie').onclose=()=>{const v=$('movie').querySelector('video');v.pause();v.removeAttribute('src');v.load()}
const dl=(href,label,name)=>'<a href="'+href+'" download aria-label="Download '+name+' '+label+'">'+icon('download')+label+'</a>'
$('files').innerHTML=systems.map(s=>'<div class="file"><h3>'+s.name+'</h3>'+dl(html(s),'HTML',s.name)+(s.model?dl('models/'+s.model+'.zip','Model ZIP',s.name):'')+'</div>').join('')
history.scrollRestoration='manual'
window.addEventListener('hashchange',route)
route()

let clearNotice
for(const el of document.querySelectorAll('.share'))el.onclick=async()=>{
 const u=new URL(location.href)
 u.search=''
 u.hash=['aero','nav'].includes(current?.id)?location.hash:current?'lab/'+current.id:page==='resources'?'resources':'hangar'
 const message=current?current.name+' link copied':page==='resources'?'Resources link copied':'Hangar link copied'
 try{
  await navigator.clipboard.writeText(u.href)
  const notice=$('toast')
  ;(document.fullscreenElement||document.body).append(notice)
  notice.textContent=message
  notice.hidden=false
  clearTimeout(clearNotice)
  clearNotice=setTimeout(()=>notice.hidden=true,2600)
 }catch{
  $('manualLink').value=u.href
  $('linkDialog').showModal()
  $('manualLink').select()
 }
}
