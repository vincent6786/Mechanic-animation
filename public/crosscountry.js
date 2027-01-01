'use strict'
// Map exercise for the page #crosscountry: plan a leg, fly it from checkpoint to checkpoint, find your position when you
// are lost, and go to another airport. It covers the tasks VI.A, VI.C and VI.D of the FAA test standards, in the order of
// the school's stage 2 check.
//
// The chart shows the real area around Mather: north to Lincoln and McClellan, south from the practice area to Franklin,
// Rio Vista and Westover Amador. It is simplified and for training only. Nobody may navigate with it, and the page says so.
//
//   Airports, VOR stations, airspace   FAA airport data (NASR), cycle of 29 October 2026. They change: compare them with
//                                      the current Chart Supplement, then edit the lists `airports`, `stations`, `space`
//   Rivers, lakes, hills, place names  U.S. Geological Survey, free to use
//   Roads                              Natural Earth, free to use. Highway 65 and the railways: U.S. Geological Survey
//   Practice area                      its place is known, its limits are not: the circle is only approximate
//
//   geo(lat, lon)   turns latitude and longitude into x, y: nautical miles to the right and up from the lower left corner.
//                   The top of the chart is true north
//   land, space     drawn lines as SVG paths: 20 units are 1 NM, y counts down from the top. They need no change by hand
//   land.ground     highest ground in each square of 1 NM, one letter per square: 0 to 9, a to z, A to Z for 0, 100, 200 … ft
//   VAR             variation today in degrees, east is positive. `var` of a station: the variation its radials stand on
//   airports        runways: [two names, true heading of the first, length in feet, L or R traffic for each of them]
//                   tpa: published pattern altitude, or 1,000 ft above the field where none is published
//   routes          the legs to fly: start, checkpoints and destination. They lie on one line, within half a mile
//   scenarios       the cases of the diversion, with the airports that do not suit and why
//   check           the cards "In the check", like `check` in maneuvers.js
//   facts           blocks as in numbers.js: [title, [document, page], rows or steps]
//
// Order of trust: the school's procedures, its training manual, then the FAA books. Call the school only "the school".
{
const ACS='FAA test standards, private pilot (ACS-6C)',TRAINING='School training manual Rev. 10',OPERATIONS='Flight operations manual Rev. 09',HANDBOOK='FAA pilot handbook',AIM='FAA information manual (AIM)',SUPPLEMENT='FAA Chart Supplement',RULE='14 CFR',COMMON='General training knowledge'
const W=57,H=56,VAR=13,TAS=120,FLOW=10
const geo=(lat,lon)=>({x:(lon+121.9)*47.102,y:(lat-38.03)*59.938})
const airports=[
 {id:'mhr',code:'KMHR',name:'Mather',at:[38.5553,-121.2972],elev:98,tpa:1098,tower:true,radio:'120.65',weather:'118.325',runways:[['04R','22L',54,11301,'RL'],['04L','22R',54,6081,'LR']],note:'Heavy transports use the long runway: mind their wake turbulence.'},
 {id:'mcc',code:'KMCC',name:'McClellan',at:[38.6676,-121.4006],elev:77,tpa:1153,radio:'122.975',weather:'125.975',runways:[['16','34',180,10599,'RL']],note:'The Class C shelf of Sacramento lies above it, from 1,600 to 4,100 feet. Talk to approach before you enter it, or stay below.'},
 {id:'lhm',code:'KLHM',name:'Lincoln',at:[38.9092,-121.3513],elev:121,tpa:1100,radio:'123.0',weather:'124.25',runways:[['15','33',165,6001,'LL']],note:'Parachutes and powered parachutes are possible here.'},
 {id:'f72',code:'F72',name:'Franklin',at:[38.304,-121.4293],elev:23,tpa:1000,radio:'122.9',weather:'',runways:[['18','36',194,3123,'LR'],['09','27',104,3031,'RL']],note:'Do not fly over the detention facility on the east side. Students and helicopters train here.'},
 {id:'o88',code:'O88',name:'Rio Vista',at:[38.1934,-121.7036],elev:23,tpa:1023,radio:'122.725',weather:'127.075',runways:[['07','25',86,4199,'LR'],['15','33',160,2199,'LR']],note:'Runway 15/33 has only 2,199 feet: too short for the school.'},
 {id:'jaq',code:'KJAQ',name:'Westover Amador',at:[38.3768,-120.7939],elev:1693,tpa:2700,radio:'123.075',weather:'121.125',runways:[['01','19',22,3401,'LL']],note:'The field lies in the hills at 1,693 feet. Runway 19 is preferred because of the noise.'},
 {id:'riu',code:'KRIU',name:'Rancho Murieta',at:[38.4868,-121.1028],elev:144,tpa:944,radio:'122.8',weather:'',runways:[['04','22',53,3798,'RL']],note:'Power poles stand beside the runway.',drill:true},
 {id:'sac',code:'KSAC',name:'Executive',at:[38.5129,-121.4933],elev:23,tpa:1023,tower:true,radio:'119.5',weather:'118.075',runways:[['02','20',33,5503,'LL'],['12','30',133,3837,'LL']],note:'It has its own Class D airspace, which meets that of Mather in the east. Class C begins north of it.'},
 {id:'dwa',code:'KDWA',name:'Yolo County',at:[38.5794,-121.8569],elev:100,tpa:1100,radio:'123.0',weather:'125.775',runways:[['16','34',180,6000,'RL']],note:'Parachutes come down east of the field.'}
].map(a=>({...a,...geo(...a.at),len:Math.max(...a.runways.map(r=>r[3]))}))
// Other airports on the chart. They are landmarks, not part of the exercise: [name, latitude, longitude, true headings].
const fields=[['Sacramento Intl',38.6954,-121.5908,[1],true],['University',38.5315,-121.7865,[1]],['Watts-Woodland',38.6739,-121.8721,[19]],['Rio Linda',38.675,-121.4454,[1]],['Cameron Park',38.684,-120.9875,[144]],['Auburn',38.9548,-121.0817,[84]],['Placerville',38.7242,-120.7533,[62]],['Georgetown',38.9211,-120.8648,[1]],['Lodi',38.2024,-121.2691,[92,135]],['Kingdon',38.0919,-121.3583,[135]]].map(([name,lat,lon,runs,tower])=>({name,runs,tower,...geo(lat,lon)}))
const stations=[
 {id:'SAC',name:'Sacramento',mhz:'115.2',at:[38.44374,-121.55165],var:17},
 {id:'MCC',name:'McClellan',mhz:'109.2',at:[38.66739,-121.40416],var:17},
 {id:'HNW',name:'Hangtown',mhz:'115.5',at:[38.72473,-120.74926],var:17},
 {id:'LIN',name:'Linden',mhz:'114.8',at:[38.07458,-121.00386],var:17}].map(s=>({...s,...geo(...s.at)}))
// Airspace: kind A is an alert area with much training traffic.
const space=[
 {id:'suu',name:'Travis',kind:'D',from:0,to:2600,d:'M-26 755l-17 2-16 4-15 8-12 11-11 13-8 15-5 16-2 17 2 17 5 16 8 15 10 13 13 10 15 8 16 5 17 2 17-2 16-5 15-8 13-10 10-13 8-15 5-16 2-17-2-17-5-16-8-15-10-13-13-11-15-7-16-5z'},
 {id:'sac',name:'Executive',kind:'D',from:0,to:2500,d:'M393 621l17-4 12-5 10-8 13-12 9-14 5-12 4-17-1-18-2-12-7-16-10-14-9-9-15-10-12-5-17-3-17 0-9 2-12 4-17 9-11 11-5 5-8 14-5 11-2 8-1 17 0 9 3 13 7 16-15 24 61 38 14-22 10 1z'},
 {id:'smf',name:'Sacramento Intl',kind:'C',from:0,to:4100,d:'M316 292l-13-3-9-5-8-7-6-11-3-11 1-13 4-10 9-10-11 1-11 1-10 3-12 5-15 9-13 12-6 6-10 14-7 16-4 17-1 8 0 18 4 19 7 18 8 12 15 16 8 7 15 9 17 6 10 2 15 1 11 0 15-3 14-5-6-11-2-10 1-11 4-10 8-10 8-6 10-4 11-1 3-94-10-10 0 9-1 8-4 8-5 7-6 6-8 4-8 2z'},
 {id:'smf',name:'Sacramento Intl',kind:'C',from:1600,to:4100,d:'M293 522l22-1 19-3 19-6 18-6 29-16 15-11 15-13 13-14 14-17 10-16 8-18 7-18 5-19 3-19 2-19-1-20-3-21-4-19-7-18-8-18-11-19-11-15-13-15-15-13-17-13-17-10-18-8-16-6-21-5-17-3-20-1-19 1-22 3-16 4-19 6-18 8-17 10-15 11-15 13-13 14-12 16-11 16-8 18-7 18-6 18-3 20-1 19 0 19 3 20 4 19 6 18 8 18 9 17 11 16 13 15 14 13 15 12 16 11 17 9 19 7 20 6 28 4z'},
 {id:'mhr',name:'Mather',kind:'D',from:0,to:2600,d:'M697 463l-37-67-39 21-11-6-11-5-13-4-19-2-12 1-13 3-12 4-12 7-6 5-12 11-9 12-7 14-4 15-2 16 1 16 1 7 6 17 7 13 13 15 16 12 18 8 14 3 15 1 19-2 18-6 16-10 9-8 9-10 10-16 4-12 3-13 1-19z'},
 {id:'a682',name:'Alert Area A-682',kind:'A',from:0,to:6000,d:'M-272 888l1 9 0 11-2 10-3 12-4 10-6 9-6 9-8 7 67 74 413-386-32-121z'},
 {id:'a682',name:'Alert Area A-682',kind:'A',from:0,to:3000,d:'M180 653l-413 386 2 4 206-37 178-146 63-90-28-83z'}]
const PRACTICE={...geo(38.3455,-121.1225),r:6}
const routes=[
 {id:'lhm',name:'Mather to Lincoln',points:[
  {name:'Mather',short:'Mather',...geo(38.5553,-121.2972)},
  {name:'American River',short:'River',x:27.98,y:34.85,look:'The river makes wide bends through the houses. Before it, you cross US 50 and a railway, which run side by side.'},
  {name:'Interstate 80 and the rail yard',short:'Rail yard',x:27.3,y:40.6,look:'A very wide rail yard lies beside the interstate. The long runway of McClellan is about 4 miles to the left.'},
  {name:'Landfill and hotel tower',short:'Landfill',x:26.35,y:48.4,look:'The houses end. A landfill rises like a flat hill, and the hotel tower of a casino stands alone, about one and a half miles to the right.'},
  {name:'Lincoln airport',short:'Lincoln',...geo(38.9092,-121.3513),look:'Highway 65 makes a curve around the field. The town lies to the east.'}]},
 {id:'o88',name:'Practice area to Rio Vista',points:[
  {name:'the cooling towers',short:'Towers',...geo(38.3455,-121.1225)},
  {name:'Highway 99 north of Galt',short:'Highway 99',x:27.5,y:15.87,look:'A highway with four lanes and a railway run side by side. The town of Galt lies 2 to 3 miles to the left.'},
  {name:'Interstate 5 and the two rivers',short:'I-5',x:21.2,y:13.77,look:'The interstate and a railway run side by side, and two rivers meet just to the left. Look ahead: your line runs between the TV masts, which are more than 2,000 feet high. Stay well above them.'},
  {name:'Sacramento River',short:'River',x:16.1,y:12.07,look:'The large river turns from west to south. It has a road on its bank.'},
  {name:'Rio Vista airport',short:'Rio Vista',...geo(38.1934,-121.7036),look:'A wide ship channel passes just before the field and joins the river farther south, beside the town. Wind turbines stand in the hills behind.'}]},
 {id:'f72',name:'Practice area to Franklin',points:[
  {name:'the cooling towers',short:'Towers',...geo(38.3455,-121.1225)},
  {name:'Folsom South Canal',short:'Canal',x:33.5,y:18.37,look:'A canal with smooth curves, made by people: it looks different from the winding creeks. A road and a railway are close.'},
  {name:'Highway 99 and the railway',short:'Highway 99',x:27.1,y:17.27,look:'A highway with four lanes, and the railway just behind it.'},
  {name:'Cosumnes River',short:'River',x:24.7,y:16.86,look:'A river in many small bends, with trees on both sides.'},
  {name:'Franklin Field',short:'Franklin',...geo(38.304,-121.4293),look:'Two short runways in different directions. A railway and Interstate 5 pass just behind the field.'}]},
 {id:'jaq',name:'Practice area to Westover Amador',points:[
  {name:'the cooling towers',short:'Towers',...geo(38.3455,-121.1225)},
  {name:'Ione',short:'Ione',x:45.5,y:20,look:'A small town where the first hills begin. Two highways meet there.'},
  {name:'Westover Amador airport',short:'Amador',...geo(38.3768,-120.7939),look:'One runway on a ridge just behind highway 49, between Sutter Creek in the north and Jackson in the south.'}]}]
const land={
 // Towns: [name, latitude, longitude, radius in NM, place of the name]. Radius 0: the built-up area is in `cities`.
 towns:[['Sacramento',38.585,-121.47,0],['Roseville',38.7521,-121.288,0],['Folsom',38.678,-121.1761,0],['Elk Grove',38.4088,-121.3716,0],['Woodland',38.6785,-121.7733,0],['Davis',38.5449,-121.7405,0],['Lodi',38.1302,-121.2724,0],['Lincoln',38.8916,-121.293,.9],['Galt',38.2546,-121.2999,.95],['Ione',38.3527,-120.9327,.5],['Jackson',38.3488,-120.7741,.6],['',38.393,-120.8024,.5],['Rio Vista',38.1558,-121.6913,.6],['Walnut Grove',38.2421,-121.5116,.3],['Auburn',38.91,-121.077,1.3],['Placerville',38.7296,-120.7985,1],['Dixon',38.4455,-121.8233,.8],['',38.5019,-121.0947,.6],['',38.6857,-121.0822,1],['',38.6688,-120.9872,.9],['',38.8213,-121.193,.7],['',38.4819,-120.8447,.35],['',38.1916,-120.8291,.4],['',38.1619,-121.6116,.3]].map(([n,lat,lon,r,tag])=>{const p=geo(lat,lon);return [n,p.x,p.y,r,tag]}),
 // Things that stand alone: [kind, latitude, longitude, words on the chart, top in feet]
 marks:[['cooling',38.3455,-121.1225,'cooling towers',590],['mast',38.2397,-121.5017,'',2050],['mast',38.265,-121.4911,'',2000],['mast',38.2717,-121.5061,'',2000],['turbines',38.13,-121.8,'wind turbines',600],['dam',38.7077,-121.1566,'Folsom Dam'],['dam',38.225,-121.022,'Camanche Dam'],['mound',38.8355,-121.3455,'landfill'],['hotel',38.8405,-121.3115,'']].map(([kind,lat,lon,text,top])=>({kind,text,top,...geo(lat,lon)})),
 hills:[
  ['500','M1030 1132l-14-18-17-13-5-11-7-29 4-12 0-16-11-28 0-20-3-4-8-4-4-8-3-44 15-16 2-20-4-16 2-16-21-20 3-32 6-16-2-4-16-8-6-8-8-20 6-20-14-10-12-14-9-24 0-12-20-13-11-19-10-40 6-16 7-12-6-20 5-12-1-4-21-9-13-15-16-12-14-51-1-4-13-4-4-4-2-16-3-7-16 1-6-2-19-24-5-16 8-20 2-64 4-10 11-10-5-3-12 2-8-7 2-38-12 2-13 12-4-2-2-26-16-7-4-5 7-16-3-28-13-4-9-9-19-6-7 1-9 6-6-1-4-15 4-8 28-22 22-5 3-9-5-12-3-20-7-12-13-14-41-17-3-5 0-10 538 0 0 1144zM931 833l25 4-1 8-8 7-25-3-2-8 5-6z'],
  ['1000','M1058 1129l-30-28-4-28 1-16-11-24 0-12 2-4 6 1 13 21 6 5 16 1 9-3 2-21-8-24-1-20 10-24 6-7 14-1 15-22 9 1 23 13-2-12 12-8 3-12-10-16-4-16-3-1-16 1-3 4 2 12-3 8-18 9-25-4-9-17-19-7-7-21 5-8 5-24 10-16-17-16-11-32-38-8-8-8 6-16 14-16 1-8-4-10-18-6 0-8 12-20 14-12-3-16 6-24-2-8-6-3-22 6-9-11 1-16-9-28 5-24 11-20-11-12-16-3-7-4-1-16 11-16-8-20-5-7-12 7-6-2-4-6 4-16-7-1-8 25-14 24-12 8-10-1-12-23 1-4 5-3 2-5-4-16 0-16-14-2-12-6-10 9-12-4-3-5-3-28-13-13-5-11 8-29 16-10 2-5 1-24-5-16 5-11 6-1 10 6 28 1 19 10-3-9-11-16-2-8 22-42 6 0 22 11 16 16 13-7 12-1 1-5-16-20-16-7-24-21-11-2-12 8-13-1-4 3 2 12-6 20 2 20-3 7-16 1-16-7-31 1-12-6-3-4 5-20 0-24 4-4 12-3 4-5-4-40 5-16-2-16-12 24-2 16-11 17-9 2-25-13-5-6-1-8 12-12 1-8-22-16-20-21-10-31 0-20-1-4-9-6 464 0 0 1144-94 0z'],
  ['2000','M1151 404l-16-9-19 8-15 1-4-2 7-7 28-10 9-15 0-4-3-1-19 5-12-7-13 0-34 18-13 3-4-14 4-22 24-38-2-5-22-1-12-10 0-4 9-8 0-4-8-8 0-12 21-11 13-13 24-3 6-5-33-20-8-16 7-16-9-6-8 6 0 24-5 14-9 3-10-1-5-4-10-36-10-16-14-12-5-16-12-11-14-37-27-35-2-17 2-6 47-1 25-9 18-12-3-8 0-6 137 0zM1145 409l7-1 0 306-5-5 1-16-21-8-8-24 1-8 16-24-15-8-2-4 2-12 14-16-1-4-35-24-22-40-1-8 12-12 1-15 6-8 2-15 11-13-3-12 2-7zM1113 956l10 0 18 22 6 11-2 7-15-3-17-17-4-11zM1101 991l9 3 12 23 3 24-2 2-19-9-16-21 0-12z']],
 cities:'M154 354l-13 22-28 7-31-5-22-11 0-40 6 1 5-14 5 1 5 12 31-14 11 1 19 33zM119 539l-31-19 3-33 21-12 25-2 24 9 14 18-18 35zM565 1053l-26-14-18-31 0-42 76 2 18 12-8 19-9 40-4 7zM447 1113l21-14 5-10 15-5 44 5 18 8 12 2 20-21 1-5 12 10 24 49-170 0zM671 285l7 2 0 27 21 26 20 0 3 11-3 43-16 7-46 6-21 13 0 14-32 13-42 40 0 13-17-1-3 1 0 14-21 0-13 24-13 14-16 1 21 134-11 9-11 0-62-19-14 0-7 10-16-10-1-13 17-31-6-19-13-5-33-2-30-12-23-15 2-21 8-14 22-18-4-9-28-4-13-25-8-2 13-75 8-18 11 0 0-14 10 0 12-17 24-12 6-11 19 4 34 22 20 1 18-24 9-36 13-29 34-4-13-39 2-15 63-26 27-22 15-2 21 11 4 11 27 15-13 39 3 14 10 27z',
 lakes:[
  ['Folsom Lake','M686 285l2-5 16-10 1-2 1 2 1-1 3 0 2-3-5-3 3-4-1-8 1-11 2 1 2 6 3 0 2-4 4-1 1-4 2 4 1-2-2-3 1-2-1-2-2 2 0-5 3 1 3-2-3-6 1-2 2-1 1 2 3-4 1 2 3 0 0-2 4 0 0-3 5-4-1-5 3-6-1-6 2-1 1-4-3-7-2-1-1-3 2-6 7-3 3 3 3-1 2 5 6-1-1-6-5-7 2-4-4-5 6 3 6-3 7-8 6-1 8-3 1-5-4-11 8-7 0-3-2-6 3 6-1 3-6 7 3 16-2 2 1 1-3 0-9 2-8 8-6 3-2 7 4 1 0 2 2-1 2 1-3 9 1 2-5 2 2 4-4-3-2 1 1 1-6 0 0 2 3 0-2 3 2 2-2 3 1 2-1 0-1 5-2 0-2 4 2 6 4 3-4 0-2 3-3 2-2 5 3 2-4 0-3 4 1 1-2 1 2 2-4 1 0 4 1 1 3 0-2 2 2 4-4-2-1 10-1 2-3-1-2 1 4 4-2 9 2 1 2-5 2 0 0-2 1 0-1-3 4 4 3 10 1-1 0-4 4 4 2-1 0-3 3 2 0-3-3 0 1-3 2 1 1-2 0-4-2 0 1-2-1-3 1-1-1-3 5 10 0-5 8 4 2-5 2 1 2-4 0-9 1 4 3-3 4 1 3 3 3-12 3-2 0-2 2 1 0-3 2 2 3-2 2-3 1 3 12-1 1 2 5 0 5-4 6 0 1 1 1 9-1-8-4-2-9 5-9-2-4 1-2 2-2-1-4 0-5 6-1 11 7 4 0 2-4-3-5 3-1-4-6 3-3-2-4 5 2 4 2-1 1 1-1 2 2 2-2 1 2 3-2 2 0 11-2-2 0-12-3-4-4-2-2 2 0 4-2 1-4-2-1 6 5 1-3 4-3-3-4 1 0 5-2-4-4 1-2 3 0 3-2 0 1 7 3 2-1 3 3 2 1 3 2 0 1 4-4-4-2 1-5-2-3 4 0 2 2 0-3 5-1 4-13 7-3-3-4 6-3-4-5 0-7-6 1-2-12-7-9-1-1-11 3 0 1-2-3 0z'],
  ['Camanche Reservoir','M825 891l3-7 3-2 3 1 1-2 1 1 3-2-1-3 5-5 3-8 2 1 3-1 1 3 1-4 1 5 3-4-1 3 1 1-2 1 2 2 0 2 2 1 3 0 0-2-2 0 0-2 1 1 4-4 3 0-1-2 3 1 2-2-3-4-2 1-5-4 5 0 3-1 2-7 1 6 4 0-2 2 1 2 3 1-6 4 7 9-1 2-4 0 3 5 2 0 1-6 2-1 2 1-2 6 1 2 6-3 4-4-1 3 3 1 0-3 2-2 2 0 1 4 4 1 1-7 2 4 9 0 0 6 2-2 3 1 4-2-1-2 2-1 0-3-1-2 3 1 3-5 0 7 2 0-5 5 8 1 3-4 1 3 4-1-3 3 1 4 3 0 0 3 4-2 3-3-1-2 2 1 3-2 0-2 3-2-2-5 2 0 0-4 4 1 2-2 5-4 12-3 3-8 1-2-4 10-12 3-6 7-4-1 0 9-4 7 1 1 3-1 2 1-3-1-3 2-1-3-3 0-1 7-2 1 1 2 2-1 1 3-5-3-3 3-2-3-3 2-4-2-1 2-1-6-6-4-3 3-7-1-1 3-5 0-2 2 0 1-4 1-1 3 4-2 0 3 6 0 1 5 6 0-4 1 2 2 0 6-2-1-3-7-2 0 1-2-3-1-1 2 2 3-2 2-3-2-1-4-3 0-3-2-2 0-1 4-4-3-3 5-6 0-2 2-2-5-3 3-2-2-2 4-2-1-1 4-15-4-8 2-9-5-8 1-4-4 1-3-2-1 2-3z'],
  ['New Hogan Lake','M1023 968l1-3 1 3 3-1 0-2-2 1-2-5 2 2 2-1-3-3 0-1 2 0-2-5 2 0-3-4 0-1 2 0 1-2 2 4 3 2 1 7 2 3 3 0 2-2-1-4 1-3-2-5 1-2 3 5 2 0-1-11 7 7 0-3 2 1 4-2 0-1 3 1-1-5 3 3 1-4 2 0 0-8 1 7 3 0 0 2 2-1 4 2 4-1 0-4-3-6 2-3 3 0-3-5 2-2-2-1 4-1-1 4 3 3 5-1 0-2 2 0-1-5 4 5 6-2 3 3 4-2-4 2-4-1-5 3 0 4-6-2-2 2-1 2-1 0 0 1 2 1-2 3 4 1 0 2-3 0-1 1 5 6-3 0-6-4-4 2-5-1-2 2-1 9-2-4-5 0 1 3-4 4 1-3-2-3-1 1 0 2-3 1 0-2-2 1 1 3 4 0-3 1-1 5 2 2 3-1-3 8-3-1-2 2 1 1-1 5-4-6-2 0 0 3 2 1 1 5 5 5-2 2 1 3-3 0 4 4-2-1 0 4-2-2-1 3 7 16-2 3 0-4-3-2 1-1-4-6-2 1-2-7-3 2 2 3-2 3 2 4-1 5 2 3-2 0 0-2-3 1 2-4-1-2 1-3-3-4 2-1-1-7-1-2-2 0 1 6-3 3 2-5-2-3 2-2-1-2 1 0 0-3-1-4-4-2 0-6-1 5-3-1 1-9z'],
  ['Sherman Lake','M64 1105l5 0-3-3 2-4-1 3 3 3 1-2 1 1 4-1 0-1 3 0-2-4 4 4 0-4-4-7 3 4 3 1 0-3 2 2-2 1 1 4 2-2 1 0 0-4 1 2 2 1 1-4 8 0 3-2 5 0 2-1 0-5 1 10-4 5 2 9 8 5 4 4 7-1 3 3-4-2 0 2-10 3-8 2-2-1-2 1 1-6-2-1 0 4-1 1 1-2-3 0 0-4-6-3 1 3 4 2-1 4-2-1 0 4-2-4 0 2-10-1 1-2-2-2 0-6-1 0 0 6-3-2-2 2 1-3-2 0-1-4 1-1-1-2-3 2 0 3-2 0-3-2z'],
  ['Pardee Reservoir','M971 810l2 1 1-3 8 10 1-4 1 0 3 5 4-1-3 4 3 4-1 1 3 4 0-2 6 5 2-2 0-4 4 3 3-1 1 2-4 5 0 3-3-2-2 3 4 2-2 5 5 8 2-1 0 7 1 2 2 0-2 2 5 5-1 3-1-3-4 1 0-3-2-2-2 0-2-5-2 1 1 6-1 0-3-6-2-7-3-2-6-7-3-14-5-2-1-2-2-2 2-10-4-3-2 1z'],
  ['Lake Natoma','M640 392l5-6 2-1-1 3 3 0 8-3 7-4 4-24-1-11 23-13 1-18 2-4 4 0 1-2 0 2-4 1-2 3-2 18-10 9-10 6 1 9-4 18 4 3-4 0 0 4-14 9-1 2 0-2-3 0-6 2-1 3z'],
  ['Lake Amador','M952 791l6-4 0-6 2-1 1 3 1-2 2 0 1-8 2 6-3 4 2 3 1 0 0-4 1-2 1 1 3-1-2 1-1 3 4-1 6 2 0 2-4-2-3 0-4 4 0 3 2 1-1 0-4-3-2 0 3 5-3 0 0 3 4 3-3-1-1 2 0-3-2 0 0-3-2-4-1 0 0 2-2-1 0 2-1-1-1 2 0-3z'],
  ['Stone Lake','M369 730l4 20 2 0 0-7 2-1 2-8 6-8 2-9 1 3 4-1 2 2-3-1-3 1-2 6-5 7-1 7 5 3-7 2 0 15-4 0 2 8 4 2-3 1-2-1z'],
  ['North Fork Lake','M824 33l5-6 7-1 4-4 6 1 5-7 6-1 2-4 7-4 3 2-4-1-4 3-3 5-6 1-5 8-7-2-3 4-5 1-7 6z'],
  ['','M216 782l0-2 2-1-3-1 2-3 2 5 0 19-2 6 3 7-1 3 2 1 0 7-6 14 0 14-8 13-2 2-1 2-4-4 3 0-2-1 0-13-4-4 1-6-4-17 2-7 0-24 6 4-4 2 3 2 1 0-2 2 3 1 1-1-2-4 3-1-2-1 3-3-1-2 3-2-2-1-1-3 1-6 2 0 1-2 0-4 2 7-2 1 2 2-1 3 1 2-1 0 1 5 0 12 0-8 0-5 1 1 2-2 1-5-4-3zM233 752l3-5-11 61-4 4-1-9 0-26 3-1 1-4 1 4 1-5 2 0-2-5 2-5 1 9 2-7-1-7-5-2 4 0 1-1 3-6zM217 864l6-11 5 0-1 10-2 1 0-2-2-1-3 4 0 6-1-1-1 2-1 0zM799 591l5 1-3 2-7 1 2 2-3 1-1 2 3 2-5 0-1 6-2-6 1-3 3-2-2-5 1 1zM758 754l-2 2 2 1 0 2-2-1-4-5 0-2 2-1 0 1 3-2 1-3 1 2 4-4 4 1-4 2-3 5 4 2-2 0 0 3zM198 851l2 8-2 3-4 1-1-3 1-11z'],
  ['wide rivers','M1028 808l3-2 5 4 4 1 3-2 2 2-7 4-2-1-2-2-6-1zM1009 831l7-10-1-3 2-4 4 0 1-3 3 3 4 0-3 6-4-1-1-2-2 3-1 7-6 3-1 2zM385 1118l0-4 2-1 4 2-2 3 6 1 1 4-4 2zM1 1095l6-3 12-4 10-7 3-4 2-7 16-5 6 4 4 1 3-1 7 4 5 0 14 7 7-1 15-8 2-3 38-24 25-23 8-11 6-10 8-30 11-18 16-21 2 1 0 5-4 6 2 2-8 5-3 12-6 6-7 22-1 11-13 26-5 7-2 0-1-3-24 23 7 3 11-3 1 3-11 2-7-1-5-3-17 12-7 3-9 7-10 6-5 5-4 1-3 3-17-4-5-3-15-5-1 1 4 7 1 17 3 6 4 2 0 5 3 4 6 5 5 1 7-2 27-4 8-3 15 1 13-4 17-12 17-6 12-14 6-12-5-18 9-11 9-5 6 0 7 2 7 3 3 3 6 2 2-3 1-6 3-5 11-3 4-4 3 1 4-2 5 3 6 0 3 3 12 1 8 5 2 3-3 4 2 3 0 5 3 1-2 6 15 12 1 4-3 7 19-10 4 2 1 3-1 10 16 2 2 2 11-1 3 5-2 3-3 0 3 3-1 3-5-2-1-6-5-5-11 1 1 2-2 3 2 1-3 6 2 4-1 3 4 5-2 6-1 1-5-12 2-4-9-7-1-11-7-3-9 1-4-2-3-3-2-8-7-4-6 2 0 7-3 4 1 18-2 3 0 9-3 4 3 0 0 2-2 1-1-1-11 5-7 7-3 0-6-10-8-8-1-4-3-1-2-3-4-1-2-4 4-2-1-3 3-3 2 2-2 3 5-1-2-4 5-8 7 3 8-4 0-2 3-2 2 1 5-2 7 3 4-4-1-2 3-6 6-3-4-6-2-16-2-2-22-8-11 2-2-2-2 3-3 0 0 10-3 3-9 3-9 1-13-11-9 1-3 2-4 5 0 7 2 14-2 10 4 1 0 2-8 2-7 6-5 11-9 9-5 2-10 1-5 9 16 6 3-5 7-3 5 2 1 3 4 3-40 0-1-1 0 1-85 0-5-5-7 1-3-3-1 1-6-1-9-5-4 1-6-2 1-2 11-2 7 7 6-2-7-11-2-13-6-11 3-2-5 0 1 6-2 3-4 0 2 4-3 5-4 0-6 4-4 0-4 4 4 3 0 3-6-2-3-6-12 1-3-1-2 2-7-1-1-2 0-10zM232 1097l-3-4 2-2 6-1-1-2 2-1 4 1-1 3 3 1 3 1 1-3 2 1 0 3-1 1 2 3-2 2-7-2-4 3zM221 901l8 4 2 8 0 11-3 4-2-1 1-7-1-8-7-10zM210 878l-6-4 1-2 3 1 3 3 1-3 2 0 1 4-2 5-2 0zM177 1056l-2-2 3-7 1-11 2-1 1 2 0 11-3 7zM168 812l4-1 1 3 5 4 1 5-2 0-5-7-4-2z']],
 rivers:[
  ['Sacramento River','M253 217l5-2 4 0 17 7 7 10 4 13-2 9-8 19-4 24-24 25-2 9 4 13 20 19 14 21 7 2 10-8 7 3 4 7 4 35 10 15 6 1 8-7 15 0 7 4 5 13 0 5-4 10-10 13 5 11 4 16-6 9-10 5-2 3 0 2 5 7 1 3-5 3-9 0-13 5-4 8-2 10 16 26 9 3 18 0 6 2 2 3 3 20-1 14-3 4-8 3-14 1-3 4 17 33 0 19-9 10-1 3 4 11-1 8-14 15-20 6-2 2-14 18-2 15 2 7 10 16 12 14 35 33 3 5 1 6-7 9-14 1-18-4-5 3-2 4 3 12-2 30-2 5-4 4-16 8-16 23-6 4-11 1-9-3-9-8-16-1-14-5-17 26-7 29-9 16-32 31-58 38-7 1-29-6'],
  ['American River','M699 309l-2 2-3 0-2 4-2 18-22 15 2 5 0 8-4 10-1 12-6 4-10 2-8 6-1-2-14 4-6 0-13-7-6 1-14 11-7 10-3 0-2-3 1-7-1-2-6 1-7 6-2 4-1 3 3 6-3 5-9 9-11 1-3 3-1 5 1 5 4 5-1 7-3 3-10-2-5 2-6 7-3 2-17 4-11 0-12 6-3 2-13 1-5-3-2-7 1-11 2-2-2-5-8 0-2 2-7-1-10-10-14 3-7-5-7-9-6-3-16 2-4 5'],
  ['Feather River','M255 204l8 11'],
  ['San Joaquin River','M411 1132l-6-7-28-21-8-10-6-2-39-7-2-4 2-5-2-4-14-11 0-13-5-9-27-8-18 4-3 5 0 6-7 5-7-1-15-9-6 0-7 3-5 4-2 7 2 15-2 14-9 7-7 11-11 7-11 3-13 12-9 2-14 0-12 6M97 1132l-3-1-9 1-6-1-15-11-12-38'],
  ['Mokelumne River','M1152 762l-5 4-5 7-23 5-3 2-5 1-10 6-6 0-13 13-4 11-3-2-8-1-10 3-8-1-8 2-5 0-6-3-2 7-6-1-4 2-3 8-11 10M989 846l-2 4-3 8-14 5-5 6-4-2-1 9-3 5-4 2-3 6M936 887l-7-5M928 881l-8 2M829 886l-11-2-6 7-5 0-9 5-2-1-6 10-8 4-7 1 0-3-4 1-2-2-2 2-6 2-13 15-5 2-3-3-9 8-3-2-3 5-6 2 1 4-4 4-10 0-14-2-4 3-2 5 0 2-1 2 3 4-2 3-7 3-6 9-3 1 0 3-3-2-1 2-3-3 2-6-5-3-4-2-1 2-4-3 0 3-3 0-2 5-3-1-2 7 1 2-3 4-3 2-5-8-2 1-1 2-2 0-2 3-8-9-1 3-2-1-6 5-2-3 0 2-5-3-2 2-2-2-2 1-1-2-2 2-5-3-1 3-1-3-3 0 1-2-2 1-3-4-5 3 1 3-4 1-2-3-1-4 2-1-2-3-13-4-3-9-8 1 1-4 3-1-1-2 3 0 2-2-2-3-6-1 2-5 4-2 0-2-4-4-5 0-3-4-2-5-2-1 0-8-10-3-10-5-7 4-3-2-9 1-3-3-1 2-9-1-3-3 0-7-15-8-2-8-9-5-4-8 0-8-2-1-2-4-5 0-9-3-6 3-9-5-11-1-7 7 1 9-8 7 0 6-3 3-2 6'],
  ['Cosumnes River','M992 492l-3 4-5 2-1 7-6 0-1 9-7-1-2-3 0-4-2-2-2 5-6 4 3 8-4 6-4 0-3-5-2 0-7-3-3 9-4 0-1 4-11 1-1 4-3 2-4-5-5-1-2-9-3-2-2 2-3 5-6 3-4-3-7 3-5-1-4 7-5 0-8-1-6 3-5-5-7-2-2 3-2 5-2 0-5 5-13 2-5 6-10 5-3-1-1-5-3-2-7 9-2 0-7 5-2-2-10 0-5 3-6 8-10 5-19-4-10 6-4 1-4-2 1-7-7-5-6 0-4-2-4 3-3-3-4 4-11 5-3-2-2 1-4 4 0 4-3 3-3 15-5 6-3 6 1 3-3 6-5-1-9 8-7 0-1 11-8 7-8 0-5 5-5 3-1 2-12 0-7 14-5 0 0 6-4 2-4 16-5 4-7 0-6 4-5 7 1 5-3 4-9 2-5 4-6 7-4 10-2 10-9 9-7 11 0 5-3 3-7 15 3 12-1 13-9 8 1 4-10 12-2 7-5 2-15-1-3-3-5-1-6 1-2 2']],
 streams:[
  ['North Fork American River','M871-12l4 3 4-1 1 2-4 6-3-3-3 1-1 12-8 1-4 7-4 0-7 8-7-1-2 3-6 1-11 9-6 1-3 3-2 6 5 11-4 1-4 11-9 9 1 3 4 2 4 5-16 10 5 7 3 10-1 4-7 6 4 11-1 5-14 5-8 9-6 3-2 6 6 6'],
  ['South Fork American River','M1152 212l-9 1-5 14-11 4-6-1-9-7-5 3-6-2-6 7-4-7-8 4-4-1-4-7-7 4-6-7-10 2 6 6-4 7-1 8-5-2-4 3-1-6-8-1-5 5-2-1-2-7-5 1-7 6-12-8-12 3 3-8-2-6-8-2-3-6-19-5-2-8-8-3-8-14-7 0 5 6-2 4-7 1-2 4-4 0 0-7-12-12-9-3 1-6-4-1-3 1-2 7-11-3-8 6 1 7-2 4-10 2-1 12-2 3 1 11-16 13-2 5-7 7-3-1-3-13-3-2-4 1-5 3-13-1-9 2-7 8M790 249l-6 2-2-2M780 250l-4 7'],
  ['Dry Creek','M1025 593l-3 2-4-3-3 0-4 8-4 3-3 5-6 1-1 3-8 5 0 4-2 1-1 4-5 3-2 5-5 4-8 2-4 5-4 0-3 3-5 1-8 6-2 5-12-1-13 5-3 8-12 1-1-2-6 2 0 5-3 2-1 5-8 9 3 1 2 6-1 5-17 15-13 3-5 7 0 18 6 13 1 15-7 13-6 5-11 4-21 3-12 7-5-3-5-8-5-1-16 15-9 6-8-1-14 6-10 0-6 6-11 5-6 1-3-2-5 4-1 6-10 7-23 1-7 7-34 0-6 3-6-1-14-6-10 3-4-1-13 15-18 2-7 4-6 0-14 5-11-3-7 1 0 2-4-3-4 1-10-2-3 1-4-3-7 8-5-5-3 1-4-3-2 1M596 250l-4 4-6 1-5 5-1 8-6 9-32-1-19-4-13 2-15-3-18 5-10 29-35 29-5 7-1 8-18 13-8 0-2-3M1109 1018l-3 6 11 12-2 4 0 6 6 6 2 8-5 10-11 7-5 6-7 0-5-4-9-19-7-4-5-13-4-2-8 3-5-6M828-12l1 7-14 14-17 2-13-4-2-2-10-5-14 1-3-3-12-1-7 2-6-4-7 0-7-7M990 326l-11 5-6 0-4-4-14-2-5-9-4-1-1-6-6-7-10-2-6-5-5 0-4-4-3 0-4-4-3 1-4-3-2 2-2-4-4-1 1-8'],
  ['Deer Creek','M857 307l-10 0-6 10 5 11 8 9 0 3 6 7 0 12-7 14 3 11 8 12-1 3-14 13 5 8-2 1-8-3 1 4-3-1-5 4 0 3-10 1-2 9-6-2-1 5-8 2-5 7 0 11-4 5-8 4-2 5-11 2 4 3-1 6-3 0 0 4-4-1-1 3-6 0-7 4-4-2-8 7 0-5-6-1-4 3-2 8-3 2-16 0-7 11 1 8-5 6 2 6-7 13-5-3-6 6-3 1-4-3-11 2-6 2-1 4-2-2-7 6-10 19 1 4-3 1-1 6-4 3-5 12-12 2-11 10-5 9-4 0-6 3 1 3-4 1-2 5-8 2-8 5-6 7-14 7-3 7 1 6-8 16 2 0-9 12-2 8-7-2-4 3-4 5 3 5'],
  ['Putah Creek','M-12 521l18-5 7-6 19 2 5-1 11 2 17 8 17 4 16-1 10 5 2 0 0-5 4-3 7-3 8 5 3-4 10-5 4-5 22 6 10-4-1-3 4-2 12-1'],
  ['Steamboat Slough','M308 790l-6 4-4 18-5 4-2 9 3 3 0 13-6 1-1 7-6 4 0 38-7 10-4 18-9 5-12 1-10 9-17 4'],
  ['Georgiana Slough','M361 868l-1 5-9 12-4-2-3 4-9 2 1 6 7 7-5 4 1 8-19 18-17 8-7 25-6 4 1 4 4 4-1 3-2 0-5-6-5 7 5 10 7 9 10 0'],
  ['Cache Slough','M133 789l5 8 13 8 14 3 3 4 4 2 19 24 3 8 6 4 0 15 4 8 7 4 4 17 13 18 0 14-9 17'],
  ['Bear River','M340-12l-5 3 0 6-4 13-5 5-7 1-4 7-5 2'],
  ['South Mokelumne River','M384 883l0 5-6 7 6 9 12 5 4 7-13 22-8 5 5 16-8 4-3 4 1 9-4 5 4 11-4 5 3 3 7 3-3 6 4 6-9 1-7-6-6-1-21 6-12 1-6-4-3-14-8-1-5 3-7 13 0 5 2 5 15 6 2 6-2 5-9 1'],
  ['Sacramento River Deep Water Ship Channel','M358 481l-2 2-35 0-7 2-8 5-6 9-3 13 0 80-58 158-27 130'],
  ['Steelhead Creek','M380 230l3 32 3 10-1 8 2 3 1 19 3 7 0 37 7 6 9 73-5 6-18-4-12 2-10 4'],
  ['Jackson Creek','M1152 693l-15 4-9 12-8 3-10 9-15 1-8 3-3-1-5 1-8 8-13 6-1 5-12-2-3 1-5 4-1 5-5 3-2 11-6-2-4 7-6-1-6 8-16 10-4 1-13-5-9 4M960 790l-13 2-2 5-12 14-8-3-6 1-14-5-9 2-10-7-5-7-23-8-6 10-16 4']],
 canal:[
  ['Folsom South Canal','M643 393l0 3-13 10 0 4-14 7-7 9-3 1-2 7 0 7-7 1-1 7 3 18 10 19 4 1 5 6 0 83 13 23 17 11 11 4 6 5 5 7-18 42 1 12 16 33 0 27-1 9 7 14 1 18-5 4']],
 highways:[
  ['I-5','M512 1132l-7-19-9-35-15-44-6-9-4-17-1-9 3-13 0-23-3-27-4-11-35-60-4-10-8-28-36-221-5-16-10-11-7-26-4-9 1-18 4-11 7-11-5-24 5-7 1-8 5-9-1-17-17-45-15-36-6-5-6-2-47 0-27-3-102 0-5-1-16-23-18-7-6-5-82-101-21-24-18-24'],
  ['I-80','M-12 672l104-102 37-43 7-5 11-4 14-15 58-17 99-21 25-46 43-29 21-3 20 0 12-2 6 0 13 7 8 0 14-8 15-3 96-112 17-33 12-8 11-8 92-98 3-17 2-1 11-2 11-4 15-9 14-13 3-4 1-6 11-14 3-16 4-9 13-16 14-11 7-12'],
  ['Business 80','M318 465l6 2 20 0 11-3 11 10 37 12 10-28 3-3 9-1 2-2 5-13 6-5 15-18 1-7 30-15 11-13'],
  ['US 50','M403 486l12-2 18 6 9 5 7 1 29-8 49-7 31-18 26-20 3-5 2-8 3-3 42-20 27-18 24-4 23 1 49-2 42-17 5 0 9 5 5-2 21 0 24-2 7-3 24 0 13-3 11-8 20-25 13-7 11-1 36-15 3-5 3-8 6-4 8-8 14 2 6-3 3 1 20-5 4 1 4 3 9-2 8 1 5-5 5-3 6 1 7-2 6 2 6 0 7 0 7-3 17 6'],
  ['99','M606 1132l-2-98 3-21-1-19-3-13-2-73-35-70-6-20-6-14-16-46-13-31-31-41-12-22-25-69-40-49-14-31-1-26M336 133l-25-39-21-26-12-11-1-59 2-10M340 356l0-22'],
  ['70','M340 334l0-78-3-8 0-260'],
  ['65','M490-12l0 1 8 24 3 19-1 44 2 8 4 5 6 4 30 3 20 22 3 8 0 66 2 8 7 9 28 18 7 3']],
 roads:[
  ['16','M463 492l0 6 105 36 101 28 22 3 19-4 16 2 26-4 25 17 21-3 6 4 21 2 20-4 9 5 22 18 28 4 22 11 15 3 12 1 20-6M256 348l19 19 15 19 6 0 11-7 6 3 3 7 3 34 14 18 2 6M-12 348l38 7 19-12 48 1'],
  ['49','M1035 285l-2 3-5-1-3 9 2 6-1 21-15 4-9 10-4 2-5-1-5 12-1 22 2 6 1 14-3 15 2 9-2 19 4 3-1 2 4 6 1 15-1 19-3 15 2 28-2 43 4 12-11 20-2 11-9 2 8 13 4 3 0 6 13 21 16-1 13 22 7 8 3 6-5 1 0 7 10 21 7 0 12 21 28 25 12 2 7 5 4 11-2 3-2 0-2 5-2-1-2 7-2-1 0 2 13 2 10-3 5 3-5 23-6 12 1 10-2 2-4 16 8 5 2 9 8 11 3 10 2 15 17 11M1033 280l-5-7-10-10-1-8-3-5-9 1-6-3-1-3-3 2-5-5-12-6-7-10 0-5-3-2-3 2-5-13-3-5-4-2 0-3-5-5-3-6-10-1-5-6-9-3-17-12-7 1-30-4-7 1-6-3-5 0-14-8 0-7 2-7-8-29 4-6 0-27 3-5-5-7-7-1-1 2-3-2-3 2-7-7-4 8-7 2-4 9-8-5-4 6-4 1-1-2M778 77l-3-16-5-13-12-17-10-43'],
  ['104','M823 694l24 0 20 11 9 1 10 8 16 7 7 10M912 733l8 6 4 7 13 14M1127 799l6-2 3-5 9 4 7-2'],
  ['88','M784 919l1-21 6-12 8-9 14-27 12-12 23-30 21-20 29-7 9-9 15-4 21-10 3-6 12-8 11 1 10-2 25-10 12-8 13-1 9-6 4 0M657 1132l15-17-1-39 12-53 13-35M1062 740l4-4 13-11 32-5 10-8 8-3 9-12 6-4 8-1'],
  ['12','M-12 882l18 1 30 40 19 12 110 1 27 27 9 0 14 9 76 26 40 22 42-1 12-2 221-1M606 991l88-1 3-3 8-24 8-8 53-28 31-13 19 1 46-4 6 10 6 5 3 9 16 8 6 0 23-1 21-6 26-1 8-2 7 1 9-2 5 3 4-1 9-9 24-5 15-14 12 0 9-4 15-1 20 9 7 6 3-1 3-5 6-5 8 4'],
  ['160','M142 1132l0-34 12-11 5-26 20-4 3-4 2-16 18-37 1-11 6-20 5-5 7-14 7-3 14 3 26 11 10-1 8-3 5-7-2-2 3-5 8-12 18-9 3-5 3-31-2-14 3-5 5-2 18 4 11-1 5-3 3-5-1-6-3-4-46-46-9-13-4-9-1-6 0-2 3 0 2-9 9-12 10 1 9-4 23-27 1-10-4-10 9-11 1-17-3-9-15-28 3-2 18-2 8-8 2-12-5-27M398 443l10-6 27 0'],
  ['84','M225 932l3 0 4-8-1-18-7-3-3-5-5-15 6-8 1-7 6-6 2-11 4-1 0-8 10-6-2-5 5-8-5-5-2-7 13-4 0-27'],
  ['113','M128 321l0-46-10-1 1-69 45 1 4-3 3-8-1-5 6-7-5-22 1-13 38-130 6-21 0-9M90 936l1-122-18 0 1-226M125 531l2-126 14-41 0-28'],
  ['193','M573 88l13 1 10 4 57 0 9-6 6 0 3-2 8 2 8 14 7 4 11 1 10-4 5 0 3 3 4-3 3 1'],
  ['124','M907 772l6-35-4-6 25-32 3-10 11-12 5-12 11-15 0-17 5-11 0-10'],
  ['26','M766 1132l41-16 6-7 9-3 5-5 8-5 2-8 10-12 11-2 7-5 6-7 16-8 21-16 17-8 9 0 2-11 15-2 10-6 3 0 3-11 5-4 11-21 7-8 5-3 18-27 0-4-3-7M1071 902l2-8-1-14 2-4 1-10 5-13 9-5 1-4 4-2 8-8 0-10 5-9 5-5 10-6 2 1 1-5 2-1'],
  ['','M834 92l10-1 18-13 14 1 9 3 9-6 5 2 8 0 4-3 2-5 10-8 3 2 0 9 3 5 4 0 7-3 3 0 10 7 8 3 9-1 5 2 4-1 10-12-1-6 7 1 7 4 7 12 0 13-3 11 0 19 8 10 7 17 0 10-4 6-1 11 4 9-2 9 3 11 0 6-4 8-5 1 2 2-3 2 4 1 2-3 2 2 5 0-6 2 1 3-2 4 4 17 0 6 4 6M254 780l0-36-4-1 52-156-1-36 50-70 5-11-2-6M555 807l57-1 70-48 18-5 20-17 9-4 17 3 12-4 15-7 29-30 21 0M54 48l-1 103 45 18 21 13 0 23M374 587l-1-34 18-68-6-2 0-2M386 481l12-38']],
 streets:'M775 304l17-35 2-13 5-3 6 2 3-16 3-2-2-5 8-5-1-8 14-9 3-9-5-15 1-5 6-1 2-8-2-18-2-4 1-3M587 1052l-31 0 1-14 3-4 0-53-87 0M907 299l5 22 4 8 1 18-4 11-6 2 1 3 14-7 26-4 29-14 16 0M480 300l-1-18 26 0 0-27 53 0 0 12 5 8 4 1-1 6 9-1M775 304l31-3 20 17 22 2 14-4 9-7 17-2 7-4 7 1 5-5M442 885l3 0 0-7 9 0 2-10 45-3 0 3 68 0M292 354l1-19 125 1M379 1084l139 2M163 327l0-23-2-7 3-91M92 483l1-122M160 482l2-121M912 291l0-22-2-3 3-5-1-7 6-9 3-20 5-5 9-25 8-9M340 300l72-1 6 14 0 23M655 183l-11-10-2-40 2-8-19-14-1-18M-3 498l5-2 4 7 16-7 3 4 9 0 7-3 4 3 47 0M-3 498l3-12 5-4 87 1M480 300l7-4 7 0 18 7 10 9 16 2 5-6 32 1M401 401l-2-15 2-9-2-6 19 0 0 49-2 3M1047 279l2 12 9 2 4 5 8-2-2 4 5 9 2 19 1 2 8 0 9 12M566 193l0 22-3 13 3 9 11 12 1 5 3 4-6 6 0 17M1057 277l-1-5 4-5 16-6 16 6 10-2 20 7 13-4M636 264l0-10 4-18 18-12-3-12 0-29M533 561l-1-91M533 561l88 0M357 537l-19 7 7 15 13 3 36 0M785 381l8-5 3-5-15-38-6-29M477 1017l8 21 32 28 1 20M-12 752l86 0M620 485l-22 0-1-5-8-4-21 1 0-5-11-11 0-7M974 268l-4-3 0-12-4-1-8-8-2-10-5-4-1-16 3-7 0-6M1088 278l6 1 4 11 15 3 12 11 27 5M636 343l0-79M1026 323l10 0 10 4 13 8 6 8 17 3 11-4M680 335l4 4-6 6-2 12 2 14 21-6 5-12M970 293l-9 0-5 6-1 6-3 1-5-4-12 0-10-7-6 0-4-5-3 1M92 500l0 70M741 380l21 24 9-2 7-14 7-7M1093 342l5-2 10-11 8-4 8 0 9 3 19-4M488 328l12-4 15 0 19 15 13 3M620 549l0-64M620 485l-20-25-2-24-3-6M455 665l61 0M1002 654l12 11 3 11 17 28M1015 325l1-10-20-17-21-5M558 648l12-14-2-4-34 1M595 430l23-15 28-13M425 587l-7-1-7-7-40 0M733 327l-17-1-6-14-12-6-5-1-4 4M689 309l-6-11 1-13 4-8 0-21M499 613l-21 0-10-4-4-8 0-14M540 393l40 0 13-5M588 613l-55 0M464 544l36 0 0-18M93 361l0-17 35-1M195 498l0-14-3-5-32 3M533 613l0-52M337 222l52-2M499 561l0 52M392 658l-2 0-1 8 10 0 7 5 7 0 6-5 6 0M534 648l-18 0 0-17 18 0M488 415l51 1M588 613l33-39M488 424l51 1M584 186l6 3 13 17 18 13M418 336l1 11 15 24 11 0M716 381l-1-12 5-9 21 20M753 380l2-17-4-22-4-10M757 27l24-1 20-6 4 3',
 rails:[
  ['Sacramento','M399 453l-11 33-1 5 26 109 22 228 12 46 49 109M344-12l64 432 0 7-7 20M513 1023l48 109M496 983l17 40'],
  ['Martinez','M-12 740l165-235 186-54 27 1 12 3 4-4 6-1 27 9 4 0 4-4 1-12 2-6 37-43M463 394l71-84 27-38M561 272l13-13 5-2'],
  ['Roseville','M630 197l10-32 1-27 2-6 7-8 8-6 14-7 11 3 21-4 9-5 11 1M723 106l15 0 8 1 6-2 7 2 7-3 3-4 3-1 2-6 6-2 7-10-4-17 1-5 6-3 1-4-6-13 8-8 7-1 7-5M724 106l20-1 11-7 7-1 4-3 6-13-5-16-6-11 2-15 10-8 15 2 18-8M630 197l9-3 21-18 7-9 3-11 11-5-1-6 3-6 4-3 1-4 3-2 3-10 7-3 1-5 4-1 9-6 8 1M580 256l10-8 12-3 20-34M807 25l6-8 6-3 8-9 9-2 1-2-1-9 5-4'],
  ['Fresno','M428 458l10 7 4 17 18 31 131 452 2 15-1 20M591 1022l-7 110'],
  ['Valley (Up)','M498-12l13 20 2 17 2 5 26 27 30 24 0 14-12 40-1 89 2 7 9 8 10 12'],
  ['West Valley','M-12 163l137 165 2 8M127 336l-1 59 26 107M133 297l-6 19 0 20'],
  ['Ione Ind Ld','M560 857l-3-11 2-4 121-85 21-7 9-10 16-9 12-8 6-9 17-3 4-8 16-7 5-8 16-12 13 1 10-3 9-7 8-1 7 11 2 10 14 24'],
  ['Placerville Ind Ld','M450 495l14 5 7 1 8-1 10-4 127-80 41-20 20-21-2-12 1-8'],
  ['Woodland','M128 344l124 1 15 14 66 85 10 7 18 6']],
 ground:[
  '111111111111111101111111111111111111112223334555569dgecde',
  '11111110111111111111111111111111111112222333444457affcdek',
  '11133311001111111110111111111111111122223343444467afedekn',
  '11333322111111111111111111111111111223233344444458cdddhnp',
  '13333332211111111011011111111111111223233444544468eebforn',
  '1333333222111111111101111111111111112223444454566aedakrsn',
  '23333332221000111011111111111111111222334445645778a9bmnqt',
  '2333333322101110111101111111111111222233344556668899fjkqr',
  '22333332211111110111111111111111112222333444445699999klpq',
  '2223222211111111110111111111111112222223444455679ba9bcemf',
  '2222222111110101111111111111111112222223333445587ddbcbdcc',
  '1222111111110111111111111111111112222223343334566bacdegdd',
  '111111111111111111111111111111111222233344545567899defkee',
  '11111111111111101111111111111111122233334454568888bdfglef',
  '111111111111111111111111111111112222233344445698a9bbfhihh',
  '1111111111111111111111111111111112223233445534479acbggeij',
  '1122111111111111111111111111111122223333443455568cceggeij',
  '11211111111111111111111111111111222333345634456abbcfigegj',
  '11111111111111111111111111111112222333346645457abdffhggnk',
  '111111111111111111111111111111122222333456754678bdfghfhik',
  '11111111111111111111111111111112222333344574488abbghiihkm',
  '11111111111111111111111111111122222333433455688aceghijjlp',
  '111111111111111111111111111111222222333333456789cefhijklq',
  '111111111111111111111111111111222223333433467888bcefijlmp',
  '11111111111111111111111111111212223333444457789baddhjjmmp',
  '11111111111111111111111111112222222333444567789accfhhklmq',
  '11111111111111111111111111122222222233443467789bdcfgjjkmn',
  '2111111111111111111111111112222232333334466678aceegijlmnq',
  '22111111111111111111111111122222342333445668889cfffhjknpr',
  '221121111111111111111111211122223433344566799aabhgghlnopr',
  '2111211111111111111111111121222233333446669ababdgggilnoon',
  '222111111111111111111111111122223333345668aabbbegiijilnps',
  '22211111111111111111111111122222334445666bbcdbbggihjjkmrs',
  '22111111111111111111111112112233334445669ccddcbhiigjklmno',
  '221111111111111111111111122222233344555799cefegfiihklklmn',
  '2211111111111111111111111222222233445677cccdffeijkgkllmno',
  '221111111111111111111111122223333344589acedeffhijljnmomoo',
  '22211111111111111111111122223333334469badfeegghhjlimopono',
  '22211111111111111111111122223333334579cddffiighhikikoqprt',
  '22221111111111111111111122222333345769bddefghghhhjjlmorsu',
  '222111111111111111111111222223334557678cdfighffgijklporsu',
  '332111111111111111111112222222335665588bcflkgfghiilnpqrsu',
  '332111111111111111111112222222334566689cdfiieeghijlnoqtuv',
  '33111111111111111111111222222335455669e9efggffkiiklmpqttu',
  '3211111111111111111111122222333566577bfabccffhljjklmnoprt',
  '3111111111111111111111222222234446668befefhegiegiklpppquw',
  '11111111111111111111112222222356457888efghhbhgbikknqoqsux',
  '1111111111111111111111212232245655699abgjjfefbilkmoqqpuvB',
  '111111111111111111111122222234577679b9bffffhhkklmnppqstwB',
  '111111111111111111111111222234577899bcddghggillmmpprstxAz',
  '111111111111111111111111222233579aabceffgghhjjmnopqtuvxzB',
  '11111111111111111111111122222334899bbdffhhijlklmrqsuuwzDI',
  '11111111111111111111111222233334478aedfghhikmklrssuxyyyGK',
  '1111111111111111111111222223234566aeefhhgihjlmprssuxxzyDH',
  '1111111111111111111111122222334458ceffgiiiikkmpqpssuwyzEH',
  '111111111111111111111111223234899acefghijkkjkmnoorsvwyzDG']}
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
  ['Quick sums',COMMON,[['120 knots','2 NM in one minute'],['10 gallons per hour','1 gallon in 6 minutes'],['500 feet per minute','2 minutes for 1,000 feet'],['One minute of latitude','1 NM, on the lines at the side of the chart']]],
  ['Cruising altitude, VFR',[RULE,'91.159'],[['When','more than 3,000 ft above the ground'],['Magnetic course 0 to 179°','odd thousands + 500 ft'],['Magnetic course 180 to 359°','even thousands + 500 ft']]]],
 fly:[
  ['Good checkpoints',[HANDBOOK,'p.16-17 to 16-19'],['Large towns, lakes and rivers','Better: two things together, such as a town with an airport, or a railway that crosses a highway','Not one pond among many, and not a hamlet']],
  ['At each checkpoint',COMMON,['Look outside first, then find it on the chart','Note the time and compare it with your estimate','New groundspeed, new heading, new arrival time','Fuel: as planned?','Look ahead to the next one']],
  ['Landmarks around Mather','From this chart. Compare them with the current sectional chart',[['North and south','Interstate 5 and Highway 99, each with a railway'],['East and west','US 50 and the American River north of Mather, the Cosumnes River south of it'],['Practice area','the two cooling towers beside a small lake'],['East','the hills begin near Ione. Folsom Lake in the north, Camanche in the south'],['Danger','TV masts of more than 2,000 ft near Walnut Grove, between Franklin and Rio Vista']]]],
 lost:[
  ['The five C',COMMON,['Circle, climb, conserve, confess, comply','It is a memory aid. Some instructors use another order: ask yours','Flying the aircraft always comes first']],
  ['What helps to find you',[HANDBOOK,'p.16-34'],['Climb if you see no town. Mind traffic and clouds','Bearings from two VOR stations cross where you are','The GPS shows the position and the nearest airport','Call ATC on a frequency from the chart. A controller may give you radar vectors','It becomes dangerous: 121.5 MHz and 7700']],
  ['Help from radar',[AIM,'6-2-1'],['It is advice. You still fly the aircraft','Tell the controller about the weather around you and ahead','Without an instrument rating, do not accept a heading into clouds. Say so']],
  ['VOR stations around Mather',[SUPPLEMENT,'entry of each station'],[...stations.map(s=>[s.name,s.id+', '+s.mhz+' MHz']),['Their radials','stand on a variation of 17° east. Today it is 13°, so a compass rose is 4° off']]]],
 divert:[
  ['Three before the turn, three after it',COMMON,[['Before','course, distance, altitude'],['Turn','look for traffic, turn, start the timer, tell ATC'],['After','arrival time, fuel, top of descent']]],
  ['In a hurry',[HANDBOOK,'p.16-34 to 16-35'],['Turn first, calculate later: a real emergency does not wait for the sums','Use a compass rose on the chart for the course','Note the time when you are on course','Choose the altitude by clouds, wind, terrain and radio reception']],
  ['Before the pattern',[TRAINING,'p.69 to 75'],[['4 A','ATIS or AWOS, altimeters, avionics, approach briefing'],['F S L C','fuel selector to the fuller tank, safety harnesses, landing light, checklist'],['First call without a tower','about 10 NM out'],['Entry','45° to the downwind at midfield, at pattern altitude 1 NM before it'],['From the other side','cross 1,000 ft above the pattern, then turn back to the 45°']]],
  ['Airports around Mather',[SUPPLEMENT,'entry of each airport'],{head:['Airport','Radio','Weather','Pattern'],rows:airports.map(a=>[a.code+' '+a.name,(a.tower?'tower ':'')+a.radio,a.weather||'none',a.tpa.toLocaleString('en-US')+' ft'])}],
  ['With the school',[OPERATIONS,'p.69 to 70'],[['McClellan, Executive','dual, solo and night'],['Lincoln','dual and night'],['Franklin, Rio Vista, Westover Amador, Yolo County','dual'],['Rancho Murieta','only to practice emergency landings']]]]}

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
const inside=(p,ring)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if(a.y>p.y!==b.y>p.y&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit}return hit}
// The points of a drawn line, in nautical miles.
const K=20,trace=d=>[...d.matchAll(/M(-?\d+) ?(-?\d+)(?:l([-\d ]+))?/g)].map(([,x,y,rest=''])=>{
 x=+x;y=+y
 const n=rest.match(/-?\d+/g)??[],out=[{x:x/K,y:H-y/K}]
 for(let i=0;i<n.length;i+=2)out.push({x:(x+=+n[i])/K,y:H-(y+=+n[i+1])/K})
 return out
})
for(const s of space)s.ring=trace(s.d)[0]
// Points on the line from a to b, twice in each mile.
const along=(a,b)=>{const n=Math.max(1,Math.ceil(dist(a,b)*2));return Array.from({length:n+1},(_,i)=>({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n}))}
// The highest ground or tall thing within about 1 NM of a line, in feet.
const LETTERS='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOP'
function highest(a,b){
 let top=0,what='the ground'
 for(const p of along(a,b)){
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)top=Math.max(top,LETTERS.indexOf(land.ground[Math.floor(p.y)+i]?.[Math.floor(p.x)+j]??'0')*100)
 }
 for(const m of land.marks)if(m.top>top&&along(a,b).some(p=>dist(p,m)<1.3)){top=m.top;what={mast:'the TV masts near Walnut Grove',cooling:'the cooling towers',turbines:'the wind turbines'}[m.kind]}
 return {top,what}
}
// The airspace that a line touches.
const CLASS={C:'Class C',D:'Class D'}
const through=(a,b)=>space.filter(s=>along(a,b).some(p=>inside(p,s.ring)))
const spaceText=s=>s.kind==='A'?s.name:s.name+' '+CLASS[s.kind]+', '+(s.from?ft(s.from):'surface')+' to '+ft(s.to)+' ft'

