'use strict'
// Numbers and checks for every lab. The portal shows them beside an open lab and on the page #numbers.
//
// To correct a value, edit it here and commit. Nothing has to be rebuilt.
//
//   lab id: {
//     limits: [ [title, source, rows] ]
//     checks: [ [title, source, steps or rows] ]          normal operation
//     fails:  [ [title, source, steps or rows, memory] ]  what to do when it fails
//   }
//   rows    [name, value] or [name, value, scale]. For values and rules.
//   steps   plain texts in the order in which they are done. They get numbers on screen.
//   memory  how many of the first steps are memory items. Leave it out if the list has none.
//   source  [document, page]. The tag [UNVERIFIED — check …] is added to every source on screen.
//   scale   numbers and colours in turn: [0,'red',25,'green',95]. '' leaves a stretch without colour.
//   table   {head: [corner, columns …], rows: [ [name, value, value …] ]} instead of rows, for values by mass.
//
// Order of trust: the school's procedures, the flight manual and its supplements, the maintenance manual.
// Call the school only "the school". A list used by more than one lab stands once, at the top.

// SCHOOL is the edition of 1 December 2025. Its pages are the printed ones. The current flight manual overrides it.
// G1000 is the supplement of this aircraft (software 0321.23). OLDER is the earlier edition with the same values.
// Its page numbers stand here until somebody looks up the pages in the edition of the aircraft.
const SCHOOL='School procedures Rev. 5',FLIGHT='Flight manual Rev. 10',G1000='G1000 supplement 190-00492-11 Rev. 8',OLDER='G1000 supplement 190-00303-02 Rev. 13',LYCOMING='Lycoming 60297-36',MAINT='Maintenance manual',TYPE='EASA type certificate',HANDBOOK='FAA pilot handbook'

// ------------------------------------------------------------------ numbers used by several labs
const RPM=['RPM','500 to 2,700',[500,'green',2700,'red',3000]]
const OIL_PRESSURE=['Oil pressure','55 to 95 PSI',[0,'red',25,'yellow',55,'green',95,'yellow',98,'red',115]]
const OIL_HEAT=['Oil temperature','149 to 230 °F',[100,'',149,'green',230,'yellow',245,'red',260]]
const HEAD=['Cylinder head','150 to 475 °F',[60,'',150,'green',475,'yellow',500,'red',560]]
const FUEL_PRESSURE=['Fuel pressure','14 to 35 PSI',[0,'red',14,'green',35,'red',45]]
const engineBands=['Normal range on the engine display',[G1000,'p.2-1 to 2-7'],[RPM,OIL_PRESSURE,OIL_HEAT,HEAD,FUEL_PRESSURE,['Fuel flow','1 to 20 US gal/h',[0,'',1,'green',20]]]]
const starter=['Starter',[SCHOOL,'p.78 to 82'],[['Longest try','10 s'],['Pause between tries','20 s'],['Pause after 6 tries','30 min'],['Oil pressure in the green','within 15 s, or switch the engine off'],['Cold or warm engine','no document gives a temperature. Ask your instructor']]]
// The tape and the standby indicator have different lower limits. Both documents are right for their instrument.
const speeds=['Speed tape of the G1000',[G1000,'p.2-1 to 2-7'],[
 ['Indicated airspeed','up to 178 KIAS',[20,'red',53,'yellow',58,'both',91,'green',129,'yellow',178,'red',200]],
 ['Red and yellow at the bottom','close to the stall'],['Flaps T/O','108 KIAS'],['Flaps LDG','91 KIAS, end of the white band'],['Rough air','129 KIAS'],['Never exceed','178 KIAS']]]
const standbySpeeds=['Standby airspeed indicator',[FLIGHT,'p.2-4'],[
 ['Indicated airspeed','up to 178 KIAS',[40,'',49,'white',52,'both',91,'green',129,'yellow',178,'red',200]]]]
const byMass=['Speeds in KIAS for your mass',[SCHOOL,'p.8, 30, 69'],{
 head:['Mass in lb','1,874','2,205','2,535','2,646'],
 rows:[
  ['Climb, flaps T/O',54,60,66,67],
  ['Climb, flaps UP',60,68,73,76],
  ['Approach, flaps LDG',58,63,71,73],
  ['Glide, flaps UP',60,68,73,76],
  ['Engine failure, flaps T/O',59,66,72,74]]}]
