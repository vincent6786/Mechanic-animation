'use strict'
const $=id=>document.getElementById(id)
const icons={
 share:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8',
 hangar:'M3 21V9l9-6 9 6v12h-4V11H7v10H3ZM7 15h10M7 19h10',
 flight:'M3 20.500h18M3.600 10.500l3.300 3.100 12.600-4.100a1.600 1.600 0 0 0-1-3l-4.300 1.400L8 4.300l-1.900.6 4 4.200-3.600 1.200-2-1.200Z',
 save:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
 book:'M12 6c-3-2-6-2-10-2v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2Zm0 0v15',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9.2 9a2.9 2.9 0 1 1 4.2 2.6c-1.1.6-1.4 1.2-1.4 2.2M12 17h.01',
 cube:'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
 panel:'M3 4h18a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm9 0v15M5 8h4v5H5zM15 8h4v5h-4zM6 16h2m8 0h2',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
 clip:'M9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M9 3h6v4H9ZM8.500 12h7m-7 4.500h4.500',
 chevron:'m6 9 6 6 6-6',download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 full:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
 close:'M5 5l14 14M19 5 5 19',play:'M6 4v16l13-8Z',
 prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',arrow:'M5 12h14m-6-6 6 6-6 6',check:'m5 12.5 4.5 4.5L19 7.5',pause:'M8 5v14m8-14v14',
 clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4.5V12l3.2 2',
 engine:'M7 3h10v6.5H7zM7 6h10M12 9.5v4.2m0 0a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z',
 propeller:'M12 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6Zm0 0c-2.2-2.3-2.2-6 0-8.2 2.2 2.2 2.2 5.9 0 8.200Zm1.6 2.700c3.1-.8 6.3 1.1 7.1 4.1-3.1.8-6.3-1-7.1-4.100Zm-3.2 0c-.8 3.1-4 4.9-7.1 4.1.8-3 4-4.9 7.1-4.100Z',
 fuel:'M12 3c-.9 4-6 7.2-6 12a6 6 0 0 0 12 0c0-4.8-5.1-8-6-12Zm-2.7 12a2.7 2.7 0 0 0 2.7 2.7',
 controls:'M10 3h4a1 1 0 0 1 1 1v4a3 3 0 0 1-6 0V4a1 1 0 0 1 1-1Zm2 8v5m-6 5a6 5 0 0 1 12 0Z',
 electrical:'M13 2.5 5.5 13.500H12l-1 8 7.5-11H12l1-8Z',
 avionics:'M3 5h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm2.5 9 4-4 3 3 2-2 4 4M8 21h8',
 landing:'M4 3h16M12 3v5l-6 6m6-6 6 6M3 15a3 3 0 1 1 6 0v3a3 3 0 1 1-6 0ZM15 15a3 3 0 1 1 6 0v3a3 3 0 1 1-6 0Z',
 brakes:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5.500a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM16.5 6.5 14.6 9.600m2.9 8-2.4-2.8',
 cabin:'M3 8.500h11a2.75 2.75 0 1 0-2.7-3.300M3 12.500h15.500a2.6 2.6 0 1 1-2.5 3.300M3 16.500h7.500a2.4 2.4 0 1 1-2.3 3'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))

