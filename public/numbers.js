'use strict'
// Numbers and checks for every lab. The portal shows them beside an open lab and on the page #numbers.
//
// To correct a value, edit it here and commit. Nothing has to be rebuilt.
//
//   lab id: {
//     limits: [ [title, source, rows] ]
//     checks: [ [title, source, steps or rows] ]    normal operation
//     fails:  [ [title, source, steps or rows] ]    what to do when it fails
//   }
//   rows    [name, value] or [name, value, scale]. For values and rules.
//   steps   plain texts in the order in which they are done. They get numbers on screen.
//   source  [document, page]. The tag [UNVERIFIED — check …] is added to every source on screen.
//   scale   numbers and colours in turn: [0,'red',25,'green',95]. '' leaves a stretch without colour.
//
// Order of trust: the school's procedures, the flight manual and its supplements, the maintenance manual.
// Call the school only "the school". A list used by more than one lab stands once, at the top.

// G1000 is the supplement of this aircraft (software 0321.23). OLDER is the earlier edition with the same values.
// Its page numbers stand here until somebody looks up the pages in the edition of the aircraft.
const FLIGHT='Flight manual Rev. 10',G1000='G1000 supplement 190-00492-11 Rev. 8',OLDER='G1000 supplement 190-00303-02 Rev. 13',SCHOOL='School procedures',LYCOMING='Lycoming 60297-36',MAINT='Maintenance manual',TYPE='EASA type certificate',HANDBOOK='FAA pilot handbook'

// ------------------------------------------------------------------ used by several labs
const RPM=['RPM','500 to 2,700',[500,'green',2700,'red',3000]]
const OIL_PRESSURE=['Oil pressure','55 to 95 PSI',[0,'red',25,'yellow',55,'green',95,'yellow',98,'red',115]]
const OIL_HEAT=['Oil temperature','149 to 230 °F',[100,'',149,'green',230,'yellow',245,'red',260]]
const HEAD=['Cylinder head','150 to 475 °F',[60,'',150,'green',475,'yellow',500,'red',560]]
const FUEL_PRESSURE=['Fuel pressure','14 to 35 PSI',[0,'red',14,'green',35,'red',45]]
const engineBands=['Normal range on the engine display',[G1000,'p.2-1 to 2-7'],[RPM,OIL_PRESSURE,OIL_HEAT,HEAD,FUEL_PRESSURE,['Fuel flow','1 to 20 US gal/h',[0,'',1,'green',20]]]]
const starter=['Starter',[G1000,'p.4A-4 to 4A-6'],[['Longest try','10 s'],['Pause between tries','20 s'],['Pause after 6 tries','30 min'],['Oil pressure in the green','within 15 s, or shut down']]]
// The tape and the standby indicator have different lower limits. Both documents are right for their instrument.
const speeds=['Speed tape of the G1000',[G1000,'p.2-1 to 2-7'],[
 ['Indicated airspeed','up to 178 KIAS',[20,'red',53,'yellow',58,'both',91,'green',129,'yellow',178,'red',200]],
 ['Red and yellow at the bottom','close to the stall'],['Flaps T/O','108 KIAS'],['Flaps LDG','91 KIAS, end of the white band'],['Rough air','129 KIAS'],['Never exceed','178 KIAS']]]
const standbySpeeds=['Standby airspeed indicator',[FLIGHT,'p.2-4'],[
 ['Indicated airspeed','up to 178 KIAS',[40,'',49,'white',52,'both',91,'green',129,'yellow',178,'red',200]]]]
