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
function pfd(g,s,q){
 const {line,poly,rect,label,circle,local,plane}=paint(g)
 const col=sourceColor(q),dark='#09131ff7'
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
  for(let j=Math.floor(v/inc)-3;j<=Math.ceil(v/inc)+3;j++){
   if(j<0)continue
   const y=185+(v-j*inc)*step
   label(alt?x+20:x+w-21,y,j*inc,ink,alt?20:22,alt?'left':'right')
   for(let u=0;u<(alt?5:2);u++){
    const y1=y-u*inc*step/(alt?5:2)
    line([[alt?x:x+w,y1],[alt?x+(u?8:15):x+w-(u?9:16),y1]],ink,2)
   }
  }
  if(alt){
   const y=185+(s.alt-s.sel)*step
   poly([[x,y-9],[x+14,y-9],[x+9,y],[x+14,y+9],[x,y+9]],cyan)
  }
  g.restore()
  const edge=alt?x:x+w,k=alt?1:-1
  poly([[edge,185],[edge+k*10,175],[edge+k*10,161],[edge+k*(w+8),161],[edge+k*(w+8),209],[edge+k*10,209],[edge+k*10,195]],'#030711',ink,2)
  label(x+w/2,186,alt?Math.round(v/10)*10:Math.round(v),ink,alt?25:29)
  rect(x,292,w,25,dark)
  label(x+w/2,305,alt?'29.92 IN':'TAS '+Math.round(s.tas),alt?cyan:ink,16)
  if(alt||s.fd&&s.vert==='FLC'){rect(x,60,w,26,dark);label(x+w/2,73,alt?s.sel:s.speedRef+' KT',cyan,20)}
 }
 tape(0);tape(1)
 rect(654,87,38,204,'#192939aa')
 for(let n=-2;n<=2;n++){
  let y=185-45*n;line([[655,y],[665,y]],ink,1.6);if(n)label(679,y,Math.abs(n),ink,15)
 }
 let vy=185-clamp(s.vs*.045,-90,90)
 poly([[650,vy],[662,vy-8],[662,vy+8]],ink)
 if(Math.abs(s.vs)>40){rect(661,vy-11,58,22,dark);label(689,vy,Math.round(s.vs/10)*10,ink,16)}
 if(q.loc){
  rect(506,88,34,191,'#0d1c2aab');label(523,102,'G',q.gsValid?green:red,18)
  if(q.gsValid){
   for(let i of [-2,-1,1,2])circle(523,185+i*33,4,null,ink,1.6)
   line([[506,185],[540,185]],ink,2)
   let y=185-clamp(q.gsError,-1,1)*66
   poly([[523,y-12],[532,y],[523,y+12],[514,y]],green,'#065637',1.5)
  }else{line([[512,140],[534,215]],red,4);line([[534,140],[512,215]],red,4)}
 }
 // HSI rose and magnetic bearings
 local(360,475,0,()=>{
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
  rect(-88,-52,57,22,'#152330e6');label(-59,-41,q.signal,col,17)
  if(q.gps){label(54,-41,q.gpsStat.inactive?'':s.phase==='FINAL'?'APR':s.phase,ink,16);if(s.obs)label(55,-21,'OBS',pink,14)}
  if(!q.valid){rect(-59,29,118,25,dark);label(0,42,q.why,red,16)}
  else if(q.gps&&Math.abs(q.dev)>1)label(0,68,'XTK '+fix(Math.abs(q.right),2)+' NM',pink,15)
 })
 rect(318,284,84,34,'#030812',ink);label(360,302,hd(s.hdg),ink,25)
 for(let j of [0,1]){
  let x=j?475:128;rect(x,321,117,27,dark)
  label(x+6,335,j?'CRS':'HDG',ink,15,'left');label(x+112,335,hd(j?q.c:s.bug),j?col:cyan,21,'right')
 }
 // Bearing information windows: BRG1 lower left of the HSI, BRG2 lower right (Pilot's Guide p. 57).
 for(const b of q.brg){
  if(!b)continue
  const x=b.n===1?58:522
  rect(x,516,140,84,dark)
  if(b.data){
   label(x+70,531,(b.dist===null?'– – . –':fix(b.dist))+' NM',ink,18)
   label(x+70,556,b.ident,ink,19)
  }else label(x+70,543,'NO DATA',ink,18)
  label(x+56,582,b.label,cyan,16)
  for(const dx of b.n===1?[0]:[-2.5,2.5])line([[x+92+dx,590],[x+92+dx,576]],cyan,1.6)
  line([[x+86,580],[x+92,573],[x+98,580]],cyan,1.6)
 }
 rect(565,420,145,80,dark)
 for(const [i,[key,v]] of [['TRK',hd(q.wind.track)],['GS',Math.round(q.wind.gs)+' KT'],['V/S',signed(Math.round(s.vs/10)*10)]].entries()){
  label(574,436+i*24,key,muted,15,'left');label(701,436+i*24,v,ink,17,'right')
 }
 if(q.gps&&q.gpsStat.inactive){rect(205,226,310,62,dark);label(360,242,'RAIM UNAVAIL · APR NOT ACTIVE',gold,17);label(360,270,'FLY MISSED APPROACH',gold,19)}
 else if(q.gps&&q.gpsStat.message){rect(250,241,220,32,dark);label(360,257,q.gpsStat.message,gold,19)}
 rect(0,0,720,49,'#0a101a')
 for(let j of [1,2]){
  const y=j===1?13:36
  label(6,y,'NAV'+j,s.source===j?green:ink,14,'left')
  // NAV tunes standby on the left, active on the right. COM is the reverse.
  label(55,y,navaids[s['stby'+j]].freq,cyan,16,'left')
  label(128,y,radio(s,j).freq,s.source===j?green:ink,16,'left')
  // COM: active on the left, standby on the right. Only the transmitting COM1 active is green.
  const [active,standby]=j===1?['123.450','121.500']:['122.800','124.000']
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
  const fixOK=q.gpsStat.fixOK,dis=Math.hypot(s.x,s.y)
  label(360,13,(s.direct?'D→':'→')+'  FIX A',pink,16)
  label(221,36,'DIS  '+(fixOK?fix(dis):'– – . –')+' NM',ink,16,'left')
  label(498,36,'BRG  '+(fixOK&&dis>.03?hd(atan(-s.x,-s.y)):'– – –°'),ink,16,'right')
 }
 rect(0,638,720,22,'#080f19')
 label(10,650,'SIM   •   MAG',cyan,14,'left');label(360,650,'XPDR   1200   ALT',green,14);label(710,650,'TMR   '+clock(s.timer),ink,15,'right')
 g.restore()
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
   circle(x+dx,y+dy,6,q.gpsStat.raim?mint:gold)
  }
  l(160,58,s.sats+' in view  ·  '+(s.baro?'baro aided':'no aiding'),ink,14)
  l(160,89,q.gpsStat.raim?'Detection available':'Integrity unavailable',q.gpsStat.raim?mint:gold,14)
  l(160,118,q.gpsStat.fde?'FDE count met':'FDE unavailable')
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
  if(q.gps)station([0,0],'FIX A',pink,'fix')
  for(const b of pointed)station(b.p,b.code,cyan,b.src==='gps'?'fix':b.src==='adf'?'ndb':'vor')
 }
 if(s.path.length>1)line(s.path.map(P),'#e7f4ffb3',2,[2,3])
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
  plaque(w/2,h-18,'CYAN   AHRS     /     AMBER   COMPASS',ink,11)
 }
 circle(px,py,22,'#61d6ff1f','#8deaff44');plane(px,py,s.hdg,19)
 if(px<0||py<0||px>w||py>h)plaque(w/2,h/2,'AIRCRAFT OFF MAP  ·  FIT',gold)
 arrow(w-25,43,w-25,21,ink,1.8);label(w-25,11,'N',ink,12)
 if(!hold&&!compass){line([[14,h-22],[14,h-17],[14+grid*sc,h-17],[14+grid*sc,h-22]],muted,1.5);label(14,h-32,grid+' NM',muted,11,'left')}
 g.restore()
 return {world,px,py,center,sc}
}