// ------------------------------------------------------------------ labs
// id, name, category, description, page, picture, search words. This is also the study order.
const systems=[
 ['engine','IO-360-M1A Engine','Engine','The four strokes, valve train and firing order','engine','IO-360-M1A.webp','lycoming piston camshaft crankshaft cylinder cutaway crankcase connecting rod pushrod rocker tappet valve stroke compression power exhaust firing order alternator'],
 ['compartment','Engine Compartment','Engine','Remove the cowling and trace connected systems','Engine-Compartment','bay.webp','firewall powerplant engine bay shutdown starter alternator mount cowling windmilling cooler exhaust stage check'],
 ['starting','Engine Starting','Engine','Cold, warm and flooded starts','Starting','starter.webp','hot starter no spark crank priming mixture magneto key'],
 ['induction','Induction & Alternate Air','Engine','Air filter, alternate air and throttle','Induction','','intake bypass alternate air venturi throttle butterfly filter ice'],
 ['fuel','Fuel & Injection','Engine','Tanks, selector, pumps and injection','Fuel','','pump mechanical electric fuel flow gascolator drain electric pump boost bypass diaphragm divider nozzle mixture idle water sump selector off'],
 ['ignition','Dual Magnetos','Engine','Magneto internals, P-leads and mag check','Ignition','','spark plugs ignition breaker points capacitor coil rotor distributor key switch grounding p-lead rpm drop retard'],
 ['oil','Oil System','Engine','Pump, cooler, bypass, filter and return','Oil','','lubrication pressure temperature sump screen gallery vernatherm relief valve filter dipstick'],
 ['cooling','Engine Cooling & Exhaust','Engine','Baffles, cylinder fins and exhaust flow','Cooling','cooling.webp','baffle plenum CHT cooling shroud muffler exhaust oil cooler inlet cowling'],
 ['drive','Starter & Combustion','Engine','Starter drive, detonation and preignition','Engine-Lab','','pre-ignition solenoid pinion ring gear knock flame'],
 ['propeller','Propeller & Governor','Propeller','Inspect the MT hub, governor and oil circuit','Propeller-Study','prop.webp','constant speed flyweights hub pilot valve oil pressure speeder spring gear pump piston blade pitch angle rpm lever coarse fine spinner control run-up windmill jam trends'],
 ['electrical','Electrical System','Electrical','Battery, alternator, buses and failures','Electrical','','G1000 PFD MFD failure generator voltage essential bus main bus avionics bus circuit breaker relay master switch emergency battery standby'],
 ['g1000','G1000 Simulator','Avionics','Dual displays and failure scenarios','G1000-Simulator','g1000.webp','Garmin PFD MFD EIS radio transponder XPDR alternator avionics'],
 ['architecture','G1000 Architecture','Avionics','Trace sensor data and inject failures','Architecture','architecture.webp','GIA GRS GDC GEA ADC AHRS magnetometer GPS backup PFD MFD sensors avionics'],
 ['pitot','Pitot-Static System','Avionics','Pressure lines, blockages and instrument faults','Pitot-Static','','ADC altimeter airspeed VSI blockage climb descent standby instruments static port alternate static probe heat drain water trap hose filter breaker PITOT OFF PITOT FAIL'],
 ['aircraft','DA40-180 Airframe','Airframe','Explore the complete aircraft in 3D','180','aircraft.webp','diamond landing gear cockpit canopy wings tail door seats spar ribs undercarriage'],
 ['controls','Flight Controls','Airframe','Ailerons, elevator, rudder, flaps and trim','Flight-Controls','','primary secondary flaps linkages stick push rod bellcrank cable pedals trim wheel'],
 ['landing','Landing Gear','Airframe','Flex the main legs and inspect the nose fork, wheels and brakes','Landing-Gear','','undercarriage suspension touchdown strut leaf spring shock absorber elastomer shimmy tire tyre fairing caster brakes wheel bearings ATA 32'],
 ['brakes','Brake System','Airframe','Toe brakes, calipers and parking brake','Brakes','','wheel hydraulics pedal master cylinder caliper disc piston parking valve taxi differential'],
 ['cabin','Cabin Heat, Ventilation & CO','Airframe','Trace airflow and a muffler leak','Cabin','cabin.webp','carbon monoxide cabin heat exhaust fresh air ventilation defrost heat valve exchanger'],
 ['aero','Aerodynamics Lab','Aerodynamics','10 experiments and 26 student flight cases','Aerodynamics','aerodynamics.webp','student flight cases loading arm flare baggage CG balance pitch stability boundary layer laminar turbulent flow separation angle of attack AOA left turning tendencies torque gyroscopic precession spiraling slipstream P-factor adverse yaw aileron rudder coordination stall spin autorotation load factor steep turns forward slip sideslip crosswind CG center of gravity stability ground effect wingtip vortices induced drag float power curves reversed command best glide endurance'],
 ['nav','Instrument & Navigation Lab','Avionics','9 lessons and 27 instrument flight cases','Navigation','navigation.webp','IFR instrument navigation training G1000 PFD softkeys CDI VOR HSI arc HSI bearing pointer BRG1 BRG2 ADF NDB GPS WAAS LPV LNAV integrity ILS glide slope glideslope glidepath localizer hold holding patterns direct parallel teardrop arc wind crosswind compass magnetic OBS heading radial intercept tracking transponder XPDR nearest airports inset map traffic minimums']
].map(([id,name,category,desc,base,img,tags])=>{
 const file=base==='engine'?'engine':'DA40-'+base
 const model=({compartment:null,nav:null,aero:null,architecture:null,g1000:null,starting:null,engine:'IO-360-M1A'})[id]
 return {id,name,category,desc,file,img:img||file+'.webp',tags,model:model===undefined?file:model}
})
// Views a lab can open at, as in #lab/oil/pump.
const views={
 compartment:{bay:'Installation',cowl:'Cowling',core:'Cylinders',fuel:'Fuel & air',ignition:'Ignition',oil:'Oil',cooling:'Cooling',exhaust:'Exhaust',drive:'Drive'},
 engine:{assembled:'Assembled',cutaway:'Cutaway',mechanism:'Mechanism'},
 starting:{prime:'Prime',relay:'Relay',engage:'Engage',crank:'Crank',catch:'First fire',run:'Running',warm:'Warm engine',flooded:'Flooded',nospark:'No spark',nopower:'No power'},
 induction:{system:'Intake',valve:'Alternate air',servo:'Throttle',engine:'Engine',port:'Cylinder'},
 fuel:{aircraft:'Tanks',supply:'Pumps',servo:'Servo',lines:'Divider',port:'Intake'},
 ignition:{engine:'Engine',mag:'Magneto',switch:'P-leads',bore:'Combustion'},
 oil:{system:'Circuit',pump:'Pump',valve:'Bypass',core:'Cooler',engine:'Engine'},
 cooling:{whole:'Cooling',inlets:'Inlets',seals:'Baffles',pipes:'Exhaust',muff:'Exchanger',plan:'Diagram'},
 drive:{engine:'Engine',cut:'Cutaway',train:'Valve train',starter:'Starter',mesh:'Pinion',fire:'Combustion'},
 propeller:{system:'Overview',prop:'Propeller',hub:'Hub',root:'Blade root',governor:'Governor',pump:'Oil pump',air:'Airflow',trend:'Trends'},
 electrical:{system:'Buses',panel:'G1000',loads:'Equipment',standby:'Standby'},
 g1000:{both:'Cockpit',primary:'PFD',multi:'MFD',dials:'Standby instruments',presets:'Flight presets'},
 architecture:{heading:'Heading loss',gps:'GPS loss',airdata:'GPS and air data',eis:'Engine data loss',pfdoff:'PFD dark',mfdoff:'MFD dark',sensor:'One engine value lost',quiz:'What failed?'},
 pitot:{system:'System',probe:'Probe',traps:'Water traps',instruments:'Instruments'},
 aircraft:{exterior:'Exterior',cutaway:'Cutaway',cockpit:'Cockpit',engine:'Engine',gear:'Gear'},
 controls:{aircraft:'Aircraft',path:'Control path',cockpit:'Cockpit',linkage:'Linkage',surface:'Surface'},
 landing:{overview:'Overview',main:'Main gear',nose:'Nose gear',pack:'Spring pack',wheel:'Wheel',brake:'Disc brake',taxi:'Taxi'},
 brakes:{system:'Circuit',master:'Pedal',disc:'Caliper',taxi:'Taxi',park:'Parking'},
 cabin:{whole:'Cabin',valves:'Heat',vents:'Vents',muff:'Exchanger',plan:'Diagram'},
 aero:{flow:'Airflow',prop:'Left turn',spin:'Stall & spin',ground:'Ground effect',yaw:'Adverse yaw',slip:'Slips',side:'Side stability',cg:'Stability',load:'Load factor',power:'Power & drag'},
 nav:{vor:'VOR',hsi:'HSI',ils:'ILS',gps:'GPS',hold:'Holding',arc:'Arc',track:'Intercept',wind:'Wind',compass:'Compass'}
}
const groups=[
 ['Powerplant','Air, fuel, spark and oil become thrust',['engine','compartment','starting','induction','fuel','ignition','oil','cooling','drive','propeller']],
 ['Electrical and avionics','Power, sensors and displays',['electrical','g1000','architecture','pitot']],
 ['Airframe','Structure, controls, landing gear, brakes and cabin air',['aircraft','controls','landing','brakes','cabin']],
 ['In flight','Forces and instrument navigation',['aero','nav']]
]
// Which system works with which, and why.
const related={
 compartment:{engine:'Cutaway and valve train',propeller:'Governor and blade mechanism',starting:'Starting sequence'},
 engine:{compartment:'See the firewall and installed systems',fuel:'Fuel for the cylinders',ignition:'The spark',oil:'Lubrication'},
 starting:{drive:'Inside the starter drive',fuel:'Priming uses the fuel system',electrical:'Power for the starter'},
 induction:{fuel:'The servo measures this air',engine:'Where the air burns'},
 fuel:{induction:'Airflow sets the fuel flow',starting:'Priming and flooded starts',electrical:'Power for the electric pump'},
 ignition:{starting:'Magnetos during the start',drive:'Detonation and preignition'},
 oil:{propeller:'Engine oil moves the blades',cooling:'Air for the oil cooler'},
 cooling:{oil:'The oil cooler',cabin:'Heat from the muffler'},
 drive:{starting:'The start procedure',ignition:'Where the spark comes from'},
 propeller:{oil:'Where the oil comes from',engine:'Where shaft power comes from',aero:'Blade angle and thrust'},
 electrical:{g1000:'Failures on the displays',architecture:'Units behind the displays',starting:'Power for the starter'},
 g1000:{architecture:'Where the data comes from',electrical:'Buses behind the displays',nav:'Fly on instruments'},
 architecture:{g1000:'See it on the displays',pitot:'Source of the air data'},
 pitot:{architecture:'From the probe to the display',g1000:'Faults on the PFD'},
 aircraft:{controls:'How the surfaces move',landing:'How the gear carries loads',brakes:'Wheel braking'},
 controls:{aero:'What the surfaces do in the air',brakes:'The other job of the pedals'},
 landing:{brakes:'Trace the two brake circuits',aircraft:'Gear on the airframe'},
 brakes:{controls:'The same pedals move the rudder',landing:'Main and nose gear'},
 cabin:{cooling:'The exhaust and its heat exchanger'},
 aero:{controls:'How the surfaces move',propeller:'Blade angle and thrust'},
 nav:{g1000:'The complete panel',pitot:'Source of airspeed and altitude'}
}
// Systems on the aircraft at the top of the page. link names the lab view behind a label.
const map=[
 {id:'engine',name:'Engine',color:'#ff9d76',labs:['engine','compartment','induction','ignition','oil','cooling','starting','drive'],
  text:'Four cylinders turn air, fuel and spark into power. Oil lubricates the moving parts and carries heat away.',
  link:{'Rocker cover':'engine',Magnetos:'ignition/mag',Crankcase:'engine','Oil sump':'oil'}},
 {id:'propeller',name:'Propeller',color:'#9dbcff',labs:['propeller'],
  text:'The lever sets RPM. The governor sends engine oil to the hub to change the blade angle and hold that RPM.',
  link:{Blade:'propeller/prop','Hub and spinner':'propeller/hub','RPM lever':'propeller/governor'}},
 {id:'fuel',name:'Fuel',color:'#ffc257',labs:['fuel'],
  text:'Each wing holds one tank. Fuel flows through the selector, gascolator and pumps to the servo, which meters it for the four nozzles.',
  link:{'Right tank':'fuel/aircraft','Left tank':'fuel/aircraft',Selector:'fuel/supply',Gascolator:'fuel/supply','Electric pump':'fuel/supply','Fuel servo':'fuel/servo'}},
 {id:'controls',name:'Controls',color:'#5ccff5',labs:['controls','aero'],
  text:'Push rods move the ailerons and the elevator. Cables move the rudder. An electric motor moves the flaps.',
  link:{Aileron:'controls/linkage',Flap:'controls/surface',Elevator:'controls/surface',Rudder:'controls/surface',Sticks:'controls/cockpit',Pedals:'controls/cockpit'}},
 {id:'electrical',name:'Electrical',color:'#ffe06b',labs:['electrical'],
  text:'The alternator supplies the buses and charges the battery. After an alternator failure the battery carries the load alone.',
  link:{Alternator:'electrical/system',Battery:'electrical/system','G1000 displays':'electrical/panel'}},
 {id:'avionics',name:'Avionics',color:'#7fdcff',labs:['g1000','architecture','pitot','nav'],
  text:'Two displays show data from separate sensor units. The heated probe under the left wing supplies pitot and static pressure.',
  link:{'G1000 displays':'g1000','Pitot-static probe':'pitot/probe'}},
 {id:'brakes',name:'Gear & brakes',color:'#ff8c80',labs:['brakes','landing'],
  text:'The nose fork casters freely. Toe pedals pressurize the two main wheel brakes independently.',
  link:{'Toe pedals':'brakes/master','Parking valve':'brakes/park','Disc brake':'brakes/disc'}},
 {id:'cabin',name:'Cabin air',color:'#ffab78',labs:['cabin'],
  text:'Fresh air enters below the left wing root. Air around the exhaust muffler becomes cabin heat, so a leak there can carry carbon monoxide inside.',
  link:{'Heat exchanger':'cabin/muff','Heat valve':'cabin/valves','Canopy defrost':'cabin/valves','Fresh air inlet':'cabin/vents','Roll bar outlets':'cabin/vents'}}
]
// Positions on the aircraft picture in percent, written by labs/portal/build.mjs --site.
const places=/*map*/{"engine":{"spot":[31.66,51.33],"crop":[32.6,58,3.1],"labels":[["Rocker cover",33.82,57.52,"r"],["Magnetos",34.66,52.94,"t"],["Crankcase",31.55,55.54,"t"],["Oil sump",31.85,59.23,"b"]],"lines":[]},"propeller":{"spot":[27.36,59.4],"crop":[31,61,2.1],"labels":[["Blade",28.12,48.21,"l"],["Hub and spinner",27.91,58.95,"l"],["RPM lever",39.89,51.33,"r"]],"lines":[["#8fb4ff","M27.92 19.08L27.28 18.91L26.65 18.83L26.05 18.86L25.48 18.99L24.95 19.21L24.47 19.52L24.03 19.92L23.65 20.4L23.32 20.96L23.06 21.59L22.85 22.28L22.7 23.02L22.62 23.8L22.59 24.63L22.63 25.48L22.74 26.35L22.9 27.24L23.12 28.12L23.39 29.01L23.72 29.88L24.1 30.73L24.52 31.54L24.99 32.33L25.49 33.06L26.03 33.75L26.59 34.37L27.18 34.93L27.79 35.42L28.41 35.83L29.03 36.16L29.66 36.41L30.27 36.56L30.88 36.62L31.46 36.59L32.02 36.46L32.55 36.23L33.03 35.91L33.47 35.49L33.86 34.99L34.19 34.4L34.46 33.73L34.67 32.99L34.81 32.18L34.87 31.32L34.87 30.42L34.79 29.47L34.63 28.51L34.41 27.53L34.12 26.56L33.76 25.6L33.34 24.66L32.87 23.76L32.35 22.91L31.78 22.12L31.18 21.4L30.55 20.76L29.9 20.2L29.24 19.73L28.58 19.36L27.92 19.08"]]},"fuel":{"spot":[55.59,58.7],"crop":[46,55,1.72],"labels":[["Right tank",35.27,44.18,"t"],["Left tank",54.7,58.09,"r"],["Selector",43.98,49.1,"t"],["Gascolator",39.28,61.1,"b"],["Electric pump",36.78,59.05,"b"],["Fuel servo",30.35,60.92,"b"]],"lines":[["#ffb84d","M49.8 27.24L49.52 27.14L49.23 27.04L48.95 26.93L48.4 26.74L47.88 26.6L47.39 26.5L46.93 26.41L46.51 26.29L46.12 26.17L45.77 26.02L45.44 25.78L45.29 25.62L45.14 25.44L45 25.27L44.87 25.11L44.65 24.89L44.43 24.72"],["#ffb84d","M43.23 24.86L42.92 24.99L42.61 25.13L42.32 25.37L42.19 25.56L42.08 25.8L41.97 26.06L41.86 26.34L41.74 26.59L41.61 26.81L41.47 26.99L41.33 27.16L41.01 27.44L40.7 27.68L40.39 27.86L40.08 27.99L39.76 28.12"],["#ffb84d","M38.72 28.57L38.38 28.7L37.99 28.63L37.89 28.43L37.87 28.21L37.86 27.98L37.72 27.82"],["#ffb84d","M35.94 28.47L35.63 28.62L35.34 28.51L35.35 28.28L35.36 27.93L35.38 27.68L35.39 27.4L35.4 27.12L35.4 26.87L35.4 26.66L35.35 26.4L35.23 26.18L34.87 26.19"],["#ffb84d","M34.89 26.38L35.23 26.49L35.36 26.79L35.38 26.97L35.38 27.17L35.36 27.39L35.31 27.61L35.22 27.82L35.08 28.05L34.9 28.29L34.68 28.54L34.44 28.78L34.19 29L33.93 29.18L33.64 29.33L33.32 29.44L32.98 29.54L32.65 29.61L32.08 29.7L31.71 29.69L31.33 29.54L31.01 29.4L30.77 29.26"],["#7debd3","M30.09 28.86L29.72 28.83L29.35 28.8L29.04 28.63L28.91 28.47L28.8 28.25L28.7 28L28.61 27.73L28.55 27.45L28.5 27.18L28.47 26.91L28.45 26.61L28.45 26.31L28.47 26.02L28.52 25.75L28.59 25.52L28.7 25.33L28.83 25.18L29.17 24.93L29.56 24.74L30.04 24.57L30.57 24.46L31.02 24.4L31.42 24.47L31.74 24.6"],["#7debd3","M31.53 24.52L31.38 24.31L31.13 24.16L30.77 24.16L30.34 24.22L30.01 24.3L29.85 24.51L29.77 24.7L29.62 24.9L29.54 25.08L29.51 25.36L29.5 25.68L29.47 25.98L29.43 26.23L29.38 26.46L29.32 26.64L29.18 26.84L28.94 26.96"],["#7debd3","M32.2 24.77L32.33 24.94L32.04 25.2L31.75 25.48L31.66 25.68L31.79 25.85L31.98 26.11L32.1 26.34L32.23 26.62L32.32 26.93L32.35 27.1L32.38 27.29L32.4 27.47L32.43 27.64L32.5 27.96L32.58 28.25L32.66 28.49L32.76 28.66L32.99 28.8L33.24 28.63"],["#7debd3","M31.83 24.41L31.65 24.23L31.45 24.06L31.18 24.23L31.09 24.41L31.03 24.64L31.01 24.95L31 25.26L30.96 25.53L30.92 25.77L30.86 25.97L30.74 26.2L30.54 26.36"],["#7debd3","M32.5 24.66L32.89 24.67L33.1 24.88L33.25 25.06L33.36 25.24L33.45 25.41L33.57 25.62L33.7 25.88L33.81 26.16L33.88 26.5L33.9 26.68L33.93 26.86L33.96 27.03L34.02 27.34L34.1 27.63L34.18 27.87L34.28 28.04L34.5 28.17L34.75 28.01"]]},"controls":{"spot":[69.31,17.92],"crop":[50,50,1.08],"labels":[["Aileron",80.71,67.67,"t"],["Flap",60.67,56.31,"t"],["Elevator",69.91,13.05,"t"],["Rudder",69.35,20.9,"r"],["Sticks",42.85,52.86,"t"],["Pedals",39.96,57.26,"l"],["Aileron",23.29,29.22,"t"]],"lines":[["#40cff6","M46.49 24.51L74.96 31.26"],["#40cff6","M46.49 24.72L25.06 14.94"],["#ff9b56","M40.74 26.92L51.01 21.74"],["#ff9b56","M51.04 20.55L67.26 13.18"],["#ff9b56","M67.91 12.52L68.7 6.63"],["#ff83af","M39.58 28.05L41.84 27.97L45.89 26.66L50.3 23.82L55.13 19.54L60.88 16.37L66.91 13.66L68.96 12.88"],["#ff83af","M34.99 26.32L37.21 26.26L42.13 25.33L47.26 22.83L53.34 19.02L59.8 16.08L66.09 13.46L67.71 12.58"]]},"electrical":{"spot":[38,56.08],"crop":[46,56,1.3],"labels":[["Alternator",29.63,60.8,"b"],["Battery",33.08,53.83,"t"],["G1000 displays",40.59,50.07,"t"],["Flap motor",47.75,51.15,"t"]],"lines":[["#ffffff","M32.65 26.01L33.54 26.32L35.4 25.64L37.25 24.49"],["#ffffff","M29.99 28.81L30.14 28.12L32.16 27.1L34.32 26.25L37.07 24.59"],["#ffffff","M38.13 25.13L39.62 27.28L42.77 26.41L46.62 24.62"],["#ffffff","M42.35 26.65L47.71 27.06L61.59 29.93L89.07 36.8"],["#ffffff","M42.35 26.65L40.73 24.61L31.35 19.64L15.58 12.68"]]},"avionics":{"spot":[39.14,45.27],"crop":[51,60,1.42],"labels":[["G1000 displays",40.59,50.07,"r"],["Pitot-static probe",68.34,69.26,"b"]],"lines":[["#ffffff","M68.34 32.98L59.91 30.47L47.04 27.66L42.51 27.07L40.65 24.84"],["#ffffff","M68.61 32.91L60.28 30.38L47.27 27.59L42.57 26.93L40.33 24.68"]]},"brakes":{"spot":[54.18,65.06],"crop":[47,60,2],"labels":[["Toe pedals",35.47,54.21,"t"],["Parking valve",39.59,57.9,"b"],["Disc brake",55.34,65.6,"r"],["Disc brake",38.3,52.71,"t"]],"lines":[["#ffffff","M36.11 26.98L35.77 26.43L36.2 26.36L38.77 27.32L39.23 27.73L39.57 28.28"],["#ffffff","M39.59 29.06L40.01 29.28L39.49 28.46L39.59 27.79"],["#ffffff","M39.96 27.63L41.02 27.85L43.6 27.66L48.53 25.82"],["#ffffff","M34.98 26.55L34.63 26L35.05 25.93L37.58 26.88L38.04 27.28L38.38 27.84"],["#ffffff","M38.41 28.6L38.83 28.83L38.47 27.95L39.22 27.65"],["#ffffff","M39.58 27.49L40.32 26.46L43.68 24.16"]]},"cabin":{"spot":[43.67,35.06],"crop":[42,50,2.05],"labels":[["Heat exchanger",33.24,62.27,"l"],["Heat valve",35.99,59.02,"l"],["Canopy defrost",37.83,44.8,"t"],["Fresh air inlet",47.03,60.12,"b"],["Roll bar outlets",44.89,33.88,"t"]],"lines":[["#ff9a4d","M35.52 29.62L35.82 29.44L35.9 29.17L35.91 28.96L35.91 28.78L35.92 28.47L35.92 28.24"],["#ff9a4d","M35.92 28.13L36.29 27.98L36.74 27.79"],["#ff9a4d","M36.93 27.72L36.92 27.49L36.91 27.27L36.9 26.96L36.87 26.58L36.83 26.1L36.78 25.54L36.71 24.86L36.7 24.29L36.73 23.79L36.81 23.36L36.95 22.99L37.08 22.7L37.2 22.46L37.32 22.29L37.53 22.08"],["#ff9a4d","M37.69 21.9L38.24 21.99L38.62 21.83L38.78 21.62L38.94 21.32L39.16 20.99L39.48 20.59L39.87 20.14L40.36 19.6L40.71 19.22L40.95 18.97"],["#ff9a4d","M37.69 21.9L37.37 21.74L37.02 21.47L36.99 21.27L37.04 21.04L37.2 20.74L37.42 20.41L37.74 20.01L38.13 19.57L38.62 19.04L38.97 18.67L39.2 18.42"],["#ff9a4d","M37.69 21.9L37.37 21.77L37.05 21.63L36.6 21.44L36.32 21.23L36.18 21L36.19 20.75L36.34 20.46L36.57 20.13L36.88 19.73L37.27 19.29L37.76 18.77L38.11 18.4L38.35 18.15"],["#ff9a4d","M36.93 27.72L37.18 27.86L37.52 27.99L37.81 27.86L37.94 27.69L38.47 27.39L39.42 26.93L40.74 26.35L42.51 25.6L43.75 25.08L44.57 24.73L44.96 24.57"],["#ff9a4d","M38.51 27.27L39.04 27.35L39.39 27.26L39.63 26.96L39.84 26.76L40.19 26.53L40.64 26.29L41.24 26L41.67 25.79L41.96 25.65"],["#ff9a4d","M44.86 24.62L45.4 24.69L45.74 24.6L45.97 24.3L46.18 24.12L46.5 23.9L46.93 23.67L47.51 23.39L47.91 23.2L48.19 23.06"],["#ff9a4d","M38.51 27.27L38.19 27.08L37.97 26.95L37.73 26.64L37.71 26.47L37.76 26.26L37.81 26.01L37.88 25.69L37.96 25.31L38.05 24.85L38.12 24.52L38.17 24.3"],["#ff9a4d","M44.86 24.62L44.55 24.45L44.18 24.19L44.07 23.87L44.11 23.68L44.16 23.44L44.21 23.13L44.27 22.78L44.34 22.35L44.39 22.04L44.42 21.84"],["#7bd0ff","M46.06 29.19L46.46 28.99L46.86 28.79L47.41 28.52L47.8 28.28L48.06 28.05L48.18 27.85L48.17 27.65L48.07 27.46L47.87 27.27L47.57 27.09L47.16 26.91L46.87 26.77L46.58 26.64"],["#7bd0ff","M46.58 26.8L46.14 26.64L45.22 26.32L43.9 25.86L42.06 25.21L40.79 24.76L39.93 24.46L39.53 24.32"],["#7bd0ff","M45.04 26.24L44.48 26.48L43.91 26.72L43.1 27.07L42.51 27.28L42.08 27.37L41.78 27.14L41.77 26.92L41.79 26.65L41.86 26.33L41.97 25.95L42.06 25.68L42.11 25.5"],["#7bd0ff","M41.06 24.83L40.5 25.07L39.93 25.3L39.11 25.63L38.52 25.83L38.09 25.91L37.79 25.68L37.77 25.46L37.79 25.2L37.85 24.89L37.97 24.52L38.05 24.25L38.1 24.08"],["#7bd0ff","M46.55 26.77L46.54 26.41L46.54 26.05L46.53 25.53L46.54 25.12L46.57 24.77L46.62 24.49L46.69 24.27L46.84 24.06L47.09 23.85L47.42 23.65L47.87 23.44L48.18 23.29L48.49 23.14"],["#7bd0ff","M46.78 24.02L46.25 24.21L45.71 24.41L44.95 24.68L44.35 24.85L43.86 24.91L43.51 24.87L43.26 24.73L43.09 24.58L42.9 24.27L42.9 24.1L42.97 23.81L43.13 23.37L43.37 22.81L43.71 22.08L43.95 21.56L44.11 21.22L44.18 21.05"],["#7bd0ff","M39.67 24.34L39.65 24L39.64 23.65L39.63 23.15L39.63 22.75L39.65 22.41L39.69 22.15L39.74 21.93L39.89 21.74L40.14 21.54L40.48 21.35L40.93 21.16L41.25 21.02L41.57 20.88"],["#7bd0ff","M39.82 21.69L39.3 21.87L38.77 22.05L38.03 22.31L37.46 22.47L37.04 22.55L36.67 22.44L36.62 22.23L36.82 22.01L37.12 21.81L37.62 21.5L38.29 21.11L39.18 20.59L39.82 20.22L40.24 19.97"],["#7bd0ff","M48.49 23.14L48.51 22.69L48.52 22.25L48.54 21.62L48.52 21.04L48.45 20.48L48.33 19.94L48.17 19.39L47.98 18.91L47.76 18.48L47.51 18.09L47.21 17.73L46.88 17.42L46.49 17.14L46.05 16.9L45.54 16.68L45.18 16.52L44.81 16.37"],["#7bd0ff","M45.76 16.65L45.98 16.82L46.2 16.99L46.51 17.23L46.81 17.44L47.15 17.65L47.49 17.84L47.88 18.02L48.15 18.16L48.42 18.29"],["#7bd0ff","M47.1 17.52L47.31 17.69L47.53 17.86L47.83 18.1L48.14 18.31L48.47 18.52L48.81 18.7L49.19 18.89L49.46 19.02L49.73 19.15"],["#7bd0ff","M41.57 20.88L41.54 20.44L41.51 20L41.46 19.38L41.46 18.83L41.5 18.32L41.57 17.86L41.69 17.42L41.84 17.06L42.01 16.76L42.21 16.52L42.45 16.32L42.74 16.2L43.11 16.15L43.54 16.17L44.06 16.25L44.44 16.31L44.81 16.37"],["#7bd0ff","M44.23 16.2L44.45 16.37L44.67 16.54L44.98 16.78L45.29 17L45.62 17.2L45.97 17.39L46.36 17.57L46.63 17.71L46.9 17.84"],["#7bd0ff","M42.96 16.3L43.18 16.47L43.4 16.64L43.71 16.88L44.02 17.09L44.36 17.29L44.71 17.48L45.1 17.66L45.37 17.79L45.64 17.92"]]}}/*end*/