// ------------------------------------------------------------------ drawing
const X=x=>+(x*K).toFixed(1),Y=y=>+((H-y)*K).toFixed(1),at=([x,y])=>X(x)+' '+Y(y)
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
const path=(cls,d)=>'<path class="'+cls+'" d="'+d+'"/>',draw=(cls,list)=>list.map(([,d])=>path(cls,d)).join('')
// The land, once for the chart and once for the view outside.
const ground=()=>land.hills.map(([h,d])=>path('hill h'+h,d)).join('')+path('city',land.cities)+land.towns.map((t,i)=>t[3]?path('town',blob(t,i)):'').join('')
 +draw('stream',land.streams)+draw('canal',land.canal)+draw('river',land.rivers)+draw('lake',land.lakes)
 +path('street',land.streets)+draw('road',land.roads)+draw('highway',land.highways)+draw('highway mid',land.highways)+land.rails.map(([,d])=>path('rail',d)+path('ties',d)).join('')
const symbol={
 cooling:'<path class="mast" d="M-13 9C-9 2 -9 -5 -11 -12H-2C-4 -5 -4 2 0 9ZM2 9C6 2 6 -5 4 -12H13C11 -5 11 2 15 9Z"/>',
 mast:'<path class="mast" d="M0 0L-5 0L0 -24L5 0ZM-5 -26a7 7 0 0 1 10 0"/>',
 turbines:'<path class="mast" d="M-12 8V-6m0 0l-7 -4m7 4l7 -4m-7 4v8M12 8V-6m0 0l-7 -4m7 4l7 -4m-7 4v8"/>',
 dam:'<path class="dam" d="M-9 4L9 -4"/>',
 mound:'<path class="mast" d="M-13 6L-6 -5H6L13 6Z"/>',
 hotel:'<path class="mast" d="M-4 8V-10H4V8ZM-1 -6h2M-1 -2h2M-1 2h2"/>'}
