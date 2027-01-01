'use strict'
// Map exercise for the page #crosscountry: plan a leg, fly it from checkpoint to checkpoint, find your position when you
// are lost, and go to another airport. It covers the tasks VI.A, VI.C and VI.D of the FAA test standards, in the order of
// the school's stage 2 check.
//
// The area, its airports and its radio stations are invented, so that nobody uses the chart for a real flight.
// Do not replace them with real places. To change the map, edit the lists below. Nothing has to be rebuilt.
//
//   x, y      nautical miles to the right and up from the lower left corner. The top of the chart is true north
//   VAR       variation in degrees, east is positive
//   airports  rwy: the two runway numbers, side: L or R traffic for each of them, len in feet, tpa pattern altitude
//   check     the cards "In the check", like `check` in maneuvers.js
//   facts     blocks as in numbers.js: [title, [document, page], rows or steps]
//
// Order of trust: the school's procedures, its training manual, then the FAA books. Call the school only "the school".
{
const ACS='FAA test standards, private pilot (ACS-6C)',TRAINING='School training manual Rev. 10',HANDBOOK='FAA pilot handbook',AIM='FAA information manual (AIM)',RULE='14 CFR',COMMON='General training knowledge'
const W=54,H=46,VAR=13,TAS=120,FLOW=10
const airports=[
 {id:'alder',name:'Alder',x:7,y:8,elev:120,tpa:1200,rwy:[12,30],side:'LL',len:6000,tower:true},
 {id:'birch',name:'Birch',x:46,y:39,elev:310,tpa:1400,rwy:[16,34],side:'RL',len:4200},
 {id:'cedar',name:'Cedar',x:20.6,y:30.4,elev:180,tpa:1200,rwy:[9,27],side:'LL',len:2300},
 {id:'dell',name:'Dell',x:34.6,y:11.6,elev:210,tpa:1300,rwy:[17,35],side:'LR',len:3900},
 {id:'elm',name:'Elm',x:45.2,y:20,elev:1640,tpa:2700,rwy:[4,22],side:'LR',len:3400},
 {id:'fern',name:'Fern',x:13,y:42,elev:95,tpa:1100,rwy:[10,28],side:'RL',len:5000,tower:true}]
const stations=[{id:'MRA',name:'Mira',x:24.6,y:38.2},{id:'SGE',name:'Sage',x:39.6,y:5.6}]
// The checkpoints of the planned leg from Alder to Birch.
const route=[
 {name:'Alder',short:'Alder',x:7,y:8},
 {name:'Road bridge over the river',short:'Bridge',x:15,y:14.36,look:'A highway crosses the river on a bridge. A small town lies just south of it.'},
 {name:'Dam of Lake Mira',short:'Dam',x:26,y:23.1,look:'The dam closes the northwest corner of the only large lake. The power line passes close to it.'},
 {name:'Twin Forks, railway and two highways',short:'Twin Forks',x:36,y:31.05,look:'Railway and roads from all sides meet at one town.'},
 {name:'Birch airport',short:'Birch',x:46,y:39,look:'A runway that points almost north and south, with a town to the northeast.'}]
const land={
 river:[[0,27],[5,23.5],[9.5,21],[11.6,17.6],[15,14.4],[17.5,9.6],[22.5,6.6],[27,3],[30,-1]],
 streams:[[[49,24.5],[42,21.6],[36,19.4],[31.8,20]],[[25.9,23.1],[21.5,20.4],[18.6,16],[16.3,12]],[[0,44],[5,39],[3,33],[5,23.5]]],
 lakes:[[[25.9,23.2],[28.6,23.5],[31.5,21.9],[32.3,19.8],[29.5,18.5],[27.6,19.8],[25.4,20.7]],[[8.6,28.3],[10.6,29.2],[11.7,27.6],[9.8,26.2]]],
 highways:[[[-1,2],[5,6.4],[10,11.4],[15,14.4],[23,13.8],[33,15.4],[44,12.2],[55,14]],[[21,47],[27,39.5],[36,31],[37.6,23.5],[33,15.4],[31,8],[33,-1]]],
 roads:[[[11,47],[10.4,41],[17.4,32.4],[24,29],[36,31],[47,36.6],[55,40]],[[33,21.4],[37.3,22],[45,18],[55,20]]],
 rails:[[[-1,37],[8,39.6],[16.6,33.2],[26,27.8],[36,31],[43,32.2],[48.6,40],[50,47]]],
 power:[[-1,14],[13,22.4],[24.5,24.6],[39,13.4],[55,8]],
 hills:[[[40.4,33],[45,32.4],[49,34.4],[55,32],[55,10.6],[49,13.4],[44,15.4],[41.4,19],[40.2,24],[39.2,29]],[[45.6,29.6],[49,31.2],[55,28.6],[55,17],[50.4,19.6],[47.6,22.6],[44.8,26]]],
 // Town: [name, x, y, radius, place of the name]. Without a place, the name stands below.
 towns:[['Alder City',4,5.2,1.6],['Bridgeton',13.6,12.5,.8,[14.4,10.6]],['Twin Forks',36.9,30.1,1.05],['',17,32.9,.8],['Fern City',8.4,42.6,1.9,[4.2,43.4]],['Easton',48.8,41.2,1.05,[51.3,42.9]],['',31.2,12.9,.75],['Lakeside',33,22,.6,[35.3,21.1]],['',47.6,18,.5]],
 // Things that stand alone: [kind, x, y, words on the chart]
 marks:[['tower',19.4,26.4,'1,240 ft'],['oval',38.4,36.4,'race track',1],['quarry',21.6,4,'quarry'],['turbines',31,42.4,'wind turbines'],['peak',50,26,'2,840 ft']]}
const PEAK=2840
const steps={plan:'Plan the leg',fly:'From checkpoint to checkpoint',lost:'Lost',divert:'Diversion'}
const check={
 plan:{tasks:[['VI.A','Pilotage and dead reckoning']],page:'p.38 to 39',
  looks:['You prepare a navigation log and use it in flight','Headings, groundspeeds and times come from wind, airspeed and distance','You compare the planned fuel with what you really use, and correct the plan'],
  limits:[['Position','within 3 NM of the planned route'],['Checkpoints','within 5 minutes of the initial or the revised estimate'],['Altitude','±200 ft'],['Heading','±15°']]},
 fly:{tasks:[['VI.A','Pilotage and dead reckoning']],page:'p.38 to 39',
  looks:['You follow the route by landmarks on the chart','You know your position, and you give an estimate for the destination','You turn to headings with the magnetic compass','You look out for traffic and terrain while you navigate'],
  limits:[['Position','within 3 NM of the planned route'],['Checkpoints','within 5 minutes of the initial or the revised estimate'],['Altitude','±200 ft'],['Heading','±15°']]},
 lost:{tasks:[['VI.D','Lost procedures']],page:'p.40 to 41',
  looks:['You choose a good method to find your position','You keep a safe heading and climb if that is necessary','You recognise prominent landmarks','You use navigation systems or ask ATC for help'],
  limits:[['FAA','no number: the position must be right'],['School, stage 2','find your position promptly']],
  note:'The exercise accepts 3 NM. That is the limit of pilotage.'},
 divert:{tasks:[['VI.C','Diversion']],page:'p.39 to 40',
  looks:['You choose a suitable airport and route, and you turn promptly','Your estimates of heading, groundspeed, arrival time and fuel are reasonable','You get the weather and use the displays','You use all help: ATC, the G1000, the chart'],
  limits:[['Altitude','±200 ft'],['Heading','±15°'],['School, stage 2','identify the airport and enter its pattern without help']]}}
const facts={
 plan:[
  ['From the chart to the heading',[HANDBOOK,'p.16-17 to 16-21'],['True course: measure it with the plotter','Wind correction: turn into the wind. That gives the true heading','Variation: subtract east, add west. That gives the magnetic heading','Groundspeed: airspeed and wind together','Time = distance ÷ groundspeed. Fuel = time × fuel flow']],
  ['Quick sums',COMMON,[['120 knots','2 NM in one minute'],['10 gallons per hour','1 gallon in 6 minutes'],['500 feet per minute','2 minutes for 1,000 feet']]],
  ['Cruising altitude, VFR',[RULE,'91.159'],[['When','more than 3,000 ft above the ground'],['Magnetic course 0 to 179°','odd thousands + 500 ft'],['Magnetic course 180 to 359°','even thousands + 500 ft']]]],
 fly:[
  ['Good checkpoints',[HANDBOOK,'p.16-17 to 16-19'],['Large towns, lakes and rivers','Better: two things together, such as a town with an airport, or a railway that crosses a highway','Not one pond among many, and not a hamlet']],
  ['At each checkpoint',COMMON,['Look outside first, then find it on the chart','Note the time and compare it with your estimate','New groundspeed, new heading, new arrival time','Fuel: as planned?','Look ahead to the next one']]],
 lost:[
  ['The five C',COMMON,['Circle, climb, conserve, confess, comply','It is a memory aid. Some instructors use another order: ask yours','Flying the aircraft always comes first']],
  ['What helps to find you',[HANDBOOK,'p.16-34'],['Climb if you see no town. Mind traffic and clouds','Bearings from two VOR stations cross where you are','The GPS shows the position and the nearest airport','Call ATC on a frequency from the chart. A controller may give you radar vectors','It becomes dangerous: 121.5 MHz and 7700']],
  ['Help from radar',[AIM,'6-2-1'],['It is advice. You still fly the aircraft','Tell the controller about the weather around you and ahead','Without an instrument rating, do not accept a heading into clouds. Say so']]],
 divert:[
  ['Three before the turn, three after it',COMMON,[['Before','course, distance, altitude'],['Turn','look for traffic, turn, start the timer, tell ATC'],['After','arrival time, fuel, top of descent']]],
  ['In a hurry',[HANDBOOK,'p.16-34 to 16-35'],['Turn first, calculate later: a real emergency does not wait for the sums','Use a compass rose on the chart for the course','Note the time when you are on course','Choose the altitude by clouds, wind, terrain and radio reception']],
  ['Before the pattern',[TRAINING,'p.69 to 75'],[['4 A','ATIS or AWOS, altimeters, avionics, approach briefing'],['F S L C','fuel selector to the fuller tank, safety harnesses, landing light, checklist'],['First call without a tower','about 10 NM out'],['Entry','45° to the downwind at midfield, at pattern altitude 1 NM before it'],['From the other side','cross 1,000 ft above the pattern, then turn back to the 45°']]]]}

// ------------------------------------------------------------------ geometry and wind
const rad=Math.PI/180,norm=d=>((d%360)+360)%360,turnOf=(a,b)=>norm(b-a+180)-180
const deg=d=>String(Math.round(norm(d))||360).padStart(3,'0')+'°'
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y),bearing=(a,b)=>norm(Math.atan2(b.x-a.x,b.y-a.y)/rad)
const go=(p,dir,nm)=>({x:p.x+Math.sin(dir*rad)*nm,y:p.y+Math.cos(dir*rad)*nm})
function windOn(course,tas,wind){
 const a=(wind.from-course)*rad,wca=Math.asin(Math.max(-1,Math.min(1,wind.kt*Math.sin(a)/tas)))/rad
 return {wca,gs:tas*Math.cos(wca*rad)-wind.kt*Math.cos(a)}
}
// Where the aircraft is after some minutes on a true heading.
const drift=(p,heading,tas,wind,min)=>go(go(p,heading,tas*min/60),wind.from+180,wind.kt*min/60)
const ft=n=>n.toLocaleString('en-US'),nm=n=>n.toFixed(n<9.95?1:0)+' NM'
const clock=min=>{const t=Math.round(min)+600;return String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
const pick=list=>list[Math.floor(Math.random()*list.length)]
const WORDS=['north','northeast','east','southeast','south','southwest','west','northwest'],toward=d=>WORDS[Math.round(norm(d)/45)%8]
const inside=(p,ring)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [ax,ay]=ring[i],[bx,by]=ring[j];if(ay>p.y!==by>p.y&&p.x<(bx-ax)*(p.y-ay)/(by-ay)+ax)hit=!hit}return hit}
// Highest ground below a line, in feet.
function highest(a,b){
 let top=300
 for(let i=0;i<=40;i++){const p={x:a.x+(b.x-a.x)*i/40,y:a.y+(b.y-a.y)*i/40};if(inside(p,land.hills[1]))return PEAK;if(inside(p,land.hills[0]))top=2000}
 return top
}

