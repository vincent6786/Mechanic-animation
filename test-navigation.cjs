// Exercise the same script embedded in the downloadable classroom viewer.
// Rendering is optional. Set NAV_PAINT=1 to use @napi-rs/canvas, NAV_THUMB=1 to rebuild the hangar art.
const fs=require('node:fs'),assert=require('node:assert/strict')
const file=fs.readFileSync('public/systems/DA40-Navigation.html','utf8')
const canvas=process.env.NAV_PAINT||process.env.NAV_THUMB?require('@napi-rs/canvas'):null
const ids={},create=id=>ids[id]={
 id,style:{},dataset:{},classList:{toggle(){}},children:[],open:false,clientWidth:510,clientHeight:id==='aux'?164:445,offsetLeft:0,
 parentNode:{querySelectorAll(){return[]}},setAttribute(k,v){this[k]=v},
 getContext(){return this.ctx},getBoundingClientRect:()=>({left:0,top:0,width:720,height:660}),setPointerCapture(){},showModal(){this.open=true},close(){this.open=false},scrollIntoView(){},
 set innerHTML(t){this.html=t;for(const m of t.matchAll(/ id="([A-Za-z0-9_]+)"/g))create(m[1]);this.children=[...t.matchAll(/<button/g)].map(()=>({offsetLeft:0,clientWidth:85,setAttribute(){}}))},
 get innerHTML(){return this.html||''}
}
for(let p of file.split('<script>')[0].matchAll(/ id="([A-Za-z0-9_]+)"/g))create(p[1])
const noop=()=>{},mock=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||noop})
for(const id of ['monitor','instrument','map'])ids[id].ctx=canvas?canvas.createCanvas(750,680).getContext('2d'):mock
const env={window:{matchMedia:()=>({matches:false}),addEventListener:noop},location:{hash:'',origin:'null'},parent:{postMessage:noop},document:{getElementById:k=>ids[k],fonts:{ready:Promise.resolve()},addEventListener:noop},requestAnimationFrame:noop,devicePixelRatio:1,ResizeObserver:class{observe(){}},assert,canvas,fs,process}
function checks(){
 let n=0
 const near=(x,y,t=.001)=>assert(Math.abs(x-y)<t,x+' vs '+y)
 function pointers(){
  // Cycle order of the BRG1 and BRG2 softkeys.
  location.hash='#vor/1';route();s.brg1=s.brg2='off'
  for(const [key,k,order] of [['BRG1','brg1',['nav1','gps','adf','off']],['BRG2','brg2',['nav2','gps','adf','off']]])
   for(const src of order.concat(order[0])){actionClick(key);assert.equal(s[k],src)}
  let b=nav(initial('vor',{x:0,y:0})).brg[0]
  assert.equal(fix(b.dist),'0.0');assert.equal(b.ident,'SAC');assert.equal(b.label,'NAV1');assert.equal(b.angle,null)
  b=nav(initial('vor',{x:9.49,y:9.91})).brg[0];near(b.dist,13.7,.1);assert.equal(b.ident,'SAC')
  b=nav(initial('vor',{nav1:3})).brg[0];assert(!b.data&&b.angle===null&&b.dist===null)
  b=nav(initial('vor',{fail:'nav'})).brg[0];assert(!b.data)
  // A localizer frequency removes the pointer and its window.
  assert.equal(nav(initial('vor',{nav1:2})).brg[0],null)
  assert.equal(nav(initial('vor',{nav2:2,brg2:'nav2'})).brg[1],null)
  b=nav(initial('vor',{x:0,y:-10,brg2:'adf'})).brg[1];near(delta(b.angle),0,.5);assert.equal(b.ident,'365');assert.equal(b.label,'ADF');near(b.dist,5.5)
  assert(nav(initial('vor',{x:0,y:-64,brg2:'adf'})).brg[1].data)
  for(const setup of [{x:0,y:-65},{fail:'adf'},{adf:1}]){b=nav(initial('vor',{brg2:'adf',...setup})).brg[1];assert(!b.data&&b.angle===null)}
  b=nav(initial('vor',{brg2:'gps',x:3,y:4})).brg[1];assert.equal(b.ident,'FIX A');near(b.dist,5)
  assert(!nav(initial('vor',{brg2:'gps',fault:'pos'})).brg[1].data)
  assert.equal(nav(initial('vor',{brg1:'off'})).brg[0],null)
 }
 // Drags on the PFD and zoom on the plan. The fake display is 720 by 660, so client and drawing coordinates agree.
 function byHand(){
  const m=$('monitor'),at=(x,y,more)=>({clientX:x,clientY:y,pointerId:1,pointerType:'mouse',button:0,preventDefault(){},...more})
  const around=(a,r)=>[360+r*sin(a),475-r*cos(a)]
  const pull=(from,to,more)=>{m.onpointerdown(at(...from,more));m.onpointermove(at(...from,more));m.onpointermove(at(...to,more));m.onlostpointercapture()}
  location.hash='#vor/1';route();pfdHits=[]
  Object.assign(s,{hdg:0,bug:60,source:1,crs:200,alt:3000,sel:4000,tas:100,vs:0,bank:0,ap:false})
  pull(around(300,120),around(330,120));near(s.hdg,330);near(s.bug,60);near(s.crs,200)
  pull(around(delta(s.bug-s.hdg),150),around(delta(s.bug-s.hdg)+25,150));near(s.bug,85)
  pull(around(delta(s.crs-s.hdg),100),around(delta(s.crs-s.hdg)-40,100));near(s.crs,160);near(s.hdg,330)
  pull([610,200],[610,252]);near(s.alt,3100);pull([100,200],[100,252]);near(s.tas,110)
  pull([680,185],[680,140]);near(s.vs,1000);s.vs=0
  pull([300,150],[350,200]);near(s.bank,10);near(s.vs,600)
  pull([600,72],[600,58]);near(s.sel,4100)
  m.onwheel(at(600,72,{deltaY:-100}));near(s.sel,4200);m.onwheel(at(610,240,{deltaY:100}));near(s.alt,3090)
  // Touch leaves the horizon to page scrolling. With the autopilot on, only bugs, course and tapes move.
  const b=s.bank;pull([300,150],[380,150],{pointerType:'touch'});near(s.bank,b)
  const h=s.hdg;s.ap=true;pull(around(300,120),around(330,120));near(s.hdg,h);assert.equal(gripAt(300,150),undefined);s.ap=false
  // GPS drives the course unless OBS is on.
  s.source=0;s.obs=false;assert.notEqual(gripAt(...around(delta(course(s)-s.hdg),100)),'course');s.obs=true;assert.equal(gripAt(...around(delta(course(s)-s.hdg),100)),'course');s.obs=false
  s.hsiArc=true;assert.equal(gripAt(360,400),'hdg');s.hsiArc=false
  assert.equal($('tip').hidden,true)
  const p=$('map'),z=view.zoom;p.onwheel(at(200,200,{deltaY:-200}));assert(view.zoom>z*1.2)
  mapInfo={center:[0,0],sc:20,world:(x,y)=>[x/20,-y/20]};area.map={w:720,h:660}
  p.onpointerdown(at(200,200,{pointerId:1}));p.onpointerdown(at(300,200,{pointerId:2}));const z2=view.zoom,x=s.x
  p.onpointermove(at(400,200,{pointerId:2}));near(view.zoom,Math.min(9,z2*2),.01);near(s.x,x)
  p.onlostpointercapture({pointerId:1});p.onlostpointercapture({pointerId:2})
 }
 function waas(){
 // Text drawn on the PFD for a GPS setup.
  const drawn=setup=>{
   const text=[],a=initial('gps',{...gps,...setup}),g=new Proxy({fillText:t=>text.push(t),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})
   pfd(g,a,nav(a));return {a,text,q:nav(a),g:integrity(a)}
  }
  for(const [phase,scale] of [['DPRT',.3],['TERM',1],['ENR',2],['LPV',.3],['MAPR',.3]]){
   const d=drawn({phase});near(d.q.fs,scale);assert.equal(d.g.annunciation,phase);assert(d.text.includes(phase));assert.equal(d.g.message,'')
  }
  // GPS messages are Alerts window advisories, never a banner over the attitude indicator.
  const has=(d,m)=>gpsMessages(d.a).some(([,t])=>t.startsWith(m)),noBanner=d=>assert(!d.text.some(t=>/ABORT APR|APR DWNGRADE/.test(t)))
  // Downgrade: message before the final approach, LNAV on it.
  let d=drawn({phase:'TERM',fault:'waas'});assert(has(d,'APR DWNGRADE')&&d.text.includes('TERM'));noBanner(d)
  d=drawn({phase:'LPV',fault:'waas'});assert(d.text.includes('LNAV')&&has(d,'APR DWNGRADE')&&!d.text.includes('LPV'));near(d.q.fs,.3);assert(d.q.valid);noBanner(d)
  // Integrity lost after the final approach fix.
  for(const setup of [{fault:'integrity'},{sats:4},{geometry:'poor'}]){
   d=drawn({phase:'LPV',...setup});assert(d.text.includes('LOI')&&has(d,'ABORT APR')&&!d.text.includes('LPV'));assert(d.q.valid&&!d.g.flagged);near(d.q.fs,1);noBanner(d)
  }
  d=drawn({phase:'ENR',fault:'integrity'});assert(d.text.includes('LOI')&&!has(d,'ABORT APR'))
  d=drawn({phase:'LPV',fault:'pos'});assert(d.text.includes('GPS NAV LOST')&&has(d,'GPS NAV LOST')&&!d.q.valid&&d.q.why==='GPS NAV LOST'&&!d.text.includes('LOI'))
  assert(!drawn({phase:'LPV'}).text.includes('LOI'))
 }
 function controlsAndKeys(){
  const labels=()=>softIds.map(id=>$(id).textContent)
  let now=1000;clockNow=()=>now
  location.hash='#vor/1';route()
  const top=['','INSET','','PFD','','CDI','ADF','XPDR','IDENT','TMR/REF','NRST','ALERTS']
  assert.deepEqual(labels(),top);assert($('sk4').disabled)
  assert(!$('sk1').disabled&&$('sk1').title==='Inset map softkeys'&&!$('sk3').disabled)
  softPress(3)
  assert.deepEqual(labels(),['SYN VIS','DFLTS','WIND','','BRG1','HSI FMT','BRG2','','ALT UNIT','STD BARO','BACK','ALERTS'])
  assert(!$('sk4').disabled&&!$('sk6').disabled&&!$('sk10').disabled&&$('sk0').disabled)
  softPress(10);assert.deepEqual(labels(),top)
  softPress(3);now+=44000;softTimeout();assert.equal(softLevel,'pfd')
  softPress(4);now+=44000;softTimeout();assert.equal(softLevel,'pfd')
  now+=1000;softTimeout();assert.equal(softLevel,'top');assert.deepEqual(labels(),top)
  softPress(5);softPress(5);assert.equal(s.source,0)
  assert.equal($('sk4').textContent,'OBS');assert(!$('sk4').disabled)
  softPress(4);assert(s.obs);softPress(4);assert(!s.obs)
  softPress(6);assert($('modal').open);$('modal').close()
  // PUSH HDG, PUSH CRS and Direct-To.
  s.hdg=123;actionClick('pushHDG');assert.equal(s.bug,123)
  s.x=3;s.y=-4;s.leg=10;actionClick('pushCRS');assert.equal(s.leg,10);assert(!s.obs)
  actionClick('OBS');actionClick('pushCRS');near(s.obsCourse,wrap(atan(-3,4)),.6);assert(s.obs)
  actionClick('directTo');assert(!s.obs&&s.direct);near(s.leg,atan(-3,4))
  actionClick('CDI');assert.equal(s.source,1);s.crs=200;actionClick('pushCRS');assert.equal(nav(s).flag,'TO');near(nav(s).dev,0,.06)
  location.hash='#ils/1';route();s.crs=40;actionClick('pushCRS');assert.equal(s.crs,0)
 }
 function g1000(){
  let now=Date.UTC(2026,0,1,12,0,0);clockNow=()=>now
  const labels=()=>softIds.map(id=>$(id).textContent)
  const painted=()=>{
   const text=[],g=new Proxy({fillText:t=>text.push(String(t)),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})
   pfd(g,s,nav(s));return text
  }
  const open=(hash,setup={})=>{location.hash=hash;route();Object.assign(s,setup);refresh()}
  const wait=ms=>{now+=ms;tick();softTimeout()}
  const type=digits=>{for(const d of digits)softPress(+d)}
  // Transponder: softkey positions from the Pilot's Guide figure.
  open('#vor/1')
  softPress(7)
  assert.deepEqual(labels(),['','','STBY','ON','ALT','GND','VFR','CODE','IDENT','','BACK','ALERTS'])
  assert.equal($('sk4')['aria-pressed'],'true');assert(painted().includes('1200')&&painted().includes('ALT'))
  softPress(7)
  assert.deepEqual(labels(),['0','1','2','3','4','5','6','7','IDENT','BKSP','BACK','ALERTS'])
  type('4321');assert.equal(s.xpdr.code,'1200');assert(painted().includes('4321'))
  wait(4999);assert.equal(s.xpdr.code,'1200');wait(1);assert.equal(s.xpdr.code,'4321');assert.equal(s.xpdr.entry,null)
  type('77');assert(painted().includes('77__'));wait(9999);assert.equal(s.xpdr.entry,'77');wait(1);assert.equal(s.xpdr.entry,null);assert.equal(s.xpdr.code,'4321')
  type('56');softPress(9);assert.equal(s.xpdr.entry,'5');type('012');wait(5000);assert.equal(s.xpdr.code,'5012')
  softPress(10);assert.equal(softLevel,'xpdr')
  softPress(6);assert.equal(s.xpdr.code,'1200');softPress(6);assert.equal(s.xpdr.code,'5012')
  softPress(8);assert.equal(softLevel,'top');assert(painted().includes('IDNT'))
  wait(17999);assert(painted().includes('IDNT'));wait(1);assert(!painted().includes('IDNT'))
  softPress(7);softPress(2);assert.equal(s.xpdr.mode,'STBY');assert($('sk8').disabled);softPress(8);actionClick('IDENT')
  assert(!painted().includes('IDNT')&&painted().includes('STBY'))
  softPress(7);type('1');wait(45000);assert.equal(softLevel,'top');assert.equal(s.xpdr.entry,null)
  // Generic timer through the FMS knobs: up, then a countdown through zero.
  open('#vor/1')
  softPress(9);assert.equal(s.win,'tmr');assert(painted().includes('REFERENCES')&&painted().includes('START?'))
  fmsKey('ent');assert(painted().includes('STOP?'));sim(s,12);assert.equal(timerText(s),'00:00:12')
  fmsKey('ent');assert(painted().includes('RESET?'));fmsKey('ent');assert.equal(timerText(s),'00:00:00')
  fmsKey('left');fmsKey('inc');assert.equal(s.timerDir,-1);fmsKey('left');fmsKey('inc',10);assert.equal(timerText(s),'00:00:10')
  fmsKey('ent');fmsKey('ent');fmsKey('ent');sim(s,4);assert.equal(timerText(s),'00:00:06')
  fmsKey('ent');fmsKey('ent');assert.equal(timerText(s),'00:00:10')
  fmsKey('ent');sim(s,14);assert(s.timerRolled);assert.equal(timerText(s),'00:00:04');sim(s,3);assert.equal(timerText(s),'00:00:07')
  fmsKey('ent');fmsKey('ent');assert.equal(timerText(s),'00:00:00')
  fmsKey('clr');assert.equal(s.win,null)
  // Reference speeds and flags.
  open('#vor/1',{tas:65})
  assert.deepEqual(vDefaults,{glide:73,vr:59,vx:64,vy:67})
  const flags=()=>painted().filter(t=>/^[GRXY]$/.test(t)).sort().join('')
  assert.equal(flags(),'')
  actionClick('TMR');s.cur='vyOn';fmsKey('inc');assert.equal(flags(),'Y');fmsKey('dec');assert.equal(flags(),'')
  fmsKey('menu');fmsKey('ent');assert.equal(flags(),'GRXY')
  fmsKey('menu');fmsKey('right');fmsKey('ent');assert.equal(flags(),'')
  s.cur='vy';fmsKey('inc');assert.equal(s.refs.vy.v,68);assert(painted().includes('*'))
  fmsKey('menu');fmsKey('right');fmsKey('right');fmsKey('ent');assert.equal(s.refs.vy.v,67);assert(!painted().includes('*'))
  // Barometric minimums: entry, colours and rearming.
  open('#vor/1',{alt:5000})
  actionClick('TMR');s.cur='min';fmsKey('inc');assert.equal(s.minimums,0);fmsKey('right');fmsKey('inc',100);assert.equal(s.minimums,1000)
  for(const [above,color] of [[2600,null],[2400,'#66dfff'],[90,'#ffffff'],[0,'#ffdd22']]){
   s.alt=1000+above;refresh();assert.equal(minColor(s),color,above+' ft above');assert.equal(painted().includes('BARO MIN'),color!==null)
  }
  const fly=a=>{s.alt=a;minimumsUpdate(s);const cue=s.minCue;s.minCue=false;return cue}
  // p. 73: nothing until the aircraft has been 150 ft above, one alert at the MDA, disabled again at 50 ft above.
  setMinimums(s,1000);assert(!fly(1140)&&!fly(990),'inhibited until 150 ft above');assert(!fly(1149)&&!fly(990))
  assert(!fly(1150)&&!fly(1001)&&fly(1000),'armed at 150 ft above');assert(!fly(990),'one alert')
  assert(!fly(1049)&&!fly(990));assert(!fly(1050)&&!fly(990),'disabled 50 ft above');assert(!fly(1149)&&!fly(990))
  assert(!fly(1150)&&fly(990),'armed again only from 150 ft above')
  // A climb before reaching the MDA does not disable alerting.
  assert(!fly(1200)&&!fly(1020)&&!fly(1090)&&fly(1000))
  // On the ground there is no alert.
  setMinimums(s,0);assert(!fly(200)&&!fly(0));setMinimums(s,1000)
  setMinimums(s,null);assert.equal(minColor(s),null)
  // Nearest airports.
  open('#vor/1',{x:0,y:0})
  let list=nearest(s);assert.deepEqual(list.slice(0,2).map(a=>a.id),['KSAC','F72']);assert.equal(fix(list[0].dist),'5.0');assert.equal(list.length,25)
  open('#vor/1',{x:9.49,y:9.91});list=nearest(s);assert.equal(list[0].id,'KMHR');assert.equal(fix(list[0].dist),'0.0')
  softPress(10);assert.equal(s.win,'nrst');assert(!s.nrst.on)
  const shown=()=>{const t=painted();return list.map(a=>a.id).filter(id=>t.includes(id))}
  assert.deepEqual(shown(),list.slice(0,3).map(a=>a.id))
  fmsKey('inc');assert(!s.nrst.on);fmsKey('crsr');for(let i=0;i<3;i++)fmsKey('inc')
  assert.equal(s.nrst.id,list[3].id);assert.deepEqual(shown(),list.slice(1,4).map(a=>a.id))
  for(let i=0;i<3;i++)fmsKey('dec')
  fmsKey('right');assert.equal(s.nrst.part,'com');fmsKey('ent');assert.equal(s.com1Stby,'120.650');assert(painted().includes('120.650'))
  fmsKey('left');fmsKey('ent');let t=painted();assert(t.includes('AIRPORT INFORMATION')&&t.includes('PUBLIC')&&t.includes('98FT')&&t.includes('BACK'))
  fmsKey('ent');assert(!s.nrst.info);assert.equal(s.nrst.id,list[1].id)
  fmsKey('clr');assert.equal(s.win,null)
  // A click on a field places the cursor there.
  softPress(10);painted();{const h=pfdHits.find(h=>h[4]==='com:'+list[2].id);pfdClick(h[0]+2,h[1]+2)}assert(s.nrst.on&&s.nrst.id===list[2].id&&s.nrst.part==='com')
  // Only one window is open at a time.
  softPress(9);assert.equal(s.win,'tmr');softPress(11);assert.equal(s.win,'alerts');softPress(10);assert.equal(s.win,'nrst');softPress(10);assert.equal(s.win,null)
  // Direct-To an airport.
  open('#vor/1',{x:0,y:0,source:0,brg1:'gps'})
  actionClick('NRST');fmsKey('crsr');list=nearest(s);for(let i=list.findIndex(a=>a.id==='KMHR');i;i--)fmsKey('inc')
  assert.equal($('directTo').title,'Direct-To KMHR')
  actionClick('directTo');assert.equal(s.wpt.code,'KMHR');near(s.leg,atan(9.49,9.91));assert(painted().includes('D→ KMHR'))
  let q=nav(s);assert.equal(q.st.code,'KMHR');assert.equal(q.brg[0].ident,'KMHR');near(q.brg[0].dist,Math.hypot(9.49,9.91));near(q.dev,0)
  s.x=1;actionClick('NRST');assert.equal(s.win,null);actionClick('directTo');assert.equal(s.wpt.code,'FIX A')
  open('#vor/1');assert.equal(s.wpt.code,'FIX A')
  // Alerts: ADVISORY, acknowledge, inverse ALERTS, removal and INTEG OK.
  open('#gps/1');assert.equal($('sk11').textContent,'ALERTS');assert.equal($('sk11').dataset.state,'')
  s.fault='integrity';refresh();assert.equal($('sk11').textContent,'ADVISORY');assert.equal($('sk11').dataset.state,'advisory')
  assert(!painted().some(t=>t.startsWith('LOI –')))
  softPress(11);assert.equal(s.win,'alerts');assert.equal($('sk11').textContent,'ALERTS');assert.equal($('sk11').dataset.state,'inverse')
  assert(painted().some(t=>t.startsWith('LOI – GPS')))
  softPress(11);assert.equal(s.win,null);softPress(11);assert.equal(s.win,'alerts')
  s.phase='LPV';refresh();assert.equal($('sk11').textContent,'ADVISORY');assert(s.alerts[0].text.startsWith('ABORT APR'))
  softPress(11);assert.equal(s.win,'alerts')
  s.fault='ok';refresh();assert.equal(s.alerts.length,0);assert.equal($('sk11').dataset.state,'');assert(painted().includes('INTEG OK'))
  wait(5000);assert(!painted().includes('INTEG OK'))
  // Wind data: wind from 270 at 20 on heading 360.
  open('#vor/1',{hdg:0,from:270,wind:20})
  near(windData(s).cross,-20);near(windData(s).head,0)
  softPress(3);softPress(2);assert.deepEqual(labels(),['','','OPTN1','OPTN2','OPTN3','OFF','','','','','BACK','ALERTS'])
  assert.equal(s.windOpt,1);let base=(softPress(5),painted());softPress(2);t=painted()
  const added=v=>t.filter(x=>x===v).length-base.filter(x=>x===v).length
  assert.equal(added('20'),1);assert.equal(added('0'),1)
  softPress(4);assert(painted().includes('X20')&&painted().includes('H0'))
  s.fault='pos';assert(painted().includes('NO WIND'));s.fault='ok'
  softPress(10);assert.equal(softLevel,'pfd')
  // Altimeter units, STD BARO and DFLTS.
  s.qnh=30.1;softPress(8);assert.deepEqual(labels(),['','','','','','METERS','','IN','HPA','','BACK','ALERTS'])
  softPress(5);softPress(8);assert(painted().includes('1019 HPA')&&painted().includes(Math.round(s.alt*.3048)+' MT'))
  softPress(10);softPress(9);assert.equal(s.qnh,29.92);assert.equal(softLevel,'top');assert(painted().includes('1013 HPA'))
  softPress(3);softPress(1);assert(!s.metric&&!s.windOpt&&s.baroUnit==='IN');assert(painted().includes('29.92 IN')&&!painted().some(x=>x.endsWith(' MT')))
  softPress(8);wait(45000);assert.equal(softLevel,'pfd');wait(45000);assert.equal(softLevel,'top')
  assert.equal($('sk0').title,'')
  softPress(3);assert.equal($('sk0').title,'Optional synthetic vision (SVS), not fitted to this aircraft');assert($('sk0').disabled)
  // Lower corners, and no lab-only boxes on the display.
  open('#vor/1',{alt:3000});t=painted()
  assert(t.includes('9°C')&&t.includes('XPDR')&&t.includes('LCL'))
  assert(!t.some(x=>/^(TRK|GS|V\/S)$|TMR|SIM/.test(x)));assert($('stats').innerHTML.includes('Ground speed (lab readout)'))
  // Glidepath: GPS source, LPV, integrity.
  const vdi=(topic,setup)=>nav(initial(topic,setup)).vdi
  const onPath={...gps,x:0,y:-5,phase:'LPV',alt:(5*ft+1000)*Math.tan(3*rad)}
  let v=vdi('gps',onPath);assert.equal(v.kind,'gp');near(v.error,0)
  assert(vdi('gps',{...onPath,alt:onPath.alt+200}).error<0)
  for(const off of [{phase:'TERM'},{fault:'integrity'},{fault:'waas'},{fault:'pos'},{y:1}])assert.equal(vdi('gps',{...onPath,...off}),null)
  open('#gps/1',onPath);assert.equal(nav(s).vdi.kind,'gp');s.fault='integrity';refresh();assert(s.alerts.some(a=>a.id==='abort'));assert.equal(nav(s).vdi,null)
  // Glideslope: only when the CDI source is the NAV radio with an ILS active.
  for(const setup of [ils,{...ils,nav1:0,nav2:2,source:2}])assert.equal(vdi('ils',setup).kind,'gs')
  assert(vdi('ils',ils).valid&&!vdi('ils',{...ils,fail:'gs'}).valid)
  // No glideslope with GPS selected and an ILS tuned, nor from the radio that is not selected.
  for(const setup of [{...ils,source:0},{...ils,source:2},{...ils,nav1:0,nav2:2},{...ils,nav1:0,nav2:1}])assert.equal(vdi('ils',setup),null)
  open('#ils/4');assert.equal(s.source,0);assert.equal(radio(s,1).type,'LOC');assert(!painted().includes('G'));actionClick('CDI');assert(painted().includes('G'))
 }
 function sim(a,sec){for(let j=0;j<Math.ceil(sec*10)&&!a.stop;j++)step(a,.1);return nav(a)}
 // A canvas that records text, stroke colours and filled paths.
 function record(){
  const out={text:[],at:{},strokes:[],fills:[]},state={}
  let path=[]
  const calls={fillText:(t,x,y)=>{out.text.push(String(t));out.at[t]=[x,y]},beginPath:()=>{path=[]},moveTo:(x,y)=>path.push([x,y]),lineTo:(x,y)=>path.push([x,y]),
   arc:(x,y,r)=>path.push(['arc',x,y,r]),stroke:()=>out.strokes.push(state.strokeStyle),fill:()=>out.fills.push({style:state.fillStyle,pts:path.slice()}),
   createLinearGradient:()=>({addColorStop(){}})}
  const g=new Proxy(state,{get:(o,k)=>calls[k]||(k in o?o[k]:()=>{}),set:(o,k,v)=>{o[k]=v;return true}})
  pfd(g,s,nav(s));return out
 }
 function mapAndArc(){
  let now=Date.UTC(2026,0,1,12,0,0);clockNow=()=>now
  const spoken=[]
  globalThis.speechSynthesis={speak:u=>spoken.push(u.text)};globalThis.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
  const labels=()=>softIds.map(id=>$(id).textContent)
  const open=(hash,setup={})=>{location.hash=hash;route();Object.assign(s,{brg1:'off',brg2:'off'},setup);refresh()}
  const text=()=>record().text,has=t=>text().includes(t),wait=ms=>{now+=ms;tick();softTimeout()}
  const range=n=>{s.inset.range=mapRanges.findIndex(r=>r[1]===n);refresh()}
  const magenta=()=>record().strokes.includes('#ff2df0')
  // INSET on and off, its softkey level and DFLTS.
  open('#vor/1');assert(!s.inset.on&&!has('NORTH UP'))
  softPress(1);assert(s.inset.on&&has('NORTH UP'))
  assert.deepEqual(labels(),['OFF','DCLTR','','TRAFFIC','TOPO','TERRAIN','STRMSCP','NEXRAD','XM LTNG','METAR','BACK','ALERTS'])
  for(const i of [4,5])assert($('sk'+i).disabled&&$('sk'+i).title==='Needs terrain data; not simulated in this lab')
  for(const i of [6,7,8,9])assert($('sk'+i).disabled&&$('sk'+i).title==='Optional weather equipment or datalink; not simulated in this lab')
  softPress(10);assert.equal(softLevel,'top');assert(s.inset.on)
  softPress(1);wait(45000);assert.equal(softLevel,'top');assert(s.inset.on)
  softPress(1);softPress(0);assert(!s.inset.on&&softLevel==='top'&&!has('NORTH UP'))
  softPress(1);softPress(10);softPress(3);softPress(1);assert(!s.inset.on&&!has('NORTH UP'))
  s.inset.on=true;s.bank=65;assert(!has('NORTH UP'));s.bank=64;assert(has('NORTH UP'))
  open('#vor/1');assert(!s.inset.on)
  // BRG1 stays visible, narrowed, between the inset and the HSI.
  open('#vor/1',{brg1:'nav1'});let r=record();const wideX=r.at.SAC[0]
  s.inset.on=true;r=record();assert(r.at.SAC[0]>144&&r.at.SAC[0]<220&&wideX<144&&r.text.includes('NORTH UP'))
  // Range steps and label: 28 ranges, 500 ft to 2000 NM, 15 NM by default.
  open('#vor/1',{x:0,y:0});softPress(1)
  assert.equal(mapRanges.length,28);let t=text();assert(t.includes('15')&&t.includes('NM'))
  fmsKey('zoomIn');assert(has('10'));fmsKey('zoomOut');fmsKey('zoomOut');assert(has('20'));assert.equal(s.alert,'')
  for(let i=0;i<40;i++)fmsKey('zoomIn');t=text();assert(t.includes('500')&&t.includes('FT'))
  for(let i=0;i<40;i++)fmsKey('zoomOut');assert(has('2000'))
  // Item ranges: towered airports to 50 NM, others to 25; VORs to 75; the NDB and FIX A to 7.5.
  s.wpt={code:'WPT',p:[0,2]}
  range(25);assert(has('KSAC')&&has('F72')&&has('SAC'));range(35);assert(has('KSAC')&&!has('F72'));range(75);assert(!has('KSAC')&&has('SAC'));range(100);assert(!has('SAC')&&has('WPT'))
  range(7.5);assert(has('FIX A'));range(10);assert(!has('FIX A'));s.y=-3;range(7.5);assert(has('TRN'));range(10);assert(!has('TRN'))
  // Declutter: level 2 removes NAVAIDs, level 3 also airports; the flight plan stays.
  open('#vor/1',{x:0,y:3});softPress(1);s.wpt={code:'WPT',p:[0,2]};range(7.5)
  const items=()=>{const t=text();return ['KSAC','SAC','FIX A','WPT'].filter(n=>t.includes(n)).join()}
  for(const [label,shown] of [['DCLTR','KSAC,SAC,FIX A,WPT'],['DCLTR-1','KSAC,SAC,FIX A,WPT'],['DCLTR-2','KSAC,WPT'],['DCLTR-3','WPT'],['DCLTR','KSAC,SAC,FIX A,WPT']]){
   assert.equal($('sk1').textContent,label);assert.equal(items(),shown,label);assert(magenta());softPress(1)
  }
  s.y=-2;range(7.5);assert(has('TRN')&&has('FIX A'));s.inset.dcltr=2;assert(!has('TRN')&&!has('FIX A')&&has('WPT'))
  // No GPS position.
  s.fault='pos';t=text();assert(t.includes('NO GPS POSITION')&&!t.includes('WPT'));s.fault='ok'
  // TRAFFIC cycle; TRFC-2 leaves only traffic, heading up.
  open('#vor/1',{x:0,y:3,hdg:90,wind:20,from:270});softPress(1);range(15)
  t=text();assert(t.includes('NORTH UP')&&t.includes('20KT')&&t.includes('KSAC'))
  softPress(3);assert.equal($('sk3').textContent,'TRFC-1');assert(has('NORTH UP')&&has('KSAC'))
  softPress(3);assert.equal($('sk3').textContent,'TRFC-2');t=text();assert(t.includes('HDG UP')&&!t.includes('KSAC')&&!t.includes('SAC')&&!t.includes('NORTH UP'));assert(!magenta())
  softPress(3);assert.equal($('sk3').textContent,'TRAFFIC');assert(has('NORTH UP')&&has('KSAC'))
  // Practice target: 5 NM, 60° right of track, 700 ft above, descending, 120 kt. Simulation time only.
  const fresh=()=>{open('#vor/1',{x:0,y:-9,hdg:0,wind:0,tas:100,alt:3000});write('trafficOn',true)}
  fresh();let i=trafficInfo(s);near(i.range,5);near(i.brg,60);near(i.rel,700);near(Math.hypot(s.traffic.vx,s.traffic.vy),120);assert.equal(s.traffic.vs,-600);assert.equal(i.tag,'+07');assert(!i.ta&&i.shown)
  sim(s,30);const first=JSON.stringify(s.traffic);now+=999999;fresh();sim(s,30);assert.equal(JSON.stringify(s.traffic),first)
  fresh();let min=9,at=0,when=null
  while(s.traffic){const i=trafficInfo(s);if(i.range<min){min=i.range;at=delta(i.brg-nav(s).wind.track)}if(i.ta&&!when)when={t:s.elapsed,...i};step(s,.1)}
  near(min,.3,.01);assert(Math.abs(at)<45,'closest approach is ahead');assert(when.range<=2&&Math.abs(when.rel)<=800);near(when.t,87,3)
  assert.equal(s.trafficOn,true)
  // TA criteria.
  fresh();for(const [dist,rel,ta] of [[2,800,true],[2.01,0,false],[1,801,false],[1,-800,true]]){Object.assign(s.traffic,{x:0,y:-9+dist,alt:3000+rel});assert.equal(trafficInfo(s).ta,ta,dist+' '+rel)}
  // The tag is above a higher target and below a lower one.
  fresh();softPress(1);softPress(3)
  const diamondY=r=>r.fills.find(f=>f.style==='#ffffff'&&f.pts.length===4).pts[1][1]
  r=record();assert(r.text.includes('+07')&&r.at['+07'][1]<diamondY(r));assert(!r.text.includes('TRAFFIC'))
  s.traffic.alt=2700;r=record();assert(r.at['-03'][1]>diamondY(r))
  // Outside the TIS volume: not shown.
  s.traffic.alt=6600;assert(!trafficInfo(s).shown&&!has('+36'));s.traffic.alt=-100;assert(!trafficInfo(s).shown)
  s.traffic.x=s.x+7.6;sim(s,.1);assert.equal(s.traffic,null)
  // A TA turns the inset on with traffic, flashes TRAFFIC for 5 s and calls "Traffic" once.
  fresh();assert(!s.inset.on);spoken.length=0;sim(s,100);refresh()
  assert(trafficInfo(s).ta&&s.inset.on&&s.inset.traffic===1);assert.deepEqual(spoken,['Traffic'])
  r=record();assert(r.fills.some(f=>f.style==='#ffdd22'&&f.pts[0][0]==='arc'))
  for(const [ms,shown] of [[0,true],[500,false],[500,true],[500,false],[4000,true],[500,true],[500,true]]){now+=ms;assert.equal(has('TRAFFIC'),shown,'at '+ms)}
  refresh();assert.equal(spoken.length,1);s.bank=65;assert(!has('TRAFFIC'));s.bank=0
  // A TA beyond the map range: half symbol at the edge and the banner.
  assert(!has('TA OFF SCALE'));range(1);assert(trafficInfo(s).range>.6);assert(has('TA OFF SCALE'));range(15)
  softPress(1);softPress(0);refresh();assert(!s.inset.on,'no new TA, the inset stays off')
  s.traffic.alt=9000;refresh();assert(!has('TRAFFIC'));s.traffic.alt=s.alt;refresh();assert(s.inset.on&&spoken.length===2&&has('TRAFFIC'))
  globalThis.speechSynthesis={speak(){throw Error('no voice')}};s.traffic.alt=9000;refresh();s.traffic.alt=s.alt;refresh();assert(s.taCount===1)
  write('trafficOn',false);assert(s.traffic===null&&s.taCount===0&&!has('TRAFFIC'))
  actionClick('newTarget');assert(s.trafficOn&&s.traffic);near(trafficInfo(s).range,5)
  open('#vor/1');assert(s.traffic===null&&!s.trafficOn)
  delete globalThis.speechSynthesis;delete globalThis.SpeechSynthesisUtterance
  // Arc HSI through PFD, HSI FMT.
  open('#vor/1',{x:0,y:-10,hdg:0,bug:0,crs:0,brg1:'nav1'});refresh()
  assert(has('10.0 NM')&&has('HDG')&&has('CRS'))
  softPress(3);softPress(5);assert.deepEqual(labels(),['','','','','','360 HSI','ARC HSI','','','','BACK','ALERTS'])
  softPress(6);assert(s.hsiArc&&$('sk6')['aria-pressed']==='true')
  now+=3000;t=text();assert(!t.includes('10.0 NM')&&!t.includes('SAC')&&!t.includes('HDG')&&!t.includes('CRS'),'arc hides bearing windows and the boxes')
  // The CDI in the deviation box: its shape, the way it points and its side.
  const cdi=()=>{
   const f=record().fills.filter(f=>f.pts.length>2&&f.pts.every(([x,y])=>y>=412&&y<=442&&x>250&&x<470))
   if(!f.length)return null
   assert.equal(f.length,1);const p=f[0].pts,xs=p.reduce((a,b)=>a+b[0],0)/p.length
   return {shape:p.length===3?'arrow':'diamond',up:p.length===3&&p[0][1]<p[1][1],x:p.length===3?p[0][0]:xs,color:f[0].style}
  }
  let c=cdi();assert(c.shape==='arrow'&&c.up&&c.color===green);near(c.x,360)
  s.y=10;refresh();assert.equal(nav(s).flag,'FROM');assert(!cdi().up,'FROM flips the arrowhead')
  s.y=-10;s.x=-1;refresh();const right=cdi().x;assert(right>370)
  s.hdg=104;near(cdi().x,right);s.hdg=106;near(cdi().x,720-right);s.hdg=254;near(cdi().x,720-right);s.hdg=256;near(cdi().x,right);s.hdg=0
  s.fail='nav';assert.equal(cdi(),null);s.fail='none'
  // Heading and course boxes: 3 s after a change, and while off the arc.
  wait(3000);write('bug',30);assert(has('HDG')&&!has('CRS'));wait(2999);assert(has('HDG'));wait(1);assert(!has('HDG'))
  write('bug',80);wait(9000);assert(has('HDG'));write('bug',0);wait(3000);assert(!has('HDG'))
  write('course',20);assert(has('CRS')&&!has('HDG'));wait(3000);assert(!has('CRS'));write('course',180);wait(9000);assert(has('CRS'))
  write('course',0);wait(3000);s.crs2=30;actionClick('CDI');assert(!has('CRS'),'a source change is not a course change')
  // GPS: magenta arrowhead, OBS and cross-track in the box.
  open('#gps/1',{x:3,y:-8});s.hsiArc=true;t=text();assert(!t.includes('OBS')&&t.includes(s.phase)&&t.includes('3.00NM'),t.join('|')+' '+s.phase)
  c=cdi();assert(c.shape==='arrow'&&c.color===pink);actionClick('OBS');assert(has('OBS'));s.fault='pos';assert.equal(cdi(),null)
  open('#ils/1');assert(!s.hsiArc,'lesson load restores 360');s.hsiArc=true;c=cdi();assert(c.shape==='diamond'&&c.color===green)
  softPress(3);softPress(5);softPress(5);assert(!s.hsiArc)
  // BARO knob: 0.01 inHg or 1 hPa a step, within 27.00 to 31.00 inHg.
  open('#vor/1');assert($('primary').innerHTML.includes('data-action="baroUp"'))
  actionClick('baroUp');assert(has('29.93 IN'));for(let i=0;i<200;i++)actionClick('baroUp');assert(has('31.00 IN'))
  for(let i=0;i<500;i++)actionClick('baroDown');assert(has('27.00 IN'))
  softPress(3);softPress(9);assert(has('29.92 IN'));s.baroUnit='HPA';actionClick('baroUp');assert(has('1014 HPA'))
  for(let i=0;i<200;i++)actionClick('baroDown');assert(has('914 HPA'));for(let i=0;i<200;i++)actionClick('baroUp');assert(has('1050 HPA'))
 }
 assert.equal(topics.length,9);assert.equal(lessons.length,9)
 for(let [i,l] of lessons.entries()){
  for(let [j,cs] of l[5].entries()){
   location.hash='#'+topics[i]+'/'+(j+1);route();n++
   assert.equal(idx,i);assert.equal(which,j)
   assert.equal(new Set(fields.map(f=>f.k)).size,fields.length)
   for(let f of fields)assert(valueOfKey(f.k)!==undefined,'Missing field '+f.k)
   assert.equal(cs[3].length,3);assert(cs[3][cs[4]])
   const check=()=>{const q=nav(s);assert([q.dev,q.range,q.wind.track,q.wind.gs,q.fs,q.right,q.magnetic].every(Number.isFinite))
    assert(!/undefined|NaN/.test(JSON.stringify(assess(s,q))),topics[i]+j)
   }
   check();render()
   const pixel=mapInfo.world(mapInfo.px,mapInfo.py);near(pixel[0],s.x);near(pixel[1],s.y)
   showMode('quiz');$('answers').onclick({target:{closest:()=>({dataset:{choice:cs[4]}})}})
   assert(answered);assert.match($('caseTitle').textContent,/Correct/)
   $('reset').onclick();assert(!answered);assert.equal(which,j)
   sim(s,25);refresh();check()
   for(let f of fields.filter(f=>!f.list))for(let v of [f.min,f.max]){
    write(f.k,v);check()
   }
   start(i,j)
   for(let act of [...($('inputs').innerHTML+' '+$('common').innerHTML).matchAll(/data-action="(\w+)"/g)].map(m=>m[1])){
    actionClick(act);check();$('modal').close()
   }
   for(let key of ['CDI','PFD','BRG1','BRG2','BACK','ADF','OBS','pushHDG','pushCRS','directTo']){actionClick(key);check();$('modal').close()}
  }
 }
 assert.equal(n,27);assert.equal(reviewed.size,n)
 for(const [x,y,course,flag,sign] of [[1,-10,0,'TO',-1],[1,-10,180,'FROM',1],[-1,-10,0,'TO',1],[0,10,0,'FROM',0],[0,10,180,'TO',0],[-5,1,90,'TO',1]]){
  let a=initial('vor',{x,y,crs:course})
  let q=nav(a);assert.equal(q.flag,flag);near(Math.sign(q.dev),sign)
  a.hdg=270;near(nav(a).dev,q.dev)
 }
 assert.equal(nav(initial('vor',{x:0,y:0})).why,'CONE')
 assert.equal(nav(initial('vor',{nav1:3})).valid,false)
 // Window distance is horizontal GPS distance: no slant range overhead.
 near(nav(initial('vor',{x:0,y:0,alt:ft})).brg[0].dist,0)
 pointers()
 let a=initial('ils',ils);assert(nav(a).gsError>0&&nav(a).dev<0)
 a.x=0;a.alt=nav(a).gp;near(nav(a).gsError,0);near(nav(a).dev,0)
 a.fail='gs';assert(!nav(a).gsValid&&nav(a).valid);a.fail='nav';assert(!nav(a).valid&&!nav(a).gsValid)
 assert(nav(initial('ils',{...ils,x:-.1,alt:1990})).gsError<0)
 a=initial('gps',gps);const term=nav(a).dev;a.phase='ENR';near(nav(a).dev,term/2)
 a.sats=4;assert(integrity(a).fixOK&&!integrity(a).ok);a.baro=true;assert(integrity(a).ok&&!integrity(a).fde)
 a.sats=5;assert(integrity(a).fde);a.geometry='poor';assert(!integrity(a).ok&&integrity(a).loi)
 waas()
 for(const side of [1,-1])for(const inbound of [0,47,90,193,315])for(let [d,t] of [[0,'Direct'],[109,'Direct'],[111,'Teardrop'],[179,'Teardrop'],[-179,'Parallel'],[-71,'Parallel'],[-69,'Direct']])assert.equal(entry(inbound,wrap(inbound+d*side),side).type,t)
 a=initial('arc',arc);near(nav(a).brg[0].dist,20);near(nav(a).arcError,0);near(a.hdg,270);near(a.crs,350)
 for(let d=0;d<360;d+=10)for(let from=0;from<360;from+=45){
  a=initial('wind',{...gps,leg:d,from,wind:37});a.hdg=nav(a).wind.corrected
  near(delta(nav(a).wind.track-d),0);near(nav(a).wind.gs,nav(a).wind.onGS)
 }
 for(let h of [90,270])for(let sign of [1,-1]){
  a=initial('compass',{hdg:h,accel:sign})
  assert((cos(nav(a).magnetic)-cos(h))*sign>0)
  a.lat=-30;assert((cos(nav(a).magnetic)-cos(h))*sign<0)
 }
 // The magenta lines for airspeed, altitude and heading in 6 seconds.
 function trends(){
  const drawn=a=>{
   const lines=[],heads=[];let pts=[]
   const g=new Proxy({createLinearGradient:()=>({addColorStop(){}}),beginPath(){pts=[]},moveTo(...p){pts.push(p)},lineTo(...p){pts.push(p)},
    stroke(){if(g.strokeStyle===pink)lines.push([g.lineWidth,pts])},fill(){if(g.fillStyle===pink&&pts.length===3)heads.push(pts)}},{get:(o,k)=>o[k]||(()=>{})})
   pfd(g,a,nav(a))
   return {turn:lines.find(([w])=>w===5)?.[1],tapes:lines.filter(([w])=>w===4).map(([,p])=>p),heads:heads.length}
  }
  for(const hsiArc of [false,true]){
   const a=initial('vor',{hsiArc,vs:0,bank:0}),centre=hsiArc?555:475
   let d=drawn(a);assert(!d.turn&&!d.tapes.length&&!d.heads)
   // Standard rate ends at the outer mark, in both directions. The heading then really changes by 18° in 6 seconds.
   for(const side of [-1,1]){
    Object.assign(a,{hdg:90,bank:side*Math.atan(3*rad*a.tas*.514444/9.80665)/rad});d=drawn(a)
    const [x,y]=d.turn.at(-1);near(Math.atan2(x-360,centre-y)/rad,side*18,.05);assert(!d.heads)
    a.ap=false;sim(a,6);near(delta(a.hdg-90),side*18,.05)
   }
   // Steeper: the line stops at 24° with an arrowhead.
   a.bank=45;d=drawn(a);const [x,y]=d.turn.at(-1);near(Math.atan2(x-360,centre-y)/rad,24,.05);assert.equal(d.heads,1)
   a.bank=0;a.vs=-600;d=drawn(a);assert.equal(d.tapes.length,1);near(d.tapes[0][1][1]-185,31.2);assert(!d.turn)
  }
  // The airspeed line follows a real change of speed only.
  const a=initial('compass',{accel:1});sim(a,1);near(a.trend,12);near(drawn(a).tapes[0][1][1],185-12*5.2)
  a.accel=0;sim(a,1);assert.equal(a.trend,0);assert(!drawn(a).tapes.length)
 }
 trends()
 controlsAndKeys()
 g1000()
 mapAndArc()
 byHand()
 const get=j=>initial('afcs',afcsLesson[5][j][1])
 a=get(0);sim(a,10);near(a.hdg,0);afcs(a,'AP');sim(a,30);near(a.hdg,35,.5)
 afcs(a,'DISC');assert(!a.ap&&a.fd)
 a=get(1);sim(a,55);assert.equal(a.latMode,'GPS');changeSource(a,1);assert.equal(a.latMode,'ROL')
 a=get(2);sim(a,55);assert.equal(a.latMode,'LOC');assert.equal(a.vert,'ALT');sim(a,75);assert.equal(a.vert,'GS');near(nav(a).gsError,0,.02)
 a.fail='gs';sim(a,1);assert.equal(a.vert,'PIT')
 a=get(3);sim(a,96);assert.equal(a.vert,'ALTS');sim(a,60);assert.equal(a.vert,'ALT');near(a.alt,3000,.2)
 afcs(a,'GA');assert(!a.ap&&a.fd&&a.vert==='GA')
 a=get(1);afcs(a,'FLC');afcs(a,'UP');assert.equal(a.speedRef,99);a.power=600;sim(a,25);assert(a.alt>2100)
 for(let key of keys){a=get(0);afcs(a,key);sim(a,2);assert(Number.isFinite(a.alt+a.hdg))}
 if(process.env.NAV_THUMB){
  const c=canvas.createCanvas(1080,568),g=c.getContext('2d')
  const {rect,label}=paint(g)
  rect(0,0,1080,568,'#101b28')
  const demo=initial('ils',{...ils,x:.48,y:-8,hdg:340,alt:2000})
  sim(demo,47)
  const q=nav(demo)
  g.save();g.translate(12,10);g.scale(.824,.824);pfd(g,demo,q);g.restore()
  g.save();g.translate(616,10);chart(g,demo,q,450,378,{zoom:1,ghost:true});g.translate(0,378);dial(g,demo,q,450,166);g.restore()
  fs.writeFileSync('public/images/navigation.webp',c.toBuffer('image/webp',91))
 }
 console.log('Passed '+n+' scenario snapshots and debriefs, 9 lessons, instrument signs, scale, faults, holds, wind triangle, AFCS transitions and rendering.')
}
// Retired annunciations and wording must not return. Embedded fonts are skipped.
const page=file.replace(/base64,[A-Za-z0-9+\/=]+/g,'')
for(const gone of [/TRK\/GS/,/\['TRK',hd/,/q\.gpsStat\.message,gold/,/RAIM UNAVAIL/,/POSN ERROR/,/\bWARN\b/,/APR NOT ACTIVE/,/FLY MISSED APPROACH/,/non-WAAS/])assert.doesNotMatch(page,gone)
const js=file.split('<script>')[1].split('</script>')[0]
new Function(...Object.keys(env),js+'\n;('+checks.toString()+')()')(...Object.values(env))
