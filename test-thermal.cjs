const fs=require('node:fs'),assert=require('node:assert/strict')
for(const phase of ['Cabin','Cooling']){
 const source=fs.readFileSync('public/systems/DA40-'+phase+'.html','utf8').split('<script>')[1].split('</script>')[0]
 function tests(){
 assert.equal(cabin,phase==='Cabin')
 for(let heat=0;heat<=100;heat+=5)for(let dist=0;dist<=100;dist+=5){
 const q=calc({...initial,heat,dist,leak:true})
 assert(Math.abs(q.floor+q.glass-q.h)<1e-8)
 assert.equal(q.risk,heat>0)
 }
 assert(calc(initial).target<calc({...initial,baffle:true}).target)
 assert(calc(initial).target<calc({...initial,block:true}).target)
 assert(calc(initial).target<calc({...initial,speed:60}).target)
 for(const opts of [presets.cabin,presets.engine])for(const [,params] of opts){
 s={...initial,...params}
 for(const draw of [cabinArt,coolingArt,exchanger])assert(!/NaN|undefined/.test(draw(calc(s))), draw(calc(s)).match(/.{40}(NaN|undefined).{40}/ )?.[0])
 }
 if(process.argv[2]){
 s={...initial}
 const svg=draw=>'<svg xmlns="http://www.w3.org/2000/svg" width="940" height="510" style="font:600 16px DejaVu Sans">'+defs+draw(calc(s))+'</svg>'
 fs.writeFileSync('/tmp/'+phase+'.svg',svg(cabin?cabinArt:coolingArt))
 fs.writeFileSync('/tmp/Exchanger.svg',svg(exchanger))
 }
 }
 const document={getElementById:()=>({})},matchMedia=()=>({matches:false})
 eval('"use strict";'+source.split('for(let k of [\'overview\'')[0]+'\n'+tests.toString()+'\ntests()')
}
console.log('Thermal checks passed')