// ------------------------------------------------------------------ drawing
const K=20,X=x=>+(x*K).toFixed(1),Y=y=>+((H-y)*K).toFixed(1),at=([x,y])=>X(x)+' '+Y(y)
// A smooth line through all points.
function curve(pts,closed){
 const n=pts.length,p=i=>closed?pts[(i+n)%n]:pts[Math.max(0,Math.min(n-1,i))]
 let d='M'+at(pts[0])
 for(let i=0;i<(closed?n:n-1);i++){
  const [a,b,c,e]=[p(i-1),p(i),p(i+1),p(i+2)]
  d+='C'+at([b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6])+' '+at([c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6])+' '+at(c)
 }
 return d+(closed?'Z':'')
}
const blob=([,x,y,r],i)=>curve([0,1,2,3,4,5,6].map(k=>{const a=k*360/7*rad,q=r*(.72+.5*Math.abs(Math.sin(i*7.3+k*2.1)));return [x+Math.cos(a)*q,y+Math.sin(a)*q]}),true)
const line=(cls,pts,closed)=>'<path class="'+cls+'" d="'+curve(pts,closed)+'"/>'
const runwayLine=(a,nm)=>{const t=a.rwy[0]*10+VAR,p=go(a,t,nm/2),q=go(a,t+180,nm/2);return 'M'+at([p.x,p.y])+'L'+at([q.x,q.y])}
// The land, once for the chart and once for the view outside.
const ground=()=>land.hills.map((h,i)=>line('hill h'+i,h,true)).join('')+land.streams.map(s=>line('stream',s)).join('')+line('river',land.river)+land.lakes.map(l=>line('lake',l,true)).join('')
 +land.towns.map((t,i)=>'<path class="town" d="'+blob(t,i)+'"/>').join('')
 +land.roads.map(r=>line('road',r)).join('')+land.highways.map(r=>line('highway',r)+line('highway mid',r)).join('')+land.rails.map(r=>line('rail',r)+line('ties',r)).join('')
 +'<path class="power" d="M'+land.power.map(at).join('L')+'"/><path class="dam" d="M'+at([25.1,22.6])+'L'+at([26.3,23.7])+'"/>'
const symbol={
 tower:'<path class="mast" d="M0 0L-5 0L0 -22L5 0ZM-5 -24a7 7 0 0 1 10 0"/>',
 oval:'<rect class="oval" x="-15" y="-8" width="30" height="16" rx="8"/>',
 quarry:'<path class="mast" d="M-10 8L8 -10M10 8L-8 -10M4 -12l8 6M-4 -12l-8 6"/>',
 turbines:'<path class="mast" d="M-12 8V-6m0 0l-7 -4m7 4l7 -4m-7 4v8M12 8V-6m0 0l-7 -4m7 4l7 -4m-7 4v8"/>',
 peak:'<circle class="dot" r="3.5"/>'}
