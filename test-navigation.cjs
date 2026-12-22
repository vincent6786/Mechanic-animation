// Exercise the same script embedded in the downloadable classroom viewer.
// Rendering is optional. Set NAV_PAINT=1 to use @napi-rs/canvas, NAV_THUMB=1 to rebuild the hangar art.
const fs=require('node:fs'),assert=require('node:assert/strict')
const file=fs.readFileSync('public/systems/DA40-Navigation.html','utf8')
const canvas=process.env.NAV_PAINT||process.env.NAV_THUMB?require('@napi-rs/canvas'):null
const ids={},create=id=>ids[id]={
 id,style:{},dataset:{},classList:{toggle(){}},children:[],open:false,clientWidth:510,clientHeight:id==='aux'?164:445,offsetLeft:0,
 parentNode:{querySelectorAll(){return[]}},setAttribute(k,v){this[k]=v},
 getContext(){return this.ctx},showModal(){this.open=true},close(){this.open=false},scrollIntoView(){},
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
  assert($('sk1').disabled&&$('sk1').title==='Not simulated in this lab'&&!$('sk3').disabled)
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
  setMinimums(s,1000);assert(!fly(1140)&&!fly(990),'inhibited below 150 ft above');assert(!fly(1150)&&!fly(990))
  assert(!fly(1151)&&fly(1000));assert(!fly(1050)&&!fly(990),'50 ft does not rearm');assert(!fly(1051)&&fly(1000))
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
  // Glideslope: any ILS frequency in an active NAV field, whatever the CDI source.
  for(const setup of [ils,{...ils,source:0},{...ils,nav1:0,nav2:2}])assert.equal(vdi('ils',setup).kind,'gs')
  assert(vdi('ils',ils).valid&&!vdi('ils',{...ils,fail:'gs'}).valid)
  assert.equal(vdi('ils',{...ils,nav1:0,nav2:1}),null)
 }
 function sim(a,sec){for(let j=0;j<Math.ceil(sec*10)&&!a.stop;j++)step(a,.1);return nav(a)}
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
 controlsAndKeys()
 g1000()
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