const byId=id=>systems.find(s=>s.id===id)
const html=s=>'systems/'+s.file+'.html'
const art=s=>'<div class="art '+s.id+'"><img loading="lazy" src="images/'+s.img+'" alt=""></div>'
const categories=['All systems','Engine','Propeller','Airframe','Avionics','Electrical','Aerodynamics']
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('da40:'+key))??fallback}catch{return fallback}}
const store=(key,val)=>{try{localStorage.setItem('da40:'+key,JSON.stringify(val))}catch{}}
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const kept=read('saved',[]),opened=read('seen',{})??{}
const canonical=id=>id==='governor'?'propeller':id
// Preserve the newest view from either old entry without counting two visits.
if(Number.isFinite(opened.governor?.[0])&&(!Number.isFinite(opened.propeller?.[0])||opened.governor[0]>opened.propeller[0]))
 opened.propeller=[opened.governor[0],opened.governor[1]||'governor']
let saved=new Set(Array.isArray(kept)?kept.map(canonical).filter(id=>byId(id)):[]),mode=read('view','grid'),category=0,page='hangar',current=null,returnPage='hangar',previousScroll=0
// Labs opened in this browser: id → [time, last view]. Entries that make no sense are dropped.
let seen=Object.fromEntries(Object.entries(opened).filter(([id,v])=>byId(id)&&Number.isFinite(v?.[0])).map(([id,[time,view]])=>[id,[time,typeof view==='string'?view:'']]))
// Lessons may carry a case number, as in aero/flow/2.
const validTopic=(s,t)=>typeof t==='string'&&/^[a-z]+(\/[1-9])?$/.test(t)&&Object.hasOwn(views[s.id]??{},t.split('/')[0])&&(!t.includes('/')||['aero','nav'].includes(s.id))
const viewName=(s,t)=>views[s.id]?.[t?.split('/')[0]]