const place=(p,inner,cls='')=>'<g class="'+cls+'" transform="translate('+X(p.x)+' '+Y(p.y)+')">'+inner+'</g>'
// Words keep their size when the chart gets larger or smaller. cls: up, down or below for the line above or below the point.
const label=(x,y,text,cls='')=>'<g transform="translate('+X(x)+' '+Y(y)+')"><text class="'+cls+'">'+text+'</text></g>'
const runways=headings=>headings.map(t=>{const x=Math.sin(t*rad)*9,y=-Math.cos(t*rad)*9;return 'M'+(-x).toFixed(1)+' '+(-y).toFixed(1)+'L'+x.toFixed(1)+' '+y.toFixed(1)}).join('')
const RING=2.45
function rose(s){
 let d=''
 for(let a=0;a<360;a+=10){const p=go(s,a+s.var,RING),q=go(s,a+s.var,a%30?RING-.2:RING-.4);d+='M'+at([p.x,p.y])+'L'+at([q.x,q.y])}
 const north=go(s,s.var,RING),back=go(s,s.var,RING-.9)
 return '<circle class="rose" cx="'+X(s.x)+'" cy="'+Y(s.y)+'" r="'+RING*K+'"/>'+path('rose',d+'M'+at([north.x,north.y])+'L'+at([back.x,back.y]))
  +place(s,'<path class="vor" d="M-8 0L-4 -7H4L8 0L4 7H-4Z"/><circle class="dot blue" r="1.8"/>')
}
// The lines of 30 minutes, with a tick for each minute. One minute of latitude is 1 NM.
function graticule(){
 let d='',t=''
 const {y}=geo(38.5,0),xs=[-121.5,-121].map(l=>geo(0,l).x)
 for(const x of xs){d+='M'+at([x,0])+'V0';for(let n=-28;n<28;n++){const w=n%5?.14:.28,q=y+n;if(q>0&&q<H)t+='M'+at([x-w,q])+'H'+X(x+w)}}
 d+='M'+at([0,y])+'H'+W*K
 for(let n=-54;n<=18;n++){const q=geo(0,-121+n/60).x,w=n%5?.14:.28;if(q>0&&q<W)t+='M'+at([q,y-w])+'V'+Y(y+w)}
 return path('grid',d)+path('grid tick',t)
}
const LABELS=[
 // [words, x, y, class]
 ['Sacramento',17.6,33.5,'town'],['Roseville',30.1,43.4,'town'],['Folsom',33.6,38.4,'town'],['Elk Grove',23.8,23.2,'town'],['Woodland',5.9,38.2,'town'],['Davis',9.3,30.2,'town start'],['Lodi',29.3,5.6,'town'],
 ['Lincoln',30.9,51.2,'town'],['Galt',29.9,13,'town'],['Ione',46.6,18.6,'town'],['Jackson',53.4,17.9,'town'],['Rio Vista',9.6,6.3,'town'],['Walnut Grove',17.3,11.6,'town'],['Auburn',39.6,51.3,'town'],['Placerville',52.6,40.6,'town'],['Dixon',3.8,23.3,'town'],
 ['Folsom Lake',37.5,42.9,'water'],['Camanche',44.5,12.2,'water'],['Pardee',50.4,13.2,'water'],['New Hogan',52.4,6.9,'water'],['Sacramento River',13.7,18.2,'water'],['American River',29.3,35.7,'water'],['Cosumnes River',30.2,23.6,'water'],['Mokelumne River',34.6,7.9,'water'],['Folsom South Canal',34.6,16.2,'water'],
 ['I-5',20.1,20.6,'shield'],['I-5',10,38.5,'shield'],['99',26.7,18.9,'shield'],['99, 70',16.9,47,'shield'],['99',14,53.8,'shield'],['70',16.8,53.8,'shield'],['50',41.4,37.9,'shield'],['80',10.9,33,'shield'],['80',2.9,25.8,'shield'],['80',31.1,44.9,'shield'],['65',28.2,46.6,'shield'],['16',34.4,28.9,'shield'],['104',39.6,20.9,'shield'],['88',39.4,9.7,'shield'],['49',49.8,32.4,'shield'],['12',5.5,8.6,'shield'],['160',15.4,9.6,'shield'],
 ['cooling towers',36.6,18.9,'down small mark'],['TV masts, 2,050 ft',17.9,14,'small end mark'],['wind turbines',4.7,6,'down small mark'],['Folsom Dam',34.9,40.6,'down small mark'],['landfill',25.4,48,'small close end'],['hotel tower',28.6,48.5,'small close start'],
 ['Practice area, approximate',36.6,24.1,'area small'],
 ['D to 2,600',29.4,27.4,'blue small space'],['D to 2,500',20.8,24.6,'blue small space'],['C to 4,100',10.9,42.2,'pink small space'],['C from 1,600 to 4,100',8.2,47.3,'pink small space'],['Alert Area A-682',5.6,20.6,'pink small space'],
 ...stations.map(s=>s.id==='LIN'?[s.name+' VOR '+s.mhz,s.x,s.y+RING+.5,'small blue vhf']:[s.name+' VOR '+s.mhz,s.id==='HNW'?W-.3:s.x,s.y-RING-1,'small blue vhf'+(s.id==='HNW'?' end':'')])]
