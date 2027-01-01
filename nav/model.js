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
// 52 public-use airports within 70 NM of SAC: FAA NASR 2026-11-26 and d-TPP cycle 2612. p is NM east, north of SAC.
// [id,name,city,east,north,elev ft,longest runway ft,its heading,towered,fuel,COM name,MHz,best approach,lat,lon]
const airports=[
 ['KSAC','Sacramento Exec','Sacramento',1.42,4.77,23,5503,20,1,1,'TOWER',119.5,'ILS',38.51286,-121.4933],
 ['F72','Franklin Fld','Franklin',7.97,-6.32,23,3123,0,0,0,'CTAF',122.9,'VFR',38.304,-121.42931],
 ['KEDU','University','Davis',-12.11,1.81,70,3176,170,0,1,'CTAF',123.075,'RNAV',38.53146,-121.78646],
 ['KMHR','Sacramento Mather','Sacramento',9.49,9.91,98,11301,40,1,1,'TOWER',120.65,'ILS',38.55531,-121.29721],
 ['L36','Rio Linda','Rio Linda',0.72,14.72,46,2625,170,0,1,'CTAF',123.0,'VFR',38.675,-121.44544],
 ['KSMF','Sacramento Intl','Sacramento',-6.17,13.89,27,8605,170,1,1,'TOWER',125.7,'ILS',38.69544,-121.59078],
 ['KMCC','Mc Clellan Airfield','Sacramento',2.86,14.91,77,10599,160,0,1,'CTAF',122.975,'ILS',38.66764,-121.40061],
 ['KDWA','Yolo County','Davis/Woodland/Winters',-16.12,3.6,100,6000,160,0,1,'CTAF',123.0,'RNAV',38.57939,-121.85694],
 ['O88','Rio Vista Muni','Rio Vista',-2.49,-16.45,22,4199,70,0,1,'CTAF',122.725,'RNAV',38.19338,-121.70363],
 ['1O3','Lodi','Lodi',17.0,-9.9,60,3547,80,0,1,'CTAF',122.9,'RNAV',38.20244,-121.26914],
 ['KVCB','Nut Tree','Vacaville',-17.34,-9.36,117,4700,20,0,1,'CTAF',122.85,'RNAV',38.37823,-121.9612],
 ['O41','Watts-Woodland','Woodland',-18.44,8.81,125,3759,0,0,1,'CTAF',122.8,'RNAV',38.67388,-121.87208],
 ['KRIU','Rancho Murieta','Rancho Murieta',19.45,8.7,144,3798,40,0,1,'CTAF',122.8,'VFR',38.48678,-121.10278],
 ['O20','Kingdon Airpark','Lodi',14.92,-17.48,18,3851,120,0,1,'CTAF',122.8,'VFR',38.09187,-121.35833],
 ['L53','Lodi Airpark','Lodi',16.96,-17.34,25,1875,70,0,0,'CTAF',122.9,'VFR',38.08409,-121.31634],
 ['KLHM','Lincoln Rgnl/Karl Harder Fld','Lincoln',0.81,29.43,121,6001,150,0,1,'CTAF',123.0,'ILS',38.90917,-121.35133],
 ['O61','Cameron Park','Cameron Park',21.11,21.6,1287,4051,130,0,1,'CTAF',123.05,'VFR',38.684,-120.98753],
 ['KJAQ','Westover Fld Amador County','Jackson',35.32,6.76,1693,3401,10,0,1,'CTAF',123.075,'RNAV',38.3768,-120.79391],
 ['KSCK','Stockton Metro','Stockton',23.83,-27.12,33,10245,110,1,1,'TOWER',120.3,'ILS',37.89441,-121.23874],
 ['KCCR','Buchanan Fld','Concord',-14.98,-32.97,26,5001,10,1,1,'TOWER',119.7,'RNAV',37.98966,-122.0569],
 ['C83','Byron','Byron',7.41,-36.3,78,4500,120,0,1,'CTAF',123.05,'RNAV',37.82844,-121.62583],
 ['KAPC','Napa County','Napa',-28.97,-23.16,36,5930,10,1,1,'TOWER',118.7,'ILS',38.21319,-122.28069],
 ['KAUN','Auburn Muni','Auburn',12.06,35.78,1538,3700,70,0,1,'CTAF',122.7,'RNAV',38.95482,-121.08173],
 ['KMYV','Yuba County','Marysville',-12.27,37.24,64,6007,140,0,1,'CTAF',123.05,'ILS',39.09778,-121.56983],
 ['O52','Sutter County','Yuba City',-14.31,38.24,60,3045,170,0,1,'CTAF',122.7,'VFR',39.12367,-121.60536],
 ['KPVF','Placerville','Placerville',30.89,27.19,2586,3914,50,0,1,'CTAF',122.8,'RNAV',38.72423,-120.75331],
 ['2O3','Angwin-Parrett Fld','Angwin',-42.21,-4.15,1875,3217,160,0,1,'CTAF',122.725,'VFR',38.58003,-122.43547],
 ['E36','Georgetown','Georgetown',22.36,36.88,2625,2979,170,0,1,'CTAF',123.05,'VFR',38.92111,-120.86481],
 ['0Q9','Sonoma Skypark','Sonoma',-36.7,-22.68,28,2490,80,0,1,'CTAF',122.8,'VFR',38.25747,-122.43456],
 ['0Q3','Sonoma Valley','Schellville/Sonoma',-36.81,-24.82,16,2700,70,0,1,'CTAF',122.9,'VFR',38.22394,-122.44971],
 ['KTCY','Tracy Muni','Tracy',18.24,-41.73,194,4001,120,0,1,'CTAF',123.075,'RNAV',37.6889,-121.44157],
 ['KCPU','Calaveras County/Maury Rasmussen Fld','San Andreas',46.05,-4.36,1328,3602,130,0,1,'CTAF',123.0,'RNAV',38.14611,-120.64817],
 ['KLVK','Livermore Muni','Livermore',0.91,-46.73,400,5253,70,1,1,'TOWER',118.1,'ILS',37.69339,-121.82036],
 ['1Q4','New Jerusalem','Tracy',24.83,-40.4,62,3530,120,0,0,'CTAF',122.9,'VFR',37.67778,-121.30119],
 ['O08','Sidney Pickels Fld','Colusa',-32.61,36.17,49,3034,140,0,1,'CTAF',122.8,'RNAV',39.179,-121.99333],
 ['KDVO','Gnoss Fld','Novato',-40.33,-30.87,4,3303,130,0,1,'CTAF',123.075,'RNAV',38.14358,-122.55709],
 ['O69','Petaluma Muni','Petaluma',-44.44,-24.94,90,3600,110,0,1,'CTAF',122.7,'RNAV',38.25779,-122.60532],
 ['KGOO','Nevada County','Grass Valley',10.79,52.29,3158,4657,70,0,1,'CTAF',122.725,'RNAV',39.22406,-121.00255],
 ['KOAK','Oakland San Francisco Bay','Oakland',-17.85,-50.62,9,10520,120,1,1,'TOWER',118.3,'ILS',37.72126,-122.22115],
 ['KHWD','Hayward Exec','Hayward',-12.25,-52.84,52,5694,100,1,1,'TOWER',120.2,'RNAV',37.65893,-122.12174],
 ['O27','Oakdale','Oakdale',46.2,-28.81,236,3013,100,0,1,'CTAF',122.8,'RNAV',37.75634,-120.80021],
 ['KMOD','Modesto City-County-Harry Sham Fld','Modesto',41.53,-38.47,99,5904,100,1,1,'TOWER',125.3,'ILS',37.62582,-120.95443],
 ['O22','Columbia','Columbia',58.7,-7.61,2121,4673,170,0,1,'CTAF',122.975,'RNAV',38.03042,-120.41456],
 ['KSTS','Charles M Schulz/Sonoma County','Santa Rosa',-58.08,-13.2,129,6000,140,1,1,'TOWER',118.5,'ILS',38.50969,-122.81289],
 ['KOVE','Oroville Muni','Oroville',-21.42,58.9,194,6020,20,0,1,'CTAF',122.8,'RNAV',39.48782,-121.62199],
 ['KSFO','San Francisco Intl','San Francisco',-23.15,-58.6,13,11870,100,1,1,'TOWER',120.5,'ILS',37.61881,-122.37542],
 ['KBLU','Blue Canyon - Nyack','Emigrant Gap',22.89,59.29,5284,3300,150,0,0,'CTAF',122.9,'VFR',39.27497,-120.70975],
 ['KHES','Healdsburg Muni','Healdsburg',-64.34,-6.08,280,2652,130,0,1,'CTAF',122.8,'VFR',38.65286,-122.89864],
 ['KPAO','Palo Alto','Palo Alto',-8.54,-64.11,7,2441,130,1,1,'TOWER',118.6,'RNAV',37.46112,-122.11505],
 ['KSQL','San Carlos','San Carlos',-15.57,-63.03,6,2621,120,1,1,'TOWER',119.0,'RNAV',37.51186,-122.24953],
 ['KSJC','Mineta San Jose Intl','San Jose',1.68,-67.18,62,11000,120,1,1,'TOWER',124.0,'ILS',37.36299,-121.92862],
 ['KRHV','Reid-Hillview Of Santa Clara County','San Jose',7.19,-67.4,135,3100,130,1,1,'TOWER',119.8,'RNAV',37.33286,-121.81981]
].map(([id,name,city,e,n,elev,rwyLen,rwyHdg,towered,serviced,comName,freq,apr,lat,lon])=>({id,name,city,p:[e,n],elev,rwyLen,rwyHdg,towered:!!towered,serviced:!!serviced,com:[comName,freq],apr,lat,lon}))
// Nearest Airports Window: up to 25 within 200 NM (Pilot's Guide p. 165).
function nearest(s){
 return airports.map(a=>({...a,dist:Math.hypot(a.p[0]-s.x,a.p[1]-s.y),brg:atan(a.p[0]-s.x,a.p[1]-s.y)})).filter(a=>a.dist<=200).sort((a,b)=>a.dist-b.dist).slice(0,25)
}
// Start values of the reference speeds, KIAS. Restore Defaults returns to these. School procedures Rev. 5: glide 73 at 2,535 lb and
// 76 at 2,646 lb (p.30), Vy 67 at 2,646 lb with flaps T/O (p.69), Vr 59 (p.88). Vx 64 is from an older school checklist (p.8–10).
const vDefaults={glide:73,vr:59,vx:64,vy:67}
const topics=['vor','hsi','ils','gps','hold','arc','track','wind','compass']
const base=()=>({
 x:1.1,y:-9,hdg:0,bug:0,crs:0,crs2:135,leg:0,alt:3000,sel:4000,vs:0,tas:100,trend:0,wind:0,from:270,bank:0,
 source:1,nav1:0,nav2:1,stby1:2,stby2:0,brg1:'nav1',brg2:'off',adf:0,adfStby:1,direct:false,obs:false,obsCourse:0,fail:'none',
 phase:'TERM',sats:7,baro:false,geometry:'good',fault:'ok',forecast:'good',prediction:false,
 inbound:0,arrival:25,turn:1,legSec:60,timer:0,timing:false,radius:10,intercept:30,outbound:false,
 lat:39,accel:0,variation:13,deviation:0,
 fd:false,ap:false,latMode:'ROL',vert:'PIT',arm:'',gsArm:false,alts:false,pitchRef:0,speedRef:100,
 vsRef:0,altRef:3000,rollRef:0,power:0,alert:'',alertLife:0,elapsed:0,
 path:[],crossed:false,apFlash:0,armedFlash:0,failedMode:'',failureTime:0,passed:false,stop:'',
 wpt:{code:'FIX A',p:[0,0]},com1Stby:'121.500',
 // G1000 PFD settings and windows. Only one of TMR/REF, NRST and Alerts is open at a time.
 xpdr:{code:'1200',mode:'ALT',vfrPrev:null,entry:null,entryAt:0,activateAt:0,identUntil:0},
 // Inset map, traffic (TIS) and HSI format. inset.range indexes mapRanges (default 15 NM). bugAt and crsAt time the arc's 3 s boxes.
 inset:{on:false,dcltr:0,traffic:0,range:13},hsiArc:false,bugAt:-1e9,crsAt:-1e9,seenBug:null,seenCrs:null,legStart:null,
 trafficOn:false,traffic:null,taCount:0,taAt:0,
 timerSet:0,timerDir:1,timerUsed:false,timerRolled:false,
 refs:Object.fromEntries(Object.entries(vDefaults).map(([k,v])=>[k,{v,on:false}])),
 minimums:null,minAlt:0,minArmed:false,minCue:false,
 alerts:[],hadLOI:false,integUntil:0,
 win:null,cur:'act',crsr:true,menu:null,nrst:{on:false,id:null,part:'id',top:0,info:false},alertTop:0,
 windOpt:0,windLast:1,metric:false,baroUnit:'IN',qnh:29.92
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
 // AIM 5-3-8, figure 5-3-4. Reflect across inbound axis for left turns.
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
 if(src==='gps'){st=s.wpt;data=!gpsStat.flagged}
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
// Simulated runway 36 ILS. LOC antenna 1.5 NM beyond threshold, half-width 350 ft there. Path origin 1,000 ft past the threshold.
const slopeError=(alt,dist)=>(3-Math.atan2(alt,ft*dist)/rad)/.7
function ilsBeam(s,st){
 const x=s.x-st.p[0],y=s.y-st.p[1],range=Math.hypot(x,y),theta=delta(atan(x,-y))
 let why=''
 if(s.fail==='nav')why='LOC FAIL'
 else if(!((range<=18&&Math.abs(theta)<=10)||(range<=10&&Math.abs(theta)<=35))||s.y>=0)why='LOC OUT'
 const dist=1000/ft-s.y
 return {why,theta,gp:dist*ft*Math.tan(3*rad),gsError:slopeError(s.alt,dist),gsValid:!why&&s.fail!=='gs'&&dist<=10&&Math.abs(theta)<=8}
}
// Vertical Deviation Indicator (Pilot's Guide pp. 52, 271). null: no indicator.
// Glidepath: GPS is the CDI source in the LPV phase, with position and integrity. The lab's LNAV has no vertical guidance.
// Glideslope: p. 52 says it "appears to the left of the Altimeter whenever an ILS frequency is tuned in the active NAV
// field". The active NAV field is read as the NAV radio selected for navigation (its active frequency is shown green).
function vertical(s,g,along){
 if(s.source===0&&g.approach&&g.ok&&!g.downgrade){
  const dist=1000/ft-along
  if(dist>0)return {kind:'gp',valid:true,error:slopeError(s.alt,dist),path:dist*ft*Math.tan(3*rad)}
 }
 const j=s.source
 if(!j||radio(s,j).type!=='LOC')return null
 const b=ilsBeam(s,radio(s,j))
 return {kind:'gs',valid:b.gsValid,error:b.gsError,path:b.gp}
}
function nav(s){
 const gps=s.source===0,st=gps?{type:'GPS',code:s.wpt.code,p:s.wpt.p}:radio(s,s.source)
 const loc=st.type==='LOC',c=course(s),x=s.x-st.p[0],y=s.y-st.p[1],range=Math.hypot(x,y)
 const radial=atan(x,y),bearing=wrap(radial+180),rel=delta(radial-c),right=x*cos(c)-y*sin(c),along=x*sin(c)+y*cos(c),gpsStat=integrity(s)
 const flag=loc?'':along>0?'FROM':'TO'
 let why='',dev,fs,unit,gsError=0,gp=0,gsValid=false
 if(gps){
  fs=gpsStat.scale;unit=' NM';dev=-right/fs
  if(gpsStat.flagged)why=gpsStat.message
 }else if(loc){
  fs=Math.atan2(350,1.5*ft)/rad;unit='°'
  const b=ilsBeam(s,st);dev=-b.theta/fs
  ;({why,gp,gsError,gsValid}=b)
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
  gsValid,gp,gsError,vdi:vertical(s,gpsStat,along),gpsStat,wind,desired,brg,arcError,intercept,intWind,compassErr,magnetic,
  depth:entry(s.inbound,s.arrival,s.turn),rate:Math.tan(s.bank*rad)*9.80665/(s.tas*.514444)/rad}
}
// GTX 33 transponder (Pilot's Guide pp. 118-123). now is wall-clock milliseconds.
function xpdrDigit(x,d,now){
 if(x.entry===null)x.entry=''
 if(x.entry.length>=4)return
 x.entry+=d;x.entryAt=now
 if(x.entry.length===4)x.activateAt=now+5000
}
function xpdrBksp(x,now){if(x.entry!==null){x.entry=x.entry.slice(0,-1);x.entryAt=now}}
// An unfinished entry is dropped. Four entered digits still activate.
function xpdrLeave(x){if(x.entry!==null&&x.entry.length<4)x.entry=null}
function xpdrVFR(x){
 x.entry=null
 if(x.code!=='1200'){x.vfrPrev=x.code;x.code='1200'}
 else if(x.vfrPrev){x.code=x.vfrPrev;x.vfrPrev=null}
}
function xpdrMode(x,mode){x.mode=mode;if(mode==='STBY')x.identUntil=0}
function xpdrIdent(x,now){if(x.mode!=='STBY')x.identUntil=now+18000}
function xpdrTick(x,now){
 if(x.entry!==null){
  if(x.entry.length===4){if(now>=x.activateAt){x.code=x.entry;x.entry=null}}
  else if(now-x.entryAt>=10000)x.entry=null
 }
 if(x.identUntil&&now>=x.identUntil)x.identUntil=0
}
// Generic timer (p. 39). A countdown that reaches zero counts up; reset then zeroes it.
function timerStart(s){s.timing=true;s.timerUsed=true}
function timerReset(s){
 s.timer=s.timerDir<0&&!s.timerRolled?s.timerSet:0
 s.timing=s.timerUsed=s.timerRolled=false
}
function timerEnter(s){
 if(s.timing)s.timing=false
 else if(s.timerUsed)timerReset(s)
 else timerStart(s)
}
const timerPrompt=s=>s.timing?'STOP?':s.timerUsed?'RESET?':'START?'
// A running countdown shows the second it is in.
function timerText(s){
 const t=s.timerDir<0&&!s.timerRolled?Math.ceil(s.timer-1e-6):Math.floor(s.timer+1e-6)
 return [t/3600,t/60%60,t%60].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':')
}
// Barometric minimums (p. 73). Colour by height above the setting; null: box and bug not shown.
const minColor=s=>s.minimums===null||s.alt-s.minimums>2500?null:s.alt-s.minimums>100?'#66dfff':s.alt-s.minimums>0?'#ffffff':'#ffdd22'
function setMinimums(s,v){s.minimums=v;if(v!==null)s.minAlt=v;s.minArmed=s.minCue=false}
function minimumsUpdate(s){
 if(s.minimums===null)return
 const d=s.alt-s.minimums
 // p. 73: inhibited on the ground and until 150 ft above the MDA. Climbing to 50 ft above after reaching it disables
 // alerting. The lab's reading: one alert on reaching the MDA, and only reaching 150 ft above arms it again.
 if(d>=150)s.minArmed=true
 else if(s.minArmed&&d<=0&&s.alt>0){s.minArmed=false;s.minCue=true}
}
// Altimeter barometric setting, held in inHg. One step is 0.01 inHg or 1 hPa; the limits are the lab's.
const hPa=33.8639
function baroStep(s,d){
 if(s.baroUnit==='HPA')s.qnh=clamp(Math.round(s.qnh*hPa)+d,914,1050)/hPa
 else s.qnh=clamp(Math.round(s.qnh*100)+d,2700,3100)/100
}
// Map ranges, top to bottom. The Pilot's Guide (p. 131) says there are 28, from 500 ft to 2000 NM, but does not list
// them: this is the lab's list. Each entry is [NM, number, unit].
const mapRanges=[...[500,800,1200,2000,3000,5000].map(n=>[n/ft,n,'FT']),...[1,1.5,2.5,4,5,7.5,10,15,20,25,35,50,75,100,150,200,350,500,750,1000,1500,2000].map(n=>[n,n,'NM'])]
// The inset map and traffic annunciation are removed in unusual attitudes (p. 75).
const unusual=s=>{const pitch=Math.atan2(s.vs,ft*s.tas/60)/rad;return Math.abs(s.bank)>=65||pitch>30||pitch<-20}
// The training traffic target: 5 NM away, 60° right of track, 700 ft above, descending 600 fpm, 120 kt on a straight
// course whose closest approach is 0.3 NM ahead of an aircraft that holds its ground velocity. At these distances and
// speeds that takes about two and a half minutes. Above about 120 kt ground speed the target may need to be faster.
function newTraffic(s){
 const {w:own,track}=windSolution(s,0)
 const p=vec(track+60,5),closest=vec(track+60-Math.acos(.3/5)/rad,.3)
 const d=[closest[0]-p[0],closest[1]-p[1]],u=d.map(v=>v/len(d)),along=own[0]*u[0]+own[1]*u[1]
 const k=-along+Math.sqrt(Math.max(0,along*along-len(own)**2+120**2))
 return {x:s.x+p[0],y:s.y+p[1],alt:s.alt+700,vx:own[0]+k*u[0],vy:own[1]+k*u[1],vs:-600}
}
function moveTraffic(s,dt){
 const t=s.traffic
 if(!t)return
 t.x+=t.vx*dt/3600;t.y+=t.vy*dt/3600;t.alt=Math.max(0,t.alt+t.vs*dt/60)
 if(Math.hypot(t.x-s.x,t.y-s.y)>7.5)s.traffic=null
}
// TIS (pp. 380, 585): shown within 7.5 NM, from 3000 ft below to 3500 ft above. Trend arrow beyond 500 fpm and the
// direction of motion to the nearest 45°. The guide gives no advisory criteria: TA here is the lab's rule, within
// 2.0 NM horizontally and 800 ft vertically.
function trafficInfo(s){
 const t=s.traffic
 if(!t)return null
 const range=Math.hypot(t.x-s.x,t.y-s.y),rel=t.alt-s.alt,shown=range<=7.5&&rel>=-3000&&rel<=3500
 return {range,rel,shown,brg:atan(t.x-s.x,t.y-s.y),ta:shown&&range<=2&&Math.abs(rel)<=800,
  trend:t.alt>0&&Math.abs(t.vs)>500?Math.sign(t.vs):0,course:wrap(Math.round(atan(t.vx,t.vy)/45)*45),
  tag:(rel>-50?'+':'-')+String(Math.round(Math.abs(rel)/100)).padStart(2,'0')}
}
// When the number of TAs increases (pp. 70, 384): the inset map comes on with traffic and the annunciation flashes.
// Returns true when the aural alert is due.
function trafficAlerts(s,now){
 const n=trafficInfo(s)?.ta?1:0,more=n>s.taCount
 s.taCount=n
 if(more){s.taAt=now;s.inset.on=true;s.inset.traffic||=1}
 return more
}
// GIA 63W message advisories (pp. 545, 553-555) and the HSI INTEG OK annunciation (p. 74).
function gpsMessages(s,g=integrity(s)){
 return [g.loi&&['loi','LOI – GPS integrity lost. Crosscheck with other NAVS.'],
  !g.fixOK&&(s.sats<4?['lostSats','GPS NAV LOST – Loss of GPS navigation. Insufficient satellites.']:['lostPos','GPS NAV LOST – Loss of GPS navigation. Position error.']),
  g.abort&&['abort','ABORT APR – Loss of GPS navigation. Abort approach.'],
  g.downgrade&&['downgrade','APR DWNGRADE – Approach downgraded.']].filter(Boolean)
}
function syncAlerts(s,now){
 const g=integrity(s),active=gpsMessages(s,g)
 s.alerts=s.alerts.filter(a=>active.some(([id])=>id===a.id))
 for(const [id,text] of active)if(!s.alerts.some(a=>a.id===id))s.alerts.unshift({id,text,seen:false})
 if(g.loi){s.hadLOI=true;s.integUntil=0}
 else if(s.hadLOI&&g.ok){s.hadLOI=false;s.integUntil=now+5000}
}
// Wind relative to the aircraft heading. head>0 is a headwind, cross>0 is from the right.
const windData=s=>({from:wrap(s.from),speed:s.wind,head:s.wind*cos(s.from-s.hdg),cross:s.wind*sin(s.from-s.hdg)})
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
 if(s.timing){
  if(s.timerDir<0&&!s.timerRolled){s.timer-=dt;if(s.timer<=1e-9){s.timer=-s.timer;s.timerRolled=true}}
  else s.timer+=dt
 }
 if(s.alertLife>0)s.alertLife-=dt
 s.failureTime=Math.max(0,s.failureTime-dt);s.apFlash=Math.max(0,s.apFlash-dt);s.armedFlash=Math.max(0,s.armedFlash-dt)
 const q=nav(s),tas=s.tas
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
 // The change of airspeed in 6 seconds at the present rate, for the trend line.
 s.trend=dt>0?6*(s.tas-tas)/dt:0
 s.hdg=wrap(s.hdg+Math.tan(s.bank*rad)*9.80665/(s.tas*.514444)/rad*dt)
 const motion=windSolution(s,0)
 s.x+=motion.w[0]*dt/3600;s.y+=motion.w[1]*dt/3600;s.alt+=s.vs*dt/60
 minimumsUpdate(s);moveTraffic(s,dt)
 if(!s.path.length||len([s.path.at(-1)[0]-s.x,s.path.at(-1)[1]-s.y])>.035){
  s.path.push([s.x,s.y]);if(s.path.length>800)s.path.shift()
 }
 if(s.alt<0){s.alt=0;s.stop='Field elevation · reset the exercise'}
 if((s.topic==='ils'||s.topic==='afcs'&&q.loc)&&s.y>=0)s.stop='Threshold · end of demonstration'
 if(Math.hypot(s.x,s.y)>50||s.alt>18000)s.stop='Outside practice area · reset the exercise'
}
