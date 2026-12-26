// Lightweight render test for the bundled cockpit. Browser layout is checked separately.
const fs=require('node:fs')
const html=fs.readFileSync('public/systems/DA40-Architecture.html','utf8')
const deck=JSON.parse(html.split("$('cockpit').srcdoc=")[1].split('\n</script>')[0])
const elements={},mock=()=>({style:{setProperty(){}},options:[{}],classList:{add(){},remove(){},toggle(){}},dataset:{layout:'both'},querySelectorAll(){return []},value:'',setAttribute(){},append(){},addEventListener(){},click(){this.onclick()},insertAdjacentHTML(){}})
const parent={postMessage(){}},document={getElementById:k=>elements[k]??=mock(),querySelectorAll:()=>[],createElement:()=>mock(),addEventListener(){}},window={},innerWidth=1400,requestAnimationFrame=()=>{},setInterval=()=>{},addEventListener=()=>{}
eval(deck.split("<script>")[1].split("</script>")[0] + "\n" + run.toString()+"\nrun()")
function run(){
const assert=require('node:assert/strict')
const norm={att:true,hdg:true,air:true,alt:true,temp:true,eis:true,layout:'both',off:[],profile:'guide',nav:[1,2],rad:[1,2]}
const set=change=>window.applyState({...norm,...change})
const face=id=>$(id).innerHTML
set({});assert(face('pfd').includes('TAS '));assert(face('mfd').includes('OIL PRES'))
window.engine();assert(face('mfd').includes('FUEL CALCULATOR'))
set({off:['oil']});assert(face('mfd').includes('– –'))
set({off:['mfd'],rev:true,rad:[1]});assert(!face('mfd').includes('RPM'));assert(face('pfd').includes('OIL PRES'))
window.engine();assert(face('pfd').includes('SYSTEM'));act(0,'key2');assert(face('pfd').includes('GAL REM'))
set({off:['pfd'],rev:true,rad:[2]});assert(face('mfd').includes('OIL PRES'))
set({att:false,hdg:false,air:false,alt:false,temp:false,nav:[],position:'NO GPS POSITION'})
assert(face('pfd').includes('AHRS FAILURE'));assert(face('mfd').includes('NO GPS POSITION'))
for(const profile of ['guide','school'])for(const rev of [true,false])for(const fault of ['map','rpm','oil','ff','gea','gtx','gma']){
window.resetDeck();set({off:[fault],eis:fault!=='gea',rev,profile});window.engine();for(const id of ['pfd','mfd'])assert(!/NaN|undefined/.test(face(id)),fault)
}
console.log('Cockpit checks passed')
}