const otherSpeeds=['Other speeds of the school',[SCHOOL,'p.18, 88, 95'],[['Rotate','59 KIAS'],['Approach at 2,407 lb','67 KIAS'],['Restart in flight','80 KIAS']]]
const glideRatio=['Glide ratio',[SCHOOL,'p.30'],[['Propeller windmilling','8.8 : 1, or 1.45 NM for each 1,000 ft'],['Propeller stopped','10.3 : 1, or 1.70 NM. Not always possible at a safe speed']]]
const cruise=['Cruise',[SCHOOL,'p.90 to 92'],[['RPM','1,800 to 2,400'],['Cylinder head','150 to 400 °F, in fast cruise 435 °F at most'],['Oil temperature','165 to 220 °F, not below 180 °F for long'],['Cooling of the cylinders','50 °F per minute at most']]]
const mixture=['Mixture in cruise',[SCHOOL,'p.92'],[['Best economy, up to 75 %','lean slowly until the engine runs rough, then forward until it is smooth. The EGT is at its peak'],['Best power','from there enrich until the EGT is 100 °F lower'],['Before more power','mixture slowly RICH first']]]

// ------------------------------------------------------------------ normal steps used by several labs
const climb=['Take-off and climb',[SCHOOL,'p.87 to 89'],['Throttle MAX: 2,680 ± 20 RPM. Less, or rough: abort','Rotate at 59 KIAS, climb at 67 KIAS','Above 400 ft: flaps UP, 76 KIAS','From 1,000 ft above the ground: 2,400 RPM, electric fuel pump OFF','From 5,000 ft density altitude: pump ON, lean to keep the EGT']]
const landing=['Before landing',[SCHOOL,'p.94 to 95'],['Fullest tank, landing light ON','Below 108 KIAS: flaps T/O','Electric fuel pump ON, mixture RICH, RPM lever HIGH RPM','Below 91 KIAS: flaps LDG','Approach speed for your mass']]
const shutdown=['Shutdown',[SCHOOL,'p.97'],['Parking brake set, avionics master OFF','1,000 RPM','Ignition OFF until RPM drops, then BOTH at once: grounding check','Mixture LEAN: the engine stops','Ignition OFF, key out, lights OFF','Listen on 121.5 MHz: the emergency transmitter must be silent','Master switch OFF']]