function rose(s){
 let d=''
 for(let a=0;a<360;a+=10){const p=go(s,a+VAR,3.2),q=go(s,a+VAR,a%30?2.95:2.7);d+='M'+at([p.x,p.y])+'L'+at([q.x,q.y])}
 const north=go(s,VAR,3.2),back=go(s,VAR,2.1)
 return '<circle class="rose" cx="'+X(s.x)+'" cy="'+Y(s.y)+'" r="'+3.2*K+'"/><path class="rose" d="'+d+'M'+at([north.x,north.y])+'L'+at([back.x,back.y])+'"/>'
  +[0,90,180,270].map(a=>{const p=go(s,a+VAR,3.9);return '<text class="blue small" x="'+X(p.x)+'" y="'+Y(p.y)+'">'+(a?a/10:36)+'</text>'}).join('')
  +'<path class="vor" transform="translate('+X(s.x)+' '+Y(s.y)+')" d="M-8 0L-4 -7H4L8 0L4 7H-4Z"/><circle class="dot blue" cx="'+X(s.x)+'" cy="'+Y(s.y)+'" r="1.8"/>'
  +'<text class="blue" x="'+X(s.x)+'" y="'+(Y(s.y)+26)+'">'+s.name+' VOR</text>'
}
const label=(x,y,text,cls='')=>'<text class="'+cls+'" x="'+X(x)+'" y="'+Y(y)+'">'+text+'</text>'
function chartPicture(){
 let grid=''
 for(let x=10;x<W;x+=10)grid+='M'+at([x,0])+'V0'
 for(let y=6;y<H;y+=10)grid+='M'+at([0,y])+'H'+W*K
 return '<svg viewBox="0 0 '+W*K+' '+H*K+'" id="xcMap" tabindex="0" role="application" aria-label="Chart of the invented area"><rect class="paper" width="100%" height="100%"/><path class="grid" d="'+grid+'"/>'+ground()
  +land.marks.map(([kind,x,y])=>'<g transform="translate('+X(x)+' '+Y(y)+')">'+symbol[kind]+'</g>').join('')
  +stations.map(rose).join('')
  +airports.map(a=>(a.tower?'<circle class="classD" cx="'+X(a.x)+'" cy="'+Y(a.y)+'" r="'+4*K+'"/>':'')+'<g class="field'+(a.tower?' tower':'')+'" data-field="'+a.id+'"><circle class="hit" cx="'+X(a.x)+'" cy="'+Y(a.y)+'" r="40"/><circle class="disc" cx="'+X(a.x)+'" cy="'+Y(a.y)+'" r="13"/><path class="strip" d="'+runwayLine(a,1)+'"/></g>').join('')
  +'<g class="names">'+land.towns.filter(t=>t[0]).map(([n,x,y,r,at])=>label(...at??[x,y-r-1],n)).join('')+land.marks.map(([,x,y,t,up])=>label(x,up?y+.75:y-1.35,t,'small')).join('')+label(28.7,20.6,'Lake Mira','water')+label(5.2,20.5,'Long River','water')
  +airports.map(a=>'<text class="'+(a.tower?'blue':'pink')+'" x="'+X(a.x)+'" y="'+(Y(a.y)-22)+'"><tspan class="name">'+a.name+'</tspan></text><text class="small '+(a.tower?'blue':'pink')+'" x="'+X(a.x)+'" y="'+(Y(a.y)+(a.id==='alder'?40:30))+'">'+ft(a.elev)+' ft · '+ft(a.len)+' ft</text>').join('')
  +airports.filter(a=>a.tower).map(a=>label(a.x+(a.x<10?3.4:-4.4),a.y-(a.x<10?4:4.1),'D to 2,600','blue small')).join('')+'</g>'
  +'<g id="xcLive"></g></svg>'
}
// Straight wings and a T-tail, seen from above.
const SHAPE='M0 -14C1.7 -14 2.3 -10 2.3 -6L18 -5.4V-1.8L2.3 .6L1.1 10L6 10.8V13.6L0 14L-6 13.6V10.8L-1.1 10L-2.3 .6L-18 -1.8V-5.4L-2.3 -6C-2.3 -10 -1.7 -14 0 -14Z'
const plane=(p,heading,cls='')=>'<g class="plane '+cls+'" transform="translate('+X(p.x)+' '+Y(p.y)+') rotate('+heading.toFixed(1)+')"><g class="size"><path d="'+SHAPE+'"/></g></g>'
// The strip of 3 NM on each side of the planned line.
const strip=(a,b,w=3)=>{const d=bearing(a,b);return '<path class="strip3" d="M'+[go(a,d+90,w),go(b,d+90,w),go(b,d-90,w),go(a,d-90,w)].map(p=>at([p.x,p.y])).join('L')+'Z"/>'}
const ruler=(a,b,cls='ruler')=>'<path class="'+cls+'" d="M'+at([a.x,a.y])+'L'+at([b.x,b.y])+'"/>'
function ticks(a,b,each=5){
 const d=bearing(a,b);let s=''
 for(let n=each;n<dist(a,b);n+=each){const p=go(a,d,n),q=go(p,d+90,n%10?.5:.9),r=go(p,d-90,n%10?.5:.9);s+='M'+at([q.x,q.y])+'L'+at([r.x,r.y])}
 return '<path class="ruler thin" d="'+s+'"/>'
}
// The view outside: the same land without names, the nose of the aircraft points up.
const R=3.2,FAR=5.6
function outsidePicture(){
 let fields=''
 const tint=['#5d7548','#6d8350','#7c8a52','#8b8a57','#657c50','#56704a']
 for(let i=0;i<9;i++)for(let j=0;j<8;j++)fields+='<rect x="'+i*120+'" y="'+j*120+'" width="121" height="121" fill="'+tint[(i*5+j*3+i*j)%6]+'"/><rect x="'+(i*120+((i+j)%2?60:0))+'" y="'+(j*120+(i%3?50:0))+'" width="60" height="'+(i%2?70:50)+'" fill="'+tint[(i+j*4+2)%6]+'"/>'
 return '<svg viewBox="-100 -100 200 200" id="xcOut" role="img" aria-label="The ground that you see around the aircraft, without names"><defs><clipPath id="xcRound"><circle r="99"/></clipPath><radialGradient id="xcHaze"><stop offset=".62" stop-color="#b9c8d4" stop-opacity="0"/><stop offset="1" stop-color="#b9c8d4" stop-opacity=".92"/></radialGradient></defs><g clip-path="url(#xcRound)"><rect x="-100" y="-100" width="200" height="200" fill="#5d7548"/><g id="xcGround">'+fields+'<g>'+ground()
  +land.marks.filter(m=>m[0]!=='peak').map(([kind,x,y])=>'<g class="thing" transform="translate('+X(x)+' '+Y(y)+') scale(.55)">'+symbol[kind]+'</g>').join('')+airports.map(a=>'<path class="strip edge" d="'+runwayLine(a,a.len/6076)+'"/><path class="strip" d="'+runwayLine(a,a.len/6076)+'"/>').join('')+'</g></g><circle r="100" fill="url(#xcHaze)"/></g>'
  +'<g class="plane" transform="scale(.62)"><path d="'+SHAPE+'"/></g><circle class="rim" r="99"/></svg>'
}
const $=id=>document.getElementById(id)
function look(p,heading,radius=R){
 const s=100/(radius*K)
 $('xcGround')?.setAttribute('transform','rotate('+(-heading).toFixed(2)+') scale('+s.toFixed(3)+') translate('+(-X(p.x))+' '+(-Y(p.y))+')')
}

// ------------------------------------------------------------------ questions with number fields
// field: {name, unit, answer, off: how far off it may be, angle, options, how: the way to the answer, judge}
function questions(box,fields,done){
 box.innerHTML='<form class="xcAsk" novalidate>'+fields.map((f,i)=>'<div><label for="xcF'+i+'">'+f.name+'</label>'+(f.options?'<select id="xcF'+i+'"><option value="">Choose</option>'+f.options.map(o=>'<option value="'+o+'">'+ft(o)+'</option>').join('')+'</select>':'<input id="xcF'+i+'" inputmode="decimal" autocomplete="off">')+'<em>'+f.unit+'</em><output for="xcF'+i+'"></output></div>').join('')+'<button class="btn primary">Check</button></form>'
 box.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const marks=fields.map((f,i)=>{
   const field=$('xcF'+i),raw=field.value.trim().replace(',','.'),v=raw===''?NaN:+raw
   let good,text
   if(f.judge)[good,text]=f.judge(v)
   else{
    good=Math.abs(f.angle?turnOf(f.answer,v):v-f.answer)<=f.off
    text=f.how
   }
   const row=field.closest('div')
   row.className=good?'good':'bad'
   row.querySelector('output').innerHTML=(good?'<b>Good.</b> ':Number.isNaN(v)?'':'<b>Not quite.</b> ')+text
   field.disabled=true
   return !!good
  })
  box.querySelector('button').remove()
  done(marks)
 }
}
const row=(name,value)=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>'
const actions=(...list)=>'<p class="xcActions">'+list.filter(Boolean).map(([id,text,main])=>'<button class="btn'+(main?' primary':'')+'" id="'+id+'">'+text+'</button>').join('')+'</p>'
const say=text=>{$('xcSay').innerHTML=text}

