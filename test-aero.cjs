// Run the offline viewer, meshopt decoder, software renderer and all controls.
// For visual checks set AERO_PROOF to a working directory and install @napi-rs/canvas.
const fs=require('node:fs'),assert=require('node:assert/strict')
const out=process.env.AERO_PROOF
const paint=out?require('@napi-rs/canvas'):null
async function run(){
 const file=fs.readFileSync('public/systems/DA40-Aerodynamics.html','utf8')
 const ids={},canvases={},sizes=process.env.SMALL?[382,326,361,125]:[940,530,627,164]
 const make=(id,canvas=false)=>{
  const graph=['graph','chart'].includes(id)
  const [w,h]=graph?sizes.slice(2):sizes
  const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(i){assert(i.data.some(x=>x))},createRadialGradient(){return {addColorStop(){}}}}, {get:(t,k)=>t[k]||(()=>{})})
  const el={id,children:[],style:{setProperty(){}},classList:{toggle(){},contains(){}},dataset:{},clientWidth:w,clientHeight:h,offsetLeft:0,
   addEventListener(){},removeEventListener(){},getRootNode:()=>document,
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
  for(let k=0;k<9;k++){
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
  assert(calculate('cg',[90,3],0).margin<calculate('cg',[0,3],0).margin)
  for(let w of [.75,1,1.15]){
   let q=calculate('power',[1.5,1,w],0)
   for(let v=1;v<=2.5;v+=.01){
    assert(polar(v,w)[0]>=polar(q.glide,w)[0]-1e-9)
    assert(polar(v,w)[1]>=polar(q.endurance,w)[1]-1e-9)
   }
  }
  console.log('Passed all nine lessons, '+lessons.reduce((t,l)=>t+l[7].length,0)+' presets, input extrema, flight model and offline 3D checks.')
 }
}
run().catch(e=>{console.error(e.stack?.slice(0,650));process.exitCode=1})