// ------------------------------------------------------------------ system map
let system=null,tourTimer=0,touring=false
const TOUR=5600
function openSystem(id){
 const m=map.find(x=>x.id===id),box=$('map'),p=places[id]
 system=m?id:null
 $('hero').classList.toggle('inside',!!m)
 $('hero').classList.toggle('near',!!m&&p.crop[2]>1.4)
 $('hero').style.setProperty('--c',m?m.color:'#67d5ff')
 const [x,y,z]=m?p.crop:[50,50,1]
 for(const [k,v] of Object.entries({x,y,z}))box.style.setProperty('--'+k,v)
 for(const b of $('rail').children)b.setAttribute('aria-pressed',String(b.dataset.system===(id??'')))
 $('lead').hidden=!!m
 $('about').hidden=!m
 $('runs').innerHTML=''
 $('notes').innerHTML=''
 for(const i of $('shots').children)i.classList.remove('on')
 box.classList.remove('ready')
 if(!m)return
 $('about').innerHTML='<div class="eyebrow">'+m.name+'</div><p>'+m.text+'</p><ul>'+m.labs.map(byId).map(s=>'<li><a href="#lab/'+s.id+'"><span>'+s.name+'</span>'+icon('arrow')+'</a></li>').join('')+'</ul><button class="link" id="whole">'+icon('prev')+'Whole aircraft</button>'
 $('about').classList.toggle('many',m.labs.length>4)
 $('whole').onclick=()=>{openSystem(null);$('rail').querySelector('button').focus({preventScroll:true})}
 $('runs').innerHTML=p.lines.map(([c,d])=>'<path d="'+d+'" stroke="'+c+'"/>').join('')
 $('notes').innerHTML=p.labels.map(([t,a,b])=>'<a class="note" style="left:'+a+'%;top:'+b+'%" href="#lab/'+(m.link[t]??m.labs[0])+'"><i></i><span>'+t+'</span></a>').join('')
 // The displays face the pilot, so their picture stands beside the panel.
 if(id==='avionics')$('notes').firstChild.classList.add('screen')
 placeNotes()
 closeUp(id).then(()=>{if(system===id){$('shot-'+id).classList.add('on');box.classList.add('ready')}})
}
// Each label takes the first free place around its point: preferred side first, then a longer line, then the other sides.
function placeNotes(){
 if(!system)return
 const {labels,crop:[x,y]}=places[system],frame=$('frame'),w=frame.offsetWidth,h=frame.offsetHeight,box=$('map'),taken=[]
 const s=places[system].crop[2]*(Number(getComputedStyle(box).getPropertyValue('--k'))||1),notes=[...$('notes').children]
 const at=labels.map(([,a,b])=>[frame.offsetLeft+w/2+(a-x)*s*w/100,box.clientHeight/2+(b-y)*s*h/100])
 for(const [px,py] of at)taken.push([px-6,py-6,px+6,py+6])
 const a=$('about').getBoundingClientRect(),m=box.getBoundingClientRect()
 if(a.right>m.left&&a.top<m.bottom)taken.push([a.left-m.left,a.top-m.top,a.right-m.left,a.bottom-m.top])
 labels.forEach(([,,,side],i)=>{
  const [px,py]=at[i],out=px<0||py<0||px>box.clientWidth||py>box.clientHeight
  notes[i].hidden=out
  if(out)return
  const span=notes[i].querySelector('span'),lw=span.offsetWidth,lh=span.offsetHeight,base=innerWidth>710?30:18
  let best
  for(const d of [side,...'tbrl'.replace(side,'')])for(const len of [base,base+34,base+68]){
   const r=d==='t'||d==='b'?[px-lw/2,d==='t'?py-len-lh:py+len,px+lw/2,d==='t'?py-len:py+len+lh]:[d==='r'?px+len:px-len-lw,py-lh/2,d==='r'?px+len+lw:px-len,py+lh/2]
   const inside=r[0]>6&&r[1]>4&&r[2]<box.clientWidth-6&&r[3]<box.clientHeight-4
   const hits=taken.filter(q=>r[0]-5<q[2]&&r[2]+5>q[0]&&r[1]-5<q[3]&&r[3]+5>q[1]).length+(inside?0:3)
   if(!best||hits<best.hits)best={hits,d,len,r}
   if(!hits)break
  }
  taken.push(best.r)
  notes[i].classList.remove('t','b','l','r')
  notes[i].classList.add(best.d)
  notes[i].style.setProperty('--len',best.len+'px')
 })
}
// Markers that would touch each other on a small screen move apart.
function spread(){
 const w=$('frame').offsetWidth,h=$('frame').offsetHeight,least=innerWidth<=480?40:36,home=map.map(m=>[places[m.id].spot[0]*w/100,places[m.id].spot[1]*h/100]),at=home.map(p=>[...p])
 for(let n=0;n<60;n++)for(let i=0;i<at.length;i++)for(let j=i+1;j<at.length;j++){
  const dx=at[j][0]-at[i][0],dy=at[j][1]-at[i][1],d=Math.hypot(dx,dy)||1,push=(least-d)/2/d
  if(push>0){at[i][0]-=dx*push;at[i][1]-=dy*push;at[j][0]+=dx*push;at[j][1]+=dy*push}
 }
 at.forEach(([x,y],i)=>{$('pins').children[i].style.translate=(x-home[i][0]).toFixed(1)+'px '+(y-home[i][1]).toFixed(1)+'px'})
}
new ResizeObserver(()=>{spread();placeNotes()}).observe($('map'))
window.addEventListener('resize',spread)
// Close-up pictures load when they are needed and then stay.
function closeUp(id){
 let i=$('shot-'+id)
 if(!i){
  const [x,y,z]=places[id].crop,w=108.7/z,h=w*1.5077
  i=new Image()
  i.id='shot-'+id
  i.alt=''
  i.style.cssText='left:'+(x-w/2)+'%;top:'+(y-h/2)+'%;width:'+w+'%;height:'+h+'%'
  i.src='images/map/'+id+'.webp'
  $('shots').append(i)
 }
 return i.decode().catch(()=>{})
}
$('rail').innerHTML='<button data-system="">'+icon('cube')+'<span>Aircraft</span></button>'+map.map(m=>'<button data-system="'+m.id+'" style="--c:'+m.color+'">'+icon(m.id)+'<span>'+m.name+'</span></button>').join('')
$('pins').innerHTML=map.map(m=>'<button data-system="'+m.id+'" class="pin" style="left:'+places[m.id].spot[0]+'%;top:'+places[m.id].spot[1]+'%" aria-label="Look inside: '+m.name+'"><i></i><span>'+m.name+'</span></button>').join('')
function setTour(on){
 clearTimeout(tourTimer)
 touring=on
 $('hero').classList.toggle('touring',on)
 $('tour').innerHTML=icon(on?'pause':'play')
 $('tour').setAttribute('aria-pressed',String(on))
 $('tour').title=on?'Stop the tour':'Play a tour of the systems'
 $('tour').setAttribute('aria-label',$('tour').title)
 $('about').setAttribute('aria-live',on?'off':'polite')
}
function tourStep(){
 const i=map.findIndex(m=>m.id===system)+1
 if(document.hidden||current||$('hero').hidden){setTour(false);return}
 if(i>=map.length){setTour(false);openSystem(null);return}
 openSystem(map[i].id)
 if(map[i+1])closeUp(map[i+1].id)
 railTo(i+1)
 tourTimer=setTimeout(tourStep,TOUR)
}
const railTo=i=>{const r=$('rail'),b=r.children[i];r.scrollTo({left:b.offsetLeft-(r.clientWidth-b.offsetWidth)/2,behavior:calm.matches?'auto':'smooth'})}
$('tour').onclick=()=>{
 store('toured',1)
 if(touring){setTour(false);return}
 setTour(true)
 if(system===map.at(-1).id)openSystem(null)
 tourStep()
}
$('hero').addEventListener('click',e=>{
 const b=e.target.closest('[data-system]')
 if(!b)return
 const id=b.dataset.system||null
 store('toured',1)
 // During the tour, selecting the system on screen stays there.
 openSystem(id===system&&e.timeStamp-halted>900?null:id)
 const i=map.findIndex(m=>m.id===system)+1
 railTo(i)
 if(b.classList.contains('pin'))$('rail').children[i].focus({preventScroll:true})
})
$('rail').addEventListener('keydown',e=>{
 const step={ArrowRight:1,ArrowLeft:-1}[e.key],all=[...$('rail').children]
 if(!step)return
 e.preventDefault()
 all[(all.indexOf(document.activeElement)+step+all.length)%all.length].focus()
})
// The picture follows the pointer a little, which separates it from the background.
if(matchMedia('(hover: hover)').matches)$('hero').addEventListener('pointermove',e=>{
 if(calm.matches)return
 $('map').style.setProperty('--mx',(.5-e.clientX/innerWidth).toFixed(3))
 $('map').style.setProperty('--my',(.5-e.clientY/innerHeight).toFixed(3))
})
// Any action of the reader ends the tour, or keeps it from starting.
let halted=-1e4
for(const kind of ['pointerdown','keydown','wheel','touchmove'])addEventListener(kind,e=>{
 if(e.target.closest?.('#tour'))return
 clearTimeout(tourTimer)
 if(touring){halted=e.timeStamp;setTour(false)}
},{passive:true,capture:true})
setTour(false)
openSystem(null)