// ------------------------------------------------------------------ plan: the plotter and the navigation log
const leg={a:{...route[0]},b:{...route[4]},wind:{from:300,kt:15},work:false}
const places=[...airports.map(a=>[a.name+' airport',a]),...route.slice(1,4).map(c=>[c.short,c])]
const named=p=>places.find(([,q])=>dist(p,q)<.35)?.[0]??'the free point'
function sums(a,b,wind,tas=TAS){
 const tc=bearing(a,b),d=dist(a,b),{wca,gs}=windOn(tc,tas,wind),min=d/gs*60
 return {tc,d,mc:norm(tc-VAR),wca,gs,th:norm(tc+wca),mh:norm(tc+wca-VAR),min,fuel:min/60*FLOW}
}
const side=w=>Math.abs(w)<.5?'none':Math.abs(Math.round(w))+'° '+(w<0?'left':'right')
const levels=mc=>mc<180?[3500,5500]:[4500,6500]
function planPage(){
 $('xcPanel').innerHTML='<p>Drag the two ends of the plotter, or choose places. Then set the wind. The log shows each step from the chart to the heading.</p>'
  +'<div class="xcPair"><label>From<select id="xcA"></select></label><label>To<select id="xcB"></select></label></div>'
  +'<div class="xcPair"><label>Wind from <output id="xcFrom"></output><input id="xcWindFrom" type="range" min="0" max="350" step="10"></label><label>Wind speed <output id="xcKt"></output><input id="xcWindKt" type="range" min="0" max="35"></label></div>'
  +'<div class="xcTabs" role="group" aria-label="Way of working"><button data-work="0">Show the log</button><button data-work="1">Work it out yourself</button></div><div id="xcLog"></div>'
 const sync=()=>{
  for(const [id,p] of [['xcA',leg.a],['xcB',leg.b]]){
   const n=places.findIndex(([,q])=>dist(p,q)<.35)
   $(id).innerHTML=(n<0?'<option value="">Free point</option>':'')+places.map(([name],i)=>'<option value="'+i+'"'+(i===n?' selected':'')+'>'+name+'</option>').join('')
  }
  $('xcWindFrom').value=leg.wind.from;$('xcWindKt').value=leg.wind.kt
  $('xcFrom').textContent=deg(leg.wind.from)+' true';$('xcKt').textContent=leg.wind.kt+' kt'
  for(const b of $('xcPanel').querySelectorAll('[data-work]'))b.setAttribute('aria-pressed',String(+b.dataset.work===+leg.work))
 }
 const draw=()=>{
  const s=sums(leg.a,leg.b,leg.wind)
  $('xcLive').innerHTML=ruler(leg.a,leg.b,'ruler halo')+ruler(leg.a,leg.b)+ticks(leg.a,leg.b)+['a','b'].map(k=>'<g class="grip" data-grip="'+k+'" transform="translate('+X(leg[k].x)+' '+Y(leg[k].y)+')"><circle class="hit" r="44"/><circle class="ring" r="15"/></g>').join('')
   +windArrow(leg.wind)
  sync()
  const short=s.d<1
  if(short){$('xcLog').innerHTML='<p class="hint">Pull the two ends apart.</p>';return}
  if(leg.work){
   $('xcLog').innerHTML='<p>'+named(leg.a)+' to '+named(leg.b)+'. The plotter reads <strong>true course '+deg(s.tc)+'</strong> and <strong>'+nm(s.d)+'</strong>. Variation '+VAR+'° east. Airspeed '+TAS+' knots true, '+FLOW+' gallons per hour.</p><div id="xcBox"></div>'
   questions($('xcBox'),[
    {name:'Magnetic course',unit:'°',answer:s.mc,off:3,angle:true,how:deg(s.tc)+' − '+VAR+'° = '+deg(s.mc)+'.'},
    {name:'Magnetic heading',unit:'°',answer:s.mh,off:4,angle:true,how:'Correct for the wind: '+side(s.wca)+'. '+deg(s.mc)+(s.wca<0?' − ':' + ')+Math.abs(Math.round(s.wca))+'° = '+deg(s.mh)+'.'},
    {name:'Groundspeed',unit:'kt',answer:s.gs,off:5,how:Math.round(s.gs)+' knots.'},
    {name:'Time',unit:'min',answer:s.min,off:1.5,how:nm(s.d)+' × 60 ÷ '+Math.round(s.gs)+' = '+s.min.toFixed(0)+' minutes.'},
    {name:'Fuel',unit:'gal',answer:s.fuel,off:.4,how:s.min.toFixed(0)+' minutes × '+FLOW+' ÷ 60 = '+s.fuel.toFixed(1)+' gallons, without climb and reserve.'}
   ],marks=>{$('xcBox').insertAdjacentHTML('beforeend','<p class="xcResult">'+marks.filter(Boolean).length+' of 5.</p>'+actions(['xcNext','Next leg',1]));$('xcNext').onclick=newLeg;$('xcNext').focus({preventScroll:true})})
   return
  }
  $('xcLog').innerHTML='<dl class="xcLog">'+row('True course <small>from the plotter</small>',deg(s.tc))+row('Variation <small>east: subtract</small>','− '+VAR+'°')+row('Magnetic course',deg(s.mc))+row('Wind correction <small>turn into the wind</small>',side(s.wca))+row('<strong>Magnetic heading</strong>','<strong>'+deg(s.mh)+'</strong>')
   +row('Distance',nm(s.d))+row('Groundspeed <small>'+TAS+' knots true airspeed</small>',Math.round(s.gs)+' kt')+row('<strong>Time</strong>','<strong>'+s.min.toFixed(0)+' min</strong>')+row('Fuel <small>at '+FLOW+' gallons per hour</small>',s.fuel.toFixed(1)+' gal')+row('Cruising altitude <small>course '+(s.mc<180?'0 to 179°: odd':'180 to 359°: even')+' + 500</small>',levels(s.mc).map(ft).join(' or ')+' ft')+'</dl><p class="hint">Airspeed, fuel flow and altitudes are examples. Take the real ones from the flight manual. The compass has its own error on the card beside it.</p>'
 }
 const newLeg=()=>{
  let a,b
  do{a=pick(places)[1];b=pick(places)[1]}while(dist(a,b)<12)
  Object.assign(leg,{a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},wind:{from:Math.floor(Math.random()*36)*10,kt:8+Math.floor(Math.random()*18)}})
  draw();$('xcF0')?.focus({preventScroll:true})
 }
 $('xcA').onchange=$('xcB').onchange=e=>{const p=places[e.target.value]?.[1];if(p){leg[e.target.id==='xcA'?'a':'b']={x:p.x,y:p.y};draw()}}
 $('xcWindFrom').oninput=e=>{leg.wind.from=+e.target.value;draw()}
 $('xcWindKt').oninput=e=>{leg.wind.kt=+e.target.value;draw()}
 for(const b of $('xcPanel').querySelectorAll('[data-work]'))b.onclick=()=>{leg.work=b.dataset.work==='1';draw()}
 now.grab=(k,p)=>{const near=places.find(([,q])=>dist(p,q)<1);leg[k]=near?{x:near[1].x,y:near[1].y}:p;draw()}
 draw()
}
const windArrow=w=>{
 if(!w.kt)return ''
 return '<g class="wind" transform="translate('+(W*K-58)+' '+(H*K-62)+')"><circle r="42"/><g transform="rotate('+(w.from+180)+')"><path d="M0 26V-26M0 -26L-9 -12M0 -26L9 -12"/></g><text y="58" class="small">'+deg(w.from)+' '+w.kt+' kt</text></g>'
}