function chartPicture(){
 const big=fields.map(f=>place(f,'<g class="size"><circle class="disc" r="8"/><path class="strip" d="'+runways(f.runs).replace(/-?\d+\.\d/g,n=>(n*.62).toFixed(1))+'"/></g>','field other'+(f.tower?' tower':''))).join('')
 return '<svg viewBox="0 0 '+W*K+' '+H*K+'" id="xcMap" tabindex="0" role="application" aria-label="Simplified chart of the area around Mather. For training only"><rect class="paper" width="'+W*K+'" height="'+H*K+'"/>'+ground()+graticule()
  +space.map(s=>path('space '+s.kind,s.d)).join('')+'<circle class="practice" cx="'+X(PRACTICE.x)+'" cy="'+Y(PRACTICE.y)+'" r="'+PRACTICE.r*K+'"/>'
  +land.marks.map(m=>place(m,'<g class="size">'+symbol[m.kind]+'</g>')).join('')+stations.map(rose).join('')+big
  +airports.map(a=>'<g class="field'+(a.tower?' tower':'')+'" data-field="'+a.id+'" transform="translate('+X(a.x)+' '+Y(a.y)+')"><g class="size"><circle class="hit" r="24"/><circle class="disc" r="12"/><path class="strip" d="'+runways(a.runways.map(r=>r[2]))+'"/></g></g>').join('')
  +'<g id="xcLive"></g><g class="names">'+LABELS.map(l=>label(l[1],l[2],l[0],l[3])).join('')
  +airports.map(a=>{const [x,cls]=a.x<5?[.4,' start ']:a.x>48?[W-.4,' end ']:[a.x,' '],c=cls+(a.tower?'blue':'pink');return label(x,a.y,'<tspan class="name">'+a.name+'</tspan> <tspan class="code">'+a.code+'</tspan>','up'+c)+label(x,a.y,ft(a.elev)+' ft · '+ft(a.len)+' ft','down small data'+c)}).join('')+'</g>'
  +'<g id="xcScale"></g>'
  +'<g id="xcTop"></g></svg>'
}
// Show only a part of the chart. points: what has to be in it, margin in NM. Without points: the whole chart.
function frame(points,margin){
 let w=W,x=0,y=0
 if(points){
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y),[l,r,b,t]=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)]
  w=Math.min(W,Math.max(r-l+2*margin,(t-b+2*margin)*W/H))
  x=Math.max(0,Math.min(W-w,(l+r-w)/2));y=Math.max(0,Math.min(H-w*H/W,(b+t-w*H/W)/2))
 }
 now.box={x,y,w,h:w*H/W}
 $('xcMap').setAttribute('viewBox',[X(x),Y(y+now.box.h),w*K,now.box.h*K].map(n=>n.toFixed(1)).join(' '))
 // 5 NM as a measure, always in the upper left corner.
 const z=w/W,l=x+1.2*z,t=y+now.box.h-1.4*z
 $('xcScale').innerHTML=path('scale','M'+at([l,t])+'v'+(7*z).toFixed(1)+'h'+5*K+'v-'+(7*z).toFixed(1))+label(l+2.5,t-.1*z,'5 NM','small')
 units()
}
const units=()=>{const px=$('xcMap').getBoundingClientRect(),b=now.box;if(px.width)$('xcMap').style.setProperty('--u',Math.max(b.w*K/px.width,b.h*K/px.height).toFixed(3))}
// Lines lie below the words on the chart, the aircraft and the own mark lie above them.
const lift=()=>$('xcTop').replaceChildren(...$('xcLive').querySelectorAll('.plane,.guess,.wind'))
// A ring that keeps its size on the screen.
const ring=(p,cls,r)=>'<circle class="ring '+cls+'" cx="'+X(p.x)+'" cy="'+Y(p.y)+'" r="'+(r*now.box.w/W).toFixed(1)+'"/>'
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
 let squares=''
 const tint=['#5d7548','#6d8350','#7c8a52','#8b8a57','#657c50','#56704a']
 for(let i=0;i<12;i++)for(let j=0;j<12;j++){const x=i*120-150,y=j*120-150;squares+='<rect x="'+x+'" y="'+y+'" width="121" height="121" fill="'+tint[(i*5+j*3+i*j)%6]+'"/><rect x="'+(x+((i+j)%2?60:0))+'" y="'+(y+(i%3?50:0))+'" width="60" height="'+(i%2?70:50)+'" fill="'+tint[(i+j*4+2)%6]+'"/>'}
 const strips=airports.flatMap(a=>a.runways.map(([,,t,len],i)=>{const m=go(a,t+90,a.runways.length>1?i*.3:0),p=go(m,t,len/12152),q=go(m,t+180,len/12152);return 'M'+at([p.x,p.y])+'L'+at([q.x,q.y])})).join('')
 return '<svg viewBox="-100 -100 200 200" id="xcOut" role="img" aria-label="The ground that you see around the aircraft, without names"><defs><clipPath id="xcRound"><circle r="99"/></clipPath><radialGradient id="xcHaze"><stop offset=".62" stop-color="#b9c8d4" stop-opacity="0"/><stop offset="1" stop-color="#b9c8d4" stop-opacity=".92"/></radialGradient><pattern id="xcBlocks" width="16" height="14" patternUnits="userSpaceOnUse"><rect width="16" height="14" fill="#9c9a8e"/><path d="M0 0H16M0 0V14M8 0V7M0 7H16M12 7V14" stroke="#b6b2a5" stroke-width="1"/><path d="M1.5 1.5h2v3h-2zM10 3h4v2h-4zM4 9h3v3h-3zM13.5 9h1.5v3h-1.5z" fill="#76806a"/></pattern></defs><g clip-path="url(#xcRound)"><rect x="-100" y="-100" width="200" height="200" fill="#5d7548"/><g id="xcGround">'+squares+'<g id="xcThings">'+ground()
  +land.marks.map(m=>'<g class="thing" transform="translate('+X(m.x)+' '+Y(m.y)+') scale(.55)">'+symbol[m.kind]+'</g>').join('')+path('strip edge',strips)+path('strip',strips)+'</g></g><circle r="100" fill="url(#xcHaze)"/></g>'
  +'<g class="plane" transform="scale(.62)"><path d="'+SHAPE+'"/></g><circle class="rim" r="99"/></svg>'
}
const $=id=>document.getElementById(id)
// Only what is near the aircraft is drawn: the whole chart would be too much work for a phone.
let near={}
function look(p,heading,radius=R){
 const things=$('xcThings'),s=100/(radius*K)
 if(!things)return
 if(near.things!==things)near={things,list:[...things.children].map(el=>({el,box:el.getBBox(),move:el.transform.baseVal[0]?.matrix}))}
 if(!near.p||dist(near.p,p)>1){
  near.p={...p}
  const x=X(p.x),y=Y(p.y),far=9*K
  for(const {el,box:b,move:m} of near.list){const l=b.x+(m?.e??0),t=b.y+(m?.f??0);el.style.display=l>x+far||t>y+far||l+b.width<x-far||t+b.height<y-far?'none':''}
 }
 $('xcGround').setAttribute('transform','rotate('+(-heading).toFixed(2)+') scale('+s.toFixed(3)+') translate('+(-X(p.x))+' '+(-Y(p.y))+')')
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
const leg={a:{x:airports[0].x,y:airports[0].y},b:{x:airports[2].x,y:airports[2].y},wind:{from:300,kt:15},work:false}
const places=[...airports.map(a=>[a.name+' '+a.code,a]),['Cooling towers',PRACTICE],...routes.flatMap(r=>r.points.slice(1,-1).map(c=>[c.name,c]))]
// The place at a point, if it is one.
const placeAt=(p,r=.35)=>{const n=places.map(([,q],i)=>[dist(p,q),i]).sort((a,b)=>a[0]-b[0])[0];return n[0]<r?n[1]:-1}
const named=p=>places[placeAt(p)]?.[0]??'the free point'
function sums(a,b,wind,tas=TAS){
 const tc=bearing(a,b),d=dist(a,b),{wca,gs}=windOn(tc,tas,wind),min=d/gs*60
 return {tc,d,mc:norm(tc-VAR),wca,gs,th:norm(tc+wca),mh:norm(tc+wca-VAR),min,fuel:min/60*FLOW}
}
const side=w=>Math.abs(w)<.5?'none':Math.abs(Math.round(w))+'° '+(w<0?'left':'right')
// Cruising altitudes that fit the course and stay 1,000 feet above everything near the line.
const levels=(mc,top=0)=>[3500,4500,5500,6500,7500,8500].filter(h=>h%2000===(mc<180?1500:500)&&h>=top+1000).slice(0,2)
function planPage(){
 frame()
 $('xcPanel').innerHTML='<p>Drag the two ends of the plotter, or choose places. Then set the wind. The log shows each step from the chart to the heading.</p>'
  +'<div class="xcPair"><label>From<select id="xcA"></select></label><label>To<select id="xcB"></select></label></div>'
  +'<div class="xcPair"><label>Wind from <output id="xcFrom"></output><input id="xcWindFrom" type="range" min="0" max="350" step="10"></label><label>Wind speed <output id="xcKt"></output><input id="xcWindKt" type="range" min="0" max="35"></label></div>'
  +'<div class="xcTabs" role="group" aria-label="Way of working"><button data-work="0">Show the log</button><button data-work="1">Work it out yourself</button></div><div id="xcLog"></div>'
 const sync=()=>{
  for(const [id,p] of [['xcA',leg.a],['xcB',leg.b]]){
   const n=placeAt(p)
   $(id).innerHTML=(n<0?'<option value="">Free point</option>':'')+places.map(([name],i)=>'<option value="'+i+'"'+(i===n?' selected':'')+'>'+name+'</option>').join('')
  }
  $('xcWindFrom').value=leg.wind.from;$('xcWindKt').value=leg.wind.kt
  $('xcFrom').textContent=deg(leg.wind.from)+' true';$('xcKt').textContent=leg.wind.kt+' kt'
  for(const b of $('xcPanel').querySelectorAll('[data-work]'))b.setAttribute('aria-pressed',String(+b.dataset.work===+leg.work))
 }
 const draw=()=>{
  const s=sums(leg.a,leg.b,leg.wind)
  $('xcLive').innerHTML=ruler(leg.a,leg.b,'ruler halo')+ruler(leg.a,leg.b)+ticks(leg.a,leg.b)+['a','b'].map(k=>'<g class="grip" data-grip="'+k+'" transform="translate('+X(leg[k].x)+' '+Y(leg[k].y)+')"><g class="size"><circle class="hit" r="26"/><circle class="ring" r="10"/></g></g>').join('')
   +windArrow(leg.wind)
  lift()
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
  const high=highest(leg.a,leg.b),spaces=through(leg.a,leg.b)
  $('xcLog').innerHTML='<dl class="xcLog">'+row('True course <small>from the plotter</small>',deg(s.tc))+row('Variation <small>east: subtract</small>','− '+VAR+'°')+row('Magnetic course',deg(s.mc))+row('Wind correction <small>turn into the wind</small>',side(s.wca))+row('<strong>Magnetic heading</strong>','<strong>'+deg(s.mh)+'</strong>')
   +row('Distance',nm(s.d))+row('Groundspeed <small>'+TAS+' knots true airspeed</small>',Math.round(s.gs)+' kt')+row('<strong>Time</strong>','<strong>'+s.min.toFixed(0)+' min</strong>')+row('Fuel <small>at '+FLOW+' gallons per hour</small>',s.fuel.toFixed(1)+' gal')
   +row('Highest point <small>within 1 NM of the line</small>',ft(high.top)+' ft'+(high.what==='the ground'?'':', '+high.what.slice(4)))
   +row('Cruising altitude <small>course '+(s.mc<180?'0 to 179°: odd':'180 to 359°: even')+' + 500</small>',levels(s.mc,high.top).map(ft).join(' or ')+' ft')
   +row('Airspace on the line',spaces.length?spaces.map(spaceText).join('<br>'):'none on this chart')+'</dl><p class="hint">Airspeed, fuel flow and altitudes are examples. Take the real ones from the flight manual. The compass has its own error on the card beside it.</p>'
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
 now.grab=(k,p)=>{const n=places[placeAt(p,1)]?.[1];leg[k]=n?{x:n.x,y:n.y}:p;draw()}
 draw()
}
const windArrow=w=>{
 if(!w.kt)return ''
 const b=now.box,z=b.w/W
 return '<g class="wind" transform="translate('+(X(b.x+b.w)-58*z)+' '+(Y(b.y)-62*z)+')"><g transform="scale('+z.toFixed(3)+')"><circle r="42"/><g transform="rotate('+(w.from+180)+')"><path d="M0 26V-26M0 -26L-9 -12M0 -26L9 -12"/></g></g><text x="'+(42*z).toFixed(1)+'" y="'+(58*z).toFixed(1)+'" class="small end">'+deg(w.from)+' '+w.kt+' kt</text></g>'
}

// ------------------------------------------------------------------ fly: landmarks and time
let flight=null
// The checkpoint counts while the aircraft is beside it. After LATE miles it is missed.
const BESIDE=1.6,LATE=2,BOARD=.2
function newLegFlight(way=flight?.way??routes[0]){
 const route=way.points,end=route.at(-1),forecast={from:300,kt:15},plan=sums(route[0],end,forecast),high=highest(route[0],end)
 let t=0
 const eta=route.map((c,i)=>i?t+=dist(route[i-1],c)/plan.gs*60:0)
 flight={way,route,end,plan,high,alt:levels(plan.mc,high.top)[0],forecast,wind:pick([{from:340,kt:26},{from:270,kt:26},{from:20,kt:22},{from:310,kt:30},{from:250,kt:22}]),t:0,p:{x:route[0].x,y:route[0].y},heading:Math.round(plan.mh),next:1,log:[],eta:[...eta],first:[...eta],last:{t:0,p:{x:route[0].x,y:route[0].y}},worst:0,track:[{x:route[0].x,y:route[0].y}],playing:false,show:false,over:false}
}
const offLine=p=>{const [s,e]=[flight.route[0],flight.end],d=bearing(s,e),v=dist(s,p),a=(bearing(s,p)-d)*rad;return {right:v*Math.sin(a),along:v*Math.cos(a)}}
function flyPage(){
 if(!flight)newLegFlight()
 const f=flight,c=f.route[f.next]
 frame(f.route,6)
 $('xcPanel').innerHTML='<div class="xcPair one"><label>Leg<select id="xcWay">'+routes.map(r=>'<option value="'+r.id+'"'+(r===f.way?' selected':'')+'>'+r.name+', '+nm(dist(r.points[0],r.points.at(-1)))+'</option>').join('')+'</select></label></div>'
  +'<div class="xcLook"><div>'+outsidePicture()+'</div><div><dl class="xcLive" id="xcNow"></dl><p class="xcSteer" role="group" aria-label="Turn"><button data-turn="-10" aria-label="10 degrees left">−10°</button><button data-turn="-5" aria-label="5 degrees left">−5°</button><button data-turn="5" aria-label="5 degrees right">+5°</button><button data-turn="10" aria-label="10 degrees right">+10°</button></p></div></div>'
  +'<p class="xcActions"><button class="btn primary" id="xcPlay"></button><button class="btn" id="xcMark">Over the checkpoint</button><button class="btn" id="xcMinute" aria-label="Fly one minute">+1 min</button></p>'
  +'<p class="xcSay" id="xcSay" aria-live="polite"></p><div id="xcTable"></div><p class="xcMore"><label><input type="checkbox" id="xcShow"> Show my position, like the map of the G1000</label> <button class="link" id="xcAgain">New flight with another wind</button></p>'
 $('xcShow').checked=f.show
 $('xcShow').onchange=e=>{flight.show=e.target.checked;paintFlight()}
 $('xcWay').onchange=e=>{playFlight(false);newLegFlight(routes.find(r=>r.id===e.target.value));flyPage();$('xcWay').focus({preventScroll:true})}
 $('xcPlay').onclick=()=>playFlight(!flight.playing)
 $('xcMinute').onclick=()=>{playFlight(false);advance(1);paintFlight()}
 $('xcMark').onclick=mark
 $('xcAgain').onclick=()=>{playFlight(false);newLegFlight();flyPage();$('xcPlay').focus({preventScroll:true})}
 for(const b of $('xcPanel').querySelectorAll('[data-turn]'))b.onclick=()=>{flight.heading=norm(flight.heading+ +b.dataset.turn);paintFlight()}
 if(!f.log.length&&!f.t)say('You are over '+f.route[0].name+' at 10:00, on the heading from your log: '+deg(f.heading)+', at '+ft(f.alt)+' feet. The highest point near the line is '+(f.high.what==='the ground'?'ground of ':f.high.what+', ')+ft(f.high.top)+' feet. The forecast wind was '+deg(f.forecast.from)+' at '+f.forecast.kt+' knots, but the real wind is different. Fly, look outside, and compare with the chart. First checkpoint: '+c.name+'. '+c.look)
 else if(f.over)finish()
 else say('Next checkpoint: '+c.name+'. '+c.look)
 paintFlight()
}
function advance(min){
 const f=flight
 if(f.over)return
 f.t+=min
 f.p=drift(f.p,f.heading+VAR,TAS,f.wind,min)
 const o=offLine(f.p),out=f.p.x<0||f.p.y<0||f.p.x>W||f.p.y>H
 if(o.along<dist(f.route[0],f.end))f.worst=Math.max(f.worst,Math.abs(o.right))
 if(dist(f.p,f.track.at(-1))>.4)f.track.push({...f.p})
 const c=f.route[f.next]
 if(o.along-offLine(c).along>LATE||out){
  f.log.push({name:c.short,eta:f.eta[f.next],missed:true})
  playFlight(false)
  if(f.next===f.route.length-1||out){f.over=true;finish();return}
  f.next++
  const n=f.route[f.next]
  say('You have passed “'+c.name+'” without noting it. '+(Math.abs(o.right)>3?'You are far from the line. ':'')+'Next: '+n.name+'. '+n.look)
 }
}
function mark(){
 const f=flight
 if(f.over)return
 const c=f.route[f.next],o=offLine(f.p)
 if(Math.abs(o.along-offLine(c).along)>BESIDE||Math.abs(o.right)>4){say('This is not “'+c.name+'”. '+c.look+' Planned at '+clock(f.eta[f.next])+', now it is '+clock(f.t)+'.');return}
 const min=f.t-f.last.t,gs=dist(f.last.p,f.p)/min*60,off=f.t-f.eta[f.next]
 f.log.push({name:c.short,eta:f.eta[f.next],time:f.t,off,right:o.right,gs})
 f.last={t:f.t,p:{...f.p}}
 const late=Math.round(off)
 let text='<strong>'+c.short+' at '+clock(f.t)+'</strong>, '+(late?Math.abs(late)+(Math.abs(late)===1?' minute ':' minutes ')+(late>0?'late':'early'):'on time')+'. You are '+(Math.abs(o.right)<.4?'on the line':Math.abs(o.right).toFixed(1)+' NM '+(o.right>0?'right':'left')+' of the line')+'. Groundspeed on this leg: '+Math.round(gs)+' knots. '
 f.next++
 playFlight(false)
 if(f.next===f.route.length){f.over=true;finish(text);return}
 let t=f.t,from=f.p
 for(let i=f.next;i<f.route.length;i++){t+=dist(from,f.route[i])/gs*60;f.eta[i]=t;from=f.route[i]}
 const n=f.route[f.next],last=f.next===f.route.length-1,{wca}=windOn(bearing(f.p,n),TAS,f.wind),want=norm(bearing(f.p,n)+wca-VAR)
 say(text+'New estimate: '+n.short+' '+clock(f.eta[f.next])+(last?'':', '+f.end.short+' '+clock(f.eta.at(-1)))+'. Next: '+n.look+' Which heading now? <button class="link" id="xcHint">Show the heading</button>')
 $('xcHint').onclick=()=>{$('xcHint').outerHTML='<span>'+n.short+' lies on the magnetic course '+deg(bearing(f.p,n)-VAR)+'. The wind pushes you '+Math.abs(Math.round(wca))+'° to the '+(wca<0?'right':'left')+', so steer about <strong>'+deg(want)+'</strong>.</span>'}
 paintFlight()
}
function finish(before=''){
 const f=flight,all=f.route.length-1,hits=f.log.filter(l=>!l.missed),near=f.worst<=3,time=hits.length===all&&hits.every(l=>Math.abs(l.off)<=5),most=Math.round(Math.max(0,...hits.map(l=>Math.abs(l.off))))
 say(before+'<strong>'+(near&&time?'Within the limits.':'Not yet within the limits.')+'</strong> Farthest from the line: '+f.worst.toFixed(1)+' NM, the limit is 3. Checkpoints noted: '+hits.length+' of '+all+', '+(hits.length?'largest error '+most+(most===1?' minute':' minutes')+', the limit is 5. ':'')+'The real wind was '+deg(f.wind.from)+' at '+f.wind.kt+' knots.')
 paintFlight()
}
function playFlight(on){
 flight.playing=on&&!flight.over
 cancelAnimationFrame(now.frame)
 if(flight.playing){
  let old=performance.now()
  const tick=t=>{
   if(!flight.playing)return
   advance(Math.min(.2,(t-old)/1000)*BOARD);old=t
   paintFlight()
   if(flight.playing)now.frame=requestAnimationFrame(tick)
  }
  now.frame=requestAnimationFrame(tick)
 }
 if($('xcPlay'))playButton()
}
const playButton=()=>{const b=$('xcPlay'),t=flight.playing?'Pause':flight.t?'Fly on':'Fly';if(b.textContent!==t)b.textContent=t;b.disabled=$('xcMark').disabled=$('xcMinute').disabled=flight.over}
function paintFlight(){
 const f=flight,r=f.route
 if(!$('xcNow'))return
 const {right}=offLine(f.p)
 $('xcLive').innerHTML=strip(r[0],f.end)+ruler(r[0],f.end,'ruler halo')+ruler(r[0],f.end)+ticks(r[0],f.end)+r.map((c,i)=>i&&i<r.length-1?ring(c,i===f.next?'next':'',17):'').join('')
  +(f.show||f.over?'<path class="track" d="M'+[...f.track,f.p].map(p=>at([p.x,p.y])).join('L')+'"/>'+plane(f.p,f.heading+VAR):'')
 lift()
 look(f.p,f.heading+VAR)
 $('xcNow').innerHTML=row('Time',clock(f.t))+row('Heading',deg(f.heading))+row('Altitude',ft(f.alt)+' ft')+row('Airspeed',TAS+' kt')+row('Next',f.over?'–':r[f.next].short+' '+clock(f.eta[f.next]))+(f.show?row('Groundspeed',Math.round(dist({x:0,y:0},drift({x:0,y:0},f.heading+VAR,TAS,f.wind,60)))+' kt')+row('Off the line',Math.abs(right).toFixed(1)+' NM '+(right>0?'right':'left')):'')
 $('xcTable').innerHTML='<table><thead><tr><th>Checkpoint</th><th>Plan</th><th>Actual</th><th>Error</th></tr></thead><tbody>'+r.slice(1).map((c,i)=>{const l=f.log[i];return '<tr'+(i+1===f.next&&!f.over?' class="now"':'')+'><td>'+c.short+'</td><td>'+clock(f.first[i+1])+(Math.round(f.eta[i+1])!==Math.round(f.first[i+1])?' → '+clock(f.eta[i+1]):'')+'</td><td>'+(l?l.missed?'missed':clock(l.time):'')+'</td><td>'+(l&&!l.missed?(Math.round(l.off)>0?'+':Math.round(l.off)<0?'−':'')+Math.abs(Math.round(l.off))+' min':'')+'</td></tr>'}).join('')+'</tbody></table>'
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
// The last places that the pilot knew.
const known=[['the cooling towers',38.3455,-121.1225],['Ione',38.3527,-120.9327],['Galt',38.2546,-121.2999],['Rancho Murieta airport',38.4868,-121.1028],['Franklin Field',38.304,-121.4293],['Rio Vista airport',38.1934,-121.7036],['Walnut Grove',38.2421,-121.5116],['Camanche Dam',38.225,-121.022],['Folsom Dam',38.7077,-121.1566],['Lincoln airport',38.9092,-121.3513]].map(([name,...g])=>({name,...geo(...g)}))
const busy=space.filter(s=>s.kind!=='A')
function newLost(){
 let c,heading,min,wind,p,tries=0
 do{
  c=pick(known);heading=Math.floor(Math.random()*36)*10;min=5+Math.floor(Math.random()*4)
  wind={from:Math.floor(Math.random()*36)*10,kt:16+Math.floor(Math.random()*12)}
  p=drift(c,heading+VAR,TAS,wind,min)
 }while(++tries<900&&(p.x<5||p.y<5||p.x>W-5||p.y>H-5||busy.some(s=>inside(p,s.ring))||airports.some(a=>dist(a,p)<3)||dist(c,p)<7||seen(p,FAR)<4))
 lost={c,heading,min,wind,p,spin:0,did:[],aids:[],guess:null,over:false}
}
// How many different things are in view from a point.
let views=null
const seen=(p,r)=>{
 views??=[...land.rivers,...land.lakes,...land.canal,...land.highways,...land.rails].map(([,d])=>trace(d).flatMap(l=>l.flatMap((a,i)=>l[i+1]?along(a,l[i+1]):[a]))).concat([...land.towns.map(([,x,y])=>({x,y})),...airports,...fields,...land.marks].map(q=>[q]))
 return views.filter(l=>l.some(q=>dist(p,q)<r*.8)).length
}
function lostPage(){
 if(!lost)newLost()
 const l=lost
 frame([l.c],22)
 $('xcPanel').innerHTML='<div class="xcLook"><div>'+outsidePicture()+'</div><div><p>Haze. At '+clock(20)+' you were over <strong>'+l.c.name+'</strong>, then you flew heading <strong>'+deg(l.heading)+'</strong> for <strong>'+l.min+' minutes</strong> at '+TAS+' knots. The wind is stronger than forecast. Nothing outside looks as it should.</p></div></div>'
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
  const k=b.dataset.aid,s=stations.find(s=>s.id===k)
  l.aids=l.aids.includes(k)?l.aids.filter(x=>x!==k):[...l.aids,k]
  if(l.aids.includes(k))say(s?'You are on the radial '+deg(bearing(s,l.p)-s.var)+' of '+s.name+', '+s.mhz+' MHz. One bearing gives a line, two give a point.':'Dead reckoning: '+nm(TAS*l.min/60)+' from '+l.c.name+' on the true heading '+deg(l.heading+VAR)+'. The unknown wind makes a circle around that point.')
  paintLost()
 }
 now.tap=p=>{if(!l.over){l.guess=p;paintLost()}}
 now.guess=()=>l.guess??{x:l.c.x,y:l.c.y}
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
const fromField=p=>{const a=[...airports].sort((a,b)=>dist(a,p)-dist(b,p))[0];return Math.round(dist(a,p))+' miles '+toward(bearing(a,p))+' of '+a.name}
function paintLost(){
 const l=lost,dr=go(l.c,l.heading+VAR,TAS*l.min/60)
 if(!$('xcPanel').querySelector('[data-five]'))return
 $('xcLive').innerHTML=ring(l.c,'',17)
  +(l.aids.includes('dr')?ruler(l.c,dr,'aid')+'<circle class="aid" cx="'+X(dr.x)+'" cy="'+Y(dr.y)+'" r="'+28*l.min/60*K+'"/>':'')
  +stations.filter(s=>l.aids.includes(s.id)).map(s=>ruler(s,go(s,bearing(s,l.p),80),'aid blue')).join('')
  +(l.over?ruler(l.guess,l.p,'aid')+plane(l.p,l.heading+VAR):'')
  +(l.guess?'<g class="guess" transform="translate('+X(l.guess.x)+' '+Y(l.guess.y)+')"><g class="size"><path d="M-15 0H-5M5 0H15M0 -15V-5M0 5V15"/><circle r="8"/></g></g>':'')
 lift()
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
const SMOKE='It lies in the smoke. You would not see the runway.'
// where: north on the way to Lincoln, south in the practice area. no: airports that do not suit. tower: only with a tower.
// urgent: every runway counts, also one that the school does not use for normal landings.
const scenarios=[
 {where:'north',say:'Lincoln calls on the radio: an aircraft with a flat tyre blocks the runway, for one hour at least.',no:{lhm:'The runway is blocked.'}},
 {where:'north',say:'A grass fire burns beside McClellan. Smoke covers that field and Lincoln.',no:{mcc:SMOKE,lhm:SMOKE}},
 {where:'south',say:'Mather has closed its runways for two hours. Where do we land?',no:{mhr:'The runways are closed.'}},
 {where:'south',say:'Smoke lies over Sacramento and everything north of it. Franklin is closed.',no:{f72:'It is closed.',mhr:SMOKE,sac:SMOKE,mcc:SMOKE,lhm:SMOKE,dwa:SMOKE}},
 {where:'south',say:'Smoke lies over Sacramento and everything north of it. Franklin is closed, and low clouds hide the hills in the east.',no:{f72:'It is closed.',jaq:'It lies in the hills, in the clouds.',mhr:SMOKE,sac:SMOKE,mcc:SMOKE,lhm:SMOKE,dwa:SMOKE}},
 {say:'Your passenger has strong chest pain and needs a doctor.',no:{},tower:true},
 {say:'The engine runs rough, and the checklist does not help. Land as soon as possible.',no:{},urgent:true}]
function newDivert(from){
 const way=routes[0].points,dir=bearing(way[0],way.at(-1)),north=!from&&Math.random()<.4
 const p=from?{x:from.x,y:from.y}:north?go(go(way[0],dir,8+Math.random()*7),dir+90,.4+Math.random()*1.2):go(PRACTICE,Math.random()*360,Math.random()*4)
 // Only a case that leaves an airport to go to.
 const s=pick(scenarios.filter(s=>(from||!s.where||s.where===(north?'north':'south'))&&airports.some(a=>!objection(s,a)&&dist(a,p)>4)))
 divert={p,now:{...p},from:!!from,north,s,heading:north?sums(way[0],way.at(-1),{from:300,kt:15}).th:Math.floor(Math.random()*36)*10,wind:{from:Math.floor(Math.random()*36)*10,kt:10+Math.floor(Math.random()*14)},low:{from:Math.floor(Math.random()*36)*10,kt:6+Math.floor(Math.random()*9)},stage:0,field:null,wrong:0,marks:{},did:[],alt:3500,plotter:false}
}
// Why an airport does not suit. Nothing means that it does.
function objection(s,a){
 if(s.no[a.id])return s.no[a.id]
 if(s.tower&&!a.tower)return 'It has no tower. At an airport with a tower, the controllers call an ambulance while you still fly.'
 if(a.drill&&!s.urgent)return 'The school uses it only to practice emergency landings.'
 if(a.len<3000)return 'The runway has only '+ft(a.len)+' feet. The school asks for 3,000 at least.'
 return ''
}
const against=a=>objection(divert.s,a)
const suited=()=>airports.filter(a=>!against(a)&&dist(a,divert.p)>4).sort((a,b)=>dist(a,divert.p)-dist(b,divert.p))
const rows=list=>'<dl class="xcLog">'+list.map(([n,v])=>row(n,v)).join('')+'</dl>'
function divertPage(){
 if(!divert)newDivert()
 // Whoever comes back to the page begins the open part again.
 if(!divert.stage)Object.assign(divert,{field:null,wrong:0})
 if(divert.stage===2)Object.assign(divert,{did:[],order:false})
 const d=divert,a=d.field,stageNames=['Choose','First three','Turn','Second three','Arrive']
 now.field=null
 if(d.stage)frame([d.p,a],7);else frame()
 $('xcPanel').innerHTML='<ol class="xcWay">'+stageNames.map((n,i)=>'<li'+(i===d.stage?' aria-current="step"':i<d.stage?' class="done"':'')+'>'+n+'</li>').join('')+'</ol><p class="xcPilot"><strong>'+(d.s.urgent||d.s.tower?'In flight:':'Check pilot:')+'</strong> <q>'+d.s.say+'</q></p><div id="xcPart"></div><p class="xcSay" id="xcSay" aria-live="polite"></p>'
 const part=$('xcPart'),next=(text,i=d.stage+1)=>{
  $('xcSay').insertAdjacentHTML('beforeend',actions(['xcNext',text,1]))
  $('xcNext').onclick=()=>{d.stage=i;divertPage();$('xcPart').querySelector('input,button,select')?.focus({preventScroll:true})}
  $('xcNext').focus({preventScroll:true})
 }
 if(d.stage===0){
  part.innerHTML='<p>'+(d.from?'':d.north?'You are on the way from Mather to Lincoln. ':'You are in the practice area. ')+'Where do you go? Tap an airport on the chart or choose it here. Below each name stand the elevation and the longest runway.</p><p class="xcAids">'+airports.map(x=>'<button data-to="'+x.id+'">'+x.name+' <small>'+x.code+'</small></button>').join('')+'</p>'
  const choose=x=>{
   if(d.stage||d.field)return
   const no=against(x),best=suited()[0]
   if(no||dist(x,d.p)<=4){d.wrong++;part.querySelector('[data-to="'+x.id+'"]').disabled=true;say('<strong>Not '+x.name+'.</strong> '+(no||'You are almost over it: too high and too close. Choose the next one.'));return}
   d.field=x
   say('<strong>'+x.name+'.</strong> '+(x===best?'The nearest airport that suits.':'It suits, but '+best.name+' is nearer: '+nm(dist(best,d.p))+' instead of '+nm(dist(x,d.p))+'.')+' It lies to the '+toward(bearing(d.p,x))+'. '+x.note+' In a real emergency, turn there now and do the sums on the way.')
   for(const b of part.querySelectorAll('button'))b.disabled=true
   paintDivert();next('Course, distance, altitude')
  }
  for(const b of part.querySelectorAll('[data-to]'))b.onclick=()=>choose(airports.find(x=>x.id===b.dataset.to))
  now.field=id=>choose(airports.find(x=>x.id===id))
 }
 if(d.stage===1){
  const s=sums(d.p,a,d.wind),high=highest(d.p,a),top=high.top,need=Math.max(top+1000,a.tpa),heights=[2500,3500,4500,5500,6500,7500],fit=h=>h%2000===(s.mc<180?1500:500),low=Math.min(a.elev,300)
  const spaces=through(d.p,a)
  part.innerHTML='<p>To '+a.name+'. Estimate first. The compass roses stand 4° off today’s variation, which is close enough here. One tick on the vertical lines is 1 NM. <button class="link" id="xcPlot">Lay the plotter on the chart</button></p><div id="xcBox"></div>'
  $('xcPlot').onclick=()=>{d.plotter=true;$('xcPlot').outerHTML='<strong>The plotter reads true course '+deg(s.tc)+' and '+nm(s.d)+'.</strong> Variation '+VAR+'° east.';paintDivert()}
  questions($('xcBox'),[
   {name:'Magnetic course',unit:'°',answer:s.mc,off:10,angle:true,how:'True '+deg(s.tc)+' − '+VAR+'° = '+deg(s.mc)+'.'},
   {name:'Distance',unit:'NM',answer:s.d,off:Math.max(2,s.d*.12),how:nm(s.d)+'.'},
   {name:'Altitude',unit:'ft',options:heights,judge:v=>{
    const rule='Magnetic course '+deg(s.mc)+': '+(s.mc<180?'odd':'even')+' thousands + 500 when you are more than 3,000 feet above the ground.'
    const good=heights.filter(h=>h>=need&&(h-low<=3000||fit(h)))
    d.alt=good.includes(v)?v:good.find(fit)??good[0]
    const peak=high.what==='the ground'?'the ground within 1 NM of the line reaches '+ft(top)+' feet.':high.what+' reach '+ft(top)+' feet, close to the line.'
    if(v<need)return [false,'Too low: '+peak+' '+ft(d.alt)+' works.']
    if(!(v>=need))return [false,'Note that '+peak+' '+ft(d.alt)+' works.']
    if(v-low<=3000)return [true,'Less than 3,000 feet above the ground, so the rule for cruising altitudes does not apply yet. Check clouds and airspace.']
    return [fit(v),rule+(fit(v)?'':' '+ft(d.alt)+' works.')]}}
  ],marks=>{d.marks[1]=marks;d.plotter=true;say('Wind '+deg(d.wind.from)+' at '+d.wind.kt+' knots: steer '+deg(s.mh)+'.'+(spaces.length?' On the way: '+spaces.map(spaceText).join('; ')+'.'+(spaces.some(x=>x.kind!=='A')?' Talk to the controller before you enter Class C or D.':' Many training flights: look out.'):''));paintDivert();next('Turn')})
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
  // The runway with the best headwind, if it is long enough.
  const low=d.low,ends=a.runways.flatMap(([p,q,t,len,turns])=>[{no:p,t,len,turns:turns[0]},{no:q,t:norm(t+180),len,turns:turns[1]}]).map(e=>({...e,head:Math.cos((e.t-low.from)*rad)})).sort((p,q)=>q.head-p.head),end=ends.find(e=>e.len>=3000),left=end.turns==='L',t=end.t
  const comes=bearing(a,d.p),angle=turnOf(t,comes),same=left?angle<0:angle>0,along=Math.abs(Math.sin(angle*rad))<.3
  d.now=go(a,comes,Math.min(8,dist(a,d.p)*.6));if(!d.done)paintDivert()
  part.innerHTML='<p><strong>4 A:</strong> weather, altimeters, avionics, approach briefing. <strong>F S L C:</strong> fuel selector to the fuller tank, safety harnesses, landing light, checklist.</p>'
   +rows([['Weather',a.weather||'no report on the radio: look at the windsock'],[a.tower?'Tower':'Common frequency',a.radio],['Wind at '+a.name,deg(low.from-VAR)+' at '+low.kt+' kt'],['Runway in use',end.no+', '+(left?'left':'right')+' traffic'+(ends[0]===end||ends[0].head-end.head<.15?'':'<br><small>'+ends[0].no+' faces the wind better, but it has only '+ft(ends[0].len)+' feet</small>')],['You come from the',toward(comes)]])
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
 const d=divert,a=d.field,way=routes[0].points
 $('xcLive').innerHTML=(d.stage<2&&d.north?ruler(way[0],way.at(-1),'ruler faint'):'')+(a?(d.plotter||d.stage>1?ruler(d.p,a,'ruler halo')+ruler(d.p,a)+ticks(d.p,a):'')+ring(a,'next',26):'')+(d.stage?windArrow(d.wind):'')+plane(d.stage===4?d.now:d.p,d.stage===4?bearing(d.now,a):d.heading)
 lift()
}
// The pattern from above: true north is up. t: landing direction, comes: where the aircraft comes from.
function entryPicture(t,left,comes,direct){
 const S=33,u=go({x:0,y:0},t,1),s=go({x:0,y:0},t+(left?-90:90),1),v=(a,b)=>({x:u.x*a+s.x*b,y:u.y*a+s.y*b}),P=p=>(p.x*S).toFixed(1)+' '+(-p.y*S).toFixed(1),path=l=>'M'+l.map(P).join('L')
 const you=go({x:0,y:0},comes,3.3),mid=v(0,.9),entry=v(1.15,2.05),far=v(.75,2.9)
 return '<svg class="xcEntry" viewBox="-130 -130 260 260" role="img" aria-label="The way into the pattern, seen from above"><path class="strip" d="'+path([v(-.4,0),v(.4,0)])+'"/><path class="circuit" d="'+path([v(1.1,.9),v(-1.3,.9),v(-1.3,0),v(-.4,0)])+'"/><path class="in" d="'+path(direct?[you,entry,mid]:[you,v(0,0),far,entry,mid])+'"/><circle cx="'+P(you).replace(' ','" cy="')+'" r="6"/><text x="0" y="-117">N</text></svg>'
}

// ------------------------------------------------------------------ the page
const now={step:'',frame:0,tap:null,grab:null,field:null,guess:null,box:{x:0,y:0,w:W,h:H}}
const pages={plan:planPage,fly:flyPage,lost:lostPage,divert:divertPage}
// The point of the chart below a finger or the mouse. It stays inside the part that is shown.
const keep=p=>{const b=now.box;return {x:Math.max(b.x+.5,Math.min(b.x+b.w-.5,p.x)),y:Math.max(b.y+.5,Math.min(b.y+b.h-.5,p.y))}}
function spot(e){
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('xcMap').getScreenCTM().inverse())
 return keep({x:p.x/K,y:H-p.y/K})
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
   const p=now.guess();now.tap(keep({x:p.x+d[0],y:p.y+d[1]}))
  })
  // Words and symbols keep their size on a small screen.
  sizes=new ResizeObserver(units)
  sizes.observe($('xcChart'))
 }
 $('xcMap').dataset.step=step
 $('xcChart').parentElement.dataset.step=step
 pages[step]()
}
function close(){cancelAnimationFrame(now.frame);if(flight)flight.playing=false;now.step=''}
window.crossCountry={steps,check,facts,open,close,
 // For the tests.
 tools:{sums,windOn,dist,bearing,drift,routes,airports,stations,space,land,scenarios,highest,through,trace,inside,norm,VAR,get box(){return now.box},get flight(){return flight},get lost(){return lost},get divert(){return divert},advance,paintFlight,suited,against,newDivert,newLost,newLegFlight}}
}