const schoolSpeeds=['Speeds of the school',[SCHOOL,'p.8 to 10'],[['Rotate','59 KIAS'],['Best angle of climb','64 KIAS'],['Best rate, flaps T/O','67 KIAS'],['Climb, flaps UP','76 KIAS'],['Approach','67 KIAS'],['Glide','73 KIAS']]]
const restart=['Engine stops in flight',[FLIGHT,'p.3-12 to 3-13'],['Set the glide speed. Choose a field','With enough height, restart: 80 KIAS','Fullest tank, ignition BOTH','Electric fuel pump ON','Alternate air OPEN','No success: commit to the landing']]
const rough=['Engine runs rough',[FLIGHT,'p.3-6 to 3-7'],['Set the airspeed of the checklist','Check electric fuel pump and tank','Check the engine instruments','Check throttle, RPM lever, mixture and alternate air','Ignition BOTH. Do not try single magnetos','Not enough power: prepare an emergency landing']]
const oilLow=['Low oil pressure',[FLIGHT,'p.3-7 to 3-8'],['Compare with the oil temperature','Temperature rising or a warning: less power, land as soon as possible, expect the engine to fail','Near zero with vibration, noise or oil loss: shut down and make an emergency landing']]
const noPower=['Alternator failure',[OLDER,'p.20, 22, 38'],['Circuit breakers in','ALT switch OFF, then ON','Still failed: ESS BUS ON, if installed','Switch off what you do not need','Land within 30 minutes']]
const smoke=['Electrical fire or smoke in flight',[G1000,'p.3-3 to 3-4'],['Emergency switch ON','Electric master OFF','Cabin heat OFF','Emergency windows open','Then isolate the fault with the ESS BUS switch, if installed']]
const displays=[
 ['A display goes dark',[OLDER,'p.20 to 24'],['Press the red DISPLAY BACKUP button','Fly with the display that works. It shows flight and engine data together']],
 ['Attitude or heading lost',[G1000,'p.3-9'],['Use the standby attitude indicator and the compass','The course pointer now points straight up. Read the course in its window']],
 ['Air data lost',[OLDER,'p.24'],['Use the standby airspeed indicator and altimeter','True airspeed, outside temperature and wind are lost too, altitude reporting probably','Land as soon as practical']],
 ['Engine data lost',[OLDER,'p.20 to 24'],['Set power by lever position and engine sound']]
]
const icing=['Ice',[OLDER,'p.21, 24'],['Leave the icing area','Pitot heat ON, cabin heat ON','Alternate air OPEN','PITOT FAIL: alternate static OPEN, emergency windows closed']]

