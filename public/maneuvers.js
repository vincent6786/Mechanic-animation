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
//   floor   height of the plane that is drawn below the path. Without it, the ground.
//   wind    {from: degrees, kt: at the start, max}. The reader changes the speed.
//
// Order of trust: the school's procedures, the school's training manual, the flight manual. Call the school only "the school".
{
const SCHOOL='School procedures Rev. 5',TRAINING='School training manual Rev. 10',ACS='FAA test standards, private pilot (ACS-6C)',FLYING='FAA airplane flying handbook'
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
 facts:[['Targets in the pattern',[TRAINING,'p.170 to 171'],{head:['','Pitch','RPM','MAP','Flaps','KIAS'],rows:[
   ['First climb','+7.5°','2,700','full','T/O','{climb}'],['Above 400 ft','+7.5°','2,700','full','UP','{cruise}'],['Downwind','+2°','2,400','19.5','UP','100'],
   ['Abeam','−3°','2,400','13','T/O','80'],['Base','−3°','2,700','15','LDG','75'],['Final','−2.5°','2,700','16','LDG','{approach}']]}],
  ['Places and heights',[TRAINING,'p.71 to 77'],[['Pattern altitude','1,000 ft above the ground'],['Entry','45° to the middle of the downwind leg, at pattern altitude at least 1 NM before it'],['Distance from the runway','0.75 to 1.2 NM'],['Turn to crosswind','300 ft below pattern altitude'],['Turn to base','45° behind, about 800 ft'],['Bank in the turns','20 to 25°, 30° at most']]],['Touch-and-go',[SCHOOL,'p.69'],[['Least speed, flaps T/O','{climb} KIAS']]],go,['Limits in the check',[ACS,'p.17 and 20'],[['Height','±100 ft'],['Airspeed in the pattern','±10 knots'],['Airspeed on final','+10 or −5 knots'],['Touchdown','at the point or up to 400 ft beyond']]]],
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
 facts:[['Go-around',[SCHOOL,'p.96'],{head:['','Flaps','KIAS'],rows:[['After power and pitch','LDG','{climb}'],['Positive climb','T/O','{climb}'],['Above 400 ft','UP','{cruise}'],['From 1,000 ft: 2,400 RPM, pump OFF','UP','{cruise}']]}],go,['Limits in the check',[ACS,'p.35'],[['Power','at once'],['Climb speed','+10 or −5 knots'],['Flaps','after the climb is sure']]]],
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
 facts:[['Glide',[SCHOOL,'p.30'],[['Flaps UP','{cruise} KIAS'],['Propeller windmilling','8.8 : 1, or 1.45 NM for each 1,000 ft']]],['Key heights',[TRAINING,'the diagram of the emergency approach, page not known'],[['High key','1,500 ft above the field'],['Low key','1,000 ft above the field'],['Bank','15 to 20°']]],['Limits in the check',[ACS,'p.52'],[['Glide speed','±10 knots'],['Field and path','fit height, wind and obstacles']]]],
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
 facts:[['Targets',[TRAINING,'p.101 to 103 and 170'],[['Lowest height','2,000 ft above the ground'],['Bank','45°, for the commercial license 50°'],['Pitch','+2.5°'],['Power','2,400 RPM, 22 to 23 inHg'],['Airspeed','100 KIAS'],['Start the roll-out','20 to 30° before the heading']]],
  ['Limits in the check',[ACS,'p.36'],[['Height','±100 ft'],['Airspeed','±10 knots'],['Bank','±5°'],['Roll-out','±10°']]],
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
 facts:[['Targets',[TRAINING,'p.110 to 112 and 170'],[['Lowest height','3,000 ft above the ground'],['Airspeed','5 to 10 knots above the stall speed'],['Example at 2,646 lb','stall 52 KIAS, so 57 to 62'],['Pitch','+3°'],['Power','2,400 RPM, 19 to 20 inHg'],['Bank in a turn','less than 10°']]],around,['Limits in the check',[ACS,'p.42'],[['Height','±100 ft, never below 1,500 ft above the ground'],['Heading','±10°'],['Airspeed','+10 or −0 knots'],['Bank','±10°'],['Stall warning','none during the exercise']]]],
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
 facts:[['Targets',[TRAINING,'p.113 to 115'],[['Lowest height','3,000 ft above the ground'],['Power for the set-up','15 inHg'],['Level off','200 to 300 ft below the first height'],['Bank for a turning stall','20° at most'],['Recovery: pitch','−3°, then maximum power'],['At 55 KIAS','+5°'],['Positive climb','flaps T/O'],['67 KIAS','flaps UP'],['76 KIAS','climb back']]],around,['Limits in the check',[ACS,'p.43'],[['Lowest height','1,500 ft above the ground. The school wants more'],['Heading','±10°'],['In a turn','20° of bank at most, ±10°'],['Recovery','after the full stall, promptly']]]],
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
 facts:[['Targets',[TRAINING,'p.115 to 117'],[['Lowest height','3,000 ft above the ground'],['Flaps','UP'],['Slow down with','11 inHg'],['At 80 KIAS','22 inHg and pitch +18°, 20° at most'],['Bank for a turning stall','20° at most'],['Recovery: pitch','+5°, then maximum power'],['Climb','76 KIAS']]],around,['Limits in the check',[ACS,'p.44 to 45'],[['Lowest height','1,500 ft above the ground. The school wants more'],['Heading','±10°'],['In a turn','20° of bank at most, ±10°'],['Power','at least 65 %'],['Recovery','after the full stall, promptly']]]],
 errors:['Too little right pedal, so the left wing drops','Pitch changes again and again, so the stall comes late or not at all','Lifting a dropping wing before the nose is down. Lower the nose first, then level the wings with aileron and rudder together','Pushing far below the horizon','Pulling up too early after the recovery: a second stall'],errorsFrom:[FLYING,'p.5-18 to 5-21'],
 see:[['aero/spin','From a stall without coordination to a spin'],['aero/prop','Four effects pull to the left'],['aero/side','Slip and roll']],from:[TRAINING,'p.115 to 117']},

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
 facts:[['Targets',[TRAINING,'p.104 to 106'],[['Height','600 to 1,000 ft above the ground'],['Airspeed','100 KIAS'],['RPM','2,400'],['Entry','45° to the downwind leg'],['Steepest bank','at both ends of the downwind leg'],['Smallest bank','at both ends of the upwind leg']]],around,['Limits in the check',[ACS,'p.37'],[['Height','±100 ft, chosen between 600 and 1,000 ft'],['Airspeed','±10 knots'],['Entry','45° to the downwind leg']]]],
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
 facts:[['Targets',[TRAINING,'p.106 to 108'],[['Height','600 to 1,000 ft above the ground'],['Airspeed','100 KIAS'],['Road','at a right angle to the wind'],['Steepest bank','just after you cross downwind'],['Smallest bank','just after you cross upwind'],['Over the road','wings level, at 90°']]],around,['Limits in the check',[ACS,'p.37'],[['Height','±100 ft, chosen between 600 and 1,000 ft'],['Airspeed','±10 knots'],['Entry','at right angles to the line'],['Change of bank','directly over the line']]]],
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
 facts:[['Targets',[TRAINING,'p.108 to 110'],[['Height','600 to 1,000 ft above the ground'],['Airspeed','100 KIAS'],['Distance from the point','about ½ mile'],['Steepest bank','downwind'],['Smallest bank','upwind']]],around,['Limits in the check',[ACS,'p.37'],[['Height','±100 ft, chosen between 600 and 1,000 ft'],['Airspeed','±10 knots']]]],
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
 facts:[['Targets',[TRAINING,'p.62 to 67'],[['Flaps','T/O'],['Rotate','59 KIAS'],['Pitch','+7.5°'],['First climb','{climb} KIAS'],['Above 400 ft','flaps UP, {cruise} KIAS']]],['Limits in the check',[ACS,'p.24'],[['Climb over the obstacle','+10 or −5 knots, up to 50 ft above the surface'],['After that','best rate of climb, +10 or −5 knots']]]],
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
 facts:[['Targets',[TRAINING,'p.62 to 67 and 170'],[['Flaps','T/O'],['Pitch in the roll','+5°'],['Lift-off','about 45 to 50 KIAS'],['Climb out of ground effect','{climb} KIAS, +7.5°'],['Above 400 ft','flaps UP, {cruise} KIAS']]],
  ['From a short grass strip',[SCHOOL,'p.53'],['Brakes, flaps T/O, throttle MAX','Stick fully back, release the brakes, keep straight with the pedals','Nose wheel has lifted: release the stick slowly','Lift off as soon as possible, gain speed close to the ground','{climb} KIAS','Above a safe height: 2,400 RPM, flaps UP, pump OFF']],['Limits in the check',[ACS,'p.21 to 22'],[['Line up','without stopping'],['Lift off','as slow as possible, then speed close to the ground'],['Climb','+10 or −5 knots']]]],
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
 facts:[['Targets',[TRAINING,'p.86 to 95'],[['Final','flaps LDG, {approach} KIAS'],['Power','16 inHg, IDLE in the flare'],['After touchdown','flaps UP, maximum braking, stick back']]],go,['Limits in the check',[ACS,'p.25'],[['Airspeed on final','+10 or −5 knots'],['Touchdown','at the point or up to 200 ft beyond'],['Float','as little as possible']]]],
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
 facts:[['Targets',[TRAINING,'p.86 to 95'],[['Final','flaps LDG, {approach} KIAS'],['In the flare','a little above idle'],['After touchdown','throttle IDLE, stick back, no brakes']]],go,['Limits in the check',[ACS,'p.23'],[['Airspeed on final','+10 or −5 knots'],['Touchdown','softly, without side drift'],['Nose wheel','off the ground as long as the elevator can hold it']]]],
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
 facts:[['Forward slip',[TRAINING,'p.93 to 95'],[['Power','IDLE'],['Pitch','−5 to −7°'],['Airspeed','{approach} KIAS, with gusts up to 5 more, never less'],['Low wing','on the windward side']]],
  ['Crosswind technique',[TRAINING,'p.83 to 84'],[['Up to 7 knots','fly with a crab, straighten the nose before touchdown'],['Above 7 knots','sideslip from about 100 ft above the ground'],['Above 15 knots','a combination of both']]],go,['Limits in the check',[ACS,'p.34'],[['Touchdown','at the point or up to 400 ft beyond'],['Side drift','none'],['Nose','along the centreline']]]],
 errors:['Lowering the wrong wing','Power left on in the slip','Pitch too high: the speed falls','Recovering too late or too abruptly','Letting the wing rise after touchdown','Landing with the nose not along the runway'],errorsFrom:[FLYING,'p.9-13 to 9-20'],
 see:[['aero/slip','Crab, sideslip and forward slip'],['landing/main','Side load on the gear'],['controls/linkage','Stick and ailerons']],from:[TRAINING,'p.83 to 95']}
]}
