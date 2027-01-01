'use strict'
const $=id=>document.getElementById(id)
const icons={
 share:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8',
 hangar:'M3 21V9l9-6 9 6v12h-4V11H7v10H3ZM7 15h10M7 19h10',
 flight:'M3 20.500h18M3.600 10.500l3.300 3.100 12.600-4.100a1.600 1.600 0 0 0-1-3l-4.300 1.400L8 4.300l-1.900.6 4 4.200-3.600 1.200-2-1.200Z',
 oral:'M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM7.500 8.700h9m-9 3.800h6',
 speak:'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM15.500 9a4.200 4.200 0 0 1 0 6m2.700-8.700a8 8 0 0 1 0 11.400',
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
 tablet:'M6 2.500h12a1.500 1.500 0 0 1 1.500 1.500v16a1.500 1.500 0 0 1-1.500 1.500H6A1.500 1.500 0 0 1 4.500 20V4A1.500 1.500 0 0 1 6 2.500Zm4.500 16.300h3',
 phone:'M8 2.500h8a1.500 1.500 0 0 1 1.500 1.500v16a1.500 1.500 0 0 1-1.500 1.500H8A1.500 1.500 0 0 1 6.500 20V4A1.500 1.500 0 0 1 8 2.500Zm2.700 16h2.600',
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
// The class pad comes from the head of index.html: a tablet.
const pad=document.documentElement.classList.contains('pad')
if(pad)icons.phone=icons.tablet
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))

// ------------------------------------------------------------------ labs
// id, name, category, description, page, picture, search words. This is also the study order.
// Several pages can be chapters of one system, see chapters below.
const systems=[
 ['engine','Engine','Engine','IO-360-M1A: inside, in the aircraft, starting and combustion','engine','IO-360-M1A.webp','lycoming piston camshaft crankshaft cylinder cutaway crankcase connecting rod pushrod rocker tappet valve stroke compression power exhaust firing order alternator'],
 ['compartment','Engine Compartment','Engine','Remove the cowling and trace connected systems','Engine-Compartment','bay.webp','firewall powerplant engine bay shutdown starter alternator mount cowling windmilling cooler exhaust stage check'],
 ['starting','Engine Starting','Engine','Cold, warm and flooded starts, and the spark booster','Starting','starter.webp','slickstart slick start booster retard breaker kickback weak spark hot starter no spark crank priming mixture magneto key'],
 ['induction','Induction & Alternate Air','Engine','Air filter, alternate air and throttle','Induction','','intake bypass alternate air venturi throttle butterfly filter ice'],
 ['fuel','Fuel & Injection','Engine','Tanks, selector, pumps and injection','Fuel','','vent capillary check valve blocked fuel pressure low leak engine pump failure pump mechanical electric fuel flow gascolator drain electric pump boost bypass diaphragm divider nozzle mixture idle water sump selector off'],
 ['ignition','Dual Magnetos','Engine','Magneto internals, P-leads and mag check','Ignition','','spark plugs ignition breaker points capacitor coil rotor distributor key switch grounding p-lead rpm drop retard'],
 ['oil','Oil System','Engine','Pump, cooler, bypass, filter and return','Oil','','leak low oil pressure sender sensor indication stuck lubrication pressure temperature sump screen gallery vernatherm relief valve filter dipstick'],
 ['cooling','Engine Cooling & Exhaust','Engine','Baffles, cylinder fins and exhaust flow','Cooling','cooling.webp','baffle plenum CHT cooling shroud muffler exhaust oil cooler inlet cowling'],
 ['drive','Starter & Combustion','Engine','Starter drive, detonation and preignition','Engine-Lab','','pre-ignition solenoid pinion ring gear knock flame'],
 ['propeller','Propeller & Governor','Propeller','Inspect the MT hub, governor and oil circuit','Propeller-Study','prop.webp','constant speed flyweights hub pilot valve oil pressure speeder spring gear pump piston blade pitch angle rpm lever coarse fine spinner control run-up windmill jam trends'],
 ['electrical','Electrical System','Electrical','Battery, alternator, buses and failures','Electrical','','voltage regulator alternator control field low volts overvoltage belt G1000 PFD MFD failure generator voltage essential bus main bus avionics bus circuit breaker relay master switch emergency battery standby'],
 ['g1000','G1000 Simulator','Avionics','Dual displays and failure scenarios','G1000-Simulator','g1000.webp','Garmin PFD MFD EIS radio transponder XPDR alternator avionics'],
 ['architecture','G1000 Architecture','Avionics','Trace sensor data and inject failures','Architecture','architecture.webp','GIA GRS GDC GEA ADC AHRS magnetometer GPS backup PFD MFD sensors avionics'],
 ['pitot','Pitot-Static System','Avionics','Pressure lines, blockages and instrument faults','Pitot-Static','','ADC altimeter airspeed VSI blockage climb descent standby instruments static port alternate static probe heat drain water trap hose filter breaker PITOT OFF PITOT FAIL'],
 ['aircraft','DA40-180 Airframe','Airframe','Explore the complete aircraft in 3D','180','aircraft.webp','diamond landing gear cockpit canopy wings tail door seats spar ribs undercarriage'],
 ['controls','Flight Controls','Airframe','Ailerons, elevator, rudder, flaps and trim','Flight-Controls','','flap motor actuator micro switch limit switch flap breaker lights primary secondary flaps linkages stick push rod bellcrank cable pedals trim wheel'],
 ['landing','Landing Gear','Airframe','Flex the main legs and inspect the nose fork, wheels and brakes','Landing-Gear','','undercarriage suspension touchdown strut leaf spring shock absorber elastomer shimmy tire tyre fairing caster brakes wheel bearings ATA 32'],
 ['brakes','Brake System','Airframe','Toe brakes, calipers and parking brake','Brakes','','wheel hydraulics pedal master cylinder caliper disc piston parking valve taxi differential'],
 ['cabin','Cabin Heat, Ventilation & CO','Airframe','Explore the air ducts, cabin heat and a muffler leak','Cabin','cabin.webp','carbon monoxide cabin heat exhaust fresh air ventilation defrost heat valve exchanger ram air NACA duct vents roll bar overhead wing inlet airflow 3D'],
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
 starting:{prime:'Prime',relay:'Relay',engage:'Engage',crank:'Crank',boost:'Spark booster',slickstart:'SlickSTART in detail',catch:'First fire',run:'Running',warm:'Warm engine',flooded:'Flooded',nospark:'No spark',nopower:'No power'},
 induction:{system:'Intake',valve:'Alternate air',servo:'Throttle',engine:'Engine',port:'Cylinder'},
 fuel:{aircraft:'Tanks',supply:'Pumps',servo:'Servo',lines:'Divider',port:'Intake',feed:'Pumps and vents in detail'},
 ignition:{engine:'Engine',mag:'Magneto',switch:'P-leads',bore:'Combustion'},
 oil:{system:'Circuit',pump:'Pump',valve:'Bypass',core:'Cooler',engine:'Engine',trouble:'Oil pressure: real or not?'},
 cooling:{whole:'Cooling',inlets:'Inlets',seals:'Baffles',pipes:'Exhaust',muff:'Exchanger',plan:'Diagram'},
 drive:{engine:'Engine',cut:'Cutaway',train:'Valve train',starter:'Starter',mesh:'Pinion',fire:'Combustion'},
 propeller:{system:'Overview',prop:'Propeller',hub:'Hub',root:'Blade root',governor:'Governor',pump:'Oil pump',air:'Airflow',trend:'Trends'},
 electrical:{system:'Buses',panel:'G1000',loads:'Equipment',standby:'Standby',regulator:'Voltage regulator in detail'},
 g1000:{both:'Cockpit',primary:'PFD',multi:'MFD',dials:'Standby instruments',presets:'Flight presets'},
 architecture:{heading:'Heading loss',gps:'GPS loss',airdata:'GPS and air data',eis:'Engine data loss',pfdoff:'PFD dark',mfdoff:'MFD dark',sensor:'One engine value lost',quiz:'What failed?'},
 pitot:{system:'System',probe:'Probe',traps:'Water traps',instruments:'Instruments'},
 aircraft:{exterior:'Exterior',cutaway:'Cutaway',cockpit:'Cockpit',engine:'Engine',gear:'Gear'},
 controls:{aircraft:'Aircraft',path:'Control path',cockpit:'Cockpit',linkage:'Linkage',surface:'Surface',flapdrive:'Flap drive in detail'},
 landing:{overview:'Overview',main:'Main gear',nose:'Nose gear',pack:'Spring pack',wheel:'Wheel',brake:'Disc brake',taxi:'Taxi'},
 brakes:{system:'Circuit',master:'Pedal',disc:'Caliper',taxi:'Taxi',park:'Parking'},
 cabin:{whole:'Cabin',valves:'Heat',vents:'Vents',muff:'Exchanger',plan:'Diagram'},
 aero:{flow:'Airflow',prop:'Left turn',spin:'Stall & spin',ground:'Ground effect',yaw:'Adverse yaw',slip:'Slips',side:'Side stability',cg:'Stability',load:'Load factor',power:'Power & drag'},
 nav:{vor:'VOR',hsi:'HSI',ils:'ILS',gps:'GPS',hold:'Holding',arc:'Arc',track:'Intercept',wind:'Wind',compass:'Compass'}
}
// One system with several pages: address and name of each chapter. The library shows one card, the bar above the
// open page shows the chapters. Views in the third place belong to that chapter, all others of the page to the other one.
const chapters={
 engine:[
  ['engine','Inside the engine'],
  ['drive/fire','Valves & combustion',['train','fire']],
  ['compartment','In the aircraft'],
  ['starting','Starting'],
  ['drive/starter','Starter drive']
 ]
}
const groups=[
 ['Powerplant','Air, fuel, spark and oil become thrust',['engine','induction','fuel','ignition','oil','cooling','propeller']],
 ['Electrical and avionics','Power, sensors and displays',['electrical','g1000','architecture','pitot']],
 ['Airframe','Structure, controls, landing gear, brakes and cabin air',['aircraft','controls','landing','brakes','cabin']],
 ['In flight','Forces and instrument navigation',['aero','nav']]
]
// Which system works with which, and why.
const related={
 compartment:{cooling:'Air for the cylinders and the exhaust',propeller:'Governor and blade mechanism'},
 engine:{fuel:'Fuel for the cylinders',ignition:'The spark',oil:'Lubrication',cooling:'Baffles and exhaust'},
 starting:{fuel:'Priming uses the fuel system',electrical:'Power for the starter'},
 induction:{fuel:'The servo measures this air',engine:'Where the air burns'},
 fuel:{induction:'Airflow sets the fuel flow',starting:'Priming and flooded starts',electrical:'Power for the electric pump'},
 ignition:{'starting/boost':'The booster for the spark during the start','drive/fire':'Detonation and preignition'},
 oil:{propeller:'Engine oil moves the blades',cooling:'Air for the oil cooler'},
 cooling:{oil:'The oil cooler',cabin:'Heat from the muffler',compartment:'The same parts on the engine'},
 drive:{ignition:'Where the spark comes from',electrical:'Power for the starter'},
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
 {id:'engine',name:'Engine',color:'#ff9d76',labs:['engine','induction','ignition','oil','cooling'],
  text:'Four cylinders turn air, fuel and spark into power. Oil lubricates the moving parts and carries heat away.',
  link:{'Rocker cover':'engine',Alternator:'engine',Magnetos:'ignition/mag',Crankcase:'engine','Oil sump':'oil'}},
 {id:'propeller',name:'Propeller',color:'#9dbcff',labs:['propeller'],
  text:'The lever sets RPM. The governor sends engine oil to the hub to change the blade angle and hold that RPM.',
  link:{Blade:'propeller/prop','Hub and spinner':'propeller/hub',Governor:'propeller/governor','RPM lever':'propeller/governor'}},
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
  text:'The two main legs are springs and the nose fork casters freely. Each pair of toe pedals works the brake on its own side.',
  link:{'Toe pedals':'brakes/master','Parking valve':'brakes/park','Disc brake':'brakes/disc','Main leg':'landing/main','Nose gear':'landing/nose'}},
 {id:'cabin',name:'Cabin air',color:'#67d5ff',labs:['cabin'],
  text:'N876BR has a forward inlet on each side. Follow their purple paths to the lower panel vents, or trace the blue supply from the left wing root.',
  stations:{'Heat valve':'heatAir','Wing inlet':'collector','Panel vents':'panelAir','Overhead vents':'roofAir','Cabin exit':'outflow'}}
]
// Positions on the aircraft picture in percent, written by labs/portal/build.mjs --site.
const places=/*map*/{"engine":{"spot":[32.22,50.32],"crop":[32.6,58,3.1],"labels":[["Rocker cover",34.78,56.47,"r"],["Alternator",30.36,57.97,"b"],["Magnetos",35.56,52.94,"t"],["Crankcase",32.35,54,"t"],["Oil sump",33.76,57.61,"b"]],"lines":[]},"propeller":{"spot":[27.72,58.53],"crop":[31,61,2.1],"labels":[["Blade",28.9,45.88,"l"],["Hub and spinner",28.42,57.95,"l"],["Governor",32,55.2,"t"],["RPM lever",39.61,51.16,"r"]],"lines":[["#8fb4ff","M28.66 18.98L28.04 18.81L27.44 18.74L26.87 18.77L26.33 18.89L25.82 19.1L25.36 19.4L24.94 19.78L24.57 20.24L24.26 20.77L24 21.37L23.8 22.02L23.65 22.73L23.57 23.48L23.55 24.26L23.58 25.07L23.68 25.9L23.83 26.75L24.04 27.59L24.3 28.43L24.61 29.26L24.97 30.07L25.37 30.85L25.82 31.59L26.3 32.29L26.81 32.94L27.35 33.53L27.91 34.06L28.49 34.52L29.08 34.91L29.68 35.22L30.28 35.45L30.86 35.59L31.44 35.64L32 35.61L32.53 35.48L33.03 35.26L33.49 34.95L33.91 34.55L34.28 34.07L34.6 33.5L34.86 32.87L35.06 32.16L35.19 31.39L35.25 30.57L35.25 29.71L35.17 28.82L35.03 27.91L34.82 26.98L34.54 26.06L34.21 25.15L33.81 24.26L33.36 23.41L32.86 22.61L32.33 21.86L31.76 21.18L31.16 20.57L30.54 20.04L29.92 19.59L29.29 19.24L28.66 18.98"]]},"fuel":{"spot":[54.11,60.2],"crop":[46,55,1.72],"labels":[["Right tank",33.76,45.33,"t"],["Left tank",53.24,59.56,"r"],["Selector",43.15,49.35,"t"],["Gascolator",39.05,57.96,"b"],["Electric pump",37.04,57.52,"b"],["Fuel servo",32.46,59.58,"b"]],"lines":[["#ffb84d","M48.31 27.92L48.02 27.81L47.74 27.71L47.45 27.6L47.17 27.5L46.64 27.32L46.13 27.2L45.75 26.97L45.6 26.8L45.47 26.61L45.36 26.4L45.25 26.21L45.14 26.03L45.02 25.86L44.76 25.57L44.46 25.3L44.17 25.01L43.92 24.77L43.67 24.59"],["#ffb84d","M42.5 24.59L42.1 24.74L41.84 24.87L41.62 25.12L41.52 25.29L41.42 25.48L41.33 25.67L41.23 25.85L41 26.14L40.73 26.36L40.45 26.55L40.18 26.7L39.9 26.81L39.47 26.95"],["#ffb84d","M38.55 27.27L38.26 27.37L37.89 27.31L37.83 27.07L37.8 26.88"],["#ffb84d","M36.44 28L36.06 27.9L35.79 27.72L35.62 27.52L35.47 27.28L35.35 27.07L35.24 26.84L35.15 26.63L35.05 26.42L34.95 26.25"],["#ffb84d","M35.72 26.52L36.1 26.56L36.19 26.72L36.08 26.91L35.85 27.04L35.59 27.16L35.27 27.29L34.97 27.43L34.68 27.55L34.33 27.65L34.07 27.77L33.81 27.92L33.52 28.06L33.16 28.1"],["#7debd3","M32.33 28.05L32.71 27.99L33.06 27.93L33.37 27.78L33.68 27.59L33.99 27.4L34.14 27.22L34.18 26.97L34.15 26.68L34.12 26.36L34.12 26.19L34.12 26L34.12 25.81L34.11 25.62L34.09 25.44L33.97 25.17L33.76 24.98L33.53 24.83L33.29 24.63L33.11 24.46"],["#7debd3","M32.27 23.98L31.88 23.93L31.54 24.09L31.11 24.32L30.74 24.49L30.4 24.58L30.03 24.57L29.98 24.79L30.03 25.03L30.04 25.24L30.02 25.43L29.94 25.61"],["#7debd3","M32.93 24.22L33.15 24.39L33.12 24.6L33.05 24.87L33.07 25.12L33.24 25.32L33.49 25.49L33.7 25.66L33.85 25.81L34 26.03L34.05 26.2L34.05 26.39L34.03 26.57L34.01 26.75L33.99 26.93L33.97 27.17L34 27.38L34.06 27.57"],["#7debd3","M32.57 23.86L32.17 23.92L31.85 24.06L31.46 24.11L31.24 24.24L31.3 24.47L31.33 24.69L31.31 24.88L31.26 25.06"],["#7debd3","M33.23 24.11L33.62 24.21L33.98 24.39L34.24 24.54L34.47 24.7L34.7 24.89L34.9 25.07L35.07 25.23L35.25 25.45L35.34 25.69L35.34 25.87L35.32 26.06L35.3 26.24L35.28 26.41L35.26 26.65L35.29 26.86L35.35 27.05"]]},"controls":{"spot":[69.45,17.82],"crop":[50,50,1.08],"labels":[["Aileron",79.42,69.44,"t"],["Flap",59.29,57.74,"t"],["Elevator",70.05,12.95,"t"],["Rudder",69.44,21.29,"r"],["Sticks",42.42,52.39,"t"],["Pedals",39.97,56.2,"l"],["Aileron",21.84,30.1,"t"]],"lines":[["#40cff6","M45.04 25.12L73.61 32.07"],["#40cff6","M45.05 25.33L23.59 15.38"],["#ff9b56","M40.31 26.39L51.19 21.7"],["#ff9b56","M51.23 20.52L67.36 13.98"],["#ff9b56","M68.01 13.32L68.84 6.58"],["#ff83af","M39.65 27.31L41.6 27.13L45 26.2L50.26 23.36L55.3 19.77L61.01 17.25L67.01 14.55L69.05 13.62"],["#ff83af","M35.07 25.61L36.96 25.44L41.23 24.87L47.22 22.37L53.52 19.25L59.93 16.96L66.19 14.35L67.81 13.32"]]},"electrical":{"spot":[38.53,55.07],"crop":[46,56,1.3],"labels":[["Alternator",30.36,57.97,"b"],["Battery",33.97,52.64,"t"],["G1000 displays",40.49,49.26,"t"],["Flap motor",46.32,52.42,"t"]],"lines":[["#ffffff","M33.18 25.54L34.07 25.85L35.64 25.33L37.25 24.5"],["#ffffff","M30.23 27.84L32.76 26.65L34.82 25.79L37.07 24.6"],["#ffffff","M38.02 24.96L39.32 26.35L42.08 25.72L46.1 24.17"],["#ffffff","M41.75 25.9L46.25 27.68L60.16 30.67L87.79 37.78"],["#ffffff","M41.75 25.9L39.25 25.17L29.86 20.15L14.08 13.08"]]},"avionics":{"spot":[39.01,44.86],"crop":[51,60,1.42],"labels":[["G1000 displays",40.49,49.26,"r"],["Pitot-static probe",65.19,70.92,"b"]],"lines":[["#ffffff","M65.2 33.66L65.68 33.19L58.46 31.22L45.53 28.34L42.18 26.49L40.51 24.88"],["#ffffff","M65.49 33.49L65.78 32.99L58.84 31.13L45.76 28.26L42.18 26.37L40.18 24.72"]]},"brakes":{"spot":[52.73,66.58],"crop":[44,62,2],"labels":[["Toe pedals",35.47,52.98,"t"],["Parking valve",39.32,55.83,"b"],["Disc brake",53.91,66.96,"r"],["Main leg",50.35,60.22,"r"],["Nose gear",35.39,65.36,"l"]],"lines":[["#ffffff","M36.19 26.18L35.92 25.84L36.35 25.85L38.92 26.8L39.38 27.13L39.64 27.47"],["#ffffff","M39.66 27.98L40 28.08L39.34 27.31L39.35 26.76"],["#ffffff","M39.67 26.64L40.67 26.82L43.06 26.79L47.56 25.77"],["#ffffff","M35.06 25.76L34.78 25.42L35.2 25.43L37.74 26.37L38.19 26.69L38.46 27.03"],["#ffffff","M38.47 27.53L38.82 27.64L38.33 26.85L38.97 26.62"],["#ffffff","M39.3 26.51L39.77 25.6L42.68 24.1"]]},"cabin":{"spot":[44.46,36.04],"crop":[42,49,2.22],"tracks":{"fresh":"#52c5ff","extra":"#b1a2ff","heat":"#ffad64","exit":"#62e4be"},"labels":[["Heat valve",37.21,57.43,"l"],["Wing inlet",46.38,60.24,"b"],["Panel vents",41.8,50.31,"l"],["Overhead vents",44.46,36.04,"t"],["Cabin exit",52.89,41.71,"r"]],"lines":[["#52c5ff","M45.14 29.2L45.56 29.04L45.97 28.88L46.38 28.64","fresh"],["#52c5ff","M46.38 28.64L46.54 28.42L46.55 28.21L46.12 28L45.68 27.77L45.46 27.64L45.24 27.49L45.02 27.33L44.82 27.15L44.62 26.95L44.42 26.75","fresh"],["#52c5ff","M44.42 26.75L44.05 26.62L43.68 26.49","fresh"],["#52c5ff","M43.68 26.49L43.22 26.33L42.76 26.16L42.3 26L41.85 25.84L41.4 25.67L40.95 25.51L40.5 25.35L40.06 25.2L39.62 25.04L39.18 24.88","fresh"],["#52c5ff","M39.18 24.88L38.83 24.76L38.49 24.64","fresh"],["#52c5ff","M43.68 26.49L43.24 26.66L42.79 26.82L42.35 26.92L41.97 26.79L41.87 26.55L41.78 26.31","fresh"],["#52c5ff","M44.42 26.75L44.51 26.56L44.6 26.36L44.69 26.15L44.78 25.93L44.86 25.71L44.94 25.48L45.03 25.25","fresh"],["#52c5ff","M45.03 25.25L44.54 25.43L44.04 25.61L43.54 25.78L43.03 25.92L42.53 26.06L42.01 26.12L41.53 25.84L41.36 25.58L41.22 25.3L41.14 24.98L41.12 24.65L41.17 24.33L41.33 24.09L41.8 23.96","fresh"],["#52c5ff","M45.03 25.25L45.44 25.12L45.84 25.01L46.25 24.85L46.64 24.52L46.8 24.28L46.95 24.01L47.08 23.74L47.2 23.45L47.29 23.16L47.37 22.87L47.39 22.56L47.38 22.25L47.38 21.95","fresh"],["#52c5ff","M47.38 21.95L47.18 21.96","fresh"],["#52c5ff","M47.38 21.95L47.39 21.63L47.39 21.31L47.38 20.99L47.36 20.68L47.32 20.36L47.26 20.06L47.2 19.75L47.13 19.45L47.05 19.16L46.96 18.88L46.85 18.61L46.73 18.34L46.59 18.09L46.43 17.85L46.25 17.63L46.06 17.43L45.85 17.25L45.63 17.08L45.41 16.94L44.96 16.73","fresh"],["#b1a2ff","M39.02 28.64L39.2 28.49L39.39 28.35L39.57 28.2L39.98 27.95","extra"],["#b1a2ff","M40.19 27.83L40.32 27.63L40.44 27.43L40.57 27.2L40.67 26.92L40.75 26.62L40.83 26.32L40.93 26.03L41.09 25.79L41.3 25.62L41.52 25.47","extra"],["#62e4be","M51.18 20.08L51.57 20.05L51.96 20.02L52.35 19.98L52.71 19.92L53.06 19.8L53.38 19.63L53.68 19.43L53.96 19.22L54.23 19.03L54.48 18.87L54.7 18.72L54.92 18.58L55.12 18.44L55.41 18.24L55.7 18.04L55.98 17.85","exit"],["#52c5ff","M39.18 24.88L38.73 25.04L38.28 25.19L37.83 25.28L37.45 25.15L37.35 24.92L37.26 24.68","fresh"],["#52c5ff","M38.49 24.64L38.39 24.38L38.29 24.13L38.2 23.87L38.14 23.6L38.08 23.34L38.02 23.07L37.96 22.8","fresh"],["#52c5ff","M37.96 22.8L37.57 23L37.18 23.2L36.78 23.4L36.38 23.56L35.97 23.72L35.59 23.82L35.38 23.64L35.36 23.45L35.38 23.23L35.44 22.97L35.52 22.69L35.65 22.4L35.85 22.19L36.31 22.06","fresh"],["#52c5ff","M37.96 22.8L38.4 22.69L38.84 22.61L39.27 22.47L39.67 22.16L39.83 21.93L39.96 21.68L40.07 21.41L40.18 21.13L40.28 20.86L40.38 20.58L40.47 20.31L40.54 20.05L40.62 19.78","fresh"],["#52c5ff","M40.62 19.78L40.81 19.92","fresh"],["#52c5ff","M40.62 19.78L40.73 19.51L40.85 19.24L40.97 18.97L41.11 18.72L41.26 18.48L41.42 18.25L41.59 18.03L41.77 17.81L41.95 17.61L42.15 17.42L42.36 17.25L42.56 17.09L42.77 16.95L43.19 16.72L43.61 16.59L44.05 16.54L44.5 16.6","fresh"],["#b1a2ff","M33.06 26.37L33.47 26.11L33.86 25.85L34.23 25.61","extra"],["#b1a2ff","M34.23 25.61L34.51 25.47L34.78 25.33L35.04 25.16L35.27 24.94L35.46 24.69L35.64 24.44L35.84 24.19L36.06 23.98L36.28 23.83L36.51 23.69","extra"],["#62e4be","M47.91 19.09L48.29 19.05L48.66 19.02L49.03 18.99L49.42 18.93L49.84 18.84L50.27 18.71L50.71 18.55L51.16 18.4L51.62 18.28L52.09 18.18L52.57 18.1L53.05 18.04L53.53 17.98L54.01 17.93L54.5 17.89L54.98 17.84L55.46 17.79L55.94 17.74","exit"],["#52c5ff","M44.73 16.63L44.59 16.9L44.46 17.16","fresh"],["#52c5ff","M44.73 16.63L45.01 16.97","fresh"],["#62e4be","M56.17 17.71L56.52 17.61L56.87 17.51L57.22 17.41L57.56 17.32L57.9 17.22L58.24 17.12L58.58 17.03L58.92 16.94L59.25 16.84L59.58 16.75L59.91 16.65L60.24 16.56L60.57 16.46L60.89 16.37L61.21 16.27L61.53 16.17L61.85 16.07L62.17 15.97L62.49 15.86L62.8 15.75L63.12 15.64L63.43 15.53L63.74 15.42L64.05 15.3L64.35 15.18L64.66 15.06L64.96 14.94L65.26 14.82L65.56 14.7L65.86 14.59L66.16 14.47L66.45 14.35L66.75 14.24L67.06 14.13L67.38 14.02L67.69 13.91L67.99 13.8L68.25 13.68L68.33 13.48","exit"],["#52c5ff","M27.44 26.41L27.95 26.21L28.47 26.01L29.06 26.05L29.19 26.31L29.22 26.63L29.31 26.94L29.45 27.18L29.61 27.38","heat"],["#52c5ff","M29.61 27.38L29.86 27.25L30.45 27.19L30.76 27.28L31.03 27.42L31.17 27.6","heat"],["#52c5ff","M29.61 27.38L29.97 27.65L30.43 27.85L30.95 27.96L31.53 28.1L31.83 28.22L32.12 28.36L32.4 28.53L32.68 28.69L32.99 28.78","heat"],["#ffad64","M33.23 28.74L33.4 28.96L33.58 29.2L34.2 29.28L34.77 29.18L34.99 29L35.2 28.76L35.69 28.47L35.93 28.27L36.17 28.07L36.41 27.86L36.65 27.66L36.9 27.49","heat"],["#ffad64","M37.14 27.38L37.21 27.35","heat"],["#ffad64","M37.21 27.35L37.62 27.18L38.03 27","heat"],["#ffad64","M38.03 27L38.02 26.71L38.01 26.42L38 26.13L38 25.84L37.99 25.54L37.98 25.25L37.96 24.95L37.94 24.65L37.91 24.35L37.86 24.04L37.8 23.73L37.73 23.42L37.65 23.12L37.56 22.82L37.48 22.52L37.4 22.22","heat"],["#ffad64","M38.03 27L38.02 27.23L38 27.44","heat"],["#ffad64","M37.72 27.36L38.18 27.18L38.63 27.01L39.07 26.84L39.52 26.67L39.96 26.5L40.4 26.33L40.83 26.16L41.27 26L41.7 25.83L42.12 25.67L42.55 25.5L42.97 25.34L43.39 25.18L43.81 25.02L44.22 24.86","heat"],["#ffad64","M37.4 22.22L37.85 22.32L38.31 22.34L38.48 22.15L38.6 21.89L38.72 21.63","heat"],["#ffad64","M38.72 21.63L38.85 21.35L39 21.08L39.2 20.86L39.42 20.68L39.65 20.52L39.87 20.36L40.1 20.21L40.33 20.06L40.55 19.91L40.78 19.75","heat"],["#ffad64","M37.72 27.36L38.3 27.39L38.88 27.43L39.45 27.4L39.67 27.27L39.74 27.04L39.75 26.79L39.77 26.55","heat"],["#ffad64","M39.77 26.55L39.93 26.29L40.1 26.03L40.29 25.79L40.49 25.58L40.69 25.37","heat"],["#ffad64","M44.43 24.78L44.98 24.77L45.53 24.77L46.02 24.61L46.12 24.39L46.14 24.14L46.17 23.89","heat"],["#ffad64","M46.17 23.89L46.33 23.64L46.49 23.39L46.66 23.17L46.85 22.97L47.03 22.77","heat"],["#ffad64","M37.4 22.22L37.05 22.05L36.74 21.8L36.7 21.54L36.73 21.25L36.75 20.97","heat"],["#ffad64","M36.75 20.97L36.86 20.68L36.98 20.41L37.15 20.19L37.34 20L37.53 19.82L37.72 19.66L37.91 19.5L38.1 19.34L38.3 19.18L38.48 19.01","heat"],["#ffad64","M37.72 27.36L37.63 27.14L37.55 26.93L37.45 26.66L37.38 26.42L37.31 26.14L37.25 25.88L37.18 25.61","heat"],["#ffad64","M37.18 25.61L37.29 25.33L37.41 25.05L37.56 24.81L37.74 24.59L37.91 24.38","heat"],["#ffad64","M44.43 24.78L44.21 24.51L44 24.25L43.9 24.08L43.79 23.85L43.72 23.58L43.66 23.3L43.61 23.03","heat"],["#ffad64","M43.61 23.03L43.7 22.76L43.81 22.51L43.95 22.28L44.11 22.07L44.27 21.87","heat"]]}}/*end*/

