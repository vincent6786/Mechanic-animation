const $=id=>document.getElementById(id),pressed=(id,v)=>$(id).setAttribute('aria-pressed',String(!!v))
const keys=['FD','AP','HDG','NAV','APR','ALT','VS','FLC','UP','DN','GA','DISC']
const total=lessons.reduce((a,b)=>a+b[5].length,0),reviewed=new Set()
let idx=0,which=0,s,run=false,answered=false,mode='set',showFD=false,view,mapInfo,drag=null,draw=true,fields=[],area={},lastUI=0
const isNav=()=>s.source===1&&s.nav1===0
// PFD softkey levels, 12 positions each (G1000 Pilot's Guide pp. 24-25). [label, action, title when subdued]; no action: subdued.
const alertsKey=['ALERTS','ALERTS'],blank=n=>Array.from({length:n},()=>[''])
const needsTerrain='Needs terrain data; not simulated in this lab',needsWx='Optional weather equipment or datalink; not simulated in this lab'
const softLevels={
 top:[[''],['INSET','INSET'],[''],['PFD','PFD'],['OBS','OBS'],['CDI','CDI'],['ADF','ADF'],['XPDR','XPDR'],['IDENT','IDENT'],['TMR/REF','TMR'],['NRST','NRST'],alertsKey],
 pfd:[['SYN VIS','','Optional synthetic vision (SVS), not fitted to this aircraft'],['DFLTS','DFLTS'],['WIND','WIND'],[''],['BRG1','BRG1'],['HSI FMT','HSIFMT'],['BRG2','BRG2'],[''],['ALT UNIT','ALTUNIT'],['STD BARO','STDBARO'],['BACK','BACK'],alertsKey],
 inset:[['OFF','IOFF'],['DCLTR','DCLTR'],[''],['TRAFFIC','TRAFFIC'],['TOPO','',needsTerrain],['TERRAIN','',needsTerrain],...['STRMSCP','NEXRAD','XM LTNG','METAR'].map(n=>[n,'',needsWx]),['BACK','BACK'],alertsKey],
 hsi:[...blank(5),['360 HSI','HSI360'],['ARC HSI','ARC'],...blank(3),['BACK','PBACK'],alertsKey],
 wind:[...blank(2),['OPTN1','OPTN1'],['OPTN2','OPTN2'],['OPTN3','OPTN3'],['OFF','WOFF'],...blank(4),['BACK','PBACK'],alertsKey],
 alt:[...blank(5),['METERS','METERS'],[''],['IN','UIN'],['HPA','UHPA'],[''],['BACK','PBACK'],alertsKey],
 xpdr:[...blank(2),['STBY','STBY'],['ON','XON'],['ALT','XALT'],['GND','XGND'],['VFR','VFR'],['CODE','CODE'],['IDENT','IDENT'],[''],['BACK','BACK'],alertsKey],
 code:[...Array.from({length:8},(_,d)=>[String(d),'D'+d]),['IDENT','IDENT'],['BKSP','BKSP'],['BACK','CBACK'],alertsKey]
}
// After 45 s without a softkey: the previous level (p. 20). Transponder levels return to the top (p. 118).
const softParent={inset:'top',hsi:'pfd',pfd:'top',wind:'pfd',alt:'pfd',xpdr:'top',code:'top'}
const xpdrModes={STBY:'STBY',XON:'ON',XALT:'ALT',XGND:'GND'}
const softIds=Array.from({length:12},(_,i)=>'sk'+i),softRevert=45000
let softLevel='top',softTime=0,clockNow=()=>Date.now()
const cycle={brg1:['nav1','gps','adf','off'],brg2:['nav2','gps','adf','off']}
const brgOptions=n=>[['off','Off'],['nav'+n,'NAV'+n],['gps','GPS'],['adf','ADF']]
function setLevel(level){
 if(softLevel==='code'&&level!=='code')xpdrLeave(s.xpdr)
 softLevel=level;softTime=clockNow()
}
function softkeys(q){
 const unseen=s.alerts.some(a=>!a.seen)
 softLevels[softLevel].forEach(([name,key,off],i)=>{
  const el=$(softIds[i]),standby=key==='IDENT'&&s.xpdr.mode==='STBY'
  const shown=key==='OBS'&&!q.gps?'':key==='ALERTS'&&unseen?'ADVISORY':key==='DCLTR'&&s.inset.dcltr?'DCLTR-'+s.inset.dcltr:key==='TRAFFIC'&&s.inset.traffic?'TRFC-'+s.inset.traffic:name
  el.textContent=shown;el.disabled=!shown||!key||standby||key==='INSET'&&unusual(s)
  el.title=!shown?'':!key?off||'Not simulated in this lab':standby?'Inoperative in standby':({INSET:'Inset map softkeys',IOFF:'Remove the inset map',DCLTR:'Cycle map declutter',TRAFFIC:'Cycle traffic on the inset map',HSIFMT:'HSI format softkeys',HSI360:'360° compass rose',ARC:'140° arc',PFD:'Open the PFD softkeys',BACK:'Back to the top-level softkeys',CBACK:'Back to the transponder mode softkeys',PBACK:'Back to the PFD softkeys',OBS:'Toggle GPS OBS',CDI:'Source '+q.signal+' · cycle CDI',ADF:'ADF tuning',BRG1:'Cycle bearing pointer 1',BRG2:'Cycle bearing pointer 2',XPDR:'Transponder softkeys',IDENT:'Transponder ident',TMR:'Timer/References Window',NRST:'Nearest Airports Window',ALERTS:'Alerts Window'})[key]||''
  // A new message flashes ADVISORY; acknowledged messages leave ALERTS in inverse video.
  el.dataset.state=key!=='ALERTS'?'':unseen?'advisory':s.alerts.length?'inverse':''
  const on=!shown?undefined:key in xpdrModes?s.xpdr.mode===xpdrModes[key]:({OBS:s.obs,BRG1:s.brg1!=='off',BRG2:s.brg2!=='off',OPTN1:s.windOpt===1,OPTN2:s.windOpt===2,OPTN3:s.windOpt===3,METERS:s.metric,UIN:s.baroUnit==='IN',UHPA:s.baroUnit==='HPA',DCLTR:s.inset.dcltr>0,TRAFFIC:s.inset.traffic>0,HSI360:!s.hsiArc,ARC:s.hsiArc})[key]
  if(on===undefined)el.removeAttribute?.('aria-pressed')
  else el.setAttribute('aria-pressed',String(on))
 })
}
function softPress(i){
 const key=softLevels[softLevel][i][1]
 softTime=clockNow()
 if(key)actionClick(key)
}
function softTimeout(){
 if(softLevel!=='top'&&clockNow()-softTime>=softRevert){setLevel(softParent[softLevel]);softkeys(nav(s))}
}
// Wall-clock items: transponder timeouts, the reply flash and System Time.
function tick(){
 const now=clockNow();xpdrTick(s.xpdr,now)
 const x=s.xpdr,sig=[Math.floor(now/1000),now%4000<350,now<s.integUntil,s.taCount&&now-s.taAt<5000&&Math.floor((now-s.taAt)/500),now<s.bugAt+3000,now<s.crsAt+3000,x.code,x.entry,x.identUntil>0].join()
 if(sig!==area.tick){area.tick=sig;draw=true}
}
function openWindow(win){
 s.win=win
 s.cur='act';s.crsr=true;s.menu=null;s.alertTop=0;s.nrst={on:false,id:null,part:'id',top:0,info:false}
}
const tmrFields=()=>['hh','mm','ss','dir','act','vx','vxOn','vy','vyOn','glide','glideOn','vr','vrOn','min',...(s.minimums===null?[]:['minAlt'])]
// The small FMS knob on the Timer/References field under the cursor.
function tmrTurn(d){
 const k=s.cur,unit={hh:3600,mm:60,ss:1}[k]
 if(unit){
  if(s.timing)return
  const t=Math.floor(s.timer),size=k==='hh'?100:60,old=Math.floor(t/unit)%size
  s.timer=s.timerSet=t+(((old+d)%size+size)%size-old)*unit;s.timerUsed=s.timerRolled=false
 }else if(k==='dir'){if(!s.timing){s.timerDir*=-1;s.timerSet=Math.floor(s.timer);s.timerUsed=s.timerRolled=false}}
 else if(k in s.refs)s.refs[k].v=clamp(s.refs[k].v+d,20,250)
 else if(k.endsWith('On'))s.refs[k.slice(0,-2)].on=d>0
 else if(k==='min')setMinimums(s,d>0?s.minAlt:null)
 else if(k==='minAlt')setMinimums(s,clamp(s.minimums+10*d,0,16000))
}
function tmrMenu(i){
 for(const [k,r] of Object.entries(s.refs)){if(i===2)r.v=vDefaults[k];else r.on=i===0}
}
// FMS knobs and the ENT, CLR and MENU keys, for whichever window is open. n multiplies a held small knob.
function fmsKey(key,n=1){
 if(key==='zoomIn'||key==='zoomOut'){s.inset.range=clamp(s.inset.range+(key==='zoomIn'?-1:1),0,mapRanges.length-1);return refresh()}
 s.alertLife=0
 const step=key==='left'||key==='dec'?-1:1,outer=key==='left'||key==='right',turn=outer||key==='dec'||key==='inc'
 if(!s.win)inform(s,'Open TMR/REF, NRST or ALERTS to use the FMS keys')
 else if(s.win==='alerts'){
  if(turn)s.alertTop=clamp(s.alertTop+step,0,Math.max(0,alertLines(s).length-9))
  else if(key==='clr')s.win=null
 }else if(s.win==='tmr'){
  if(key==='menu')s.menu=s.menu===null?0:null
  else if(key==='clr'){if(s.menu!==null)s.menu=null;else s.win=null}
  else if(s.menu!==null){
   if(turn)s.menu=clamp(s.menu+step,0,2)
   else if(key==='ent'){tmrMenu(s.menu);s.menu=null}
  }else if(key==='crsr')s.crsr=!s.crsr
  else if(s.crsr){
   const list=tmrFields(),i=list.indexOf(s.cur)
   if(outer)s.cur=list[clamp(i+step,0,list.length-1)]
   else if(turn)tmrTurn(step*n)
   else if(s.cur==='act')timerEnter(s)
   else s.cur=list[Math.min(i+1,list.length-1)]
  }
 }else{
  const list=nearest(s),v=nrstView(s,list),c=s.nrst,go=i=>{c.id=list[clamp(i,0,list.length-1)].id}
  // ENT or CLR leaves Airport Information with the cursor on the next airport (p. 167).
  if(c.info){if(key==='ent'||key==='clr'){c.info=false;c.part='id';go(v.index+1)}}
  else if(key==='clr')s.win=null
  else if(!list.length)return refresh()
  else if(key==='crsr'){c.on=!c.on;c.id=list[0].id;c.part='id';c.top=0}
  else if(key!=='menu'){
   if(!c.on)inform(s,'Press PUSH CRSR to place the cursor')
   else if(outer){
    const at=clamp(v.index*2+(c.part==='com'?1:0)+step,0,list.length*2-1)
    go(Math.floor(at/2));c.part=at%2?'com':'id'
   }else if(turn)go(v.index+step)
   else if(c.part==='id')c.info=true
   else s.com1Stby=list[v.index].com[1].toFixed(3)
  }
  c.top=nrstView(s,list).top
 }
 refresh()
}
// Clicking a field in a window places the cursor there (a lab convenience).
function pfdClick(x,y){
 const hit=pfdHits.find(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h)
 if(!hit)return
 const key=hit[4]
 if(s.win==='tmr'){if(key.startsWith('menu'))s.menu=+key.slice(4);else{s.cur=key;s.crsr=true}}
 else if(s.win==='nrst'&&key!=='back'){const [part,id]=key.split(':');Object.assign(s.nrst,{on:true,part,id});s.nrst.top=nrstView(s).top}
 refresh()
}
function directTarget(){
 if(s.win!=='nrst'||!s.nrst.on)return {code:'FIX A',p:[0,0]}
 const list=nearest(s),a=list[nrstView(s,list).index]
 return {code:a.id,p:a.p}
}
function speak(text){
 try{if(typeof speechSynthesis!=='undefined')speechSynthesis.speak(new SpeechSynthesisUtterance(text))}catch{}
}
// Note when the heading bug or the course was last set. A change of CDI source or OBS is not an adjustment.
function noteAdjust(now){
 const src=s.source+'/'+s.obs,crs=s.source||s.obs?course(s):null
 if(s.seenBug!==null){
  if(s.bug!==s.seenBug)s.bugAt=now
  if(src===s.seenCrs.src&&crs!==s.seenCrs.crs)s.crsAt=now
 }
 s.seenBug=s.bug;s.seenCrs={src,crs}
}
const read=k=>k==='course'?course(s):k==='radial'?wrap(course(s)+(s.outbound?0:180)):s[k]
function knob(k,title,min=0,max=359,step=1,angle=max===359,push=''){
 fields.push({k,min,max,step,angle})
 return '<div class="knob"><label for="n_'+k+'" class="label">'+title+'</label><div class="adjust"><button aria-label="Decrease '+title+'" data-step="-1" data-name="'+k+'">−</button><input type="number" inputmode="decimal" id="n_'+k+'" data-name="'+k+'" aria-label="'+title+'" min="'+min+'" max="'+(angle?360:max)+'" step="'+step+'"><button data-step="1" data-name="'+k+'" aria-label="Increase '+title+'">+</button></div><input type="range" aria-label="Slide '+title+'" id="r_'+k+'" data-name="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'">'+push+'</div>'
}
function pick(k,title,opts){
 fields.push({k,list:true})
 return '<label>'+title+'<select id="n_'+k+'" data-name="'+k+'">'+opts.map(op=>{let [v,t]=Array.isArray(op)?op:[op,op];return '<option value="'+v+'">'+t+'</option>'}).join('')+'</select></label>'
}
const pair=(...children)=>'<div class="pair">'+children.join('')+'</div>'
const action=(...els)=>'<div class="action">'+els.map(([id,t])=>'<button id="a_'+id+'" data-action="'+id+'">'+t+'</button>').join('')+'</div>'
const section=(title,children)=>'<div class="block"><h2>'+title+'</h2>'+children+'</div>'
const sidePick=()=>pick('turn','Turn direction',[[1,'Right'],[-1,'Left']])
const radioOrder=n=>n.silent?2:n.type==='LOC'?1:0
const adfCatalog=ndbs.map((n,j)=>[j,n.freq+' kHz · '+(n.silent?'No signal':n.code)])
const catalogs=navaids.map((n,j)=>[j,n.freq+' · '+(n.silent?'No signal':n.code)]).sort(([a],[b])=>radioOrder(navaids[a])-radioOrder(navaids[b]))
function controls(){
 fields=[]
 const push=(key,text,title)=>'<button class="push" id="'+key+'" data-action="'+key+'" title="'+title+'">'+text+'</button>'
 $('primary').innerHTML=[knob('hdg','Heading °',0,359,1,true,push('pushHDG','PUSH HDG','Set the heading bug to the current heading')),knob('course','Course °',0,359,1,true,push('pushCRS','PUSH CRS','Center the CDI (VOR, or GPS in OBS)')),knob('bank','Bank °',-30,30),knob('tas','TAS kt',65,170),knob('alt','Altitude ft',0,18000,10,false,'<div class="baro">'+push('baroDown','BARO −','Decrease the altimeter barometric setting')+push('baroUp','BARO +','Increase the altimeter barometric setting')+'</div>'),knob('vs','V/S fpm',-3000,1500,50)].join('')
 let extra=''
 switch(s.topic){
  case 'vor':case 'hsi':
   extra=section('Navigation source',pair(pick('source','CDI',[[0,'GPS'],[1,'NAV1'],[2,'NAV2']]),pick('fail','Failure',[['none','Normal'],['nav','VOR / LOC'],['adf','ADF']]))+pair(pick('brg1','BRG1',brgOptions(1)),pick('brg2','BRG2',brgOptions(2)))+
    action(['to','Center TO'],['from','Center FROM'],['reverse','Reciprocal'])+
    pair(knob('bug','HDG bug °')))
   break
  case 'ils':
   extra=section('Front course · 360°',action(['selectILS','Tune LOC1'],['center','Center LOC'],['slope','On slope'],['sink','Set 3° rate'])+
   pair(knob('distance','To threshold NM',.2,16,.1),knob('offset','Right of LOC NM',-2,2,.01))+
   pair(pick('fail','Failure',[['none','Normal'],['nav','LOC lost'],['gs','GS lost'],['adf','ADF lost']]),knob('sel','ALT bug ft',0,16000,100)))
   break
  case 'gps':
   extra=section('WAAS GPS · synthetic',pair(pick('phase','Phase',[['ENR','Enroute'],['TERM','Terminal'],['DPRT','Departure'],['LPV','Final approach'],['MAPR','Missed approach']]),pick('fault','Receiver',[['ok','Normal'],['waas','WAAS unavailable'],['integrity','Integrity lost'],['pos','Position lost']]))+
    pair(knob('sats','Satellites',0,12),pick('geometry','Geometry',[['good','Good'],['poor','Poor']]))+
    pair(pick('baro','Baro aiding',[[false,'Off'],[true,'Available']]),knob('leg','GPS leg °'))+
    '<p class="small" id="integrityText"></p><details open><summary>AUX · Integrity forecast (simplified)</summary><p>FIX A · fictional arrival. Select a forecast independently of the live receiver state.</p>'+
    pair(pick('forecast','Test forecast',[['good','Favorable'],['poor','Unavailable']]),'<button data-action="predict">Compute integrity?</button>')+
    '<p id="forecastText"></p></details>')
   break
  case 'hold':
   extra=section('Holding clearance',pair(knob('inbound','Inbound °'),knob('arrival','Arrival HDG °'))+
    pair(sidePick(),knob('legSec','Outbound seconds',30,120,5))+
    action(['rejoin','Reset arrival'],['trace','Trace entry'],['std','Standard rate'],['wings','Wings level'])+
    '<p id="holdInfo" class="small"></p>'+action(['timer','Start timer'],['zero','Zero'],['inWCA','Inbound WCA'],['outWCA','Outbound 3×']))
   break
  case 'arc':
   extra=section('SAC · GPS distance',pair(knob('radius','Arc radius (NM)',3,25,.5),sidePick())+
    action(['place','Set up arc'],['ten','Turn 10°'],['twist','Twist 10°'],['stepArc','Turn + twist'],['std','Standard rate'],['wings','Wings level'])+
    '<p class="small" id="rmi"></p><p class="small">'+noDME+'</p>')
   break
  case 'track':
   extra=section('SAC · radial and intercept',pair(knob('radial','Target radial °'),pick('outbound','Direction',[[false,'Inbound'],[true,'Outbound']]))+
    pair(knob('intercept','Intercept angle °',5,90,5),knob('bug','HDG bug °'))+
    action(['join','Intercept'],['correct','Track'],['std','Bank right'],['left','Bank left'],['wings','Wings level']))
   break
  case 'wind':
   extra=section('Air mass',pair(knob('leg','Desired track °'),knob('bug','HDG bug °'))+action(['straight','No correction'],['correct','Apply WCA'],['calm','Calm wind']))
   break
  case 'compass':
   extra=section('Dip and deviation',pair(knob('lat','Latitude ° N',-65,65),pick('accel','Speed change',[[0,'Steady'],[1,'Accelerate'],[-1,'Decelerate']]))+
   pair(knob('variation','Variation ° E',-30,30),knob('deviation','Compass bias °',-10,10))+
   action(['north','North turn'],['south','South turn'],['east','East'],['west','West'],['wings','Level']))
   break
  case 'afcs':
   extra=section('Mode references',pair(knob('bug','HDG bug °'),knob('sel','Selected ALT ft',0,18000,100))+
    pair(knob('power','FLC power margin¹',-1000,1000,50),pick('fail','Signal',[['none','Normal'],['gs','GS lost'],['nav','NAV lost'],['adf','ADF lost']]))+
    '<p class="small">¹ Equivalent ft/min available for FLC in the energy model. It is a power input, not a commanded climb rate.</p>'+action(['selectILS','Tune LOC1'],['gps','Select GPS']))
   break
 }
 $('inputs').innerHTML=extra
 $('common').innerHTML=(s.topic!=='compass'?section('Wind · magnetic',pair(knob('from','From °'),knob('wind','Speed kt',0,45))):'')+
 section('Training traffic',pair(pick('trafficOn','Training traffic',[[false,'Off'],[true,'On']]),'<button data-action="newTarget">New target</button>')+'<p class="small">Practice target generated by the lab, not real traffic</p>')+
 '<details id="position"><summary>Position &amp; flight setup</summary>'+pair(knob('x','East NM',-40,40,.05),knob('y','North NM',-40,40,.05))+
 (!['hsi','vor','afcs','track','wind'].includes(s.topic)?pair(knob('bug','HDG bug °'),...(!['ils'].includes(s.topic)?[knob('sel','Selected ALT ft',0,18000,100)]:[])):'')+
 action(['zeroWind','Clear wind'],['clear','Clear trail'])+'<p>Drag on the plan to reposition. The simulator pauses while you move the aircraft. Heading and bank are independent when paused.</p></details>'+
 '<details><summary>Receivers &amp; failures</summary>'+pair(pick('nav1','NAV1 active',catalogs),pick('nav2','NAV2 active',catalogs))+
 pair(pick('adf','ADF active',adfCatalog),...(!['vor','hsi','ils','afcs'].includes(s.topic)?[pick('fail','Failure',[['none','Normal'],['nav','VOR / LOC'],['adf','ADF'],['gs','GS']])]:[]))+
 action(['tune','Standby & identify'])+'<p>The six VORs are the real stations around Mather; I-LAB, TRN and FIX A are training aids. Select a receiver with CDI. BRG1 and BRG2 are independent of the CDI.</p></details>'+
 '<details><summary>Technique &amp; source notes</summary><p>'+lessons[idx][4]+'</p></details>'
 updateFD()
}
function setCourse(x){
 const c=wrap(x)
 if(s.source)s['crs'+(s.source===1?'':'2')]=c
 else if(s.obs)s.obsCourse=c
 else{s.leg=c;s.direct=false}
}
function swapADF(){[s.adf,s.adfStby]=[s.adfStby,s.adf]}
function stopMove(){run=false;s.path=[];s.stop=''}
function write(k,v){
 s.alertLife=0
 if(k==='course')setCourse(v)
 else if(k==='source')changeSource(s,v)
 else if(k==='nav1'||k==='nav2'){let j=+k.slice(-1);s['stby'+j]=v;changeRadio(s,j)}
 else if(k==='adf'){s.adfStby=v;swapADF()}
 else if(k==='trafficOn'){s.trafficOn=v;s.traffic=v?newTraffic(s):null}
 else if(k==='radial'){s.crs=wrap(v+(s.outbound?0:180))}
 else if(k==='distance'||k==='offset'){stopMove();if(k==='distance')s.y=-v;else s.x=v}
 else{
  if(k==='outbound'&&s.outbound!==v)s.crs=wrap(s.crs+180)
  s[k]=v
  if(k==='leg')s.direct=false
  if(['x','y'].includes(k))stopMove()
  if(k==='forecast')s.prediction=false
  if(k==='arrival'||k==='inbound'){stopMove();placeHold(s)}
  if(k==='turn'&&s.topic==='arc')inform(s,'Use Set up arc to start in the selected direction')
  if(k==='alt')s.stop=''
 }
 monitor(s,nav(s));refresh()
}
function changeField(el,inc){
 let k=el.dataset.name,f=fields.find(a=>a.k===k)
 if(!f||el.disabled)return
 if(f.list){let v=el.value;write(k,v==='true'||v==='false'?v==='true':v!==''&&Number.isFinite(+v)?+v:v);return}
 let old=valueOfKey(k)
 let v=inc?old+f.step*inc:+el.value
 if(!Number.isFinite(v))return
 v=+(Math.round(v/f.step)*f.step).toFixed(4)
 write(k,f.angle?wrap(v):clamp(v,f.min,f.max))
}
function valueOfKey(k){return k==='distance'?-s.y:k==='offset'?s.x:read(k)}
function updateFields(){
 for(let f of fields){
  let k=f.k,el=$('n_'+k),v=valueOfKey(k)
  const disabled=(s.ap&&['bank','vs','hdg'].includes(k))||(k==='course'&&s.source===0&&!s.obs)||(k==='radial'&&!isNav())
  if(f.list){el.value=String(v);continue}
  let r=$('r_'+k)
  let display=f.angle?Math.round(wrap(v))%360||360:Math.round(v*100)/100
  if(f.step>=1&&!f.angle)display=Math.round(v)
  if(document.activeElement!==el)el.value=display
  if(document.activeElement!==r||run)r.value=f.angle?wrap(v):v
  el.disabled=r.disabled=disabled
  el.parentNode.querySelectorAll('button').forEach(b=>b.disabled=disabled)
 }
}
function updateFD(){
 $('flightKeys').hidden=!showFD;pressed('afcs',showFD)
 $('afcs').textContent=showFD?'Hide keys':'AFCS'
}
function actionClick(key){
 s.alertLife=0
 const q=nav(s)
 const guard=()=>{if(!s.ap)return false;inform(s,'AP engaged · disconnect for manual control');return true}
 if(['inWCA','outWCA','std','left','wings','ten','stepArc','join','correct','straight','sink','north','south','east','west'].includes(key)&&guard())return refresh()
 const setHeading=v=>{s.hdg=s.bug=wrap(v);s.bank=0}
 switch(key){
 case 'CDI':changeSource(s,(s.source+1)%3);break
 case 'BRG1':case 'BRG2':{const k=key.toLowerCase();s[k]=cycle[k][(cycle[k].indexOf(s[k])+1)%cycle[k].length];break}
 case 'PFD':setLevel('pfd');break
 case 'INSET':if(unusual(s))break;s.inset.on=true;setLevel('inset');break
 case 'IOFF':s.inset.on=false;setLevel('top');break
 case 'DCLTR':s.inset.dcltr=(s.inset.dcltr+1)%4;break
 case 'TRAFFIC':s.inset.traffic=(s.inset.traffic+1)%3;break
 case 'HSIFMT':setLevel('hsi');break
 case 'HSI360':case 'ARC':s.hsiArc=key==='ARC';break
 case 'baroDown':case 'baroUp':baroStep(s,key==='baroUp'?1:-1);break
 case 'newTarget':s.trafficOn=true;s.traffic=newTraffic(s);break
 case 'BACK':setLevel('top');break
 case 'PBACK':setLevel('pfd');break
 case 'CBACK':setLevel('xpdr');break
 case 'XPDR':setLevel('xpdr');break
 case 'CODE':setLevel('code');break
 case 'STBY':case 'XON':case 'XALT':case 'XGND':xpdrMode(s.xpdr,xpdrModes[key]);break
 case 'VFR':xpdrVFR(s.xpdr);break
 case 'IDENT':if(s.xpdr.mode!=='STBY'){xpdrIdent(s.xpdr,clockNow());setLevel('top')}break
 case 'D0':case 'D1':case 'D2':case 'D3':case 'D4':case 'D5':case 'D6':case 'D7':xpdrDigit(s.xpdr,key[1],clockNow());break
 case 'BKSP':xpdrBksp(s.xpdr,clockNow());break
 case 'TMR':openWindow(s.win==='tmr'?null:'tmr');break
 case 'NRST':openWindow(s.win==='nrst'?null:'nrst');break
 case 'ALERTS':{
  // Acknowledging a new message keeps the window open; otherwise the key toggles it.
  const fresh=s.alerts.some(a=>!a.seen)
  for(const a of s.alerts)a.seen=true
  if(fresh){if(s.win!=='alerts')openWindow('alerts')}
  else openWindow(s.win==='alerts'?null:'alerts')
  break
 }
 case 'WIND':setLevel('wind');s.windOpt||=s.windLast;break
 case 'OPTN1':case 'OPTN2':case 'OPTN3':s.windOpt=s.windLast=+key[4];break
 case 'WOFF':s.windOpt=0;break
 case 'DFLTS':s.inset.on=false;s.metric=false;s.windOpt=0;s.baroUnit='IN';break
 case 'ALTUNIT':setLevel('alt');break
 case 'METERS':s.metric=!s.metric;break
 case 'UIN':s.baroUnit='IN';break
 case 'UHPA':s.baroUnit='HPA';break
 case 'STDBARO':s.qnh=29.92;setLevel('top');break
 case 'ADF':tune('adf');break
 case 'OBS':if(!q.gps)break;if(!s.obs)s.obsCourse=s.leg;s.obs=!s.obs;break
 case 'pushHDG':s.bug=Math.round(s.hdg)%360;break
 case 'directTo':{
  const t=directTarget(),[wx,wy]=t.p
  if(!q.gpsStat.fixOK||q.gpsStat.flagged)inform(s,'Bearing unavailable')
  else if(Math.hypot(s.x-wx,s.y-wy)<.05)inform(s,'No bearing at the fix')
  else {s.wpt=t;s.legStart=[s.x,s.y];s.leg=atan(wx-s.x,wy-s.y);s.obs=false;s.direct=true;inform(s,'Practice leg set direct to '+t.code)}
  break
 }
 case 'to':case 'from':case 'pushCRS':
  // On GPS the course follows the active leg by itself unless OBS is selected.
  if(key==='pushCRS'&&q.gps&&!s.obs)break
  if(q.loc)setCourse(0)
  else if(q.range<.05)inform(s,'No bearing at the fix')
  else if(q.st.silent||s.fail==='nav'&&!q.gps||q.gps&&q.gpsStat.flagged)inform(s,'Bearing unavailable')
  else {if(q.gps)s.obs=true;setCourse(Math.round(key==='from'?q.radial:q.bearing))}
  break
 case 'reverse':if(q.gps&&!s.obs)s.obs=true;setCourse(q.c+180);break
 case 'selectILS':if(s.nav1!==2){s.stby1=2;changeRadio(s,1)}changeSource(s,1);s.crs=0;break
 case 'center':stopMove();s.x=0;break
 case 'slope':s.alt=Math.max(0,(1000-s.y*ft)*Math.tan(3*rad));break
 case 'sink':s.vs=-q.wind.w[1]*ft/60*Math.tan(3*rad);break
 case 'gps':changeSource(s,0);break
 case 'predict':s.prediction=true;break
 case 'rejoin':stopMove();placeHold(s);s.timer=0;s.timing=s.timerUsed=s.timerRolled=false;break
 case 'trace':view.trace=!view.trace;view.traceTime=0;break
 case 'std':case 'left':s.bank=(key==='left'?-1:s.topic==='track'?1:s.turn)*Math.atan(3*rad*s.tas*.514444/9.80665)/rad;break
 case 'wings':s.bank=0;break
 case 'timer':if(s.timing)s.timing=false;else timerStart(s);break
 case 'zero':s.timer=0;s.timerRolled=false;s.timerUsed=s.timing;break
 case 'inWCA':setHeading(s.inbound+q.wind.wca);break
 case 'outWCA':setHeading(s.inbound+180-3*q.wind.wca);break
 case 'place':stopMove();s.nav1=0;s.source=1;s.brg1='nav1';s.bank=0;placeArc(s);break
 case 'ten':case 'stepArc':setHeading(s.hdg+10*s.turn);if(key==='stepArc')s.crs=wrap(s.crs+10*s.turn);break
 case 'twist':s.crs=wrap(s.crs+10*s.turn);break
 case 'join':setHeading(q.intWind.corrected);break
 case 'correct':setHeading(q.wind.corrected);break
 case 'straight':setHeading(q.desired);break
 case 'calm':case 'zeroWind':s.wind=0;break
 case 'clear':s.path=[];break
 case 'north':case 'south':setHeading(key==='north'?345:165);s.accel=0;s.bank=15;break
 case 'east':case 'west':setHeading(key==='east'?90:270);break
 case 'tune':tune();break
 }
 monitor(s,nav(s));refresh()
}
const words=(q)=>!q.valid?q.why:Math.abs(q.dev)<.01?'Centered':(q.dev>0?'Right ':'Left ')+fix(Math.min(2,Math.abs(q.dots)))+(Math.abs(q.dev)>1?'+':'')+' dots'
function assess(s,q){
 const w=q.wind,e=q.depth,g=q.gpsStat
 const navStats=[['Radial',q.loc||q.gps||!q.valid?'—':hd(q.radial)],['Bearing',!q.valid||q.loc?'—':hd(q.bearing)],['CDI',words(q),q.valid?sourceColor(q):gold],['Sense',q.flag||'—']]
 const issue='Indications and readouts follow the selected receiver. Restore the exercise source or reset this case.'
 if(['track','arc'].includes(s.topic)&&!isNav()||['gps','wind','hold'].includes(s.topic)&&(!q.gps||s.obs)||s.topic==='ils'&&!q.loc)return ['Check CDI · '+q.signal,issue,...navStats]
 if(s.topic==='hold'){
  const target=s.alt>14000?90:60
  return [e.type+' sector'+(e.edge<=1?' · boundary nearby':''),e.type==='Direct'?'Cross the fix and follow the '+(s.turn===1?'right':'left')+' turns. The first outbound course is '+hd(e.out)+'.':e.type==='Teardrop'?'Fly to the fix. The no-wind illustration uses '+hd(e.first)+' for one minute into the holding side.':'Fly outbound parallel on the nonholding side, then return to the fix or intercept inbound.',
  ['Entry',e.type,mint],['Outbound',hd(e.first)],['Inbound goal',clock(target)],['Leg timer',clock(s.timer),gold]]
 }
 if(s.topic==='arc'){
  const diff=q.arcError,dist=s.nav1===0&&s.brg1==='nav1'?q.brg[0]?.dist??null:null
  return [Math.abs(diff)<.05?'On the arc':diff>0?'Outside the arc':'Inside the arc',
   dist===null?'SAC distance requires SAC on NAV1 and BRG1 on NAV1. The chart still shows simulated position.':'Compare the bearing with the wingtip. '+(diff>.05?'Bring the station ahead of the wingtip to close the distance.':diff<-.05?'Let the station move behind the wingtip to increase distance.':'Watch the range trend while moving to the next radial.'),
   ['BRG1 NM',dist===null?'—':fix(dist,2)],['Arc error',dist===null?'—':signed(diff,2)+' NM',gold],['Radial',q.valid?hd(q.radial):'—'],['Tangent',hd(q.desired),mint]]
 }
 if(s.topic==='wind'){
  return ['Crab '+(Math.abs(w.wca)<.05?'not needed':fix(Math.abs(w.wca))+'° '+(w.wca>0?'right':'left')),
   'Aim for '+hd(w.corrected)+' to track '+hd(q.desired)+'. '+(Math.abs(delta(w.track-q.desired))<.5?'The crosswind is balanced.':'Current drift from the desired track is '+signed(delta(w.track-q.desired),1)+'°.'),
   ['Crosswind',Math.abs(w.cross)<.05?'Calm':fix(Math.abs(w.cross))+' kt '+(w.cross>0?'R':'L'),gold],[w.head<0?'Tailwind':'Headwind',fix(Math.abs(w.head))+' kt'],['Required HDG',hd(w.corrected),cyan],['On-track GS',fix(w.onGS)+' kt',mint]]
 }
 if(s.topic==='compass')return [s.lat===0?'Equatorial dip model':s.lat>0?'Northern hemisphere':'Southern hemisphere',
  'Compare the amber compass pointer with the cyan AHRS heading. '+(s.accel?'Acceleration changes the compass indication most near east or west.':s.bank?'Compare lag and lead around north and south.':'Use a turn or acceleration to introduce dip error.'),
  ['AHRS',hd(s.hdg),cyan],['Wet compass',hd(q.magnetic),gold],['Model dip error',signed(q.compassErr,1)+'°'],['True heading',hd(s.hdg+s.variation)]]
 if(s.topic==='gps')return [g.message||(g.loi?'LOI':'Integrity available · simulated'),
  !g.fixOK?'GPS position lost, so the deviation bar is removed. '+(g.approach?'Initiate the missed approach. ':'')+'Use other navigation.'
  :g.abort?'Integrity was lost after the final approach fix. The approach mode is aborted. Fly the missed approach.'
  :g.loi?'Integrity is insufficient in this simplified model. A position is still shown. Cross-check it with other navigation.'
  :g.downgrade?'WAAS is not available but integrity is. Use LNAV minima.'
  :'A usable fix and integrity monitoring are separate. Try fewer satellites, change the geometry or remove WAAS.',
  ['Position',g.fixOK?'Available':'Lost',g.fixOK?mint:red],['Integrity',g.ok?'Available':g.fixOK?'LOI':'—',g.ok?mint:gold],['Full scale',g.flagged?'—':'±'+g.scale+' NM'],['Cross-track',q.valid?fix(Math.abs(q.right),2)+' NM':'—']]
 if(s.topic==='afcs')return [s.ap?'AP engaged':s.fd?'FD only · hand fly':'Manual flight',s.arm?'Watch '+s.arm+' in white. '+s.latMode+' is still active in green.':s.gsArm?'GS is armed. Check the localizer and watch the vertical deviation.':s.fd?'Active commands are green. '+(s.ap?'The model follows the FD when time runs.':'The bars show the command. The pilot must move the controls.'):'Choose FD for command bars or AP for coupled guidance.',
  ['Lateral',s.fd?s.latMode:'—',green],['Armed',s.arm||'—'],['Vertical',s.fd?s.vert:'—',green],['Armed',[s.alts?'ALTS':'',s.gsArm?'GS':''].join(' ').trim()||'—']]
 if(q.loc)return [!q.valid?'Localizer unavailable':!q.gsValid?'Lateral guidance only':Math.abs(s.alt-q.gp)<8?'On the 3° slope':s.alt>q.gp?'Above the slope':'Below the slope',
  !q.gsValid?'No valid glide slope. A localizer indication alone gives no descent authorization.':'The G diamond shows where the path is. Horizontal deviation is angular. Change distance and hold lateral offset constant to compare sensitivity.',
  ['Localizer',words(q),q.valid?green:gold],['GS error',q.gsValid?signed(s.alt-q.gp)+' ft':'—'],['Path altitude',q.gsValid?Math.round(q.gp)+' ft':'—'],['3° rate',q.gsValid?Math.round(-w.w[1]*ft/60*Math.tan(3*rad))+' fpm':'—',cyan]]
 if(s.topic==='track')return [q.flag&&q.flag!==(s.outbound?'FROM':'TO')?'Check station side':Math.abs(q.right)<.04?'On course':'Intercept then track',
  !q.valid?'Guidance unavailable. Check receiver and position.':'Close the course line, then lead the turn toward '+hd(w.corrected)+'. The buttons set headings instantly for comparison.',
  ['Radial',q.valid?hd(q.radial):'—'],['Line offset',fix(Math.abs(q.right),2)+' NM'],['Join HDG',hd(q.intWind.corrected),cyan],['Track HDG',hd(w.corrected),mint]]
 if(q.gps)return ['GPS · '+(s.obs?'OBS':'active leg'),'GPS uses distance-based sensitivity here. Use OBS to select a course through '+s.wpt.code+'.', ['DTK',hd(q.c)],['Track',hd(w.track)],['CDI',words(q),pink],['Scale','±'+g.scale+' NM']]
 return [!q.valid?q.why==='CONE'?'Station passage · unreliable bearing':'No course guidance':q.signal+' · '+q.flag+' · '+words(q),
  !q.valid?'The course needle is removed. Check identification, position and signal status.':s.topic==='hsi'?'Cyan is the heading bug and the bearing pointers. The magenta diamond reads '+hd(w.track)+' ground track. Compare receivers independently.':'You are on the '+hd(q.radial)+' radial. Bearing to '+q.st.code+' is '+hd(q.bearing)+'. '+(Math.abs(delta(q.c-s.hdg))>90?'The selected course points behind you. Check for reverse sensing.':'Turn only the heading and watch the fixed-card CDI.'),
  ...navStats]
}
function refresh(){
 // Message advisories and minimums follow every change.
 syncAlerts(s,clockNow());minimumsUpdate(s);noteAdjust(clockNow())
 if(s.minCue){s.minCue=false;inform(s,'MINIMUMS · “Minimums, minimums”');speak('Minimums, minimums')}
 if(trafficAlerts(s,clockNow()))speak('Traffic')
 const q=nav(s),[title,note,...stats]=assess(s,q)
 stats.push(['Ground speed (lab readout)',Math.round(q.wind.gs)+' KT'])
 $('status').textContent=title;$('note').textContent=note
 $('status').style.color=!q.valid||q.gps&&(!q.gpsStat.ok||q.gpsStat.downgrade)||q.loc&&!q.gsValid?gold:mint
 const notice=s.stop||(s.alertLife>0?s.alert:'')
 $('notice').hidden=!notice;$('notice').textContent=notice
 const statHTML=stats.map(([label,v,col])=>'<div><span>'+label+'</span><b style="color:'+(col||ink)+'">'+v+'</b></div>').join('')
 if(statHTML!==area.stats){$('stats').innerHTML=statHTML;area.stats=statHTML}
 $('run').textContent=run?'Ⅱ Pause':'▶ Run';$('elapsed').textContent=clock(s.elapsed)
 $('step').disabled=run||!!s.stop;$('run').disabled=!!s.stop;$('goLevel').disabled=s.ap
 $('goLevel').title='Set wings level and vertical speed to zero'
 softkeys(q)
 const target='Direct-To '+directTarget().code
 $('directTo').title=target;$('directTo').setAttribute('aria-label',target)
 pressed('lock',view.lock);$('monitor').setAttribute('aria-label','PFD. Heading '+hd(s.hdg)+'. '+q.signal+' course '+hd(q.c)+'. '+title+'. '+note)
 $('instrument').setAttribute('aria-label',stats.map(t=>t[0]+' '+t[1]).join(', '))
 if(s.topic==='hold'){
  $('a_timer').textContent=(s.timing?'Stop ':'Start ')+clock(s.timer)
  pressed('a_trace',view.trace)
  $('holdInfo').textContent=(view.trace?'Magenta trace shows initial entry only, independent of flight time. ':'')+'Start outbound timing at rollout or abeam the fix, whichever occurs later. The timer advances with simulation time.'
 }
 if(s.topic==='arc'){
  let bearing=atan(-s.x,-s.y)
  $('rmi').textContent=q.valid?'Station relative bearing '+hd(bearing-s.hdg)+'. Ground radius '+fix(Math.hypot(s.x,s.y),2)+' NM.':'Bearing unavailable.'
 }
 if(s.topic==='gps'){
  const a=q.gpsStat
  $('integrityText').textContent=a.flagged?'Deviation bar removed.':'Lab model: integrity needs '+a.req+' satellites here and good geometry.'
  $('forecastText').textContent=s.prediction?'Integrity '+(s.forecast==='good'?'available':'not available')+' · simulated forecast':'No prediction computed.'
 }
 if(showFD){
  for(let k of keys){
   let active=({AP:s.ap,FD:s.fd,HDG:s.latMode==='HDG',NAV:['GPS','VOR','LOC'].includes(s.latMode)||!!s.arm,APR:s.gsArm||s.vert==='GS'||s.latMode==='VAPP'||s.arm==='VAPP',VS:s.vert==='VS',FLC:s.vert==='FLC',ALT:s.vert==='ALT',GA:s.vert==='GA'})[k]
   if(active!==undefined)pressed('k'+k,s.fd&&active&&!(k==='NAV'&&(s.gsArm||s.vert==='GS'||s.arm==='VAPP')))
  }
  $('kFD').disabled=s.ap
  $('modeNote').textContent=(s.ap?'AP on':s.fd?'Hand fly':'FD off')+' · '+(s.fd?s.latMode+' / '+s.vert:'ROL and PIT on initial engagement')+(s.fd&&s.vert==='PIT'?' '+signed(s.pitchRef,1)+'°':'')+' · '+(s.topic==='afcs'?'GFC 700 exercise':'Open AFCS lesson for all references')
 }
 updateFields();draw=true
}
function showMode(k){
 mode=k
 for(let key of ['set','quiz','read'])pressed(key+'Mode',key===k)
 $('hands').hidden=k!=='set';$('read').hidden=k!=='read';$('prediction').hidden=k!=='quiz'
}
function predict(){
 const [name,setup,question,answers,correct,why]=lessons[idx][5][which]
 answered=false;$('question').textContent=question;$('answers').hidden=false;$('feedback').hidden=true
 $('answers').innerHTML=answers.map((a,j)=>'<button data-choice="'+j+'"><span>'+String.fromCharCode(65+j)+'</span>'+a+'</button>').join('')
 $('answers').onclick=e=>{
  const btn=e.target.closest('[data-choice]')
  if(!btn||answered)return
  const j=+btn.dataset.choice
  answered=true;reviewed.add(s.topic+'/'+(which+1))
  $('answers').hidden=true;$('feedback').hidden=false
  $('caseTitle').textContent=(j===correct?'Correct · ':'Review · ')+answers[correct]
  $('caseTitle').style.color=j===correct?mint:gold;$('explain').textContent=why
  $('nextCase').textContent=idx===lessons.length-1&&which===lessons[idx][5].length-1?'Review cases':'Next case →'
 }
}
function announce(){
 const lesson=s.topic+'/'+(which+1)
 if(parent!==window)parent.postMessage({navigation:lesson},location.origin==='null'?'*':location.origin)
 else try{history.replaceState(null,'','#'+lesson)}catch{}
}
function start(k,n=0,nextMode='set',notify=true){
 idx=(k+lessons.length)%lessons.length
 const l=lessons[idx]
 which=l[5][n]?n:0;s=initial(topics[idx],l[5][which][1]);run=false;showFD=s.topic==='afcs'
 view={lock:false,zoom:1,ghost:true,trace:false,traceTime:0}
 drag=null;softLevel='top'
 $('title').textContent=l[1];document.title=l[1]+' · DA40 Navigation'
 $('count').textContent='Navigation  /  '+String(idx+1).padStart(2,'0')+' of '+String(lessons.length).padStart(2,'0')
 $('index').textContent='All '+total+' cases ↗'
 $('intro').textContent=l[2];$('chapter').textContent=l[3]
 $('cases').innerHTML=l[5].map(([name],j)=>'<option value="'+j+'">'+(j+1)+' / '+l[5].length+'   ·   '+name+'</option>').join('')
 $('cases').value=which
 $('read').innerHTML='<h2>How it works</h2><p>'+l[4]+'</p><h3 id="caseTitleRead">'+l[5][which][0]+'</h3><p>'+l[5][which][5]+'</p><p class="small">'+l[3]+' [UNVERIFIED — check these pages]</p>'
 Array.from($('tabs').children).forEach((el,j)=>el.setAttribute('aria-pressed',String(j===idx)))
 const tab=$('tabs').children[idx]
 $('tabs').scrollLeft=tab.offsetLeft-$('tabs').offsetLeft-($('tabs').clientWidth-tab.clientWidth)/2
 controls();predict();showMode(nextMode);refresh()
 $('side').scrollTop=0
 if(notify)announce()
}
function route(){
 const [topic,n]=location.hash.slice(1).split('/')
 const k=Math.max(0,topics.indexOf(topic)),valid=/^[1-9]$/.test(n)&&lessons[k][5][+n-1]
 start(k,valid?+n-1:0,'set',false)
}
function dialog(title,html){
 $('modalTitle').textContent=title;$('content').innerHTML=html
 if(!$('modal').open)$('modal').showModal()
 $('modal').scrollTop=0
}
function index(){
 let html='<p>'+reviewed.size+' of '+total+' reviewed this visit. Choose a case, predict the outcome, then use Controls to test it. The link icon shares the initial setup.</p>'
 lessons.forEach(([tab,title,,,,cases],i)=>{
  html+='<h3>'+title+'</h3>'+cases.map(([name],j)=>'<button class="caseLink" data-go="'+i+'/'+j+'"><span>'+String(i+1).padStart(2,'0')+'·'+(j+1)+'</span> '+name+(reviewed.has(topics[i]+'/'+(j+1))?'<b>✓</b>':'')+'</button>').join('')
 })
 dialog('Practice by scenario',html)
}
function guide(){
 const l=lessons[idx]
 dialog('How to use the lab','<h3>'+l[1]+'</h3><p>'+l[4]+'</p><p class="small">'+l[3]+' [UNVERIFIED — check these pages]</p>'+guideText)
}
const noDME='This DA40 has no DME; the bearing window shows GPS distance to the station.'
function tune(section){
 const list=(items,selected)=>items.map(([n,v])=>'<option value="'+n+'" '+(n===selected?'selected':'')+'>'+v+'</option>').join('')
 const row=(key,id,name,items,selected)=>'<div class="radio"><select aria-label="'+name+' standby" id="'+id+'">'+list(items,selected)+'</select><button data-swap="'+key+'">⇄ Transfer</button><button data-ident="'+key+'">Identify</button></div>'
 let html='<p>Choose a standby channel and transfer it to active. Use CDI to select the receiver. The NAV frequency box shows standby on the left and active on the right.</p>'
 for(let j of [1,2]){
  let r=radio(s,j)
  html+='<h3>NAV'+j+' · '+r.freq+' '+(r.silent?'No signal':r.code)+'</h3>'+row(j,'radio'+j,'NAV'+j,catalogs,s['stby'+j])
 }
 const a=ndbs[s.adf]
 html+='<h3 id="adfSection">ADF · '+a.freq+' kHz '+(a.silent?'No signal':a.code)+'</h3>'+row('adf','radioADF','ADF',adfCatalog,s.adfStby)+
 '<p>TRN 365 is a training NDB, not a real station (there is no NDB within 90 NM of Mather).</p><p>G1000 flight manual supplement: “The ADF aural identifier must be monitored any time the ADF is used as the primary source of navigation.”</p>'
 dialog('NAV radios',html+'<p id="morse" role="status"></p><p>SAC 115.20, LIN 114.80, HNW 115.50, MOD 114.60, MYV 110.80 and ILA 114.40 are the VORs around Mather, placed from FAA data (cycle 2026-11-26). Mather is on SAC R-044 at 13.7 NM. Radials use 17° E, the declination of SAC, LIN, HNW and MOD; MYV (16° E) and ILA (18° E) read about 1° off their charted radials. Check NOTAMs and the Chart Supplement before flying with them. I-LAB 108.10 is a training ILS to a simulated runway 36 at SAC. The blank channel (113.00) demonstrates loss of signal. '+noDME+' Ident audio is synthesized. The NRST window can load a frequency into COM1 standby; the COM fields are otherwise visual references.</p>')
 for(let j of [1,2])$('radio'+j).onchange=e=>{s['stby'+j]=+e.target.value;refresh()}
 $('radioADF').onchange=e=>{s.adfStby=+e.target.value;refresh()}
 if(section==='adf')$('adfSection').scrollIntoView({block:'start'})
}
let audio
function identify(j){
 const adf=j==='adf',st=adf?ndbs[s.adf]:radio(s,j),dict={A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..'}
 const lost=adf?s.fail==='adf'||Math.hypot(s.x-st.p[0],s.y-st.p[1])>adfRange:s.fail==='nav'
 if(st.silent||lost){$('morse').textContent='No identification signal';return}
 const code=st.code.replace('-','').split('').map(l=>dict[l]).join(' ')
 $('morse').textContent=st.code+'   '+code.replaceAll(' ','   /   ')
 try{
  if(audio)audio.close()
  audio=new AudioContext()
  let t=audio.currentTime+.035
  for(let c of code){
   if(c===' '){t+=.18;continue}
   const end=t+(c==='.'?.09:.27),osc=audio.createOscillator(),gain=audio.createGain()
   osc.frequency.value=1020;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.04,t+.004)
   gain.gain.setValueAtTime(.04,end-.004);gain.gain.linearRampToValueAtTime(0,end)
   osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(end);t=end+.09
  }
 }catch{$('morse').textContent+=' · audio unavailable'}
}
function fitCanvas(id,w,h){
 const el=$(id),scale=Math.min(2,Math.max(1,devicePixelRatio))
 el.width=Math.round(w*scale);el.height=Math.round(h*scale)
 const g=el.getContext('2d');g.setTransform(scale,0,0,scale,0,0)
 return g
}
function size(){
 const glass=$('glass'),a=Math.min((glass.clientWidth-16)/720,(glass.clientHeight-14)/660)
 if(a>0){
  $('monitor').style.width=a*720+'px';$('monitor').style.height=a*660+'px'
  area.pfd=fitCanvas('monitor',720,660)
 }else area.pfd=null
 for(const [name,key] of [['map','mapArea'],['instrument','aux']]){
  const box=$(key),scale=Math.max(1,(name==='map'?400:425)/Math.max(box.clientWidth,1))
  if(!box.clientWidth||!box.clientHeight){area[name]=null;continue}
  let w=box.clientWidth*scale,h=box.clientHeight*scale
  area[name]={w,h,g:fitCanvas(name,w,h)}
 }
 draw=true
}
function render(){
 const q=nav(s)
 if(area.pfd)pfd(area.pfd,s,q)
 if(area.map){
  const {g,w,h}=area.map
  mapInfo=chart(g,s,q,w,h,view)
 }
 if(area.instrument){
  const {g,w,h}=area.instrument
  g.save();g.scale(h/170,h/170)
  // Fit the auxiliary diagram without stretching a circular instrument.
  const space=w*170/h
  if(space<414){const a=space/414;g.translate(0,85*(1-a));g.scale(a,a)}
  dial(g,s,q,Math.max(414,space),170);g.restore()
 }
 draw=false
}
function move(e){
 if(!drag)return
 const box=$('map').getBoundingClientRect()
 let [x,y]=drag.world((e.clientX-box.left)/box.width*area.map.w,(e.clientY-box.top)/box.height*area.map.h)
 s.x=clamp(x,-40,40);s.y=clamp(y,-40,40)
 if(s.topic==='hold'){s.arrival=atan(-s.x,-s.y);s.hdg=s.arrival}
 monitor(s,nav(s));refresh()
}
// Parts of the PFD that work by hand. Coordinates are those of the drawing, 720 by 660.
const grips={
 hdg:['Heading',1],bug:['Heading bug',1],course:['Course',1],sel:['Selected altitude',100,0,18000],
 alt:['Altitude',10,0,18000],tas:['Airspeed',1,65,170],vs:['Vertical speed',50,-3000,1500],bank:['Bank',1,-30,30]
}
let held=null,wheelTurn=0
const roseAt=()=>s.hsiArc?{x:360,y:555,r:235}:{x:360,y:475,r:158}
const turnAt=(x,y)=>{const c=roseAt();return atan(x-c.x,c.y-y)}
function gripAt(x,y){
 if(pfdHits.some(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h))return
 const c=roseAt(),r=Math.hypot(x-c.x,y-c.y),near=(a,tol)=>Math.abs(delta(turnAt(x,y)+s.hdg-a))<tol
 if(r<c.r+14&&r>26&&y>318){
  if(r>c.r-36&&near(s.bug,11))return 'bug'
  // GPS sets its own course unless OBS is on.
  if((s.source||s.obs)&&r<c.r-34&&near(course(s),13))return 'course'
  return s.ap?null:'hdg'
 }
 if(x>=551&&x<650&&y>=60&&y<292)return y<87||x<590&&Math.abs(y-185-(s.alt-s.sel)*.52)<15?'sel':'alt'
 if(x>=62&&x<146&&y>=87&&y<292)return 'tas'
 if(s.ap)return
 if(x>=654&&y>=87&&y<292)return 'vs'
 if(x>165&&x<520&&y>86&&y<282)return 'bank'
}
function gripText(k){
 const v=valueOfKey(k),units={sel:' FT',alt:' FT',tas:' KT',vs:' FPM'}
 return k==='bank'?'Bank '+Math.round(Math.abs(s.bank))+'°'+(s.bank?s.bank<0?' left':' right':'')+' · '+Math.round(s.vs)+' FPM':grips[k][0]+' '+(units[k]?Math.round(v)+units[k]:hd(v))
}
function setGrip(k,v){
 const [,step,min,max]=grips[k]
 v=Math.round(v/step)*step
 write(k,max===undefined?wrap(v):clamp(v,min,max))
}
function pfdPoint(e){
 const box=$('monitor').getBoundingClientRect()
 return [(e.clientX-box.left)*720/box.width,(e.clientY-box.top)*660/box.height]
}
function tip(k,e){
 $('tip').hidden=!k
 $('monitor').style.cursor=!k?'':held?'grabbing':['sel','alt','tas','vs'].includes(k)?'ns-resize':'grab'
 if(!k)return
 const box=$('glass').getBoundingClientRect()
 $('tip').textContent=gripText(k)
 $('tip').style.left=clamp(e.clientX-box.left,86,box.width-86)+'px'
 $('tip').style.top=Math.max(34,e.clientY-box.top-24)+'px'
}
function dragGrip(e){
 const [x,y]=pfdPoint(e),h=held,k=h.k
 if(['hdg','bug','course'].includes(k)){
  const a=turnAt(x,y),d=delta(a-h.a)
  h.a=a
  // The rose follows the finger, so the heading under the lubber line moves the other way.
  h.v+=k==='hdg'?-d:d
  setGrip(k,h.v)
 }
 if(k==='alt')setGrip(k,h.v+(y-h.y)/.52)
 if(k==='sel')setGrip(k,h.v-(y-h.y)*(h.y<87?100/14:1/.52))
 if(k==='tas')setGrip(k,h.v+(y-h.y)/5.2)
 if(k==='vs')setGrip(k,h.v-(y-h.y)/.045)
 // Like the stick: sideways banks, pulling down climbs.
 if(k==='bank'){setGrip('bank',h.v+(x-h.x)*.2);setGrip('vs',h.vs+(y-h.y)*12)}
 tip(k,e)
}
function advance(seconds){
 while(seconds>1e-6&&!s.stop){const dt=Math.min(.1,seconds);step(s,dt);seconds-=dt}
 if(s.stop)run=false
 draw=true
}
let last=0
function frame(now){
 requestAnimationFrame(frame)
 softTimeout();tick()
 let dt=Math.min(.16,(now-last)/1000);last=now
 if(document.hidden||$('modal').open)return
 if(run){advance(dt*Number($('speed').value));if(!run||now-lastUI>95){refresh();lastUI=now}}
 if(view.trace){view.traceTime+=dt;draw=true}
 if(draw)render()
}
function mobileMap(on){
 $('panes').classList.toggle('showMap',on);pressed('showPfd',!on);pressed('showMap',on);size()
}
function init(){
 $('tabs').innerHTML=lessons.map((l,i)=>'<button data-i="'+i+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+l[0]+'</button>').join('')
 $('tabs').onclick=e=>{const b=e.target.closest('button');if(b)start(+b.dataset.i)}
 $('prev').onclick=()=>start(idx-1);$('next').onclick=()=>start(idx+1)
 $('cases').onchange=e=>start(idx,+e.target.value,mode)
 $('retry').onclick=()=>start(idx,which,'quiz')
 $('nextCase').onclick=()=>{if(which+1<lessons[idx][5].length)start(idx,which+1,'quiz');else if(idx<lessons.length-1)start(idx+1,0,'quiz');else index()}
 for(let k of ['set','quiz','read'])$(k+'Mode').onclick=()=>{if(k==='quiz'&&!answered){run=false;refresh()}showMode(k)}
 $('keys').innerHTML=keys.map(k=>'<button id="k'+k+'" data-fd="'+k+'">'+({UP:'NOSE ↑',DN:'NOSE ↓',DISC:'AP DISC'}[k]||k)+'</button>').join('')
 $('afcs').onclick=()=>{showFD=!showFD;showMode('set');updateFD();refresh();if(showFD)$('flightKeys').scrollIntoView({block:'nearest'})}
 $('refs').onclick=$('openGuide').onclick=guide;$('index').onclick=index
 $('close').onclick=()=>$('modal').close()
 $('content').onclick=e=>{
  let d=e.target.closest('button')?.dataset;if(!d)return
  if(d.go){let [i,j]=d.go.split('/').map(Number);$('modal').close();start(i,j,'quiz')}
  if(d.swap){d.swap==='adf'?swapADF():changeRadio(s,+d.swap);monitor(s,nav(s));refresh();tune(d.swap)}
  if(d.ident)identify(d.ident==='adf'?'adf':+d.ident)
 }
 $('run').onclick=()=>{run=!run;refresh()}
 $('goLevel').onclick=()=>{s.vs=s.bank=0;refresh()}
 $('step').onclick=()=>{advance(10);refresh()}
 $('reset').onclick=()=>start(idx,which,mode)
 $('fit').onclick=()=>{view.lock=false;view.zoom=1;refresh()}
 $('plus').onclick=()=>{view.zoom=Math.min(9,view.zoom*1.4);draw=true}
 $('minus').onclick=()=>{view.zoom=Math.max(.32,view.zoom/1.4);draw=true}
 $('lock').onclick=()=>{view.lock=!view.lock;refresh()}
 $('trail').onclick=()=>{s.path=[];draw=true}
 $('showPfd').onclick=()=>mobileMap(false);$('showMap').onclick=()=>mobileMap(true)
 $('toInputs').onclick=()=>$('side').scrollIntoView({block:'start'})
 $('backPanel').onclick=()=>window.scrollTo(0,0)
 const map=$('map')
 // One finger moves the aircraft, two fingers or the wheel zoom.
 const touches=new Map(),spread=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 const zoomTo=z=>{view.zoom=clamp(z,.32,9);draw=true}
 let pinch=null
 map.onpointerdown=e=>{
  if(!mapInfo||!area.map)return
  map.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)
  if(touches.size===2){drag=view.freeze=view.freezeScale=null;pinch={d:spread(),z:view.zoom};return}
  if(touches.size>2)return
  stopMove();drag=mapInfo
  view.freeze=drag.center;view.freezeScale=drag.sc;move(e)
 }
 map.onpointermove=e=>{
  if(!touches.has(e.pointerId))return
  touches.set(e.pointerId,e)
  if(pinch&&touches.size>1)zoomTo(pinch.z*spread()/pinch.d)
  else if(!pinch)move(e)
 }
 map.onlostpointercapture=e=>{touches.delete(e.pointerId);if(!touches.size)pinch=null;drag=null;view.freeze=view.freezeScale=null;draw=true}
 map.onwheel=e=>{e.preventDefault();zoomTo(view.zoom*Math.exp(-e.deltaY*.0016))}
 // Drag the PFD itself: rose, heading bug, course arrow, tapes, vertical speed, horizon.
 const pane=$('monitor')
 pane.onpointerdown=e=>{
  const [x,y]=pfdPoint(e),k=gripAt(x,y)
  // On a phone the horizon stays free for scrolling the page.
  if(!k||k==='bank'&&e.pointerType==='touch'||e.button)return
  held={k,x,y,a:turnAt(x,y),v:valueOfKey(k),vs:s.vs}
  pane.setPointerCapture(e.pointerId);tip(k,e)
 }
 pane.onpointermove=e=>{if(held)dragGrip(e);else if(e.pointerType==='mouse')tip(gripAt(...pfdPoint(e)),e)}
 pane.onlostpointercapture=()=>{held=null;tip()}
 pane.onpointerleave=()=>{if(!held)tip()}
 pane.ontouchstart=e=>{const k=gripAt(...pfdPoint(e.touches[0]));if(k&&k!=='bank'&&e.cancelable)e.preventDefault()}
 pane.onwheel=e=>{
  const k=gripAt(...pfdPoint(e))
  if(!k||k==='bank')return
  e.preventDefault()
  wheelTurn+=Math.abs(e.deltaY)<50?e.deltaY/30:Math.sign(e.deltaY)
  const n=Math.trunc(wheelTurn)
  if(!n)return
  wheelTurn-=n
  setGrip(k,valueOfKey(k)-n*grips[k][1]);tip(k,e)
 }
 for(let k of ['tune','directTo'])$(k).onclick=()=>actionClick(k)
 softIds.forEach((id,i)=>$(id).onclick=()=>softPress(i))
 // FMS knobs and keys. Holding − or + repeats, then steps ten times faster.
 let timer=0,repeats=0
 const release=()=>{clearTimeout(timer);timer=0}
 $('fms').onpointerdown=e=>{
  const k=e.target.closest('[data-fms]')?.dataset.fms
  release();repeats=0
  if(k!=='dec'&&k!=='inc')return
  const again=()=>{fmsKey(k,++repeats>12?10:1);timer=setTimeout(again,90)}
  timer=setTimeout(again,450)
 }
 $('fms').onpointerup=$('fms').onpointercancel=$('fms').onpointerleave=release
 $('fms').onclick=e=>{
  const k=e.target.closest('[data-fms]')?.dataset.fms
  if(k&&!(repeats&&e.detail))fmsKey(k)
  repeats=0
 }
 $('monitor').onclick=e=>{
  const box=$('monitor').getBoundingClientRect()
  pfdClick((e.clientX-box.left)*720/box.width,(e.clientY-box.top)*660/box.height)
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return
  const d=b.dataset
  if(d.step)changeField(b,+d.step)
  if(d.action)actionClick(d.action)
  if(d.fd){afcs(s,d.fd);monitor(s,nav(s));refresh()}
 })
 document.addEventListener('input',e=>{if(e.target.dataset.name&&e.target.type==='range')changeField(e.target)})
 document.addEventListener('change',e=>{if(e.target.dataset.name&&e.target.type!=='range'){changeField(e.target);if(e.target.type==='number'){e.target.blur();refresh()}}})
 document.addEventListener('keydown',e=>{
  if($('modal').open||e.repeat)return
  if(e.target.type==='number'&&e.key==='Enter')e.target.blur()
  if(e.code==='Space'&&!e.target.closest('input,button,select,summary,a')){e.preventDefault();$('run').click()}
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden){run=false;refresh()}})
 window.addEventListener('hashchange',route)
 route();mobileMap(false)
 const obs=new ResizeObserver(size)
 for(let key of ['glass','mapArea','aux'])obs.observe($(key))
 document.fonts.ready.then(()=>draw=true)
 requestAnimationFrame(frame)
}
init()
