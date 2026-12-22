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
  // Downgrade: message before the final approach, LNAV on it.
  let d=drawn({phase:'TERM',fault:'waas'});assert(d.text.includes('APR DWNGRADE')&&d.text.includes('TERM'))
  d=drawn({phase:'LPV',fault:'waas'});assert(d.text.includes('LNAV')&&d.text.includes('APR DWNGRADE')&&!d.text.includes('LPV'));near(d.q.fs,.3);assert(d.q.valid)
  // Integrity lost after the final approach fix.
  for(const setup of [{fault:'integrity'},{sats:4},{geometry:'poor'}]){
   d=drawn({phase:'LPV',...setup});assert(d.text.includes('LOI')&&d.text.includes('ABORT APR')&&!d.text.includes('LPV'));assert(d.q.valid&&!d.g.flagged);near(d.q.fs,1)
  }
  d=drawn({phase:'ENR',fault:'integrity'});assert(d.text.includes('LOI')&&!d.text.includes('ABORT APR'))
  d=drawn({phase:'LPV',fault:'pos'});assert(d.text.includes('GPS NAV LOST')&&!d.q.valid&&d.q.why==='GPS NAV LOST'&&!d.text.includes('LOI'))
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
for(const gone of [/RAIM UNAVAIL/,/POSN ERROR/,/\bWARN\b/,/APR NOT ACTIVE/,/FLY MISSED APPROACH/,/non-WAAS/])assert.doesNotMatch(page,gone)
const js=file.split('<script>')[1].split('</script>')[0]
new Function(...Object.keys(env),js+'\n;('+checks.toString()+')()')(...Object.values(env))
