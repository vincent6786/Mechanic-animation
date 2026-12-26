// Run the offline viewer, meshopt decoder, software renderer and all controls.
// For visual checks set AERO_PROOF to a working directory and install @napi-rs/canvas.
const fs=require('node:fs'),assert=require('node:assert/strict')
const out=process.env.AERO_PROOF
const paint=out?require('@napi-rs/canvas'):null
async function run(){
 const file=fs.readFileSync((process.argv[2]??'public/systems')+'/DA40-Aerodynamics.html','utf8')
 const ids={},canvases={},sizes=process.env.SMALL?[382,326,361,125]:[940,530,627,164]
 const make=(id,canvas=false)=>{
  const graph=['graph','chart'].includes(id)
  const [w,h]=graph?sizes.slice(2):sizes
  const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(i){assert(i.data.some(x=>x))},createRadialGradient(){return {addColorStop(){}}}}, {get:(t,k)=>t[k]||(()=>{})})
  const el={id,children:[],style:{setProperty(){}},classList:{toggle(){},contains(){}},dataset:{},clientWidth:w,clientHeight:h,offsetLeft:0,
   showModal(){this.open=true},close(){this.open=false},addEventListener(){},removeEventListener(){},getRootNode:()=>document,
   append(...args){this.children.push(...args)},replaceChildren(){this.children=[]},after(){},querySelectorAll(){return this.children},
   insertAdjacentHTML(){},setAttribute(k,v){this[k]=v},set innerHTML(s){for(let m of s.matchAll(/id="(\w+)"/g))make(m[1]);this.html=s},
   getContext:k=>k==='webgl2'?null:ctx}
  if(paint&&canvas){
   const c=paint.createCanvas(w,h);canvases[id||'cpu']=c
   el.getContext=k=>k==='webgl2'?null:c.getContext('2d')
   for(let k of ['width','height'])Object.defineProperty(el,k,{set:v=>c[k]=v,get:()=>c[k]})
  }
  if(id)ids[id]=el
  return el
 }
 for(let m of file.split('<script>')[0].matchAll(/id="(\w+)"/g))make(m[1],['grid','overlay','plane','chart'].includes(m[1]))
 let document={getElementById:k=>ids[k],querySelector:k=>ids[k]||make(k),fonts:{ready:Promise.resolve()},createElement:n=>make('',n==='canvas'),addEventListener(){},removeEventListener(){},body:make()}
 const save=name=>{
  if(!out)return
  const [w,h,cw,hh]=sizes,c=paint.createCanvas(w,h+hh+8),g=c.getContext('2d')
  g.fillStyle='#172f42';g.fillRect(0,0,w,h);g.fillStyle='#0d1926';g.fillRect(0,h,w,hh+8)
  for(let k of ['grid','cpu','overlay'])g.drawImage(canvases[k],0,0,w,h)
  g.drawImage(canvases.chart,(w-cw)/2,h+4,cw,hh)
  fs.writeFileSync(out+'/'+name+'.png',c.toBuffer('image/png'))
  if(name==='flow')fs.writeFileSync(out+'/aircraft.png',canvases.cpu.toBuffer('image/png'))
 }
 const env={document,window:global,self:global,parent:global,location:{hash:''},history:{replaceState(){}},matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}},requestAnimationFrame(){},assert,save,out}
 global.devicePixelRatio=1;global.addEventListener=()=>{};global.innerWidth=1200
 const code=file.split('<script>').slice(1).map(s=>s.split('</script>')[0]).join('\n')
 const fn=new Function(...Object.keys(env),code.replace(' loadPlane().catch',' return loadPlane().catch').replace('\nsetup()\n','\nreturn setup().then('+checks.toString()+')\n'))
 await fn(...Object.values(env))
 function checks(){
  assert(ready)
  let ms=50
  for(let k=0;k<lessons.length;k++){
   lesson(k,false)
   for(let [n,pr] of lessons[k][7].entries()){
    preset(n)
    assert.equal(q.metrics.length,4)
    assert(!/undefined|NaN/.test(JSON.stringify(q.metrics)))
    if(n===0||id==='spin'&&n===3||id==='flow'&&n===2||id==='ground'&&n===3){
     tick(ms+=70);save(id+(n?'_'+n:''))
    }
    for(const [j,[label,lo,hi]] of lessons[k][6].entries()){
      for(let v of [lo,hi]){
       $('v'+j).oninput({target:{value:v}})
       assert(!/undefined|NaN/.test(JSON.stringify(q.metrics)),id)
       assert(Object.values(q).every(a=>typeof a!=='number'||Number.isFinite(a)))
      }
    }
    if(!out)tick(ms+=70);if(id==='power'){$('split').onclick();tick(ms+=70);$('split').onclick()}
   }
   $('reset').onclick();assert.equal(variant,0)
  }
  assert.equal(calculate('spin',[8,100],0).spin,0)
  assert.equal(calculate('spin',[19,0],0).spin,0)
  assert(calculate('spin',[18,-70],0).spin<0)
  assert(Math.abs(calculate('load',[60,1.5,50],0).n-2)<1e-10)
  assert(Math.abs(calculate('load',[60,1.5,50],0).vs-Math.SQRT2)<1e-10)
  assert(calculate('load',[45,1.1,55],0).warning)
  assert.equal(dragGE(.1),.5);assert.equal(dragGE(.25),.75)
  assert(Math.abs(calculate('slip',[-8,10],1).vx)<1e-7)
  assert(Math.abs(calculate('yaw',[75,45],0).imb)<1e-10)
  assert(calculate('prop',[90,4,-3],4).factors[3]<0)
  assert(calculate('prop',[90,4,3],4).factors[3]>0)
  assert(calculate('cg',[101.5,2400,3],0).margin<calculate('cg',[96.5,2400,3],0).margin)
  assert.equal(cgLimit(1720),94.5);assert.equal(cgLimit(2161),94.5)
  assert.equal(cgLimit(2646),97.6);assert.equal(cgLimit(2400).toFixed(2),'96.03')
  for(const w of [1720,2161,2400,2646]){
   for(const a of [cgLimit(w),102])assert.equal(calculate('cg',[a,w,0],0).out,0)
   assert.equal(calculate('cg',[cgLimit(w)-.001,w,0],0).out,-1)
   assert.equal(calculate('cg',[102.1,w,0],0).out,1)
  }
  assert.equal(calculate('cg',[95,2100,0],0).out,0)
  assert.equal(calculate('cg',[95,2400,0],0).out,-1)
  assert.equal((101.8+30*24/2400).toFixed(1),'102.1')
  assert.equal(lessons.length,10);assert.equal($('tabs').children.length,10)
  // Transition follows the angle of attack until it is set by hand.
  location.hash='#flow';routeLesson()
  const slide=(k,v)=>$('v'+k).oninput({target:{value:v}})
  for(const [alpha,x] of [[6,55],[13,35],[19,25]]){slide(0,alpha);assert.equal(val[1],x)}
  for(let alpha=1;alpha<=22;alpha++)assert(transitionFor(alpha)<=transitionFor(alpha-1))
  assert.equal($('follow').textContent,'follows the angle of attack')
  slide(1,60);slide(0,19);assert.equal(val[1],60);assert.equal($('follow').textContent,'set by hand')
  $('reset').onclick();slide(0,13);assert.equal(val[1],35)
  slide(1,60);preset(2);slide(0,13);assert.equal(val[1],35)
  // Load limits: 60° is exactly 2 g, +3.8 g is passed just below 75°.
  for(const [bank,limit] of [[60,0],[61,1],[74,1],[75,2]])assert.equal(calculate('load',[bank,2.4,50],0).limit,limit)
  // Slip from the right rolls left and turns the nose right. Each switch removes one of the two.
  for(const s of [-1,1]){
   const both=calculate('side',[10*s,1,1],0),fin=calculate('side',[10*s,0,1],0),dihedral=calculate('side',[10*s,1,0],0)
   assert(both.bank*s<0&&both.yaw*s>0&&(both.liftR-both.liftL)*s>0)
   assert(fin.bank===0&&fin.yaw*s>0);assert(dihedral.yaw===0&&dihedral.bank*s<0)
  }
  assert.equal(calculate('side',[10,1,1],0).state,'Rolls left · nose turns right')
  location.hash='#slip';routeLesson();assert.equal(id,'slip')
  location.hash='#side';routeLesson();assert.equal(id,'side')

  let count=0
  for(let k=0;k<lessons.length;k++){
   const key=lessons[k][0]
   assert(cases[key].length>=2)
   for(const [n,card] of cases[key].entries()){
    count++
    location.hash='#'+key+'/'+(n+1);routeLesson()
    assert.equal(id,key);assert(studying);assert.equal(caseNo,n)
    assert.equal($('choices').children.length,3)
    assert(card.length===10&&card[6]>=0&&card[6]<3)
    assert($('scrub').hidden)
    for(const stage of [1,2]){
     const st=snapshot(card[stage])
     assert.equal(st.length,lessons[k][6].length+1)
     assert(lessons[k][7][st[0]])
     for(const [j,[label,min,max,step]] of lessons[k][6].entries()){
      const input=st[j+1],steps=(input-min)/step
      assert(input>=min&&input<=max&&Math.abs(steps-Math.round(steps))<1e-6,card[0]+' '+label)
     }
    }
    const initial=snapshot(card[1]),end=snapshot(card[2])
    assert.notDeepEqual(initial,end)
    assert.deepEqual([variant,...val],initial)
    $('choices').children[(card[6]+1)%3].onclick()
    assert.equal($('result').textContent,'Review your prediction')
    assert.equal($('solution').textContent,card[5][card[6]])
    assert.deepEqual([variant,...val],end)
    assert(!/undefined|NaN/.test($('caseReading').textContent+JSON.stringify(q.metrics)))
    if(id==='cg'||!out){tick(ms+=70);if(id==='cg')save('case'+(n+1))}
    if(id==='cg'&&n===3){$('plotMode').onclick();tick(ms+=70);save('pitch');assert(pitchPlot)}
    $('before').onclick();assert.deepEqual([variant,...val],initial)
    $('after').onclick();assert.deepEqual([variant,...val],end)
    $('reset').onclick();assert.equal(choice,-1);assert.deepEqual([variant,...val],initial)
    $('choices').children[card[6]].onclick()
    assert.equal($('result').textContent,'Correct')
    $('trySliders').onclick();assert(!studying);assert.deepEqual([variant,...val],end)
    $('goPractice').onclick();assert(studying);assert.equal(caseNo,n)
    const next=sequence[sequence.indexOf(caseKey())+1]
    $('nextCase').onclick()
    if(next)assert.equal(caseKey(),next)
    else{assert($('caseIndex').open);$('closeIndex').onclick()}
   }
  }
  assert.equal(count,26);assert.equal(sequence.length,count);assert.equal(reviewed.size,count)
  assert.deepEqual(new Set(sequence),reviewed)
  $('indexButton').onclick();assert.equal($('phaseList').children.length,5)
  $('phaseList').children[0].children[0].onclick()
  assert.equal(caseKey(),'cg/1');assert(!$('caseIndex').open)
  location.hash='#cg/9';routeLesson();assert.equal(id,'cg');assert(!studying)
  console.log('Passed '+count+' flight cases, CG boundaries, before/after comparisons, debriefs and routing.')

  for(let w of [.75,1,1.15]){
   let q=calculate('power',[1.5,1,w],0)
   for(let v=1;v<=2.5;v+=.01){
    assert(polar(v,w)[0]>=polar(q.glide,w)[0]-1e-9)
    assert(polar(v,w)[1]>=polar(q.endurance,w)[1]-1e-9)
   }
  }
  console.log('Passed all '+lessons.length+' lessons, '+lessons.reduce((t,l)=>t+l[7].length,0)+' presets, input extrema, flight model and offline 3D checks.')
 }
}
run().catch(e=>{console.error(e.stack?.slice(0,650));process.exitCode=1})