const byId=id=>systems.find(s=>s.id===id)
// The system that a page belongs to, its pages, and the systems of the library.
const pageOf=at=>at.split('/')[0]
const whole=s=>byId(Object.keys(chapters).find(id=>chapters[id].some(([at])=>pageOf(at)===s.id))??s.id)
const pagesOf=s=>chapters[s.id]?[...new Set(chapters[s.id].map(([at])=>pageOf(at)))].map(byId):[s]
const entries=systems.filter(s=>whole(s)===s)
// The chapter on screen, or the page itself.
const chapterOf=(s,topic)=>{
 const own=(chapters[whole(s).id]??[]).filter(([at])=>pageOf(at)===s.id)
 return own.find(([,,only])=>only?.includes(topic?.split('/')[0]))??own.find(([,,only])=>!only)
}
// Name of an address such as fuel or drive/fire.
const nameOf=at=>{
 const s=byId(pageOf(at)),w=whole(s),c=chapterOf(s,at.split('/')[1])
 return w===s||!c?s.name:w.name+' · '+c[1]
}
// Every view of a system once, with its address.
const viewsOf=s=>{
 const names=new Set
 return pagesOf(s).flatMap(p=>Object.entries(views[p.id]??{}).map(([k,name])=>[p.id+'/'+k,name])).filter(([,name])=>!names.has(name)&&names.add(name))
}
const html=s=>'systems/'+s.file+'.html'
const art=s=>'<div class="art '+s.id+'"><img loading="lazy" src="images/'+s.img+'" alt=""></div>'
const categories=['All systems','Engine','Propeller','Airframe','Avionics','Electrical','Aerodynamics']
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('da40:'+key))??fallback}catch{return fallback}}
const store=(key,val)=>{try{localStorage.setItem('da40:'+key,JSON.stringify(val))}catch{}}
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const kept=read('saved',[]),opened=read('seen',{})??{}
const canonical=id=>id==='governor'?'propeller':byId(id)?whole(byId(id)).id:id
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
let system=null,tourTimer=0,touring=false,routed=''
const airPaths={fresh:'Wing supply',extra:'Forward NACA pair',heat:'Cabin heat',exit:'Air exit'}
const airLegend=tracks=>'<div class="airLegend" role="group" aria-label="Highlight an airflow path">'+
 Object.entries(airPaths).map(([key,label])=>'<button type="button" aria-pressed="false" style="--flow:'+tracks[key]+'" data-flow="'+key+'">'+label+'</button>').join('')+'</div>'
