'use strict'
// Maneuvers for the page #maneuvers: what to do, the numbers, and the path that the aircraft flies in the drawing.
//
// To correct a value, edit it here and commit. Nothing has to be rebuilt.
//
//   id      lower-case letters and dashes. It is the address, as in #maneuvers/steep
//   lead    one sentence: what the maneuver is for
//   mass    true if the speeds change with the mass. The reader chooses the mass. Write {climb}, {cruise} or {approach}
//           in the texts: knots with flaps T/O, with flaps UP and with flaps LDG. They come from `byMass` in numbers.js.
//   steps   [title, text, words to say]. The words are optional.
//   check   the task of the FAA test standards for the private pilot: tasks [[code, name]], page, looks: what the examiner
//           looks for, limits [[name, value]], note: where the standard and the steps of the school are not the same
//   facts   blocks as in numbers.js: [title, [document, page], rows or steps or table]
//   errors  common errors, one in each line. errorsFrom: [document, page]. Without it the page calls them general knowledge
//   see     ['lab id/view', what it shows]
//   from    [document, page] of the steps. The tag [UNVERIFIED — check …] is added on screen.
//
// The path in the drawing. The values are an example for study: between the target numbers they are estimates.
//   start   where it begins: x feet to the right and y feet up the map, dir the direction in degrees, and the first values
//   path    [step, move, values at the end of the move]. The steps count from 0.
//     move    8              straight on for 8 seconds
//             {ft:900}       straight on for 900 feet
//             {to:['y',0]}   straight on to y = 0
//             {reach:['x',0]} straight on until the turn that follows ends at x = 0
//             {turn:-90,bank:20}  a turn of 90° to the left with 20° of bank. With r: in place of bank, the radius in feet
//             {wait:5}       stand still for 5 seconds
//     values  alt feet above the ground, kias, map inches (FULL, IDLE), rpm, flaps 0 UP, 1 T/O, 2 LDG, pitch degrees,
//             horn 1 stall warning, lean and yaw degrees of a slip, align 1 nose along the runway.
//             Pitch, power and flaps change in the first seconds of a move, height and speed over the whole move.
//             slow:1 spreads the pitch over the whole move as well.
//   ground  what lies below: runway (length in feet), field [width, height], road, point, trees (y of an obstacle)
//   floor   height of the plane that is drawn below the path. Without it, the ground. floorIs: what this height is,
//           without it: the lowest height
//   wind    {from: degrees, kt: at the start, max}. The reader changes the speed.
//
// `stages` at the end: what the school's stage checks contain, in the school's order, with the FAA task behind each line.
//   items   short name: [name, FAA code, address on this site, …]. Without an address the page says "With your instructor"
//   list    the three checks: goal, done (when it is reached), parts [[heading, 'short names']], ground (topics of the oral part)
//   rest    FAA tasks that no stage check asks for
//
// Order of trust: the school's procedures, the school's training manual, the flight manual. Call the school only "the school".
{
const SCHOOL='School procedures Rev. 5',TRAINING='School training manual Rev. 10',ACS='FAA test standards, private pilot (ACS-6C)',FLYING='FAA airplane flying handbook',INSTRUMENT='FAA instrument flying handbook'
const FULL=29,IDLE=9
const cruise={alt:3400,kias:100,map:19.5,rpm:2400,flaps:0,pitch:2}
const final={dir:0,rpm:2700,map:16,flaps:2,pitch:-2.5,kias:'approach'}
// Before and after each maneuver in the practice area.
const around=['Before and after',[TRAINING,'p.101 to 117'],[
 ['A','Airspace, altitude, airspeed'],['B','Best place to land if the engine fails'],['C','Clearing turns: look for traffic'],['D','Direction: a point outside and the heading bug'],
 ['After: E','Engine instruments'],['After: F','Fuel selector to the fuller tank, with the electric pump ON while you switch']]]
const setup='2,400 RPM, 19 to 20 inches, 100 knots, trimmed.'
const go=['Limits for a stable approach',['Flight operations manual Rev. 09','p.102'],[['Height to decide','300 ft above the field'],['Airspeed','{approach} KIAS, up to 5 more'],['Sink rate','500 ft/min at most'],['Aircraft','flaps LDG, checklists done'],['One of them is missing','go around']]]

window.maneuvers=[
// ------------------------------------------------------------------ pattern
{id:'pattern',group:'Pattern',name:'Traffic pattern',mass:true,
 lead:'Every flight ends with it. Fixed numbers at fixed places leave you time to look outside.',
 start:{x:0,y:100,dir:0,alt:0,kias:0,map:FULL,rpm:2700,flaps:1,pitch:0},ground:{runway:6000},wind:{from:300,kt:0,max:15,note:'Wind from the left front of the runway gives you a tailwind on base. Start the turn to final earlier.'},
 steps:[
  ['Take-off','Throttle MAX, not abruptly. Check RPM and engine instruments. At 59 knots raise the nose to +7.5°, with 2 to 3° per second.','“Max power set.” “40.” “Rotate.”'],
  ['First climb','Hold +7.5° and {climb} knots with flaps T/O. Stay on the extended centreline.','“Positive climb.”'],
  ['400 feet: flaps UP','Confirm the switch before you move it. Let the speed grow to {cruise} knots.','“Flaps up.” “Confirmed.”'],
  ['Turn to crosswind','300 feet below pattern altitude, so at 700 feet. Look first, then bank 20 to 25°, 30° at most.'],
  ['Level off and turn to downwind','1,000 feet above the ground. Hold the height, let the speed grow to 100 knots, then 19 to 20 inches and 2,400 RPM. Trim. Electric pump OFF.'],
  ['Approach check','Fly parallel to the runway, 0.75 to 1.2 NM away: the runway passes about at the fuel cap on the wing. 100 knots, fuller tank, say what landing you plan and where you will touch down.'],
  ['Abeam the threshold','13 inches. Below 108 knots flaps T/O. Hold the height until 80 knots come near, then descend at 500 feet per minute. The path to the runway is about 3°. Make the radio call.','“Flaps T/O set.”'],
  ['Base','Turn when the touchdown point lies 45° behind you, at about 800 feet. Pump ON, mixture RICH, RPM lever HIGH RPM. Below 91 knots flaps LDG. 75 knots, 15 to 16 inches. Landing checklist.','“Flaps LDG set.”'],
  ['Turn to final','At about 500 feet. Start early enough to roll out on the centreline. If you overshoot, never push the nose round with the rudder: go around.'],
  ['300 feet: stable or go around','{approach} knots or up to 5 more, 500 feet per minute at most, flaps LDG, checklists done. If one is missing, go around.','“Stable.”'],
  ['Landing','Throttle IDLE in the flare. Hold the nose wheel off, then lower it gently. Touch-and-go: hold the centreline, flaps T/O, trim T/O, then power. Lift off at {climb} knots or more.']],
 path:[[0,{ft:900},{kias:59}],[0,3,{pitch:7.5,kias:65,alt:12}],[1,26,{kias:'climb',alt:400}],[2,20,{flaps:0,kias:'cruise',alt:700}],
  [3,{turn:-90,bank:20},{alt:930}],[4,6,{pitch:4,kias:86,alt:1000}],[4,{reach:['x',-5470]},{pitch:2,kias:95,map:19.5,rpm:2400}],[4,{turn:-90,bank:20},{kias:100}],
  [5,{to:['y',0]},{}],[6,{to:['y',-1000]},{map:13,flaps:1,kias:90,alt:990}],[6,{to:['y',-4470]},{pitch:-3,kias:80,alt:800}],
  [7,{turn:-90,bank:20},{rpm:2700,flaps:2,map:15.5,kias:76,alt:655}],[7,{reach:['x',0]},{kias:75,alt:485}],[8,{turn:-90,bank:20},{kias:'approach',map:16,pitch:-2.5,alt:350}],
  [9,{to:['y',-100]},{alt:45}],[10,{to:['y',600]},{map:IDLE,pitch:1,kias:66,alt:6}],[10,{to:['y',1100]},{pitch:5,kias:56,alt:0}],[10,{ft:1700},{pitch:0,kias:15}]],
 check:{tasks:[['III.B','Traffic patterns'],['IV.A','Normal take-off and climb'],['IV.B','Normal approach and landing']],page:'p.16 to 20',
  looks:['Checklists and radio calls at the right time','The ground track corrected for the wind, and distance from other traffic','Take-off: the right runway, area clear, on the centreline, stick set for the wind, power smoothly, engine values read before you rotate','A stabilized approach to a point that you named','Touchdown without side drift, the nose along the centreline','A go-around in time when one of these is missing'],
  limits:[['Height in the pattern','±100 ft'],['Airspeed in the pattern','±10 knots'],['Climb speed, best rate','+10 or −5 knots'],['Airspeed on final','+10 or −5 knots'],['Touchdown','at the point or up to 400 ft beyond']]},
 facts:[['Targets in the pattern',[TRAINING,'p.170 to 171'],{head:['','Pitch','RPM','MAP','Flaps','KIAS'],rows:[
   ['First climb','+7.5°','2,700','full','T/O','{climb}'],['Above 400 ft','+7.5°','2,700','full','UP','{cruise}'],['Downwind','+2°','2,400','19.5','UP','100'],
   ['Abeam','−3°','2,400','13','T/O','80'],['Base','−3°','2,700','15','LDG','75'],['Final','−2.5°','2,700','16','LDG','{approach}']]}],
  ['Places and heights',[TRAINING,'p.71 to 77'],[['Pattern altitude','1,000 ft above the ground'],['Entry','45° to the middle of the downwind leg, at pattern altitude at least 1 NM before it'],['Distance from the runway','0.75 to 1.2 NM'],['Turn to crosswind','300 ft below pattern altitude'],['Turn to base','45° behind, about 800 ft'],['Bank in the turns','20 to 25°, 30° at most']]],['Touch-and-go',[SCHOOL,'p.69'],[['Least speed, flaps T/O','{climb} KIAS']]],go],
 errors:['Not looking for other traffic, above all at the entry','Entering the downwind leg in a descent','Forgetting the wind: the legs drift and the distances change','A steep, hurried turn to final. Go around instead','Fixing an overshoot with rudder. A skidding turn at low speed can end in a spin'],errorsFrom:[FLYING,'p.5-20 and 8-3 to 8-6'],
 see:[['g1000/presets','Fly the same targets on the displays'],['aero/spin','Why a skidding turn to final is dangerous'],['propeller/system','What HIGH RPM does before the landing']],from:[TRAINING,'p.71 to 77']},

{id:'go-around',group:'Pattern',name:'Go-around',mass:true,
 lead:'A normal maneuver, not a mistake. Decide early and do it in the same order every time.',
 start:{...final,x:0,y:-5600,alt:430},ground:{runway:6000},wind:{from:300,kt:0,max:15},
 steps:[
  ['Decide','Not stable at 300 feet, runway not clear, or the landing does not work out.','“Go around.”'],
  ['Power, then pitch','Throttle MAX, then the nose to +7.5°. Right pedal: full power pulls the nose to the left. The trim is set for the approach, so push as needed.'],
  ['Positive climb: flaps T/O','First see that the height grows. Then flaps from LDG to T/O and {climb} knots.','“Positive climb.”'],
  ['400 feet: flaps UP','Then {cruise} knots.','“Flaps up.”'],
  ['1,000 feet','2,400 RPM, electric pump OFF, landing light as needed. In the pattern: level off, 100 knots, 19 to 20 inches.']],
 path:[[0,{to:['y',-3500]},{alt:280}],[1,4,{map:FULL,pitch:7.5,alt:262}],[2,6,{flaps:1,kias:'climb',alt:300}],[2,8,{alt:400}],[3,24,{flaps:0,kias:'cruise',alt:760}],[3,15,{alt:980}],[4,16,{pitch:2,rpm:2400,kias:96,map:19.5,alt:1000}],[4,6,{kias:100}]],
 check:{tasks:[['IV.N','Go-around and rejected landing']],page:'p.34 to 35',
  looks:['The decision comes early','Take-off power at once, then the climb attitude','Flaps as the flight manual says, after the climb is sure','To the side of the runway if traffic below makes it necessary','The track corrected for the wind, checklist and radio call'],
  limits:[['Power','at once'],['Climb speed','+10 or −5 knots'],['Flaps','after the climb is sure']],
  note:'The steps above do not name the side of the runway, the radio call and the checklist. The examiner expects them.'},
 facts:[['Go-around',[SCHOOL,'p.96'],{head:['','Flaps','KIAS'],rows:[['After power and pitch','LDG','{climb}'],['Positive climb','T/O','{climb}'],['Above 400 ft','UP','{cruise}'],['From 1,000 ft: 2,400 RPM, pump OFF','UP','{cruise}']]}],go],
 errors:['Waiting too long with the decision','Maximum power too late, or the throttle pushed in with a jerk','Flaps UP in one go from LDG: the aircraft sinks','Flaps before the climb is sure','Not enough right pedal, so the aircraft drifts to the left','Nose too high with flaps LDG, so the speed falls'],errorsFrom:[FLYING,'p.9-11 to 9-12'],
 see:[['propeller/system','Full power at HIGH RPM'],['aero/prop','Why the nose pulls to the left'],['controls/surface','The flaps move']],from:[TRAINING,'p.95 to 100']},

{id:'emergency',group:'Pattern',name:'Landing without engine',mass:true,
 lead:'Two heights tell you whether you will reach the field: the high key and the low key.',
 start:{x:0,y:-3600,dir:0,alt:1910,kias:'cruise',map:IDLE,rpm:1500,flaps:0,pitch:-4},ground:{field:[420,2600],mark:[0,0]},wind:{from:0,kt:0,max:15,note:'Wind shortens the final glide. With more wind, turn in earlier.'},
 steps:[
  ['Glide','Flaps UP, {cruise} knots, trim. Choose a field and look at the wind. If there is time, try to restart and tell ATC.'],
  ['High key: 1,500 feet','Over the field, in the landing direction. Turn in the pattern direction with 15 to 20° of bank. The circle has the size of a pattern. Too high: fly straight on first, then square off the corners. Too low: fly a smaller circle.'],
  ['Low key: 1,000 feet','Abeam the touchdown point, in the opposite direction. Look for obstacles on the field. The drift shows you the wind. Lower than 1,000 feet: turn in earlier.'],
  ['Turn in','Fuel selector OFF. Keep {cruise} knots: a higher nose does not stretch the glide, it shortens it.'],
  ['Field sure','Flaps LDG, harnesses tight. Time left: ignition and master OFF. In training with idle power, say the switches and do not touch them.'],
  ['Touchdown','As slowly as possible, into the wind if you can. No level field: land uphill.']],
 path:[[0,{to:['y',0]},{alt:1500}],[1,{turn:-180,bank:18},{alt:960}],[2,{to:['y',-1750]},{alt:765}],[3,{turn:-180,bank:18},{alt:225}],[4,{to:['y',-250]},{flaps:2,pitch:-4,kias:'approach',alt:40}],[5,{to:['y',250]},{pitch:5,kias:54,alt:0}],[5,{ft:900},{pitch:0,kias:12}]],
 check:{tasks:[['IX.B','Emergency approach and landing (simulated)']],page:'p.51 to 52',
  looks:['The best glide speed, and the configuration of the flight manual','A field that fits height, wind, obstacles and glide distance','A path that reaches it','Checklists, and the preparation for the landing that the examiner names'],
  limits:[['Glide speed','±10 knots']]},
 facts:[['Glide',[SCHOOL,'p.30'],[['Flaps UP','{cruise} KIAS'],['Propeller windmilling','8.8 : 1, or 1.45 NM for each 1,000 ft']]],['Key heights',[TRAINING,'the diagram of the emergency approach, page not known'],[['High key','1,500 ft above the field'],['Low key','1,000 ft above the field'],['Bank','15 to 20°']]]],
 errors:['Flying away from the field to make room, then not reaching it','Raising the nose when the field looks far','Flaps LDG before the field is sure','Changing the field late','Forgetting the wind'],errorsFrom:[FLYING,'p.9-25 to 9-28 and 18-4'],
 see:[['aero/power','Best glide speed and mass'],['fuel/supply','Selector and pump for the restart'],['propeller/air','The windmilling propeller']],from:[SCHOOL,'p.30 to 31']},

// ------------------------------------------------------------------ air work
{id:'steep',group:'Air work',name:'Steep turns',
 lead:'A full circle with 45° of bank, then one to the other side. Height, speed and bank stay the same.',
 start:{...cruise,x:0,y:0,dir:0,alt:2400},floor:2000,view:'path',
 steps:[
  ['Prepare','At least 2,000 feet above the ground. Check A to D. '+setup+' Choose a point on the horizon and set the heading bug.'],
  ['Roll in','Roll smoothly to 45°. Add power to about 22 inches and pull back. The nose ends near +2.5°.'],
  ['Hold it','Look at the horizon and the nose, with short looks at height and speed. Sinking: take out a few degrees of bank first, then pull.'],
  ['Roll out','Start 20 to 30° before the first heading. Let go of the back pressure and reduce to 19 to 20 inches.'],
  ['The other side','The same to the other side. Left and right look different, because you do not sit in the middle.'],
  ['Finish','First heading, first height, 100 knots. Then E and F.','“Maneuver complete.”']],
 path:[[0,8,{}],[1,{turn:-50,bank:45},{map:22.5,pitch:2.5}],[2,{turn:-285,bank:45},{}],[3,{turn:-25,bank:45},{map:19.5,pitch:2}],[3,3,{}],[4,{turn:335,bank:45},{map:22.5,pitch:2.5}],[4,{turn:25,bank:45},{map:19.5,pitch:2}],[5,9,{}]],
 check:{tasks:[['V.A','Steep turns']],page:'p.36',
  looks:['The area is clear before each turn','A coordinated full circle with about 45° of bank','The same in the other direction when the examiner asks for it','The airspeed that the manufacturer recommends. Without one: not above the manoeuvring speed'],
  limits:[['Height','±100 ft'],['Airspeed','±10 knots'],['Bank','±5°'],['Roll-out','±10°']],
  note:'The standard allows a speed up to the manoeuvring speed if the manufacturer recommends none. Up to 2,284 lb that is 94 knots, less than the 100 knots of the school. Ask your instructor which speed to fly in a light aircraft.'},
 facts:[['Targets',[TRAINING,'p.101 to 103 and 170'],[['Lowest height','2,000 ft above the ground'],['Bank','45°, for the commercial license 50°'],['Pitch','+2.5°'],['Power','2,400 RPM, 22 to 23 inHg'],['Airspeed','100 KIAS'],['Start the roll-out','20 to 30° before the heading']]],
  ['What 45° of bank does','Calculated from the bank angle',[['Load factor','1.41'],['Stall speed','+19 %'],['Radius at 100 knots','about 890 ft'],['Time for one circle','about 33 s']]],around],
 errors:['Pulling before the bank is set, so the aircraft climbs','Bank grows unnoticed, the nose drops and the speed rises','Pulling harder in a steepening turn in place of reducing the bank first','No extra power, so the speed falls','Watching the instruments in place of the horizon and the traffic','Back pressure stays in the roll-out, so the aircraft climbs'],errorsFrom:[FLYING,'p.10-2 to 10-3'],
 see:[['aero/load','Load factor and stall speed in a turn'],['g1000/presets','The preset Steep turn'],['aero/yaw','Why rolling needs rudder']],from:[TRAINING,'p.101 to 103']},

{id:'slow',group:'Air work',name:'Slow flight',
 lead:'Flying close to the stall without the horn. You learn how the aircraft feels when it is slow.',
 start:{...cruise,x:0,y:0,dir:0},floor:3000,
 steps:[
  ['Prepare','At least 3,000 feet above the ground. Check A to D. '+setup+' Set the altitude bug. Choose a point outside that you can still see with the nose high.'],
  ['Slow down','15 inches. The speed falls, so raise the nose slowly and keep the height.'],
  ['Flaps','Below 108 knots T/O, below 91 knots LDG. Each step lifts the aircraft, so lower the nose a little to keep the height.'],
  ['Hold it','5 to 10 knots above the stall speed: about 20 inches, trim. At 2,646 lb that is 57 to 62 knots. Pitch holds the speed, power holds the height. The stall horn stays silent.'],
  ['Turn','Less than 10° of bank and a little more power. To climb or descend, change the power and keep the speed.'],
  ['Recover','Maximum power, flaps T/O. Keep height and heading, with right pedal.'],
  ['Back to cruise','Flaps UP, 100 knots, 19 to 20 inches. Then E and F.','“Maneuver complete.”']],
 path:[[0,7,{}],[1,8,{map:15,kias:95,pitch:3.5,slow:1}],[2,9,{flaps:1,kias:87,pitch:3}],[2,11,{flaps:2,kias:70,pitch:2}],[3,8,{map:19.5,kias:60,pitch:3}],[3,12,{}],[4,{turn:-50,bank:8},{map:20.5}],[4,4,{}],[5,8,{map:FULL,flaps:1,kias:70,pitch:4}],[6,10,{flaps:0,kias:90,pitch:3}],[6,12,{kias:100,map:19.5,pitch:2}]],
 check:{tasks:[['VII.A','Slow flight']],page:'p.42',
  looks:['The area is clear','A speed so low that a little more angle of attack, load or less power would bring the stall warning','Straight flight, turns, climbs and descents, coordinated, with the flaps that the examiner names','No stall warning at any time'],
  limits:[['Lowest height','1,500 ft above the ground. The school: 3,000 ft'],['Height','±100 ft'],['Heading','±10°'],['Airspeed','+10 or −0 knots'],['Bank','±10°']]},
 facts:[['Targets',[TRAINING,'p.110 to 112 and 170'],[['Lowest height','3,000 ft above the ground'],['Airspeed','5 to 10 knots above the stall speed'],['Example at 2,646 lb','stall 52 KIAS, so 57 to 62'],['Pitch','+3°'],['Power','2,400 RPM, 19 to 20 inHg'],['Bank in a turn','less than 10°']]],around],
 errors:['Waiting for the speed without adding power, until the horn sounds','Pulling when the aircraft sinks, in place of adding power','Too little right pedal','Watching only the instruments in place of looking outside','Flaps UP too early in the recovery'],errorsFrom:[FLYING,'p.5-10 to 5-12'],
 see:[['aero/power','Slow costs more power'],['g1000/presets','The preset Slow flight'],['controls/surface','Flaps UP, T/O and LDG']],from:[TRAINING,'p.110 to 112']},

{id:'power-off',group:'Air work',name:'Power-off stall',
 lead:'The stall from an approach: slow, flaps LDG, little power. The recovery matters most.',
 start:{...cruise,x:0,y:0,dir:0,alt:3600},floor:3000,
 steps:[
  ['Prepare','At least 3,000 feet above the ground. Check A to D. '+setup],
  ['Set up the approach','15 inches, keep the height. Below 108 knots flaps T/O, below 91 knots flaps LDG.'],
  ['Descend','Near the approach speed, lower the nose and descend at that speed. Trim. For a stall in a turn: bank now, 20° at most.'],
  ['Level off','200 to 300 feet below the first height. Raise the nose over the last 50 feet and bring the throttle to IDLE.'],
  ['Stall','Keep the height by pulling more and more, until the aircraft stalls: horn, shaking, and the nose drops or the aircraft sinks.','“Stall.”'],
  ['Recover','Nose to −3° first: the wing flies again. Then maximum power. Keep the wings level and the heading.'],
  ['Clean up','At about 55 knots the nose smoothly to +5°. Positive climb: flaps T/O, without waiting for a confirmation. 67 knots: confirm, then flaps UP.','“Positive climb.”'],
  ['Climb back','76 knots to the first height. 100 knots, about 19 inches. Then E and F.','“Maneuver complete.”']],
 path:[[0,7,{}],[1,8,{map:15,flaps:1,kias:89,pitch:3}],[1,10,{flaps:2,kias:75,pitch:1}],[2,26,{kias:73,pitch:-3.5,alt:3360}],[3,6,{alt:3330,pitch:2,map:IDLE,kias:69}],[4,9,{kias:59,pitch:9,slow:1}],[4,5,{kias:52,pitch:13,slow:1,horn:1}],[5,3,{pitch:-3,kias:53,alt:3300}],[5,5,{map:FULL,kias:57,alt:3250}],[6,5,{pitch:5,kias:63,alt:3240,horn:0}],[6,6,{flaps:1,alt:3262,kias:67}],[6,5,{flaps:0,kias:73,alt:3300}],[7,19,{kias:76,pitch:7.5,alt:3585}],[7,11,{alt:3600,pitch:2,kias:98,map:19.5}],[7,4,{kias:100}]],
 check:{tasks:[['VII.B','Power-off stalls']],page:'p.42 to 43',
  looks:['The area is clear','Approach or landing configuration, as the examiner names it, and a steady descent','Coordinated flight all the time','You name the signs of the stall','Recovery at once after the full stall, in the order of the flight manual, flaps too','Acceleration to the climb speed, then back to the height, heading and speed that the examiner names'],
  limits:[['Lowest height','1,500 ft above the ground. The school: 3,000 ft'],['Heading','±10°'],['Stall in a turn','20° of bank at most, ±10°']]},
 facts:[['Targets',[TRAINING,'p.113 to 115'],[['Lowest height','3,000 ft above the ground'],['Power for the set-up','15 inHg'],['Level off','200 to 300 ft below the first height'],['Bank for a turning stall','20° at most'],['Recovery: pitch','−3°, then maximum power'],['At 55 KIAS','+5°'],['Positive climb','flaps T/O'],['67 KIAS','flaps UP'],['76 KIAS','climb back']]],around],
 errors:['Power before the nose is down','Lifting a dropping wing before the nose is down. Lower the nose first, then level the wings with aileron and rudder together','Ending the recovery while the horn still sounds','Pushing the nose far down and losing much height','Raising the nose too fast: a second stall','Flaps UP before the climb is sure'],errorsFrom:[FLYING,'p.5-17 to 5-21'],
 see:[['aero/spin','What happens on the wing'],['aero/flow','Attached and separated air'],['controls/surface','Flaps and elevator']],from:[TRAINING,'p.113 to 115']},

{id:'power-on',group:'Air work',name:'Power-on stall',
 lead:'The stall from a climb after take-off or a go-around: nose high, much power, right pedal.',
 start:{...cruise,x:0,y:0,dir:0},floor:3000,
 steps:[
  ['Prepare','At least 3,000 feet above the ground. Check A to D. '+setup],
  ['Slow down','11 inches, flaps stay UP. Keep the height while the speed falls.'],
  ['Power and pitch','At 80 knots: 22 inches and the nose to about +18°, never above 20°. Right pedal. For a stall in a turn: 20° of bank at most.'],
  ['Stall','Hold the pitch until the aircraft stalls. Keep the slip ball in the middle: a stall without coordination can become a spin.','“Stall.”'],
  ['Recover','Nose to +5°, maximum power, wings level.'],
  ['Climb','76 knots.'],
  ['Back to the start','When your instructor says so: first heading, first height, 100 knots, about 19 inches. Then E and F.','“Maneuver complete.”']],
 path:[[0,7,{}],[1,13,{map:11,kias:80,pitch:6,slow:1}],[2,8,{map:22,pitch:18,kias:69,alt:3490}],[3,5,{kias:61,alt:3540}],[3,4,{kias:53,alt:3560,horn:1}],[4,3,{pitch:5,kias:55,alt:3550}],[4,6,{map:FULL,kias:66,alt:3552,horn:0}],[5,14,{kias:76,pitch:7.5,alt:3700}],[6,11,{kias:98,pitch:1,map:19.5,alt:3725}],[6,26,{pitch:-1.5,map:16,kias:100,alt:3400}],[6,5,{pitch:2,map:19.5}]],
 check:{tasks:[['VII.C','Power-on stalls']],page:'p.44 to 45',
  looks:['The area is clear','Take-off, departure or cruise configuration, as the examiner names it','Coordinated flight up to the stall','You name the signs of the stall','Recovery at once after the full stall, in the order of the flight manual','Acceleration to the climb speed, then back to the height, heading and speed that the examiner names'],
  limits:[['Lowest height','1,500 ft above the ground. The school: 3,000 ft'],['Power','at least 65 %'],['Heading','±10°'],['Stall in a turn','20° of bank at most, ±10°']],
  note:'See in the power table of the flight manual whether 22 inches give 65 % at your height.'},
 facts:[['Targets',[TRAINING,'p.115 to 117'],[['Lowest height','3,000 ft above the ground'],['Flaps','UP'],['Slow down with','11 inHg'],['At 80 KIAS','22 inHg and pitch +18°, 20° at most'],['Bank for a turning stall','20° at most'],['Recovery: pitch','+5°, then maximum power'],['Climb','76 KIAS']]],around],
 errors:['Too little right pedal, so the left wing drops','Pitch changes again and again, so the stall comes late or not at all','Lifting a dropping wing before the nose is down. Lower the nose first, then level the wings with aileron and rudder together','Pushing far below the horizon','Pulling up too early after the recovery: a second stall'],errorsFrom:[FLYING,'p.5-18 to 5-21'],
 see:[['aero/spin','From a stall without coordination to a spin'],['aero/prop','Four effects pull to the left'],['aero/side','Slip and roll']],from:[TRAINING,'p.115 to 117']},

{id:'emergency-descent',group:'Air work',name:'Emergency descent',
 lead:'Down as fast as the aircraft allows, because of smoke, a fire or a person who needs help.',
 start:{...cruise,x:0,y:0,dir:0,alt:4000},floor:2000,floorIs:'the height to level off in this example',view:'path',
 steps:[
  ['Prepare','For practice: agree on the speed, the flaps and the height to level off. Check A to D. Choose a landing area below you.'],
  ['Power off','Throttle IDLE, RPM lever HIGH RPM: the propeller now works as a brake. Flaps as the flight manual says. In this example they stay UP.'],
  ['Bank and nose down','30 to 45° of bank keeps a positive load on the wings, and you see what is below you. Lower the nose. The speed grows fast.'],
  ['Hold the speed','Close to the speed you agreed on, never above it: 120 knots in this example. In rough air stay below the manoeuvring speed. Keep looking outside.'],
  ['Level off','Start early, about 10 % of the sink rate: 200 feet before the height at 2,000 feet per minute. Wings level, raise the nose smoothly, then power.'],
  ['Afterwards','Checklist, engine instruments, radio call. Then E and F. Do not repeat it many times: the cylinders cool too fast.','“Maneuver complete.”']],
 path:[[0,6,{}],[1,3,{map:IDLE,rpm:2700}],[2,{turn:-35,bank:35},{pitch:-11,kias:116,alt:3870}],[3,{turn:-285,bank:35},{kias:120,pitch:-10,alt:2230}],[4,{turn:-40,bank:28},{pitch:-3,kias:114,alt:2040}],[4,5,{pitch:1,kias:104,alt:2000}],[5,9,{map:19.5,rpm:2400,pitch:2,kias:100}]],
 check:{tasks:[['IX.A','Emergency descent']],page:'p.51',
  looks:['The area is clear','Speed and configuration fit the situation that the examiner describes, and the flight manual','A turn with a positive load on the wings','You know where you are, look outside, and recover smoothly','Checklist and radio call'],
  limits:[['Airspeed','+0 or −10 knots'],['Bank','30 to 45°'],['Level-off','±100 ft']],
  note:'The school’s procedures Rev. 5 have no emergency descent. Ask which speed and which flap setting your instructor wants.'},
 facts:[['Speeds that you must not pass',['Flight manual Rev. 10','p.2-4'],[['Never exceed','178 KIAS'],['Rough air','129 KIAS'],['Flaps T/O','108 KIAS'],['Flaps LDG','91 KIAS']]],
  ['What the descent does','Calculated from the glide ratio and the bank angle',[['Sink rate at 120 knots','about 2,000 ft/min'],['One full circle at 35° of bank','about 1 minute'],['Load factor at 35°','1.22']]],
  ['Level off',[INSTRUMENT,'p.7-48'],[['Begin before the height','10 % of the sink rate']]],
  ['Cooling of the cylinders',[SCHOOL,'p.92'],[['At most','50 °F per minute']]],around],
 errors:['The speed runs away, because you look only at the height','Rolling in without a look at the traffic below','Flaps out above their highest speed','High speed in rough air, above the manoeuvring speed','Levelling off late and pulling hard','Long or repeated practice with the throttle at IDLE, so the cylinders cool too fast'],
 see:[['g1000/primary','The colours of the airspeed tape'],['propeller/system','Why HIGH RPM makes drag at idle'],['aero/load','Load factor in a turn']],from:[FLYING,'p.18-8 to 18-9']},

// ------------------------------------------------------------------ ground reference
{id:'rectangle',group:'Ground reference',name:'Rectangular course',
 lead:'The traffic pattern without a runway. You learn to correct for wind on every leg.',
 start:{x:7265,y:-6677,dir:-45,alt:800,kias:100,map:19.5,rpm:2400,flaps:0,pitch:2},ground:{field:[5400,8400]},wind:{from:180,kt:15,max:25},
 steps:[
  ['Enter','45° to the downwind leg, 600 to 1,000 feet above the ground. 100 knots, 2,400 RPM.'],
  ['Downwind leg','The highest groundspeed. Keep the same distance from the field as you will on the other legs.'],
  ['Turn from downwind','Steep at first, because the groundspeed is at its highest. Turn more than 90°: the nose must point into the wind on the next leg.'],
  ['Across the wind','Hold the crab angle that keeps you parallel to the edge of the field.'],
  ['Turn into the wind','Less than 90°, because you start with a crab. The bank gets smaller as the groundspeed falls.'],
  ['Upwind leg','The lowest groundspeed. No crab.'],
  ['Turn from upwind','The smallest bank at first. Turn less than 90°.'],
  ['Across the wind, then downwind','Crab to the other side. In the turn to downwind, more than 90°, and the bank grows until it is steepest. Leave on the heading you came in with.']],
 path:[[0,{ft:3000},{}],[0,{turn:45,r:2200},{}],[1,{reach:['y',6000]},{}],[2,{turn:-90,r:2200},{}],[3,{reach:['x',-4500]},{}],[4,{turn:-90,r:2200},{}],[5,{reach:['y',-6000]},{}],[6,{turn:-90,r:2200},{}],[7,{reach:['x',4500]},{}],[7,{turn:-90,r:2200},{}],[7,{ft:3000},{}]],
 check:{tasks:[['V.B','Ground reference maneuvers']],page:'p.36 to 37',
  looks:['The area is clear, and the field suits the exercise','Entry at 45° to the downwind leg','The same distance from the field on every leg, in the wind of the day','Coordinated flight, and your eyes on the traffic as well as on the ground'],
  limits:[['Height of the maneuver','600 to 1,000 ft above the ground'],['Height','±100 ft'],['Airspeed','±10 knots']]},
 facts:[['Targets',[TRAINING,'p.104 to 106'],[['Height','600 to 1,000 ft above the ground'],['Airspeed','100 KIAS'],['RPM','2,400'],['Entry','45° to the downwind leg'],['Steepest bank','at both ends of the downwind leg'],['Smallest bank','at both ends of the upwind leg']]],around],
 errors:['The same bank in every turn','Turning exactly 90° and drifting afterwards','Looking only at the field: height and traffic are forgotten','Correcting the drift with rudder in place of a crab angle'],errorsFrom:[FLYING,'p.7-6 to 7-7'],
 see:[['nav/wind','The wind triangle'],['aero/slip','Crab and slip']],from:[TRAINING,'p.104 to 106']},

{id:'s-turns',group:'Ground reference',name:'S-turns across a road',
 lead:'Two equal half circles, one on each side of a road. The wind wants to make one larger than the other.',
 start:{x:0,y:-3600,dir:0,alt:800,kias:100,map:19.5,rpm:2400,flaps:0,pitch:2},ground:{road:1},wind:{from:180,kt:15,max:25},
 steps:[
  ['Enter','Choose a road that lies across the wind. Cross it downwind with the wings level, 600 to 1,000 feet above the ground, 100 knots.'],
  ['Just after the road','The steepest bank of the maneuver: the groundspeed is at its highest.'],
  ['Back to the road','Reduce the bank as the groundspeed falls. Be over the road with the wings level, at a right angle to it.'],
  ['Upwind side','Roll to the other side with little bank. The groundspeed is at its lowest here.'],
  ['To the road again','The bank grows with the groundspeed. Cross the road with the wings level.'],
  ['Leave','Downwind, at the first height. Or go on with the next pair.']],
 path:[[0,{to:['y',0]},{}],[1,{turn:-90,r:2500},{}],[2,{turn:-90,r:2500},{}],[3,{turn:90,r:2500},{}],[4,{turn:90,r:2500},{}],[5,{ft:2600},{}]],
 check:{tasks:[['V.B','Ground reference maneuvers']],page:'p.36 to 37',
  looks:['The area is clear, and the road suits the exercise','Entry at a right angle to the road','Half circles of the same size on both sides','The turn changes direction exactly above the road','Coordinated flight, and your eyes on the traffic as well as on the ground'],
  limits:[['Height of the maneuver','600 to 1,000 ft above the ground'],['Height','±100 ft'],['Airspeed','±10 knots']]},
 facts:[['Targets',[TRAINING,'p.106 to 108'],[['Height','600 to 1,000 ft above the ground'],['Airspeed','100 KIAS'],['Road','at a right angle to the wind'],['Steepest bank','just after you cross downwind'],['Smallest bank','just after you cross upwind'],['Over the road','wings level, at 90°']]],around],
 errors:['The same bank all the way: one half circle gets larger','Wings level too early or too late at the road','Climbing when the bank gets smaller','Starting on a road that does not lie across the wind'],errorsFrom:[FLYING,'p.7-9 to 7-10'],
 see:[['nav/wind','Wind and groundspeed'],['aero/load','Bank and turn radius']],from:[TRAINING,'p.106 to 108']},

{id:'around',group:'Ground reference',name:'Turns around a point',
 lead:'A full circle around one point on the ground, at the same distance, in any wind.',
 start:{x:0,y:-3600,dir:0,alt:800,kias:100,map:19.5,rpm:2400,flaps:0,pitch:2},ground:{point:[-3038,0]},wind:{from:180,kt:15,max:25},
 steps:[
  ['Enter','Downwind, 600 to 1,000 feet above the ground, 100 knots. The point lies about half a mile to the side.'],
  ['Abeam the point','Start the turn with the steepest bank. Here the groundspeed is at its highest.'],
  ['Upwind half','Reduce the bank slowly. On the upwind side it is smallest. The nose points a little into the wind, so the wing tip does not stay on the point.'],
  ['Back to downwind','The groundspeed grows, and so must the bank.'],
  ['Leave','On the heading and at the height you came in.']],
 path:[[0,{to:['y',0]},{}],[1,{turn:-90,r:3038},{}],[2,{turn:-180,r:3038},{}],[3,{turn:-90,r:3038},{}],[4,{ft:2600},{}]],
 check:{tasks:[['V.B','Ground reference maneuvers']],page:'p.36 to 37',
  looks:['The area is clear, and the point suits the exercise','The same radius all the way round','The direction that the examiner names','Coordinated flight, and your eyes on the traffic as well as on the ground'],
  limits:[['Height of the maneuver','600 to 1,000 ft above the ground'],['Height','±100 ft'],['Airspeed','±10 knots']]},
 facts:[['Targets',[TRAINING,'p.108 to 110'],[['Height','600 to 1,000 ft above the ground'],['Airspeed','100 KIAS'],['Distance from the point','about ½ mile'],['Steepest bank','downwind'],['Smallest bank','upwind']]],around],
 errors:['The same bank all the way round: the distance changes','Choosing a point that is hard to see or has no landing place near it','Forgetting height and traffic','Using rudder to hold the distance'],errorsFrom:[FLYING,'p.7-1 and 7-8'],
 see:[['nav/wind','Wind and groundspeed'],['aero/load','Bank and load factor']],from:[TRAINING,'p.108 to 110']},

// ------------------------------------------------------------------ take-off and landing
{id:'short-takeoff',group:'Take-off and landing',name:'Short-field take-off',mass:true,
 lead:'Use all of the runway and all of the power before the aircraft moves.',
 start:{x:0,y:40,dir:0,alt:0,kias:0,map:12,rpm:2700,flaps:1,pitch:0},ground:{runway:3000,trees:3300},wind:{from:0,kt:0,max:15},
 steps:[
  ['Hold the brakes','Line up at the very start of the runway, flaps T/O. Hold the brakes, throttle MAX, check RPM and engine instruments.','“Max power set.”'],
  ['Release','Let the brakes go, keep straight with the pedals.','“40.”'],
  ['Rotate at 59 knots','2 to 3° per second to +7.5°. Accelerate to {climb} knots and hold it until the obstacle is behind you.','“Rotate.” “Positive climb.”'],
  ['400 feet: flaps UP','Then {cruise} knots.','“Flaps up.”']],
 path:[[0,{wait:6},{map:FULL}],[1,{ft:850},{kias:59}],[2,5,{pitch:7.5,kias:'climb',alt:38}],[2,24,{alt:400}],[3,18,{flaps:0,kias:'cruise',alt:670}]],
 check:{tasks:[['IV.E','Short-field take-off and maximum performance climb']],page:'p.23 to 24',
  looks:['The whole length of the runway is used','Brakes hold while you set the power','Power and engine values are confirmed before you let the brakes go','The obstacle speed until the obstacle is cleared, or up to 50 ft','Then the best rate of climb. Flaps after the climb is sure'],
  limits:[['Climb speed to the obstacle','+10 or −5 knots'],['Hold it','to 50 ft or past the obstacle'],['Then best rate of climb','+10 or −5 knots']]},
 facts:[['Targets',[TRAINING,'p.62 to 67'],[['Flaps','T/O'],['Rotate','59 KIAS'],['Pitch','+7.5°'],['First climb','{climb} KIAS'],['Above 400 ft','flaps UP, {cruise} KIAS']]]],
 errors:['Starting some metres down the runway','Pulling too early: more drag, longer roll','Holding the nose down too long: too much speed at lift-off','Lowering the nose over the obstacle','Flaps UP too early'],errorsFrom:[FLYING,'p.6-11 to 6-12'],
 see:[['propeller/system','Static RPM and the governor'],['aero/ground','Drag near the ground'],['brakes/master','Both brakes hold the aircraft']],from:[TRAINING,'p.62 to 67']},

{id:'soft-takeoff',group:'Take-off and landing',name:'Soft-field take-off',mass:true,
 lead:'Get the weight off the wheels early and gain speed just above the ground.',
 start:{x:0,y:40,dir:0,alt:0,kias:6,map:FULL,rpm:2700,flaps:1,pitch:0},ground:{runway:3600,grass:1},wind:{from:0,kt:0,max:15},
 steps:[
  ['Keep rolling','Flaps T/O, stick fully back, do not stop on the soft ground. Throttle MAX, check the engine instruments, hold the centreline.','“Max power set.”'],
  ['Nose wheel light','The nose comes up. Hold about +5°: release some back pressure, so that the tail stays clear. There is no call at 40.'],
  ['Stay low','The aircraft lifts off at 45 to 50 knots. Lower the nose and stay in ground effect until {climb} knots.'],
  ['Climb','+7.5° and {climb} knots.','“Positive climb.”'],
  ['400 feet: flaps UP','Then {cruise} knots.','“Flaps up.”']],
 path:[[0,{ft:280},{kias:26}],[1,{ft:520},{kias:48,pitch:5}],[2,{ft:1000},{pitch:1.5,alt:7,kias:'climb'}],[3,26,{pitch:7.5,alt:400}],[4,18,{flaps:0,kias:'cruise',alt:670}]],
 check:{tasks:[['IV.C','Soft-field take-off and climb']],page:'p.20 to 22',
  looks:['Stick set for the wind, onto the runway without a stop, while the power comes up','Take-off power and engine values confirmed','A pitch attitude that takes the weight off the wheels as soon as possible','Lift-off at the lowest possible speed','In ground effect until the climb speed is reached','Flaps after the climb is sure'],
  limits:[['Climb speed','+10 or −5 knots']]},
 facts:[['Targets',[TRAINING,'p.62 to 67 and 170'],[['Flaps','T/O'],['Pitch in the roll','+5°'],['Lift-off','about 45 to 50 KIAS'],['Climb out of ground effect','{climb} KIAS, +7.5°'],['Above 400 ft','flaps UP, {cruise} KIAS']]],
  ['From a short grass strip',[SCHOOL,'p.53'],['Brakes, flaps T/O, throttle MAX','Stick fully back, release the brakes, keep straight with the pedals','Nose wheel has lifted: release the stick slowly','Lift off as soon as possible, gain speed close to the ground','{climb} KIAS','Above a safe height: 2,400 RPM, flaps UP, pump OFF']]],
 errors:['Stopping on the soft ground','Too little back pressure in the roll: the weight stays on the wheels','Climbing out of ground effect too slowly: the aircraft sinks back','Forgetting the right pedal when the nose wheel is light','Not checking the engine instruments after the power is set'],errorsFrom:[FLYING,'p.6-13 to 6-14'],
 see:[['aero/ground','Ground effect'],['landing/nose','The nose gear'],['controls/path','Stick fully back']],from:[TRAINING,'p.62 to 67']},

{id:'short-landing',group:'Take-off and landing',name:'Short-field landing',mass:true,
 lead:'Touch down at a chosen point at the right speed, then stop.',
 start:{...final,x:0,y:-4600,alt:325},ground:{runway:3000,mark:[0,300]},wind:{from:0,kt:0,max:15},
 steps:[
  ['Stable early','Flaps LDG, {approach} knots, trimmed. Aim a little before the point where you want to touch down.','“Stable.”'],
  ['Flare and touch down','Bring the nose parallel to the runway, close above it, throttle IDLE. Touch down at the point, firmly and with little float.'],
  ['Stop','Flaps UP, maximum braking without locking a wheel, stick back.']],
 path:[[0,{to:['y',-350]},{alt:42}],[1,{to:['y',120]},{map:IDLE,pitch:2,kias:64,alt:5}],[1,{to:['y',330]},{pitch:5,kias:57,alt:0}],[2,{ft:760},{pitch:0,flaps:0,kias:8}]],
 check:{tasks:[['IV.F','Short-field approach and landing']],page:'p.24 to 26',
  looks:['A stabilized approach to a point that you named','Little float, no side drift, the nose along the centreline','Braking and flaps in the way of the flight manual','A go-around in time when it does not fit'],
  limits:[['Airspeed on final','+10 or −5 knots'],['Touchdown','at the point or up to 200 ft beyond']]},
 facts:[['Targets',[TRAINING,'p.86 to 95'],[['Final','flaps LDG, {approach} KIAS'],['Power','16 inHg, IDLE in the flare'],['After touchdown','flaps UP, maximum braking, stick back']]],go],
 errors:['Too fast: the aircraft floats past the point','Too slow with the nose high: no speed left for the flare','Throttle IDLE too early: a hard landing','Aiming at the touchdown point itself','Braking before the wheels carry weight: a tyre locks','Holding on to a poor approach in place of going around'],errorsFrom:[FLYING,'p.9-5 and 9-22 to 9-23'],
 see:[['brakes/disc','The caliper'],['landing/brake','Disc and wheel'],['controls/surface','Flaps UP puts weight on the wheels']],from:[TRAINING,'p.86 to 95']},

{id:'soft-landing',group:'Take-off and landing',name:'Soft-field landing',mass:true,
 lead:'Touch down gently and slowly, and keep the nose wheel in the air.',
 start:{...final,x:0,y:-4600,alt:325},ground:{runway:3600,grass:1},wind:{from:0,kt:0,max:15},
 steps:[
  ['Normal approach','Flaps LDG, {approach} knots, stable.','“Stable.”'],
  ['A little power in the flare','Bring the nose parallel to the ground, close above it, and let the speed fall. Keep the throttle a little above idle until the main wheels are down.'],
  ['Nose wheel off','After touchdown close the throttle and hold the stick back. Lower the nose wheel as late as possible.'],
  ['Keep moving','Stick fully back. Avoid the brakes: the nose wheel must not dig in.']],
 path:[[0,{to:['y',-350]},{alt:42}],[1,{to:['y',300]},{map:12,pitch:3,kias:63,alt:5}],[1,{to:['y',900]},{pitch:6,kias:55,alt:0}],[2,{ft:800},{map:IDLE,pitch:5,kias:38}],[3,{ft:900},{pitch:0,kias:12}]],
 check:{tasks:[['IV.D','Soft-field approach and landing']],page:'p.22 to 23',
  looks:['A stabilized approach to a point that you named','The softest touchdown, without side drift, the nose along the centreline','The nose wheel stays off until the elevator has no more effect','Stick as the flight manual says during the roll, and enough speed to leave the soft area and to taxi on it','A go-around in time when it does not fit'],
  limits:[['Airspeed on final','+10 or −5 knots'],['Touchdown','with the lowest sink rate']]},
 facts:[['Targets',[TRAINING,'p.86 to 95'],[['Final','flaps LDG, {approach} KIAS'],['In the flare','a little above idle'],['After touchdown','throttle IDLE, stick back, no brakes']]],go],
 errors:['Too fast or too steep on final','Closing the throttle too early','Too much power: the aircraft floats','Letting the nose wheel fall','Braking'],errorsFrom:[FLYING,'p.9-23 to 9-24'],
 see:[['landing/nose','The nose gear'],['aero/ground','Ground effect in the flare']],from:[TRAINING,'p.86 to 95']},

{id:'slip',group:'Take-off and landing',name:'Forward slip and crosswind',mass:true,
 lead:'Lose height without gaining speed. Then land with the wind from the side.',
 start:{...final,x:0,y:-6400,alt:830},ground:{runway:5000},wind:{from:300,kt:10,max:15,note:'The low wing always points into the wind.'},view:'follow',
 steps:[
  ['Too high on final','Configured, flaps LDG, on final at about 800 feet.'],
  ['Slip','Throttle IDLE. Lower the wing on the windward side and press the opposite pedal fully. Pitch −5 to −7° keeps {approach} knots, in gusts up to 5 more. The ailerons hold the centreline.'],
  ['Recover','Near the runway numbers, release pedal and aileron together and go back to the normal path. Power as needed.'],
  ['Crosswind landing','From about 100 feet: hold the nose along the runway with the pedals and stop the drift with a little bank into the wind. The windward wheel touches first.'],
  ['Roll','Turn the stick further into the wind as the speed falls.']],
 path:[[0,3,{}],[1,{to:['y',-1500]},{map:IDLE,pitch:-6,lean:-14,yaw:17,alt:170}],[2,{to:['y',-800]},{pitch:-2.5,map:15,lean:0,yaw:0,alt:95}],[3,{to:['y',300]},{align:1,lean:-4,map:13,alt:14}],[3,{to:['y',900]},{pitch:4,map:IDLE,kias:57,alt:0}],[4,{ft:1500},{pitch:0,lean:0,kias:15}]],
 check:{tasks:[['IV.M','Forward slip to a landing']],page:'p.33 to 34',
  looks:['A plan from the downwind leg to a point that you named','Power and flaps set as for this approach','The lowered wing on the windward side','The track stays on the centreline during the slip','From the forward slip to the side slip before the touchdown','Touchdown without side drift, the nose along the centreline'],
  limits:[['Touchdown','at the point or up to 400 ft beyond']]},
 facts:[['Forward slip',[TRAINING,'p.93 to 95'],[['Power','IDLE'],['Pitch','−5 to −7°'],['Airspeed','{approach} KIAS, with gusts up to 5 more, never less'],['Low wing','on the windward side']]],
  ['Crosswind technique',[TRAINING,'p.83 to 84'],[['Up to 7 knots','fly with a crab, straighten the nose before touchdown'],['Above 7 knots','sideslip from about 100 ft above the ground'],['Above 15 knots','a combination of both']]],go],
 errors:['Lowering the wrong wing','Power left on in the slip','Pitch too high: the speed falls','Recovering too late or too abruptly','Letting the wing rise after touchdown','Landing with the nose not along the runway'],errorsFrom:[FLYING,'p.9-13 to 9-20'],
 see:[['aero/slip','Crab, sideslip and forward slip'],['landing/main','Side load on the gear'],['controls/linkage','Stick and ailerons']],from:[TRAINING,'p.83 to 95']},

// ------------------------------------------------------------------ by instruments
{id:'instruments',group:'By instruments',name:'Flying by instruments',mass:true,
 lead:'Level flight, a turn to a heading, a climb and a descent with the view outside covered. Fixed pitch and power do most of the work.',
 start:{...cruise,x:0,y:0,dir:0,alt:3000},floor:2000,floorIs:'an example',view:'path',
 steps:[
  ['Straight and level','2,400 RPM, 19 to 20 inches, pitch +2°, 100 knots, trimmed. Look at the attitude, then at one other value, and back: attitude, height, attitude, heading, attitude, speed.'],
  ['Turn to a heading','Standard rate: 3° in each second, so a full circle takes 2 minutes. The bank is about 15 % of the true airspeed. 100 knots on the display are about 105 knots at this height, so 16°. Begin to roll out half the bank angle before the heading, 8° here.'],
  ['Climb','Pitch +6.5°, throttle MAX, 2,400 RPM, {cruise} knots. Then trim. The same in a turn.'],
  ['Level off','Begin early by 10 % of the climb rate: 70 feet at 700 feet per minute. Lower the nose first. Reduce the power when 100 knots come near, then trim.'],
  ['Descent','14 inches, pitch −2.5°, 100 knots: about 500 feet per minute. Then trim.'],
  ['Level off again','Begin 50 feet before the height: nose to +2°, 19 to 20 inches, trim.']],
 path:[[0,14,{}],[1,{turn:90,bank:16},{}],[2,16,{map:FULL,pitch:6.5,kias:'cruise',alt:3130}],[2,{turn:-60,bank:12},{alt:3400}],[3,8,{pitch:3.5,alt:3490,kias:84}],[3,14,{map:19.5,pitch:2,kias:100,alt:3500}],[4,54,{map:14,pitch:-2.5,alt:3050}],[5,8,{map:19.5,pitch:2,alt:3000}],[5,8,{}]],
 check:{tasks:[['VIII.A','Straight-and-level flight'],['VIII.B','Constant airspeed climbs'],['VIII.C','Constant airspeed descents'],['VIII.D','Turns to headings']],page:'p.46 to 49',
  looks:['Your eyes move from value to value and do not stop at one','Pitch and power are set together at the start of a climb or a descent, on the heading that you were given','Constant speed in climb and descent, straight ahead and in turns','You level off at the height that you were given','A turn at standard rate','Coordinated flight'],
  limits:[['Height','±200 ft'],['Heading','±20°'],['Airspeed','±10 knots'],['Roll-out on a heading','±10°']]},
 facts:[['Targets',[TRAINING,'p.170 to 171'],{head:['','Pitch','RPM','MAP','KIAS'],rows:[['Level','+2°','2,400','19.5','100'],['Climb','+6.5°','2,400','full','{cruise}'],['Descent','−2.5°','2,400','14','100']]}],
  ['Rules of thumb',[INSTRUMENT,'p.7-16 to 7-20'],[['Bank for standard rate','15 % of the true airspeed'],['Begin the roll-out','half the bank angle before the heading'],['Begin to level off','10 % of the climb or sink rate before the height']]]],
 errors:['Staring at one value, for example until the height is right again','Leaving a value out, for example the heading after a turn','Believing one display only, without comparing it with the others','Large pitch changes, and the next change before the first one has worked','Holding a force on the stick in place of trimming','More or less bank than standard rate needs'],errorsFrom:[INSTRUMENT,'p.6-27 to 6-28 and 7-50 to 7-51'],
 see:[['g1000/presets','The same targets on the displays'],['nav/hsi','Heading, course and wind on the HSI'],['architecture/quiz','Which unit has failed?']],from:[INSTRUMENT,'p.7-16 to 7-20']},

{id:'unusual-attitudes',group:'By instruments',name:'Unusual attitudes',
 lead:'The instructor brings the aircraft into a strange attitude while your eyes are closed. You bring it back by the instruments.',
 start:{...cruise,x:0,y:0,dir:75,alt:3500},floor:2000,floorIs:'an example',view:'path',
 steps:[
  ['Nose high: what do you see?','The speed falls, the height grows, the nose is far above the horizon. Do not ask how it happened. Ask what the aircraft is doing.'],
  ['Nose high: recover','Power up, nose down, wings level. In this order, almost at the same time: the speed is the danger.'],
  ['Level again','Nose on the horizon, slip ball in the middle. Height and speed stop changing. Normal power.'],
  ['Nose low: what do you see?','The speed grows, the height falls, often in a steep bank.'],
  ['Nose low: recover','Power back, wings level, then raise the nose smoothly. In this order: pulling in a steep bank makes the spiral tighter and the load higher.'],
  ['Back to the start','Look quickly from value to value, so that you do not correct too much. Then the first height, 100 knots, trim.']],
 path:[[0,6,{}],[0,{turn:45,bank:28},{pitch:17,kias:68,alt:3820}],[1,5,{map:FULL,pitch:-2,kias:76,alt:3850}],[2,10,{pitch:2,kias:98,map:19.5,alt:3850}],[3,{turn:-75,bank:45},{pitch:-14,kias:124,alt:3380}],[4,3,{map:IDLE,pitch:-9,kias:127,alt:3270}],[4,5,{pitch:3,kias:116,alt:3200}],[5,26,{map:22,pitch:4,kias:95,alt:3480}],[5,8,{map:19.5,pitch:2,kias:100,alt:3500}]],
 check:{tasks:[['VIII.E','Recovery from unusual flight attitudes']],page:'p.49 to 50',
  looks:['You recognise the attitude from the instruments: nose high or nose low','Controls, power and configuration in the right order','Steady level flight at the end'],
  limits:[['Ends with','steady level flight'],['In the exercise','nose high and nose low']]},
 facts:[['The order',[INSTRUMENT,'p.7-26 to 7-28'],{head:['','First','Then','Last'],rows:[['Nose high','power up','nose down','wings level'],['Nose low','power back','wings level','nose up']]}],
  ['What a glass cockpit shows',[INSTRUMENT,'p.7-55 to 7-56'],[['Red arrows point to the horizon','nose more than about 30° up or 15° down'],['Other data disappears','nose about 30° up or 20° down, or 65° of bank'],['Horizon line','the white line, not the edge between blue and brown']]]],
 errors:['Pulling first when the nose is low','Looking at one display only, while the other values go on','The aircraft was not trimmed, so a short distraction was enough','Disorder in the cockpit: looking for a chart takes your eyes off the instruments','Reacting to what you feel and not to what you read'],errorsFrom:[INSTRUMENT,'p.7-28 to 7-29 and 7-58 to 7-59'],
 see:[['g1000/primary','Attitude, speed and trend on the PFD'],['aero/load','Bank and load: why wings level comes before pulling'],['g1000/dials','The same with the standby instruments']],from:[INSTRUMENT,'p.7-26 to 7-28']}
]

// The checks of the school: what each of them contains, in the order of the school's training program. The page shows them first.
// items   [name in the school's list, tasks of the FAA test standards, addresses on this site]
// stages  parts: [heading, keys of items], done: what you must reach, ground: what is asked on the ground
//         The heading EASY marks items that are flown, but that nobody fails on.
const items={
 preflight:['Preflight inspection','II.A','flight/walk'],
 cockpit:['Cockpit management','II.B','flight/before'],
 start:['Engine start','II.C','flight/start'],
 radio:['Radio communication','III.A','oral/no-radio'],
 taxi:['Taxi','II.D','flight/taxi'],
 incursion:['Staying clear of active runways','II.D'],
 signs:['Airport signs, markings and lights','II.D'],
 runup:['Before take-off check','II.F','flight/runup'],
 takeoff:['Normal and crosswind take-off','IV.A','maneuvers/pattern'],
 'takeoff-short':['Short-field take-off','IV.E','maneuvers/short-takeoff'],
 'takeoff-soft':['Soft-field take-off','IV.C','maneuvers/soft-takeoff'],
 pilotage:['Pilotage','VI.A','crosscountry/fly'],
 reckoning:['Dead reckoning','VI.A','crosscountry/plan'],
 navigation:['Navigation','VI.B','lab/nav/gps'],
 radar:['Radar services','VI.B','crosscountry/lost'],
 lost:['Lost procedures','VI.D','crosscountry/lost'],
 diversion:['Diversion','VI.C','crosscountry/divert'],
 level:['Straight and level flight','VIII.A','maneuvers/instruments'],
 descents:['Descents at constant airspeed','VIII.C','maneuvers/instruments'],
 headings:['Turns to headings','VIII.D','maneuvers/instruments'],
 rate:['Standard rate turn','VIII.D','maneuvers/instruments'],
 tracking:['Tracking a VOR or GPS course','VIII.F','lab/nav/track','lab/nav/vor'],
 attitudes:['Recovery from unusual attitudes','VIII.E','maneuvers/unusual-attitudes'],
 'by-radio':['Radio, navigation systems and radar services','VIII.F','lab/nav/hsi'],
 steep:['Steep turns','V.A','maneuvers/steep'],
 slow:['Slow flight','VII.A','maneuvers/slow'],
 'power-off':['Power-off stalls','VII.B','maneuvers/power-off'],
 'power-on':['Power-on stalls','VII.C','maneuvers/power-on'],
 spin:['Spin awareness','VII.D','oral/spin'],
 down:['Emergency descent','IX.A','maneuvers/emergency-descent'],
 forced:['Emergency approach and landing','IX.B','maneuvers/emergency'],
 failures:['Systems and equipment malfunctions','IX.C','oral'],
 's-turns':['S-turns','V.B','maneuvers/s-turns'],
 around:['Turns around a point','V.B','maneuvers/around'],
 pattern:['Traffic pattern','III.B','maneuvers/pattern'],
 'go-around':['Go-around','IV.N','maneuvers/go-around'],
 landing:['Normal and crosswind landing','IV.B','maneuvers/pattern','maneuvers/slip'],
 slips:['Slips to landing','IV.M','maneuvers/slip'],
 'landing-short':['Short-field landing','IV.F','maneuvers/short-landing'],
 'landing-soft':['Soft-field landing','IV.D','maneuvers/soft-landing'],
 stop:['Stop and go, if the check pilot asks for it',''],
 after:['After landing, parking and securing','XII.A','flight/landing'],
 climbs:['Climbs at constant airspeed by instruments','VIII.B','maneuvers/instruments'],
 rectangle:['Rectangular course','V.B','maneuvers/rectangle'],
 equipment:['Emergency equipment and survival gear','IX.D','oral/emergency-equipment','oral/night-in-the-hills']
}
const EASY='Flown as well, but nobody fails on them'
const ground='preflight cockpit start radio taxi incursion signs runup'
window.stages={from:'School training program, core phase, Rev. 3',EASY,items,
 list:[
  {id:'stage-1',name:'Stage 1 check',page:'p.56',time:'1.5 hours',
   goal:'Fly the aircraft safely without help from the instructor.',
   done:['You need no help from the check pilot','Every maneuver is safe','Every landing is safe'],
   parts:[['Before the flight',ground],['In the air','takeoff slow power-off forced down failures'],['Pattern and landing','pattern go-around landing after']],
   ground:'Weather, performance, mass and balance, certificates and documents, airspace D, E and G with the VFR minimums, airworthiness for a day VFR flight, aircraft systems, collision, windshear and wake turbulence, working as a crew, threats and errors'},
  {id:'stage-2',name:'Stage 2 check',page:'p.82 to 83',time:'1.7 hours, 0.3 of them by instruments',
   goal:'Plan and navigate a flight, and go to another airport when the check pilot changes the situation.',
   done:['Lost: you find your position promptly','Diversion: you identify the airport and enter its pattern without help','The normal landing stays within the FAA limits'],
   parts:[['Before the flight',ground],['Finding the way','takeoff pilotage reckoning navigation'],['By instruments','level headings rate tracking attitudes'],['A change of plan','radar lost diversion'],['Pattern and landing','pattern go-around landing after'],[EASY,'takeoff-short takeoff-soft landing-short landing-soft slips']],
   ground:'Cross-country planning and navigation log, diversion, radar services, opening and closing a flight plan, documents, inoperative equipment, weather, performance, mass and balance, VFR minimums, engine and propeller'},
  {id:'stage-3',name:'Stage 3 check',page:'p.105 to 106',time:'2.0 hours, 0.3 of them by instruments',
   goal:'Show every task that the FAA practical test asks for.',
   done:['All tasks stay within the FAA limits'],
   parts:[['Before the flight','preflight cockpit start radio taxi signs incursion runup'],['Take-off','takeoff takeoff-soft takeoff-short'],['Finding the way','pilotage reckoning navigation radar diversion lost'],['By instruments','descents headings attitudes by-radio'],['Air work','steep slow power-off power-on spin down forced failures'],['Ground reference','s-turns around'],['Pattern and landing','pattern go-around slips landing landing-short landing-soft stop after']],
   ground:'The topics of the first two checks. In addition: day and night VFR equipment, airworthiness directives and records, all airspace classes, aeromedical factors, spin entry and recovery'}
 ],
 // In the FAA standards for the private pilot, but in none of the three lists above.
 rest:'climbs rectangle equipment'}
window.acsDoc=ACS
}
