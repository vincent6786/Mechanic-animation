// All values are synthetic instrument stimuli. The sliders are independent of aircraft performance.
const defaults={ias:105,alt:3500,vs:0,pitch:0,bank:0,heading:220,mp:22.5,rpm:2300,mix:0}
let sim={...defaults},tab='flight',sweep=false,sweepClock=0
// How fast the airspeed changes, in knots per second. Only a flight preset sets it.
let accel=0
const centers=[53,65,42,76],maxima=[1486,1474,1499,1468],baseline=[1370,1360,1380,1350]
function exhaust(i){
 let z=sim.mix-centers[i]
 return Math.round(maxima[i]+(sim.mp-22.5)*5-(z<0?(maxima[i]-baseline[i])*(z/centers[i])**2:.068*z*z))
}
const indicated=s=>k===19?sim.ias*(1-.43*clamp((s-9)/11,0,1)):sim.ias
// The change of the indicated airspeed in the next 6 seconds.
const speedTrend=()=>6*(accel+(indicated(t)-indicated(t-.5))*2)
function values(s){
 const ramp=(start,len)=>Math.max(0,Math.min(1,(s-start)/len)),a=ramp(4,5),b=ramp(7,5),c=ramp(11,9),f=s>=4?k:0
 let rpm=sim.rpm
 if(f===1)rpm+=300*b
 if(f===3)rpm+=(980-rpm)*a
 if(f===4)rpm+=-70*a+20*Math.sin(s*11)
 if(f===15)rpm+=(2860-rpm)*a
 const fuel=Math.max(2,9.2+(sim.mp-22.5)*.36+(sim.rpm-2300)*.002-.032*sim.mix)
 // a blocked pitot head: the indication sinks although the aircraft does not slow down
 const ias=f===19?Math.round(indicated(s)):sim.ias
 return {f,ias,rpm:Math.round(rpm),psi:Math.round(76-([1,2].includes(f)?64*a:f===3?37*a:0)),temp:Math.round(184+(f===1?41*c:f===13?69*ramp(4,13):0)),fuel:f===3?0:fuel,volt:28.1-([3,5].includes(f)?3.6*ramp(4,1)+1.1*c:f===20?4.5*ramp(4,3):0),egt:centers.map((_,i)=>exhaust(i)-Math.round((f===3||f===4&&i===2?690*a:0)))}
}
function powerData(v){
 let a=clamp((t-4)/5,0,1),fail=v.f===3,amp=[3,5,20].includes(v.f)?0:24
 let heat=3*(sim.mp-22.5)+.024*(sim.rpm-2300)+18*Math.sin(sim.mix*.047)
 return {...v,amp,mp:fail?26:sim.mp,fp:Math.round(25+(fail?-21:v.f===12?14:0)*a),
  qty:[v.f===16?2:15,17],cht:[351,346,357,349].map((e,i)=>Math.round(e+heat+(fail?-35:v.f===4&&i===2?-31:v.f===14&&i===1?Math.max(0,513-e-heat):0)*a)),bad:v.f===6}
}
function peaks(v){
 let ok=!v.bad&&v.f!==3
 let order=centers.map((n,i)=>i).filter(i=>ok&&centers[i]<sim.mix&&!(v.f===4&&i===2)).sort((a,b)=>centers[a]-centers[b])
 let selected=order.at(-1)??v.egt.indexOf(Math.max(...v.egt))
 let tops=maxima.map((m,i)=>order.includes(i)?Math.round(m+5*(sim.mp-22.5)):null)
 return {order,selected,tops,delta:order.length?tops[selected]-v.egt[selected]:null}
}
function leanStrip(v,side){
 let s='',p=peaks(v),idx=assist[side]?p.selected:cyl[side]<0?v.egt.indexOf(Math.max(...v.egt)):cyl[side]
 if(v.bad)return X(12,328,126,350)
 s+=text(75,322,'FF '+v.fuel.toFixed(1)+' GPH',white,17)
 ;[v.egt,v.cht].forEach((arr,j)=>{
 let y=356+j*193,scale=n=>clamp(n/(j?535:1650),0,1)*104
 s+=text(75,y,(j?'CHT':'EGT')+'  '+arr[idx]+' °F',cyan,17)
 arr.forEach((n,i)=>{
 let x=26+i*33,h=scale(n)
 s+=text(x,y+138,i+1,i===idx?cyan:white,15)+box(x-10,y+118-h,20,h,j&&n>475?light('cht',n):i===idx?cyan:white)
 if(!j&&assist[side]&&p.tops[i])s+=rect(x-11,y+115-scale(p.tops[i]),22,6,0,'none',cyan)
 })
 })
 if(assist[side])s+=text(75,519,'Δ PEAK '+(p.delta===null?'––':p.delta+'°'),cyan,15)
 return s
}
// Degrees per second in a coordinated turn: 1,091 · tan(bank) / true airspeed in knots.
const turnRate=()=>1091*Math.tan(sim.bank*Math.PI/180)/(sim.ias*(1+sim.alt*.000017))
function aircraft(){
 const heading=((sim.heading+t*turnRate())%360+360)%360
 return {hdg:Math.round(heading)%360,alt:Math.round((sim.alt+t*sim.vs/60+(baro-29.92)*1000)/10)*10}
}
const makeRadios=()=>({COM:{tune:0,channels:[[119300,123450],[121500,124800]]},NAV:{tune:0,channels:[[116100,110500],[110500,113200]]}})
let rx=makeRadios(),mic=0,listen=[true,false,true,false],channelStep=25
const freq=(mode,n)=>(n/1000).toFixed(mode==='NAV'?2:3)
function radioKey(key){
 const [mode,cmd]=key.split(':')
 if(!rx[mode])return false
 const d=rx[mode]
 if(cmd==='select'){d.tune=1-d.tune;return true}
 const line=d.channels[d.tune]
 if(dead()||failed(values(t).f)===d.tune+9)return true
 if(cmd==='swap')line.reverse()
 else{
 let mhz=Math.floor(line[1]/1000),khz=line[1]%1000,sign=cmd.endsWith('+')?1:-1,lo=mode==='COM'?118:108,count=mode==='COM'?19:10
 if(cmd[0]==='M')mhz=lo+(mhz-lo+count+sign)%count
 else khz=(khz+sign*(mode==='COM'?channelStep:50)+1000)%1000
 line[1]=mhz*1000+khz
 }
 return true
}
function radioFace(v){
 let s=''
 for(let i=0;i<2;i++){
 let y=19+i*24,bad=failed(v.f)===9+i
 for(let mode of ['NAV','COM']){
 const com=mode==='COM',x=com?776:3,d=rx[mode],line=d.channels[i],sel=d.tune===i
 let standby=com?x+130:x+71
 s+=text(com?1002:23,y,mode+(i+1),white,14)
 s+=text(com?x+41:x+171,y,freq(mode,line[0]),(com?(audioOff()?0:mic)===i:source===i+1)?green:white,17)
 s+=text(standby,y,freq(mode,line[1]),sel?cyan:white,17)
 if(sel)s+=rect(standby-(com?40:34),y-16,com?80:68,21,1,'none',cyan)+text(com?x+85:x+117,y,'↔',cyan,15)
 if(bad)s+=X(com?x:41,y-16,com?175:171,20)
 }
 }
 return s
}
let xp,menu='',timerOn=false,timerStart=0,elapsed=0
function resetXP(){xp={mode:'ALT',code:'1200',old:'',draft:'',due:0,ident:0};menu='';timerOn=false;elapsed=0}
resetXP()
const now=()=>performance.now()
function closeMenu(){menu='';xp.due=0;xp.draft='';alertOpen=false}
function xpKeys(){
 if(menu==='xp')return {0:'STBY',1:'ON',2:'ALT',3:'GND',5:'VFR',7:'CODE',8:'IDENT',10:'BACK',11:'ALERTS'}
 if(menu==='digits')return {0:'0',1:'1',2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'IDENT',9:'BKSP',10:'BACK',11:'ALERTS'}
 if(menu==='timer')return {1:timerOn?'STOP':'START',2:'RESET',10:'BACK',11:'ALERTS'}
 if(menu==='pfd')return {0:'DFLTS',1:'WIND',4:'BRG1',5:'BRG2',8:'STD BARO',10:'BACK',11:'ALERTS'}
 return null
}
let winds=false,brg=[false,false]
function xpAction(n){
 if(xpOff()&&['XPDR','IDENT','VFR'].includes(n))return true
 if(n==='XPDR'){closeMenu();menu='xp'}
 else if(n==='CODE'){menu='digits';xp.draft='';xp.due=now()+10000}
 else if(n==='IDENT'){if(xp.mode!=='STBY'){xp.ident=now()+18000;closeMenu()}}
 else if(n==='VFR'){if(xp.old){xp.code=xp.old;xp.old=''}else{xp.old=xp.code;xp.code='1200'}closeMenu()}
 else if(menu==='xp'&&['ALT','GND','STBY','ON'].includes(n)){xp.mode=n;if(n==='STBY')xp.ident=0;closeMenu()}
 else if(menu==='digits'&&(/^[0-7]$/.test(n)||n==='BKSP')){
 if(n==='BKSP')xp.draft=xp.draft.slice(0,-1)
 else if(xp.draft.length<4)xp.draft+=n
 xp.due=now()+(xp.draft.length===4?5000:10000)
 }
 else if(n==='PFD'){menu='pfd'}
 else if(n==='STD BARO')baro=29.92
 else if(n==='WIND')winds=!winds
 else if(n==='BRG1'||n==='BRG2')brg[Number(n[3])-1]=!brg[Number(n[3])-1]
 else if(n==='DFLTS'){winds=false;brg=[false,false];inset=false}
 else if(n==='TMR/REF')menu='timer'
 else if(menu==='timer'&&['START','STOP','RESET'].includes(n)){
 if(n==='RESET'){elapsed=0;timerOn=false}
 else if(timerOn){elapsed+=now()-timerStart;timerOn=false}else{timerStart=now();timerOn=true}
 }
 else if(menu&&['BACK','CLR'].includes(n)){closeMenu()}
 else return false
 return true
}
function xpDisplay(){
 if(xpOff())return 'XPDR off'
 const draft=menu==='digits'
 // no air data means no pressure altitude to report
 return 'XPDR '+(draft?xp.draft.padEnd(4,'_'):xp.code)+' '+xp.mode+(xp.mode==='ALT'&&values(t).f===7?' ×':'')+(xp.ident>now()?' IDNT':'')
}
function overlays(f){
 let s=''
 if(menu==='timer'){
 let secs=Math.floor((elapsed+(timerOn?now()-timerStart:0))/1000),clock=[Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60].map(a=>('0'+a).slice(-2)).join(':')
 s+=rect(704,460,312,94,4,ink,white)+text(860,488,'TIMER   /   UP',white,18)+text(860,531,clock,cyan,31)
 }
 if(winds&&![7,8,11].includes(f))s+=box(11,347,116,64,ink)+text(69,373,'WIND',white,15)+text(69,397,'240°  08KT',white,16)
 if(![8,11].includes(f))brg.forEach((b,i)=>{if(b&&!(i&&failed(f)===10))s+=box(706,558+40*i,132,34,ink)+text(772,581+40*i,'VOR'+(i+1)+'  '+(i?'304°':'146°'),cyan,16)})
 return s
}
const fixes=[[19,17,'MATHER'],[-237,-93,'METRO'],[-156,186,'FIELD A'],[230,-302,'FIX 1'],[275,118,'FIELD B'],[-62,-218,'FIELD C'],[-352,155,'FIELD D']]
let routePanel='',destination=2,routeSide=1,pointerIndex=2
const distance=i=>Math.hypot(...fixes[i].slice(0,2))/21
const routeCourse=(i=destination)=>Math.round(Math.atan2(fixes[i][0],-fixes[i][1])*180/Math.PI+360)%360
function ete(){
 let secs=Math.round(distance(destination)/sim.ias*3600)
 return Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')
}
function routeList(){
 let list=fixes.map((_,i)=>i)
 return routePanel==='NRST'?list.sort((a,b)=>distance(a)-distance(b)):list
}
function routeAction(n,i){
 if(routePanel&&i===routeSide){
 if(['FMS+','FMS-'].includes(n)){
 let ids=routeList()
 pointerIndex=ids[(ids.indexOf(pointerIndex)+(n==='FMS+'?1:-1)+ids.length)%ids.length];return true
 }
 if(n.startsWith('fix-')){pointerIndex=+n.slice(4);return true}
 if(n==='ENT'){destination=pointerIndex;routePanel='';if(i){page='MAIN';schoolPage=''}return true}
 if(['CLR','BACK','ENGINE'].includes(n)){routePanel='';return n!=='ENGINE'}
 }
 if(!['FPL','D→','NRST'].includes(n))return false
 if(back||failed(values(t).f))return false
 routePanel=routePanel===n&&routeSide===i?'':n;routeSide=i
 pointerIndex=routePanel==='NRST'?routeList()[0]:destination
 return true
}
function routeWindow(){
 let s=rect(494,123,511,478,7,'#0b141ffb','#bbc9d3')+text(749,161,({'FPL':'FLIGHT PLAN','D→':'DIRECT TO','NRST':'NEAREST'})[routePanel]+'   /   PRACTICE',cyan,22)
 s+=text(600,203,'FIX',white,16)+text(810,203,'BRG',white,16)+text(933,203,'DIS',white,16)
 routeList().forEach((i,j)=>{
 let y=215+42*j,selected=pointerIndex===i,col=selected?ink:i===destination?mag:white
 s+='<g data-key="fix-'+i+'">'+box(507,y,485,39,selected?cyan:'#1b2a37')+text(523,y+26,(i===destination?'→ ':'')+fixes[i][2],col,21,'start')+text(810,y+26,bearing(routeCourse(i)),col,19)+text(933,y+26,distance(i).toFixed(1)+' NM',col,18)+'</g>'
 })
 return s+text(749,542,'FMS or tap to select   •   ENT to go direct',white,18)+text(749,577,'CLR closes   /   Fictional geometry',gray,16)
}