$('about').addEventListener('click',e=>{
 const button=e.target.closest('[data-flow]')
 if(!button||system!=='cabin')return
 const active=button.getAttribute('aria-pressed')==='false'?button:null
 for(const b of $('about').querySelectorAll('[data-flow]'))b.setAttribute('aria-pressed',String(b===active))
 for(const path of $('runs').children)path.classList.toggle('muted',!!active&&path.dataset.circuit!==active.dataset.flow)
})
const TOUR=5600
function openSystem(id,manual=true){
 const m=map.find(x=>x.id===id),box=$('map'),p=places[id]
 system=m?id:null
 if(manual&&page==='hangar'&&!touring&&(system==='cabin'||routed==='#hangar/cabin')){
  const hash=system==='cabin'?'#hangar/cabin':'#hangar'
  if(location.hash!==hash)history.replaceState(null,'',hash)
  routed=hash
 }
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
 const explorer=m.stations?'<li><a class="airExplore" href="explorer.html#ventilation"><span>'+icon('cube')+'Explore airflow in 3D</span>'+icon('arrow')+'</a></li>':''
 $('about').innerHTML='<div class="eyebrow">'+m.name+'</div><p>'+m.text+'</p>'+
  (p.tracks?airLegend(p.tracks):'')+'<ul>'+explorer+m.labs.map(byId).map(s=>'<li><a href="#lab/'+s.id+'"><span>'+s.name+'</span>'+icon('arrow')+'</a></li>').join('')+'</ul><button class="link" id="whole">'+icon('prev')+'Whole aircraft</button>'
 $('about').classList.toggle('many',m.labs.length>4)
 $('whole').onclick=()=>{openSystem(null);$('rail').querySelector('button').focus({preventScroll:true})}
 $('runs').innerHTML=p.lines.map(([c,d,tag])=>{
  const path='<path d="'+d+'" stroke="'+c+'"'
  if(!tag)return path+'/>'
  const air=path+' data-circuit="'+tag+'"'
  return air+' class="strand"/>'+air+'/>'
 }).join('')
 $('notes').innerHTML=p.labels.map(([t,a,b])=>{
  const href=m.stations?'explorer.html#'+m.stations[t]:'#lab/'+(m.link[t]??m.labs[0])
  return '<a class="note" style="left:'+a+'%;top:'+b+'%" href="'+href+'"><i></i><span>'+t+'</span></a>'
 }).join('')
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
 if(system===map.at(-1).id)openSystem(null)
 setTour(true)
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
openSystem(null,false)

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
const textOf=s=>[...(chapters[s.id]??[]).map(c=>c[1]),...pagesOf(s).flatMap(p=>[p.name,p.category,p.desc,p.tags,...Object.values(views[p.id]??{})])].join(' ').toLowerCase()
const isSeen=s=>pagesOf(s).some(p=>seen[p.id])
function progress(){
 const last=Object.entries(seen).sort((a,b)=>b[1][0]-a[1][0])[0],n=entries.filter(isSeen).length,s=last&&byId(last[0]),v=s&&viewName(s,last[1][1])
 $('resume').hidden=!s
 if(s){
  $('resume').href='#lab/'+s.id+(v?'/'+last[1][1]:'')
  $('resume').innerHTML=icon('clock')+'<span>Continue: <b>'+(v?whole(s):s).name+'</b>'+(v?' · '+v:'')+'</span>'+icon('arrow')
 }
 $('progress').hidden=!n||page!=='hangar'
 $('progress').style.setProperty('--done',n/entries.length)
 $('progress').querySelector('span').textContent=n+' of '+entries.length+' opened'
}
function card(s,found=[]){
 const card=document.createElement('article'),all=viewsOf(s),v=chapters[s.id]??all,named=[...new Set([...v,...all])],full=named.filter(([,name])=>found.length&&hasAll(name.toLowerCase(),found))
 const hit=full.length?full:named.filter(([,name])=>found.some(q=>name.toLowerCase().includes(q)))
 card.className='card'+(isSeen(s)?' seen':'')
 card.style.setProperty('--c',map.find(m=>m.labs.includes(s.id))?.color??'#67d5ff')
 card.innerHTML='<a class="main" href="#lab/'+s.id+'">'+art(s)+'<div class="desc"><h3>'+s.name+(isSeen(s)?'<i title="Opened before">'+icon('check')+'</i>':'')+'</h3><p>'+s.desc+'</p></div></a>'
  +(v.length?'<div class="views'+(hit.length||s.id==='cabin'&&found.length?' hit':'')+'">'+(s.id==='cabin'?'<a class="airCard" href="explorer.html#ventilation">3D airflow</a>':'')+(hit.length?hit:v).slice(0,9).map(([at,name])=>'<a href="#lab/'+at+'">'+name+'</a>').join('')+'</div>':'')+'<button class="icon save"></button>'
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
 const matches=entries.filter(s=>(page!=='saved'||saved.has(s.id))&&(!category||s.category===categories[category])&&hasAll(textOf(s),list))
 // The search finds maneuvers as well.
 const flights=page==='hangar'&&term&&!category?maneuvers.filter(m=>hasAll([m.name,m.group,m.lead,'acs',...m.check.tasks.flat(),...stagesOf('maneuvers/'+m.id).map(([s])=>s.name)].join(' ').toLowerCase(),list)):[]
 $('count').textContent=matches.length+flights.length
 const told=matches.length+(matches.length===1?' system':' systems')+(flights.length?', '+flights.length+(flights.length===1?' maneuver':' maneuvers'):'')
 if($('told').textContent!==told)$('told').textContent=told
 $('cards').innerHTML=''
 const grouped=page==='hangar'&&!term&&!category
 for(const [name,note,ids] of grouped?groups:[['','',matches.map(s=>s.id)]]){
  if(name)$('cards').insertAdjacentHTML('beforeend','<h3 class="group">'+name+'<span>'+note+'</span></h3>')
  for(const id of ids)$('cards').append(card(byId(id),list))
 }
 if(flights.length)$('cards').insertAdjacentHTML('beforeend','<h3 class="group">Maneuvers<span>Steps, numbers and the path in the air</span></h3>'+paths(flights))
 if(!matches.length&&!flights.length){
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
// Shows the open page again, for example after a change of the search field.
const refresh=()=>page==='numbers'?allNumbers():page==='references'?referencePage():page==='oral'?oralPage():library()
$('search').oninput=()=>{
 if(['flight','crosscountry','maneuvers','resources','app'].includes(page)){category=0;location.hash='hangar'}
 else if(page==='oral'&&$('oralHome').hidden)location.hash='oral'
 else {refresh();window.scrollTo(0,0)}
}
// The field gets narrow on small screens.
const small=matchMedia('(max-width: 990px)'),hint=()=>{$('search').placeholder=small.matches?'Search':'Search '+({numbers:'numbers',oral:'questions',references:'references'}[page]??'systems')}
small.onchange=hint
hint()
$('search').onkeydown=e=>{
 if(e.key!=='Enter'||['numbers','references'].includes(page))return
 if(page!=='oral')$('cards').querySelector('.main,.paths a')?.click()
 else if(!$('oralHome').hidden)$('oralAll').querySelector('a')?.click()
}
$('help').onclick=()=>$('guide').showModal()
$('forget').onclick=()=>{
 seen={}
 store('seen',seen)
 flown=new Set
 lastLeg=undefined
 store('flight',{})
 marks={}
 mock=asked=null
 for(const key of ['oral','mock','asked'])store(key,null)
 library()
 if(page==='flight')flightPage()
 if(page==='oral'){
  oralPage()
  if(!$('question').hidden)location.hash='oral'
 }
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
// Every source on screen: the document and the page, with the tag that nobody has compared it with the book yet.
// The tag goes when a person has done so on the page #references. A plain text, for a calculated value, needs none.
const cite=(from,title,text)=>{
 if(typeof from==='string')return from
 const id=title&&refId(...from,title,text),own=id&&compared[id]?.[0]
 return from[0]+(own==='ok'?', '+from[1]+' <span class="sure">'+icon('check')+'compared by you</span>':own==='no'?', '+from[1]+' <span class="unsure">differs from your book</span>':id&&bookSure.has(id)?', '+from[1]:' [UNVERIFIED — check '+from[1]+']')
}
// While a student tests themselves, the text keeps its place under a cover.
const cover=(text,what)=>covered?'<button class="cover" aria-label="Show '+what+'"><span>'+text+'</span></button>':text
const list=(steps,from=0)=>'<ol style="--from:'+from+'">'+steps.map((step,i)=>'<li>'+cover(step,'step '+(from+i+1))+'</li>').join('')+'</ol>'
const table=({head:[corner,...columns],rows})=>'<table><thead><tr><td>'+corner+'</td>'+columns.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'
 +rows.map(([name,...values])=>'<tr><th scope="row">'+name+'</th>'+values.map((v,i)=>'<td>'+cover(v,name+', '+columns[i])+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
// As in the school's procedures, a dashed line ends the memory items. The other steps are read from the checklist.
const block=(kind,[title,from,items,memory],raw=[title,from,items])=>'<section class="facts '+kind+'"><h4>'+title+(memory?' <small>Memory items</small>':'')+'</h4>'+(items.rows
 ?table(items)
 :Array.isArray(items[0])
 ?'<dl>'+items.map(([name,value,s])=>'<div><dt>'+name+'</dt><dd>'+cover(value,name)+'</dd>'+(s?scale(s):'')+'</div>').join('')+'</dl>'
 :memory?list(items.slice(0,memory))+'<hr>'+(items.length>memory?list(items.slice(memory),memory):'')
 :list(items))
 +'<p class="source">'+cite(from,raw[0],factText(raw[2]))+'</p></section>'
function sheet(open){
 const f=current&&facts[current.id]
 open=!!(open&&f)
 $('facts').hidden=!f
 $('facts').setAttribute('aria-expanded',String(open))
 $('sheet').hidden=!open
 if(open)$('sheetBlocks').innerHTML=kinds.map(([kind,name])=>f[kind].length?'<h3 class="'+kind+'">'+name+'</h3>'+f[kind].map(b=>block(kind,b)).join(''):'').join('')+(leg?'':oralLinks(current))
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
 const pick=(id,kind)=>(facts[id]?.[kind]??[]).filter(b=>!shown.has(b)&&(part!=='memory'||b[3])&&hasAll((byId(id).name+' '+whole(byId(id)).name+' '+JSON.stringify(b)).toLowerCase(),term)).map(b=>{shown.add(b);return [kind,b]})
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
   const s=byId(id),all=only.flatMap(([kind])=>pagesOf(s).flatMap(p=>pick(p.id,kind))).map(b=>block(...b))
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
 else if(mv&&page==='maneuvers'){mvText();mvDraw()}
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
const legFrom=where=>Array.isArray(where)?where:[window.trip.doc,where],legSource=(where,l)=>'<p class="source">'+cite(legFrom(where),l?.title,l?.why)+'</p>'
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
  return '<article id="phase-'+p.id+'"><div class="phase"><h3 tabindex="-1"><small>'+(i+1)+'</small>'+p.name+'</h3><p>'+(n?n+' of ':'')+own.length+' steps'+(n?' seen':'')+'</p>'+legSource(p.pages)+(maneuvers.some(m=>m.id===p.path)?'<a class="link" href="#maneuvers/'+p.path+'">Fly it: '+maneuvers.find(m=>m.id===p.path).name+icon('arrow')+'</a>':p.id==='walk'?'<a class="link" href="explorer.html#round">Walk round the 3D aircraft'+icon('arrow')+'</a>':'')+'</div><ol>'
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
// The panel beside the lab: the steps of this phase, with the open one in full. After an oral question, that question.
function legPanel(){
 const box=$('leg'),kept=box.contains(document.activeElement)&&document.activeElement.id
 box.hidden=!leg
 $('viewer').classList.toggle('flying',!!leg)
 for(const id of ['prev','next'])$(id).hidden=!!leg
 signs()
 box.setAttribute('aria-label',leg?.q?'Oral question':'Step of the flight')
 const to=leg?.q?'oral':leg?'flight':returnPage
 $('return').innerHTML=icon({hangar:'hangar',saved:'save',flight:'flight',maneuvers:'flight',crosscountry:'flight',references:'clip',oral:'oral',numbers:'clip',resources:'book'}[to])+'<span>'+to[0].toUpperCase()+to.slice(1)+'</span>'
 $('return').title=leg?.q?'Back to the question':leg?'Back to all steps':to==='hangar'?'Back to the library':'Back to the page '+to[0].toUpperCase()+to.slice(1)
 $('return').setAttribute('aria-label',$('return').title)
 document.title=(leg?.q?leg.q.title+' · ':leg?leg.p.name+' '+leg.n+' · ':'')+current.name+' · DA40 Systems Lab'
 if(!leg){box.innerHTML='';return}
 if(leg.q)box.innerHTML=askPanel(leg)
 else{
 const i=legs.indexOf(leg),own=legs.filter(l=>l.p===leg.p),back=legs[i-1],on=legs[i+1],next=!on?'Finish':on.p===leg.p?'Next step':'Next: '+on.p.name
 box.innerHTML='<div class="where"><strong>'+leg.p.name+'</strong><span>'+leg.n+' of '+own.length+'</span><button id="legMore">Why?'+icon('chevron')+'</button></div><ol>'
  +own.map(l=>'<li'+(l===leg?' class="now"':flown.has(l.key)?' class="done"':'')+'><a href="#'+legHash(l)+'"'+(l===leg?' aria-current="step"':'')+'>'+badge(l)+'<span>'+l.title+'</span></a>'
   +(l===leg?'<div class="text"><p class="why">'+l.why+'</p><p class="task"><b>Try it</b>'+l.task+'</p>'+legSource(l.where,l)+'</div>':'')+'</li>').join('')+'</ol><div class="go">'
  +(back?'<a class="btn" id="legBack" href="#'+legHash(back)+'" title="Previous step ( [ )" aria-label="Previous step">'+icon('prev')+'<span>Back</span></a>':'')
  +'<a class="btn primary" id="legNext" href="#'+(on?legHash(on):'flight')+'" title="'+next+' ( ] )" aria-label="'+next+'"><span>'+next+'</span><span class="short">'+(on?'Next':next)+'</span>'+icon('next')+'</a></div>'
 $('legSaid').textContent=leg.p.name+', step '+leg.n+' of '+own.length+': '+leg.title
 }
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

// ------------------------------------------------------------------ oral practice
// oral.js holds the questions. One unfolds part by part: situation, question, points to tick, reason, lab view, next part.
// A part that names a lab or a view that does not exist keeps its answer and loses the link to the lab.
const asks=(window.oral??[]).filter(q=>byId(q.about)&&q.parts?.length).map(q=>{
 const parts=q.parts.map(p=>{
  const [id,view]=p.see?.[0].split('/')??[],s=byId(id)
  return {...p,s:s&&validTopic(s,view)?s:null,view,task:p.see?.[1].replace(/\*([^*]+)\*/g,'<strong>$1</strong>')}
 })
 return {...q,parts,total:parts.reduce((n,p)=>n+p.points.length,0),
  text:[q.title,q.kind,byId(q.about).name,whole(byId(q.about)).name,...parts.flatMap(p=>[p.now,p.ask,...p.points,p.why,p.care])].join(' ').toLowerCase()}
})
document.querySelector('[data-page=oral]').hidden=!asks.length
const askOf=id=>asks.find(q=>q.id===id)
const oralKinds=[['all','All'],['scenario','Scenarios'],['explain','Explain'],['often','Often asked'],['review','To review']]
let asking='all'
// marks: question → [points said, points in all]. If a question has changed since, its mark no longer counts.
const validMarks=all=>Object.fromEntries(Object.entries(all??{}).filter(([id,m])=>askOf(id)?.total===m?.[1]&&m[0]>=0&&m[0]<=m[1]))
let marks=validMarks(read('oral',{}))
// mock: the questions of the mock oral, the place in it and the marks so far. After the last question it shows the result.
let mock=read('mock',null)
mock=Array.isArray(mock?.list)&&mock.list.length&&mock.list.every(askOf)&&Number.isInteger(mock.i)&&mock.i>=0&&mock.i<=mock.list.length?{...mock,got:validMarks(mock.got)}:null
// asked: the open question. Its parts stand for the unfolded ones: null before the answer shows, then the ticked points.
let asked=read('asked',null)
if(!(askOf(asked?.id)&&Array.isArray(asked.parts)&&asked.parts.length&&asked.parts.length<=askOf(asked.id).parts.length
 &&asked.parts.every((said,i,all)=>said===null?i===all.length-1:Array.isArray(said)&&said.every(n=>askOf(asked.id).parts[i].points[n]))))asked=null
const answered=()=>asked.parts.length===askOf(asked.id).parts.length&&asked.parts.at(-1)!==null
const inMock=q=>!!mock&&mock.list[mock.i]===q.id
// Fewer than three quarters of the points: worth another try.
const weak=m=>m[0]<m[1]*.75
const markOf=m=>!m?'':'<em'+(weak(m)?'':' class="good"')+' title="You said '+m[0]+' of '+m[1]+' points">'+(weak(m)?'':icon('check'))+m[0]+'/'+m[1]+'</em>'
const oralSource=p=>'<p class="source">'+cite(p.from,p.ask,stepsText(p.points))+'</p>'
// The examiner speaks. Without a voice in the browser there is no button.
const voice=window.SpeechSynthesisUtterance?window.speechSynthesis:null
function speak(text){
 const u=new SpeechSynthesisUtterance(text)
 u.lang='en-US'
 u.rate=.94
 voice.cancel()
 voice.speak(u)
}
const inPart=q=>asking==='all'||(asking==='often'?q.often:asking==='review'?marks[q.id]&&weak(marks[q.id]):q.kind===asking)
function askCard(q){
 const s=byId(q.about),m=map.find(x=>x.labs.includes(whole(s).id)),first=q.parts[0]
 return '<a href="#oral/'+q.id+'" style="--c:'+(m?.color??'#67d5ff')+'"><i>'+icon(m?.id??'cube')+'</i><strong>'+q.title+'</strong>'+markOf(marks[q.id])+'<span>'+(first.now??first.ask)+'</span><small>'+whole(s).name+(q.often?' <b>Often asked</b>':'')+'</small></a>'
}
function oralPage(){
 const term=words($('search').value),list=asks.filter(q=>inPart(q)&&hasAll(q.text,term)),n=Object.keys(marks).length,again=asks.filter(q=>marks[q.id]&&weak(marks[q.id])).length
 const done=mock&&mock.i===mock.list.length
 $('mock').innerHTML=icon('oral')+(mock&&!done?'Continue the mock oral: question '+(mock.i+1)+' of '+mock.list.length:done?'Start a new mock oral':'Start a mock oral')
 $('mockNew').hidden=!mock||done
 $('oralDone').textContent=n?n+' of '+asks.length+' questions answered'+(again?', '+again+' to review':''):asks.length+' questions, '+asks.filter(q=>q.kind==='scenario').length+' of them scenarios'
 $('mockResult').hidden=!done
 if(done){
  const all=mock.list.map(id=>[askOf(id),mock.got[id]??[0,askOf(id).total]]),sum=i=>all.reduce((n,[,m])=>n+m[i],0)
  $('mockResult').innerHTML='<h3 tabindex="-1">Your mock oral: '+sum(0)+' of '+sum(1)+' points</h3><ol>'+all.map(([q,m])=>'<li><a href="#oral/'+q.id+'"><span>'+q.title+'</span>'+markOf(m)+'</a></li>').join('')+'</ol>'
 }
 $('oralParts').innerHTML=oralKinds.map(([id,name])=>'<button data-part="'+id+'" aria-pressed="'+(asking===id)+'">'+name+'</button>').join('')
 const on=$('oralParts').querySelector('[aria-pressed=true]')
 $('oralParts').scrollLeft=on.offsetLeft-$('oralParts').offsetLeft-16
 $('oralAll').innerHTML=[['scenario','Scenarios','A situation unfolds step by step'],['explain','Explain','How a system works, and why']].map(([kind,name,note])=>{
  const own=list.filter(q=>q.kind===kind)
  return own.length?'<h3 class="group">'+name+'<span>'+note+'</span></h3><div class="asks">'+own.map(askCard).join('')+'</div>':''
 }).join('')||'<div class="empty"><h3>'+(asking==='review'&&!term.length?'Nothing to review':'No matching question')+'</h3>'+(asking==='review'&&!term.length?'Questions where you said fewer than three quarters of the points appear here.':'Try a different word.')+'</div>'
}
$('oralParts').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 asking=b.dataset.part
 oralPage()
 $('oralParts').querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
// Eight questions as an examiner would mix them. New and weak ones come first, each from another system as long as there is one.
function newMock(){
 const rank=q=>Math.random()+(marks[q.id]?marks[q.id][0]/marks[q.id][1]:0)-(q.often?.25:0)
 const draw=(kind,n,used)=>{
  const pool=asks.filter(q=>q.kind===kind).map(q=>[rank(q),q]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),out=[]
  while(out.length<n&&pool.length){
   const q=pool.splice(Math.max(0,pool.findIndex(q=>!used.has(q.about))),1)[0]
   used.add(q.about)
   out.push(q.id)
  }
  return out
 }
 const used=new Set,stories=draw('scenario',3,used),talks=draw('explain',5,used)
 mock={list:[...talks.slice(0,2),...stories.slice(0,1),...talks.slice(2,3),...stories.slice(1,2),...talks.slice(3),...stories.slice(2)],i:0,got:{}}
 asked=null
 store('mock',mock)
}
$('mock').onclick=()=>{
 if(!mock||mock.i===mock.list.length)newMock()
 location.hash='oral/'+mock.list[mock.i]
}
$('mockNew').onclick=()=>{newMock();location.hash='oral/'+mock.list[0]}
function keepAnswer(){
 store('asked',asked)
 if(!answered())return
 const q=askOf(asked.id)
 marks[q.id]=[asked.parts.reduce((n,said)=>n+said.length,0),q.total]
 store('oral',marks)
}
// The next question of the same list that is new or weak. When all are answered well, simply the next one.
function following(q){
 const own=asks.filter(x=>x===q||inPart(x)),i=own.indexOf(q),order=[...own.slice(i+1),...own.slice(0,i)]
 return order.find(x=>!marks[x.id]||weak(marks[x.id]))??order[0]??asks[(asks.indexOf(q)+1)%asks.length]
}
function result(q){
 const m=marks[q.id]
 return m[0]===m[1]?'You said all '+m[1]+' points.':'You said '+m[0]+' of '+m[1]+' points.'+(weak(m)?' The question stays under To review.':'')
}
function askPart(q,i,said){
 const p=q.parts[i],at=p.s&&p.s.id+'/'+p.view
 return '<article data-part="'+i+'">'
  +(p.now?'<p class="now"><b>'+(i?'Then':'Situation')+'</b>'+p.now+'</p>':'')
  +'<h3 tabindex="-1">'+p.ask+'</h3>'
  +(said?'<fieldset><legend>Which of these did you say?</legend>'+p.points.map((text,n)=>'<label><input type="checkbox" data-n="'+n+'"'+(said.includes(n)?' checked':'')+'><span>'+text+'</span></label>').join('')+'<button class="link" data-act="all">I said all of it</button></fieldset>'
   +(p.why?'<p class="why"><b>Why</b>'+p.why+'</p>':'')+(p.care?'<p class="care"><b>Careful</b>'+p.care+'</p>':'')
   +(at?'<a class="see" href="#oral/'+q.id+'/'+(i+1)+'">'+art(p.s)+'<span><b>See it in the lab</b><strong>'+p.s.name+' · '+viewName(p.s,p.view)+'</strong><small>'+p.task+'</small></span>'+icon('arrow')+'</a>':'')
   +oralSource(p)
  :'<div class="tasks"><button class="btn primary" data-act="show">Show the points</button>'+(voice?'<button class="btn" data-act="speak">'+icon('speak')+'Read aloud</button>':'')+'<span>Say your answer aloud first.</span></div>')+'</article>'
}
function questionPage(){
 const q=askOf(asked.id),test=inMock(q),n=asked.parts.length,all=q.parts.length,next=!answered()?null:test?(mock.i+1<mock.list.length?'Next question':'See the result'):'Next question'
 $('question').innerHTML='<div class="way">'+(test
   ?'<strong>Mock oral</strong><span>Question '+(mock.i+1)+' of '+mock.list.length+'</span><i style="--done:'+mock.i/mock.list.length+'"></i><a href="#oral">Pause</a>'
   :'<a href="#oral">'+icon('prev')+'All questions</a>')+'</div>'
  +'<div class="eyebrow">'+(q.kind==='scenario'?'Scenario':'Explain')+' · '+whole(byId(q.about)).name+(all>1?' <span>· '+n+' of '+all+'</span>':'')+'</div><h2 tabindex="-1">'+q.title+'</h2>'
  +asked.parts.map((said,i)=>askPart(q,i,said)).join('')
  +(next?'<div class="result"><p role="status">'+result(q)+'</p><div class="tasks"><button class="btn primary" data-act="next">'+next+icon('arrow')+'</button>'+(test?'':'<button class="btn" data-act="again">Ask me again</button>')+'</div></div>'
   :asked.parts.at(-1)?'<button class="btn primary" data-act="more">'+(q.kind==='scenario'?'What happens next':'Follow-up question')+icon('next')+'</button>':'')
}
$('question').onclick=e=>{
 const act=e.target.closest('[data-act]')?.dataset.act,q=askOf(asked?.id),glide={behavior:calm.matches?'auto':'smooth'}
 if(!act||!q)return
 const i=e.target.closest('article')?.dataset.part,said=()=>$('question').querySelector('article:last-of-type')
 if(act==='speak')speak([q.parts[i].now,q.parts[i].ask].filter(Boolean).join(' '))
 if(act==='show'){
  voice?.cancel()
  asked.parts[i]=[]
  keepAnswer()
  questionPage()
  said().querySelector('input').focus({preventScroll:true})
  said().querySelector('fieldset').scrollIntoView({block:'nearest',...glide})
 }
 if(act==='all'){
  const boxes=[...e.target.closest('fieldset').querySelectorAll('input')]
  for(const b of boxes)b.checked=true
  boxes[0].dispatchEvent(new Event('change',{bubbles:true}))
 }
 if(act==='more'){
  asked.parts.push(null)
  keepAnswer()
  questionPage()
  said().querySelector('h3').focus({preventScroll:true})
  said().scrollIntoView({block:'start',...glide})
 }
 if(act==='again'){
  asked={id:q.id,parts:[null]}
  keepAnswer()
  openOral(q,q,true)
 }
 if(act==='next'){
  if(!inMock(q)){location.hash='oral/'+following(q).id;return}
  mock.got[q.id]=marks[q.id]
  mock.i++
  store('mock',mock)
  location.hash=mock.i===mock.list.length?'oral':'oral/'+mock.list[mock.i]
 }
}
$('question').onchange=e=>{
 const box=e.target.closest('article')
 if(!box)return
 asked.parts[box.dataset.part]=[...box.querySelectorAll('input:checked')].map(b=>+b.dataset.n)
 keepAnswer()
 if(answered())$('question').querySelector('.result p').textContent=result(askOf(asked.id))
}
// The page with all questions, or one question. from: the question whose lab view was open.
// An answered question starts again from its first part, except on the way back from the lab and in the mock oral.
let lastAsk=null
function openOral(q,from,focus){
 const old=lastAsk
 lastAsk=q??null
 $('oralHome').hidden=!!q
 $('question').hidden=!q
 if(!q){
  oralPage()
  const card=old&&$('oralAll').querySelector('a[href="#oral/'+old.id+'"]'),ended=old&&mock&&mock.i===mock.list.length&&mock.list.at(-1)===old.id
  window.scrollTo(0,0)
  if(ended)$('mockResult').querySelector('h3').focus({preventScroll:true})
  else if(card){card.scrollIntoView({block:'center'});card.focus({preventScroll:true})}
  else if(focus)$('oralTitle').focus({preventScroll:true})
  return
 }
 if(asked?.id!==q.id||from!==q&&answered()&&!inMock(q))asked={id:q.id,parts:[null]}
 store('asked',asked)
 document.title=q.title+' · Oral · DA40 Systems Lab'
 questionPage()
 window.scrollTo(0,0)
 const back=from===q&&backTo!==null&&$('question').querySelector('[data-part="'+backTo+'"] .see')
 backTo=null
 if(back){back.scrollIntoView({block:'center'});back.focus({preventScroll:true})}
 else if(focus||old!==q)$('question').querySelector('h2').focus({preventScroll:true})
}
// The lab view of one answer. The panel beside the lab keeps the question on screen.
let backTo=null
function openAnswer(q,i){
 const p=q.parts[i]
 if(asked?.id!==q.id)asked={id:q.id,parts:[null]}
 leg={q,i,s:p.s,view:p.view}
 backTo=i
 held=p.view
 show(p.s,p.view)
}
function askPanel({q,i}){
 const p=q.parts[i],said=asked?.id===q.id&&asked.parts[i]
 $('legSaid').textContent='Oral question: '+p.ask
 return '<div class="where"><strong>'+q.title+'</strong><span>'+(q.parts.length>1?i+1+' of '+q.parts.length:'')+'</span><button id="legMore">Points'+icon('chevron')+'</button></div><ol><li class="now"><a href="#oral/'+q.id+'"><span>'+p.ask+'</span></a><div class="text">'
  +'<p class="task"><b>Try it</b>'+p.task+'</p>'+(said?'<ul class="why">'+p.points.map((text,n)=>'<li'+(said.includes(n)?' class="said"':'')+'>'+text+'</li>').join('')+'</ul>':'')+oralSource(p)
  +'</div></li></ol><div class="go"><a class="btn primary back" id="legNext" href="#oral/'+q.id+'" title="Back to the question ( [ )">'+icon('prev')+'<span>Back to the question</span><span class="short">Question</span></a></div>'
}
// Beside a lab, the panel Numbers ends with the questions about it.
function oralLinks(s){
 const own=asks.filter(q=>q.about===s.id||q.parts.some(p=>p.s===s)).sort((a,b)=>(b.about===s.id)-(a.about===s.id)).slice(0,6)
 return own.length?'<h3>Oral questions</h3><ul class="oral">'+own.map(q=>'<li><a href="#oral/'+q.id+'"><span>'+q.title+'</span>'+markOf(marks[q.id])+icon('arrow')+'</a></li>').join('')+'</ul>':''
}

// ------------------------------------------------------------------ maneuvers
// maneuvers.js holds the steps, the numbers and the path of each maneuver. fly() turns a path into one list of moments:
// turn radius from bank and speed, crab angle and groundspeed from the wind, bank from how fast the heading changes.
const maneuvers=(window.maneuvers??[]).filter(m=>m.steps?.length&&m.path?.length)
const KNOT=1.68781,GRAVITY=32.174,RAD=Math.PI/180
const masses=Object.values(facts).flatMap(f=>f.limits).find(b=>b[0]==='Speeds in KIAS for your mass')?.[2]
const massRow=(name,i)=>masses?.rows.find(r=>r[0]===name)?.[i+1]
let mass=read('mass',3)
if(!Number.isInteger(mass)||!masses?.head[mass+1])mass=3
const speedsFor=i=>({climb:massRow('Climb, flaps T/O',i)??67,cruise:massRow('Climb, flaps UP',i)??76,approach:massRow('Approach, flaps LDG',i)??73})
const withSpeeds=(x,v)=>JSON.parse(JSON.stringify(x).replace(/\{(climb|cruise|approach)\}/g,(_,k)=>v[k]))
const QUICK={pitch:3,map:2.5,rpm:3,flaps:3.5,lean:3,yaw:3,align:5}
function fly(m,speed,kt=m.wind?.kt??0){
 const val=(k,v)=>k==='kias'&&typeof v==='string'?speed[v]:v,all=[]
 let now={alt:0,kias:0,map:0,rpm:0,flaps:0,pitch:0,lean:0,yaw:0,align:0,horn:0},x=m.start.x,y=m.start.y,dir=(m.start.dir??0)*RAD,t=0,hdg
 for(const k in now)if(k in m.start)now[k]=val(k,m.start[k])
 const wind=[-Math.sin((m.wind?.from??0)*RAD)*kt*KNOT,-Math.cos((m.wind?.from??0)*RAD)*kt*KNOT]
 const after=(s,to)=>Object.fromEntries(Object.keys(s).map(k=>[k,k in to?val(k,to[k]):s[k]]))
 const radius=(move,a,b)=>move.r??((a.kias+b.kias)/2*KNOT)**2/(GRAVITY*Math.tan(move.bank*RAD))
 const moment=s=>{
  // The track is given by the path. The wind sets how far the nose points beside it, and the speed over the ground.
  const air=Math.max(s.kias,8)*KNOT,flying=s.alt>1,cross=flying?wind[0]*Math.cos(dir)-wind[1]*Math.sin(dir):0,along=flying?wind[0]*Math.sin(dir)+wind[1]*Math.cos(dir):0
  const crab=Math.asin(Math.max(-.7,Math.min(.7,-cross/air)))*(1-s.align)
  return {...s,t,x,y,track:dir,crab,hdg:dir+crab+s.yaw*RAD,gs:air*Math.cos(crab)+along}
 }
 m.path.forEach(([step,move,to],i)=>{
  const end=after(now,to),begin=now,mean=(begin.kias+end.kias)/2*KNOT,next=m.path[i+1]
  const push=(u,sec)=>{
   const s={step}
   for(const k in begin){
    const quick=QUICK[k]&&!(k==='pitch'&&to.slow)?Math.min(1,sec/QUICK[k]):u
    s[k]=k==='horn'?end.horn:k==='kias'?Math.sqrt(begin.kias**2+(end.kias**2-begin.kias**2)*u):begin[k]+(end[k]-begin[k])*(QUICK[k]?quick*quick*(3-2*quick):u)
   }
   all.push(moment(s))
   return all.at(-1)
  }
  if(!all.length)push(0,0)
  const t0=t
  if(move.wait){for(let n=1;n<=move.wait*4;n++){t+=.25;push(n/move.wait/4,t-t0)}now=end;return}
  const turn=(move.turn??0)*RAD,r=turn&&radius(move,begin,end),ahead=[Math.sin(dir),Math.cos(dir)]
  let length=typeof move==='number'?move*mean:move.ft??Math.abs(turn)*r
  if(move.to||move.reach){
   const [axis,goal]=move.to??move.reach,i=axis==='x'?0:1
   length=(goal-[x,y][i])/ahead[i]
   if(move.reach)length-=radius(next[1],end,after(end,next[2]))*Math.abs(Math.sin(next[1].turn*RAD))
  }
  length=Math.max(length,1)
  const n=Math.max(4,Math.ceil(length/45)),ds=length/n
  for(let k=1;k<=n;k++){
   if(turn)dir+=turn/n/2
   x+=Math.sin(dir)*ds
   y+=Math.cos(dir)*ds
   if(turn)dir+=turn/n/2
   t+=ds/Math.max(all.at(-1).gs,12)
   push(k/n,t-t0)
  }
  now=end
 })
 // Bank from the change of heading, then everything a little smoother, as with a real aircraft.
 const smooth=(key,span)=>{
  const old=all.map(s=>s[key])
  let a=0,b=0,sum=0
  all.forEach((s,i)=>{
   while(b<all.length&&all[b].t<=s.t+span)sum+=old[b++]
   while(all[a].t<s.t-span)sum-=old[a++]
   s[key]=sum/(b-a)
  })
 }
 smooth('hdg',.8)
 all.forEach((s,i)=>{
  const a=all[Math.max(0,i-1)],b=all[Math.min(all.length-1,i+1)],rate=(b.hdg-b.yaw*RAD-a.hdg+a.yaw*RAD)/Math.max(b.t-a.t,.01)
  s.bank=s.alt<2?0:Math.atan(Math.max(s.kias,8)*KNOT*rate/GRAVITY)/RAD
 })
 smooth('bank',1.7)
 smooth('alt',1.2)
 smooth('pitch',.6)
 all.forEach(s=>{s.bank+=s.lean})
 const steps=m.steps.map((_,i)=>all.find(s=>s.step===i)?.t??0)
 return {all,steps,time:all.at(-1).t,reach:['x','y','alt'].map(k=>[Math.min(...all.map(s=>s[k])),Math.max(...all.map(s=>s[k]))])}
}
// The moment at the time t, between two entries of the list.
function momentAt({all},t){
 let a=0,b=all.length-1
 while(b-a>1){const i=a+b>>1;if(all[i].t<=t)a=i;else b=i}
 const p=all[a],q=all[b],u=Math.max(0,Math.min(1,(t-p.t)/Math.max(q.t-p.t,1e-6))),s={}
 for(const k in p)s[k]=p[k]+(q[k]-p[k])*u
 s.step=u>=1?q.step:p.step
 s.horn=p.horn
 return s
}
// The aircraft in the drawing, in metres: x to the right wing, y to the nose, z up. Faces with four or more corners.
const plane=(()=>{
 const points=[],faces=[],add=(list,color,part='')=>{faces.push([list.map(p=>points.push(p)-1),color,part])}
 const ring=([y,w,top,low])=>[[0,top],[.72,.72*top+.28*low],[1,(top+low)/2],[.72,.24*top+.76*low],[0,low],[-.72,.24*top+.76*low],[-1,(top+low)/2],[-.72,.72*top+.28*low]].map(([x,z])=>[x*w,y,z])
 const body=[[2.3,.05,.03,-.07],[2.05,.17,.15,-.18],[1.85,.43,.25,-.38],[1,.53,.4,-.52],[.45,.57,.47,-.56],[-.35,.58,1,-.58],[-1.2,.5,.93,-.52],[-2.2,.29,.52,-.27],[-3.6,.13,.31,-.02],[-5,.06,.24,.1]].map(ring)
 body.slice(1).forEach((r,i)=>r.forEach((p,k)=>{
  const n=(k+1)%8,upper=k===0||k===7
  add([body[i][k],body[i][n],r[n],p],i<1?[150,163,176]:upper&&i>=4&&i<=6||(k===1||k===6)&&i===5?[38,62,84]:[236,241,246])
 }))
 for(const s of [1,-1]){
  const at=(x,y,z)=>[s*x,y,z+(x-.4)*.09]
  const lead=x=>.34-.05*x,chord=x=>1.42-.093*x
  const strip=(a,b,part)=>{
   const end=part?.72:1,ridge=.3,p=(x,c,z)=>at(x,lead(x)-chord(x)*c,-.42+z)
   add([p(a,0,0),p(b,0,0),p(b,ridge,.1),p(a,ridge,.1)],[240,244,248])
   add([p(a,ridge,.1),p(b,ridge,.1),p(b,end,part?.045:0),p(a,end,part?.045:0)],[228,234,241])
   add([p(a,0,0),p(b,0,0),p(b,end,0),p(a,end,0)],[196,206,217])
   if(part)add([p(a,.72,.045),p(b,.72,.045),p(b,1,0),p(a,1,0)],[203,214,226],'flap')
  }
  strip(.4,3.1,'flap')
  strip(3.1,5.5)
  add([at(5.5,.07,-.42),at(5.5,-.84,-.42),[s*5.95,-.86,.52],[s*5.9,-.5,.52]],[103,213,255])
  add([[0,-4.72,1.36],[s*1.64,-4.86,1.36],[s*1.64,-5.42,1.36],[0,-5.56,1.36]],[233,239,245])
  add([[s*.3,-.3,-.5],[s*.3,-.48,-.5],[s*1.45,-.45,-1.2],[s*1.45,-.33,-1.2]],[170,182,194])
  const wheel=(x,y,z,r)=>{for(const o of [-.07,.07])add([0,1,2,3,4,5,6,7].map(i=>[x+o,y+r*Math.cos(i*Math.PI/4),z+r*Math.sin(i*Math.PI/4)]),[44,54,64])}
  wheel(s*1.5,-.39,-1.22,.23)
  if(s>0){add([[-.05,1.35,-.45],[.05,1.35,-.45],[.05,1.72,-1.1],[-.05,1.72,-1.1]],[170,182,194]);wheel(0,1.72,-1.24,.2)}
 }
 add([[0,-3.9,.27],[0,-4.72,1.36],[0,-5.56,1.36],[0,-5.05,.1]],[222,230,238])
 add([[0,-5.05,.1],[0,-5.56,1.36],[0,-5.28,1.36],[0,-4.8,.1]],[103,213,255])
 add([...Array(12)].map((_,i)=>[.9*Math.cos(i*Math.PI/6),2.12,.9*Math.sin(i*Math.PI/6)-.01]),[190,214,232],'disc')
 return {points,faces}
})()
// Camera: turn and tilt around the middle of the path, or around the aircraft.
const CAMERAS={path:{name:'Path',turn:-32,tilt:30},above:{name:'From above',turn:0,tilt:89},follow:{name:'Follow',turn:-38,tilt:6}}
const cameraFor=m=>({...CAMERAS[m.view??'path'],id:m.view??'path'})
// Heights are drawn larger when the path is flat. The note below the drawing says how much.
const stretchOf=(m,run)=>{
 const [[x0,x1],[y0,y1],[,z1]]=run.reach,wide=Math.hypot(x1-x0,y1-y0),high=Math.max(z1-(m.floor??0),150)
 return Math.max(1,Math.min(6,Math.round(wide*.19/high)))
}
function lens(m,run,cam,w,h,s,pad=.1){
 const floor=m.floor??0,follow=cam.id==='follow',tall=follow?1:stretchOf(m,run),turn=cam.turn*RAD+(follow?s.hdg:0),tilt=cam.tilt*RAD
 const [cs,sn,ct,st]=[Math.cos(turn),Math.sin(turn),Math.cos(tilt),Math.sin(tilt)]
 const c=follow?[s.x,s.y,s.alt+4]:run.reach.map(([a,b],i)=>i===2?(floor+b)/2:(a+b)/2),size=follow?50:Math.hypot(run.reach[0][1]-run.reach[0][0],run.reach[1][1]-run.reach[1][0])
 const far=follow?160:size*2.4
 let k=follow?Math.min(w/78,h/50):1,ox=w/2,oy=follow?h*.56:h/2
 // e: a part of the aircraft beside its position, in feet and not stretched.
 const at=(x,y,z,e)=>{
  const dx=x-c[0]+(e?e[0]:0),dy=y-c[1]+(e?e[1]:0),dz=(z-c[2])*tall+(e?e[2]:0),b=dx*sn+dy*cs,depth=b*ct-dz*st,f=far/Math.max(far+depth,far*.02)
  return [ox+(dx*cs-dy*sn)*k*f,oy-(b*st+dz*ct)*k*f,depth,depth>-far*.97]
 }
 if(!follow){
  const box=[1e9,-1e9,1e9,-1e9],see=p=>{box[0]=Math.min(box[0],p[0]);box[1]=Math.max(box[1],p[0]);box[2]=Math.min(box[2],p[1]);box[3]=Math.max(box[3],p[1])}
  ox=oy=0
  for(let i=0;i<run.all.length;i+=3){const s=run.all[i];see(at(s.x,s.y,s.alt));see(at(s.x,s.y,floor))}
  k=Math.min(w*(1-2*pad)/(box[1]-box[0]),h*(1-2.4*pad)/(box[3]-box[2]))
  ox=w/2-(box[0]+box[1])/2*k
  oy=h*.5-(box[2]+box[3])/2*k
 }
 return {at,k:()=>k,tall,far,horizon:oy-far*Math.tan(tilt)*k,follow,floor}
}
function paint(ctx,w,h,m,run,cam,s,wind){
 const v=lens(m,run,cam,w,h,s),{at,floor}=v,path=p=>{ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))}
 const line=(a,b,color,wide=1,dash=[])=>{
  // A line that runs behind the camera is cut where it passes the camera.
  let p=at(...a),q=at(...b)
  if(!p[3]&&!q[3])return
  if(!p[3]||!q[3]){let lo=p[3]?a:b,hi=p[3]?b:a;for(let n=0;n<14;n++){const mid=lo.map((x,i)=>(x+hi[i])/2);if(at(...mid)[3])lo=mid;else hi=mid}if(p[3])q=at(...lo);else p=at(...lo)}
  ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.lineWidth=wide;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();ctx.setLineDash([])
 }
 const area=(list,color)=>{const p=list.map(q=>at(...q));if(p.some(q=>!q[3]))return;path(p);ctx.fillStyle=color;ctx.fill()}
 const text=(words,p,color,align='center',size=12)=>{ctx.font='560 '+size+'px Inter,Arial,sans-serif';ctx.textAlign=align;ctx.lineWidth=3.5;ctx.lineJoin='round';ctx.strokeStyle='#0a1420d0';ctx.strokeText(words,p[0],p[1]);ctx.fillStyle=color;ctx.fillText(words,p[0],p[1])}
 ctx.clearRect(0,0,w,h)
 if(v.follow){
  const sky=ctx.createLinearGradient(0,0,0,Math.max(v.horizon,1))
  sky.addColorStop(0,'#12324f');sky.addColorStop(1,'#3f7ca3')
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
  const soil=ctx.createLinearGradient(0,v.horizon,0,h)
  soil.addColorStop(0,'#3c5a5c');soil.addColorStop(.25,'#25403f');soil.addColorStop(1,'#172b2c')
  ctx.fillStyle=soil;ctx.fillRect(0,v.horizon,w,Math.max(h,h-v.horizon))
 }
 // The plane below the path: the ground, or the lowest height of the school.
 const [[x0,x1],[y0,y1]]=run.reach,size=Math.max(x1-x0,y1-y0),near=v.follow&&!m.floor&&s.alt<1200,gap=v.follow?(near?400:3000):[500,1000,2000,3038,6076].find(g=>size/g<9)??6076
 const edge=v.follow?gap*7:gap*.9,cx=v.follow?s.x:0,cy=v.follow?s.y:0,lo=(a,c)=>Math.floor(((v.follow?c:a)-edge)/gap)*gap,hi=(a,c)=>Math.ceil(((v.follow?c:a)+edge)/gap)*gap
 const X=[lo(x0,cx),hi(x1,cx)],Y=[lo(y0,cy),hi(y1,cy)],base=v.follow?0:floor
 if(!v.follow)area([[X[0],Y[0],base],[X[1],Y[0],base],[X[1],Y[1],base],[X[0],Y[1],base]],m.floor?'#1b2f4466':'#14302d99')
 const grid=v.follow?'#a7d3c81c':m.floor?'#6d9fc62e':'#7fc4ac26'
 for(let x=X[0];x<=X[1];x+=gap)line([x,Y[0],base],[x,Y[1],base],grid)
 for(let y=Y[0];y<=Y[1];y+=gap)line([X[0],y,base],[X[1],y,base],grid)
 const g=m.ground??{}
 if(g.runway){
  const half=v.follow?37:Math.max(37,3.4/v.k()),green=g.grass
  for(let a=0;a<g.runway;a+=g.runway/12)area([[-half,a,0],[half,a,0],[half,a+g.runway/12,0],[-half,a+g.runway/12,0]],green?'#3f6b45':'#46535f')
  for(const x of [-half,half])line([x,0,0],[x,g.runway,0],green?'#9fc79b':'#c9d6e2',v.follow?1.6:1)
  if(!green)for(let a=200;a<g.runway-150;a+=v.follow?200:g.runway/12)line([0,a,0],[0,a+(v.follow?120:g.runway/24),0],'#e9f1f8',v.follow?2:1)
  line([-half,0,0],[half,0,0],'#e9f1f8',2.5)
 }
 if(g.field){const [fw,fh]=g.field.map(n=>n/2),q=[[-fw,-fh,0],[fw,-fh,0],[fw,fh,0],[-fw,fh,0]];area(q,'#4a7a3d66');q.forEach((p,i)=>line(p,q[(i+1)%4],'#a7d08a',1.4))}
 if(g.road)for(const o of v.follow?[-25,25]:[0])line([X[0],o,0],[X[1],o,0],'#d9c9a0',v.follow?2:3.5)
 if(g.mark){const p=at(g.mark[0],g.mark[1],0);if(p[3]){ctx.strokeStyle='#ffc257';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p[0],p[1],9,9*Math.max(.25,Math.sin(cam.tilt*RAD)),0,0,7);ctx.stroke()}}
 if(g.trees)for(const x of [-210,-130,-50,50,130,210]){const wide=v.follow?30:Math.max(30,4/v.k());area([[x-wide,g.trees,0],[x+wide,g.trees,0],[x,g.trees,60]],'#57a06b')}
 if(g.point){const p=at(...g.point,0);line([...g.point,0],[...g.point,90],'#ffc257',3);if(!v.follow)line([...g.point,0],[s.x,s.y,0],'#ffc25766',1.2,[4,5]);if(p[3]){ctx.fillStyle='#ffc257';ctx.beginPath();ctx.arc(p[0],p[1],4,0,7);ctx.fill()}}
 // The curtain from the path down, then the path: behind the aircraft in colour.
 const all=run.all,skip=v.follow?1:2,inSight=q=>!v.follow||Math.abs(q.t-s.t)<26
 if(!v.follow||s.alt<700&&!m.floor){
  ctx.fillStyle=v.follow?'#67d5ff12':'#67d5ff1c'
  // One strip for each move in one direction. Strips that overlap look deeper, as thin cloth does.
  let top=[],foot=[]
  const close=()=>{if(top.length>1){path([...top,...[...foot].reverse()]);ctx.fill()}top=top.slice(-1);foot=foot.slice(-1)}
  for(let i=0;i<all.length;i+=skip){
   const q=all[i],p=at(q.x,q.y,q.alt),o=at(q.x,q.y,base),way=Math.sign(o[0]-(foot.at(-1)?.[0]??o[0]))
   if(!inSight(q)||!p[3]||!o[3]){close();top=[];foot=[];continue}
   if(foot.length>1&&way&&way!==Math.sign(foot.at(-1)[0]-foot.at(-2)[0]))close()
   top.push(p);foot.push(o)
  }
  close()
  ctx.strokeStyle='#7fb7d433';ctx.lineWidth=1
  run.steps.forEach(t=>{const q=momentAt(run,t);if(inSight(q))line([q.x,q.y,q.alt],[q.x,q.y,base],'#8fc4de55')})
 }
 const trace=(list,color,wide)=>{
  ctx.strokeStyle=color;ctx.lineWidth=wide;ctx.lineJoin=ctx.lineCap='round';ctx.beginPath()
  let pen=false
  for(const q of list){const p=at(q.x,q.y,q.alt);if(!p[3]||!inSight(q)){pen=false;continue}if(pen)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);pen=true}
  ctx.stroke()
 }
 trace(all,v.follow?'#d6ecf788':'#58748c',v.follow?2:2.5)
 trace([...all.filter(q=>q.t<s.t),s],'#67d5ff',v.follow?3:3.5)
 // The numbers of the steps. Each keeps a distance to the one before it.
 const marks=[]
 run.steps.forEach((t,i)=>{
  const q=momentAt(run,t),p=at(q.x,q.y,q.alt)
  if(!p[3]||v.follow&&(!inSight(q)||i===s.step))return
  let [x,y]=p
  for(const o of marks)if(Math.hypot(x-o[0],y-o[1])<21)y=o[1]-21
  marks.push([x,y,i])
  const on=i===s.step
  ctx.beginPath();ctx.arc(x,y,10.5,0,7);ctx.fillStyle=on?'#67d5ff':'#10202f';ctx.fill()
  ctx.strokeStyle=on?'#dff5ff':'#5f8aa6';ctx.lineWidth=1.5;ctx.stroke()
  ctx.font='600 11.500px Inter,Arial,sans-serif';ctx.textAlign='center';ctx.fillStyle=on?'#07131f':'#e2f1fb';ctx.fillText(i+1,x,y+4)
 })
 // Shadow and aircraft.
 const scale=v.follow?3.281:Math.max(3.281,Math.min(62,Math.max(40,w*.075))/12/v.k()),[a,b,c]=[s.hdg,s.pitch*RAD,s.bank*RAD]
 const fwd=[Math.sin(a)*Math.cos(b),Math.cos(a)*Math.cos(b),Math.sin(b)],r0=[Math.cos(a),-Math.sin(a),0],u0=[-Math.sin(a)*Math.sin(b),-Math.cos(a)*Math.sin(b),Math.cos(b)]
 const right=r0.map((n,i)=>n*Math.cos(c)-u0[i]*Math.sin(c)),up=u0.map((n,i)=>n*Math.cos(c)+r0[i]*Math.sin(c)),lift=1.45*scale*(s.alt<60?1:0)
 const turned=plane.points.map(p=>[0,1,2].map(i=>(p[0]*right[i]+p[1]*fwd[i]+p[2]*up[i])*scale+(i===2?lift:0)))
 if(!v.follow||s.alt<500&&!m.floor){
  ctx.globalAlpha=.34;ctx.fillStyle='#02080d'
  for(const [list,,part] of plane.faces)if(part!=='disc'){const q=list.map(i=>at(s.x,s.y,base,[turned[i][0],turned[i][1],0]));if(q.every(p=>p[3])){path(q);ctx.fill()}}
  ctx.globalAlpha=1
 }
 if(!v.follow)line([s.x,s.y,s.alt],[s.x,s.y,base],'#bfe9ff66',1,[3,4])
 const drop=[0,20,42],bend=(drop[Math.floor(s.flaps)]+(drop[Math.ceil(s.flaps)]-drop[Math.floor(s.flaps)])*(s.flaps%1))*RAD,sun=[.35,-.4,.85]
 plane.faces.map(([list,color,part])=>{
  let q=list.map(i=>turned[i])
  if(part==='flap'){
   // The rear edge of the flap turns down around its front edge.
   const [p0,p1,p2,p3]=q,turnDown=(rear,front)=>rear.map((n,i)=>front[i]+(n-front[i])*Math.cos(bend)-up[i]*Math.sin(bend)*Math.hypot(...rear.map((n,i)=>n-front[i])))
   q=[p0,p1,turnDown(p2,p1),turnDown(p3,p0)]
  }
  const e=q[1].map((n,i)=>n-q[0][i]),f=q[2].map((n,i)=>n-q[0][i]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],size=Math.hypot(...n)||1
  const seen=q.map(o=>at(s.x,s.y,s.alt,o)),light=.62+.38*Math.abs((n[0]*sun[0]+n[1]*sun[1]+n[2]*sun[2])/size)
  return {seen,part,depth:seen.reduce((n,p)=>n+p[2],0)/seen.length,color:'rgb('+color.map(c=>Math.round(c*light)).join()+')'}
 }).sort((a,b)=>b.depth-a.depth).forEach(({seen,part,color})=>{
  if(seen.some(p=>!p[3]))return
  path(seen);ctx.closePath()
  if(part==='disc'){ctx.fillStyle='#cfe6f526';ctx.fill();ctx.strokeStyle='#d8ecf855';ctx.lineWidth=1;ctx.stroke();return}
  ctx.fillStyle=ctx.strokeStyle=color;ctx.lineWidth=.7;ctx.fill();ctx.stroke()
 })
 // Where the wind comes from, how high the plane below is, and how large one square is.
 if(wind&&m.wind){
  const angle=(m.wind.from+180-cam.turn)*RAD-(v.follow?s.hdg:0),x=w-44,y=54,flat=Math.max(.45,Math.sin(cam.tilt*RAD)),d=[Math.sin(angle)*17,-Math.cos(angle)*17*flat]
  ctx.strokeStyle=ctx.fillStyle='#a6ecff';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x-d[0],y-d[1]);ctx.lineTo(x+d[0],y+d[1]);ctx.stroke()
  const head=Math.atan2(d[1],d[0]);ctx.beginPath();ctx.moveTo(x+d[0]*1.3,y+d[1]*1.3);for(const o of [2.5,-2.5])ctx.lineTo(x+d[0]*1.3+11*Math.cos(head+o),y+d[1]*1.3+11*Math.sin(head+o));ctx.fill()
  text('Wind '+wind+' kt',[w-12,y+37],'#a6ecff','right')
 }
 if(!v.follow){
  const words=(m.floor?'Plane: '+m.floor.toLocaleString('en-US')+' ft above the ground, '+(m.floorIs??'the lowest height')+'. ':'')+'One square: '+({500:'500 ft',1000:'1,000 ft',2000:'2,000 ft',3038:'½ NM',6076:'1 NM'}[gap])+(v.tall>1?'. Heights '+v.tall+'× larger':'')
  ctx.font='500 11px Inter,Arial,sans-serif'
  const room=w-24
  if(ctx.measureText(words).width>room&&m.floor){text(words.split('. ')[0]+'.',[12,h-26],'#93abc0','left',11);text(words.split('. ').slice(1).join('. '),[12,h-10],'#93abc0','left',11)}
  else text(words,[12,h-10],'#93abc0','left',11)
 }
 return marks
}
// The small attitude display.
const attitude=s=>'<g clip-path="url(#mvGlass)"><g transform="rotate('+(-s.bank).toFixed(1)+' 50 50) translate(0 '+(s.pitch*1.7).toFixed(1)+')"><path fill="#2d7fc4" d="M-60-110h220V50H-60z"/><path fill="#7a5230" d="M-60 50h220v160H-60z"/><path stroke="#fff" stroke-width="1.300" d="M-60 50h220"/>'
 +[-20,-10,10,20].map(p=>'<path stroke="#fff" d="M40 '+(50-p*1.7)+'h20"/><text x="66" y="'+(53-p*1.7)+'">'+Math.abs(p)+'</text>').join('')+[-5,5,-15,15].map(p=>'<path stroke="#fff" stroke-width=".8" d="M45 '+(50-p*1.7)+'h10"/>').join('')+'</g>'
 +[-60,-45,-30,-20,-10,0,10,20,30,45,60].map(b=>'<path stroke="#fff" stroke-width="'+(b%30?1:1.7)+'" transform="rotate('+b+' 50 50)" d="M50 7v'+(b%30?4:6)+'"/>').join('')
 +'<path fill="#ffd84d" transform="rotate('+(-s.bank).toFixed(1)+' 50 50)" d="M50 14l-4 6h8z"/><path fill="none" stroke="#ffd84d" stroke-width="3" stroke-linecap="round" d="M22 50h15l5 5M78 50H63l-5 5M50 50h.1"/></g>'

// mv: the open maneuver with its flight, the time, the camera and what is playing. until: where a single step ends.
let mv=null,mvFrame=0
const mvWind=m=>m.wind?(read('wind',{})?.[m.id]??m.wind.kt):0
function newFlight(){
 const v=speedsFor(mv.raw.mass?mass:3)
 mv.m=withSpeeds(mv.raw,v)
 mv.run=fly(mv.m,v,mv.wind)
}
const clockOf=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const stillThere=()=>mv?.run&&$('mvSky')&&page==='maneuvers'&&!current
function mvDraw(){
 if(!stillThere())return
 const box=$('mvSky'),w=box.clientWidth,h=box.clientHeight,d=Math.min(devicePixelRatio||1,2.5),s=momentAt(mv.run,mv.t),{m}=mv
 if(!w)return
 if(box.width!==Math.round(w*d)||box.height!==Math.round(h*d)){box.width=Math.round(w*d);box.height=Math.round(h*d)}
 const ctx=box.getContext('2d')
 ctx.setTransform(d,0,0,d,0,0)
 mv.marks=paint(ctx,w,h,m,mv.run,mv.cam,s,mv.wind)
 $('mvAttitude').innerHTML='<clipPath id="mvGlass"><rect width="100" height="100" rx="9"/></clipPath>'+attitude(s)
 const live=[['KIAS',Math.round(s.kias)],['Height ft',(Math.round(s.alt/10)*10).toLocaleString('en-US')],['MAP',s.map>27.5?'full':s.map<9.5?'idle':(Math.round(s.map*2)/2).toFixed(1)],['RPM',(Math.round(s.rpm/50)*50).toLocaleString('en-US')],['Flaps',['UP','T/O','LDG'][Math.round(s.flaps)]],['Pitch',(s.pitch>=.5?'+':s.pitch<=-.5?'−':'')+Math.abs(Math.round(s.pitch))+'°'],['Bank',Math.abs(Math.round(s.bank))+'°'+(Math.abs(s.bank)<1.5?'':s.bank<0?' L':' R')]]
 if(mv.wind)live.push(['Groundspeed',Math.round(s.alt>1?s.gs/KNOT:s.kias)],['Crab',Math.abs(Math.round(s.crab/RAD))+'°'])
 $('mvLive').innerHTML=live.map(([n,v])=>'<div><dt>'+n+'</dt><dd>'+(covered?'?':v)+'</dd></div>').join('')
 $('mvHorn').hidden=!s.horn
 if(document.activeElement!==$('mvTime')||mv.playing)$('mvTime').value=mv.t/mv.run.time*1000
 $('mvTime').style.setProperty('--at',mv.t/mv.run.time*100+'%')
 $('mvTime').setAttribute('aria-valuetext',clockOf(mv.t)+', step '+(s.step+1)+': '+m.steps[s.step][0])
 $('mvClock').textContent=clockOf(mv.t)+' / '+clockOf(mv.run.time)
 if(mv.step!==s.step){
  mv.step=s.step
  const [title,text,call]=m.steps[s.step]
  $('mvNow').innerHTML='<b>'+(s.step+1)+'</b><span>'+title+(call?' <q>'+call.replace(/[“”]/g,'')+'</q>':'')+'</span>'
  ;[...$('mvSteps').children].forEach((li,i)=>{
   li.classList.toggle('now',i===s.step)
   li.classList.toggle('done',i<s.step)
   if(i===s.step)li.firstChild.setAttribute('aria-current','step')
   else li.firstChild.removeAttribute('aria-current')
  })
  // Beside the drawing the list scrolls by itself, so the step stays in sight.
  const list=$('mvSteps'),on=list.children[s.step]
  if(list.scrollHeight>list.clientHeight+4)list.scrollTo({top:on.offsetTop-list.offsetTop-list.clientHeight/3,behavior:calm.matches?'auto':'smooth'})
 }
}
function mvPlay(on,until){
 cancelAnimationFrame(mvFrame)
 if(!mv)return
 mv.playing=on
 mv.until=on?until??mv.run.time:null
 $('mvPlay').innerHTML=icon(on?'pause':'play')+'<span>'+(on?'Pause':mv.t>=mv.run.time-.05?'Again':'Play')+'</span>'
 $('mvPlay').setAttribute('aria-pressed',String(on))
 if(!on)return
 let last
 const tick=now=>{
  if(!stillThere()||!mv.playing)return
  const dt=Math.min(now-(last??now),100)/1000
  last=now
  mv.t=Math.min(mv.until,mv.t+dt*mv.rate)
  if(mv.t>=mv.until-1e-6)mvPlay(false)
  mvDraw()
  if(mv.playing)mvFrame=requestAnimationFrame(tick)
 }
 mvFrame=requestAnimationFrame(tick)
}
// One step from its first to its last moment. The next step begins where it stops.
function mvStep(i,play=true){
 const {steps,time}=mv.run
 if(i<0||i>=steps.length)return
 mv.t=steps[i]+.01
 if(play&&!calm.matches)mvPlay(true,(steps[i+1]??time)-.02)
 else mvPlay(false)
 mvDraw()
}
const RATES=[1,2,4,8],errorsTitle='Common errors'
function mvText(){
 const {m}=mv
 $('mvSteps').innerHTML=m.steps.map(([title,text,call],i)=>'<li><button data-step="'+i+'"><i>'+(i+1)+'</i><strong>'+title+'</strong></button><p>'+cover(text,'step '+(i+1))+(call?' <q>'+(covered?cover(call,'the words'):call.replace(/[“”]/g,'').replace(/\. (?=\S)/g,'.</q> <q>'))+'</q>':'')+'</p></li>').join('')
 $('mvCheck').innerHTML=checkCard(m.check,stagesOf('maneuvers/'+m.id))
 $('mvFacts').innerHTML=m.facts.map((b,i)=>block('limits',b,mv.raw.facts[i])).join('')+'<section class="facts fails"><h4>Common errors</h4><ul>'+m.errors.map(e=>'<li>'+e+'</li>').join('')+'</ul><p class="source">'+cite(m.errorsFrom??'General training knowledge',errorsTitle,factText(mv.raw.errors))+'. Ask your instructor which ones they see most.</p></section>'
 mv.step=-1
}
const checkCard=(c,flown)=>'<section class="facts"><h3>In the check</h3><p class="flown">'+(flown.length?'The school asks for it in: '+flown.map(([s,easy])=>'<a class="link" href="#maneuvers/'+s.id+'">'+s.name+'</a>'+(easy?' (nobody fails on it there)':'')).join(', '):'In none of the school’s three check lists. The FAA standards contain it')+'</p><p class="codes">'+c.tasks.map(([code,name])=>'<b>'+code+'</b><span>'+name+'</span>').join('')+'</p><div><div><h4>What the examiner looks for</h4><ul>'+c.looks.map(l=>'<li>'+l+'</li>').join('')+'</ul></div><div><h4>Limits</h4><dl>'
  +c.limits.map(([name,value])=>'<div><dt>'+name+'</dt><dd>'+cover(value,name)+'</dd></div>').join('')+'</dl></div></div>'+(c.note?'<p class="note">'+c.note+'</p>':'')+'<p class="source">'+cite([window.acsDoc,c.page],checkTitle(c),checkText(c))+'</p></section>'
function openManeuver(raw,focus){
 const at=maneuvers.indexOf(raw),next=maneuvers[(at+1)%maneuvers.length],same=mv?.raw===raw
 if(!same){
  cancelAnimationFrame(mvFrame)
  mv={raw,t:0,cam:cameraFor(raw),wind:mvWind(raw),step:-1,playing:false}
  newFlight()
  mv.rate=RATES.findLast(r=>mv.run.time/r>45)??1
 }
 const {m}=mv
 $('mvOne').innerHTML='<div class="way"><a href="#maneuvers">'+icon('prev')+'All maneuvers</a><span>'+m.group+'</span></div><h2 id="mvName" tabindex="-1">'+m.name+'</h2><p class="lead">'+m.lead+'</p>'
  +'<div id="mvGrid"><div id="mvStage"><div id="mvBox"><canvas id="mvSky" tabindex="0" role="img" aria-label="The flight path in three dimensions. Drag to turn it."></canvas>'
  +'<div class="cams" role="group" aria-label="Camera">'+Object.entries(CAMERAS).map(([id,c])=>'<button data-cam="'+id+'" aria-pressed="'+(mv.cam.id===id)+'">'+c.name+'</button>').join('')+'</div>'
  +'<svg id="mvAttitude" viewBox="0 0 100 100" role="img" aria-label="Attitude display"></svg><div id="mvHorn" hidden>Stall warning</div></div>'
  +'<div id="mvNow"></div><dl id="mvLive"></dl>'
  +'<div id="mvBar"><button class="icon" data-go="-1" title="Previous step ( [ )" aria-label="Previous step">'+icon('prev')+'</button><button class="btn primary" id="mvPlay"></button><button class="icon" data-go="1" title="Next step ( ] )" aria-label="Next step">'+icon('next')+'</button>'
  +'<input type="range" id="mvTime" min="0" max="1000" step="1" aria-label="Time"><span id="mvClock"></span><button class="btn" id="mvRate" title="Speed of the animation"></button></div></div>'
  +'<div id="mvSide"><div class="tasks">'+(m.mass&&masses?'<label>Mass<select id="mvMass">'+masses.head.slice(1).map((n,i)=>'<option value="'+i+'"'+(i===mass?' selected':'')+'>'+n+' lb</option>').join('')+'</select></label>':'')
  +(m.wind?'<label class="wind">Wind <output id="mvKnots">'+mv.wind+' kt</output><input type="range" id="mvWind" min="0" max="'+m.wind.max+'" step="1" value="'+mv.wind+'"></label>':'')
  +'<button class="btn quiz" id="mvQuiz" aria-pressed="'+covered+'">'+icon('help')+'Test yourself</button></div>'+(m.wind?.note?'<p class="note" id="mvNote">'+m.wind.note+'</p>':'')+'<ol id="mvSteps"></ol><p class="source">'+cite(m.from,mv.raw.name,mv.raw.steps.map((s,i)=>(i+1)+'. '+s[0]+'. '+plainText(s[1])).join(' '))+'</p></div></div>'
  +'<p class="hint">Select a step to fly only that step. The path and the values between the target numbers are an example for study, not performance data.'+(m.mass?'':' Speeds for 2,646 lb.')+'</p>'
  +'<div id="mvCheck" class="inCheck"></div><div class="blocks" id="mvFacts"></div>'
  +'<h3 class="sub">See why in the labs</h3><div class="asks">'+m.see.map(([at,why])=>{const s=byId(pageOf(at));return '<a href="#lab/'+at+'" style="--c:'+(map.find(x=>x.labs.includes(whole(s).id))?.color??'#67d5ff')+'"><i>'+icon(map.find(x=>x.labs.includes(whole(s).id))?.id??'cube')+'</i><strong>'+nameOf(at)+' · '+viewName(s,at.split('/')[1])+'</strong><span>'+why+'</span></a>'}).join('')+'</div>'
  +'<a class="btn" id="mvOn" href="#maneuvers/'+next.id+'">Next: '+next.name+icon('arrow')+'</a>'
 mvText()
 const rate=()=>{$('mvRate').textContent=mv.rate+'×';$('mvRate').setAttribute('aria-label','Speed '+mv.rate+' times')}
 rate()
 mvPlay(false)
 mvDraw()
 const sky=$('mvSky'),box=$('mvOne')
 box.onclick=e=>{
  const b=e.target.closest('button,.cover')
  if(!b)return
  if(b.classList.contains('cover')){
   const all=[...box.querySelectorAll('.cover')],next=all[all.indexOf(b)+1]
   b.replaceWith(b.textContent)
   next?.focus({preventScroll:true})
  }else if(b.dataset.step)mvStep(+b.dataset.step)
  else if(b.dataset.go)mvStep(Math.max(0,mv.step+ +b.dataset.go-(b.dataset.go<0&&mv.t-mv.run.steps[mv.step]>2?-1:0)))
  else if(b.dataset.cam){
   mv.cam={...CAMERAS[b.dataset.cam],id:b.dataset.cam}
   for(const c of box.querySelectorAll('[data-cam]'))c.setAttribute('aria-pressed',String(c===b))
   mvDraw()
  }else if(b.id==='mvPlay'){
   if(!mv.playing&&mv.t>=mv.run.time-.05)mv.t=0
   mvPlay(!mv.playing)
  }else if(b.id==='mvRate'){mv.rate=RATES[(RATES.indexOf(mv.rate)+1)%RATES.length];rate()}
  else if(b.id==='mvQuiz')test(!covered)
 }
 $('mvTime').oninput=e=>{mvPlay(false);mv.t=e.target.value/1000*mv.run.time;mvDraw()}
 // Another mass or wind gives another flight. The aircraft stays at the same place of the same step.
 const again=()=>{
  const i=Math.max(mv.step,0),end=j=>mv.run.steps[j+1]??mv.run.time,u=(mv.t-mv.run.steps[i])/(end(i)-mv.run.steps[i])
  newFlight()
  mv.t=mv.run.steps[i]+Math.max(.01,Math.min(.99,u)*(end(i)-mv.run.steps[i]))
  mvText()
  if(mv.playing)mvPlay(true)
  mvDraw()
 }
 if($('mvMass'))$('mvMass').onchange=e=>{mass=+e.target.value;store('mass',mass);again()}
 if($('mvWind'))$('mvWind').oninput=e=>{mv.wind=+e.target.value;$('mvKnots').textContent=mv.wind+' kt';store('wind',{...read('wind',{}),[m.id]:mv.wind});again()}
 // Drag turns the view, a short press on a number opens that step. Up and down on a phone still scrolls the page.
 let from=null
 sky.onpointerdown=e=>{from=[e.clientX,e.clientY,mv.cam.turn,mv.cam.tilt,false];if(e.pointerType==='mouse')sky.setPointerCapture(e.pointerId)}
 sky.onpointermove=e=>{
  if(!from)return
  const dx=e.clientX-from[0],dy=e.clientY-from[1]
  if(Math.hypot(dx,dy)>5)from[4]=true
  if(!from[4])return
  mv.cam.turn=from[2]-dx*.4
  mv.cam.tilt=Math.max(4,Math.min(89,from[3]+dy*.3))
  if(!mv.playing)mvDraw()
 }
 sky.onpointerup=e=>{
  const r=sky.getBoundingClientRect(),hit=from&&!from[4]&&mv.marks?.find(([x,y])=>Math.hypot(x-e.clientX+r.left,y-e.clientY+r.top)<18)
  from=null
  if(hit)mvStep(hit[2])
 }
 sky.onpointercancel=()=>{from=null}
 sky.onkeydown=e=>{
  const step={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,5],ArrowDown:[0,-5]}[e.key]
  if(e.key===' '){e.preventDefault();$('mvPlay').click()}
  if(!step)return
  e.preventDefault()
  mv.cam.turn+=step[0]
  mv.cam.tilt=Math.max(4,Math.min(89,mv.cam.tilt+step[1]))
  mvDraw()
 }
 if(focus)$('mvName').focus({preventScroll:true})
}
new ResizeObserver(()=>mvDraw()).observe($('maneuvers'))
// The page with all maneuvers. Each card shows its own path.
function thumb(m){
 const run=fly(m,speedsFor(3)),v=lens(m,run,CAMERAS.path,200,104,null,.07),p=run.all.filter((_,i)=>i%3===0||i===run.all.length-1).map(s=>v.at(s.x,s.y,s.alt).slice(0,2).map(n=>n.toFixed(1)).join(' ')),q=run.all.filter((_,i)=>i%3===0).reverse().map(s=>v.at(s.x,s.y,m.floor??0).slice(0,2).map(n=>n.toFixed(1)).join(' '))
 return '<svg viewBox="0 0 200 104" aria-hidden="true"><path class="veil" d="M'+p.join('L')+'L'+q.join('L')+'Z"/><path d="M'+p.join('L')+'"/></svg>'
}
const checkTitle=c=>c.tasks.map(([code])=>code).join(', ')+' in the check'
const checkText=c=>'Looks for: '+c.looks.join('; ')+'. Limits: '+factText(c.limits)
const taskCodes=m=>m.check.tasks.map(([code])=>'<b>'+code+'</b>').join('')
const paths=list=>'<div class="paths">'+list.map(m=>'<a href="#maneuvers/'+m.id+'">'+thumb(m)+'<strong>'+m.name+'</strong><span>'+m.lead+'</span><small class="codes">'+stagesOf('maneuvers/'+m.id).map(([s])=>'<i title="In the '+s.name+' of the school">'+s.name.replace(/ check$/,'')+'</i>').join('')+taskCodes(m)+'</small></a>').join('')+'</div>'
// What the school's checks contain, in the school's order. The FAA task stands behind each item.
const stages=window.stages,stageList=stages?.list??[],stageOf=id=>stageList.find(s=>s.id===id)
const keysOf=s=>s.parts.flatMap(([,keys])=>keys.split(' '))
// The checks that contain a page of this site, for example maneuvers/slow: [check, true if nobody fails on it there].
const stagesOf=at=>stageList.flatMap(s=>{
 const inside=s.parts.filter(([,keys])=>keys.split(' ').some(k=>stages.items[k].includes(at)))
 return inside.length?[[s,inside.every(([name])=>name===stages.EASY)]]:[]
})
// Name of a page of this site for a link: a phase of the flight, a maneuver, a question, a lab view or a step of the cross-country exercise.
function placeName(at){
 const [kind,id,view]=at.split('/')
 if(kind==='flight')return 'Flight: '+trip.find(p=>p.id===id).name
 if(kind==='maneuvers')return maneuvers.find(m=>m.id===id).name
 if(kind==='oral')return id?'Question: '+askOf(id).title:'Oral practice: scenarios'
 if(kind==='crosscountry')return 'Map exercise: '+window.crossCountry.steps[id]
 return byId(id).name+': '+viewName(byId(id),view)
}
const stageItem=k=>{
 const [name,code,...at]=stages.items[k]
 return '<li'+(at.length?'':' class="open"')+'><span>'+name+'</span>'+(code?'<b title="Task of the FAA test standards">'+code+'</b>':'<b class="none"></b>')+'<span>'+(at.map(a=>'<a class="link" href="#'+a+'">'+placeName(a)+'</a>').join('')||'With your instructor')+'</span></li>'
}
let stage=stageOf(read('stage',''))??stageList[0]
function showStage(s){
 if(s)store('stage',(stage=s).id)
 $('mvStages').innerHTML='<h3 class="group">What the school’s checks contain<span>In the school’s order, with the FAA task behind it</span></h3>'
  +'<div class="switch" role="navigation" aria-label="Checks of the school">'+stageList.map(s=>'<a href="#maneuvers/'+s.id+'"'+(s===stage?' aria-current="true"':'')+'>'+s.name+'</a>').join('')+'</div>'
  +'<section id="checkTasks"><div class="aim"><p><strong>'+stage.goal+'</strong> <span>'+stage.time+'.</span></p><h4>You have reached it when</h4><ul>'+stage.done.map(d=>'<li>'+d+'</li>').join('')+'</ul></div><div class="columns">'
  +stage.parts.map(([name,keys])=>'<div'+(name===stages.EASY?' class="easy"':'')+'><h4>'+name+'</h4><ul class="tasklist">'+keys.split(' ').map(stageItem).join('')+'</ul></div>').join('')
  +'</div><p class="ground"><strong>Asked on the ground:</strong> '+stage.ground+'. <a class="link" href="#oral">Oral exam practice</a></p>'
  +'<p class="source">'+cite([stages.from,stage.page],stage.name,stageText(stage))+'</p></section>'
}
const stageText=s=>s.goal+' '+s.done.join('; ')+'. '+s.parts.map(([name,keys])=>name+': '+keys.split(' ').map(k=>stages.items[k][0]).join(', ')).join('. ')+'. On the ground: '+s.ground+'.'
function maneuverPage(){
 if($('mvAll').firstChild)return
 $('mvAll').innerHTML=[...new Set(maneuvers.map(m=>m.group))].map(g=>'<h3 class="group">'+g+'</h3>'+paths(maneuvers.filter(m=>m.group===g))).join('')
  +'<h3 class="group" id="mvRest">Only in the FAA standards<span>In none of the three lists of the school. The FAA examiner can ask for them</span></h3><ul class="tasklist">'+stages.rest.split(' ').map(stageItem).join('')+'</ul><p class="source">'+cite([window.acsDoc,'p.11 to 64'])+'</p><p class="hint">FAA standards for the private pilot, single-engine landplane. The check for the commercial license has its own tasks and limits.</p>'
}

// ------------------------------------------------------------------ cross-country
// crosscountry.js holds the chart and the four exercises. This part draws the page around them.
const crossing=window.crossCountry,uncovered=f=>{const c=covered;covered=false;const x=f();covered=c;return x}
function crossPage(step){
 $('xcSteps').innerHTML=Object.entries(crossing.steps).map(([id,name])=>'<a href="#crosscountry/'+id+'"'+(id===step?' aria-current="true"':'')+'>'+name+'</a>').join('')
 crossing.open(step)
 uncovered(()=>{
  $('xcCheck').innerHTML=checkCard(crossing.check[step],stagesOf('crosscountry/'+step))
  $('xcFacts').innerHTML=crossing.facts[step].map(b=>block('limits',b)).join('')
 })
}

// ------------------------------------------------------------------ references
// Every source of the site in one list, sorted as the books are. The reader compares an entry with the book and marks it.
// The list builds itself from numbers.js, oral.js and maneuvers.js. references.js adds those that stand in the labs.
const plainText=x=>(Array.isArray(x)?x.map(plainText).join(Array.isArray(x[0])?'; ':': '):x?.rows?x.rows.map(r=>r[0]+': '+r.slice(1).map((v,i)=>x.head[i+1]+' '+v).join(', ')).join('; '):String(x??'')).replace(/<[^>]+>/g,'').replace(/\{climb\}/g,'67').replace(/\{cruise\}/g,'76').replace(/\{approach\}/g,'73')
const stepsText=items=>typeof items[0]==='string'?items.map((t,i)=>(i+1)+'. '+plainText(t)).join(' '):items.map(([name,value])=>name+': '+plainText(value)).join('; ')
const factText=items=>items.rows?plainText(items):stepsText(items)
// The mark belongs to this text on this page. When one of them changes, it has to be compared again.
function refId(doc,page,title,text){
 let a=2166136261
 for(const c of [doc,page,title,text].join('|'))a=Math.imul(a^c.codePointAt(0),16777619)>>>0
 return a.toString(36)
}
const book=window.references??{labs:[],notes:{},checked:[]},bookSure=new Set(book.checked)
let compared=(c=>c&&typeof c==='object'&&!Array.isArray(c)?c:{})(read('compared',{}))
const sources=(()=>{
 const out=new Map,add=(from,title,text,at,where)=>{
  if(!Array.isArray(from))return
  const id=refId(...from,title,text)
  if(!out.has(id))out.set(id,{id,doc:from[0],page:from[1],title,text,at,where})
 }
 for(const s of systems)for(const [kind] of kinds)for(const b of facts[s.id]?.[kind]??[])add(b[1],b[0],factText(b[2]),'lab/'+s.id,'Numbers, '+s.name)
 for(const l of legs)add(legFrom(l.where),l.title,l.why,legHash(l),'Flight, '+l.p.name)
 for(const q of asks)q.parts.forEach(p=>add(p.from,p.ask,stepsText(p.points),'oral/'+q.id,'Oral, '+q.title))
 for(const m of maneuvers){
  add(m.from,m.name,m.steps.map((s,i)=>(i+1)+'. '+s[0]+'. '+plainText(s[1])).join(' '),'maneuvers/'+m.id,'Maneuvers')
  add([window.acsDoc,m.check.page],checkTitle(m.check),checkText(m.check),'maneuvers/'+m.id,'Maneuvers, '+m.name)
  for(const b of m.facts)add(b[1],b[0],factText(b[2]),'maneuvers/'+m.id,'Maneuvers, '+m.name)
  add(m.errorsFrom,errorsTitle,factText(m.errors),'maneuvers/'+m.id,'Maneuvers, '+m.name)
 }
 for(const [id,name] of Object.entries(crossing?.steps??{})){
  const c=crossing.check[id],where='Cross-country, '+name
  add([window.acsDoc,c.page],checkTitle(c),checkText(c),'crosscountry/'+id,where)
  for(const b of crossing.facts[id])add(b[1],b[0],factText(b[2]),'crosscountry/'+id,where)
 }
 for(const s of stageList)add([stages.from,s.page],s.name,stageText(s),'maneuvers/'+s.id,'Maneuvers')
 for(const [doc,page,lab,text] of book.labs){
  const flown=lab==='integrated'
  if(flown||byId(lab))add([doc,page],flown?'Integrated aircraft simulator':nameOf(lab),text,flown?'integrated.html':'lab/'+lab,'Open the lab')
 }
 const order=new Intl.Collator('en',{numeric:true}).compare,count={}
 const all=[...out.values()]
 for(const r of all)count[r.doc]=(count[r.doc]??0)+1
 return all.sort((a,b)=>count[b.doc]-count[a.doc]||order(a.doc,b.doc)||order(a.page,b.page)||order(a.title,b.title))
})()
const refParts=[['open','Still open'],['done','Compared'],['differs','Differs'],['all','All']]
let refPart='open',openDocs=new Set
const markOfRef=r=>compared[r.id]?.[0]
const refRow=r=>{
 const m=markOfRef(r)
 return '<li data-ref="'+r.id+'"'+(m?' class="'+m+'"':'')+'><div><strong>'+r.title+'</strong><p>'+r.text+'</p><a class="link" href="'+(r.at.endsWith('.html')?'':'#')+r.at+'">'+r.where+icon('arrow')+'</a>'
  +(m==='no'?'<label>What does the book say?<input type="text" maxlength="200" value="'+(compared[r.id][1]??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')+'"></label>':'')+'</div>'
  +'<div class="marks" role="group" aria-label="'+r.title.replace(/"/g,'&quot;')+'"><button data-mark="ok" aria-pressed="'+(m==='ok')+'">'+icon('check')+'Matches</button><button data-mark="no" aria-pressed="'+(m==='no')+'">'+icon('close')+'Differs</button></div></li>'
}
function referencePage(){
 const term=words($('search').value),done=sources.filter(markOfRef),no=done.filter(r=>markOfRef(r)==='no')
 $('refDone').textContent=done.length+' of '+sources.length+' compared'+(no.length?', '+no.length+(no.length===1?' differs':' differ'):'')
 $('refCopy').hidden=!done.length
 $('refParts').innerHTML=refParts.map(([id,name])=>'<button data-part="'+id+'" aria-pressed="'+(refPart===id)+'">'+name+'</button>').join('')
 const shown=sources.filter(r=>(refPart==='all'||(refPart==='open'?!markOfRef(r):refPart==='done'?markOfRef(r):markOfRef(r)==='no'))&&hasAll((r.doc+' '+r.page+' '+r.title+' '+r.text+' '+r.where).toLowerCase(),term))
 const docs=[...new Set(shown.map(r=>r.doc))],few=shown.length<25||docs.length===1
 $('refAll').innerHTML=docs.map(doc=>{
  const own=shown.filter(r=>r.doc===doc),all=sources.filter(r=>r.doc===doc),pages=[...new Set(own.map(r=>r.page))],open=few||openDocs.has(doc)
  return '<details data-doc="'+doc+'"'+(open?' open':'')+'><summary><strong>'+doc+'</strong><span>'+all.filter(markOfRef).length+' of '+all.length+'</span></summary>'+(book.notes[doc]?'<p class="note">'+book.notes[doc]+'</p>':'')
   +(open?pages.map(page=>'<h4>'+page+'</h4><ul>'+own.filter(r=>r.page===page).map(refRow).join('')+'</ul>').join(''):'')+'</details>'
 }).join('')||'<div class="empty"><h3>'+(term.length?'No matching entry':refPart==='open'?'All entries are compared':'Nothing here yet')+'</h3>'+(term.length?'Try a page, for example p.30, or a word.':refPart==='open'?'Copy the result and send it to the person who keeps the site.':'Mark an entry with Matches or Differs.')+'</div>'
}
$('refParts').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 refPart=b.dataset.part
 referencePage()
 $('refParts').querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
// A document fills when it opens. All of them together would be a very long page.
$('refAll').addEventListener('toggle',e=>{
 const d=e.target
 if(!d.dataset.doc)return
 const empty=!d.querySelector('ul')
 openDocs[d.open?'add':'delete'](d.dataset.doc)
 if(d.open&&empty){referencePage();[...$('refAll').children].find(x=>x.dataset.doc===d.dataset.doc)?.querySelector('summary').focus({preventScroll:true})}
},true)
$('refAll').onclick=e=>{
 const b=e.target.closest('[data-mark]'),row=b?.closest('li')
 if(!b)return
 const id=row.dataset.ref,mark=b.dataset.mark,r=sources.find(r=>r.id===id)
 if(compared[id]?.[0]===mark)delete compared[id]
 else compared[id]=[mark,compared[id]?.[1]??'']
 store('compared',compared)
 // The row stays where it is, so that a wrong tap can be taken back. It leaves the list with the next change of the filter.
 row.outerHTML=refRow(r)
 const next=$('refAll').querySelector('[data-ref="'+id+'"]')
 next.querySelector(mark==='no'&&compared[id]?'input':'[data-mark='+mark+']').focus({preventScroll:true})
 const all=sources.filter(x=>x.doc===r.doc),done=sources.filter(markOfRef),no=done.filter(x=>markOfRef(x)==='no')
 next.closest('details').querySelector('summary span').textContent=all.filter(markOfRef).length+' of '+all.length
 $('refDone').textContent=done.length+' of '+sources.length+' compared'+(no.length?', '+no.length+(no.length===1?' differs':' differ'):'')
 $('refCopy').hidden=!done.length
}
$('refAll').oninput=e=>{
 const id=e.target.closest('li')?.dataset.ref
 if(!compared[id])return
 compared[id][1]=e.target.value
 store('compared',compared)
}
// The result as text: one line for each entry, the differences first.
const resultText=()=>{
 const done=sources.filter(markOfRef),line=r=>r.doc+', '+r.page+' | '+r.title+' | '+(markOfRef(r)==='ok'?'matches':'DIFFERS: '+(compared[r.id][1]||'no note'))+' | '+r.id
 return ['DA40 Systems Lab, references compared with the book: '+done.length+' of '+sources.length,...done.filter(r=>markOfRef(r)==='no').map(line),...done.filter(r=>markOfRef(r)==='ok').map(line)].join('\n')
}
$('refCopy').onclick=async()=>{
 const text=resultText()
 if(navigator.share&&matchMedia('(pointer: coarse)').matches){navigator.share({title:'References',text}).catch(()=>{});return}
 try{await navigator.clipboard.writeText(text);say('Result copied. Paste it into a message.')}
 catch{say('The browser does not allow copying here.')}
}

// ------------------------------------------------------------------ one lab
// The way through all systems, one chapter after the other.
const stops=entries.flatMap(s=>chapters[s.id]?.map(([at])=>at)??[s.id])
const neighbour=(s,step)=>stops[(stops.indexOf(chapterOf(s,shown||opening)?.[0]??s.id)+step+stops.length)%stops.length]
// The view asked for by the address. The page reports it as shown once it is there.
let opening=''
function signs(){
 const w=whole(current),here=chapterOf(current,shown||opening)
 $('jump').querySelector('span').textContent=(leg?current:w).name
 for(const [id,step] of [['prev',-1],['next',1]]){
  const to=neighbour(current,step)
  $(id).href='#lab/'+to
  $(id).title=(step<0?'Previous: ':'Next: ')+nameOf(to)+(step<0?' ( [ )':' ( ] )')
  $(id).setAttribute('aria-label',$(id).title)
 }
 $('chapters').hidden=!!leg||!here
 $('related').hidden=!!leg||!!here
 $('chapters').innerHTML=here&&!leg?chapters[w.id].map(c=>'<a href="#lab/'+c[0]+'"'+(c===here?' aria-current="page"':'')+'>'+c[1]+'</a>').join(''):''
 const on=$('chapters').querySelector('[aria-current]')
 if(on)$('chapters').scrollLeft=on.offsetLeft-$('chapters').offsetLeft-($('chapters').clientWidth-on.offsetWidth)/2
}
// The chapters stand in the bar, on a narrow screen in a row of their own below it.
const broad=matchMedia('(min-width: 1171px)'),seat=()=>$(broad.matches?'related':'bar').after($('chapters'))
broad.addEventListener('change',seat)
seat()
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
  opening=shown=topic
  legPanel()
  window.scrollTo(0,0)
  return
 }catch{}}
 if(!current){previousScroll=scrollY;returnPage=page}
 current=s
 setTour(false)
 $('home').hidden=true
 $('viewer').hidden=false
 $('download').href=html(s)
 $('download').download=s.file+'.html'
 favButton(whole(s),$('fav'))
 note(s,topic||undefined)
 opening=topic
 shown=''
 legPanel()
 sheet(read('sheet',0)&&(leg?roomy:wide).matches)
 $('related').innerHTML='<small>Works with</small>'+Object.entries(related[s.id]).map(([at,why])=>'<a href="#lab/'+at+'" title="'+why+'">'+nameOf(at)+'</a>').join('')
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
function route(){
 if(/^#lab\/governor(?:\/|$)/.test(location.hash)){
  const requested=location.hash.split('/')[2]
  history.replaceState(null,'','#lab/propeller/'+(Object.hasOwn(views.propeller,requested)?requested:'governor'))
 }
 routed=location.hash
 const hash=routed.slice(1)
 document.querySelectorAll('dialog[open]').forEach(d=>d.close())
 voice?.cancel()
 const was=leg
 const [path,...parts]=hash.slice(4).split('/'),topic=parts.join('/')
 const flight=legs.length&&hash.match(/^flight(?:\/([a-z]+)(?:\/(\d+))?)?$/),at=flight&&legs.find(l=>l.key===flight[1]+'/'+flight[2])
 if(at){openLeg(at);return}
 const oral=asks.length&&hash.match(/^oral(?:\/([a-z0-9-]+)(?:\/(\d+))?)?$/),q=oral&&askOf(oral[1])
 if(q?.parts[oral[2]-1]?.s){openAnswer(q,oral[2]-1);return}
 leg=null
 const s=hash.startsWith('lab/')&&byId(path)
 if(s){show(s,validTopic(s,topic)?topic:'');return}
 const numbers=window.sheets&&hash.match(/^numbers(?:\/(\w+))?$/)
 const way=maneuvers.length&&hash.match(/^maneuvers(?:\/([a-z0-9-]+))?$/),one=way&&maneuvers.find(m=>m.id===way[1])
 const trek=crossing&&hash.match(/^crosscountry(?:\/([a-z]+))?$/)
 const dest=flight?'flight':trek?'crosscountry':way?'maneuvers':oral?'oral':numbers?'numbers':['references','saved','resources','app'].includes(hash)?hash:'hangar'
 const left=current,restore=left&&dest===returnPage,stay=!left&&page===dest
 if(!restore){
  category=0
  if(!(['flight','crosscountry','maneuvers','resources','app'].includes(page)&&dest==='hangar'||page==='oral'&&dest==='oral'))$('search').value=''
  part=numberParts.some(([id])=>id===numbers?.[1])?numbers[1]:'all'
 }
 if(document.fullscreenElement===$('viewer'))document.exitFullscreen().catch(()=>{})
 current=null
 page=dest
 clearInterval(loadCheck)
 $('stage').replaceChildren()
 $('viewer').hidden=true
 $('home').hidden=false
 $('catalog').hidden=['flight','crosscountry','maneuvers','oral','numbers','references','resources','app'].includes(page)
 for(const id of ['flight','crosscountry','maneuvers','oral','numbers','references','resources'])$(id).hidden=page!==id
 $('phone').hidden=page!=='app'
 $('asApp').hidden=page!=='hangar'||installed||!!read('noHint',0)
 if(page!=='crosscountry')crossing?.close()
 document.title=page[0].toUpperCase()+page.slice(1)+' · DA40 Systems Lab'
 hint()
 document.querySelectorAll('[data-page]').forEach(a=>{
  if(a.dataset.page===({maneuvers:'flight',crosscountry:'flight',references:'numbers'}[page]??page))a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
 library()
 if(page==='hangar'&&hash==='hangar/cabin'){
  setTour(false)
  openSystem('cabin',false)
  railTo(map.findIndex(m=>m.id==='cabin')+1)
 }else if(page==='hangar'&&system==='cabin'&&!restore)openSystem(null,false)
 if(page==='numbers')allNumbers()
 if(page==='references')referencePage()
 if(page==='app')appPage()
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
 if(page==='crosscountry'){
  const step=Object.hasOwn(crossing.steps,trek[1])?trek[1]:'plan',y=scrollY
  crossPage(step)
  document.title=crossing.steps[step]+' · Cross-country · DA40 Systems Lab'
  // A link to one exercise shows the chart at once.
  if(!stay&&trek[1]===step)$('xcSteps').scrollIntoView()
  else window.scrollTo(0,stay?y:0)
  if(left||stay)(stay?$('xcSteps').querySelector('[aria-current]'):$('xcTitle')).focus({preventScroll:true})
  return
 }
 if(page==='maneuvers'){
  const old=mv?.raw
  $('mvHome').hidden=!!one
  $('mvOne').hidden=!one
  if(one){
   openManeuver(one,left||stay)
   document.title=one.name+' · Maneuvers · DA40 Systems Lab'
   window.scrollTo(0,restore?previousScroll:0)
  }else{
   cancelAnimationFrame(mvFrame)
   mv=null
   maneuverPage()
   const check=stageOf(way[1]),y=scrollY
   showStage(check)
   // From one check to the next the page stays where it is.
   if(check){
    if(stay&&!old)window.scrollTo(0,y)
    else $('mvStages').scrollIntoView()
    if(left||stay)$('mvStages').querySelector('[aria-current]').focus({preventScroll:true})
    return
   }
   window.scrollTo(0,0)
   const card=old&&$('mvAll').querySelector('a[href="#maneuvers/'+old.id+'"]')
   if(card){card.scrollIntoView({block:'center'});card.focus({preventScroll:true})}
   else if(left||stay)$('mvTitle').focus({preventScroll:true})
  }
  return
 }
 if(page==='oral'){openOral(q,was?.q,left||stay);return}
 window.scrollTo(0,restore?previousScroll:0)
 // The keyboard continues at the lab that was open.
 if(left)(page==='numbers'?$('all').querySelector('a[href="#lab/'+whole(left).id+'"]')??$('numbersTitle'):$('cards').querySelector('.main[href="#lab/'+whole(left).id+'"]')??$('results')).focus({preventScroll:true})
}
// The lab reports its lesson or view, the shell keeps the address up to date.
window.addEventListener('message',e=>{
 if(!current||e.origin!==location.origin||e.source!==$('stage').querySelector('iframe')?.contentWindow)return
 // The reader has just chosen something else. A late report of the old view must not replace the new address.
 if(location.hash!==routed)return
 const topic=e.data?.view??e.data?.navigation??e.data?.lesson
 if(topic!==''&&!validTopic(current,topic))return
 shown=topic
 opening=''
 if(!leg)signs()
 if(!leg){window.history.replaceState(null,'','#lab/'+current.id+(topic&&'/'+topic));routed=location.hash}
 // A lab that scrolls to a part of its page scrolls this page too. The open step stays on screen.
 else if(held&&topic===held){held='';stopTour();window.scrollTo(0,0)}
 note(current,topic)
})

// ------------------------------------------------------------------ switch system
function choices(){
 const list=words($('find').value),own=current&&whole(current)
 const link=(at,name,why)=>'<a href="#lab/'+at+'"'+(own?.id===at?' aria-current="page"':'')+'>'+art(byId(pageOf(at)))+'<span>'+name+(why?'<small>'+why+'</small>':'')+'</span></a>'
 const chips=(title,all)=>'<h3>'+title+'</h3><div class="views">'+all.map(([at,name])=>'<a href="#lab/'+at+'">'+name+'</a>').join('')+'</div>'
 let out=''
 if(list.length){
  const labs=entries.filter(s=>hasAll(textOf(s),list)),deep=entries.flatMap(s=>[...(chapters[s.id]??[]),...viewsOf(s)].filter(([,name])=>hasAll((s.name+' '+name).toLowerCase(),list)).map(([at,name])=>link(at,name,s.name)))
  out=labs.map(s=>link(s.id,s.name,s.desc)).join('')+(deep.length?'<h3>Views</h3>'+deep.slice(0,12).join(''):'')
  if(!out)out='<p>No system or view matches.</p>'
 }else{
  if(own&&chapters[own.id])out+=chips('Chapters',chapters[own.id])
  if(current&&views[current.id])out+=chips(own===current&&!chapters[own.id]?'Views in this lab':'Views in this chapter',Object.entries(views[current.id]).map(([k,name])=>[current.id+'/'+k,name]))
  if(current)out+='<h3>Works with '+own.name+'</h3>'+Object.entries(related[current.id]).map(([at,why])=>link(at,nameOf(at),why)).join('')
  for(const [name,,ids] of groups)out+='<h3>'+name+'</h3>'+ids.map(id=>link(id,byId(id).name)).join('')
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
$('return').onclick=()=>{location.hash=leg?.q?'oral/'+leg.q.id:leg?'flight/'+leg.p.id:returnPage==='numbers'?partHash():returnPage==='maneuvers'&&mv?'maneuvers/'+mv.raw.id:returnPage}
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
 if(a.hash===location.hash){category=0;$('search').value='';openSystem(null);library();refresh();window.scrollTo(0,0)}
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
   if(leg?.q)location.hash='oral/'+leg.q.id
   else if(!leg)location.hash='lab/'+neighbour(current,step)
   else if(to||step>0)location.hash=to?legHash(to):'flight'
  }
  if(k.toLowerCase()==='n'&&facts[current.id])toggleSheet()
  // In the lab itself, Escape belongs to the lab.
  if(k==='Escape'&&e.view===window&&!$('sheet').hidden)toggleSheet()
  return
 }
 if(mv&&page==='maneuvers'&&(k==='['||k===']')&&!typing){mvStep(Math.max(0,mv.step+(k==='['?-1:1)));return}
 if(k==='/'&&e.target!==$('search')){e.preventDefault();$('search').focus();$('search').select()}
 if(k==='Escape'){
  if(e.target===$('search')){$('search').value='';$('search').blur();refresh()}
  else if(system){setTour(false);openSystem(null)}
 }
}
document.addEventListener('keydown',shortcut)

// ------------------------------------------------------------------ resources
const dl=(href,label,name)=>'<a href="'+href+'" download aria-label="Download '+name+' '+label+'">'+icon('download')+label+'</a>'
$('files').innerHTML=systems.map(s=>'<div class="file"><h3>'+s.name+'</h3>'+dl(html(s),'HTML',s.name)+(s.model?dl('models/'+s.model+'.zip','propeller'===s.id?'Blender + GLB':'Model ZIP',s.name):'')+'</div>').join('')

// ------------------------------------------------------------------ app on the phone
// sw.js answers from the copies on the device when there is no connection. This part fills that store: the pages
// themselves after the first visit, the labs when they are opened or when the reader saves all of them.
const BOX='da40',ROOM=125
const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
// Where the browser forbids storage, for example in a sandboxed frame, even the question raises an error.
const canKeep=(()=>{try{return location.protocol.startsWith('http')&&!!navigator.serviceWorker&&!!window.caches}catch{return false}})()
const shell=['index.html','app.js','site.css','numbers.js','oral.js','maneuvers.js','crosscountry.js','references.js','charts/mather.webp','mark.svg','app.webmanifest','fonts/inter.woff2','fonts/mono.woff2',
 'images/map/aircraft.webp',...map.map(m=>'images/map/'+m.id+'.webp'),...new Set(systems.map(s=>'images/'+s.img)),
 ...['icon-180.png','icon-192.png','icon-512.png','code.svg'].map(f=>'images/app/'+f)]
// The view outside on the cross-country page: make-view.py writes these 25 pictures.
const ground=[0,1,2,3,4].flatMap(i=>[0,1,2,3,4].map(j=>'charts/view/'+i+'-'+j+'.webp'))
const packs=[['Cross-country, view outside',ground],['Aircraft explorer',['explorer.html']],['Integrated aircraft simulator',['integrated.html']],...systems.map(s=>[s.name,[html(s)]])]
const address=file=>new URL(file,location.href.split('#')[0]).href
const onDevice=async()=>new Set((await(await caches.open(BOX)).keys()).map(r=>r.url))
document.documentElement.classList.toggle('installed',installed)
// Asks the server for a file and stores it. An unchanged file is not sent again.
async function keep(file){
 const box=await caches.open(BOX),key=address(file),have=await box.match(key,{ignoreVary:true})
 const res=await fetch(key,{headers:{'if-none-match':have?.headers.get('etag')||'"none"'}})
 if(res.status===304)return
 if(res.status!==200)throw new Error(file+': '+res.status)
 await box.put(key,res)
}
// Three files at a time. The first failure ends the run, the files stored so far stay.
async function keepFiles(files,step=()=>{}){
 const left=[...files]
 await Promise.all([1,2,3].map(async()=>{
  while(left.length)try{await keep(left.shift());await step()}catch(e){left.length=0;throw e}
 }))
}
let saving=false,keepError=''
async function appPage(){
 if(!canKeep){
  $('keptText').textContent='This browser cannot store the labs. Use the page over https in a current browser.'
  $('keep').hidden=true
  return
 }
 const have=await onDevice(),done=packs.filter(([,files])=>files.every(f=>have.has(address(f)))),all=done.length===packs.length
 if(page!=='app')return
 $('keptText').textContent=keepError||(saving?'Saving '+done.length+' of '+packs.length+'. Leave the app open and connected.':
  all?'Everything is on this device. Changes to the site arrive by themselves when you are connected.':
  'Hangar, Flight, Maneuvers, Oral and Numbers always work. A lab works after you have opened it once, or save them all now. They take about '+ROOM+' MB of space, so use Wi-Fi.')
 $('keepAll').hidden=saving||all
 $('keepAll').textContent=done.length?'Save the other '+(packs.length-done.length):'Save all labs'
 $('keepNone').hidden=saving||!done.length
 $('keepBar').hidden=!saving
 $('keepBar').firstChild.style.width=100*done.length/packs.length+'%'
 $('kept').innerHTML=packs.map(p=>{const on=done.includes(p);return '<li'+(on?' class="on"':'')+'>'+icon(on?'check':'download')+p[0]+'<span class="unseen">'+(on?', saved':', not saved')+'</span></li>'}).join('')
}
$('keepAll').onclick=async()=>{
 if(saving)return
 saving=true
 keepError=''
 const have=await onDevice()
 let lock
 try{lock=await navigator.wakeLock?.request('screen')}catch{}
 // Without this, the browser may clear the store when the device runs out of room.
 navigator.storage?.persist?.().catch(()=>{})
 try{await keepFiles([...shell,...packs.flatMap(p=>p[1])].filter(f=>!have.has(address(f))),appPage)}
 catch(e){keepError=e.name==='QuotaExceededError'?'There is not enough room on this device. The labs saved so far stay.':'The connection was lost. The labs saved so far stay. Select the button to go on.'}
 lock?.release().catch(()=>{})
 saving=false
 await appPage()
}
$('keepNone').onclick=async()=>{
 const box=await caches.open(BOX)
 await Promise.all(packs.flatMap(p=>p[1]).map(f=>box.delete(address(f),{ignoreVary:true})))
 keepError=''
 appPage()
}
// After the first visit the pages are stored. Once a day everything on the device is compared with the site.
async function freshen(){
 if(navigator.onLine===false||saving)return
 const have=await onDevice(),old=Date.now()-read('checked',0)>864e5
 const list=shell.filter(f=>old||!have.has(address(f)))
 if(old&&!navigator.connection?.saveData)list.push(...packs.flatMap(p=>p[1]).filter(f=>have.has(address(f))))
 try{
  await keepFiles(list)
  if(!old)return
  // Files that the site no longer has leave the device too.
  const box=await caches.open(BOX),used=new Set([...shell,...packs.flatMap(p=>p[1])].map(address))
  await Promise.all([...have].filter(u=>!used.has(u)).map(u=>box.delete(u,{ignoreVary:true})))
  store('checked',Date.now())
 }catch{}
}
if(canKeep){
 navigator.serviceWorker.register('sw.js').catch(()=>{})
 navigator.serviceWorker.ready.then(()=>setTimeout(freshen,3000))
}
// Chrome offers to install the app. The offer waits for the button on this page.
let offer
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();offer=e;$('installNow').hidden=false})
window.addEventListener('appinstalled',()=>{$('installNow').hidden=true;$('asApp').hidden=true;say('Installed. Look for DA40 Lab on your home screen.')})
$('installNow').onclick=async()=>{
 offer?.prompt()
 const choice=await offer?.userChoice
 if(choice?.outcome==='accepted')$('installNow').hidden=true
}
$('install').hidden=installed
{
 const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1,android=/Android/.test(navigator.userAgent)
 $('onIphone').hidden=android||apple&&pad
 $('onIpad').hidden=!(apple&&pad)
 $('besides').hidden=!pad
 $('onAndroid').hidden=apple
 $('onDesk').hidden=apple||android
}
$('asApp').querySelector('button').onclick=()=>{store('noHint',1);$('asApp').hidden=true}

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
 u.hash=current||['flight','crosscountry','maneuvers','oral','numbers'].includes(page)?location.hash:['resources','app','references'].includes(page)?page:system==='cabin'&&page==='hangar'?'hangar/cabin':'hangar'
 const view=current&&viewName(current,location.hash.split('/').slice(2).join('/'))
 // A phone has a share menu of its own.
 if(navigator.share&&matchMedia('(pointer: coarse)').matches){navigator.share({title:document.title,url:u.href}).catch(()=>{});return}
 try{
  await navigator.clipboard.writeText(u.href)
  say((leg?.q||page==='oral'&&!current&&!$('question').hidden?'Oral question':leg?leg.p.name+', step '+leg.n:current?current.name+(view?' · '+view:''):{flight:'Flight',maneuvers:mv?.m.name??'Maneuvers',crosscountry:'Map exercise',oral:'Oral',resources:'Resources',numbers:'Numbers',references:'References',app:'App'}[page]??'Hangar')+' link copied')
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