// ------------------------------------------------------------------ fly: landmarks and time
let flight=null
function newLegFlight(){
 const forecast={from:300,kt:15},plan=sums(route[0],route[4],forecast)
 let t=0
 const eta=route.map((c,i)=>i?t+=dist(route[i-1],c)/plan.gs*60:0)
 flight={plan,forecast,wind:pick([{from:340,kt:26},{from:270,kt:26},{from:20,kt:22},{from:310,kt:30},{from:250,kt:22}]),t:0,p:{...route[0]},heading:Math.round(plan.mh),next:1,log:[],eta:[...eta],first:[...eta],last:{t:0,p:{...route[0]}},worst:0,track:[{...route[0]}],playing:false,show:false,over:false}
}
const offLine=p=>{const d=bearing(route[0],route[4]),v=dist(route[0],p),a=(bearing(route[0],p)-d)*rad;return {right:v*Math.sin(a),along:v*Math.cos(a)}}
function flyPage(){
 if(!flight)newLegFlight()
 $('xcPanel').innerHTML='<div class="xcLook"><div>'+outsidePicture()+'</div><div><dl class="xcLive" id="xcNow"></dl><p class="xcSteer" role="group" aria-label="Turn"><button data-turn="-10" aria-label="10 degrees left">−10°</button><button data-turn="-5" aria-label="5 degrees left">−5°</button><button data-turn="5" aria-label="5 degrees right">+5°</button><button data-turn="10" aria-label="10 degrees right">+10°</button></p></div></div>'
  +'<p class="xcActions"><button class="btn primary" id="xcPlay"></button><button class="btn" id="xcMark">Over the checkpoint</button><button class="btn" id="xcMinute" aria-label="Fly one minute">+1 min</button></p>'
  +'<p class="xcSay" id="xcSay" aria-live="polite"></p><div id="xcTable"></div><p class="xcMore"><label><input type="checkbox" id="xcShow"> Show my position, like the map of the G1000</label> <button class="link" id="xcAgain">New flight with another wind</button></p>'
 $('xcShow').checked=flight.show
 $('xcShow').onchange=e=>{flight.show=e.target.checked;paintFlight()}
 $('xcPlay').onclick=()=>playFlight(!flight.playing)
 $('xcMinute').onclick=()=>{playFlight(false);advance(1);paintFlight()}
 $('xcMark').onclick=mark
 $('xcAgain').onclick=()=>{newLegFlight();flyPage();$('xcPlay').focus({preventScroll:true})}
 for(const b of $('xcPanel').querySelectorAll('[data-turn]'))b.onclick=()=>{flight.heading=norm(flight.heading+ +b.dataset.turn);paintFlight()}
 if(!flight.log.length&&!flight.t)say('You are over Alder at 10:00, on the heading from your log: '+deg(flight.heading)+'. The forecast wind was '+deg(flight.forecast.from)+' at '+flight.forecast.kt+' knots, but the real wind is different. Fly, look outside, and compare with the chart. First checkpoint: '+route[1].name+'.')
 else if(flight.over)finish()
 else say('Next checkpoint: '+route[flight.next].name+'. '+route[flight.next].look)
 paintFlight()
}
function advance(min){
 const f=flight
 if(f.over)return
 f.t+=min
 f.p=drift(f.p,f.heading+VAR,TAS,f.wind,min)
 const o=offLine(f.p)
 if(o.along<dist(route[0],route[4]))f.worst=Math.max(f.worst,Math.abs(o.right))
 if(dist(f.p,f.track.at(-1))>.8)f.track.push({...f.p})
 const c=route[f.next],past=o.along-offLine(c).along
 if(past>4.5||f.p.x<0||f.p.y<0||f.p.x>W||f.p.y>H){
  f.log.push({name:c.short,eta:f.eta[f.next],missed:true})
  playFlight(false)
  if(f.next===4||f.p.x<0||f.p.y<0||f.p.x>W||f.p.y>H){f.over=true;finish();return}
  f.next++
  say('You have passed “'+c.name+'” without noting it. '+(Math.abs(o.right)>3?'You are far from the line. ':'')+'Next: '+route[f.next].name+'. '+route[f.next].look)
 }
}
function mark(){
 const f=flight
 if(f.over)return
 const c=route[f.next],d=dist(f.p,c)
 if(d>3.2){say('This is not “'+c.name+'”. '+c.look+' Planned at '+clock(f.eta[f.next])+', now it is '+clock(f.t)+'.');return}
 const min=f.t-f.last.t,gs=dist(f.last.p,f.p)/min*60,off=f.t-f.eta[f.next],o=offLine(f.p)
 f.log.push({name:c.short,eta:f.eta[f.next],time:f.t,off,right:o.right,gs})
 f.last={t:f.t,p:{...f.p}}
 const late=Math.round(off)
 let text='<strong>'+c.short+' at '+clock(f.t)+'</strong>, '+(late?Math.abs(late)+(Math.abs(late)===1?' minute ':' minutes ')+(late>0?'late':'early'):'on time')+'. You are '+(Math.abs(o.right)<.4?'on the line':Math.abs(o.right).toFixed(1)+' NM '+(o.right>0?'right':'left')+' of the line')+'. Groundspeed on this leg: '+Math.round(gs)+' knots. '
 f.next++
 playFlight(false)
 if(f.next>4){f.over=true;finish(text);return}
 let t=f.t,from=f.p
 for(let i=f.next;i<5;i++){t+=dist(from,route[i])/gs*60;f.eta[i]=t;from=route[i]}
 const n=route[f.next],{wca}=windOn(bearing(f.p,n),TAS,f.wind),want=norm(bearing(f.p,n)+wca-VAR)
 say(text+'New estimate: '+n.short+' '+clock(f.eta[f.next])+', Birch '+clock(f.eta[4])+'. Which heading now? <button class="link" id="xcHint">Show the heading</button>')
 $('xcHint').onclick=()=>{$('xcHint').outerHTML='<span>'+n.short+' lies on the magnetic course '+deg(bearing(f.p,n)-VAR)+'. The wind pushes you '+Math.abs(Math.round(wca))+'° to the '+(wca<0?'right':'left')+', so steer about <strong>'+deg(want)+'</strong>.</span>'}
 paintFlight()
}
function finish(before=''){
 const f=flight,hits=f.log.filter(l=>!l.missed),near=f.worst<=3,time=hits.length===4&&hits.every(l=>Math.abs(l.off)<=5)
 say(before+'<strong>'+(near&&time?'Within the limits.':'Not yet within the limits.')+'</strong> Farthest from the line: '+f.worst.toFixed(1)+' NM, the limit is 3. Checkpoints noted: '+hits.length+' of 4, '+(hits.length?'largest error '+Math.round(Math.max(...hits.map(l=>Math.abs(l.off))))+' minutes, the limit is 5. ':'')+'The real wind was '+deg(f.wind.from)+' at '+f.wind.kt+' knots.')
 paintFlight()
}
function playFlight(on){
 flight.playing=on&&!flight.over
 cancelAnimationFrame(now.frame)
 if(flight.playing){
  let old=performance.now()
  const tick=t=>{
   if(!flight.playing)return
   advance(Math.min(.2,(t-old)/1000)*.45);old=t
   paintFlight()
   if(flight.playing)now.frame=requestAnimationFrame(tick)
  }
  now.frame=requestAnimationFrame(tick)
 }
 if($('xcPlay'))playButton()
}
const playButton=()=>{const b=$('xcPlay'),t=flight.playing?'Pause':flight.t?'Fly on':'Fly';if(b.textContent!==t)b.textContent=t;b.disabled=$('xcMark').disabled=$('xcMinute').disabled=flight.over}
function paintFlight(){
 const f=flight
 if(!$('xcNow'))return
 const {right}=offLine(f.p)
 $('xcLive').innerHTML=strip(route[0],route[4])+ruler(route[0],route[4],'ruler halo')+ruler(route[0],route[4])+ticks(route[0],route[4])+route.map((c,i)=>i&&i<4?'<circle class="ring'+(i===f.next?' next':'')+'" cx="'+X(c.x)+'" cy="'+Y(c.y)+'" r="17"/>':'').join('')
  +(f.show||f.over?'<path class="track" d="M'+[...f.track,f.p].map(p=>at([p.x,p.y])).join('L')+'"/>'+plane(f.p,f.heading+VAR):'')
 look(f.p,f.heading+VAR)
 $('xcNow').innerHTML=row('Time',clock(f.t))+row('Heading',deg(f.heading))+row('Airspeed',TAS+' kt')+row('Next',f.over?'–':route[f.next].short+' '+clock(f.eta[f.next]))+(f.show?row('Groundspeed',Math.round(dist({x:0,y:0},drift({x:0,y:0},f.heading+VAR,TAS,f.wind,60)))+' kt')+row('Off the line',Math.abs(right).toFixed(1)+' NM '+(right>0?'right':'left')):'')
 $('xcTable').innerHTML='<table><thead><tr><th>Checkpoint</th><th>Plan</th><th>Actual</th><th>Error</th></tr></thead><tbody>'+route.slice(1).map((c,i)=>{const l=f.log[i];return '<tr'+(i+1===f.next&&!f.over?' class="now"':'')+'><td>'+c.short+'</td><td>'+clock(f.first[i+1])+(Math.round(f.eta[i+1])!==Math.round(f.first[i+1])?' → '+clock(f.eta[i+1]):'')+'</td><td>'+(l?l.missed?'missed':clock(l.time):'')+'</td><td>'+(l&&!l.missed?(Math.round(l.off)>0?'+':Math.round(l.off)<0?'−':'')+Math.abs(Math.round(l.off))+' min':'')+'</td></tr>'}).join('')+'</tbody></table>'
 playButton()
}

