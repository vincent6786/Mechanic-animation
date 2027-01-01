const ink='#f5faff',muted='#9fb8cd',cyan='#66dfff',mint='#65ecd2',gold='#ffc371',pink='#ff62f6',green='#51fc6c',red='#ff727a',navy='#091724'
const sourceColor=q=>q.gps?pink:green
function paint(g){
 const line=(pts,col=ink,w=1,dash=[])=>{
  if(!pts.length)return
  g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p)
  g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash);g.stroke();g.setLineDash([])
 }
 const poly=(pts,col,edge='',w=1)=>{
  g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p)
  g.closePath();g.fillStyle=col;g.fill();if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke()}
 }
 const rect=(x,y,w,h,c,border='')=>{g.fillStyle=c;g.fillRect(x,y,w,h);if(border){g.lineWidth=1.5;g.strokeStyle=border;g.strokeRect(x,y,w,h)}}
 const label=(x,y,t,col=ink,size=16,a='center',font='Inter',weight=600)=>{
  g.font=weight+' '+size+'px '+font+',sans-serif';g.fillStyle=col;g.textAlign=a;g.textBaseline='middle';g.fillText(String(t),x,y)
 }
 const circle=(x,y,r,col,edge='',w=1)=>{
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);if(col){g.fillStyle=col;g.fill()}if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke()}
 }
 const local=(x,y,a,fn)=>{g.save();g.translate(x,y);g.rotate(a*rad);fn();g.restore()}
 const arrow=(x,y,x2,y2,c,w=2,r=9,d=[])=>{
  line([[x,y],[x2,y2]],c,w,d)
  local(x2,y2,atan(x2-x,y-y2),()=>poly([[0,-1],[-r*.46,r],[0,r*.73],[r*.46,r]],c))
 }
 const plane=(x,y,a,r,c=ink)=>local(x,y,a,()=>{
  g.scale(r/20,r/20);poly([[0,-22],[2.6,-17],[3,-5],[20,0],[20,3],[3,1],[2,14],[7,17],[7,19],[0,18],[-7,19],[-7,17],[-2,14],[-3,1],[-20,3],[-20,0],[-3,-5],[-2.6,-17]],c,'#0a1724',1)
 })
 return {line,poly,rect,label,circle,local,arrow,plane}
}
const tickName=n=>n%90===0?['N','E','S','W'][wrap(n)/90]:String(wrap(n)/10)
// Clickable fields of the open window, rebuilt on every paint: [x,y,width,height,field].
let pfdHits=[]
function pfd(g,s,q,now=clockNow()){
 const {line,poly,rect,label,circle,local,plane}=paint(g)
 const col=sourceColor(q),dark='#09131ff7'
 pfdHits=[]
 g.save();g.beginPath();g.rect(0,0,720,660);g.clip()
 const pitch=Math.atan2(s.vs,ft*s.tas/60)/rad
 local(360,185,-s.bank,()=>{
  g.translate(0,pitch*6)
  const sky=g.createLinearGradient(0,-240,0,0);sky.addColorStop(0,'#00338b');sky.addColorStop(1,'#348ace')
  const land=g.createLinearGradient(0,0,0,480);land.addColorStop(0,'#88532a');land.addColorStop(1,'#4e3623')
  rect(-950,-1100,1900,1100,sky);rect(-950,0,1900,1300,land)
  line([[-650,0],[650,0]],ink,2)
  for(let a=-25;a<=25;a+=2.5){
   if(!a||Math.abs(a-pitch)>16)continue
   const y=-a*6,w=a%10===0?55:a%5===0?31:14
   line([[-w,y],[w,y]],ink,2)
   if(w>35)for(let k of [-1,1])label(k*75,y,Math.abs(a),ink,15)
  }
 })
 // Bank pointer, pitch references and FD command bars.
 local(360,191,-s.bank,()=>{
  line(Array.from({length:61},(_,j)=>vecScreen(j-30,115)),ink,2)
  for(let a of [-60,-45,-30,-20,-10,10,20,30,45,60])local(0,0,a,()=>{
   line([[0,-115],[0,a%30===0?-130:-123]],ink,2)
  })
  poly([[-7,-130],[7,-130],[0,-116]],ink)
 })
 poly([[360,76],[350,90],[370,90]],ink,'#0b2959')
 rect(350,93,20,4,ink)
 if(s.fd){
  let cmd=command(s,q),cp=Math.atan2(cmd.v,s.tas*ft/60)/rad
  local(360,185+clamp((pitch-cp)*6,-69,65),clamp(cmd.angle-s.bank,-45,45),()=>{
   for(let k of [-1,1])poly([[0,-5],[k*82,10],[k*98,24],[k*32,11]],'#fa3bfa','#441045',2)
  })
 }
 for(const k of [-1,1]){
  poly([[360,184],[360+k*76,202],[360+k*52,204],[360,193]],'#ffda23','#1e2434',2)
  poly([[360+k*108,182],[360+k*151,182],[360+k*151,190],[360+k*123,190]],'#ffdd22','#102544',2)
 }
 // Tapes use an equal IAS/TAS assumption in this planar trainer.
 function tape(alt){
  const x=alt?551:62,v=alt?s.alt:s.tas,inc=alt?100:10,step=alt?.52:5.2,w=alt?98:83
  rect(x,87,w,204,'#192939a6','#c0daecaa')
  g.save();g.beginPath();g.rect(x,87,w,204);g.clip()
  // Speed ranges of the G1000 on this aircraft: stall warning, normal, caution, red line. White: flaps in landing position.
  if(!alt)for(const [a,b,c,u,d] of [[20,53,red,7,7],[53,58,'#ffdf4d',7,7],[58,129,'#35d07c',7,7],[129,178,'#ffdf4d',7,7],[178,250,red,7,7],[58,91,ink,11,4]])
   rect(x+w-u,185+(v-b)*step,d,(b-a)*step,c)
  const e=alt?0:11 // the marks stand left of the ranges
  for(let j=Math.floor(v/inc)-3;j<=Math.ceil(v/inc)+3;j++){
   if(j<0)continue
   const y=185+(v-j*inc)*step
   label(alt?x+20:x+w-30,y,j*inc,ink,alt?20:22,alt?'left':'right')
   for(let u=0;u<(alt?5:2);u++){
    const y1=y-u*inc*step/(alt?5:2)
    line([[alt?x:x+w-e,y1],[alt?x+(u?8:15):x+w-e-(u?7:13),y1]],ink,2)
   }
  }
  if(alt){
   const y=185+(s.alt-s.sel)*step
   poly([[x,y-9],[x+14,y-9],[x+9,y],[x+14,y+9],[x,y+9]],cyan)
   const c=minColor(s),m=185+(s.alt-s.minimums)*step
   // Barometric minimum bug, on the tape once in range.
   if(c&&m>=87&&m<=291)line([[x+13,m-13],[x+5,m-9],[x+5,m-4],[x,m],[x+5,m+4],[x+5,m+9],[x+13,m+13]],c,2.6)
  }
  g.restore()
  const edge=alt?x:x+w,k=alt?1:-1
  poly([[edge,185],[edge+k*10,175],[edge+k*10,161],[edge+k*(w+8),161],[edge+k*(w+8),209],[edge+k*10,209],[edge+k*10,195]],'#030711',ink,2)
  label(x+w/2,186,alt?Math.round(v/10)*10:Math.round(v),ink,alt?25:29)
  rect(x,292,w,25,dark)
  label(x+w/2,305,alt?(s.baroUnit==='HPA'?Math.round(s.qnh*33.8639)+' HPA':fix(s.qnh,2)+' IN'):'TAS '+Math.round(s.tas),alt?cyan:ink,16)
  if(alt&&s.metric){
   const meters=v=>Math.round(v*.3048)+' MT'
   rect(x,49,w,18,dark);label(x+w/2,58,meters(s.sel),cyan,15)
   rect(x,68,w,18,dark);label(x+w/2,77,s.sel,cyan,17)
   rect(x+22,141,w-22,19,'#030711','#8fa9bf');label(x+w-5,151,meters(s.alt),ink,15,'right')
  }else if(alt||s.fd&&s.vert==='FLC'){rect(x,60,w,26,dark);label(x+w/2,73,alt?s.sel:s.speedRef+' KT',cyan,20)}
 }
 tape(0);tape(1)
 // The magenta trend lines end at the speed and at the altitude in 6 seconds. Without a change there is no line.
 for(const [x,px] of [[145,s.trend*5.2],[553,s.vs*.052]])if(Math.abs(px)>=4)line([[x,185],[x,clamp(185-px,88,290)]],pink,4)
 // Reference speed flags, right of the airspeed tape.
 for(const [key,letter] of [['glide','G'],['vr','R'],['vx','X'],['vy','Y']]){
  const r=s.refs[key],y=185+(s.tas-r.v)*5.2
  if(!r.on||y<94||y>284)continue
  poly([[146,y],[152,y-7],[165,y-7],[165,y+7],[152,y+7]],'#030711',muted,1)
  label(158,y+.5,letter,cyan,12)
 }
 if(minColor(s)){
  rect(478,283,70,36,'#030812',muted);label(513,293,'BARO MIN',ink,12);label(513,309,s.minimums+' FT',minColor(s),15)
 }
 rect(654,87,38,204,'#192939aa')
 for(let n=-2;n<=2;n++){
  let y=185-45*n;line([[655,y],[665,y]],ink,1.6);if(n)label(679,y,Math.abs(n),ink,15)
 }
 let vy=185-clamp(s.vs*.045,-90,90)
 poly([[650,vy],[662,vy-8],[662,vy+8]],ink)
 if(Math.abs(s.vs)>40){rect(661,vy-11,58,22,dark);label(689,vy,Math.round(s.vs/10)*10,ink,16)}
 // Vertical deviation: glideslope (green) or GPS glidepath (magenta), two dots each side.
 if(q.vdi){
  const c=q.vdi.kind==='gp'?pink:green
  rect(524,88,25,191,'#0d1c2acc','#8fa9bf88');label(536.5,100,'G',c,17)
  for(let i of [-2,-1,1,2])circle(536.5,185+i*33,3.6,null,ink,1.5)
  line([[524,185],[549,185]],ink,1.6)
  if(q.vdi.valid){
   const y=185-clamp(q.vdi.error,-1,1)*66
   poly([[536.5,y-11],[545,y],[536.5,y+11],[528,y]],c,'#10202c',1.5)
  }
 }
 // HSI: the 360° rose, or the 140° arc (HSI FMT).
 if(s.hsiArc)arcHSI(g,s,q,now)
 else local(360,475,0,()=>{
  circle(0,0,158,'#10192288','#e3eeff55',1.5)
  for(let n=0;n<360;n+=5)local(0,0,n-s.hdg,()=>{
   line([[0,-156],[0,n%10?-147:-140]],ink,2)
   if(n%30===0)label(0,-125,tickName(n),ink,n%90?20:24)
  })
  local(0,0,s.bug-s.hdg,()=>poly([[-18,-157],[-18,-143],[-7,-143],[0,-151],[7,-143],[18,-143],[18,-157]],cyan,'#065770',1))
  local(0,0,q.wind.track-s.hdg,()=>poly([[0,-143],[5,-135],[0,-127],[-5,-135]],'#0e254b',pink,2.8))
  circle(0,0,95,null,'#b5c7df99',1.2)
  // Bearing pointers lie beneath the CDI: BRG1 single line, BRG2 double line.
  for(const b of q.brg)if(b&&b.angle!==null)local(0,0,b.angle-s.hdg,()=>{
   for(const x of b.n===1?[0]:[-4.5,4.5]){
    line([[x,b.n===1?-135:-122],[x,-95]],cyan,b.n===1?3:2.4)
    line([[x,95],[x,135]],cyan,b.n===1?3:2.4)
   }
   line([[-11,-112],[0,-126],[11,-112]],cyan,3)
   if(b.n===2)line([[0,-126],[0,-136]],cyan,2.4)
  })
  local(0,0,q.c-s.hdg,()=>{
   for(let n of [-2,-1,1,2])circle(32*n,0,4.6,null,ink,1.8)
   let double=s.source===2
   poly([[0,-118],[13,-91],[4,-91],[4,-60],[-4,-60],[-4,-91],[-13,-91]],double?'#172230':col,col,2)
   line([[0,61],[0,117]],col,double?9:6)
   if(double)line([[0,61],[0,117]],'#122439',4)
   if(q.valid){
    let d=clamp(q.dev,-1,1)*64
    line([[d,-55],[d,55]],col,double?9:6)
    if(double)line([[d,-55],[d,55]],'#122439',4)
    if(q.flag){let k=q.flag==='TO'?-1:1;poly([[-10,k*36],[10,k*36],[0,k*54]],col,'#16242b')}
   }
  })
  plane(0,0,0,24)
  if(q.gps&&q.gpsStat.loi)label(-48,32,'LOI','#ffdd22',17)
  else if(q.gps&&now<s.integUntil)label(-52,32,'INTEG OK',green,15)
  rect(-88,-52,57,22,'#152330e6');label(-59,-41,q.signal,col,17)
  if(q.gps){label(54,-41,q.gpsStat.annunciation,ink,16);if(s.obs)label(55,-21,'OBS',pink,14)}
  if(!q.valid){rect(-59,29,118,25,dark);label(0,42,q.why,red,16)}
  else if(q.gps&&Math.abs(q.dev)>1)label(0,68,'XTK '+fix(Math.abs(q.right),2)+' NM',pink,15)
 })
 // Turn rate above the compass: marks at 9° and 18° for half and full standard rate. The line ends at the heading in 6 seconds.
 // Above 4° per second it stops at 24° with an arrowhead.
 const [mid,out]=s.hsiArc?[555,243]:[475,167],turn=6*q.rate,end=clamp(turn,-24,24)
 for(const a of [-18,-9,9,18])local(360,mid,a,()=>line([[0,a%18?-out-4:-out-7],[0,4-out]],ink,2))
 if(!s.hsiArc)poly([[360,318],[352,303],[368,303]],ink)
 if(Math.abs(turn)>.6)line(Array.from({length:25},(_,j)=>{const [x,y]=vecScreen(end*j/24,out);return [360+x,mid+y]}),pink,5)
 if(Math.abs(turn)>24)local(360,mid,end,()=>poly([[0,-out-7],[0,7-out],[Math.sign(end)*13,-out]],pink))
 rect(318,268,84,34,'#030812',ink);label(360,286,hd(s.hdg),ink,25)
 // Arc: the selected heading and course show for 3 s after a change, and while the bug or pointer is off the arc (p. 54).
 for(let j of [0,1]){
  if(s.hsiArc&&!(now<(j?s.crsAt:s.bugAt)+3000||Math.abs(delta((j?q.c:s.bug)-s.hdg))>70))continue
  let x=j?475:128;rect(x,321,117,27,dark)
  label(x+6,335,j?'CRS':'HDG',ink,15,'left');label(x+112,335,hd(j?q.c:s.bug),j?col:cyan,21,'right')
 }
 // Bearing information windows: BRG1 lower left of the HSI, BRG2 lower right (Pilot's Guide p. 57).
 // They are unavailable with the arc (p. 22). With the inset map on, BRG1 narrows to sit between it and the HSI.
 const inset=s.inset.on&&!unusual(s)
 for(const b of s.hsiArc?[]:q.brg){
  if(!b)continue
  const narrow=b.n===1&&inset,x=narrow?145:b.n===1?58:522,y=narrow?548:516,w=narrow?73:140,h=narrow?88:84
  const mid=x+w/2,z=narrow?14:18
  rect(x,y,w,h,dark)
  if(b.data){
   label(mid,y+15,(b.dist===null?'– – . –':fix(b.dist))+' NM',ink,z)
   label(mid,y+(narrow?37:40),b.ident,ink,z+1)
  }else label(mid,y+27,'NO DATA',ink,z)
  const ax=narrow?mid:x+92,ay=narrow?y+72:y+57
  label(narrow?mid:x+56,y+(narrow?59:66),b.label,cyan,narrow?13:16)
  for(const dx of b.n===1?[0]:[-2.5,2.5])line([[ax+dx,ay+17],[ax+dx,ay+3]],cyan,1.6)
  line([[ax-6,ay+7],[ax,ay],[ax+6,ay+7]],cyan,1.6)
 }
 if(inset)insetMap(g,s,q)
 // Black-on-yellow TRAFFIC, top left of the attitude indicator: flashes for 5 s, then steady while a TA remains (p. 70).
 if(s.taCount&&!unusual(s)&&(now-s.taAt>=5000||Math.floor((now-s.taAt)/500)%2===0)){rect(156,56,86,21,'#ffdd22');label(199,67,'TRAFFIC','#000000',15,'center','Inter',800)}
 if(s.windOpt){
  // Wind data below the selected heading box, relative to the aircraft heading (Pilot's Guide p. 67).
  const w=windData(s),n=v=>Math.round(Math.abs(v))
  // Left of the arc, so that it does not cover the rim.
  if(s.hsiArc){g.save();g.translate(-66,0)}
  rect(128,351,98,54,'#05090ff2',muted)
  const to=(x,y,a,r=15)=>{const [dx,dy]=vecScreen(a,r);paint(g).arrow(x-dx,y-dy,x+dx,y+dy,ink,2.4,8)}
  if(!q.gpsStat.fixOK){label(177,369,'NO WIND',ink,16);label(177,389,'DATA',ink,16)}
  else if(s.windOpt===1){
   // Each number sits in line with its arrow: crosswind beside, headwind or tailwind below.
   if(n(w.head))to(153,370,w.head>0?180:0,14)
   if(n(w.cross))to(153,366,w.cross>0?270:90,14)
   label(176,366,n(w.cross),ink,18,'left');label(153,394,n(w.head),ink,18)
  }else{
   if(n(w.speed))to(152,378,wrap(w.from+180-s.hdg))
   if(s.windOpt===2)label(180,378,n(w.speed),ink,19,'left')
   else{label(176,367,(w.head<0&&n(w.head)?'T':'H')+n(w.head),ink,17,'left');label(176,389,'X'+n(w.cross),ink,17,'left')}
  }
  if(s.hsiArc)g.restore()
 }
 rect(0,0,720,49,'#0a101a')
 for(let j of [1,2]){
  const y=j===1?13:36
  label(6,y,'NAV'+j,s.source===j?green:ink,14,'left')
  // NAV tunes standby on the left, active on the right. COM is the reverse.
  label(55,y,navaids[s['stby'+j]].freq,cyan,16,'left')
  label(128,y,radio(s,j).freq,s.source===j?green:ink,16,'left')
  // COM: active on the left, standby on the right. Only the transmitting COM1 active is green.
  const [active,standby]=j===1?['123.450',s.com1Stby]:['122.800','124.000']
  label(595,y,active,j===1?green:ink,15,'right');label(662,y,standby,j===1?ink:'#8b98a5',15,'right')
  label(714,y,'COM'+j,ink,15,'right')
 }
 line([[603,3],[668,3],[668,23],[603,23],[603,3]],cyan,1.2)
 rect(208,0,304,48,'#060e1a','#7691ae')
 if(s.fd||s.apFlash>0){
  const flash=s.armedFlash>0&&Math.floor(s.armedFlash*2)%2===1
  label(244,13,s.arm,ink,15);label(304,13,s.latMode,flash?'#bdffb9':green,18)
  label(359,13,s.ap?'AP':s.apFlash>0&&Math.floor(s.apFlash*2)%2?'AP':'',s.ap?green:gold,18)
  const ref=s.vert==='VS'?signed(s.vsRef)+' FPM':s.vert==='ALT'?Math.round(s.altRef)+' FT':s.vert==='FLC'?s.speedRef+' KT':''
  label(384,13,s.vert+' '+ref,green,16,'left')
  label(490,36,[s.alts?'ALTS':'',s.gsArm?'GS':''].join(' '),ink,15,'right')
  if(s.failureTime>0)label(220,36,s.failedMode+' LOST',Math.floor(s.failureTime*2)%2?gold:'#ad792a',14,'left')
  else label(220,36,s.fd?(s.ap?'SERVOS ON':'HAND FLY'):'',cyan,13,'left')
 }else{
  // Navigation status box: active leg, then distance and bearing to the active waypoint (Pilot's Guide p. 132).
  const fixOK=q.gpsStat.fixOK,[wx,wy]=s.wpt.p,dis=Math.hypot(s.x-wx,s.y-wy)
  label(360,13,(s.direct?'D→ ':'→ ')+s.wpt.code,pink,16)
  label(221,36,'DIS  '+(fixOK?fix(dis):'– – . –')+' NM',ink,16,'left')
  label(498,36,'BRG  '+(fixOK&&dis>.03?hd(atan(wx-s.x,wy-s.y)):'– – –°'),ink,16,'right')
 }
 rect(0,638,720,22,'#080f19')
 // Outside air temperature: the lab assumes a standard (ISA) day.
 rect(0,638,108,22,'#02060c','#59718a');label(8,650,'OAT',ink,13,'left');label(100,650,Math.round(15-2*s.alt/1000)+'°C',ink,15,'right')
 // Transponder Data Box, then System Time.
 const x=s.xpdr,ident=now<x.identUntil,modeColor=x.mode==='STBY'&&!ident?ink:green
 rect(404,638,196,22,'#02060c','#59718a');label(410,650,'XPDR',ink,13,'left')
 if(x.entry!==null){rect(454,641,46,17,'#12452a',green);label(477,650,(x.entry+'____').slice(0,4),green,15)}
 else label(477,650,x.code,modeColor,16)
 label(536,650,ident?'IDNT':x.mode,modeColor,16)
 // The reply indication flashes briefly while Mode A replies are being sent.
 if((x.mode==='ON'||x.mode==='ALT')&&now%4000<350)label(588,650,'R',ink,14)
 const t=new Date(now)
 rect(600,638,120,22,'#02060c','#59718a');label(607,650,'LCL',ink,13,'left')
 label(713,650,[t.getHours(),t.getMinutes(),t.getSeconds()].map(v=>String(v).padStart(2,'0')).join(':'),ink,15,'right')
 if(s.win)pfdWindow(g,s)
 g.restore()
}
// Arc HSI (pp. 54, 57-58). The guide's figures show nothing below the deviation box; the lab puts the aircraft symbol
// at the arc's centre, where it fits. Bearing pointers are not described for the arc: drawing them on it is the lab's choice.
function arcHSI(g,s,q,now){
 const {line,poly,rect,label,circle,local,plane}=paint(g),col=sourceColor(q),cx=360,cy=555,R=235,top=412,half=101
 const on=a=>Math.abs(delta(a))<=70,turned=(a,fn)=>local(cx,cy,a,fn)
 // Where a ray at angle a leaves the deviation box, by its top or its side.
 const inner=a=>Math.min((cy-top)/Math.max(.01,cos(a)),half/Math.max(.01,Math.abs(sin(a))))
 g.beginPath();g.arc(cx,cy,R,-160*rad,-20*rad);g.closePath();g.fillStyle='#10192288';g.fill();g.lineWidth=1.5;g.strokeStyle='#e3eeff55';g.stroke()
 for(let n=0;n<360;n+=5){
  const a=delta(n-s.hdg)
  if(on(a))turned(a,()=>{line([[0,2-R],[0,n%10?11-R:18-R]],ink,2);if(n%30===0)label(0,34-R,tickName(n),ink,n%90?20:24)})
 }
 if(on(s.bug-s.hdg))turned(s.bug-s.hdg,()=>poly([[-18,-R],[-18,14-R],[-7,14-R],[0,6-R],[7,14-R],[18,14-R],[18,-R]],cyan,'#065770',1))
 if(on(q.wind.track-s.hdg))turned(q.wind.track-s.hdg,()=>poly([[0,1-R],[6,11-R],[0,21-R],[-6,11-R]],pink,'#3b0a38',1.5))
 poly([[cx,cy-R+15],[cx-9,cy-R],[cx+9,cy-R]],ink,'#0b2959')
 for(const b of q.brg){
  if(!b||b.angle===null||!on(b.angle-s.hdg))continue
  const a=delta(b.angle-s.hdg)
  turned(a,()=>{
   for(const x of b.n===1?[0]:[-4.5,4.5])line([[x,-inner(a)],[x,28-R]],cyan,b.n===1?3:2.4)
   line([[-11,30-R],[0,16-R],[11,30-R]],cyan,3)
  })
 }
 const rel=delta(q.c-s.hdg),double=s.source===2
 if(on(rel))turned(rel,()=>{
  line([[0,-inner(rel)],[0,38-R]],col,double?9:6)
  if(double)line([[0,-inner(rel)],[0,38-R]],'#122439',4)
  poly([[0,14-R],[14,40-R],[-14,40-R]],double?'#172230':col,col,2)
 })
 rect(266,374,55,21,'#152330e6');label(318,384,q.signal,col,17,'right')
 if(q.gps){label(402,384,q.gpsStat.annunciation,col,16,'left');if(s.obs)label(402,402,'OBS',col,15,'left')}
 if(q.gps&&q.gpsStat.loi)label(318,402,'LOI','#ffdd22',17,'right')
 else if(q.gps&&now<s.integUntil)label(318,402,'INTEG OK',green,15,'right')
 rect(cx-half,top,half*2,30,'#0d1c22',ink)
 line([[cx,top],[cx,top+30]],ink,1.6)
 for(const x of [-81,-40.5,40.5,81])circle(cx+x,top+15,3.8,null,ink,1.6)
 if(q.valid){
  // Heading more than 105° from the course: the CDI changes sides and senses in reverse (p. 58). The arrowhead points
  // to the course pointer's head for TO and to its tail for FROM, so it turns over with the pointer too.
  const reverse=Math.abs(delta(s.hdg-q.c))>105,x=cx+clamp(q.dev,-1,1)*81*(reverse?-1:1),up=(q.flag!=='FROM')!==reverse
  if(q.loc)poly([[x,top+3],[x+9,top+15],[x,top+27],[x-9,top+15]],col,'#0b1c10')
  else poly(up?[[x,top+4],[x+11,top+25],[x-11,top+25]]:[[x,top+26],[x+11,top+5],[x-11,top+5]],col,'#0b1c10')
  if(q.gps&&Math.abs(q.dev)>1){rect(cx-34,top+5,68,20,'#0d1c22');label(cx,top+15,fix(Math.abs(q.right),2)+'NM',pink,16)}
 }else{rect(cx-62,top+4,124,22,'#0d1c22');label(cx,top+15,q.why,red,15)}
 plane(cx,cy,0,24)
}
function trafficSymbol(g,x,y,ta){
 const {poly,circle}=paint(g),diamond=r=>[[x,y-r],[x+r,y],[x,y+r],[x-r,y]]
 if(ta)circle(x,y,7.5,'#ffdd22','#22282c',1.6)
 else{poly(diamond(9),'#ffffff','#22282c',1.6);poly(diamond(4.5),'#22282c')}
}
// PFD Inset Map (p. 131), lower left, range measured top to bottom. NORTH UP, or HDG UP with only traffic (TRFC-2).
// The item ranges are the lab's simplification of Table 5-2, two range steps sooner than the MFD (p. 145): airports
// 25 NM (towered 50), VORs 75, NDB and intersection 7.5. Declutter follows Table 5-3 (p. 152): the lab has no land or
// airspace data, so level 1 changes nothing; level 2 removes NAVAIDs (the lab counts its intersection with them) and
// level 3 airports. The active flight plan stays.
function insetMap(g,s,q){
 const {line,poly,rect,label,circle,local,arrow,plane}=paint(g)
 const x0=2,y0=494,W=140,H=140,cx=x0+W/2,cy=y0+H/2
 const [range,number,unit]=mapRanges[s.inset.range],sc=H/range,only=s.inset.traffic===2,up=only?s.hdg:0,level=s.inset.dcltr
 const P=([x,y])=>{const dx=x-s.x,dy=y-s.y;return [cx+(dx*cos(up)-dy*sin(up))*sc,cy-(dx*sin(up)+dy*cos(up))*sc]}
 const inside=([x,y],pad=0)=>x>=x0-pad&&x<=x0+W+pad&&y>=y0-pad&&y<=y0+H+pad
 // A dark, bevelled annunciation box.
 const box=(x,y,w,h)=>{rect(x,y,w,h,'#2b3033');line([[x,y+h],[x,y],[x+w,y]],'#9aa4aa',1);line([[x,y+h],[x+w,y+h],[x+w,y]],'#101416',1)}
 g.save();g.beginPath();g.rect(x0,y0,W,H);g.clip()
 rect(x0,y0,W,H,'#000000')
 const fixOK=q.gpsStat.fixOK,t=trafficInfo(s)
 let offScale=false
 // p. 275 shows NO GPS POSITION on a map without a position; it does not describe the inset. (In ENR the real system
 // would first dead-reckon, which the lab does not simulate.)
 if(!fixOK)label(cx,cy,'NO GPS POSITION',ink,13)
 else{
  if(!only){
   const wpt=s.wpt,target=P(wpt.p)
   // The active leg is magenta; with OBS the course beyond the waypoint is white.
   if(s.obs){line([P(sum(wpt.p,vec(s.obsCourse+180,200))),target],'#ff2df0',2.6);line([target,P(sum(wpt.p,vec(s.obsCourse,200)))],ink,2)}
   else line([P(s.direct&&s.legStart?s.legStart:sum(wpt.p,vec(s.leg+180,200))),target],'#ff2df0',2.6)
   const port=(a,at)=>{g.save();g.translate(...at);g.scale(.62,.62);airportSymbol(g,0,0,a);g.restore()}
   const vor=([x,y])=>{poly(Array.from({length:6},(_,i)=>sum([x,y],vecScreen(30+60*i,6))),'#0d1418','#b9c7cf',1.4);circle(x,y,1.6,'#b9c7cf')}
   const triangle=([x,y])=>poly([[x,y-5.5],[x+5.5,y+4],[x-5.5,y+4]],cyan,'#0b3540')
   const name=(at,text,dy)=>label(at[0],at[1]+dy,text,ink,11)
   if(level<3)for(const a of airports){
    const at=P(a.p)
    if(range<=(a.towered?50:25)&&a.id!==wpt.code&&inside(at,8)){port(a,at);name(at,a.id,-11)}
   }
   if(level<2){
    if(range<=75)for(const n of navaids)if(n.type==='VOR'&&!n.silent){const at=P(n.p);if(inside(at,8)){vor(at);name(at,n.code,11)}}
    if(range<=7.5){
     const ndb=ndbs[0],at=P(ndb.p),[x,y]=at
     for(let a=0;a<360;a+=30)circle(...sum([x,y],vecScreen(a,7)),1.2,'#8d4bb0')
     circle(x,y,3.4,'#5d2a80','#8d4bb0');name(at,ndb.code,13)
     if(wpt.code!=='FIX A'){const fixAt=P([0,0]);triangle(fixAt);name(fixAt,'FIX A',-11)}
    }
   }
   const a=airports.find(a=>a.id===wpt.code)
   if(a)port(a,target);else triangle(target)
   const w=wpt.code.length*7+6
   rect(target[0]-w/2,target[1]-19,w,12,'#b0209f');label(target[0],target[1]-12.5,wpt.code,ink,10)
  }
  plane(cx,cy,s.hdg-up,9)
  if(s.inset.traffic&&t?.shown){
   const [x,y]=P([s.traffic.x,s.traffic.y]),c=t.ta?'#ffdd22':'#ffffff'
   if(x>=x0+9&&x<=x0+W-9&&y>=y0+24&&y<=y0+H-9){
    line([[x,y],sum([x,y],vecScreen(t.course-up,19))],c,1.6)
    trafficSymbol(g,x,y,t.ta)
    const ty=t.tag[0]==='+'?y-16:y+16
    rect(x-12,ty-6,24,12,'#000000');label(x,ty+.5,t.tag,c,10)
    if(t.trend)arrow(x+14,y+6*t.trend,x+14,y-6*t.trend,c,1.6,6)
   }else if(t.ta){
    // Half symbol at the map edge on the advisory's relative bearing.
    offScale=true
    const a=t.brg-up,dx=sin(a),dy=-cos(a),reach=Math.min((W/2-8)/Math.max(.01,Math.abs(dx)),(dy<0?cy-y0-26:y0+H-cy-8)/Math.max(.01,Math.abs(dy)))
    const ex=cx+dx*reach,ey=cy+dy*reach
    for(const [from,c2] of [[45,'#ffdd22'],[225,'#5d6784']]){g.beginPath();g.arc(ex,ey,7,from*rad,(from+180)*rad);g.closePath();g.fillStyle=c2;g.fill()}
    circle(ex,ey,7,null,'#22282c',1.4)
   }
  }
 }
 // Wind (where it blows to) and orientation.
 if(fixOK&&s.wind>=1){
  box(x0+2,y0+2,60,16)
  const [dx,dy]=vecScreen(s.from+180-up,6)
  arrow(x0+12-dx,y0+10-dy,x0+12+dx,y0+10+dy,ink,1.6,5)
  label(x0+58,y0+10.5,Math.round(s.wind)+'KT',ink,10,'right')
 }
 box(x0+66,y0+2,72,16);label(x0+102,y0+10.5,only?'HDG UP':'NORTH UP',ink,10)
 if(s.inset.traffic){
  box(x0+W-24,y0+H-38,22,18);circle(x0+W-15,y0+H-29,5,'#ffdd22','#7a5a00');arrow(x0+W-7,y0+H-24,x0+W-7,y0+H-34,'#ffdd22',1.4,4)
 }
 box(x0+W-48,y0+H-19,46,17);label(x0+W-19,y0+H-10,number,cyan,13,'right');label(x0+W-5,y0+H-9,unit,cyan,9,'right')
 if(offScale){rect(x0+3,y0+H-18,84,15,'#15191c');label(x0+45,y0+H-10,'TA OFF SCALE','#ffdd22',10)}
 g.restore()
 g.strokeStyle='#c9d6df';g.lineWidth=1.2;g.strokeRect(x0,y0,W,H)
}
// Map legend airport symbol (p. 587): magenta non-towered, blue towered, longest runway in white, ticks when fuel is sold.
function airportSymbol(g,x,y,a){
 const {line,circle,local}=paint(g),c=a.towered?'#4b9dff':'#e04be0'
 if(a.serviced)for(const d of [0,90,180,270])local(x,y,d,()=>line([[0,-7],[0,-11]],c,3.6))
 circle(x,y,7.5,c)
 local(x,y,a.rwyHdg,()=>line([[0,-6],[0,6]],ink,2))
}
// The window at the lower right: TMR/REF, Nearest Airports or Airport Information, or Alerts.
function pfdWindow(g,s){
 const {line,rect,label}=paint(g)
 const title=t=>{label(587,429,t,ink,13);line([[458,439],[716,439]],muted,1)}
 // A field with the cursor on it is drawn in inverse video. align is the text anchor at x.
 const field=(x,y,w,text,key,on,color=cyan,align='center',size=14)=>{
  const left=align==='left'?x-2:align==='right'?x-w+2:x-w/2
  if(on)rect(left,y-10,w,20,cyan)
  label(x,y,text,on?'#04101a':color,size,align)
  if(key!==null)pfdHits.push([left,y-10,w,20,key])
 }
 const bar=(top,shown,total)=>{if(total>shown){rect(711,445,5,188,'#263746');rect(711,445+188*top/total,5,188*shown/total,muted)}}
 rect(456,418,262,219,'#070d14fa',ink)
 if(s.win==='tmr'){
  title('REFERENCES')
  const at=k=>s.crsr&&s.menu===null&&s.cur===k
  label(464,455,'TIMER',ink,13,'left')
  const t=timerText(s).split(':')
  for(const [i,k] of ['hh','mm','ss'].entries())field(532+i*25,455,21,t[i],k,at(k))
  for(const x of [544.5,569.5])label(x,454,':',cyan,14)
  field(622,455,30,s.timerDir>0?'UP':'DN','dir',at('dir'))
  field(678,455,64,timerPrompt(s),'act',at('act'))
  for(const [i,[k,name]] of [['vx','Vx'],['vy','Vy'],['glide','GLIDE'],['vr','Vr']].entries()){
   const y=487+i*24,r=s.refs[k]
   label(464,y,name,ink,13,'left')
   field(592,y,60,r.v+'KT',k,at(k),cyan,'right')
   if(r.v!==vDefaults[k])label(600,y,'*',cyan,16)
   label(636,y,'◀',r.on?green:'#4a5c6b',11);field(668,y,38,r.on?'ON':'OFF',k+'On',at(k+'On'));label(700,y,'▶',r.on?'#4a5c6b':green,11)
  }
  line([[458,583],[716,583]],muted,1)
  const on=s.minimums!==null
  label(464,605,'MINIMUMS',ink,13,'left')
  field(590,605,48,on?'BARO':'OFF','min',at('min'))
  if(on)field(708,605,74,s.minimums+'FT','minAlt',at('minAlt'),cyan,'right')
  if(s.menu!==null){
   pfdHits=[]
   rect(486,470,204,112,'#111c27',ink);label(588,485,'PAGE MENU',ink,13)
   for(const [i,text] of ['All References On','All References Off','Restore Defaults'].entries())field(498,511+i*24,186,text,'menu'+i,s.menu===i,cyan,'left')
  }
 }else if(s.win==='nrst'){
  const list=nearest(s),n=s.nrst,v=nrstView(s,list),a=list[v.index]
  if(n.info&&a){
   title('AIRPORT INFORMATION')
   label(464,457,a.id,cyan,17,'left');airportSymbol(g,540,457,a);label(560,457,a.city,ink,a.city.length>18?12:14,'left')
   label(464,481,a.name,ink,a.name.length>30?11:14,'left')
   line([[458,496],[716,496]],muted,1)
   label(464,514,'PUBLIC',cyan,14,'left');label(708,514,a.elev+'FT',cyan,15,'right')
   line([[458,529],[716,529]],muted,1)
   const deg=(v,pos,neg,d)=>{const x=Math.abs(v),w=Math.floor(x);return (v<0?neg:pos)+' '+String(w).padStart(d,'0')+'°'+((x-w)*60).toFixed(2).padStart(5,'0')+'’'}
   label(464,547,deg(a.lat,'N','S',2),cyan,15,'left');label(464,569,deg(a.lon,'E','W',3),cyan,15,'left')
   field(708,610,44,'BACK','back',true,ink,'right')
  }else{
   title('NEAREST AIRPORTS')
   if(!list.length)label(587,520,'NONE WITHIN 200NM',ink,15)
   for(let row=0;row<3&&v.top+row<list.length;row++){
    const i=v.top+row,a=list[i],y=455+row*64,here=n.on&&i===v.index
    field(464,y,58,a.id,'id:'+a.id,here&&n.part==='id',cyan,'left',15)
    airportSymbol(g,536,y,a)
    label(590,y,hd(a.brg),cyan,15,'right');label(662,y,fix(a.dist)+'NM',cyan,15,'right');label(706,y,a.apr,cyan,14,'right')
    label(464,y+24,a.com[0],ink,12,'left')
    field(588,y+24,62,a.com[1].toFixed(3),'com:'+a.id,here&&n.part==='com',cyan,'right')
    label(596,y+24,'RNWY',ink,11,'left');label(706,y+24,a.rwyLen+'FT',cyan,14,'right')
    if(row<2)line([[458,y+42],[708,y+42]],'#49637a',1)
   }
   bar(v.top,3,list.length)
  }
 }else{
  title('ALERTS')
  const lines=alertLines(s),top=clamp(s.alertTop,0,Math.max(0,lines.length-9))
  lines.slice(top,top+9).forEach((t,i)=>label(464,455+i*21,t,ink,14,'left'))
  bar(top,9,lines.length)
 }
}
// Newest first, wrapped to the window width.
function alertLines(s){
 return s.alerts.flatMap(({text})=>{
  const out=['']
  for(const word of text.split(' ')){
   const last=out[out.length-1]
   if(last&&last.length+word.length>30)out.push('  '+word)
   else out[out.length-1]=last?last+' '+word:word
  }
  return out
 })
}
// The airport under the cursor and the first of the three rows shown. The cursor follows its airport as the list reorders.
function nrstView(s,list=nearest(s)){
 const n=s.nrst,index=n.on?Math.max(0,list.findIndex(a=>a.id===n.id)):0
 const top=n.on?clamp(n.top,Math.max(0,index-2),index):0
 return {index,top}
}
function vecScreen(a,r){return [r*sin(a),-r*cos(a)]}
function dial(g,s,q,w,h){
 const {line,rect,poly,label,local,circle,arrow,plane}=paint(g)
 rect(0,0,w,h,'#0c1d2c');line([[0,0],[w,0]],'#314c60')
 const l=(x,y,t,c=muted,z=13,a='left')=>label(x,y,t,c,z,a)
 const m=s.topic
 if(m==='ils'||m==='afcs'&&q.loc){
  l(16,21,'RWY 36   /   VERTICAL PROFILE',cyan,12)
  const D=Math.max(8,-s.y+1),X=d=>w-36-d*(w-58)/D,Y=a=>h-26-a*(h-76)/Math.max(2800,s.alt+300,D*330)
  const path=d=>(d*ft+1000)*Math.tan(3*rad)
  for(let d=0;d<D;d+=D>12?4:2){line([[X(d),41],[X(d),Y(0)]],'#203949');label(X(d),h-12,d+'',muted,12)}
  line([[X(D),Y(path(D))],[X(0),Y(path(0))]],q.gsValid?green:muted,2,[7,4])
  line([[15,Y(0)],[w-10,Y(0)]],muted);line([[X(0),Y(0)],[w-7,Y(0)]],ink,5)
  if(s.y<=0){
   let x=X(-s.y),y=Y(s.alt)
   line([[x,y],[x,Y(path(-s.y))]],gold,2)
   plane(x,y,90,13)
  }
  l(w-16,21,'3.0°  /  NM',muted,12,'right')
  l(16,41,s.source===0?'GPS selected':!q.gsValid?'No GS guidance':signed(s.alt-q.gp)+' ft vs slope',q.gsValid?ink:gold,15)
 }else if(m==='compass'){
  l(16,21,'WET COMPASS   /   DIP MODEL',cyan,12)
  rect(18,43,w-36,78,'#050c14','#49637d')
  g.save();g.beginPath();g.rect(19,44,w-38,76);g.clip()
  for(let j=0;j<360;j+=5){
   let x=w/2-delta(j-q.magnetic)*4.1
   line([[x,48],[x,j%10===0?67:59]],ink,2)
   if(j%30===0)label(x,89,tickName(j),ink,28)
  }
  g.restore();line([[w/2,42],[w/2,120]],gold,2)
  label(w/2,143,hd(q.magnetic)+'   /   Magnetic '+hd(s.hdg)+'   /   True '+hd(s.hdg+s.variation),ink,14)
 }else if(m==='wind'){
  l(16,21,'VELOCITY TRIANGLE   /   KT',cyan,12)
  const pts=[[0,0],q.wind.air,q.wind.w]
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
  const sc=Math.min((w*.51)/(Math.max(...xs)-Math.min(...xs)||1),(h-61)/(Math.max(...ys)-Math.min(...ys)||1))
  const P=([x,y])=>[20+(x-Math.min(...xs))*sc,41+(Math.max(...ys)-y)*sc]
  arrow(...P(pts[0]),...P(pts[1]),cyan,3)
  if(s.wind)arrow(...P(pts[1]),...P(pts[2]),gold,3)
  arrow(...P(pts[0]),...P(pts[2]),mint,2.6,9,[6,4])
  for(let [i,[key,a,v,c]] of [['TAS',s.hdg,s.tas,cyan],['Wind to',s.from+180,s.wind,gold],['Track',q.wind.track,q.wind.gs,mint]].entries()){
   l(w-157,54+i*33,key,c);l(w-13,54+i*33,hd(a)+'  '+Math.round(v),c,14,'right')
  }
 }else if(m==='gps'){
  l(16,21,'GPS STATUS   /   SIMULATED SKY',cyan,12)
  let x=84,y=99
  for(let r of [25,52])circle(x,y,r,null,'#365166',1.2)
  for(let j=0;j<s.sats;j++){
   const a=s.geometry==='poor'?10+10*j:j*137
   const [dx,dy]=vecScreen(a,18+(j*17)%35)
   circle(x+dx,y+dy,6,q.gpsStat.ok?mint:gold)
  }
  l(160,58,s.sats+' in view  ·  '+(s.baro?'baro aided':'no aiding'),ink,14)
  l(160,89,q.gpsStat.ok?'Integrity available':'Integrity unavailable',q.gpsStat.ok?mint:gold,14)
  l(160,118,q.gpsStat.fde?'Fault exclusion available':'No fault exclusion')
 }else if(m==='hold'){
  const e=q.depth
  l(16,22,'ENTRY   /   HEADING AT FIX',cyan,12);l(w-16,22,s.turn===1?'RIGHT TURNS':'LEFT TURNS',muted,12,'right')
  l(16,63,e.type,ink,28)
  l(16,98,'Outbound '+hd(e.out)+'   ·   '+s.legSec+' s',ink,15)
  l(16,130,'Arrival '+hd(s.arrival)+'   /   Inbound '+hd(s.inbound),muted,13)
  l(w-16,60,clock(s.timer),gold,24,'right')
 }else if(m==='afcs'){
  const cmd=command(s,q)
  l(16,22,'FLIGHT DIRECTOR   /   COMMANDS',cyan,12)
  for(let [j,[a,b,c]] of [['ROLL',s.latMode,s.arm],['PITCH',s.vert,(s.alts?'ALTS ':'')+(s.gsArm?'GS':'')]].entries()){
   let x=16+j*w/2
   l(x,55,a);l(x,86,s.fd?b:'OFF',s.fd?green:muted,25)
   l(x+75,86,s.fd?c:'',ink,15)
   l(x,128,s.fd?(j?signed(cmd.v)+' ft/min':signed(cmd.angle,1)+'° bank'):'Hand flight',pink,15)
  }
 }else{
  local(93,h/2,0,()=>{
   circle(0,0,76,'#060d16','#486175',2)
   for(let a=0;a<360;a+=10)local(0,0,a-q.c,()=>{
    line([[0,-72],[0,-67]],ink,1.5)
    if(a%30===0)label(0,-58,tickName(a),ink,13)
   })
   poly([[-6,-77],[6,-77],[0,-66]],gold)
   for(let n=-5;n<=5;n++)if(n)circle(n*8.3,0,2.1,ink)
   circle(0,0,6.5,null,ink,1.4)
   if(q.valid){
    const d=clamp(q.dev,-1,1)*41.5
    line([[d,-44],[d,44]],ink,3)
    label(0,27,q.flag||'LOC',gold,13)
   }else label(0,-23,'OFF',red,15)
  })
  const x=189
  l(x,30,m==='arc'?'ARC   /   RANGE':q.gps?'GPS   /   DEVIATION':'CDI   /   FIXED CARD',cyan,12)
  l(x,62,m==='arc'?signed(q.arcError,2)+' NM':q.valid?(Math.abs(q.dev)<.01?'Centered':(q.dev>0?'Right ':'Left ')+fix(Math.abs(q.dev*q.fs),q.gps?2:1)+q.unit):q.why,ink,20)
  l(x,98,m==='arc'?'Target '+s.radius+' NM':q.gps?'Full scale ±'+q.fs+' NM':'Course '+hd(q.c)+'  '+q.flag)
  l(x,126,m==='arc'?'Tangent '+hd(q.desired):q.gps?'GPS active leg':q.loc?'Front course 360°':q.valid?'Radial '+hd(q.radial):'No course guidance')
 }
}
function chart(g,s,q,w,h,view){
 const {line,poly,rect,label,local,circle,arrow,plane}=paint(g),c=sourceColor(q)
 const hold=s.topic==='hold',arc=s.topic==='arc',loc=q.loc||s.topic==='ils',compass=s.topic==='compass'
 const R=s.tas/(60*Math.PI),L=s.tas*s.legSec/3600
 const ref=loc||hold||arc?[0,0]:q.st.p
 const [ax,ay]=[s.x,s.y]
 const center=view.freeze|| (view.lock||compass?[ax,ay]:hold||arc?[0,0]:[(ref[0]+ax)/2,(ref[1]+ay)/2])
 let extent=hold?Math.max(L+R+.7,4.4):arc?s.radius*1.24:Math.max(2.4,Math.hypot(ax-ref[0],ay-ref[1])*(view.lock?1.25:.71))
 if(loc)extent=Math.max(1.8,extent+.68)
 const sc=view.freezeScale||Math.min(w,h)/(extent*2)*view.zoom
 const P=([x,y])=>[w/2+(x-center[0])*sc,h/2-(y-center[1])*sc]
 const world=(x,y)=>[center[0]+(x-w/2)/sc,center[1]-(y-h/2)/sc]
 const [ox,oy]=P(ref),[px,py]=P([ax,ay]),grid=[.1,.25,.5,1,2,5,10,20,40].find(n=>n*sc>=34)||50
 g.save();g.beginPath();g.rect(0,0,w,h);g.clip()
 const grad=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.8)
 grad.addColorStop(0,'#183345');grad.addColorStop(1,'#0b1928')
 rect(0,0,w,h,grad)
 for(let x=P([0,0])[0]%(grid*sc);x<w;x+=sc*grid)line([[x,0],[x,h]],'#29465987')
 for(let y=P([0,0])[1]%(grid*sc);y<h;y+=sc*grid)line([[0,y],[w,y]],'#29465987')
 function plaque(x,y,t,col=ink,size=12){
  let tw=t.length*size*.6+13
  x=clamp(x,tw/2+3,w-tw/2-3)
  rect(x-tw/2,y-10,tw,20,'#081827ef')
  label(x,y,t,col,size,'center','Plex',500)
 }
 const ray=(p,a,r)=>P(sum(p,vec(a,r)))
 if(!hold&&!loc&&!compass){
  const step=arc?s.radius:grid*2
  for(let i=1;i<=3;i++){
   circle(ox,oy,i*step*sc,null,'#3a6076aa',1.05)
   if(!arc&&ox+i*step*sc<w-20)label(ox+i*step*sc,oy-12,fix(step*i,step<1?1:0),muted,11)
  }
  for(let a=0;a<360;a+=30){
   const rr=arc?s.radius:step
   line([ray(ref,a,.55*rr),ray(ref,a,rr)],'#5a829a88',1,[3,6])
   label(...ray(ref,a,rr+12/sc),hd(a).slice(0,3),muted,10.5)
  }
 }
 if(loc){
  const base=[0,1.5],ang=Math.atan2(350,1.5*ft)/rad
  poly([P(base),ray(base,180-ang,25),ray(base,180+ang,25)],'#51fc6c18')
  for(let k of [-1,1])line([P(base),ray(base,180+k*ang,25)],'#55c68d',1.2,[4,4])
  line([P([0,-25]),P(base)],green,2,[8,5])
  const rw=P([0,1.15]);line([[ox,oy],rw],ink,10);line([[ox,oy],rw],'#41556c',7)
  line([[ox,oy],rw],ink,1,[3,4]);plaque(ox+41,oy-8,'RWY 36')
  if(oy<10)plaque(w/2,21,'↑  RWY 36')
 }
 if(hold){
  // Color aircraft arrival positions, not outbound headings.
  for(const [lo,hi,color,txt] of [[-70,110,mint,'Direct'],[110,180,gold,'Teardrop'],[-180,-70,cyan,'Parallel']]){
   const a0=s.inbound+180+lo*s.turn
   const points=Array.from({length:65},(_,i)=>ray(ref,a0+(hi-lo)*i*s.turn/64,extent*.92/view.zoom))
   poly([[ox,oy],...points],color+'15')
   line([[ox,oy],points[0]],color+'80',1.2,[5,4])
   label(...ray(ref,a0+(hi-lo)*.5*s.turn,extent*.76/view.zoom),txt,color,13)
  }
  const point=(x,y)=>P(sum(vec(s.inbound+90,x*s.turn),vec(s.inbound,y)))
  const path=[]
  for(let a=0;a<=180;a+=4)path.push(point(R*(1-cos(a)),R*sin(a)))
  for(let a=0;a<=180;a+=4)path.push(point(R*(1+cos(a)),-L-R*sin(a)))
  path.push(point(0,0));line(path,'#7cd9cb',2)
  for(let i of [0,2])arrow(...point(i*R,-L*(i?.3:.7)),...point(i*R,-L*(i?.64:.36)),mint,2.2,10)
  const e=q.depth
  line([ray(ref,s.arrival+180,5),P(ref)],ink,1.6,[3,5])
  if(e.type!=='Direct')arrow(ox,oy,...ray(ref,e.first,s.tas/60),pink,2.3,10,[7,4])
  if(view.trace){
   const pth=[ray(ref,s.arrival+180,3),P(ref)]
   if(e.type==='Direct')pth.push(...path)
   else pth.push(ray(ref,e.first,s.tas/60))
   const dist=pth.map((p,i)=>i?Math.hypot(p[0]-pth[i-1][0],p[1]-pth[i-1][1]):0)
   let t=(view.traceTime%7)/7*dist.reduce((x,y)=>x+y,0)
   for(let j=1;j<dist.length;j++){
    if(t<=dist[j]){const a=pth[j-1],b=pth[j];plane(a[0]+(b[0]-a[0])*t/dist[j],a[1]+(b[1]-a[1])*t/dist[j],atan(b[0]-a[0],a[1]-b[1]),14,pink);break}
    t-=dist[j]
   }
   plaque(w/2,h-17,'ENTRY TRACE  ·  STILL AIR',pink,11)
  }
 }else if(!q.loc&&!compass){
  line([ray(q.st.p,q.c+180,100),ray(q.st.p,q.c,100)],c,1.9,[8,6])
  const foot=sum(q.st.p,vec(q.c,q.along))
  line([[px,py],P(foot)],gold,1.6,[3,4])
  const off=clamp(q.along*.47,-80,80)
  arrow(...ray(q.st.p,q.c,off-12/sc),...ray(q.st.p,q.c,off+12/sc),c,2,11)
 }
 if(arc){
  const r=s.radius
  circle(ox,oy,r*sc,null,mint,2.5)
  for(let j=0;j<360;j+=10)line([ray(ref,j,r-4/sc),ray(ref,j,r+4/sc)],mint,1.4)
  const a=atan(ax,ay)
  line([P(ref),P([ax,ay])],cyan,1.6,[5,4])
  arrow(...ray(ref,a,r),...ray(sum(ref,vec(a,r)),a+90*s.turn,45/sc),mint)
 }
 const pointed=compass?[]:q.brg.filter(b=>b&&b.data)
 for(const b of pointed){
  // Dotted line to each bearing station: single for BRG1, double for BRG2.
  const [tx,ty]=P(b.p),d=Math.hypot(tx-px,ty-py)||1
  for(const k of b.n===1?[0]:[-2.5,2.5]){
   const ox2=-(ty-py)/d*k,oy2=(tx-px)/d*k
   line([[px+ox2,py+oy2],[tx+ox2,ty+oy2]],cyan,1.25,[3,6])
  }
 }
 const placed=[]
 function symbol(p,t,color,kind){
  const [x,y]=P(p)
  if(x< -16||y< -16||x>w+16||y>h+16)return
  if(kind==='vor'){
   poly(Array.from({length:6},(_,i)=>sum([x,y],vecScreen(30+60*i,11))),navy,color,1.8)
   circle(x,y,3,color)
  }else if(kind==='ndb'){circle(x,y,9,navy,color,1.5);circle(x,y,3,color)}
  else poly([[x,y-9],[x+9,y+6],[x-9,y+6]],navy,color,2)
  // Stack the names of co-located facilities.
  const stacked=placed.filter(([u,v])=>Math.hypot(u-x,v-y)<8).length
  placed.push([x,y])
  plaque(x+(x>w*.67?-38:38),y+stacked*21,t,color)
 }
 if(!compass){
  const shown=new Set()
  const station=(p,t,color,kind)=>{if(!shown.has(t)){shown.add(t);symbol(p,t,color,kind)}}
  if(!q.gps&&!q.loc&&!q.st.silent)station(q.st.p,q.st.code,green,'vor')
  if(q.gps)station(s.wpt.p,s.wpt.code,pink,'fix')
  for(const b of pointed)station(b.p,b.code,cyan,b.src==='gps'?'fix':b.src==='adf'?'ndb':'vor')
 }
 if(s.path.length>1)line(s.path.map(P),'#e7f4ffb3',2,[2,3])
 if(s.traffic&&!compass){
  const t=s.traffic,[tx,ty]=P([t.x,t.y])
  line([[tx,ty],sum([tx,ty],vecScreen(atan(t.vx,t.vy),26))],ink,1.6,[3,3])
  trafficSymbol(g,tx,ty,trafficInfo(s).ta);plaque(tx,ty-20,'Training traffic',ink,11)
 }
 if(view.ghost&&!compass)line([[px,py],ray([ax,ay],q.wind.track,Math.max(50/sc,q.wind.gs/60))],mint,2.4,[5,4])
 arrow(px,py,...sum([px,py],vecScreen(s.hdg,48)),cyan,2.4,9)
 if(s.wind>0){
  local(34,39,s.from+180,()=>arrow(0,17,0,-17,gold,2.5))
  plaque(44,73,Math.round(s.wind)+' KT',gold,11)
 }
 if(compass){
  const r=Math.min(w,h)*.32
  circle(px,py,r,null,muted)
  for(let a=0;a<360;a+=10){
   line([sum([px,py],vecScreen(a,r-6)),sum([px,py],vecScreen(a,r))],muted,1.5)
   if(a%30===0)label(...sum([px,py],vecScreen(a,r+18)),tickName(a),muted,14)
  }
  arrow(px,py,...sum([px,py],vecScreen(s.hdg,r)),cyan,2)
  arrow(px,py,...sum([px,py],vecScreen(q.magnetic,r)),gold,2.3)
  plaque(w/2,h-11,'CYAN   AHRS     /     AMBER   COMPASS',ink,11)
 }
 circle(px,py,22,'#61d6ff1f','#8deaff44');plane(px,py,s.hdg,19)
 if(px<0||py<0||px>w||py>h)plaque(w/2,h/2,'AIRCRAFT OFF MAP  ·  FIT',gold)
 arrow(w-25,43,w-25,21,ink,1.8);label(w-25,11,'N',ink,12)
 if(!hold&&!compass){line([[14,h-22],[14,h-17],[14+grid*sc,h-17],[14+grid*sc,h-22]],muted,1.5);label(14,h-32,grid+' NM',muted,11,'left')}
 g.restore()
 return {world,px,py,center,sc}
}
