const fs=require('node:fs'), assert=require('node:assert/strict')
const elements={}
const document={getElementById:k=>elements[k]??={style:{},selectedIndex:0,setAttribute(){}}}
const script=fs.readFileSync('public/systems/DA40-Architecture.html','utf8').split('<script>')[1].split('</script>')[0]
eval(script+`
if(process.argv[2])fs.writeFileSync(process.argv[2],'<svg xmlns="http://www.w3.org/2000/svg" width="960" height="702" font-family="DejaVu Sans Mono" font-weight="bold"><rect width="960" height="702" fill="#0c1622"/>'+$('board').innerHTML.replaceAll(' & ',' &amp; ')+'</svg>')
for(let i=0;i<256;i++){
 faults=new Set(['ahrs','mag','adc','gps1','gps2','pfd','mfd','gea'].filter((k,j)=>i&(1<<j)))
 render()
 const s=compute(),valid=!(i&1)&&((i&24)!==24||!(i&6))
 assert.equal(s.att,valid);assert.equal(s.hdg,valid&&!(i&2));assert.equal(s.rev,!!(i&96))
 assert.equal(s.eis,!(i&128)&&(i&96)!==96)
 assert(!/NaN|undefined/.test($('board').innerHTML))
}
$('reset').onclick()
for(const id in units){
 selected=id; $('action').onclick();assert(has(id));$('action').onclick();assert(!faults.size)
}
$('case').onchange({target:{value:'gps1,gps2'}})
assert(compute().dr&&compute().att)
$('phase').selectedIndex=1;assert.equal(compute().position,'NO GPS POSITION')
$('backup').onclick();assert(compute().rev)
console.log('Passed 256 combinations, '+Object.keys(units).length+' fault controls, GPS phase and manual backup')
`)
