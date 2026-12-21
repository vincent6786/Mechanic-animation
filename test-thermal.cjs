const fs=require('node:fs'),assert=require('node:assert/strict')
const vm=require('node:vm')
// Execute the real offline loaders, animation, camera and lesson. Supply only a
// minimal document and replace the GPU backend for command-line testing.
async function run(phase,fallback=false){
 const page=fs.readFileSync('public/systems/DA40-'+phase+'.html','utf8')
 const ids={},make=id=>{
   const e={id,children:[],style:{setProperty(){}},dataset:{},classList:{toggle(){},remove(){},contains(){return false}},
     addEventListener(){},removeEventListener(){},getRootNode:()=>document,clientWidth:960,clientHeight:646,
     setAttribute(k,v){this[k]=v},set innerHTML(s){for(const m of s.matchAll(/id="(\w+)"/g))make(m[1]);this.html=s},
     append(...args){for(const a of args)if(a?.id)ids[a.id]=a;this.children.push(...args)},add(a){this.append(a)},
     replaceChildren(...args){this.children=[];this.append(...args)},insertAdjacentHTML(){},remove(){},
     after(){},getContext:()=>({createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(4*w*h)}),putImageData(image){assert(image.data.some(b=>b>0))},setTransform(){},clearRect(){},moveTo(){},lineTo(){},beginPath(){},stroke(){},createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})}
   if(id)ids[id]=e
   return e
 }
 for(const m of page.split('<script>')[0].matchAll(/id="(\w+)"/g))make(m[1])
 ids.rate.value='1'
 const document={getElementById:k=>ids[k],querySelectorAll:()=>[],querySelector:k=>ids[k]||make(k),
   addEventListener(){},removeEventListener(){},body:make(),createElement:()=>make()}
 const env={document,window:global,self:global,Option:class{},ResizeObserver:class{observe(){}},
  setInterval(){},matchMedia:()=>({matches:false}),requestAnimationFrame(){},assert,phase,console}
 let code=page.split('<script>').slice(1).map(x=>x.split('</script>')[0]).join('\n')
 code=code.replace(/function Oh\(\)\{try\{V3=new No.*?let t=await new Go/, 'function Oh(){V3={setPixelRatio(){},setSize(){},render(scene,camera){scene.updateMatrixWorld();camera.updateMatrixWorld()}};qs=true;let t=await new Go')
  .replace(/function Vh\(\)\{if\(!qs\)\{let i=new ko.*?function t\(/,'function Vh(){function t(')
  .replace(/Oh\(\).catch\(i=>\{console.error\(i\).*?\}\);\}\)\(\);/,'return Oh()})();')
  .replace('await init()','await init();('+tests.toString()+')()')
 if(fallback)code=code.split('window.thermalFallback=')[0]+'return thermalLesson(null)'
 else code=code.replace(/window.thermalFallback=.*?;\s*\(\(\)=>/,'return (()=>')
 const fn=new Function(...Object.keys(env),code)
 await fn(...Object.values(env))
 function tests(){
   assert.equal(cabin,phase==='Cabin')
   for(let heat=0;heat<=100;heat+=5)for(let dist=0;dist<=100;dist+=5){
     const q=calc({...initial,heat,dist,leak:true})
     assert(Math.abs(q.floor+q.glass-q.h)<1e-8)
     assert.equal(q.risk,heat>0)
   }
   for(const v of [{baffle:true},{block:true},{speed:60}])assert(calc(initial).target<calc({...initial,...v}).target)
   for(const opts of [presets.cabin,presets.engine])for(const [,params] of opts){
     s={...initial,...params}
     for(const draw of [cabinArt,coolingArt,exchanger])assert(!/NaN|undefined/.test(draw(calc(s))))
   }
   if(!runtime){assert.equal(mode,'plan');return}
   assert(Object.keys(modelNodes).length>=30)
   assert(xf.size>200)
   assert(ta.getObjectByName('Lycoming_IO_360_M1A').visible)
   assert.equal(tracers,false);$('play').onclick();assert(tracers)
   for(const [id] of modes()){
     for(const fault of [false,true]){switchMode(id)
       s={...initial,baffle:fault,leak:fault,block:fault}
       labels=true;update();frame(last+60)
       if(id!=='plan'){
         assert(traceCount>0,id)
         assert(motion.every(m=>Number.isFinite(m.length)))
         for(const marker of htmlMarkers)identify(marker.key)
         $('section').onclick();frame(last+60)
         if(id==='muff'){$('explode').onclick();frame(last+60);assert.equal(traceCount,0)}
       }
     }
   }
   for(const group of ['cases','data','controls']){$('tab-'+group).onclick();frame(last+60)}
   $('reset').onclick();frame(last+60);assert.equal(mode,'model')
   assert.equal(s.leak,false)
   console.log(phase, Object.keys(modelNodes).length,'thermal assemblies,',xf.size,'base meshes,',flows.length,'tracer runs')
 }
}
;(async()=>{for(const phase of ['Cabin','Cooling']){await run(phase);await run(phase,true)}})().catch(e=>{console.error(e);process.exitCode=1})