// ------------------------------------------------------------------ failures used by several labs
// The lists with memory items are those of the quick action index, p.1 of the school's procedures.
const groundProblem=['Engine problem on the ground',[SCHOOL,'p.6'],['Throttle IDLE','Brakes as needed','Switch the engine off, or find the cause','Oil pressure below the green: engine off at once','Not solved: do not fly'],3]
const abort=['Engine problem, still enough runway',[SCHOOL,'p.7'],['Throttle IDLE, land straight ahead','On the ground: brakes as needed','A collision is likely and you have time: fuel selector OFF, mixture LEAN, ignition OFF, master switch OFF'],3]
const takeoffFailure=['Engine fails after lift-off',[SCHOOL,'p.8'],['59 to 74 KIAS for your mass. Below a safe height: straight ahead, do not turn back','Check the selected tank','Electric fuel pump ON','Ignition BOTH','Throttle MAX, RPM lever HIGH RPM','Mixture RICH, leaner above 5,000 ft','Alternate air OPEN'],7]
const restart=['Engine stops, propeller turns',[SCHOOL,'p.18'],['80 KIAS','Fullest tank','Ignition BOTH','Mixture as the altitude needs it','Electric fuel pump ON','Alternate air OPEN','No start: mixture LEAN','Mixture slowly forward until the engine starts','Still no start: flaps UP, glide speed, emergency landing'],8]
const restartStopped=['Engine stops, propeller stands still',[SCHOOL,'p.21'],['80 KIAS','Electrical equipment OFF','Avionics master OFF','Battery ON','Check the mixture','Check the fuel selector','Electric fuel pump ON','Alternate air OPEN','Ignition START','Above about 130 KIAS the propeller starts to turn by itself, ignition BOTH. This costs 1,000 ft or more'],9]
const glide=['Glide',[SCHOOL,'p.30'],['Flaps UP','60 to 76 KIAS for your mass'],2]
const emergencyLanding=['Landing without engine',[SCHOOL,'p.31'],['Choose a field. No level one: land uphill','Mind the wind','Fly a short circuit and look for obstacles','60 to 76 KIAS for your mass','Time left: tell ATC','Fuel selector OFF','Sure to reach the field: flaps LDG, harnesses tight. Time left: ignition and master OFF','Touch down as slowly as possible'],8]
const rough=['Engine runs rough',[SCHOOL,'p.9'],['60 to 76 KIAS for your mass','Electric fuel pump ON, check the tank','Check the engine instruments','Check throttle and RPM lever','Mixture for smooth running','Alternate air OPEN','Ignition BOTH','Try other settings of throttle, RPM and mixture','Not enough power: emergency landing']]
const oilLow=['Low oil pressure',[SCHOOL,'p.10'],['Check the warning and the oil temperature','Temperature normal, no warning: probably the indication. Keep watching both','Temperature rising or a warning: least power that keeps you flying, land as soon as possible, expect the engine to fail','Near zero with vibration, noise, smoke or oil loss: shut down, emergency landing']]
const headHot=['Cylinder head in the yellow or above',[SCHOOL,'p.13'],['Check the mixture. Enrich it if necessary','Check the oil temperature. If it is high too, check the oil pressure','Oil pressure low: go to the low oil pressure steps','Oil pressure green: less power','No improvement: nearest suitable airfield. Be ready for an emergency landing']]
const oilHot=['High oil temperature',[SCHOOL,'p.12'],['Compare cylinder head and exhaust gas temperature','Both normal: probably the indication. A steady 26 °F or 317 °F means a failed sensor','One is high too: check the oil pressure. Low: go to the low oil pressure steps','Oil pressure green: enrich the mixture if necessary, less power','No improvement: nearest suitable airfield']]
const rpmHigh=['RPM too high',[SCHOOL,'p.14'],['Check the friction of the levers','Check the oil pressure. Low: the propeller goes to high RPM. Set RPM with the throttle','Oil pressure normal: pull the RPM lever back and listen','You hear RPM fall: the indication is wrong','You hear no change: the governor has failed. Set RPM with the throttle']]
const rpmLow=['RPM too low',[SCHOOL,'p.15'],['Electric fuel pump ON, check the tank','Friction of the levers tight enough','RPM lever HIGH RPM, and listen','You hear RPM rise: the indication is wrong','You hear no rise: the governor has failed. Set RPM with the throttle, nearest suitable airfield']]
const cables=['A lever cable breaks',[SCHOOL,'p.19 to 20'],[['Mixture','keep your altitude to the nearest airfield. In the descent, test more power. A go-around may be impossible'],['Throttle','set the power with the RPM lever. Land with the engine shut down'],['RPM lever','set the power with the throttle. Land normally']]]
const vapour=['Vapour lock on the ground',[SCHOOL,'p.84 to 85'],['Signs: idle RPM and fuel flow wander, the engine answers slowly or stops at idle','1,800 to 2,000 RPM for 1 to 2 minutes','Throttle IDLE: it must run smoothly','1,200 RPM, lean for the highest RPM','Just before take-off: take-off mixture, full throttle for 10 s']]
const breakers=['A circuit breaker is out',[SCHOOL,'p.iv'],['In flight: leave it out','Only if safety needs that system: wait at least 2 minutes, then reset it once','On the ground: reset it only after maintenance']]
const noPower=['Alternator failure in flight',[SCHOOL,'p.37'],['Circuit breakers in','ALT switch OFF, then ON','Still failed: ESS BUS ON','Pull the transponder breaker','Switch off what you do not need','Land within 30 minutes','Attitude on the PFD lost: HORIZON EMERGENCY ON']]
const groundPower=['Alternator warning on the ground',[SCHOOL,'p.38, 51'],['1,200 RPM. At idle the warning can come without a failure','Electrical equipment OFF','Check the ammeter','It still flashes and reads zero: end the flight preparation']]
const smoke=['Electrical fire in flight',[SCHOOL,'p.27 to 28'],['HORIZON EMERGENCY ON','Master switch OFF','Cabin heat OFF','Emergency windows open if required','Fly by the standby instruments','Land as soon as possible','You need equipment, first try: battery ON, ESS BUS ON','Smoke stays, second try: ALT ON, ESS BUS OFF, pull the breakers BATT and ESS TIE'],6]
const engineFire=['Engine fire in flight',[SCHOOL,'p.26'],['Cabin heat OFF','Choose a field','Sure to reach it: fuel selector OFF','Throttle MAX','Electric fuel pump OFF','Master switch stays ON','Emergency windows open if required','Emergency landing without engine'],8]
const startFire=['Engine fire during the start',[SCHOOL,'p.22'],['Fuel selector OFF','Cabin heat OFF','Brakes','Aircraft has stopped: throttle MAX','Master switch OFF','Engine has stopped: ignition OFF','Canopy open','Leave the aircraft at once'],8]
const takeoffFireStop=['Fire at take-off, still enough runway',[SCHOOL,'p.24'],['Throttle IDLE','Cabin heat OFF','Brakes: stop the aircraft','Then the steps for a fire on the ground'],4]
const takeoffFireFly=['Fire at take-off, too late to stop',[SCHOOL,'p.25'],['Cabin heat OFF','Fly a short circuit and land on the airfield','59 to 74 KIAS for your mass. Below a safe height: straight ahead','High enough to reach the field: fuel selector OFF','Electric fuel pump OFF','Cabin heat OFF','Master switch OFF','Emergency windows open if required','Landing without engine. With these flaps it gets longer'],9]
const groundFire=['Electrical fire on the ground',[SCHOOL,'p.23'],['Master switch OFF','Throttle IDLE','Mixture LEAN','Ignition OFF','Canopy open','Leave the aircraft at once'],6]
const displays=[
 ['A display goes dark',[SCHOOL,'p.43'],['Push the red DISPLAY BACKUP button. It must stand OUT, also when the backup display came by itself','Fly with the display that works. It shows flight and engine data together','Normal mode again: one try at most, button IN']],
 ['Attitude or heading lost',[SCHOOL,'p.44'],['Use the standby attitude indicator, the compass and the map','The course pointer now points straight up. Set the course in its window']],
 ['Air data lost',[SCHOOL,'p.44'],['Use the standby airspeed indicator and altimeter','True airspeed, outside temperature and wind are lost too','Land as soon as practical']],
 ['Engine data lost',[SCHOOL,'p.45'],['Set the power by lever position, engine sound and airspeed','Watch the other indications','Take the fuel flow from the tables of the flight manual']]
]
const hot=['A fan fails or a unit gets too hot',[SCHOOL,'p.59 to 61'],[['FAN FAIL on the ground','no take-off at night or in instrument conditions'],['PFD OVERHEAT','compare with the standby instruments. If they differ: DISPLAY BACKUP, pull the PFD breaker'],['MFD OVERHEAT','DISPLAY BACKUP, compare both displays'],['GIA OVERHEAT','transmit as little as possible. Both units: land as soon as practical']]]
const icing=['Ice',[SCHOOL,'p.35'],['Leave the icing area','Pitot heat ON, cabin heat ON, air to the canopy','Raise RPM: less ice on the propeller','Alternate air OPEN','Emergency windows open if required','PITOT FAIL: alternate static OPEN, emergency windows closed']]