// ------------------------------------------------------------------ library
function favButton(s,btn){
 const yes=saved.has(s.id)
 btn.classList.add('bookmark')
 btn.title=(yes?'Remove from saved • ':'Save ')+s.name
 btn.setAttribute('aria-label',btn.title)
 btn.setAttribute('aria-pressed',String(yes))
 btn.innerHTML=icon('save')
 btn.onclick=()=>{
  if(saved.has(s.id))saved.delete(s.id)
  else saved.add(s.id)
  store('saved',[...saved])
  favButton(s,btn)
  $('savedCount').textContent=saved.size||''
  if(page==='saved'&&!current){
   const i=[...$('cards').children].indexOf(btn.closest('.card'))
   library()
   ;($('cards').querySelectorAll('.save')[i]??[...$('cards').querySelectorAll('.save')].at(-1)??$('cards').querySelector('a'))?.focus({preventScroll:true})
  }
 }
}
function layout(view){
 mode=view==='list'?'list':'grid'
 $('cards').className=mode
 for(const v of ['grid','list'])$(v).setAttribute('aria-pressed',String(mode===v))
 store('view',mode)
}
const words=term=>term.trim().toLowerCase().split(/\s+/).filter(Boolean)
const hasAll=(text,list)=>list.every(q=>text.includes(q))
const textOf=s=>[s.name,s.category,s.desc,s.tags,...Object.values(views[s.id]??{})].join(' ').toLowerCase()
function progress(){
 const last=Object.entries(seen).sort((a,b)=>b[1][0]-a[1][0])[0],n=Object.keys(seen).length,s=last&&byId(last[0]),v=s&&viewName(s,last[1][1])
 $('resume').hidden=!s
 if(s){
  $('resume').href='#lab/'+s.id+(v?'/'+last[1][1]:'')
  $('resume').innerHTML=icon('clock')+'<span>Continue: <b>'+s.name+'</b>'+(v?' · '+v:'')+'</span>'+icon('arrow')
 }
 $('progress').hidden=!n||page!=='hangar'
 $('progress').style.setProperty('--done',n/systems.length)
 $('progress').querySelector('span').textContent=n+' of '+systems.length+' opened'
}
function card(s,found=[]){
 const card=document.createElement('article'),v=Object.entries(views[s.id]??{}),hit=v.filter(([,name])=>found.some(q=>name.toLowerCase().includes(q)))
 card.className='card'+(seen[s.id]?' seen':'')
 card.style.setProperty('--c',map.find(m=>m.labs.includes(s.id))?.color??'#67d5ff')
 card.innerHTML='<a class="main" href="#lab/'+s.id+'">'+art(s)+'<div class="desc"><h3>'+s.name+(seen[s.id]?'<i title="Opened before">'+icon('check')+'</i>':'')+'</h3><p>'+s.desc+'</p></div></a>'
  +(v.length?'<div class="views'+(hit.length?' hit':'')+'">'+(hit.length?hit:v).slice(0,9).map(([k,name])=>'<a href="#lab/'+s.id+'/'+k+'">'+name+'</a>').join('')+'</div>':'')+'<button class="icon save"></button>'
 favButton(s,card.querySelector('.save'))
 return card
}
function library(){
 const term=$('search').value.trim(),list=words(term)
 $('savedCount').textContent=saved.size||''
 const flying=lastLeg&&flown.size<legs.length
 $('begin').href='#'+(flying?legHash(lastLeg):'flight')
 $('begin').querySelector('span').textContent=flying?'Continue the flight':'Start a flight'
 $('heading').textContent=page==='saved'?'Saved systems':term?'Search results':'System library'
 $('hero').hidden=page!=='hangar'||!!term
 $('filters').innerHTML=categories.map((name,i)=>'<button data-filter="'+i+'" aria-pressed="'+(category===i)+'">'+name+'</button>').join('')
 const matches=systems.filter(s=>(page!=='saved'||saved.has(s.id))&&(!category||s.category===categories[category])&&hasAll(textOf(s),list))
 $('count').textContent=matches.length
 const told=matches.length+(matches.length===1?' system':' systems')
 if($('told').textContent!==told)$('told').textContent=told
 $('cards').innerHTML=''
 const grouped=page==='hangar'&&!term&&!category
 for(const [name,note,ids] of grouped?groups:[['','',matches.map(s=>s.id)]]){
  if(name)$('cards').insertAdjacentHTML('beforeend','<h3 class="group">'+name+'<span>'+note+'</span></h3>')
  for(const id of ids)$('cards').append(card(byId(id),list))
 }
 if(!matches.length){
  const empty=page==='saved'&&saved.size===0
  $('cards').innerHTML='<div class="empty"><h3>'+(empty?'No saved systems yet':'No matching systems')+'</h3>'+(empty?'Use the bookmark on any system to keep it here.<a class="btn" href="#hangar">Browse systems</a>':'Try a different search or category.<button class="btn" id="clear">Clear filters</button>')+'</div>'
  if($('clear'))$('clear').onclick=()=>{category=0;$('search').value='';library()}
 }
 layout(mode)
 progress()
}
$('filters').onclick=e=>{
 const btn=e.target.closest('button')
 if(btn){category=Number(btn.dataset.filter);library();$('filters').children[category].focus({preventScroll:true})}
}
$('grid').onclick=()=>layout('grid')
$('list').onclick=()=>layout('list')
$('search').oninput=()=>{
 if(['flight','resources'].includes(page)){category=0;location.hash='hangar'}
 else {if(page==='numbers')allNumbers();else library();window.scrollTo(0,0)}
}
// The field gets narrow on small screens.
const small=matchMedia('(max-width: 990px)'),hint=()=>{$('search').placeholder=small.matches?'Search':page==='numbers'?'Search numbers':'Search systems'}
small.onchange=hint
hint()
$('search').onkeydown=e=>{if(e.key==='Enter'&&page!=='numbers')$('cards').querySelector('.main')?.click()}
$('help').onclick=()=>$('guide').showModal()
$('forget').onclick=()=>{
 seen={}
 store('seen',seen)
 flown=new Set
 lastLeg=undefined
 store('flight',{})
 library()
 if(page==='flight')flightPage()
 $('guide').close()
 say('History cleared')
}