// ------------------------------------------------------------------ lost: find the position
let lost=null
const five=[
 ['Circle','Stay near the last place that you knew. Do not fly on into the unknown.'],
 ['Climb','You see farther, and radio, navigation and radar reach farther. Mind clouds, airspace and traffic.'],
 ['Conserve','Reduce the power and save fuel. Work out how long it lasts.'],
 ['Confess','Tell ATC that you are lost. Nobody will help you as long as nobody knows.'],
 ['Comply','Follow the instructions. Say “unable” if one of them is not safe, for example a heading into a cloud.']]
function newLost(){
 let c,heading,min,wind,p,tries=0
 do{
  c=pick([route[1],route[2],route[3],airports[2],airports[3]]);heading=Math.floor(Math.random()*36)*10;min=6+Math.floor(Math.random()*5)
  wind={from:Math.floor(Math.random()*36)*10,kt:16+Math.floor(Math.random()*12)}
  p=drift(c,heading+VAR,TAS,wind,min)
 }while(++tries<400&&(p.x<7||p.y<7||p.x>W-7||p.y>H-7||airports.some(a=>dist(a,p)<3.4)||dist(c,p)<8||seen(p,FAR)<3))
 lost={c,heading,min,wind,p,at:{...p},spin:0,did:[],aids:[],guess:null,over:false}
}
// How many different things are in view from a point.
const seen=(p,r)=>[land.river,...land.streams.slice(0,2),...land.lakes,...land.highways,...land.rails,...land.towns.map(t=>[[t[1],t[2]]]),...airports.map(a=>[[a.x,a.y]])].filter(l=>l.some(([x,y],i)=>{const q=l[i+1]??[x,y];for(let k=0;k<=5;k++)if(dist(p,{x:x+(q[0]-x)*k/5,y:y+(q[1]-y)*k/5})<r*.8)return true})).length
function lostPage(){
 if(!lost)newLost()
 const l=lost
 $('xcPanel').innerHTML='<div class="xcLook"><div>'+outsidePicture()+'</div><div><p>Haze. At '+clock(20)+' you were over <strong>'+(l.c.short??l.c.name)+'</strong>, then you flew heading <strong>'+deg(l.heading)+'</strong> for <strong>'+l.min+' minutes</strong> at '+TAS+' knots. The wind is stronger than forecast. Nothing outside looks as it should.</p></div></div>'
  +'<ol class="xcFive" aria-label="Five steps when you are lost">'+five.map(([name],i)=>'<li><button data-five="'+i+'">'+name+'</button></li>').join('')+'</ol><p class="xcSay" id="xcSay" aria-live="polite"></p>'
  +'<div class="xcAids" role="group" aria-label="Help on the chart"><button data-aid="dr">Heading and time</button>'+stations.map(s=>'<button data-aid="'+s.id+'">'+s.name+' VOR</button>').join('')+'</div>'
  +actions(['xcGuess','Check my position',1],['xcAgain','New position'])
 $('xcGuess').onclick=judgeLost
 $('xcAgain').onclick=()=>{newLost();lostPage();$('xcMap').focus({preventScroll:true})}
 for(const b of $('xcPanel').querySelectorAll('[data-five]'))b.onclick=()=>{
  const i=+b.dataset.five
  if(!l.did.includes(i))l.did.push(i)
  say('<strong>'+five[i][0]+'.</strong> '+five[i][1]+(i===3?' <q>Approach, [callsign], position uncertain, request assistance.</q> Radar sees you <strong>'+fromField(l.p)+'</strong>.':'')+(l.did.length===1&&i>1&&!l.over?' Fly the aircraft first, then talk.':''))
  paintLost()
 }
 for(const b of $('xcPanel').querySelectorAll('[data-aid]'))b.onclick=()=>{
  const k=b.dataset.aid
  l.aids=l.aids.includes(k)?l.aids.filter(x=>x!==k):[...l.aids,k]
  if(l.aids.includes(k))say(k==='dr'?'Dead reckoning: '+nm(TAS*l.min/60)+' from '+(l.c.short??l.c.name)+' on the true heading '+deg(l.heading+VAR)+'. The unknown wind makes a circle around that point.':'You are on the radial '+deg(bearing(stationOf(k),l.p)-VAR)+' of '+stationOf(k).name+'. One bearing gives a line, two give a point.')
  paintLost()
 }
 now.tap=p=>{if(!l.over){l.guess=p;paintLost()}}
 now.guess=()=>l.guess??{x:W/2,y:H/2}
 if(l.over)judgeLost()
 else say('Look at the view outside, then tap the chart where you think you are. Use the five steps and the help below.')
 paintLost()
 const spin=t=>{
  if(now.step!=='lost')return
  const dt=Math.min(.1,(t-(l.old??t))/1000);l.old=t
  if(!l.over)l.spin+=dt*(l.did.includes(0)?5:0)
  look(l.p,l.heading+VAR+l.spin,l.did.includes(1)?FAR:R)
  now.frame=requestAnimationFrame(spin)
 }
 cancelAnimationFrame(now.frame)
 if(!calm.matches)now.frame=requestAnimationFrame(spin)
}
const stationOf=id=>stations.find(s=>s.id===id)
const fromField=p=>{const a=[...airports].sort((a,b)=>dist(a,p)-dist(b,p))[0];return Math.round(dist(a,p))+' miles '+toward(bearing(a,p))+' of '+a.name}
function paintLost(){
 const l=lost,dr=go(l.c,l.heading+VAR,TAS*l.min/60)
 if(!$('xcPanel').querySelector('[data-five]'))return
 $('xcLive').innerHTML='<circle class="ring" cx="'+X(l.c.x)+'" cy="'+Y(l.c.y)+'" r="17"/>'
  +(l.aids.includes('dr')?ruler(l.c,dr,'aid')+'<circle class="aid" cx="'+X(dr.x)+'" cy="'+Y(dr.y)+'" r="'+28*l.min/60*K+'"/>':'')
  +stations.filter(s=>l.aids.includes(s.id)).map(s=>ruler(s,go(s,bearing(s,l.p),60),'aid blue')).join('')
  +(l.over?ruler(l.guess,l.p,'aid')+plane(l.p,l.heading+VAR):'')
  +(l.guess?'<g class="guess" transform="translate('+X(l.guess.x)+' '+Y(l.guess.y)+')"><path d="M-22 0H-7M7 0H22M0 -22V-7M0 7V22"/><circle r="12"/></g>':'')
 look(l.p,l.heading+VAR+l.spin,l.did.includes(1)?FAR:R)
 for(const b of $('xcPanel').querySelectorAll('[data-five]'))b.setAttribute('aria-pressed',String(l.did.includes(+b.dataset.five)))
 for(const b of $('xcPanel').querySelectorAll('[data-aid]'))b.setAttribute('aria-pressed',String(l.aids.includes(b.dataset.aid)))
 $('xcGuess').disabled=!l.guess||l.over
}
function judgeLost(){
 const l=lost
 if(!l.guess)return
 l.over=true
 const d=dist(l.guess,l.p),ok=d<=3
 say('<strong>'+(ok?'Found.':'Not there.')+'</strong> You are '+fromField(l.p)+', and your mark is '+d.toFixed(1)+' NM away. '+(ok?(l.did.includes(3)?'ATC helped you, and that is a good answer. Next time try it with the chart first. ':'')+'Now decide: go on, go back, or go to another airport.':'Compare two landmarks, not one: where do the road and the river cross, and on which side is the town? Then try a new position.')+' The wind was '+deg(l.wind.from)+' at '+l.wind.kt+' knots.')
 $('xcSay').insertAdjacentHTML('beforeend',actions(['xcGo','Divert from here',ok]))
 $('xcGo').onclick=()=>{divert=null;newDivert(l.p);location.hash='crosscountry/divert'}
 paintLost()
}

// ------------------------------------------------------------------ divert
let divert=null
const scenarios=[
 {say:'Clouds cover the hills ahead, and Birch reports a ceiling of 800 feet. We cannot continue.',no:{birch:'The ceiling there is 800 feet.',elm:'It lies in the hills, below the clouds.'}},
 {say:'Birch calls on the radio: an aircraft with a flat tyre blocks the runway, for one hour at least.',no:{birch:'The runway is blocked.'}},
 {say:'Your passenger has strong chest pain and needs a doctor.',no:{dell:'Only a small town, and nobody at the field.',elm:'A lonely field in the hills.'}},
 {say:'The headwind is stronger than forecast. You would reach Birch with less than your reserve.',no:{birch:'You would use your reserve.'},
  // Little fuel: only an airport that is clearly nearer than the destination helps.
  far:'It is as far as Birch or farther. You would use your reserve.'}]
