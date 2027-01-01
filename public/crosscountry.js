'use strict'
// Map exercise for the page #crosscountry: plan a leg, fly it from checkpoint to checkpoint, find your position when you
// are lost, and go to another airport. It covers the tasks VI.A, VI.C and VI.D of the FAA test standards, in the order of
// the school's stage 2 check.
//
// The chart is the FAA's San Francisco Sectional, cut out around Mather: north to Lincoln and McClellan, south from the
// practice area to Franklin, Rio Vista and Westover Amador. It is free to use. A new edition comes every 56 days:
// make-chart.py in the main folder says how to renew it. The page shows the dates, and it says when the chart is out of date.
//
//   Airports, VOR stations            compared with the chart and the Chart Supplement of 24 December 2026
//   Airspace                          FAA airport data (NASR). Used for the log, the chart shows it itself
//   Masts and towers                  FAA obstacle file, 28 December 2026
//   The view outside                  pictures of the satellite Sentinel-2, free to use with the line below the view.
//                                     make-view.py in the main folder cuts them
//   Water, railways, roads            U.S. Geological Survey and Natural Earth, free to use. The lines that the button
//                                     on the view shows. They lie within about 0.1 NM of the picture
//   Practice area                     its place is known, its limits are not: the circle is only approximate
//
//   geo(lat, lon)   turns latitude and longitude into x, y: nautical miles to the right and up from the lower left corner.
//                   The top of the chart is true north
//   land, space     drawn lines as SVG paths: 20 units are 1 NM, y counts down from the top. They need no change by hand
//   land.ground     highest ground in each square of 1 NM, one letter per square: 0 to 9, a to z, A to Z for 0, 100, 200 … ft
//   VAR             variation today in degrees, east is positive. `var` of a station: the variation its radials stand on
//   airports        runways: [two names, true heading of the first, length in feet, L or R traffic for each of them,
//                   latitude and longitude of both ends]
//                   tpa: pattern altitude in the Chart Supplement (pub:true). Where it gives none, the school's rule: 1,000 ft above
//                   the field, rounded up to the next 100. cross: what to mind when you cross over the field
//   routes          the legs to fly: start, checkpoints and destination. They lie on one line, within half a mile
//   scenarios       the cases of the diversion, with the airports that do not suit and why
//   check           the cards "In the check", like `check` in maneuvers.js
//   facts           blocks as in numbers.js: [title, [document, page], rows or steps]
//
// Order of trust: the school's procedures, its training manual, then the FAA books. Call the school only "the school".
{
const ACS='FAA test standards, private pilot (ACS-6C)',TRAINING='School training manual Rev. 10',OPERATIONS='Flight operations manual Rev. 09',HANDBOOK='FAA pilot handbook',AIM='FAA information manual (AIM)',SUPPLEMENT='FAA Chart Supplement',GUIDE='FAA chart guide',FLYING='FAA airplane flying handbook',RULE='14 CFR',COMMON='General training knowledge'
const W=57,H=56,VAR=13,TAS=120,FLOW=10
const geo=(lat,lon)=>({x:(lon+121.9)*47.102,y:(lat-38.03)*59.938})
// The picture of the chart, and where its edges lie in nautical miles from the corner of geo(). make-chart.py has the same numbers.
const chart={file:'charts/mather.webp',name:'San Francisco Sectional',from:'2026-12-24',to:'2027-02-18',left:-5,right:63,bottom:-4,top:61,scale:46}
// The pictures of the view outside: count x count squares, each of them side NM wide. make-view.py has the same numbers.
const outside={folder:'charts/view/',day:'2026-05-13',side:12,count:5}
const airports=[
 {id:'mhr',code:'KMHR',name:'Mather',at:[38.5553,-121.2972],elev:98,tpa:1098,pub:true,tower:true,radio:'120.65',weather:'118.325',runways:[['04R','22L',54,11301,'RL',[38.54471,-121.31352],[38.56308,-121.28167]],['04L','22R',54,6081,'LR',[38.55299,-121.30507],[38.56288,-121.28793]]],note:'Heavy transports use the long runway: mind their wake turbulence.'},
 {id:'mcc',code:'KMCC',name:'McClellan',at:[38.6676,-121.4006],elev:77,tpa:1153,pub:true,radio:'122.975',weather:'125.975',runways:[['16','34',180,10599,'RL',[38.68219,-121.40058],[38.65309,-121.40062]]],note:'The Class C shelf of Sacramento lies above it, from 1,600 to 4,100 feet. Talk to approach before you enter it, or stay below.'},
 {id:'lhm',code:'KLHM',name:'Lincoln',at:[38.9092,-121.3513],elev:121,tpa:1200,radio:'123.0',weather:'124.25',runways:[['15','33',165,6001,'LL',[38.91713,-121.35401],[38.90119,-121.34866]]],note:'Parachutes and powered parachutes are possible here.',cross:'Parachutes are possible here. Ask on the frequency first, and stay away while they come down.'},
 {id:'f72',code:'F72',name:'Franklin',at:[38.304,-121.4293],elev:23,tpa:1100,radio:'122.9',weather:'',runways:[['18','36',194,3123,'LR',[38.31049,-121.42781],[38.30218,-121.43047]],['09','27',104,3031,'RL',[38.30262,-121.43459],[38.30058,-121.42435]]],note:'Do not fly over the detention facility on the east side. Students and helicopters train here.',cross:'Do not fly over the detention facility on the east side.'},
 {id:'o88',code:'O88',name:'Rio Vista',at:[38.1934,-121.7036],elev:23,tpa:1100,radio:'122.725',weather:'127.075',runways:[['07','25',86,4199,'LR',[38.19345,-121.70956],[38.19431,-121.69499]],['15','33',160,2199,'LR',[38.19527,-121.70754],[38.18960,-121.70493]]],note:'Runway 15/33 has only 2,199 feet: too short for the school.'},
 {id:'jaq',code:'KJAQ',name:'Westover Amador',at:[38.3768,-120.7939],elev:1693,tpa:2700,radio:'122.725',weather:'121.125',runways:[['01','19',22,3401,'LL',[38.37247,-120.79613],[38.38113,-120.79169]]],note:'The field lies in the hills at 1,693 feet. Runway 19 is the preferred runway.'},
 {id:'riu',code:'KRIU',name:'Rancho Murieta',at:[38.4868,-121.1028],elev:144,tpa:944,pub:true,radio:'122.8',weather:'',runways:[['04','22',53,3798,'RL',[38.48363,-121.10809],[38.48990,-121.09748]]],note:'Power poles stand beside the runway.',drill:true},
 {id:'sac',code:'KSAC',name:'Executive',at:[38.5129,-121.4933],elev:23,tpa:1023,pub:true,tower:true,radio:'119.5',weather:'118.075',runways:[['02','20',33,5503,'LL',[38.50521,-121.50073],[38.51786,-121.49022]],['12','30',133,3837,'LL',[38.51836,-121.49507],[38.51116,-121.48529]]],note:'It has its own Class D airspace, which meets that of Mather in the east. Class C begins north of it.'},
 {id:'dwa',code:'KDWA',name:'Yolo County',at:[38.5794,-121.8569],elev:100,tpa:1100,radio:'123.0',weather:'125.775',runways:[['16','34',180,6000,'RL',[38.58762,-121.85687],[38.57114,-121.85702]]],note:'Parachutes come down east of the field.',cross:'Parachutes come down east of the runway. Ask on the frequency first, and stay away while they come down.'}
].map(a=>({...a,...geo(...a.at),len:Math.max(...a.runways.map(r=>r[3]))}))
// Other airports, for the lines in the view outside. runs: both ends of each runway.
const fields=[
 {name:'Sacramento Intl',at:[38.69544,-121.59078],runs:[[[38.70714,-121.58006],[38.68351,-121.58046]],[[38.70734,-121.60108],[38.68373,-121.60147]]]},
 {name:'University',at:[38.53146,-121.78646],runs:[[[38.53582,-121.78639],[38.52710,-121.78654]]]},
 {name:'Watts-Woodland',at:[38.67388,-121.87208],runs:[[[38.67875,-121.86992],[38.66900,-121.87425]]]},
 {name:'Rio Linda',at:[38.67500,-121.44544],runs:[[[38.67859,-121.44513],[38.67140,-121.44577]]]},
 {name:'Cameron Park',at:[38.68400,-120.98753],runs:[[[38.68847,-120.99171],[38.67950,-120.98333]]]},
 {name:'Auburn',at:[38.95482,-121.08173],runs:[[[38.95430,-121.08820],[38.95534,-121.07526]]]},
 {name:'Placerville',at:[38.72423,-120.75331],runs:[[[38.72178,-120.75941],[38.72668,-120.74720]]]},
 {name:'Georgetown',at:[38.92111,-120.86481],runs:[[[38.92520,-120.86470],[38.91702,-120.86490]]]},
 {name:'Lodi',at:[38.20244,-121.26914],runs:[[[38.20312,-121.27610],[38.20271,-121.26377]],[[38.20350,-121.27017],[38.19968,-121.26528]]]},
 {name:'Kingdon',at:[38.09187,-121.35833],runs:[[[38.09566,-121.36299],[38.08810,-121.35364]]]},
 {name:'Lodi Airpark',at:[38.08409,-121.31634],runs:[[[38.08405,-121.3184],[38.08399,-121.3119]]]}
].map(f=>({...f,...geo(...f.at)}))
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
  {name:'American River',short:'River',x:27.98,y:34.85,look:'The river makes wide bends through the houses, with a green golf course on its bank. On the chart it is the thin line through the word Carmichael. Before it, you cross the wide US 50 and a railway. Here the chart draws only the railway.'},
  {name:'Interstate 80 and the rail yard',short:'Rail yard',x:27.3,y:40.6,look:'You cross the interstate first. Less than a mile farther, a very wide rail yard lies ahead on the left. The chart shows two railway lines close together, and just before them only a short grey piece of the interstate. The long runway of McClellan is 4 to 5 miles away, left and a little behind.'},
  {name:'Hotel tower north of Roseville',short:'Hotel tower',x:26.35,y:48.4,look:'The houses, yellow on the chart, have ended. A little more than a mile to the right stands a group of tall things. The highest is the hotel tower of a casino, 472 (339) on the chart: feet above the sea, and above the ground. UC beside it means under construction or not yet verified. The landfill below you and the two round fields beside it are not on the chart.'},
  {name:'Lincoln airport',short:'Lincoln',...geo(38.9092,-121.3513),look:'Highway 65 makes a curve around the field. The town lies to the east.'}]},
 {id:'o88',name:'Practice area to Rio Vista',points:[
  {name:'the cooling towers',short:'Towers',...geo(38.3455,-121.1225)},
  {name:'Highway 99 north of Galt',short:'Highway 99',x:27.5,y:15.87,look:'A highway with four lanes and, half a mile farther, a railway. The houses of Galt begin close to the left, but the chart shows the town in yellow 2 to 3 miles to the left.'},
  {name:'Interstate 5 and the two rivers',short:'I-5',x:21.2,y:13.77,look:'You cross a railway first, and the interstate less than a mile farther. Between them two rivers meet, just to the left. Look ahead: your line runs right through the group of TV masts, up to 2,051 feet high. Stay well above them.'},
  {name:'Sacramento River',short:'River',x:16.1,y:12.07,look:'The large river turns from west to south. The chart draws it here only as a thin line between two grey levees. Two miles farther comes a narrower river, and wide blue water after 5 miles. Neither of them is this checkpoint.'},
  {name:'Rio Vista airport',short:'Rio Vista',...geo(38.1934,-121.7036),look:'About 2 miles before the field you cross a wide ship channel. It joins the river farther south, beside the town with its bridge. Wind turbines stand in the hills ahead on the left.'}]},
 {id:'f72',name:'Practice area to Franklin',points:[
  {name:'the cooling towers',short:'Towers',...geo(38.3455,-121.1225)},
  {name:'Folsom South Canal',short:'Canal',x:33.5,y:18.37,look:'A canal with smooth curves, made by people: it looks different from the winding creeks. A road and a railway are close.'},
  {name:'Highway 99 and the railway',short:'Highway 99',x:27.1,y:17.27,look:'A highway with four lanes and, half a mile farther, the railway.'},
  {name:'Cosumnes River',short:'River',x:24.7,y:16.86,look:'A river in many small bends, with trees on both sides.'},
  {name:'Franklin Field',short:'Franklin',...geo(38.304,-121.4293),look:'The strips form a triangle, but only two of them are runways, and the chart shows just these two. Past the field comes a railway, and about a mile farther Interstate 5.'}]},
 {id:'jaq',name:'Practice area to Westover Amador',points:[
  {name:'the cooling towers',short:'Towers',...geo(38.3455,-121.1225)},
  {name:'Ione',short:'Ione',x:45.5,y:20,look:'A small town where the first hills begin. Two highways meet there. Two large white ovals of buildings lie about a mile to the left, and large white pits to the right.'},
  {name:'Westover Amador airport',short:'Amador',...geo(38.3768,-120.7939),look:'One runway on a ridge, just past highway 49, between Sutter Creek in the north and Jackson in the south.'}]}]