// ------------------------------------------------------------------ numbers and checks
// numbers.js holds the values and steps. The panel beside a lab shows those of one lab, the page #numbers all of them.
// Without that file, for example after a typing error in it, the site works as before and hides both.
const facts=window.sheets??{},kinds=[['limits','Numbers'],['checks','Normal steps'],['fails','When it fails']]
const numberParts=[['all','All'],...kinds,['memory','Memory items']]
let part='all'
const partHash=()=>'numbers'+(part==='all'?'':'/'+part)
const spoken={red:'red',yellow:'yellow',green:'green',white:'white',both:'white and green'}
let covered=false
function scale(s){
 const lo=s[0],hi=s[s.length-1],x=v=>(v-lo)/(hi-lo)*100,said=[]
 let cells='',marks='',free=0
 for(let i=1;i<s.length;i+=2){
  const from=s[i-1].toLocaleString('en-US'),to=s[i+1].toLocaleString('en-US')
  cells+='<i class="'+s[i]+'" style="width:'+(x(s[i+1])-x(s[i-1]))+'%"></i>'
  if(s[i])said.push(i===1?'up to '+to+' '+spoken[s[i]]:i+2>s.length-1?'above '+from+' '+spoken[s[i]]:from+' to '+to+' '+spoken[s[i]])
  if(i+2<s.length){
   // Marks keep a distance so that two close limits stay readable.
   const at=Math.min(95,Math.max(x(s[i+1]),free))
   marks+='<b style="left:'+at+'%">'+to+'</b>'
   free=at+(to.length>3?17:12)
  }
 }
 return '<div class="scale" role="img" aria-label="'+said.join(', ')+'"><p>'+cells+'</p>'+marks+'</div>'
}
// While a student tests themselves, the text keeps its place under a cover.
const cover=(text,what)=>covered?'<button class="cover" aria-label="Show '+what+'"><span>'+text+'</span></button>':text
const list=(steps,from=0)=>'<ol style="--from:'+from+'">'+steps.map((step,i)=>'<li>'+cover(step,'step '+(from+i+1))+'</li>').join('')+'</ol>'
const table=({head:[corner,...columns],rows})=>'<table><thead><tr><td>'+corner+'</td>'+columns.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'
 +rows.map(([name,...values])=>'<tr><th scope="row">'+name+'</th>'+values.map((v,i)=>'<td>'+cover(v,name+', '+columns[i])+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
// As in the school's procedures, a dashed line ends the memory items. The other steps are read from the checklist.
const block=(kind,[title,[doc,where],items,memory])=>'<section class="facts '+kind+'"><h4>'+title+(memory?' <small>Memory items</small>':'')+'</h4>'+(items.rows
 ?table(items)
 :Array.isArray(items[0])
 ?'<dl>'+items.map(([name,value,s])=>'<div><dt>'+name+'</dt><dd>'+cover(value,name)+'</dd>'+(s?scale(s):'')+'</div>').join('')+'</dl>'
 :memory?list(items.slice(0,memory))+'<hr>'+(items.length>memory?list(items.slice(memory),memory):'')
 :list(items))
 +'<p class="source">'+doc+' [UNVERIFIED — check '+where+']</p></section>'
function sheet(open){
 const f=current&&facts[current.id]
 open=!!(open&&f)
 $('facts').hidden=!f
 $('facts').setAttribute('aria-expanded',String(open))
 $('sheet').hidden=!open
 if(open)$('sheetBlocks').innerHTML=kinds.map(([kind,name])=>f[kind].length?'<h3 class="'+kind+'">'+name+'</h3>'+f[kind].map(b=>block(kind,b)).join(''):'').join('')
}
function toggleSheet(){
 const open=$('sheet').hidden
 sheet(open)
 store('sheet',open?1:0)
 if(open){$('sheet').querySelector('.body').scrollTop=0;$('sheetTitle').focus({preventScroll:true})}
 else $('facts').focus({preventScroll:true})
}
// A list that several labs use appears only once on the page. Memory items stand in the order of the school's index.
function allNumbers(){
 const term=words($('search').value),shown=new Set
 const pick=(id,kind)=>(facts[id]?.[kind]??[]).filter(b=>!shown.has(b)&&(part!=='memory'||b[3])&&hasAll((byId(id).name+' '+JSON.stringify(b)).toLowerCase(),term)).map(b=>{shown.add(b);return [kind,b]})
 const only=kinds.filter(([kind])=>['all','memory',kind].includes(part)),at=([,b])=>+b[1][1].match(/\d+/)
 $('parts').innerHTML=numberParts.map(([id,name])=>'<button data-part="'+id+'" aria-pressed="'+(part===id)+'">'+name+'</button>').join('')
 $('partText').hidden=part!=='memory'
 $('all').className=part
 const on=$('parts').querySelector('[aria-pressed=true]')
 $('parts').scrollLeft=on.offsetLeft-$('parts').offsetLeft-16
 const all=part==='memory'
  ?'<div class="blocks">'+systems.flatMap(s=>only.flatMap(([kind])=>pick(s.id,kind))).sort((a,b)=>at(a)-at(b)).map(b=>block(...b)).join('')+'</div>'
  :groups.map(([name,,ids])=>{
  const labs=ids.map(id=>{
   const s=byId(id),all=only.flatMap(([kind])=>pick(id,kind)).map(b=>block(...b))
   return all.length?'<article><h3><a href="#lab/'+id+'">'+s.name+icon('arrow')+'</a></h3><div class="blocks">'+all.join('')+'</div></article>':''
  }).join('')
  return labs&&'<h3 class="group">'+name+'</h3>'+labs
 }).join('')
 $('all').innerHTML=shown.size?all:'<div class="empty"><h3>No matching number or step</h3>Try a different word.</div>'
}
function test(on){
 covered=on
 for(const b of document.querySelectorAll('.quiz'))b.setAttribute('aria-pressed',String(on))
 if(current)sheet(!$('sheet').hidden)
 else if(page==='numbers')allNumbers()
}
document.querySelectorAll('.quiz').forEach(b=>b.onclick=()=>test(!covered))
$('parts').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 part=b.dataset.part
 history.replaceState(null,'','#'+partHash())
 allNumbers()
 $('parts').querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
for(const id of ['sheet','numbers'])$(id).addEventListener('click',e=>{
 const c=e.target.closest('.cover')
 if(!c)return
 const all=[...$(id).querySelectorAll('.cover')],next=all[all.indexOf(c)+1]
 c.replaceWith(c.textContent)
 next?.focus({preventScroll:true})
})
$('facts').onclick=$('sheetClose').onclick=toggleSheet
document.querySelector('[data-page=numbers]').hidden=!window.sheets

// ------------------------------------------------------------------ one flight
// numbers.js holds the phases and steps. A step opens one view of a lab, and the panel beside the lab says what to try.
// A step that names a lab or a view that does not exist is left out.
const trip=window.trip?.phases??[]
const legs=trip.flatMap(p=>p.steps.map(([title,why,at,task,where],i)=>{
 const [id,view]=at.split('/')
 return {p,n:i+1,key:p.id+'/'+(i+1),title,why,s:byId(id),view,task,where}
})).filter(l=>l.s&&validTopic(l.s,l.view))
const legHash=l=>'flight/'+l.key
const legSource=where=>'<p class="source">'+window.trip.doc+' [UNVERIFIED — check '+where+']</p>'
const flightLog=read('flight',{})
// leg: the open step. held: the view in which the tour of the lab stops. shown: the view that the lab reported last.
let leg=null,held='',shown='',brief=read('brief',innerHeight<740)
let flown=new Set((Array.isArray(flightLog.seen)?flightLog.seen:[]).filter(k=>legs.some(l=>l.key===k))),lastLeg=legs.find(l=>l.key===flightLog.last)
for(const el of [$('begin'),document.querySelector('[data-page=flight]')])el.hidden=!legs.length
const badge=l=>'<i>'+(flown.has(l.key)&&l!==leg?icon('check'):l.n)+'</i>'
function flightPage(){
 const all=legs.length,go=lastLeg&&flown.size<all?lastLeg:legs[0],x=i=>(i+.5)/trip.length*100,y=p=>90-p.level*78
 $('fly').href='#'+legHash(go)
 $('fly').innerHTML=icon('flight')+(flown.size===all?'Fly again':go===legs[0]?'Start the flight':'Continue: '+go.p.name+', step '+go.n)
 $('flown').textContent=flown.size?flown.size+' of '+all+' steps seen':all+' steps in '+trip.length+' phases'
 // The line of the flight, with the part up to the last step in colour.
 const line=trip.map((p,i)=>i?'C'+[(x(i-1)+x(i))/2,y(trip[i-1]),(x(i-1)+x(i))/2,y(p),x(i),y(p)].join(' '):'M0 '+y(p)+'H'+x(0)).join('')+'H100'
 $('profile').innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="ground" d="M0 90H100"/><path d="'+line+'"/>'
  +(lastLeg?'<path class="flown" style="clip-path:inset(-9px '+(100-x(trip.indexOf(lastLeg.p)))+'% -9px 0)" d="'+line+'"/>':'')+'</svg>'
  +trip.map((p,i)=>{
   const own=legs.filter(l=>l.p===p),done=own.every(l=>flown.has(l.key))
   return '<a href="#flight/'+p.id+'"'+(lastLeg?.p===p?' class="here"':done?' class="done"':'')+' style="--x:'+x(i)+'%;--y:'+y(p)/100+'"><i>'+(done?icon('check'):i+1)+'</i><span>'+p.name+'</span></a>'
  }).join('')
 $('phases').innerHTML=trip.map((p,i)=>{
  const own=legs.filter(l=>l.p===p),n=own.filter(l=>flown.has(l.key)).length
  return '<article id="phase-'+p.id+'"><div class="phase"><h3 tabindex="-1"><small>'+(i+1)+'</small>'+p.name+'</h3><p>'+(n?n+' of ':'')+own.length+' steps'+(n?' seen':'')+'</p>'+legSource(p.pages)+'</div><ol>'
   +own.map(l=>'<li><a href="#'+legHash(l)+'"'+(flown.has(l.key)?' class="done"':'')+'>'+badge(l)+'<strong>'+l.title+'</strong><span>'+l.why+'</span><small>'+l.s.name+' · '+viewName(l.s,l.view)+icon('arrow')+'</small></a></li>').join('')+'</ol></article>'
 }).join('')
}
function openLeg(l){
 leg=lastLeg=l
 held=l.view
 flown.add(l.key)
 store('flight',{last:l.key,seen:[...flown]})
 show(l.s,l.view)
}
// The panel beside the lab: the steps of this phase, with the open one in full.
function legPanel(){
 const box=$('leg'),kept=box.contains(document.activeElement)&&document.activeElement.id
 box.hidden=!leg
 $('viewer').classList.toggle('flying',!!leg)
 for(const id of ['prev','next','related'])$(id).hidden=!!leg
 const to=leg?'flight':returnPage
 $('return').innerHTML=icon({hangar:'hangar',saved:'save',flight:'flight',numbers:'clip',resources:'book'}[to])+'<span>'+to[0].toUpperCase()+to.slice(1)+'</span>'
 $('return').title=leg?'Back to all steps':to==='hangar'?'Back to the library':'Back to the page '+to[0].toUpperCase()+to.slice(1)
 $('return').setAttribute('aria-label',$('return').title)
 document.title=(leg?leg.p.name+' '+leg.n+' · ':'')+current.name+' · DA40 Systems Lab'
 if(!leg){box.innerHTML='';return}
 const i=legs.indexOf(leg),own=legs.filter(l=>l.p===leg.p),back=legs[i-1],on=legs[i+1],next=!on?'Finish':on.p===leg.p?'Next step':'Next: '+on.p.name
 box.innerHTML='<div class="where"><strong>'+leg.p.name+'</strong><span>'+leg.n+' of '+own.length+'</span><button id="legMore">Why?'+icon('chevron')+'</button></div><ol>'
  +own.map(l=>'<li'+(l===leg?' class="now"':flown.has(l.key)?' class="done"':'')+'><a href="#'+legHash(l)+'"'+(l===leg?' aria-current="step"':'')+'>'+badge(l)+'<span>'+l.title+'</span></a>'
   +(l===leg?'<div class="text"><p class="why">'+l.why+'</p><p class="task"><b>Try it</b>'+l.task+'</p>'+legSource(l.where)+'</div>':'')+'</li>').join('')+'</ol><div class="go">'
  +(back?'<a class="btn" id="legBack" href="#'+legHash(back)+'" title="Previous step ( [ )" aria-label="Previous step">'+icon('prev')+'<span>Back</span></a>':'')
  +'<a class="btn primary" id="legNext" href="#'+(on?legHash(on):'flight')+'" title="'+next+' ( ] )" aria-label="'+next+'"><span>'+next+'</span><span class="short">'+(on?'Next':next)+'</span>'+icon('next')+'</a></div>'
 $('legSaid').textContent=leg.p.name+', step '+leg.n+' of '+own.length+': '+leg.title
 const more=$('legMore'),fold=()=>{
  box.classList.toggle('brief',brief)
  more.setAttribute('aria-expanded',String(!brief))
 }
 more.onclick=()=>{brief=!brief;store('brief',brief);fold()}
 fold()
 const list=box.querySelector('ol'),now=box.querySelector('.now')
 list.scrollTop=now.offsetTop-list.offsetTop-26
 if(kept!==false)($(kept)??$('legNext')).focus({preventScroll:true})
}
// A step names one view. The guided tour of the lab would leave it after some seconds, so it stops there.
function stopTour(){
 try{
  const d=$('stage').querySelector('iframe').contentDocument,play=d.getElementById('play'),time=d.getElementById('time')
  if(!d.querySelector('nav [data-view]')||!/^pause/i.test(play?.getAttribute('aria-label')??''))return
  play.click()
  // The tour of the airframe has moved the ailerons by now. At its start they are in the middle.
  if(current.id==='aircraft'&&time){time.value=0;time.dispatchEvent(new Event('input',{bubbles:true}))}
 }catch{}
}

// ------------------------------------------------------------------ one lab
const neighbour=(s,step)=>systems[(systems.indexOf(s)+step+systems.length)%systems.length]
function note(s,view){
 seen[s.id]=[Date.now(),view??seen[s.id]?.[1]??'']
 store('seen',seen)
}
function show(s,topic){
 const frame=$('stage').querySelector('iframe')
 // Another view of the open lab needs no reload. When the lab was opened at this same address and has moved on
 // since, the short way over an empty address makes it open the view again.
 if(current===s&&frame?.dataset.ready&&topic){try{
  const at=frame.contentWindow.location,plain=at.href.split('#')[0]
  if(at.hash==='#'+topic)at.replace(plain+'#')
  at.replace(plain+'#'+topic)
  if(shown===topic)held=''
  legPanel()
  window.scrollTo(0,0)
  return
 }catch{}}
 if(!current){previousScroll=scrollY;returnPage=page}
 current=s
 setTour(false)
 $('home').hidden=true
 $('viewer').hidden=false
 $('jump').querySelector('span').textContent=s.name
 $('download').href=html(s)
 $('download').download=s.file+'.html'
 favButton(s,$('fav'))
 note(s,topic||undefined)
 for(const [id,step] of [['prev',-1],['next',1]]){
  const o=neighbour(s,step)
  $(id).href='#lab/'+o.id
  $(id).title=(step<0?'Previous: ':'Next: ')+o.name+(step<0?' ( [ )':' ( ] )')
  $(id).setAttribute('aria-label',$(id).title)
 }
 legPanel()
 sheet(read('sheet',0)&&(leg?roomy:wide).matches)
 $('related').innerHTML='<small>Works with</small>'+Object.entries(related[s.id]).map(([id,why])=>'<a href="#lab/'+id+'" title="'+why+'">'+byId(id).name+'</a>').join('')
 load(s,topic)
 window.scrollTo(0,0)
}
// Beside the lab there is room for the panel only on a wide screen. On a small one it covers a part of the lab.
const wide=matchMedia('(min-width: 1100px)'),roomy=matchMedia('(min-width: 1500px)')
let loadCheck
function load(s,topic){
 const frame=document.createElement('iframe'),cover=$('loading'),start=Date.now()
 frame.title=s.name
 frame.allowFullscreen=true
 frame.src=html(s)+(topic?'#'+topic:'')
 cover.querySelector('div').innerHTML=art(s)
 cover.querySelector('strong').textContent=s.name
 cover.classList.remove('done')
 cover.hidden=false
 let loaded=false
 shown=''
 $('viewer').classList.remove('long')
 frame.onload=()=>{
  loaded=true
  frame.dataset.ready=1
  try{
   // Shortcuts keep working while the lab has the keyboard. During a flight the keyboard stays at the step.
   frame.contentWindow.addEventListener('keydown',shortcut)
   if(!leg)frame.contentWindow.focus()
   // A lab with a long page scrolls by itself, so it needs less height under the step on an upright screen.
   const d=frame.contentDocument
   // Keep the propeller model and its mobile RPM lever together above the lesson.
   // Only the text below the mechanism needs to scroll within that lab.
   const modelWithLever=!!d.querySelector('#stage canvas')&&!!d.querySelector('#mobileBar #quick')
   $('viewer').classList.toggle('long',!modelWithLever&&d.scrollingElement.scrollHeight>frame.clientHeight+40&&getComputedStyle(d.body).overflowY!=='hidden')
  }catch{}
 }
 $('stage').replaceChildren(frame)
 clearInterval(loadCheck)
 loadCheck=setInterval(()=>{
  let busy=!loaded
  try{const l=frame.contentDocument?.getElementById('loader');busy=busy||l&&!l.hidden&&getComputedStyle(l).display!=='none'}catch{}
  if(busy&&Date.now()-start<25000)return
  clearInterval(loadCheck)
  cover.classList.add('done')
  setTimeout(()=>{if(cover.classList.contains('done'))cover.hidden=true},420)
 },120)
}
// The address that route() has seen last.
let routed=''
function route(){
 if(/^#lab\/governor(?:\/|$)/.test(location.hash)){
  const requested=location.hash.split('/')[2]
  history.replaceState(null,'','#lab/propeller/'+(Object.hasOwn(views.propeller,requested)?requested:'governor'))
 }
 routed=location.hash
 const hash=routed.slice(1)
 document.querySelectorAll('dialog[open]').forEach(d=>d.close())
 const [path,...parts]=hash.slice(4).split('/'),topic=parts.join('/')
 const flight=legs.length&&hash.match(/^flight(?:\/([a-z]+)(?:\/(\d+))?)?$/),at=flight&&legs.find(l=>l.key===flight[1]+'/'+flight[2])
 if(at){openLeg(at);return}
 leg=null
 const s=hash.startsWith('lab/')&&byId(path)
 if(s){show(s,validTopic(s,topic)?topic:'');return}
 const numbers=window.sheets&&hash.match(/^numbers(?:\/(\w+))?$/)
 const dest=flight?'flight':numbers?'numbers':['saved','resources'].includes(hash)?hash:'hangar'
 const left=current,restore=left&&dest===returnPage,stay=!left&&page===dest
 if(!restore){
  category=0
  if(!['flight','resources'].includes(page)||dest!=='hangar')$('search').value=''
  part=numberParts.some(([id])=>id===numbers?.[1])?numbers[1]:'all'
 }
 if(document.fullscreenElement===$('viewer'))document.exitFullscreen().catch(()=>{})
 current=null
 page=dest
 clearInterval(loadCheck)
 $('stage').replaceChildren()
 $('viewer').hidden=true
 $('home').hidden=false
 $('catalog').hidden=['flight','numbers','resources'].includes(page)
 for(const id of ['flight','numbers','resources'])$(id).hidden=page!==id
 document.title=page[0].toUpperCase()+page.slice(1)+' · DA40 Systems Lab'
 hint()
 document.querySelectorAll('[data-page]').forEach(a=>{
  if(a.dataset.page===page)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
 library()
 if(page==='numbers')allNumbers()
 if(page==='flight'){
  // Back from a step, the page shows that step. A phase in the address scrolls to the phase.
  flightPage()
  const step=left&&lastLeg&&$('phases').querySelector('a[href="#'+legHash(lastLeg)+'"]'),phase=$('phase-'+flight[1])
  if(!stay||!phase)window.scrollTo(0,0)
  if(step&&flight[1])step.scrollIntoView({block:'center'})
  else phase?.scrollIntoView({behavior:stay&&!calm.matches?'smooth':'auto'})
  if(left||stay)(step||phase?.querySelector('h3')||$('flightTitle')).focus({preventScroll:true})
  return
 }
 window.scrollTo(0,restore?previousScroll:0)
 // The keyboard continues at the lab that was open.
 if(left)(page==='numbers'?$('all').querySelector('a[href="#lab/'+left.id+'"]')??$('numbersTitle'):$('cards').querySelector('.main[href="#lab/'+left.id+'"]')??$('results')).focus({preventScroll:true})
}
// The lab reports its lesson or view, the shell keeps the address up to date.
window.addEventListener('message',e=>{
 if(!current||e.origin!==location.origin||e.source!==$('stage').querySelector('iframe')?.contentWindow)return
 // The reader has just chosen something else. A late report of the old view must not replace the new address.
 if(location.hash!==routed)return
 const topic=e.data?.view??e.data?.navigation??e.data?.lesson
 if(topic!==''&&!validTopic(current,topic))return
 shown=topic
 if(!leg){window.history.replaceState(null,'','#lab/'+current.id+(topic&&'/'+topic));routed=location.hash}
 // A lab that scrolls to a part of its page scrolls this page too. The open step stays on screen.
 else if(held&&topic===held){held='';stopTour();window.scrollTo(0,0)}
 note(current,topic)
})

// ------------------------------------------------------------------ switch system
function choices(){
 const list=words($('find').value),link=(s,view,why)=>'<a href="#lab/'+s.id+(view?'/'+view:'')+'"'+(s===current&&!view?' aria-current="page"':'')+'>'+art(s)+'<span>'+(view?viewName(s,view):s.name)+(why?'<small>'+why+'</small>':'')+'</span></a>'
 let out=''
 if(list.length){
  const labs=systems.filter(s=>hasAll(textOf(s),list)),deep=systems.flatMap(s=>Object.keys(views[s.id]??{}).filter(k=>hasAll((s.name+' '+viewName(s,k)).toLowerCase(),list)).map(k=>link(s,k,s.name)))
  out=labs.map(s=>link(s,'',s.desc)).join('')+(deep.length?'<h3>Views</h3>'+deep.slice(0,12).join(''):'')
  if(!out)out='<p>No system or view matches.</p>'
 }else{
  if(current&&views[current.id])out+='<h3>Views in this lab</h3><div class="views">'+Object.entries(views[current.id]).map(([k,name])=>'<a href="#lab/'+current.id+'/'+k+'">'+name+'</a>').join('')+'</div>'
  if(current)out+='<h3>Works with '+current.name+'</h3>'+Object.entries(related[current.id]).map(([id,why])=>link(byId(id),'',why)).join('')
  for(const [name,,ids] of groups)out+='<h3>'+name+'</h3>'+ids.map(id=>link(byId(id))).join('')
 }
 $('choices').innerHTML=out
}
// System switcher links back to the common physical installation.
const installation={engine:'cylinders',compartment:'engine',starting:'starter',induction:'intake',fuel:'fuel',ignition:'mags',oil:'cooler',cooling:'exhaust',drive:'starter',propeller:'prop',electrical:'power',g1000:'pfd',architecture:'avionics',pitot:'air',aircraft:'overview',controls:'controls',landing:'gear',brakes:'disc',cabin:'ventilation',aero:'wingL',nav:'pfd'}
function openSwitcher(){
 $('locate').href='explorer.html#'+(installation[current?.id]||'overview')
 if($('switcher').open)return
 $('find').value=''
 choices()
 $('switcher').showModal()
 if(matchMedia('(hover: hover)').matches)$('find').focus()
 $('switcher').scrollTop=0
}
$('find').oninput=choices
$('switcher').addEventListener('keydown',e=>{
 const all=[...$('choices').querySelectorAll('a')],i=all.indexOf(document.activeElement),step={ArrowDown:1,ArrowUp:-1}[e.key]
 if(e.key==='Enter'&&e.target===$('find')){e.preventDefault();all[0]?.click()}
 if(!step||!all.length)return
 e.preventDefault()
 if(i+step<0)$('find').focus()
 else all[Math.min(all.length-1,i+step)].focus()
})
$('return').onclick=()=>{location.hash=leg?'flight/'+leg.p.id:returnPage==='numbers'?partHash():returnPage}
$('jump').onclick=openSwitcher
// A new address closes the switcher in route(). Closing it here as well could close one that was opened again in between.
$('choices').onclick=e=>{if(e.target.closest('a')?.hash===location.hash)$('switcher').close()}
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await $('viewer').requestFullscreen()}catch{$('full').hidden=true}
}
document.addEventListener('fullscreenchange',()=>{
 if(document.fullscreenElement===$('viewer')&&!current)document.exitFullscreen()
})
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('[data-dismiss]').onclick=()=>d.close()
 d.onclick=e=>{
  const r=d.getBoundingClientRect()
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()
 }
})
document.querySelectorAll('nav a,.logo').forEach(a=>a.onclick=()=>{
 if(a.hash===location.hash){category=0;$('search').value='';openSystem(null);library();if(page==='numbers')allNumbers();window.scrollTo(0,0)}
})
function shortcut(e){
 // The key may come from the page or from the open lab, which has dialogs of its own.
 if(document.querySelector('dialog[open]')||e.view?.document.querySelector('dialog[open]')||e.altKey)return
 const typing=e.target.closest?.('input,select,textarea'),k=e.key
 if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='k'){e.preventDefault();openSwitcher();return}
 if(e.ctrlKey||e.metaKey)return
 if(current){
  if(typing&&typing.type!=='range')return
  if(k==='/'){e.preventDefault();openSwitcher()}
  if(k==='['||k===']'){
   const step=k==='['?-1:1,to=legs[legs.indexOf(leg)+step]
   if(!leg)location.hash='lab/'+neighbour(current,step).id
   else if(to||step>0)location.hash=to?legHash(to):'flight'
  }
  if(k.toLowerCase()==='n'&&facts[current.id])toggleSheet()
  // In the lab itself, Escape belongs to the lab.
  if(k==='Escape'&&e.view===window&&!$('sheet').hidden)toggleSheet()
  return
 }
 if(k==='/'&&e.target!==$('search')){e.preventDefault();$('search').focus();$('search').select()}
 if(k==='Escape'){
  if(e.target===$('search')){$('search').value='';$('search').blur();if(page==='numbers')allNumbers();else library()}
  else if(system){setTour(false);openSystem(null)}
 }
}
document.addEventListener('keydown',shortcut)

