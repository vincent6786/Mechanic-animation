const fs=require('node:fs'),assert=require('node:assert/strict')
const vm=require('node:vm')
// How many pictures the software renderer has drawn. Each one must hold visible pixels.
let pictures=0
// Execute the real offline loaders, animation, camera and lesson. Supply only a
// minimal document and replace the GPU backend for command-line testing.
async function run(phase,fallback=false){
 const page=fs.readFileSync((process.argv[2]??'public/systems')+'/DA40-'+phase+'.html','utf8')
 const ids={},make=id=>{
   const e={id,children:[],style:{setProperty(){}},dataset:{},classList:{toggle(){},remove(){},contains(){return false}},
     addEventListener(){},removeEventListener(){},getRootNode:()=>document,clientWidth:192,clientHeight:128,
     setAttribute(k,v){this[k]=v},set innerHTML(s){for(const m of s.matchAll(/id="(\w+)"/g))make(m[1]);this.html=s},
     before(...args){this.append(...args)},append(...args){for(const a of args)if(a?.id)ids[a.id]=a;this.children.push(...args)},add(a){this.append(a)},
     replaceChildren(...args){this.children=[];this.append(...args)},insertAdjacentHTML(){},remove(){},
     after(){},getContext:()=>({createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(4*w*h)}),putImageData(image){assert(image.data.some(b=>b>0));pictures++},setTransform(){},clearRect(){},fillText(){},moveTo(){},lineTo(){},beginPath(){},stroke(){},createLinearGradient:(...coords)=>{
       assert(coords.every(Number.isFinite))
       return {addColorStop(pos,ink){assert(pos>=0&&pos<=1);assert.match(ink,/^#[a-f0-9]{8}$/i)}}
     },createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})}
   if(id)ids[id]=e
   return e
 }
 for(const m of page.split('<script>')[0].matchAll(/id="(\w+)"/g))make(m[1])
 ids.rate.value='1'
 const document={getElementById:k=>ids[k],querySelectorAll:()=>[],querySelector:k=>ids[k]||make(k),
   addEventListener(){},removeEventListener(){},body:make(),createElement:()=>make()}
 global.addEventListener=()=>{}
 const env={document,window:global,self:global,Option:class{},ResizeObserver:class{observe(){}},
  setInterval(){},matchMedia:()=>({matches:false}),requestAnimationFrame(){},assert,phase,console}
 let code=page.split('<script>').slice(1).map(x=>x.split('</script>')[0]).join('\n')
 const soft=/([\w$]{1,9})=[\w$]{1,9}\(([\w$]{1,9})\),\2\.setPixelRatio/.exec(code)[1]
 code=code.replace(/function ([\w$]{1,9})\(\)\{([\w$]{1,9})=new [\w$]{1,9}\(\{canvas:/,(m,f,r)=>'function '+f+'(){'+r+'={setPixelRatio(){},setSize(){},render(a,b){a.updateMatrixWorld();b.updateMatrixWorld()}};'+soft+'=!0;return;'+r+'=new Object({canvas:')
  .replace(/([\w$]{1,9})\(\)\.catch\(([\w$]{1,9})=>\{console\.error\(\2\),window\.thermalFallback[\s\S]*?\}\);\}\)\(\);/,'return $1()})();')
  .replace('await init()','await init();('+tests.toString()+')()')
 if(fallback)code=code.split('window.thermalFallback=')[0]+'return thermalLesson(null)'
 else code=code.replace(/window\.thermalFallback=.*?;\s*\(\(\)=>/,'return (()=>')
 code=fallback?code:code.replace('return (()=>','window.thermalLesson=thermalLesson;return (()=>')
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
     for(const draw of [cabinArt,coolingArt,inletArt,exchanger])assert(!/NaN|undefined/.test(draw(calc(s))))
   }
   const normal=calc(initial),left=calc({...initial,block:true}),right=calc({...initial,rightBlock:true})
   assert(left.left<normal.left&&left.right===normal.right)
   assert(right.right<normal.right&&right.left===normal.left)
   assert(left.use<right.use&&right.use<normal.use)
   assert(right.heaterSupply<left.heaterSupply&&normal.heaterSupply===left.heaterSupply)
   // Loss of the engine source does not remove the independent airstream.
   s={...initial,leak:true,stopped:true}
   const off=calc(s)
   assert(!off.exhaust && !off.risk && off.target===0 && off.use>0)
   for(const draw of [cabinArt,coolingArt,inletArt,exchanger]){
     const art=draw(off)
     assert(!art.includes('NaN')&&!art.includes('undefined'))
     for(const color of [co,gas,'#cedeec'])
       assert(!art.split('<path ').some(el=>el.split('/>')[0].includes('class="flow"')&&el.split('/>')[0].includes('stroke="'+color+'"')))
   }
   s={...initial}
   if(!runtime){assert.equal(mode,'plan');return}
   assert(Object.keys(modelNodes).length>=30)
   assert(meshData.size>200)
   assert(airframe.getObjectByName('Lycoming_IO_360_M1A').visible)
   assert.equal(tracers,cabin)
   if(cabin){
     $('play').onclick();assert(pause);$('play').onclick();assert(!pause)
     assert(installation.assembly.visible)
     assert(Object.values(modelNodes).every(n=>!n.visible),'No legacy cabin meshes')
     assert.equal(installation.model.nozzles.length,10)
     assert(initial.extra)
     for(const side of ['L','R'])assert(airframe.getObjectByName('Exterior_naca_'+side).visible)
     const samples=()=>{
       const paths=new Set()
       installation.trace(1.7,(path,kind,rate,key)=>{
         assert(path.points.length>=2)
         assert(Number.isFinite(path.offset+path.step+rate))
         assert(path.points.every(point=>Number.isFinite(point.length())))
         paths.add(key)
       })
       return paths
     }
     assert(samples().has('wing')&&samples().has('screen')&&samples().has('gas'))
     switchMode('vent')
     assert(!samples().has('cowl')&&!samples().has('gas'))
     $('vent').oninput({target:{value:0}})
     assert(!samples().has('wing'))
     $('outletOpen').oninput({target:{value:100}})
     $('outletAim').oninput({target:{value:100}})
     const left=installation.model.nozzles.find(o=>o.key==='panelAirL')
     assert(left.pivot.rotation.x>0&&samples().has('panelAirL')&&!samples().has('panelAirR'))
     $('outletCenter').onclick();assert.equal(left.pivot.rotation.x,0)
     $('vent').oninput({target:{value:100}})
     assert(samples().has('extraAirL')&&samples().has('panelAirR'))
     $('additional').onclick()
     assert(!samples().has('extraAirL')&&samples().has('wing'))
     assert(!airframe.getObjectByName('Exterior_naca_L').visible)
     switchMode('valves')
     assert(!samples().has('wing'))
     $('heat').oninput({target:{value:0}})
     assert(samples().has('dump')&&!samples().has('admit'))
     $('heat').oninput({target:{value:100}})
     $('dist').oninput({target:{value:100}})
     assert(samples().has('screen')&&!samples().has('floor')&&!samples().has('dump'))
     switchMode('model')
     $('engineRun').onclick()
     assert(samples().has('wing')&&!samples().has('gas'))
     $('reset').onclick()
     assert(s.extra&&samples().has('extraAirR'))
   }else{$('play').onclick();assert(tracers)}
   for(const [id] of modes()){
     for(const fault of [false,true]){switchMode(id)
       s={...initial,baffle:fault,leak:fault,block:fault}
       tracers=true;labels=true;update();frame(last+60)
       if(id!=='plan'){
         assert(traceCount>0,id)
         assert(motion.every(m=>Number.isFinite(m.length)))
         for(const marker of htmlMarkers)identify(marker.key)
         $('section').onclick();frame(last+60)
         if(id==='muff'){$('explode').onclick();frame(last+60);assert.equal(traceCount,0)}
       }
     }
   }
   if(!cabin){
     s={...initial};switchMode('inlets')
     // The aircraft page supplies the cowling. The thermal model has none of its own.
     const cowl=airframe.getObjectByName('Exterior_cowl')
     assert(cowl.visible&&!modelNodes.cowlShell&&modelNodes.shadowL.visible&&modelNodes.shadowR.visible)
     for(const [mouth,route] of [['shadowL','leftIn'],['shadowR','rightIn']]){identify(mouth);assert.equal(pick,route)}
     $('section').onclick();assert(!cowl.visible&&modelNodes.leftIn.visible&&modelNodes.oilDuct.visible)
     $('go-inletL').onclick();assert(modelNodes.leftIn.visible&&!modelNodes.oilDuct.visible&&tracers)
     $('block').onclick();assert(modelNodes.block.visible&&!modelNodes.rightBlock.visible)
     $('go-inletR').onclick();assert(!modelNodes.leftIn.visible&&modelNodes.rightIn.visible&&modelNodes.oilDuct.visible&&modelNodes.assist.visible&&modelNodes.adapter.visible)
     $('rightBlock').onclick();assert(!modelNodes.block.visible&&modelNodes.rightBlock.visible)
     $('go-core').onclick();assert(modelNodes.cooler.visible&&!modelNodes.adapter.visible)
     $('go-inlets').onclick();assert(modelNodes.block.visible&&modelNodes.rightBlock.visible)
     $('block').onclick();assert(!modelNodes.block.visible&&modelNodes.rightBlock.visible)
     $('rightBlock').onclick();assert(!modelNodes.rightBlock.visible)
   }
   for(const group of ['cases','data','controls']){$('tab-'+group).onclick();frame(last+60)}
   $('reset').onclick();frame(last+60);assert.equal(mode,'model')
   assert.equal(s.leak,false)
   console.log(phase, Object.keys(modelNodes).length,'thermal assemblies,',meshData.size,'base meshes,',flows.length,'tracer runs')
 }
}
;(async()=>{for(const phase of ['Cabin','Cooling']){
  pictures=0;await run(phase);assert(pictures>0,'The 3D view of '+phase+' drew no picture')
  await run(phase,true)
}
console.log('Cabin and cooling passed, with and without 3D')})().catch(e=>{console.error(e);process.exitCode=1})