function newDivert(from){
 const p=from?{...from}:go(go(route[0],bearing(route[0],route[4]),16+Math.random()*16),norm(bearing(route[0],route[4])+90),Math.random()*4-2)
 // Only a case that leaves an airport to go to.
 const s=pick(scenarios.filter(s=>airports.some(a=>!objection(s,a,p)&&dist(a,p)>4)))
 divert={p,now:{...p},from:!!from,s,heading:sums(route[0],route[4],{from:300,kt:15}).th,wind:{from:Math.floor(Math.random()*36)*10,kt:10+Math.floor(Math.random()*14)},low:{from:Math.floor(Math.random()*36)*10,kt:6+Math.floor(Math.random()*9)},stage:0,field:null,wrong:0,marks:{},did:[],alt:3500,plotter:false}
}
// Why an airport does not suit. Nothing means that it does.
function objection(s,a,p){
 if(s.no[a.id])return s.no[a.id]
 if(a.len<3000)return 'The runway has only '+ft(a.len)+' feet. The school asks for 3,000 at least.'
 if(s.far&&dist(a,p)>dist(airports[1],p)-2)return s.far
 return ''
}
const against=a=>objection(divert.s,a,divert.p)
const suited=()=>airports.filter(a=>!against(a)&&dist(a,divert.p)>4).sort((a,b)=>dist(a,divert.p)-dist(b,divert.p))
const rows=list=>'<dl class="xcLog">'+list.map(([n,v])=>row(n,v)).join('')+'</dl>'
function divertPage(){
 if(!divert)newDivert()
 // Whoever comes back to the page begins the open part again.
 if(!divert.stage)Object.assign(divert,{field:null,wrong:0})
 if(divert.stage===2)Object.assign(divert,{did:[],order:false})
 const d=divert,a=d.field,stageNames=['Choose','First three','Turn','Second three','Arrive']
 now.field=null
 $('xcPanel').innerHTML='<ol class="xcWay">'+stageNames.map((n,i)=>'<li'+(i===d.stage?' aria-current="step"':i<d.stage?' class="done"':'')+'>'+n+'</li>').join('')+'</ol><p class="xcPilot"><strong>Check pilot:</strong> <q>'+d.s.say+'</q></p><div id="xcPart"></div><p class="xcSay" id="xcSay" aria-live="polite"></p>'
 const part=$('xcPart'),next=(text,i=d.stage+1)=>{
  $('xcSay').insertAdjacentHTML('beforeend',actions(['xcNext',text,1]))
  $('xcNext').onclick=()=>{d.stage=i;divertPage();$('xcPart').querySelector('input,button,select')?.focus({preventScroll:true})}
  $('xcNext').focus({preventScroll:true})
 }
 if(d.stage===0){
  part.innerHTML='<p>Where do you go? Tap an airport on the chart or choose it here. On the chart, the first number is the elevation, the second one the length of the runway.</p><p class="xcAids">'+airports.map(x=>'<button data-to="'+x.id+'">'+x.name+'</button>').join('')+'</p>'
  const choose=x=>{
   if(d.stage||d.field)return
   const no=against(x),best=suited()[0]
   if(no||dist(x,d.p)<=4){d.wrong++;part.querySelector('[data-to="'+x.id+'"]').disabled=true;say('<strong>Not '+x.name+'.</strong> '+(no||'You are almost over it: too high and too close. Choose the next one.'));return}
   d.field=x
   say('<strong>'+x.name+'.</strong> '+(x===best?'The nearest airport that suits.':'It suits, but '+best.name+' is nearer: '+nm(dist(best,d.p))+' instead of '+nm(dist(x,d.p))+'.')+' It lies to the '+toward(bearing(d.p,x))+'. In a real emergency, turn there now and do the sums on the way.')
   for(const b of part.querySelectorAll('button'))b.disabled=true
   paintDivert();next('Course, distance, altitude')
  }
  for(const b of part.querySelectorAll('[data-to]'))b.onclick=()=>choose(airports.find(x=>x.id===b.dataset.to))
  now.field=id=>choose(airports.find(x=>x.id===id))
 }
 if(d.stage===1){
  const s=sums(d.p,a,d.wind),top=highest(d.p,a),need=Math.max(top+1000,a.tpa)
  part.innerHTML='<p>To '+a.name+'. Estimate first: the compass roses show magnetic directions, and the lines of the grid are 10 NM apart. <button class="link" id="xcPlot">Lay the plotter on the chart</button></p><div id="xcBox"></div>'
  $('xcPlot').onclick=()=>{d.plotter=true;$('xcPlot').outerHTML='<strong>The plotter reads true course '+deg(s.tc)+' and '+nm(s.d)+'.</strong> Variation '+VAR+'° east.';paintDivert()}
  questions($('xcBox'),[
   {name:'Magnetic course',unit:'°',answer:s.mc,off:10,angle:true,how:'True '+deg(s.tc)+' − '+VAR+'° = '+deg(s.mc)+'.'},
   {name:'Distance',unit:'NM',answer:s.d,off:Math.max(2,s.d*.12),how:nm(s.d)+'.'},
   {name:'Altitude',unit:'ft',options:[2500,3500,4500,5500,6500],judge:v=>{
    const fits=v%2000===(s.mc<180?1500:500),rule='Magnetic course '+deg(s.mc)+': '+(s.mc<180?'odd':'even')+' thousands + 500 when you are more than 3,000 feet above the ground.'
    const good=[2500,3500,4500,5500,6500].filter(h=>h>=need&&(h-Math.min(a.elev,300)<=3000||h%2000===(s.mc<180?1500:500)))
    d.alt=good.includes(v)?v:good.find(h=>h%2000===(s.mc<180?1500:500))??good[0]
    if(v<need)return [false,'Too low: the ground below the line reaches '+ft(top)+' feet. '+ft(d.alt)+' works.']
    if(v-Math.min(a.elev,300)<=3000)return [true,'Less than 3,000 feet above the ground, so the rule for cruising altitudes does not apply yet. Check clouds and airspace.']
    return [fits,rule+(fits?'':' '+ft(d.alt)+' works.')]}}
  ],marks=>{d.marks[1]=marks;d.plotter=true;say('Wind '+deg(d.wind.from)+' at '+d.wind.kt+' knots: steer '+deg(s.mh)+'.');paintDivert();next('Turn')})
 }
 if(d.stage===2){
  const s=sums(d.p,a,d.wind),acts=[['Look for traffic, then turn to '+deg(s.mh),'Set the heading bug, look left and right, turn. Aviate, navigate, communicate: the aircraft comes first.'],['Start the timer','Note the time when you are on course. Every estimate counts from here.'],['Tell ATC','<q>Approach, [callsign], diverting to '+a.name+', '+ft(d.alt)+' feet.</q> If you filed a flight plan, change it with Flight Service too.']]
  part.innerHTML='<p>Three actions. In which order?</p><p class="xcAids stack">'+[1,2,0].map(i=>'<button data-act="'+i+'">'+['Turn to '+deg(s.mh),'Start the timer','Tell ATC'][i]+'</button>').join('')+'</p>'
  for(const b of part.querySelectorAll('[data-act]'))b.onclick=()=>{
   const i=+b.dataset.act
   if(i!==d.did.length){say('First: '+['turn. The aircraft still flies the wrong way.','the timer. You need the time at the moment when you are on course.'][d.did.length]);d.order=true;return}
   d.did.push(i);b.disabled=true;b.textContent=(i+1)+'. '+b.textContent
   say(acts[i][1])
   if(!i){d.heading=s.th;paintDivert()}
   if(d.did.length===3){d.marks[2]=[!d.order];next('Time, fuel, descent')}
  }
 }
 if(d.stage===3){
  const s=sums(d.p,a,d.wind),down=d.alt-a.tpa,miles=down/500/60*s.gs,rule=down/1000*3,lo=Math.min(rule,miles)-1,hi=Math.max(rule,miles)+2
  part.innerHTML='<p>On course to '+a.name+', '+nm(s.d)+'. The G1000 shows:</p>'+rows([['Groundspeed',Math.round(s.gs)+' kt'],['Fuel flow',FLOW.toFixed(1)+' gal/h'],['Altitude',ft(d.alt)+' ft'],['Pattern altitude at '+a.name,ft(a.tpa)+' ft']])+'<div id="xcBox"></div>'
  questions($('xcBox'),[
   {name:'Time to go',unit:'min',answer:s.min,off:1.5,how:nm(s.d)+' × 60 ÷ '+Math.round(s.gs)+' = '+s.min.toFixed(0)+' minutes.'},
   {name:'Fuel',unit:'gal',answer:s.fuel,off:.4,how:s.min.toFixed(0)+' × '+FLOW+' ÷ 60 = '+s.fuel.toFixed(1)+' gallons. Compare it with the tanks, and keep your reserve.'},
   {name:'Start down before the airport',unit:'NM',judge:v=>[v>=lo&&v<=hi,ft(down)+' feet to lose. Rule of thumb, 3 NM for 1,000 feet: '+rule.toFixed(0)+' NM. At 500 feet per minute and your groundspeed: '+miles.toFixed(0)+' NM. Be level 1 NM before the downwind.']}
  ],marks=>{d.marks[3]=marks;next('Arrive')})
 }
 if(d.stage===4){
  const low=d.low,end=a.rwy.map((n,i)=>({n,i,head:Math.cos((n*10+VAR-low.from)*rad)})).sort((p,q)=>q.head-p.head)[0],left=a.side[end.i]==='L',no=String(end.n).padStart(2,'0'),t=end.n*10+VAR
  const comes=bearing(a,d.p),angle=turnOf(t,comes),same=left?angle<0:angle>0,along=Math.abs(Math.sin(angle*rad))<.3
  d.now=go(a,comes,Math.min(8,dist(a,d.p)*.6));if(!d.done)paintDivert()
  part.innerHTML='<p><strong>4 A:</strong> weather, altimeters, avionics, approach briefing. <strong>F S L C:</strong> fuel selector to the fuller tank, safety harnesses, landing light, checklist.</p>'
   +rows([['Wind at '+a.name,deg(low.from-VAR)+' at '+low.kt+' kt'],['Runway in use',no+', '+(left?'left':'right')+' traffic'],['You come from the',toward(comes)]])
   +(a.tower?'<p>'+a.name+' has a tower. When do you call?</p>':'<p>No tower. You have the airport in sight and have called on its frequency about 10 miles out. How do you enter the pattern?</p>')+'<p class="xcAids stack">'
   +(a.tower?['Before the Class D airspace, about 10 miles out','On downwind, when I see the runway']:['45° to the downwind at midfield','Cross over the field 1,000 ft above the pattern, then 45°','Straight in, because it is shorter']).map((x,i)=>'<button data-entry="'+i+'">'+x+'</button>').join('')+'</p>'
  const end2=i=>{
   const good=a.tower?i===0:along?i<2:i===(same?0:1)
   d.done=true;d.marks[4]=[good]
   for(const b of part.querySelectorAll('button')){b.disabled=true;if(+b.dataset.entry===i)b.setAttribute('aria-pressed','true')}
   const why=a.tower?'You need two-way radio contact before you enter Class D. The tower then tells you how to enter the pattern.':along?'You arrive near the extended centreline. Move to the side of the downwind and enter at 45°, or cross above the field.':same?'The downwind lies on your side, so you can enter directly.':'The downwind lies on the other side. Cross 1,000 feet above the pattern, fly out, turn back and enter at 45°.'
   const all=Object.values(d.marks).flat(),total=all.filter(Boolean).length
   say((a.tower?'':entryPicture(t,left,comes,same||along))+'<strong>'+(good?'Right.':'Not like that.')+'</strong> '+why+' <strong>'+total+' of '+all.length+' answers were good</strong>'+(d.wrong?', and '+d.wrong+(d.wrong===1?' airport':' airports')+' did not suit':'')+'.'+actions(['xcAgain','Another diversion',1]))
   $('xcAgain').onclick=()=>{divert=null;divertPage();$('xcPart').querySelector('button')?.focus({preventScroll:true})}
   d.entry=i
  }
  for(const b of part.querySelectorAll('[data-entry]'))b.onclick=()=>end2(+b.dataset.entry)
  if(d.done)end2(d.entry)
 }
 paintDivert()
}
function paintDivert(){
 const d=divert,a=d.field
 $('xcLive').innerHTML=(d.stage<2?ruler(route[0],route[4],'ruler faint'):'')+(a?(d.plotter||d.stage>1?ruler(d.p,a,'ruler halo')+ruler(d.p,a)+ticks(d.p,a):'')+'<circle class="ring next" cx="'+X(a.x)+'" cy="'+Y(a.y)+'" r="24"/>':'')+(d.stage?windArrow(d.wind):'')+plane(d.stage===4?d.now:d.p,d.stage===4?bearing(d.now,a):d.heading)
}
// The pattern from above: true north is up. t: landing direction, comes: where the aircraft comes from.
function entryPicture(t,left,comes,direct){
 const S=33,u=go({x:0,y:0},t,1),s=go({x:0,y:0},t+(left?-90:90),1),v=(a,b)=>({x:u.x*a+s.x*b,y:u.y*a+s.y*b}),P=p=>(p.x*S).toFixed(1)+' '+(-p.y*S).toFixed(1),path=l=>'M'+l.map(P).join('L')
 const you=go({x:0,y:0},comes,3.3),mid=v(0,.9),entry=v(1.15,2.05),far=v(.75,2.9)
 return '<svg class="xcEntry" viewBox="-130 -130 260 260" role="img" aria-label="The way into the pattern, seen from above"><path class="strip" d="'+path([v(-.4,0),v(.4,0)])+'"/><path class="circuit" d="'+path([v(1.1,.9),v(-1.3,.9),v(-1.3,0),v(-.4,0)])+'"/><path class="in" d="'+path(direct?[you,entry,mid]:[you,v(0,0),far,entry,mid])+'"/><circle cx="'+P(you).replace(' ','" cy="')+'" r="6"/><text x="0" y="-117">N</text></svg>'
}