// ------------------------------------------------------------------ resources
for(const id of ['controls','electrical','ignition','propeller']){
 const s=byId(id)
 const btn=document.createElement('button')
 btn.innerHTML=art(s)+'<span>'+icon('play')+s.name+'</span>'
 btn.onclick=()=>{
  const v=$('movie').querySelector('video')
  v.src='films/'+s.file+'.mp4'
  $('movie').querySelector('h2').textContent=s.name
  $('movie').showModal()
  v.play().catch(()=>{})
 }
 $('movies').append(btn)
}
$('movie').onclose=()=>{const v=$('movie').querySelector('video');v.pause();v.removeAttribute('src');v.load()}
const dl=(href,label,name)=>'<a href="'+href+'" download aria-label="Download '+name+' '+label+'">'+icon('download')+label+'</a>'
$('files').innerHTML=systems.map(s=>'<div class="file"><h3>'+s.name+'</h3>'+dl(html(s),'HTML',s.name)+(s.model?dl('models/'+s.model+'.zip','propeller'===s.id?'Blender + GLB':'Model ZIP',s.name):'')+'</div>').join('')

// ------------------------------------------------------------------ share
let clearNotice
function say(message){
 const notice=$('toast')
 ;(document.fullscreenElement||document.body).append(notice)
 notice.textContent=message
 notice.hidden=false
 clearTimeout(clearNotice)
 clearNotice=setTimeout(()=>notice.hidden=true,2600)
}
for(const el of document.querySelectorAll('.share'))el.onclick=async()=>{
 const u=new URL(location.href)
 u.search=''
 u.hash=current||['flight','numbers'].includes(page)?location.hash:page==='resources'?page:'hangar'
 const view=current&&viewName(current,location.hash.split('/').slice(2).join('/'))
 try{
  await navigator.clipboard.writeText(u.href)
  say((leg?leg.p.name+', step '+leg.n:current?current.name+(view?' · '+view:''):{flight:'Flight',resources:'Resources',numbers:'Numbers'}[page]??'Hangar')+' link copied')
 }catch{
  $('manualLink').value=u.href
  $('linkDialog').showModal()
  $('manualLink').select()
 }
}
window.history.scrollRestoration='manual'
window.addEventListener('hashchange',route)
route()
// A first visit starts with a short tour. Any click or key stops it.
if(!read('toured',0)&&!calm.matches&&page==='hangar'&&!current)tourTimer=setTimeout(()=>{
 if(current||system||page!=='hangar'||scrollY>200||$('search').value)return
 store('toured',1)
 setTour(true)
 tourStep()
},2600)
