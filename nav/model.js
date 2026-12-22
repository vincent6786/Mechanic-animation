// Magnetic degrees, horizontal nautical miles east and north, feet above a zero-elevation field.
// VORs: FAA NASR cycle 2026-11-26 positions in NM from SAC VORTAC on a 17° E grid, the declination of SAC, LIN, HNW
// and MOD (MYV 16° E and ILA 18° E read about 1° off their charted radials). I-LAB is a training localizer, not a real one.
// The flight director is an explanatory control law, not flight software.
const rad=Math.PI/180,ft=6076.1155,clamp=(n,l,h)=>Math.max(l,Math.min(h,n))
const wrap=a=>((a%360)+360)%360,delta=a=>wrap(a+180)-180
const sin=a=>Math.sin(a*rad),cos=a=>Math.cos(a*rad),atan=(e,n)=>wrap(Math.atan2(e,n)/rad)
const hd=a=>String(Math.round(wrap(a))%360||360).padStart(3,'0')+'°'
const fix=(n,d=1)=>Number(n).toFixed(d),signed=(v,d=0)=>(v>0?'+':'')+fix(v,d)
const vec=(b,r=1)=>[r*sin(b),r*cos(b)],sum=([x,y],[e,n])=>[x+e,y+n],len=p=>Math.hypot(...p)
const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
const navaids=[
 {code:'SAC',freq:'115.20',p:[0,0],type:'VOR'},
 {code:'LIN',freq:'114.80',p:[31.27,-13.5],type:'VOR'},
 {code:'I-LAB',freq:'108.10',p:[0,1.5],type:'LOC'},
 {code:'—',freq:'113.00',p:[0,0],type:'VOR',silent:true},
 {code:'HNW',freq:'115.50',p:[31.06,27.28],type:'VOR'},
 {code:'MOD',freq:'114.60',p:[41.35,-38.43],type:'VOR'},
 {code:'MYV',freq:'110.80',p:[-12.43,37.25],type:'VOR'},
 {code:'ILA',freq:'114.40',p:[-32.27,29.52],type:'VOR'}]