const land={
 // Towns: [name, latitude, longitude]
 towns:[['Sacramento',38.585,-121.47],['Roseville',38.7521,-121.288],['Folsom',38.678,-121.1761],['Elk Grove',38.4088,-121.3716],['Woodland',38.6785,-121.7733],['Davis',38.5449,-121.7405],['Lodi',38.1302,-121.2724],['Lincoln',38.8916,-121.293],['Galt',38.2546,-121.2999],['Ione',38.3527,-120.9327],['Jackson',38.3488,-120.7741],['',38.393,-120.8024],['Rio Vista',38.1558,-121.6913],['Walnut Grove',38.2421,-121.5116],['Auburn',38.91,-121.077],['Placerville',38.7296,-120.7985],['Dixon',38.4455,-121.8233],['',38.5019,-121.0947],['',38.6857,-121.0822],['',38.6688,-120.9872],['',38.8213,-121.193],['',38.4819,-120.8447],['',38.1916,-120.8291],['',38.1619,-121.6116]].map(([n,lat,lon])=>{const p=geo(lat,lon);return [n,p.x,p.y]}),
 // Things that stand alone: [kind, latitude, longitude, top in feet above the sea]
 marks:[['cooling',38.3462,-121.1222,624],['mast',38.24,-121.5019,2051],['mast',38.2717,-121.5061,2030],['mast',38.2647,-121.4903,2002],['mast',38.2472,-121.5017,1549],['turbines',38.1265,-121.7745,799],['dam',38.7077,-121.1566],['dam',38.225,-121.022],['mound',38.8355,-121.3455],['hotel',38.8403,-121.3148,472]].map(([kind,lat,lon,top])=>({kind,top,...geo(lat,lon)})),
 // The highest obstacle of more than 200 ft in each square of 1 NM: [x, y, top in feet above the sea]. FAA obstacle file.
 masts:[[-4.5,28,402],[-1.6,39.4,484],[-1.2,-3.5,1245],[-0.8,-3.1,818],[-0.3,-2,467],[0.2,0.6,461],[0.8,6.8,523],[1,7.6,541],[1.1,43.7,457],[1.3,10,486],[1.6,7.5,561],[1.8,8,561],[1.8,9.1,561],[2,5.7,645],[2,6.8,640],[2,9.1,546],[2.6,6.5,672],[2.8,4.9,684],[2.8,7.1,667],[2.8,8.8,559],[2.8,10.6,402],[2.9,3.7,617],[2.9,5.8,681],[3,4.5,659],[3.1,15.3,256],[3.2,3.8,833],[3.2,5.1,702],[3.4,8.1,625],[3.5,6,699],[3.5,7.5,635],[3.9,2.7,771],[3.9,23.4,334],[4.1,2.8,807],[4.2,6.6,616],[4.3,27.9,372],[4.5,5.3,689],[4.6,4.8,693],[4.6,7.2,665],[4.8,3.7,637],[4.8,8.1,640],[5,7.3,663],[5.1,8.2,636],[5.3,2.8,611],[5.4,4.5,623],[5.5,1.8,554],[5.5,3.6,611],[5.6,-1.1,252],[5.6,-0.4,400],[5.6,0.4,229],[5.9,5.8,780],[5.9,6.1,799],[5.9,20.1,665],[6,4.8,613],[6,5.9,774],[6,7.1,636],[6.1,3.7,590],[6.1,6.2,624],[6.1,8,613],[6.4,40.3,337],[6.5,20.8,338],[6.5,21.1,339],[6.5,39.6,257],[6.6,-0.7,462],[7,4.9,645],[7,6.7,538],[7.2,2.9,481],[7.3,3.9,528],[7.6,8.1,567],[7.7,20.5,219],[8,7.1,588],[8.1,7.5,555],[8.2,6.6,586],[8.2,33.5,576],[8.4,37.6,535],[9.1,50.6,261],[9.7,1.6,334],[10.3,27.9,241],[10.3,33.9,398],[11.2,9.5,204],[12.1,31.5,230],[12.7,5.1,292],[12.8,8.2,211],[13.1,8,227],[13.1,8.2,227],[13.2,50.4,238],[14.3,52,312],[14.5,51.8,288],[15,28.7,312],[15.2,31.3,231],[15.2,52.7,279],[15.6,4.1,208],[15.7,3.9,202],[16.1,31.9,255],[16.3,36.3,532],[16.4,34,250],[18.6,14.5,2030],[18.7,12.6,2051],[18.8,13,1549],[18.8,32.8,438],[18.9,33.2,355],[19.2,33,318],[19.3,14.1,2002],[19.3,33.4,575],[19.6,49,720],[19.9,37,569],[19.9,40.6,540],[20.3,33.4,234],[20.4,60.5,301],[20.5,32.4,246],[21,31.4,330],[21.2,46.1,318],[22.5,-2.2,210],[22.5,-2,206],[22.6,30.9,343],[23.4,29.7,241],[23.6,2.5,221],[24.4,-3,256],[24.4,-3,220],[24.6,20.5,330],[25.6,43.2,425],[25.9,25.4,407],[25.9,49,406],[26.8,38.5,448],[26.8,40.9,414],[27.6,48.6,472],[27.9,-2.9,258],[28.1,42.4,423],[28.1,45.1,456],[28.7,32.6,321],[28.8,-2.3,455],[29.6,5,267],[29.7,-0.4,387],[29.7,1.7,325],[30.2,2.5,391],[30.4,1.3,365],[30.4,27.7,499],[31.6,-2.9,240],[32.3,42.5,708],[32.7,-2,410],[32.7,31.9,434],[32.9,21.7,360],[33,21.7,360],[33.8,31.6,598],[34.2,50.6,1245],[36.6,19,624],[37.1,18.9,412],[37.8,37,1130],[38.1,36.7,1110],[39.6,27.8,536],[40.4,52.9,967],[41,49.6,1769],[41.1,49.6,1841],[43.8,-3.3,390],[46.2,59.3,1383],[49.1,36,2385],[55.3,5.4,3154],[55.5,18.6,2646],[58.2,44.1,2977],[59.2,44.8,3004],[59.7,-2.1,1436],[60.6,-1.3,1737],[60.6,33,3631],[60.7,45.4,3840],[61.9,-0.6,3107]],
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
// How far the point p is from the line between a and b.
const gap=(p,a,b)=>{const n=dist(a,b)**2,q=n?Math.max(0,Math.min(1,((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/n)):0;return dist(p,{x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q})}
// The highest ground or obstacle within about 1.5 NM of a line, in feet.
const LETTERS='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOP',REACH=1.5
function highest(a,b){
 let top=0,what='the ground'
 for(const p of along(a,b))for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)top=Math.max(top,LETTERS.indexOf(land.ground[Math.floor(p.y)+i]?.[Math.floor(p.x)+j]??'0')*100)
 for(const [x,y,t] of land.masts)if(t>top&&gap({x,y},a,b)<=REACH){top=t;what='an obstacle'}
 for(const m of land.marks)if(m.top>=top&&gap(m,a,b)<=REACH){top=m.top;what={mast:'the TV masts near Walnut Grove',cooling:'the cooling towers',turbines:'the wind turbines',hotel:'the hotel tower north of Roseville'}[m.kind]}
 return {top,what}
}
// The airspace that a line touches.
const CLASS={C:'Class C',D:'Class D'}
const through=(a,b)=>space.filter(s=>along(a,b).some(p=>inside(p,s.ring)))
// The height to cross over a field without a tower: 1,000 ft above the pattern, but below an airspace shelf that lies over it.
const shelf=a=>space.find(s=>s.kind!=='A'&&s.from&&inside(a,s.ring)),usual=a=>Math.round(a.tpa/100)*100+1000
const over=a=>{const s=shelf(a);return s&&s.from<=usual(a)?s.from-100:usual(a)}
// The Class C and D airspace on the way from p down to a, apart from that of the airport itself. The descent from alt begins
// start NM before the field and points at the ground there. It ends at the pattern altitude.
const wayDown=(p,a,alt,start)=>space.filter(s=>s.kind!=='A'&&s.id!==a.id&&along(p,a).some(q=>{
 const h=Math.max(a.tpa,a.elev+(alt-a.elev)*Math.min(1,1-(Math.min(start,dist(p,a))-dist(q,a))/start))
 return h>=s.from&&h<=s.to&&inside(q,s.ring)
}))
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
const path=(cls,d)=>'<path class="'+cls+'" d="'+d+'"/>',draw=(cls,list)=>list.map(([,d])=>path(cls,d)).join('')
// The lines that help you to find the landmarks in the view outside.
const landmarks=()=>draw('lake',land.lakes)+draw('stream',land.streams)+draw('canal',land.canal)+draw('river',land.rivers)
 +draw('road edge',land.roads)+draw('road',land.roads)+draw('highway edge',land.highways)+draw('highway',land.highways)+land.rails.map(([,d])=>path('rail edge',d)+path('rail',d)+path('ties',d)).join('')
const symbol={
 cooling:'<path class="mast" d="M-13 9C-9 2 -9 -5 -11 -12H-2C-4 -5 -4 2 0 9ZM2 9C6 2 6 -5 4 -12H13C11 -5 11 2 15 9Z"/>',
 mast:'<path class="mast" d="M0 0L-5 0L0 -24L5 0ZM-5 -26a7 7 0 0 1 10 0"/>',
 turbines:'<path class="mast" d="M-12 8V-6m0 0l-7 -4m7 4l7 -4m-7 4v8M12 8V-6m0 0l-7 -4m7 4l7 -4m-7 4v8"/>',
 dam:'<path class="dam" d="M-9 4L9 -4"/>',
 mound:'<path class="mast" d="M-13 6L-6 -5H6L13 6Z"/>',
 hotel:'<path class="mast" d="M-4 8V-10H4V8ZM-1 -6h2M-1 -2h2M-1 2h2"/>'}
// ------------------------------------------------------------------ the chart
// The chart lies on a canvas. The exercise is drawn on a transparent layer above it, 20 units for 1 NM. Things in a group
// with the class "size" are measured in pixels of the screen: they keep their size when the chart gets larger or smaller.
const paper=new Image,ready=()=>paper.complete&&paper.naturalWidth>0
const date=d=>new Date(d+'T12:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
const edition=(today=new Date)=>'FAA '+chart.name+', '+date(chart.from)+' to '+date(chart.to)+'. '+(today<new Date(chart.to+'T09:01Z')?'For training only.':'<strong>This edition is out of date.</strong> For training only.')
const sign={in:'M5 12h14M12 5v14',out:'M5 12h14',fit:'M5 9V5h4M15 5h4v4M19 15v4h-4M9 19H5v-4'}
const place=(p,inner,cls='',more='')=>'<g class="'+cls+'"'+more+' transform="translate('+X(p.x)+' '+Y(p.y)+')">'+inner+'</g>'
// The code of an airport stands above it. Below Mather, because the leg to Lincoln starts there to the north.
const tagAt=a=>a.id==='mhr'?18:-35
const chartPicture=()=>'<div id="xcView"><canvas id="xcPaper"></canvas><svg id="xcMap" tabindex="0" role="application" aria-label="Sectional chart of the area around Mather. Drag to move it, plus and minus change the size">'
 +'<g class="practice"><circle cx="'+X(PRACTICE.x)+'" cy="'+Y(PRACTICE.y)+'" r="'+PRACTICE.r*K+'"/></g>'
 +airports.map(a=>place(a,'<g class="size"><rect x="-22" y="'+tagAt(a)+'" width="44" height="17" rx="4"/><text y="'+(tagAt(a)+12.5)+'">'+a.code+'</text></g>','tag')).join('')+'<g id="xcLive"></g>'
 +airports.map(a=>place(a,'<g class="size"><circle class="hit" r="21"/><rect class="hit" x="-26" y="'+(tagAt(a)-3)+'" width="52" height="23"/><circle class="choice" r="17"/></g>','field',' data-field="'+a.id+'"')).join('')
 +'</svg><div class="xcZoom">'+[['in','Larger'],['out','Smaller'],['fit','Show the whole exercise']].map(([id,name])=>'<button data-zoom="'+id+'" aria-label="'+name+'" title="'+name+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+sign[id]+'"/></svg></button>').join('')+'</div><div id="xcWind"></div><div id="xcScale"></div></div><p id="xcEdition">'+edition()+'</p>'
const within=(v,a,b)=>a>b?(a+b)/2:Math.max(a,Math.min(b,v))
// Put the point x, y into the middle and show 1 NM as s pixels.
function show(x,y,s){
 const map=$('xcMap'),w=map.clientWidth,h=map.clientHeight
 if(!w||!h)return
 s=within(s,Math.max(w/(chart.right-chart.left),h/(chart.top-chart.bottom)),100)
 x=within(x,chart.left+w/s/2,chart.right-w/s/2);y=within(y,chart.bottom+h/s/2,chart.top-h/s/2)
 now.view={x,y,s}
 const b=now.box={x:x-w/s/2,y:y-h/s/2,w:w/s,h:h/s}
 map.setAttribute('viewBox',[X(b.x),Y(b.y+b.h),b.w*K,b.h*K].map(n=>n.toFixed(2)).join(' '))
 map.style.setProperty('--u',(K/s).toFixed(4))
 // From far away the names on the chart are too small to read: each airport gets its code.
 map.classList.toggle('far',s<19)
 const miles=s>45?2:s>13?5:10
 $('xcScale').style.width=miles*s+'px';$('xcScale').textContent=miles+' NM'
 print()
}
function print(){
 const c=$('xcPaper'),b=now.box,map=$('xcMap'),q=Math.min(3,devicePixelRatio||1),w=Math.round(map.clientWidth*q),h=Math.round(map.clientHeight*q),n=chart.scale
 if(!ready()||!w)return
 if(c.width!==w||c.height!==h)Object.assign(c,{width:w,height:h})
 const g=c.getContext('2d',{alpha:false})
 g.imageSmoothingQuality='high'
 g.drawImage(paper,(b.x-chart.left)*n,(chart.top-b.y-b.h)*n,b.w*n,b.h*n,0,0,w,h)
}
// Show the points with a margin in NM. The chart stays there until somebody moves it.
function frame(points,margin){
 now.home=()=>{
  const map=$('xcMap'),xs=points.map(p=>p.x),ys=points.map(p=>p.y),[l,r,b,t]=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)]
  now.moved=false;map.classList.remove('moved')
  show((l+r)/2,(b+t)/2,Math.min(map.clientWidth/(r-l+2*margin),map.clientHeight/(t-b+2*margin)))
 }
 now.home()
}
const moved=()=>{now.moved=true;$('xcMap').classList.add('moved')}
// Larger or smaller, while the point p stays where it is on the screen.
function zoom(f,p=now.view){
 const v=now.view,least=Math.max(now.box.w*v.s/(chart.right-chart.left),now.box.h*v.s/(chart.top-chart.bottom)),s=within(v.s*f,least,100)
 moved();show(p.x-(p.x-v.x)*v.s/s,p.y-(p.y-v.y)*v.s/s,s)
}
const shift=(dx,dy)=>{moved();show(now.view.x-dx/now.view.s,now.view.y+dy/now.view.s,now.view.s)}
// A ring around a point of the chart, with a number if there is one.
const ring=(p,cls,r,n='')=>place(p,'<g class="size"><circle class="halo" r="'+r+'"/><circle r="'+r+'"/>'+(n?'<text x="'+(r+7)+'" y="'+(3-r)+'">'+n+'</text>':'')+'</g>','ring '+cls)
// A ring around the symbol of an airport. It grows with the chart, so that the symbol stays free.
const AROUND=.85
const around=(p,cls,n='',more='')=>place(p,(more?'<g class="size"><circle class="hit" r="24"/></g>':'')+'<circle class="halo" r="'+AROUND*K+'"/><circle r="'+AROUND*K+'"/>','ring '+cls,more)+(n?place(go(p,40,AROUND),'<g class="size"><text x="4" y="1">'+n+'</text></g>','ring'):'')
const facts={
 plan:[
  ['From the chart to the heading',[HANDBOOK,'p.16-17 to 16-21'],['True course: measure it with the plotter','Wind correction: turn into the wind. That gives the true heading','Variation: subtract east, add west. That gives the magnetic heading','Groundspeed: airspeed and wind together','Time = distance ÷ groundspeed. Fuel = time × fuel flow']],
  ['Quick sums',COMMON,[['120 knots','2 NM in one minute'],['10 gallons per hour','1 gallon in 6 minutes'],['500 feet per minute','2 minutes for 1,000 feet'],['One minute of latitude','1 NM, on the lines at the side of the chart']]],
  ['Cruising altitude, VFR',[RULE,'91.159'],[['When','more than 3,000 ft above the ground'],['Magnetic course 0 to 179°','odd thousands + 500 ft'],['Magnetic course 180 to 359°','even thousands + 500 ft']]]],
 fly:[
  ['Reading this chart',[GUIDE,'p.11 to 16'],[['Beside Franklin','23 – 31 122.9 Ⓒ RP 9, 36'],['23','elevation in feet'],['–','no runway lights. L means lights, a star before it: with limits, see the Chart Supplement'],['31','longest runway, 3,100 ft'],['122.9 Ⓒ','common frequency'],['RP 9, 36','right-hand pattern for runways 9 and 36'],['Blue airport','with a tower. Above a yellow city it looks green. Magenta: no tower'],['2051 (2049)','top of a mast: feet above the sea, and above the ground'],['Large 2²','2,200 ft, above all ground and masts in this square of 30 minutes. The FAA adds a margin and rounds up'],['One tick','on a line of longitude: 1 minute of latitude, 1 NM']]],
  ['Good checkpoints',[HANDBOOK,'p.16-17 to 16-19'],['Large towns, lakes and rivers','Better: two things together, such as a town with an airport, or a railway that crosses a highway','Not one pond among many, and not a hamlet']],
  ['At each checkpoint',COMMON,['Look outside first, then find it on the chart','Note the time and compare it with your estimate','New groundspeed, new heading, new arrival time','Fuel: as planned?','Look ahead to the next one']],
  ['Landmarks around Mather','From the chart and the satellite pictures',[['North and south','Interstate 5 and Highway 99, each with a railway'],['East and west','US 50 and the American River north of Mather, the Cosumnes River south of it'],['Practice area','the two cooling towers beside a small lake'],['East','the hills begin near Ione. Folsom Lake in the north, Camanche in the south'],['Seasons','the grass is green in April and golden from June. Water, roads and railways look the same all year'],['Danger','TV masts of more than 2,000 ft near Walnut Grove, between Franklin and Rio Vista']]]],
 lost:[
  ['The five C',COMMON,['Circle, climb, conserve, confess, comply','It is a memory aid. Some instructors use another order: ask yours','Flying the aircraft always comes first']],
  ['What helps to find you',[HANDBOOK,'p.16-34'],['Climb if you see no town. Mind traffic and clouds','Bearings from two VOR stations cross where you are','The GPS shows the position and the nearest airport','Call ATC on a frequency from the chart. A controller may give you radar vectors','It becomes dangerous: 121.5 MHz and 7700']],
  ['Help from radar',[AIM,'6-2-1'],['It is advice. You still fly the aircraft','Tell the controller about the weather around you and ahead','Without an instrument rating, do not accept a heading into clouds. Say so']],
  ['VOR stations around Mather',[SUPPLEMENT,'entry of each station'],[...stations.map(s=>[s.name,s.id+', '+s.mhz+' MHz']),['Their radials','stand on a variation of 17° east. Today it is 13°, so a compass rose is 4° off']]]],
 divert:[
  ['Three before the turn, three after it',COMMON,[['Before','course, distance, altitude'],['Turn','look for traffic, turn, start the timer, tell ATC'],['After','arrival time, fuel, top of descent']]],
  ['Top of descent',COMMON,[['Height to lose','your altitude − field elevation. Down to the ground, not only to the pattern: you start 3 to 4 NM earlier and have time'],['Rule of thumb','3 NM for 1,000 ft'],['At 500 ft per minute','height ÷ 500 × groundspeed ÷ 60. At 120 knots: 4 NM for 1,000 ft'],['Which one','the greater number. More than the distance left: start down now'],['Rough engine','stay high until you can glide to the runway']]],
  ['In a hurry',[HANDBOOK,'p.16-34 to 16-35'],['Turn first, calculate later: a real emergency does not wait for the sums','Use a compass rose on the chart for the course','Note the time when you are on course','Choose the altitude by clouds, wind, terrain and radio reception']],
  ['Before the pattern',[TRAINING,'p.69 to 75'],[['4 A','ATIS or AWOS, altimeters, avionics, approach briefing'],['F S L C','fuel selector to the fuller tank, safety harnesses, landing light, checklist'],['First call without a tower','about 10 NM out'],['Pattern altitude','as published. None published (*): 1,000 ft above the field, rounded up to the next 100'],['Entry','45° to the downwind at midfield, at pattern altitude 1 NM before it'],['From the other side','cross 1,000 ft above the pattern, then turn back to the 45°. Lower where Class C lies above']]],
  ['How high over the field?',[FLYING,'p.8-4'],[['At least','500 ft above the pattern, normally 1,500 ft above the ground'],['Large aircraft or jets there','better 2,000 ft above the ground'],['Fly out','about 2 NM, go down to pattern altitude, turn back to the 45°']]],
  ['Class C above the field','From the chart',[['McClellan','Class C begins at 1,600 ft, so cross at 1,500'],['The price','only 350 ft above the pattern. Look for traffic below you'],['Higher','only in contact with approach']]],
  ['Airports around Mather',[SUPPLEMENT,'entry of each airport'],{head:['Airport','Radio','Weather'],rows:airports.map(a=>[a.code+' '+a.name,(a.tower?'tower ':'')+a.radio,a.weather||'none'])}],
  ['Heights at the airports',[SUPPLEMENT,'entry of each airport'],{head:['* school’s rule','Field','Pattern','Cross at *'],rows:airports.map(a=>[a.name,ft(a.elev),ft(a.tpa)+(a.pub?'':' *'),a.tower?'ask tower':ft(over(a))])}],
  ['With the school',[OPERATIONS,'p.69 to 70'],[['McClellan, Executive','dual, solo and night'],['Lincoln','dual and night'],['Franklin, Rio Vista, Westover Amador, Yolo County','dual'],['Rancho Murieta','only to practice emergency landings']]]]}
// Straight wings and a T-tail, seen from above.
const SHAPE='M0 -14C1.7 -14 2.3 -10 2.3 -6L18 -5.4V-1.8L2.3 .6L1.1 10L6 10.8V13.6L0 14L-6 13.6V10.8L-1.1 10L-2.3 .6L-18 -1.8V-5.4L-2.3 -6C-2.3 -10 -1.7 -14 0 -14Z'
const plane=(p,heading)=>place(p,'<g class="size"><path transform="rotate('+heading.toFixed(1)+')" d="'+SHAPE+'"/></g>','plane')
// The strip of 3 NM on each side of the planned line.
const strip=(a,b,w=3)=>{const d=bearing(a,b);return '<path class="strip3" d="M'+[go(a,d+90,w),go(b,d+90,w),go(b,d-90,w),go(a,d-90,w)].map(p=>at([p.x,p.y])).join('L')+'Z"/>'}
const ruler=(a,b,cls='ruler')=>'<path class="'+cls+'" d="M'+at([a.x,a.y])+'L'+at([b.x,b.y])+'"/>'
// The course line with its ticks. It ends at the rings around both places. first: how much stays free at the start.
const course=(a,b,first=AROUND)=>{
 const d=bearing(a,b),n=dist(a,b)
 if(n<=first+AROUND)return ''
 const p=go(a,d,first),q=go(b,d,-AROUND)
 return ruler(p,q,'ruler halo')+ruler(p,q)+ticks(a,b)
}
function ticks(a,b,each=5){
 const d=bearing(a,b);let s=''
 for(let n=each;n<dist(a,b);n+=each){const p=go(a,d,n),q=go(p,d+90,n%10?.5:.9),r=go(p,d-90,n%10?.5:.9);s+='M'+at([q.x,q.y])+'L'+at([r.x,r.y])}
 return '<path class="ruler thin" d="'+s+'"/>'
}
// The view outside: a satellite picture of the same land, without names. The nose of the aircraft points up.
const R=3.2,FAR=5.6,sight={lines:false,large:false,last:null,lost:false}
function outsidePicture(){
 const strips=[...airports.flatMap(a=>a.runways.map(r=>r.slice(5))),...fields.flatMap(f=>f.runs)].map(r=>'M'+r.map(e=>{const p=geo(...e);return at([p.x,p.y])}).join('L')).join('')
 return '<div id="xcOutside"><canvas id="xcLand"></canvas><svg viewBox="-100 -100 200 200" id="xcOut" role="img" aria-label="The ground that you see around the aircraft, without names"><defs><clipPath id="xcRound"><circle r="99"/></clipPath><radialGradient id="xcHaze"><stop offset=".76" stop-color="#c3d0da" stop-opacity="0"/><stop offset="1" stop-color="#c3d0da" stop-opacity=".8"/></radialGradient></defs><g clip-path="url(#xcRound)"><g id="xcGround"><g id="xcThings">'+landmarks()
  +land.marks.map(m=>'<g class="thing" transform="translate('+X(m.x)+' '+Y(m.y)+') scale(.55)"><g class="up">'+symbol[m.kind]+'</g></g>').join('')+path('strip edge',strips)+path('strip',strips)+'</g></g><circle r="100" fill="url(#xcHaze)"/></g>'
  +'<g class="plane" transform="scale(.5)"><path d="'+SHAPE+'"/></g><circle class="rim" r="99"/></svg>'
  +[['lines','Mark water, roads and railways','M4 7c4-4 6 3 10 0s4-2 6-1M4 20L20 11M8 15l2 4M13 12l2 4'],['large','Large picture','M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7']].map(([id,name,d])=>'<button data-sight="'+id+'" aria-label="'+name+'" title="'+name+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg></button>').join('')+'</div>'
}
const $=id=>document.getElementById(id)
// The pictures: [column, row] from the lower left corner. Only those near the aircraft are loaded.
const photos=new Map
function photo(i,j){
 const key=i+'-'+j
 if(i<0||j<0||i>=outside.count||j>=outside.count)return null
 if(!photos.has(key)){
  const img=new Image,p={img,i,j,ready:false}
  photos.set(key,p)
  img.src=outside.folder+key+'.webp'
  img.decode().then(()=>{p.ready=true;sight.lost=false},()=>{photos.delete(key);sight.lost=true}).then(()=>{credit();if(sight.last)look(...sight.last)})
 }
 return photos.get(key)
}
const squares=(p,r)=>{const list=[],n=v=>Math.floor(v/outside.side);for(let i=n(p.x-r);i<=n(p.x+r);i++)for(let j=n(p.y-r);j<=n(p.y+r);j++)list.push([i,j]);return list}
// Without the pictures the lines are the view.
function credit(){
 const box=$('xcOutside')
 if(!box)return
 box.classList.toggle('lines',sight.lines||sight.lost)
 $('xcCredit').textContent=sight.lost?'The satellite picture did not load. The lines show water, roads and railways.':'Satellite picture of '+date(outside.day)+', masts are too thin to show. Contains modified Copernicus Sentinel data '+outside.day.slice(0,4)+'.'
}
// The two buttons on the picture.
function watch(){
 const box=$('xcOutside'),set=()=>{
  for(const b of box.querySelectorAll('button'))b.setAttribute('aria-pressed',String(sight[b.dataset.sight]))
  box.closest('.xcLook').classList.toggle('large',sight.large)
  credit()
 }
 sight.lost=false
 for(const b of box.querySelectorAll('button'))b.onclick=()=>{sight[b.dataset.sight]=!sight[b.dataset.sight];set();if(sight.last)look(...sight.last)}
 set()
}
// Only the lines near the aircraft are drawn: all of them would be too much work for a phone.
let near={}
function look(p,heading,radius=R){
 const paper=$('xcLand'),things=$('xcThings')
 if(!things||!paper.clientWidth)return
 sight.last=[p,heading,radius]
 const w=Math.round(paper.clientWidth*Math.min(devicePixelRatio||1,2)),s=w/2/radius,g=paper.getContext('2d'),side=outside.side
 if(paper.width!==w)paper.width=paper.height=w
 g.setTransform(1,0,0,1,0,0)
 g.fillStyle='#5b6449';g.fillRect(0,0,w,w)
 g.translate(w/2,w/2);g.rotate(-heading*rad)
 const wide=squares(p,radius+1.5)
 // A little larger than the square, so that no gap shows between two of them.
 if(!sight.lost)for(const [i,j] of wide){const q=photo(i,j);if(q?.ready)g.drawImage(q.img,(i*side-p.x)*s,(p.y-(j+1)*side)*s,side*s+.6,side*s+.6)}
 if(photos.size>8)for(const [key,q] of photos)if(!wide.some(([i,j])=>i===q.i&&j===q.j))photos.delete(key)
 if(!sight.lines&&!sight.lost)return
 if(near.things!==things)near={things,list:[...things.children].map(el=>({el,box:el.getBBox(),move:el.transform.baseVal[0]?.matrix}))}
 if(!near.p||dist(near.p,p)>1){
  near.p={...p}
  const x=X(p.x),y=Y(p.y),far=9*K
  for(const {el,box:b,move:m} of near.list){const l=b.x+(m?.e??0),t=b.y+(m?.f??0);el.style.display=l>x+far||t>y+far||l+b.width<x-far||t+b.height<y-far?'none':''}
 }
 things.style.setProperty('--turn',heading.toFixed(1)+'deg')
 $('xcGround').setAttribute('transform','rotate('+(-heading).toFixed(2)+') scale('+(100/(radius*K)).toFixed(3)+') translate('+(-X(p.x))+' '+(-Y(p.y))+')')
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
 const fit=()=>frame([leg.a,leg.b],6)
 fit()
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
  $('xcLive').innerHTML=course(leg.a,leg.b)+['a','b'].map(k=>around(leg[k],'grip','',' data-grip="'+k+'"')).join('')
  windArrow(leg.wind)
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
   +row('Highest point <small>within 1.5 NM of the line</small>',ft(high.top)+' ft'+(high.what==='the ground'?'':', '+high.what.replace(/^\w+ /,'')))
   +row('Cruising altitude <small>course '+(s.mc<180?'0 to 179°: odd':'180 to 359°: even')+' + 500</small>',levels(s.mc,high.top).map(ft).join(' or ')+' ft')
   +row('Airspace on the line',spaces.length?spaces.map(spaceText).join('<br>'):'none on this chart')+'</dl><p class="hint">Airspeed, fuel flow and altitudes are examples. Take the real ones from the flight manual. The compass has its own error on the card beside it.</p>'
 }
 const newLeg=()=>{
  let a,b
  do{a=pick(places)[1];b=pick(places)[1]}while(dist(a,b)<12)
  Object.assign(leg,{a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},wind:{from:Math.floor(Math.random()*36)*10,kt:8+Math.floor(Math.random()*18)}})
  fit();draw();$('xcF0')?.focus({preventScroll:true})
 }
 $('xcA').onchange=$('xcB').onchange=e=>{const p=places[e.target.value]?.[1];if(p){leg[e.target.id==='xcA'?'a':'b']={x:p.x,y:p.y};fit();draw()}}
 $('xcWindFrom').oninput=e=>{leg.wind.from=+e.target.value;draw()}
 $('xcWindKt').oninput=e=>{leg.wind.kt=+e.target.value;draw()}
 for(const b of $('xcPanel').querySelectorAll('[data-work]'))b.onclick=()=>{leg.work=b.dataset.work==='1';draw()}
 now.grab=(k,p)=>{const n=places[placeAt(p,1)]?.[1];leg[k]=n?{x:n.x,y:n.y}:p;draw()}
 draw()
}
const windArrow=w=>{
 $('xcWind').innerHTML=w?.kt?'<svg viewBox="-20 -20 40 40" aria-hidden="true"><path transform="rotate('+(w.from+180)+')" d="M0 14V-14M0 -14L-6 -6M0 -14L6 -6"/></svg>'+deg(w.from)+' '+w.kt+' kt':''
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
  +'<div class="xcLook"><div>'+outsidePicture()+'</div><div><dl class="xcLive" id="xcNow"></dl><p class="xcSteer" role="group" aria-label="Turn"><button data-turn="-10" aria-label="10 degrees left">−10°</button><button data-turn="-5" aria-label="5 degrees left">−5°</button><button data-turn="5" aria-label="5 degrees right">+5°</button><button data-turn="10" aria-label="10 degrees right">+10°</button></p></div></div><p id="xcCredit"></p>'
  +'<p class="xcActions"><button class="btn primary" id="xcPlay"></button><button class="btn" id="xcMark">Over the checkpoint</button><button class="btn" id="xcMinute" aria-label="Fly one minute">+1 min</button></p>'
  +'<p class="xcSay" id="xcSay" aria-live="polite"></p><div id="xcTable"></div><p class="xcMore"><label><input type="checkbox" id="xcShow"> Show my position, like the map of the G1000</label> <button class="link" id="xcAgain">New flight with another wind</button></p>'
 watch()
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
 $('xcLive').innerHTML=strip(r[0],f.end)+course(r[0],f.end)+r.map((c,i)=>!i?'':i===r.length-1?around(c,i===f.next?'next':'',i):ring(c,i===f.next?'next':'',i===f.next?11:8,i)).join('')
  +(f.show||f.over?'<path class="track" d="M'+[...f.track,f.p].map(p=>at([p.x,p.y])).join('L')+'"/>'+plane(f.p,f.heading+VAR):'')
 look(f.p,f.heading+VAR)
 $('xcNow').innerHTML=row('Time',clock(f.t))+row('Heading',deg(f.heading))+row('Altitude',ft(f.alt)+' ft')+row('Airspeed',TAS+' kt')+row('Next',f.over?'–':r[f.next].short+' '+clock(f.eta[f.next]))+(f.show?row('Groundspeed',Math.round(dist({x:0,y:0},drift({x:0,y:0},f.heading+VAR,TAS,f.wind,60)))+' kt')+row('Off the line',Math.abs(right).toFixed(1)+' NM '+(right>0?'right':'left')):'')
 $('xcTable').innerHTML='<table><thead><tr><th>Checkpoint</th><th>Plan</th><th>Actual</th><th>Error</th></tr></thead><tbody>'+r.slice(1).map((c,i)=>{const l=f.log[i];return '<tr'+(i+1===f.next&&!f.over?' class="now"':'')+'><td>'+(i+1)+'. '+c.short+'</td><td>'+clock(f.first[i+1])+(Math.round(f.eta[i+1])!==Math.round(f.first[i+1])?' → '+clock(f.eta[i+1]):'')+'</td><td>'+(l?l.missed?'missed':clock(l.time):'')+'</td><td>'+(l&&!l.missed?(Math.round(l.off)>0?'+':Math.round(l.off)<0?'−':'')+Math.abs(Math.round(l.off))+' min':'')+'</td></tr>'}).join('')+'</tbody></table>'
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
 }while(++tries<900&&(p.x<6||p.y<6||p.x>W-5||p.y>H-5||busy.some(s=>inside(p,s.ring))||airports.some(a=>dist(a,p)<3)||dist(c,p)<7||seen(p,FAR)<4))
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
 frame([l.c],21)
 $('xcPanel').innerHTML='<div class="xcLook"><div>'+outsidePicture()+'</div><div><p>Haze. At '+clock(20)+' you were over <strong>'+l.c.name+'</strong>, then you flew heading <strong>'+deg(l.heading)+'</strong> for <strong>'+l.min+' minutes</strong> at '+TAS+' knots. The wind is stronger than forecast. Nothing outside looks as it should.</p></div></div><p id="xcCredit"></p>'
  +'<ol class="xcFive" aria-label="Five steps when you are lost">'+five.map(([name],i)=>'<li><button data-five="'+i+'">'+name+'</button></li>').join('')+'</ol><p class="xcSay" id="xcSay" aria-live="polite"></p>'
  +'<div class="xcAids" role="group" aria-label="Help on the chart"><button data-aid="dr">Heading and time</button>'+stations.map(s=>'<button data-aid="'+s.id+'">'+s.name+' VOR</button>').join('')+'</div>'
  +actions(['xcGuess','Check my position',1],['xcAgain','New position'])
 watch()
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
 else say('Look at the view outside, then tap the chart where you think you are. Zoom in to read it. Use the five steps and the help below.')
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
 $('xcLive').innerHTML=ring(l.c,'',13)
  +(l.aids.includes('dr')?ruler(l.c,dr,'aid')+'<circle class="aid" cx="'+X(dr.x)+'" cy="'+Y(dr.y)+'" r="'+28*l.min/60*K+'"/>':'')
  +stations.filter(s=>l.aids.includes(s.id)).map(s=>ruler(s,go(s,bearing(s,l.p),80),'aid blue')).join('')
  +(l.over?ruler(l.guess,l.p,'aid')+plane(l.p,l.heading+VAR):'')
  +(l.guess?'<g class="guess" transform="translate('+X(l.guess.x)+' '+Y(l.guess.y)+')"><g class="size"><path class="halo" d="M-12 0H-4M4 0H12M0 -12V-4M0 4V12"/><path d="M-12 0H-4M4 0H12M0 -12V-4M0 4V12"/><circle class="halo" r="7"/><circle r="7"/></g></g>':'')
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
const NOW=3500 // the altitude when the case begins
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
 divert={p,now:{...p},from:!!from,north,s,heading:north?sums(way[0],way.at(-1),{from:300,kt:15}).th:Math.floor(Math.random()*36)*10,wind:{from:Math.floor(Math.random()*36)*10,kt:10+Math.floor(Math.random()*14)},low:{from:Math.floor(Math.random()*36)*10,kt:6+Math.floor(Math.random()*9)},stage:0,field:null,wrong:0,marks:{},did:[],alt:NOW,plotter:false}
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
 frame(d.stage?[d.p,a]:[d.p,...airports],d.stage?6:4)
 windArrow(d.stage?d.wind:null)
 $('xcPanel').innerHTML='<ol class="xcWay">'+stageNames.map((n,i)=>'<li'+(i===d.stage?' aria-current="step"':i<d.stage?' class="done"':'')+'>'+n+'</li>').join('')+'</ol><p class="xcPilot"><strong>'+(d.s.urgent||d.s.tower?'In flight:':'Check pilot:')+'</strong> <q>'+d.s.say+'</q></p><div id="xcPart"></div><p class="xcSay" id="xcSay" aria-live="polite"></p>'
 const part=$('xcPart'),next=(text,i=d.stage+1)=>{
  $('xcSay').insertAdjacentHTML('beforeend',actions(['xcNext',text,1]))
  $('xcNext').onclick=()=>{d.stage=i;divertPage();$('xcPart').querySelector('input,button,select')?.focus({preventScroll:true})}
  $('xcNext').focus({preventScroll:true})
 }
 if(d.stage===0){
  part.innerHTML='<p>'+(d.from?'':d.north?'You are on the way from Mather to Lincoln. ':'You are in the practice area, the dashed circle. Its limits are only approximate here. ')+'You fly at '+ft(NOW)+' feet. Where do you go? Tap an airport on the chart or choose it here. Zoom in: the text beside each airport gives elevation, longest runway in hundreds of feet, and frequency.</p><p class="xcAids">'+airports.map(x=>'<button data-to="'+x.id+'">'+x.name+' <small>'+x.code+'</small></button>').join('')+'</p>'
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
  const s=sums(d.p,a,d.wind),peakOf=highest(d.p,a),top=peakOf.top,high=h=>(h-a.elev)/1000*3>s.d,need=Math.max(top+1000,a.tpa),heights=[2000,2500,3500,4500,5500,6500,7500],fit=h=>h%2000===(s.mc<180?1500:500),low=Math.min(a.elev,300)
  const spaces=through(d.p,a)
  part.innerHTML='<p>To '+a.name+'. Estimate first. The compass roses stand 4° off today’s variation, which is close enough here. One tick on the vertical lines is 1 NM. <button class="link" id="xcPlot">Lay the plotter on the chart</button></p><div id="xcBox"></div>'
  $('xcPlot').onclick=()=>{d.plotter=true;$('xcPlot').outerHTML='<strong>The plotter reads true course '+deg(s.tc)+' and '+nm(s.d)+'.</strong> Variation '+VAR+'° east.';paintDivert()}
  questions($('xcBox'),[
   {name:'Magnetic course',unit:'°',answer:s.mc,off:10,angle:true,how:'True '+deg(s.tc)+' − '+VAR+'° = '+deg(s.mc)+'.'},
   {name:'Distance',unit:'NM',answer:s.d,off:Math.max(2,s.d*.12),how:nm(s.d)+'.'},
   {name:'Altitude',unit:'ft',options:heights,judge:v=>{
    const rule='Magnetic course '+deg(s.mc)+': '+(s.mc<180?'odd':'even')+' thousands + 500 when you are more than 3,000 feet above the ground.'
    const good=heights.filter(h=>h>=need&&(h-low<=3000||fit(h)))
    const cross=a.tower?0:over(a),best=h=>h>2000&&fit(h)&&!high(h)
    d.alt=good.includes(v)?v:good.find(h=>best(h)&&h>=cross)??good.find(best)??good.find(h=>!high(h))??good[0]
    const peak=peakOf.what==='the ground'?'the ground near the line reaches '+ft(top)+' feet.':peakOf.what+(/masts|towers|turbines/.test(peakOf.what)?' reach ':' reaches ')+ft(top)+' feet, close to the line.'
    // Height is gliding distance: with a bad engine nobody gives it away, and the rule for cruising altitudes can wait.
    if(d.s.urgent){const stay=Math.max(NOW,...heights.filter(h=>h>=need).slice(0,1));d.alt=v>=stay?v:stay;return [v>=stay,'With a rough engine, height is gliding distance. Keep the '+ft(stay)+' feet that you have'+(v>stay?', or climb while the engine still lets you':'')+'. The rule for cruising altitudes can wait in an emergency.']}
    if(v<need)return [false,'Too low: '+peak+' '+ft(d.alt)+' works.']
    if(!(v>=need))return [false,'Note that '+peak+' '+ft(d.alt)+' works.']
    const steep=high(v)?' But only '+nm(s.d)+' are left. From '+ft(v)+' feet you have to start down at once'+(good[0]<v?'. '+ft(good[0])+' is enough.':'.'):v<cross?' To cross over the field you need '+ft(cross)+' feet there.':''
    if(v-low<=3000)return [true,'Less than 3,000 feet above the ground, so the rule for cruising altitudes does not apply yet. Check clouds and airspace.'+steep]
    return [fit(v),rule+(fit(v)?steep:' '+ft(d.alt)+' works.')]}}
  ],marks=>{d.marks[1]=marks;d.plotter=true;say('Wind '+deg(d.wind.from)+' at '+d.wind.kt+' knots: steer '+deg(s.mh)+'.'+(spaces.length?' On the way: '+spaces.map(x=>spaceText(x)+(d.alt>x.to?' (below you)':d.alt<x.from?' (above you)':'')).join('; ')+'.'+(spaces.some(x=>x.kind!=='A'&&d.alt>=x.from&&d.alt<=x.to)?' Talk to the controller before you enter Class C or D, or stay outside.':'')+(spaces.some(x=>x.kind==='A')?' Many training flights: look out.':''):''));paintDivert();next('Turn')})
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
  // The height counts down to the field and not only to the pattern: the descent begins earlier and leaves time.
  const s=sums(d.p,a,d.wind),down=d.alt-a.elev,miles=down/500/60*s.gs,rule=down/1000*3,start=Math.max(rule,miles),late=start>s.d,lo=Math.min(Math.min(rule,miles)-1,s.d-1),hi=start+2,glide=down/1000*1.45
  part.innerHTML='<p>On course to '+a.name+', '+nm(s.d)+'. The G1000 shows the first three. Count the height down to the field, not only to the pattern: that leaves a margin.</p>'+rows([['Groundspeed',Math.round(s.gs)+' kt'],['Fuel flow',FLOW.toFixed(1)+' gal/h'],['Altitude',ft(d.alt)+' ft'],['Field elevation',ft(a.elev)+' ft'],['Pattern altitude',ft(a.tpa)+' ft'],...(d.s.urgent?[['Glide with flaps UP','1.45 NM for 1,000 ft']]:[])])+'<div id="xcBox"></div>'
  questions($('xcBox'),[
   {name:'Time to go',unit:'min',answer:s.min,off:1.5,how:nm(s.d)+' × 60 ÷ '+Math.round(s.gs)+' = '+s.min.toFixed(0)+' minutes.'},
   {name:'Fuel',unit:'gal',answer:s.fuel,off:.4,how:s.min.toFixed(0)+' × '+FLOW+' ÷ 60 = '+s.fuel.toFixed(1)+' gallons. Compare it with the tanks, and keep your reserve.'},
   d.s.urgent?{name:'The engine stops now: how far do you glide?',unit:'NM',answer:glide,off:1,how:ft(down)+' feet above the field × 1.45 ÷ 1,000 = '+nm(glide)+' without wind.'}
   :{name:'Start down before the airport',unit:'NM',judge:v=>[v>=lo&&v<=hi,ft(d.alt)+' − '+ft(a.elev)+' = '+ft(down)+' feet to lose. Rule of thumb, 3 NM for 1,000 feet: '+rule.toFixed(0)+' NM. At 500 feet per minute and your groundspeed: '+miles.toFixed(0)+' NM. Take the greater one.']}
  ],marks=>{
   d.marks[3]=marks
   const left=d.alt-s.d/start*down,circle=late&&left>over(a),way=d.s.urgent?[]:wayDown(d.p,a,d.alt,start).filter(x=>!circle||x!==shelf(a))
   say((d.s.urgent?'<strong>Keep your height.</strong> With a rough engine you do not start down early. Stay high until you can glide to the runway, then lose the height near the field.'
    :late?'<strong>Start down now.</strong> Only '+nm(s.d)+' are left.'+(circle?' At this rate you still arrive at '+ft(Math.round(left/100)*100)+' feet: too high. Do not dive. Fly a circle before the field'+(shelf(a)?' and outside Class C':'')+' until you are down.':'')
    :'You reach the pattern altitude about '+nm(start*(a.tpa-a.elev)/down)+' before the field. That leaves time to level off, to slow down to 100 knots and to look for traffic.')
    +(d.s.urgent||a.tower?'':' If you have to cross over the field, '+(d.alt<over(a)?'climb to ':'stop at ')+ft(over(a))+' feet.')
    +(way.length?' The way down leads through '+way.map(spaceText).join('; ')+'. Stay in contact with approach'+(way.some(x=>x.kind==='D')?', or call the tower before you enter Class D.':', or stay outside.'):''))
   next('Arrive')
  })
 }
 if(d.stage===4){
  // The runway with the best headwind, if it is long enough.
  const low=d.low,ends=a.runways.flatMap(([p,q,t,len,turns])=>[{no:p,t,len,turns:turns[0]},{no:q,t:norm(t+180),len,turns:turns[1]}]).map(e=>({...e,head:Math.cos((e.t-low.from)*rad)})).sort((p,q)=>q.head-p.head),end=ends.find(e=>e.len>=3000),left=end.turns==='L',t=end.t
  const comes=bearing(a,d.p),angle=turnOf(t,comes),same=left?angle<0:angle>0,along=Math.abs(Math.sin(angle*rad))<.3
  d.now=go(a,comes,Math.min(8,dist(a,d.p)*.6));if(!d.done)paintDivert()
  part.innerHTML='<p><strong>4 A:</strong> weather, altimeters, avionics, approach briefing. <strong>F S L C:</strong> fuel selector to the fuller tank, safety harnesses, landing light, checklist.</p>'
   +rows([['Weather',a.weather||'no report on the radio: look at the windsock'],[a.tower?'Tower':'Common frequency',a.radio],['Pattern altitude',ft(a.tpa)+' ft'+(a.pub?'':'<br><small>not published: 1,000 ft above the field, rounded up</small>')],['Wind at '+a.name,deg(low.from-VAR)+' at '+low.kt+' kt'],['Runway in use',end.no+', '+(left?'left':'right')+' traffic'+(ends[0]===end||ends[0].head-end.head<.15?'':'<br><small>'+ends[0].no+' faces the wind better, but it has only '+ft(ends[0].len)+' feet</small>')],['You come from the',toward(comes)]])
   +(a.tower?'<p>'+a.name+' has a tower. When do you call?</p>':'<p>No tower. You have the airport in sight and have called on its frequency about 10 miles out. How do you enter the pattern?</p>')+'<p class="xcAids stack">'
   +(a.tower?[[0,'Before the Class D airspace, about 10 miles out'],[1,'On downwind, when I see the runway']]
    :[[0,'45° to the downwind at midfield'],...(over(a)<usual(a)?[[3,'Cross over the field at '+ft(usual(a))+' ft, then 45°']]:[]),[1,'Cross over the field at '+ft(over(a))+' ft, then 45°'],[2,'Straight in, because it is shorter']]).map(([i,x])=>'<button data-entry="'+i+'">'+x+'</button>').join('')+'</p>'
  const end2=i=>{
   // In an emergency the short way is right when you already come from the side of the final approach.
   const final=d.s.urgent&&Math.abs(angle)>120,cross=over(a),good=a.tower?i===0:i===2&&final||(along?i<2:i===(same?0:1))
   d.done=true;d.marks[4]=[good]
   for(const b of part.querySelectorAll('button')){b.disabled=true;if(+b.dataset.entry===i)b.setAttribute('aria-pressed','true')}
   const low2=cross<usual(a),crossing=!a.tower&&(along||!same)&&!(i===2&&final),how='Cross at '+ft(cross)+' feet, fly out about 2 miles, go down to '+ft(a.tpa)+', turn back and enter at 45°.'
   const why=a.tower?'You need two-way radio contact before you enter Class D. The tower then tells you how to enter the pattern.'
    :(i===2&&final?'In an emergency the short way counts, and you come from the side of the final approach. Say on the frequency that you have an emergency.'
     :i===3?'At '+ft(usual(a))+' feet you would be inside Class C. Its shelf begins at '+ft(shelf(a).from)+' feet over this field.'+(same&&!along?' And the downwind lies on your side: enter it directly.':' '+how)
     :along?'You arrive near the extended centreline. Move to the side of the downwind and enter at 45°, or cross over the field at '+ft(cross)+' feet.'
     :same?'The downwind lies on your side, so you can enter directly.':'The downwind lies on the other side. '+how)
    +(crossing?(low2?' Class C leaves no room for the usual 1,000 feet above the pattern. You are only about '+ft(Math.round((cross-a.tpa)/50)*50)+' feet above it: look for traffic below you. Higher only in contact with approach.':'')+(a.cross?' '+a.cross:''):'')
    +(d.s.urgent&&!(i===2&&final)?' If the engine gets worse, take the nearest runway end: an aircraft in distress has the right of way.':'')
   const all=Object.values(d.marks).flat(),total=all.filter(Boolean).length
   say((a.tower?'':entryPicture(t,left,comes,i===2&&final?'in':same||along,a))+'<strong>'+(good?'Right.':'Not like that.')+'</strong> '+why+' <strong>'+total+' of '+all.length+' answers were good</strong>'+(d.wrong?', and '+d.wrong+(d.wrong===1?' airport':' airports')+' did not suit':'')+'.'+actions(['xcAgain','Another diversion',1]))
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
 $('xcMap').classList.toggle('area',!d.north&&!d.from)
 $('xcLive').innerHTML=(d.stage<2&&d.north?ruler(way[0],way.at(-1),'ruler faint'):'')+(a?(d.plotter||d.stage>1?course(d.p,a,0):'')+around(a,'next'):'')+plane(d.stage===4?d.now:d.p,d.stage===4?bearing(d.now,a):d.heading)
}
// The pattern from above: true north is up. t: landing direction, comes: where the aircraft comes from. direct: no crossing,
// 'in': straight to the runway.
function entryPicture(t,left,comes,direct,a){
 const S=33,u=go({x:0,y:0},t,1),s=go({x:0,y:0},t+(left?-90:90),1),v=(a,b)=>({x:u.x*a+s.x*b,y:u.y*a+s.y*b}),P=p=>(p.x*S).toFixed(1)+' '+(-p.y*S).toFixed(1),path=l=>'M'+l.map(P).join('L')
 const you=go({x:0,y:0},comes,3.3),mid=v(0,.9),entry=v(1.15,2.05),back=[v(0,2.5),v(.35,2.95),v(.95,3.1),v(1.5,2.85),v(1.6,2.5)]
 return '<svg class="xcEntry" viewBox="-130 -130 260 '+(direct?292:318)+'" role="img" aria-label="The way into the pattern, seen from above"><path class="strip" d="'+path([v(-.4,0),v(.4,0)])+'"/><path class="circuit" d="'+path([v(1.1,.9),v(-1.3,.9),v(-1.3,0),v(-.4,0)])+'"/><path class="in" d="'+path(direct==='in'?[you,v(-1.9,0),v(-.4,0)]:direct?[you,entry,mid]:[you,v(0,0),...back,mid])+'"/><circle cx="'+P(you).replace(' ','" cy="')+'" r="6"/><text x="0" y="-113">N</text><text class="high" x="0" y="154">pattern '+ft(a.tpa)+' ft</text>'+(direct?'':'<text class="high over" x="0" y="181">over field '+ft(over(a))+' ft</text>')+'</svg>'
}

// ------------------------------------------------------------------ the page
const now={step:'',frame:0,tap:null,grab:null,field:null,guess:null,home:null,moved:false,view:{x:W/2,y:H/2,s:1},box:{x:0,y:0,w:W,h:H}}
const pages={plan:planPage,fly:flyPage,lost:lostPage,divert:divertPage}
// The point of the chart below a finger or the mouse. It stays inside the part that is shown.
const keep=p=>{const b=now.box,m=b.w/60;return {x:within(p.x,b.x+m,b.x+b.w-m),y:within(p.y,b.y+m,b.y+b.h-m)}}
const spot=(x,y)=>{const r=$('xcMap').getBoundingClientRect(),b=now.box;return keep({x:b.x+(x-r.left)/r.width*b.w,y:b.y+b.h-(y-r.top)/r.height*b.h})}
let sizes=null
// One finger or the mouse moves the chart, two fingers change its size. A short tap chooses an airport or a point.
function hands(map){
 const fingers=new Map
 let held=null,far=0
 const pair=()=>{const [a,b]=[...fingers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}}
 map.addEventListener('pointerdown',e=>{
  if(e.button)return
  if(!fingers.size)far=0
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  held=fingers.size>1?null:e.target.closest('[data-grip]')?.dataset.grip??null
  if(held){e.preventDefault();map.focus({preventScroll:true});map.setPointerCapture(e.pointerId)}
 })
 map.addEventListener('pointermove',e=>{
  const p=fingers.get(e.pointerId)
  if(!p)return
  if(held){far=9;now.grab?.(held,spot(e.clientX,e.clientY));return}
  const before=fingers.size>1?pair():null,dx=e.clientX-p.x,dy=e.clientY-p.y
  if(!before&&far<6&&Math.hypot(dx,dy)<6)return
  if(far<6&&!before)map.setPointerCapture(e.pointerId)
  far=9
  Object.assign(p,{x:e.clientX,y:e.clientY})
  if(before){const q=pair();shift(q.x-before.x,q.y-before.y);zoom(q.d/Math.max(20,before.d),spot(q.x,q.y))}
  else shift(dx,dy)
 })
 for(const end of ['pointerup','pointercancel'])map.addEventListener(end,e=>{fingers.delete(e.pointerId);held=null})
 map.addEventListener('click',e=>{
  if(far>5){far=0;return}
  const field=e.target.closest('[data-field]')?.dataset.field
  if(field&&now.field)now.field(field)
  else now.tap?.(spot(e.clientX,e.clientY))
 })
 // The wheel moves the page as usual. With Ctrl or Command, and with two fingers on a trackpad, it changes the size.
 map.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoom(Math.exp(-within(e.deltaY,-60,60)*.01),spot(e.clientX,e.clientY))}},{passive:false})
 map.addEventListener('dblclick',e=>{if(!now.tap&&!e.target.closest('[data-grip],[data-field]'))zoom(1.8,spot(e.clientX,e.clientY))})
 map.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key],f={'+':1.4,'=':1.4,'-':1/1.4}[e.key]
  if(f)zoom(f)
  else if(e.key==='0')now.home()
  else if(d&&now.tap){const p=now.guess();now.tap(keep({x:p.x+d[0],y:p.y+d[1]}))}
  else if(d)shift(-d[0]*60,d[1]*60)
  else return
  e.preventDefault();e.stopPropagation()
 })
}
function open(step){
 close()
 Object.assign(now,{step,tap:null,grab:null,field:null,guess:null})
 if(!$('xcMap')){
  $('xcChart').innerHTML=chartPicture()
  hands($('xcMap'))
  for(const b of $('xcView').querySelectorAll('[data-zoom]'))b.onclick=()=>b.dataset.zoom==='fit'?now.home():zoom(b.dataset.zoom==='in'?1.6:1/1.6)
  paper.onload=print
  paper.onerror=()=>{$('xcEdition').innerHTML='<strong>The chart did not load.</strong> Open this page once with a connection.'}
  paper.src=chart.file
  sizes=new ResizeObserver(()=>{if(now.moved)show(now.view.x,now.view.y,now.view.s);else now.home?.()})
  sizes.observe($('xcMap'))
 }
 $('xcMap').dataset.step=step
 $('xcChart').parentElement.dataset.step=step
 windArrow(null)
 pages[step]()
}
function close(){cancelAnimationFrame(now.frame);if(flight)flight.playing=false;now.step=''}
window.crossCountry={steps,check,facts,open,close,
 // For the tests.
 tools:{over,sums,windOn,dist,bearing,drift,routes,airports,stations,space,land,scenarios,chart,outside,photos,sight,edition,zoom,highest,through,trace,inside,norm,VAR,get box(){return now.box},get view(){return now.view},get flight(){return flight},get lost(){return lost},get divert(){return divert},advance,paintFlight,suited,against,newDivert,newLost,newLegFlight}}
}