// ------------------------------------------------------------------ the page
const now={step:'',frame:0,tap:null,grab:null,field:null,guess:null}
const pages={plan:planPage,fly:flyPage,lost:lostPage,divert:divertPage}
// The point of the chart below a finger or the mouse.
function spot(e){
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('xcMap').getScreenCTM().inverse())
 return {x:Math.max(.5,Math.min(W-.5,p.x/K)),y:Math.max(.5,Math.min(H-.5,H-p.y/K))}
}
let sizes=null
function open(step){
 close()
 Object.assign(now,{step,tap:null,grab:null,field:null,guess:null})
 if(!$('xcMap')){
  $('xcChart').innerHTML=chartPicture()
  const map=$('xcMap')
  let held=null
  map.addEventListener('pointerdown',e=>{
   held=e.target.closest('[data-grip]')?.dataset.grip??null
   if(held){e.preventDefault();map.setPointerCapture(e.pointerId)}
  })
  map.addEventListener('pointermove',e=>{if(held)now.grab?.(held,spot(e))})
  for(const end of ['pointerup','pointercancel'])map.addEventListener(end,()=>{held=null})
  map.addEventListener('click',e=>{
   const field=e.target.closest('[data-field]')?.dataset.field
   if(field&&now.field)now.field(field)
   else now.tap?.(spot(e))
  })
  map.addEventListener('keydown',e=>{
   const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
   if(!d||!now.tap)return
   e.preventDefault();e.stopPropagation()
   const p=now.guess();now.tap({x:Math.max(.5,Math.min(W-.5,p.x+d[0])),y:Math.max(.5,Math.min(H-.5,p.y+d[1]))})
  })
  // Words and symbols keep their size on a small screen.
  sizes=new ResizeObserver(([e])=>{if(e.contentRect.width)map.style.setProperty('--u',(W*K/e.contentRect.width).toFixed(3))})
  sizes.observe($('xcChart'))
 }
 $('xcMap').dataset.step=step
 $('xcChart').parentElement.dataset.step=step
 pages[step]()
}
function close(){cancelAnimationFrame(now.frame);if(flight)flight.playing=false;now.step=''}
window.crossCountry={steps,check,facts,open,close,
 // For the tests.
 tools:{sums,windOn,dist,bearing,drift,route,airports,stations,highest,norm,VAR,get flight(){return flight},get lost(){return lost},get divert(){return divert},advance,paintFlight,suited,against,newDivert}}
}