// ------------------------------------------------------------------ labs
window.sheets={
 engine:{
  limits:[
   ['Lycoming IO-360-M1A',[LYCOMING,'the page'],[['Power','180 hp at 2,700 RPM'],['Firing order','1 – 3 – 2 – 4'],['Spark','25° before top dead centre'],['Displacement','361 in³'],['Compression','8.5 : 1']]],
   engineBands,cruise],
  checks:[mixture,shutdown],
  fails:[groundProblem,abort,takeoffFailure,restart,rough,engineFire,cables]},
 starting:{
  limits:[starter],
  checks:[
   ['Cold engine',[SCHOOL,'p.78 to 79'],['Strobe light ON','Electric fuel pump ON. Listen for it','Throttle 3 cm open','Mixture RICH for 3 to 5 s, then LEAN','Throttle back to 1 cm','Electric fuel pump OFF','Ignition START','Engine fires: mixture rapidly RICH, 1,000 RPM','Oil pressure green within 15 s, then lean as needed','ALT switch ON, check the ammeter']],
   ['Warm engine',[SCHOOL,'p.80 to 81'],['As above, but mixture RICH for only 1 to 3 s','Throttle stays at 3 cm']]],
  fails:[
   ['Flooded engine',[SCHOOL,'p.81 to 82'],['Strobe light ON, electric fuel pump OFF','Mixture fully LEAN, throttle half open','Ignition START','Engine fires: throttle toward IDLE, mixture rapidly RICH, 1,000 RPM','Oil pressure green within 15 s','ALT switch ON, check the ammeter']],
   ['Starter does not disengage',[SCHOOL,'p.39'],['Sign: the starter message stays on after the start','Throttle IDLE','Mixture LEAN','Ignition OFF','Master switch OFF. End the flight preparation']],
   startFire,groundFire]},
 induction:{
  limits:[['Alternate air',[OLDER,'p.21, 27, 37'],[['Start and take-off','CLOSED'],['Ice, or manifold pressure drops','OPEN'],['Lever','left of the centre console, pull = OPEN']]]],
  checks:[['Alternate air CLOSED',[SCHOOL,'p.76, 86'],['Before the start','Again at the end of the run-up, at 1,000 RPM']],mixture],
  fails:[icing,rough,vapour]},
 fuel:{
  limits:[
   ['Tanks',[FLIGHT,'p.7-26 to 7-31'],[['Capacity','20.6 US gal each side'],['Unusable','0.5 US gal each side'],['Gauge shows','17 US gal at most'],['Low fuel caution','below 3 ± 1 US gal'],['Grade','100LL, blue'],['Selector to OFF','lift the catch, turn right past RIGHT']]],
   ['Between the tanks',[SCHOOL,'p.91'],[['Largest difference','10 US gal']]],
   ['Supply to the engine',[G1000,'p.2-1 to 2-7'],[FUEL_PRESSURE,['Fuel flow','1 to 20 US gal/h']]]],
  checks:[
   ['Walk-around',[SCHOOL,'p.70 to 75'],['Gauge shows 17 US gal: measure the tank, or plan with 17','Drain a little at both tanks and at the gascolator. Look for water and dirt','Tank vents and the pipes below the fuselage are open']],
   ['Electric fuel pump',[SCHOOL,'p.78 to 95'],[['Priming','ON, then OFF before START'],['Run-up, take-off','ON until 1,000 ft above the ground'],['From 5,000 ft density altitude','ON, against vapour bubbles'],['Tank change','ON, turn the selector, OFF'],['Landing','ON']]],
   ['Fuel selector',[SCHOOL,'p.76 to 94'],[['Before the start','fullest tank'],['Before taxiing','change it. At least 1 minute at 1,500 RPM on the other tank'],['Take-off, approach','fullest tank'],['Fire, landing without engine','OFF']]]],
  fails:[
   ['Low fuel pressure, pump is ON',[SCHOOL,'p.17'],['Check the fuel flow','High flow: suspect a leak. Nearest suitable airfield','Normal flow, engine smooth: probably the indication','Watch for rough running and loss of power']],
   ['Fuel flow in the red',[SCHOOL,'p.16'],['Look for the red message FUEL PRES LO','It shows: suspect a leak. Nearest airport','It does not show: probably the indication']],
   vapour,restart]},
 ignition:{
  limits:[['Magneto check',[SCHOOL,'p.86'],[['Engine speed','2,000 RPM'],['Largest drop','175 RPM'],['Largest difference','50 RPM'],['No drop at all','also a fault: grounding or timing']]],['The same check in the flight manual',[FLIGHT,'p.4A-22'],[['Key','L, BOTH, R, BOTH']]]],
  checks:[
   ['Run-up',[SCHOOL,'p.65, 86'],['Oil at least 100 °F, then 2,000 RPM','Lean to peak RPM','Key R, BOTH, L, BOTH','Read both drops and their difference','Later, at 1,000 RPM: mixture RICH below 5,000 ft density altitude']],
   shutdown],
  fails:[['Drop above 175 RPM',['Lycoming SI 1132B','the page'],['Lean slowly to peak RPM','Return to the check RPM and test again','Then mixture fully RICH']],rough]},
 oil:{
  limits:[
   ['Quantity',[SCHOOL,'p.74'],[['VFR flight','at least 4 qt'],['IFR flight','at least 6 qt']]],
   ['Engine oil',[FLIGHT,'p.2-5 to 2-6'],[['Most oil','8 qt'],['Grade','15W-50 or 20W-50'],OIL_PRESSURE,['Lowest pressure at idle','25 PSI'],OIL_HEAT]],
   cruise],
  checks:[
   ['After the start',[SCHOOL,'p.79'],['Oil pressure green within 15 s, or switch the engine off']],
   ['Warm-up',[SCHOOL,'p.85 to 87'],['Brakes set, 1,500 RPM for 1 minute','Oil temperature at least 100 °F before 2,000 RPM','Take-off with cold oil: pressure in the yellow is allowed']]],
  fails:[oilLow,oilHot,
   ['High oil pressure',[SCHOOL,'p.11, 50'],['After a cold start: less RPM, check again when the oil is warmer','Less RPM changes nothing: probably the indication. End the flight preparation','In flight with normal oil temperature: probably the indication']]]},
 cooling:{
  limits:[['Temperatures',[G1000,'p.2-1 to 2-7'],[HEAD,OIL_HEAT]],cruise],
  checks:[climb,['Descent',[SCHOOL,'p.93'],['Reduce power in steps, not at once','The cylinder head indication flashes: it cools too fast']]],
  fails:[headHot,oilHot]},
 drive:{
  limits:[starter,['Drive',[LYCOMING,'the page'],[['Starter motor to crankshaft','16.556 : 1']]]],
  checks:[['Take-off power',[SCHOOL,'p.87'],['Throttle MAX, not abruptly','2,680 ± 20 RPM early in the take-off run','Rough, slow or too little RPM: abort']]],
  fails:[takeoffFailure,['Detonation or preignition',[HANDBOOK,'p.7-18 to 7-19'],['Less power','Climb less steeply for more cooling air','Richer mixture']]]},
 propeller:{
  limits:[
   ['MTV-12-B/183-59b',['Propeller supplement','p.2 to 5'],[RPM,['Take-off and continuous','2,700 RPM'],['Diameter','1.83 m'],['Blade angle','11° to 30°']]],
   ['Blades at the walk-around',[SCHOOL,'p.74 to 75'],[['Shake','3 mm at most'],['Angular play','2° at most'],['Before you touch it','ignition OFF, key out']]]],
  checks:[['RPM lever',[SCHOOL,'p.76 to 94'],[['Start, take-off','HIGH RPM'],['From 1,000 ft above the ground','2,400 RPM'],['Cruise','1,800 to 2,400 RPM'],['Before landing','HIGH RPM']]]],
  fails:[rpmHigh,rpmLow,restart,restartStopped]},
 governor:{
  limits:[['Propeller check',[SCHOOL,'p.86'],[['Engine speed','2,000 RPM'],['Drop with the lever back','at most 500 RPM'],['Cycles','3']]],['The same check in the flight manual',[FLIGHT,'p.4A-22'],[['Drop with the lever back','250 to 500 RPM']]]],
  checks:[['Run-up',[SCHOOL,'p.86'],['2,000 RPM, RPM lever at HIGH RPM','Lever back until RPM has fallen by at most 500','Lever fully forward. Three times','Watch RPM, manifold pressure and oil pressure. Look for oil leaks','Throttle IDLE: 600 to 800 RPM. Then 1,000 RPM']]],
  fails:[rpmHigh,rpmLow]},
 electrical:{
  limits:[
   ['Supply',[FLIGHT,'p.7-39 to 7-42'],[['System','28 V DC'],['Alternator','70 A'],['Battery','24 V, 10 Ah or more'],['LOW VOLTS caution','below 24 V, clears above 25 V'],['Emergency battery','about 1 h 30 min for standby horizon and flood light']]],
   ['With ESS BUS ON',[SCHOOL,'p.28 to 29'],[['Still there','PFD, attitude, heading, air data, engine instruments, COM 1, GPS and NAV 1, transponder, pitot heat, flaps, landing light, flood light, starter'],['Without power','MFD, COM 2, GPS and NAV 2, electric fuel pump, instrument, strobe, position and taxi lights']]],
   ['Audio panel with ESS BUS ON',[OLDER,'p.20 to 22'],[['Power','none'],['COM 1','works in the pilot headset']]]],
  checks:[['Switches at the start',[SCHOOL,'p.76 to 83'],['Avionics master OFF, ESS BUS OFF','Battery ON','Engine runs: ALT ON, check the ammeter','Before taxiing: avionics master ON']]],
  fails:[noPower,groundPower,
   ['LOW VOLTS in flight',[SCHOOL,'p.51'],['Switch off what you do not need','Check the ammeter','It flashes and reads zero: alternator failure']],
   ['More than 32 V',[SCHOOL,'p.39'],['ESS BUS ON','ALT switch OFF. Leave the battery ON','Switch off what you do not need, above all the pitot heat','Nearest suitable airfield']],
   ['Everything electrical is lost',[SCHOOL,'p.36'],['Check all circuit breakers, pull them and set them again','HORIZON EMERGENCY ON, flood light as needed','Set the power by lever position and engine sound','Expect to land with the flaps as they are','Nearest suitable airfield']],
   breakers,smoke]},
 g1000:{
  limits:[engineBands,
   ['Alerts',[OLDER,'p.12 to 14'],[['OIL PRES LO','below 25 PSI'],['FUEL PRES LO','below 14 PSI'],['FUEL PRES HI','above 35 PSI'],['L or R FUEL LOW','below 3 US gal'],['LOW VOLTS','below 24 V'],['RPM flashes','above 2,780']]]],
  checks:[['At the end of the run-up',[SCHOOL,'p.86 to 87'],['Set both altimeters, G1000 and standby','Check the altitude and heading selection','Radios set, transponder code set, ADS-B on, flight ID set','Standby attitude indicator upright, no flag']]],
  fails:[...displays,hot]},
 architecture:{
  limits:[['Who gets power from where',['G1000 power diagram','the diagram'],[['Essential bus','PFD, GIA 1, AHRS, ADC, engine unit, transponder'],['Main bus','MFD'],['Avionics bus','GIA 2, audio panel']]]],
  checks:[],
  fails:[...displays,hot]},
 pitot:{
  limits:[['Probe heat',[FLIGHT,'p.7-47'],[['PITOT OFF','the heat is switched off'],['PITOT FAIL','the heat has failed'],['Standby airspeed and altimeter','need no electrical power']]]],
  checks:[
   ['Walk-around',[SCHOOL,'p.72'],['Cover off. Probe clean, its openings free','Stall warning: suck on the opening in the wing']],
   ['Before taxiing',[SCHOOL,'p.83, 87'],['Pitot heat ON: PITOT FAIL must not show','Pitot heat OFF: PITOT OFF shows','Before take-off: ON as needed']]],
  fails:[['Static source blocked',[FLIGHT,'p.4B-11'],['Alternate static OPEN, if installed','Pitot heat ON','Emergency windows closed']],icing,displays[2]]},
 aircraft:{
  limits:[byMass,otherSpeeds,speeds,standbySpeeds,
   ['Mass and balance',[FLIGHT,'p.2-12 to 2-13'],[['Take-off','2,646 lb'],['Landing','2,535 lb with the reinforced gear strut, otherwise 2,407 lb'],['Centre of gravity, aft','102.0 in'],['Forward, up to 2,161 lb','94.5 in'],['Forward, at 2,646 lb','97.6 in']]],
   ['Size',[TYPE,'the page'],[['Span','11.94 m'],['Length','8.01 m'],['Tyres','nose 5.00-5, main 6.00-6 or 15×6.0-6']]]],
  checks:[
   ['Walk-around, the numbers',[SCHOOL,'p.70 to 75'],[['Tyres','main 36 PSI, nose 29 PSI'],['Oil','at least 4 qt VFR, 6 qt IFR'],['Propeller blades','shake 3 mm, angular play 2° at most'],['Fuel drains','both tanks and the gascolator'],['Stall warning','suck on the opening'],['Gauge shows 17 US gal','measure the tank']]],
   landing],
  fails:[emergencyLanding,
   ['DOOR OPEN in flight',[SCHOOL,'p.41'],['Slow down at once, below 140 KIAS','Look at the canopy and the rear door','Never try to lock the rear door in flight','Next suitable airfield']],
   ['Emergency transmitter',['ELT supplement','p.9-S4-11'],[['In flight','ARM'],['Before a forced landing','ON'],['Monthly test','first 5 minutes of the hour, 3 sweeps at most']]]]},
 controls:{
  limits:[
   ['Travel',[MAINT,'06-00-00 p.6 to 7'],[['Ailerons','20° up, 13° down'],['Elevator','18° up, 17° down'],['Rudder','24° left, 26° right'],['Flaps','UP 0°, T/O 20°, LDG 42°']]],
   ['Flap speeds',[SCHOOL,'p.94'],[['T/O','108 KIAS'],['LDG','91 KIAS']]]],
  checks:[
   ['Before taxiing',[SCHOOL,'p.83'],['Flaps UP, T/O, LDG, T/O. Compare the light with the flaps']],
   ['Before take-off',[SCHOOL,'p.85 to 86'],['Flaps and trim at T/O','Controls free, and each one moves the right way']]],
  fails:[['Flaps do not move, or the light is wrong',[SCHOOL,'p.54'],['Look at the flaps themselves','Stay in the white arc','Try all three switch positions','Only UP or T/O works: 60 to 76 KIAS for your mass, flat approach with power','LDG works: land normally']]]},
 brakes:{
  limits:[
   ['Brakes',[MAINT,'32-40-00 p.3 to 4'],[['Fluid','MIL-H-5606A, red'],['Circuits','2, one for each main wheel'],['Reservoirs','on the copilot master cylinders']]],
   ['Tyre pressure',[SCHOOL,'p.72 to 75'],[['Main wheels','36 PSI (2.5 bar)'],['Nose wheel','29 PSI (2.0 bar)']]]],
  checks:[
   ['Taxiing',[SCHOOL,'p.72, 84'],['Walk-around: no leak at the brake line, slip marks in line','Parking brake released','Test the brakes when the aircraft starts to roll']],
   ['Set the parking brake',[FLIGHT,'p.7-10'],['Lever down until it catches','Pump the toe pedals until they are firm','Pressure falls with time: chock the wheels']],
   ['Release it',[FLIGHT,'p.7-10'],['Press the toe pedals','Push the lever up']]],
  fails:[
   ['Brakes do not work',[SCHOOL,'p.33'],['Land on grass if you can: it slows the aircraft','A collision is likely and you have time: fuel selector OFF, mixture LEAN, ignition OFF, master switch OFF']],
   ['A main tyre is flat',[SCHOOL,'p.32'],['Tell the tower','Land on the runway side of the good tyre','Touch down with that wing low','Hold the direction with the rudder and strong braking']]]},
 cabin:{
  limits:[],
  checks:[['Before the start',[SCHOOL,'p.76, 79, 85'],['Rear door closed and latched','Canopy latched in position 1 or 2, the cooling gap','Battery ON: the CO detector flashes twice','Before take-off: canopy closed and latched, no DOOR OPEN message']]],
  fails:[['Suspected carbon monoxide',[SCHOOL,'p.40'],['Cabin heat OFF','Ventilation open','Emergency windows open','Front canopy unlatched. It stays partly open, the aircraft flies almost as before'],4],smoke,takeoffFireStop,takeoffFireFly,icing]},
 aero:{
  limits:[byMass,otherSpeeds,glideRatio,
   ['Stall, flaps UP, 2,535 lb',[FLIGHT,'p.5-9'],[['0° of bank','52 KIAS'],['30°','57 KIAS'],['45°','66 KIAS'],['60°','79 KIAS']]],
   ['Load and manoeuvres',[TYPE,'p.5 to 6'],[['Flaps UP','+3.8 g to −1.52 g'],['Flaps T/O or LDG','+2.0 g'],['Manoeuvring speed','94 KIAS up to 2,284 lb, 111 KIAS above'],['Spins','prohibited'],['Crosswind shown in tests','20 kt']]]],
  checks:[climb,landing],
  fails:[['Unintended spin',[SCHOOL,'p.34'],['Throttle IDLE','Rudder fully against the rotation','Stick fully forward','Ailerons neutral. Do steps 1 to 4 together, at once','Flaps UP','Rotation stops: rudder neutral','Pull carefully. Stay below 178 KIAS'],7],glide,emergencyLanding,takeoffFailure]},
 nav:{
  limits:[['Installed in this aircraft',[G1000,'the equipment list'],[['GPS','two receivers with WAAS'],['VOR and ILS','NAV 1 and NAV 2'],['ADF','yes'],['DME','no. Use the GPS distance'],['Autopilot','no'],['Synthetic vision','no']]]],
  checks:[],
  fails:[displays[1],displays[2]]}
}