// Training NDB on the I-LAB final approach course. Not a real station.
const ndbs=[{code:'TRN',freq:'365',p:[0,-4.5]},{code:'—',freq:'400',p:[0,0],silent:true}],adfRange=60
const topics=['vor','hsi','ils','gps','hold','arc','track','wind','compass']
const base=()=>({
 x:1.1,y:-9,hdg:0,bug:0,crs:0,crs2:135,leg:0,alt:3000,sel:4000,vs:0,tas:100,wind:0,from:270,bank:0,
 source:1,nav1:0,nav2:1,stby1:2,stby2:0,brg1:'nav1',brg2:'off',adf:0,adfStby:1,direct:false,obs:false,obsCourse:0,fail:'none',
 phase:'TERM',sats:7,baro:false,geometry:'good',fault:'ok',forecast:'good',prediction:false,
 inbound:0,arrival:25,turn:1,legSec:60,timer:0,timing:false,radius:10,intercept:30,outbound:false,
 lat:39,accel:0,variation:13,deviation:0,
 fd:false,ap:false,latMode:'ROL',vert:'PIT',arm:'',gsArm:false,alts:false,pitchRef:0,speedRef:100,
 vsRef:0,altRef:3000,rollRef:0,power:0,alert:'',alertLife:0,elapsed:0,
 path:[],crossed:false,apFlash:0,armedFlash:0,failedMode:'',failureTime:0,passed:false,stop:''
})
function initial(topic,setup={}){
 const s=Object.assign(base(),{topic},setup)
 if(!('bug' in setup))s.bug=s.hdg
 if(!('altRef' in setup))s.altRef=s.alt
 if(topic==='hold'){s.hdg=s.arrival;placeHold(s)}
 if(topic==='arc'&&setup.startArc)placeArc(s)
 if(s.source===0&&!s.obs)s.obsCourse=s.leg
 if(s.fd&&s.vert==='PIT')s.alts=true
 return s
}
function placeHold(s){[s.x,s.y]=vec(s.arrival+180,3);s.leg=s.inbound;s.bug=s.hdg=s.arrival}
function placeArc(s){s.x=0;s.y=s.radius;s.bug=s.hdg=wrap(90*s.turn);s.crs=wrap(10*s.turn)}
function entry(inbound,arrival,side){
 // AIM 5-3-8 figure. Reflect across inbound axis for left turns.
 const d=delta((arrival-inbound)*side)
 const edge=Math.min(Math.abs(d-110),Math.abs(d+70),180-Math.abs(d))
 const type=d>=110?'Teardrop':d< -70?'Parallel':'Direct'
 return {type,edge,out:wrap(inbound+180),first:wrap(inbound+180-(type==='Teardrop'?30*side:0))}
}
function windSolution(s,desired){
 const w=sum(vec(s.hdg,s.tas),vec(s.from+180,s.wind))
 const cross=s.wind*sin(s.from-desired),head=s.wind*cos(s.from-desired)
 const wca=Math.asin(clamp(cross/s.tas,-1,1))/rad
 return {air:vec(s.hdg,s.tas),wind:vec(s.from+180,s.wind),w,track:atan(...w),gs:len(w),cross,head,wca,corrected:wrap(desired+wca),onGS:s.tas*cos(wca)-head}
}
// WAAS GPS (GIA 63W), simplified. The satellite thresholds belong to this lab's model, not to any published table.
// Phase LPV is the final approach, past the final approach fix. Annunciation and message text follow the G1000.
function integrity(s){
 const req=s.baro?4:5,fixOK=s.sats>=4&&s.fault!=='pos'
 const ok=fixOK&&s.sats>=req&&s.geometry==='good'&&s.fault!=='integrity'
 const approach=s.phase==='LPV',loi=fixOK&&!ok,abort=loi&&approach
 // Without WAAS but with integrity, the approach is flown as LNAV. The message appears from the terminal area.
 const downgrade=ok&&s.fault==='waas'&&(approach||s.phase==='TERM')
 return {req,ok,fixOK,approach,loi,abort,downgrade,flagged:!fixOK,fde:ok&&s.sats>=req+1,
  annunciation:approach?(!fixOK||abort?'':downgrade?'LNAV':'LPV'):s.phase,
  message:!fixOK?'GPS NAV LOST':abort?'ABORT APR':downgrade?'APR DWNGRADE':'',
  // LPV and LNAV hold their final 0.3 NM value. After an abort the lab shows 1 NM.
  scale:abort?1:({DPRT:.3,TERM:1,ENR:2,LPV:.3,MAPR:.3})[s.phase]}
}
function course(s){return s.source===0?(s.obs?s.obsCourse:s.leg):s.source===1?s.crs:s.crs2}
function radio(s,j){return navaids[s['nav'+j]]}
// G1000 bearing pointer n (1 or 2). null: pointer and information window are both absent.
// Distance is the GPS great-circle distance (horizontal), so it needs a GPS position but no station ranging.
function bearingSource(s,n,gpsStat){
 const src=s['brg'+n]
 if(src==='off')return null
 let st,data
 if(src==='gps'){st={code:'FIX A',p:[0,0]};data=!gpsStat.flagged}
 else if(src==='adf'){st=ndbs[s.adf];data=!st.silent&&s.fail!=='adf'&&Math.hypot(s.x-st.p[0],s.y-st.p[1])<=adfRange}
 else{
  st=radio(s,n)
  if(st.type==='LOC')return null
  data=!st.silent&&s.fail!=='nav'
 }
 const range=Math.hypot(s.x-st.p[0],s.y-st.p[1])
 return {n,src,label:src==='gps'?'GPS':src==='adf'?'ADF':'NAV'+n,data,code:st.code,ident:src==='adf'?st.freq:st.code,p:st.p,
  dist:data&&gpsStat.fixOK?range:null,angle:data&&range>.03?atan(st.p[0]-s.x,st.p[1]-s.y):null}
}
function nav(s){
 const gps=s.source===0,st=gps?{type:'GPS',code:'FIX A',p:[0,0]}:radio(s,s.source)
 const loc=st.type==='LOC',c=course(s),x=s.x-st.p[0],y=s.y-st.p[1],range=Math.hypot(x,y)
 const radial=atan(x,y),bearing=wrap(radial+180),rel=delta(radial-c),right=x*cos(c)-y*sin(c),along=x*sin(c)+y*cos(c),gpsStat=integrity(s)
 const flag=loc?'':along>0?'FROM':'TO'
 let why='',dev,fs,unit,gsError=0,gp=0,gsValid=false
 if(gps){
  fs=gpsStat.scale;unit=' NM';dev=-right/fs
  if(gpsStat.flagged)why=gpsStat.message
 }else if(loc){
  // Simulated runway 36. LOC antenna 1.5 NM beyond threshold, half-width 350 ft there.
  fs=Math.atan2(350,1.5*ft)/rad;unit='°'
  const theta=delta(atan(x,-y));dev=-theta/fs
  if(s.fail==='nav')why='LOC FAIL'
  else if(!((range<=18&&Math.abs(theta)<=10)||(range<=10&&Math.abs(theta)<=35))||s.y>=0)why='LOC OUT'
  const dist=1000/ft-s.y
  gp=dist*ft*Math.tan(3*rad)
  gsError=(3-Math.atan2(s.alt,ft*dist)/rad)/.7
  gsValid=!why&&s.fail!=='gs'&&dist<=10&&Math.abs(theta)<=8
 }else{
  fs=10;unit='°';dev=-Math.asin(clamp(sin(rel),-1,1))/rad/fs
  if(st.silent||s.fail==='nav')why='NO VOR'
  else if(range<Math.max(.07,.25*s.alt/ft))why='CONE'
  else if(Math.abs(Math.abs(rel)-90)<1)why='OFF'
 }
 if(Math.abs(dev)<1e-10)dev=0
 const valid=!why,signal=gps?'GPS':st.type+s.source
 const desired=s.topic==='hold'?s.inbound:s.topic==='arc'?wrap(radial+90*s.turn):loc?0:c
 const wind=windSolution(s,desired)
 const brg=[1,2].map(n=>bearingSource(s,n,gpsStat))
 const arcError=Math.hypot(s.x,s.y)-s.radius
 const intercept=wrap(c-Math.sign(right)*s.intercept)
 const intWind=windSolution(s,intercept)
 const compassErr=sin(s.lat)*(-1.15*s.bank*cos(s.hdg)-16*s.accel*sin(s.hdg))
 const magnetic=wrap(s.hdg+s.deviation+compassErr)
 return {st,signal,gps,loc,valid,why,c,x,y,range,radial,bearing,right,along,flag:valid?flag:'',fs,unit,dev,dots:dev*2,
  gsValid,gp,gsError,gpsStat,wind,desired,brg,arcError,intercept,intWind,compassErr,magnetic,
  depth:entry(s.inbound,s.arrival,s.turn),rate:Math.tan(s.bank*rad)*9.80665/(s.tas*.514444)/rad}
}
function inform(s,msg,dur=8){s.alert=msg;s.alertLife=dur}
function roll(s,level=false){
 s.latMode='ROL';s.arm='';s.rollRef=level||Math.abs(s.bank)<6?0:clamp(s.bank,-22,22)
}
function pit(s){s.vert='PIT';s.alts=true;s.pitchRef=clamp(Math.atan2(s.vs,ft*s.tas/60)/rad,-15,20)}
function fdOn(s){if(!s.fd){s.fd=true;roll(s);pit(s)}}
function disconnect(s){
 if(s.ap){s.ap=false;s.apFlash=5;inform(s,'AP disengaged · follow the command bars manually',5)}
 else s.apFlash=0
}
function revert(s,reason){
 if(s.vert==='GS')pit(s)
 s.gsArm=false;roll(s,true);inform(s,reason+' · ROL, verify modes',10)
}
function changeSource(s,target){
 if(target===s.source)return
 s.source=target
 if(s.fd&&(s.arm||!['HDG','ROL','GA'].includes(s.latMode)||s.gsArm)){
  revert(s,'CDI source changed')
 }else inform(s,'CDI source changed · check the HSI')
}
function changeRadio(s,j){
 const a='nav'+j,b='stby'+j
 ;[s[a],s[b]]=[s[b],s[a]]
 if(s.fd&&s.source===j&&(!['HDG','ROL'].includes(s.latMode)||s.arm)){
  const vor=s.latMode==='VOR'&&radio(s,j).type==='VOR'
  revert(s,'NAV retuned')
  if(vor)s.arm='VOR'
 }
}
function capture(s,mode){s.latMode=mode;s.arm='';s.armedFlash=10}
function afcs(s,k){
 s.failureTime=0
 const q=nav(s)
 if(k==='DISC'){disconnect(s);return}
 if(k==='FD'){
  if(s.ap){inform(s,'FD key inhibited while AP is engaged');return}
  if(s.fd){s.fd=false;s.gsArm=false;roll(s);s.alts=false;s.vert='PIT'}else fdOn(s)
  return
 }
 if(k==='AP'){
  if(s.ap){disconnect(s);return}
  fdOn(s);s.ap=true;s.apFlash=0;inform(s,'AP engaged · monitor active modes');return
 }
 if(k==='GA'){disconnect(s);fdOn(s);s.latMode='GA';s.vert='GA';s.arm='';s.gsArm=false;s.alts=false;s.pitchRef=7;inform(s,'GA · AP off, hand fly the missed approach');return}
 if(k==='UP'||k==='DN'){
  const sign=k==='UP'?1:-1
  if(!s.fd)return
  if(s.vert==='VS')s.vsRef=clamp(s.vsRef+100*sign,-3000,1500)
  else if(s.vert==='FLC')s.speedRef=clamp(s.speedRef-sign,70,165)
  else if(s.vert==='PIT')s.pitchRef=clamp(s.pitchRef+.5*sign,-15,20)
  else inform(s,'NOSE keys adjust PIT, VS or FLC')
  return
 }
 fdOn(s)
 if(k==='HDG'){
  if(s.latMode==='HDG')roll(s)
  else {s.latMode='HDG';s.arm=''}
  if(s.vert==='GS')pit(s)
  s.gsArm=false;return
 }
 if(k==='NAV'||k==='APR'){
  if(!q.valid){inform(s,'No valid course for capture');return}
  if(k==='APR'&&q.gps){inform(s,'GPS leg only · no database approach loaded');return}
  if(q.loc&&Math.abs(delta(s.hdg))>105){inform(s,'Front-course exercise only · back course excluded');return}
  const mode=q.gps?'GPS':q.loc?'LOC':k==='APR'?'VAPP':'VOR'
  const wantGS=k==='APR'&&q.loc
  if((s.arm===mode||s.latMode===mode)&&wantGS===(s.gsArm||s.vert==='GS')){
   roll(s);if(s.vert==='GS')pit(s);s.gsArm=false;return
  }
  if(s.vert==='GS'&&!wantGS)pit(s)
  s.gsArm=wantGS&&s.vert!=='GS'
  if(Math.abs(q.dots)<1)capture(s,mode)
  else s.arm=mode
  return
 }
 if(['ALT','VS','FLC'].includes(k)){
  if(s.vert===k){pit(s);return}
  s.vert=k;s.alts=k!=='ALT'
  if(k==='ALT')s.altRef=Math.round(s.alt/10)*10
  if(k==='VS')s.vsRef=clamp(Math.round(s.vs/100)*100,-3000,1500)
  if(k==='FLC')s.speedRef=clamp(Math.round(s.tas),70,165)
 }
}
function monitor(s,q){
 if(!s.fd)return
 if(!q.valid&&(s.arm||['VOR','VAPP','LOC','GPS'].includes(s.latMode))){
  s.failedMode=s.arm||s.latMode;s.failureTime=10;revert(s,q.why);return
 }
 if(s.arm&&q.valid&&Math.abs(q.dots)<1)capture(s,s.arm)
 if(s.vert==='GS'&&!q.gsValid){s.failedMode='GS';s.failureTime=10;pit(s);inform(s,'GS lost · PIT, verify vertical guidance',10)}
 if(s.gsArm&&s.latMode==='LOC'&&q.gsValid&&q.gsError>=-.025&&q.gsError<.13){
  s.vert='GS';s.gsArm=false;s.alts=false;s.armedFlash=10
 }
 if(s.alts&&['VS','PIT','FLC'].includes(s.vert)&&Math.abs(s.sel-s.alt)<Math.max(25,Math.abs(s.vs)/8)&&s.vs*(s.sel-s.alt)>0){
  s.vert='ALTS';s.altRef=s.sel;s.alts=false
 }
 if(s.vert==='ALTS'&&Math.abs(s.alt-s.altRef)<5){s.vert='ALT';s.armedFlash=10}
}
function command(s,q){
 let angle=s.rollRef,v=s.vs
 if(s.latMode==='HDG')angle=delta(s.bug-s.hdg)*1.35
 if(s.latMode==='GA')angle=0
 if(['VOR','LOC','GPS','VAPP'].includes(s.latMode)){
  let correction=clamp(Math.atan2(q.right,Math.max(.4,s.tas/65))/rad,-40,40)
  if(q.loc)correction=clamp(Math.atan2(q.x,.68)/rad,-30,30)
  angle=delta(q.desired-correction-q.wind.track)*1.35
 }
 if(s.vert==='PIT'||s.vert==='GA')v=Math.tan(s.pitchRef*rad)*s.tas*ft/60
 if(s.vert==='VS')v=s.vsRef
 if(s.vert==='ALT'||s.vert==='ALTS')v=clamp((s.altRef-s.alt)*6,-1200,1200)
 if(s.vert==='GS')v=-q.wind.w[1]*ft/60*Math.tan(3*rad)+(q.gp-s.alt)*7
 if(s.vert==='FLC'){
  const request=s.power+40*(s.tas-s.speedRef)
  v=s.sel>s.alt?Math.max(0,request):s.sel<s.alt?Math.min(0,request):0
 }
 let limit=Math.min(22,Math.atan(3*rad*s.tas*.514444/9.80665)/rad)
 return {angle:clamp(angle,-limit,limit),v:clamp(v,-3000,2500)}
}
function step(s,dt){
 s.elapsed+=dt
 if(s.timing)s.timer+=dt
 if(s.alertLife>0)s.alertLife-=dt
 s.failureTime=Math.max(0,s.failureTime-dt);s.apFlash=Math.max(0,s.apFlash-dt);s.armedFlash=Math.max(0,s.armedFlash-dt)
 const q=nav(s)
 monitor(s,q)
 if(s.ap){
  const cmd=command(s,q)
  s.bank+=(cmd.angle-s.bank)*Math.min(1,dt*1.05)
  s.vs+=(cmd.v-s.vs)*Math.min(1,dt*1.3)
  if(s.vert==='FLC')s.tas=clamp(s.tas+(s.power-s.vs)*dt/140,65,170)
 }
 if(s.topic==='compass'&&s.accel){
  s.tas=clamp(s.tas+dt*s.accel*2,65,170)
  if(s.tas===65||s.tas===170)s.accel=0
 }
 s.hdg=wrap(s.hdg+Math.tan(s.bank*rad)*9.80665/(s.tas*.514444)/rad*dt)
 const motion=windSolution(s,0)
 s.x+=motion.w[0]*dt/3600;s.y+=motion.w[1]*dt/3600;s.alt+=s.vs*dt/60
 if(!s.path.length||len([s.path.at(-1)[0]-s.x,s.path.at(-1)[1]-s.y])>.035){
  s.path.push([s.x,s.y]);if(s.path.length>800)s.path.shift()
 }
 if(s.alt<0){s.alt=0;s.stop='Field elevation · reset the exercise'}
 if((s.topic==='ils'||s.topic==='afcs'&&q.loc)&&s.y>=0)s.stop='Threshold · end of demonstration'
 if(Math.hypot(s.x,s.y)>50||s.alt>18000)s.stop='Outside practice area · reset the exercise'
}
