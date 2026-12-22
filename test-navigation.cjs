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
   for(let key of ['CDI','BRG','DME','OBS','sync','direct']){actionClick(key);check()}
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
 assert.equal(nav(initial('vor',{x:0,y:0,alt:ft})).dme,1)
 let a=initial('ils',ils);assert(nav(a).gsError>0&&nav(a).dev<0)
 a.x=0;a.alt=nav(a).gp;near(nav(a).gsError,0);near(nav(a).dev,0)
 a.fail='gs';assert(!nav(a).gsValid&&nav(a).valid);a.fail='nav';assert(!nav(a).valid&&!nav(a).gsValid)
 assert(nav(initial('ils',{...ils,x:-.1,alt:1990})).gsError<0)
 a=initial('gps',gps);const term=nav(a).dev;a.phase='ENR';near(nav(a).dev,term/2)
 a.sats=4;assert(integrity(a).fixOK&&!integrity(a).raim);a.baro=true;assert(integrity(a).raim&&!integrity(a).fde)
 a.sats=5;assert(integrity(a).fde);a.geometry='poor';assert(!integrity(a).raim)
 a.phase='FINAL';assert(integrity(a).inactive&&!integrity(a).flagged&&integrity(a).scale===1&&nav(a).valid)
 a.fault='pos';assert(!integrity(a).fixOK)
 for(const side of [1,-1])for(const inbound of [0,47,90,193,315])for(let [d,t] of [[0,'Direct'],[109,'Direct'],[111,'Teardrop'],[179,'Teardrop'],[-179,'Parallel'],[-71,'Parallel'],[-69,'Direct']])assert.equal(entry(inbound,wrap(inbound+d*side),side).type,t)
 a=initial('arc',arc);near(nav(a).dme,20);near(a.hdg,270);near(a.crs,350)
 for(let d=0;d<360;d+=10)for(let from=0;from<360;from+=45){
  a=initial('wind',{...gps,leg:d,from,wind:37});a.hdg=nav(a).wind.corrected
  near(delta(nav(a).wind.track-d),0);near(nav(a).wind.gs,nav(a).wind.onGS)
 }
 for(let h of [90,270])for(let sign of [1,-1]){
  a=initial('compass',{hdg:h,accel:sign})
  assert((cos(nav(a).magnetic)-cos(h))*sign>0)
  a.lat=-30;assert((cos(nav(a).magnetic)-cos(h))*sign<0)
 }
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
const js=file.split('<script>')[1].split('</script>')[0]
new Function(...Object.keys(env),js+'\n;('+checks.toString()+')()')(...Object.values(env))