// ------------------------------------------------------------------ labs
window.sheets={
 engine:{
  limits:[
   ['Lycoming IO-360-M1A',[LYCOMING,'the page'],[['Power','180 hp at 2,700 RPM'],['Firing order','1 – 3 – 2 – 4'],['Spark','25° before top dead centre'],['Displacement','361 in³'],['Compression','8.5 : 1']]],
   engineBands],
  checks:[['Shutdown',[SCHOOL,'p.11'],['Avionics master OFF','1,000 RPM','Ignition OFF, then BOTH: grounding check','Mixture LEAN until the engine stops','Key out, electric master OFF']]],
  fails:[restart,rough]},
 starting:{
  limits:[starter],
  checks:[
   ['Cold engine, below 100 °F',[SCHOOL,'p.4'],['Strobe light ON, electric fuel pump ON','Throttle 3 cm open','Mixture RICH for 3 to 5 s, then LEAN','Throttle back to 1 cm, fuel pump OFF','Ignition START','Engine fires: mixture rapidly RICH, release the key','1,000 RPM, oil pressure green within 15 s','Alternator ON']],
   ['Warm engine, 100 to 130 °F',[SCHOOL,'p.4'],['As above, but mixture RICH for only 1 to 3 s','Throttle stays at 3 cm']]],
  fails:[
   ['Flooded engine',[FLIGHT,'p.4A-16'],['Strobe light ON, electric fuel pump OFF. The G1000 supplement keeps the pump ON','Mixture LEAN, throttle half open','Ignition START','Engine fires: throttle toward idle, mixture rapidly RICH, release the key','1,000 RPM, oil pressure green within 15 s','Alternator ON']],
   ['Red warning',[OLDER,'p.14'],[['STARTER ENGD','the starter runs although the key is not at START']]],
   ['Starter does not disengage',[FLIGHT,'the page of 3.7.2 (c)'],['Throttle idle','Mixture idle cut-off','Ignition OFF']]]},
 induction:{
  limits:[['Alternate air',[OLDER,'p.21, 27, 37'],[['Start and take-off','CLOSED'],['Ice, or manifold pressure drops','OPEN'],['Lever','left of the centre console, pull = OPEN']]]],
  checks:[['End of the run-up',[SCHOOL,'p.6'],['Throttle idle, then 1,000 RPM','Alternate air checked CLOSED']]],
  fails:[icing,rough]},
 fuel:{
  limits:[
   ['Tanks',[FLIGHT,'p.7-26 to 7-31'],[['Capacity','20.6 US gal each side'],['Unusable','0.5 US gal each side'],['Gauge shows','17 US gal at most'],['Low fuel caution','below 3 ± 1 US gal'],['Grade','100LL, blue']]],
   ['Between the tanks',[G1000,'p.23, section 2.14'],[['Largest difference','10 US gal']]],
   ['Supply to the engine',[G1000,'p.2-1 to 2-7'],[FUEL_PRESSURE,['Fuel flow','1 to 20 US gal/h']]]],
  checks:[
   ['Electric fuel pump',[SCHOOL,'p.4 to 10'],[['Priming','ON, then OFF before START'],['Run-up, take-off','ON until 1,000 ft above the ground'],['At or above 5,000 ft','ON'],['Tank change','ON, turn the selector, OFF'],['Landing','ON']]],
   ['Fuel selector',[SCHOOL,'p.6 to 10'],[['Run-up, take-off, approach','fullest tank'],['OFF','lift the catch, turn right past RIGHT. For example after an engine fire']]]],
  fails:[['Fuel pressure below 14 PSI',[FLIGHT,'p.3-11'],['Electric fuel pump ON','Check the fuel flow','High flow: suspect a leak. Nearest suitable airport','Normal flow, engine smooth: the indication may be wrong. Watch for loss of power']],restart]},
 ignition:{
  limits:[['Magneto check',[FLIGHT,'p.4A-22'],[['Engine speed','2,000 RPM'],['Largest drop','175 RPM'],['Largest difference','50 RPM'],['No drop at all','also a fault: grounding or timing']]]],
  checks:[
   ['Run-up',[SCHOOL,'p.6'],['2,000 RPM, mixture leaned to peak RPM','Key R, BOTH, L, BOTH. The flight manual starts with L','Read both drops and their difference']],
   ['Shutdown',[SCHOOL,'p.11'],['1,000 RPM','Key OFF, then BOTH: the engine must stop firing for a moment']]],
  fails:[['Drop above 175 RPM',['Lycoming SI 1132B','the page'],['Lean slowly to peak RPM','Return to the check RPM and test again','Then mixture fully RICH']],rough]},
 oil:{
  limits:[['Engine oil',[FLIGHT,'p.2-5 to 2-6'],[['Quantity','4 to 8 qt'],['Grade','15W-50 or 20W-50'],OIL_PRESSURE,['Lowest pressure at idle','25 PSI'],OIL_HEAT]]],
  checks:[['Warm-up',[SCHOOL,'p.6'],['Brakes set, 1,500 RPM for 1 minute','Oil temperature at least 100 °F before the run-up']]],
  fails:[oilLow]},
 cooling:{
  limits:[['Temperatures',[G1000,'p.2-1 to 2-7'],[HEAD,OIL_HEAT]]],
  checks:[['Climb',[SCHOOL,'p.8'],['Above 400 ft: flaps UP, 76 KIAS. More speed, more cooling air']]],
  fails:[['Cylinder head in the yellow or above',[FLIGHT,'p.3-9 to 3-10'],['Check the mixture. Enrich it if necessary','Check the oil temperature. If it is high too, check the oil pressure','Oil pressure low: go to the low oil pressure steps','Oil pressure green: less power','No improvement: land at the nearest suitable airfield']],oilLow]},
 drive:{
  limits:[starter,['Drive',[LYCOMING,'the page'],[['Starter motor to crankshaft','16.556 : 1']]]],
  checks:[],
  fails:[['Detonation or preignition',[HANDBOOK,'p.7-18 to 7-19'],['Less power','Climb less steeply for more cooling air','Richer mixture']]]},
 propeller:{
  limits:[['MTV-12-B/183-59b',['Propeller supplement','p.2 to 5'],[RPM,['Take-off and continuous','2,700 RPM'],['Diameter','1.83 m'],['Blade angle','11° to 30°']]]],
  checks:[['RPM lever',[SCHOOL,'p.8 to 10'],[['Take-off','HIGH RPM'],['From 1,000 ft above the ground','2,400 RPM'],['Before landing','HIGH RPM']]]],
  fails:[['Governor or oil pressure lost',[FLIGHT,'p.7-19 to 7-20'],['The blades go to fine pitch and RPM rises','Control RPM with the throttle. Not above 2,700']],restart]},
 governor:{
  limits:[['Propeller check',[FLIGHT,'p.4A-22'],[['Engine speed','2,000 RPM'],['Drop with the lever back','250 to 500 RPM'],['Cycles','3']]]],
  checks:[['Run-up',[SCHOOL,'p.6'],['2,000 RPM, RPM lever at HIGH RPM','Lever back until RPM falls by 250 to 500','Lever fully forward. Three times','Watch RPM, manifold pressure and oil pressure. Look for oil leaks']]],
  fails:[['Governor or oil pressure lost',[FLIGHT,'p.7-19 to 7-20'],['The blades go to fine pitch and RPM rises','Control RPM with the throttle. Not above 2,700']]]},
 electrical:{
  limits:[
   ['Supply',[FLIGHT,'p.7-39 to 7-42'],[['System','28 V DC'],['Alternator','70 A'],['Battery','24 V, 10 Ah or more'],['LOW VOLTS caution','below 24 V, clears above 25 V'],['Emergency battery','about 1 h 30 min for standby horizon and flood light']]],
   ['ESS BUS ON takes away',[OLDER,'p.20 to 22'],[['Main bus','MFD, electric fuel pump'],['Avionics bus','COM 2, GPS and NAV 2, audio panel'],['Still there','COM 1 in the pilot headset']]]],
  checks:[],
  fails:[noPower,
   ['LOW VOLTS',[FLIGHT,'p.4B-5'],['Switch off what you do not need','Check the ammeter','It flashes or shows zero: alternator failure']],
   ['Everything electrical is lost',[FLIGHT,'p.3-25'],['Check the circuit breakers','Emergency switch ON, if installed','Set power by lever position and engine sound','Expect to land with the flaps as they are','Nearest suitable airport']],smoke]},
 g1000:{
  limits:[engineBands,
   ['Alerts',[OLDER,'p.12 to 14'],[['OIL PRES LO','below 25 PSI'],['FUEL PRES LO','below 14 PSI'],['FUEL PRES HI','above 35 PSI'],['L or R FUEL LOW','below 3 US gal'],['LOW VOLTS','below 24 V'],['RPM flashes','above 2,780']]]],
  checks:[],
  fails:displays},
 architecture:{
  limits:[['Who gets power from where',['G1000 power diagram','the diagram'],[['Essential bus','PFD, GIA 1, AHRS, ADC, engine unit, transponder'],['Main bus','MFD'],['Avionics bus','GIA 2, audio panel']]]],
  checks:[],
  fails:displays},
 pitot:{
  limits:[['Probe heat',[FLIGHT,'p.7-47'],[['PITOT OFF','the heat is switched off'],['PITOT FAIL','the heat has failed'],['Standby airspeed and altimeter','need no electrical power']]]],
  checks:[],
  fails:[['Static source blocked',[FLIGHT,'p.4B-11'],['Alternate static OPEN, if installed','Pitot heat ON','Emergency windows closed']],icing,displays[2]]},
 aircraft:{
  limits:[schoolSpeeds,speeds,standbySpeeds,
   ['Mass and balance',[FLIGHT,'p.2-12 to 2-13'],[['Take-off','2,646 lb'],['Landing','2,535 lb with the reinforced gear strut, otherwise 2,407 lb'],['Centre of gravity, aft','102.0 in'],['Forward, up to 2,161 lb','94.5 in'],['Forward, at 2,646 lb','97.6 in']]],
   ['Size',[TYPE,'the page'],[['Span','11.94 m'],['Length','8.01 m'],['Tyres','nose 5.00-5, main 6.00-6 or 15×6.0-6']]]],
  checks:[],
  fails:[restart,['Emergency transmitter',['ELT supplement','p.9-S4-11'],[['In flight','ARM'],['Before a forced landing','ON'],['Monthly test','first 5 minutes of the hour, 3 sweeps at most']]]]},
 controls:{
  limits:[
   ['Travel',[MAINT,'06-00-00 p.6 to 7'],[['Ailerons','20° up, 13° down'],['Elevator','18° up, 17° down'],['Rudder','24° left, 26° right'],['Flaps','UP 0°, T/O 20°, LDG 42°']]],
   ['Flap speeds',[FLIGHT,'p.2-4'],[['T/O','108 KIAS'],['LDG','91 KIAS']]]],
  checks:[['Before take-off',[SCHOOL,'p.6'],['Controls free and correct','Trim at the T/O mark']]],
  fails:[['Flaps do not move, or the light is wrong',[FLIGHT,'p.4B-7'],['Look at the flaps themselves','Stay in the white arc','Try all three switch positions','Only UP or T/O works: plan a flatter approach','LDG works: land normally']]]},
 brakes:{
  limits:[['Brakes',[MAINT,'32-40-00 p.3 to 4'],[['Fluid','MIL-H-5606A, red'],['Circuits','2, one for each main wheel'],['Reservoirs','on the copilot master cylinders']]]],
  checks:[
   ['Set the parking brake',[FLIGHT,'p.7-10'],['Lever down until it catches','Pump the toe pedals until they are firm','Pressure falls with time: chock the wheels']],
   ['Release it',[FLIGHT,'p.7-10'],['Press the toe pedals','Push the lever up']]],
  fails:[]},
 cabin:{
  limits:[],
  checks:[],
  fails:[['Suspected carbon monoxide',[FLIGHT,'p.3-29'],['Cabin heat OFF','Ventilation open','Emergency windows open']],smoke]},
 aero:{
  limits:[schoolSpeeds,
   ['Stall, flaps UP, 2,535 lb',[FLIGHT,'p.5-9'],[['0° of bank','52 KIAS'],['30°','57 KIAS'],['45°','66 KIAS'],['60°','79 KIAS']]],
   ['Best glide, flaps UP',[FLIGHT,'p.3-4, 3-21'],[['1,874 lb','60 KIAS'],['2,205 lb','68 KIAS'],['2,535 lb','73 KIAS'],['2,646 lb','76 KIAS'],['Glide ratio','8.8 : 1, propeller windmilling']]],
   ['Load and manoeuvres',[TYPE,'p.5 to 6'],[['Flaps UP','+3.8 g to −1.52 g'],['Flaps T/O or LDG','+2.0 g'],['Manoeuvring speed','94 KIAS up to 2,284 lb, 111 KIAS above'],['Spins','prohibited'],['Crosswind shown in tests','20 kt']]]],
  checks:[],
  fails:[]},
 nav:{
  limits:[['Installed in this aircraft',[G1000,'the equipment list'],[['GPS','two receivers with WAAS'],['VOR and ILS','NAV 1 and NAV 2'],['ADF','yes'],['DME','no. Use the GPS distance'],['Autopilot','no'],['Synthetic vision','no']]]],
  checks:[],
  fails:[displays[1],displays[2]]}
}
