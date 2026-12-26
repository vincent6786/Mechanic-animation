const fs=require('node:fs'), assert=require('node:assert/strict')
const elements={}
const document={getElementById:k=>elements[k]??={style:{},selectedIndex:0,innerHTML:'',setAttribute(){}},querySelectorAll:()=>[]}
// Without motion every change is drawn at once. The browser test covers the rest.
const matchMedia=()=>({matches:true}),addEventListener=()=>{},location={hash:''},window=globalThis,innerWidth=1400
const script=fs.readFileSync('public/systems/DA40-Architecture.html','utf8').split('<script>')[1].split('</script>')[0]
eval(script+`
if(process.argv[2])fs.writeFileSync(process.argv[2],'<svg xmlns="http://www.w3.org/2000/svg" width="960" height="702" font-family="DejaVu Sans Mono" font-weight="bold"><rect width="960" height="702" fill="#0c1622"/>'+$('wires').innerHTML+$('parts').innerHTML+'</svg>')
for(let i=0;i<256;i++){
 faults=new Set(['ahrs','mag','adc','gps1','gps2','pfd','mfd','gea'].filter((k,j)=>i&(1<<j)))
 render()
 const s=compute(),valid=!(i&1)&&((i&24)!==24||!(i&6))
 assert.equal(s.att,valid);assert.equal(s.hdg,valid&&!(i&2));assert.equal(s.rev,!!(i&96))
 assert.equal(s.eis,!(i&128)&&(i&96)!==96)
 assert(!/NaN|undefined/.test($('wires').innerHTML+$('parts').innerHTML+$('effects').innerHTML))
}
$('reset').onclick()
for(const id in units){
 selected=id; $('action').onclick();assert(has(id));$('action').onclick();assert(!faults.size)
}
$('case').onchange({target:{value:'gps1,gps2'}})
assert(compute().dr&&compute().att)
$('phase').selectedIndex=1;assert.equal(compute().position,'NO GPS POSITION')
$('backup').onclick();assert(compute().rev)
// Every unit of the exercise changes at least one line of text, so no question looks like normal operation.
$('reset').onclick()
const normal=effects(compute()).join()
for(const id of pool)assert.notEqual(suppose([id],()=>effects(compute()).join()),normal,id)
assert.equal(new Set(pool.map(id=>suppose([id],()=>effects(compute()).join()))).size,pool.length)
for(let i=0;i<40;i++){
 $('ask').onclick()
 const wrong=pool.find(k=>k!==quiz.id)
 guess(wrong);assert(!quiz.done&&$('verdict').textContent.startsWith('Not '))
 assert(!$('parts').innerHTML.includes('FAILED'),'the diagram must not give the answer away')
 guess(quiz.id);assert(quiz.done&&$('parts').innerHTML.includes('FAILED'))
}
$('reset').onclick()
for(const name of Object.values(named))load(name.split(','))
console.log('Passed 256 combinations, '+Object.keys(units).length+' fault controls, GPS phase and manual backup')
`)
