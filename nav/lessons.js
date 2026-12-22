// Each case specifies an initial snapshot, a prediction, its explanation and a hands-on experiment.
const ils={nav1:2,stby1:0,brg:0,dme:0,x:.13,y:-5,alt:1480,tas:80,sel:2000}
const gps={source:0,x:.45,y:-8,brg:3,dme:0}
const arc={turn:-1,startArc:true,radius:20,alt:3000}
const autopilot={ap:true,fd:true,latMode:'HDG',vert:'ALT',alt:2000,sel:3500}
const lessons=[
 ['VOR','VOR & CDI','Compare the fixed-card CDI with the rotating G1000 HSI. Drag the airplane around SAC or change the selected course.',
 'G1000 Pilot’s Guide pp. 58–60, 105–107 · FAA IFH Ch. 9 · AIM 1-1-3',
 'Radials are bearings from the station. The course arrow selects an oriented line through it. A TO or FROM flag describes that course at your position, regardless of where the nose points. The course is to your left when the needle moves left with the selected course pointing ahead. Flying its reciprocal with an unchanged OBS can give reverse sensing on a conventional CDI. This example uses ±10° full scale, five dots on the round CDI and two on the HSI. The cone, OFF sector and radio failures are teaching approximations.',
 [
 ['Which side?',{},'You are east of the 180 radial with 360° selected. Where is the desired course?',['Left, with TO','Right, with FROM','Centered, with TO'],0,'The station is northwest of you. Looking north, the course line is on your left. Turn the heading knob without moving. The fixed CDI and flag stay put.'],
 ['Reverse sensing',{hdg:180},'The nose now points south with 360° still selected. What changes on the conventional indicator?',['TO becomes FROM','The needle reverses','Neither changes'],2,'Position and OBS are unchanged. Select the reciprocal course to picture outbound travel. Watch both the deflection and flag change.'],
 ['Station passage',{x:0,y:-.55,alt:4500},'Fly straight over SAC. What should you expect as you pass the station?',['A constant TO flag','A brief ambiguity, then FROM','A glideslope indication'],1,'Bearing is unreliable near the station. Run at 8× and watch the CDI disappear briefly in the simulated cone. Establish passage using the flag change and supporting cues.']
 ]],
 ['HSI','HSI interpretation','Separate aircraft heading, selected course, bearing pointer and ground track. Try rotating only the heading.',
 'G1000 Pilot’s Guide pp. 53–62 · FAA IFH Ch. 9',
 'The top index reads magnetic heading. The cyan bug shows selected heading, the hollow magenta diamond is ground track, and BRG1 points at the selected station or fix. The green single-line arrow is NAV1, double line NAV2. GPS uses magenta. Cross-check the source before interpreting a deflection. BRG and DME may be selected independently of the CDI. This trainer uses the 360° rose.',
 [
 ['Four different directions',{x:-4,y:-5,crs:45,hdg:70,bug:40,wind:24,from:160},'What does the magenta diamond on the rose represent?',['Selected course','Ground track','Bearing to the VOR'],1,'Wind changes ground track while the heading index stays on the nose. Set wind speed to zero and compare the diamond with the index.'],
 ['Independent receivers',{source:2,x:-3,y:0,hdg:117,crs2:112,brg:1,dme:2},'The HSI shows VOR2. Does BRG1 have to point to LIN?',['Yes, always','Only if the CDI is centered','No, BRG1 is independently selected'],2,'The pointer starts on SAC and the course uses LIN. Select NAV2 for BRG1 and compare both distances with the chart.'],
 ['GPS versus VOR',{...gps,hdg:35,bug:70,wind:18,from:270},'Press CDI once from GPS with SAC tuned on NAV1. What appears?',['Green VOR1','Magenta LOC1','GPS OBS'],0,'CDI cycles GPS, NAV1, NAV2. The active frequency determines VOR or LOC. Watch the arrow color and source label before using deviation.']
 ]],
 ['ILS','ILS · localizer & glide slope','Fly the synthetic runway 36 front course. Compare the HSI needle and green G diamond with the approach profile.',
 'G1000 Pilot’s Guide pp. 51–52, 58–60, 415, 422–423 · AFMS pp. 10–11 · FCTM §6.2.6 · FOM §7.12 · AIM 1-1-9',
 'The LOC beam narrows toward the runway. Our 3° slope originates 1,000 ft beyond a zero-elevation threshold. The localizer is 1.5 NM beyond it with 700 ft total width at the threshold. These are example dimensions. The 1.4° vertical beam is represented by ±0.7° full scale. Fly the charted intercept altitude and identify a valid signal. Never descend on an absent glide slope. The synthetic front course has no published fixes, clearance or minima.',
 [
 ['Right and low',ils,'The airplane is right of centerline and below the path. Which indications agree?',['LOC right, G down','LOC left, G up','Both centered'],1,'The indicators show the path relative to you. Use Center LOC, then On slope. Compare the descent rate at two groundspeeds.'],
 ['Intercept from below',{...ils,x:0,y:-7,alt:1800},'Maintain altitude inbound. How will the diamond move as the path reaches you?',['From above toward center','From below toward center','It stays fixed'],0,'At constant altitude the sloping path comes down to the airplane. Run the clock and compare the profile with the diamond. This is a geometry demonstration only.'],
 ['Glide slope lost',{...ils,x:0,fail:'gs'},'The vertical indication disappears. Is the localizer still usable as lateral guidance in this case?',['No, both failed','GPS supplies an ILS slope','Yes, lateral guidance remains'],2,'The localizer and glide slope are separate. A functioning localizer alone cannot support an ILS descent. Any alternative requires an authorized procedure, clearance and applicable minima.'],
 ['Wrong source',{...ils,source:0,leg:0},'NAV1 is tuned to I-LAB. Is the magenta bar showing localizer guidance?',['Yes, the frequency is tuned','No, GPS is selected','Yes, when centered'],1,'Tuning alone does not select the source. Use CDI to display LOC1. Check the identification, course, scale and vertical indication.']
 ]],
 ['GPS','GPS & RAIM','Separate position, integrity monitoring and prediction. Use synthetic satellite conditions and compare flight phases.',
 'AFMS 190-00492-11 §3 · AFMS Rev. 9 pp. 10, 17–18 · Pilot’s Guide pp. 61–64, 244–245 · AIM 1-1-17, 1-1-18',
 'RAIM tests consistency. Conventional detection needs at least five satellites, or four with barometric aiding. Fault detection and exclusion needs at least six, or five with aiding. A count alone does not establish geometry, integrity or approval. Prediction is a separate planning function on AUX – GPS Status. Real predictions use waypoint, date, time and satellite data. Here the outcome is injected for training. There is no live almanac, WAAS computation or integrity assurance.',
 [
 ['Changing sensitivity',{...gps,phase:'ENR'},'Keep cross-track distance constant and change ENR to TERM. What happens?',['Deflection doubles','Deflection halves','No change'],0,'Auto enroute full scale is 2 NM and terminal is 1 NM in the supplied Pilot’s Guide. Final here is a separate legacy AFMS exercise. Modern approach scaling varies by procedure and phase.'],
 ['Position without integrity',{...gps,sats:4,phase:'ENR'},'Four satellites, good geometry and no baro aiding. Can you have a position without conventional RAIM?',['No position possible','Yes, without redundant measurements','Four always provide FDE'],1,'A position can exist without a redundant measurement. Enable baro aiding, then degrade geometry. The AFMS calls for an independent position check every 15 minutes if continuing GPS enroute under RAIM UNAVAIL.'],
 ['Before the FAF',{...gps,x:.1,phase:'FAF',geometry:'poor'},'The approach did not acquire the required integrity by the FAF. Can you descend on the GPS approach?',['Yes if the track is stable','Yes for five minutes','No, do not initiate descent'],2,'For this AFMS example RAIM is required at the FAF. Follow the applicable missed approach and ATC guidance. A visible CDI is insufficient. See AIM 1-1-17 for pre-FAWP routing.'],
 ['Loss on final',{...gps,x:.09,phase:'FINAL',fault:'raim'},'RAIM is lost after the final approach waypoint. What do you do?',['Execute the missed approach','Follow the CDI for five more minutes','Continue as a WAAS approach'],0,'The GPS approach is no longer active. The CDI reverts to 1 NM sensitivity and may still provide missed approach guidance. Fly the missed approach and use other approved navigation and ATC guidance. AFMS 190-00492-11 §3.']
 ]],
 ['Hold','Holding entries','Set inbound course, arrival heading and turn direction. The sector picture uses the arrival position. For parallel and teardrop entries the dashed ray shows the initial outbound direction.',
 'FCTM §§6.1.4, 6.2.5, pp. 147–150 · FAA AIM 5-3, Holding, Fig. 5-3-8',
 'The standard right-turn diagram has 180° direct, 70° teardrop and 110° parallel sectors. Mirror it for left turns. These are recommended entry sectors. On an exact boundary discuss the adjacent options. The racetrack is an idealized still-air reference, not protected airspace. The heading selector sets the arrival snapshot. The timer and airplane are then flown manually. Published distance legs override timing exercises.',
 [
 ['Direct entry',{...gps,arrival:25},'Inbound 360°, right turns, heading 025° to the fix. Which entry sector?',['Parallel','Direct','Teardrop'],1,'Cross the fix and follow the holding pattern. Review the five Ts and EFC against available holding fuel. Try the tracing overlay, then fly the turn by hand.'],
 ['Teardrop entry',{...gps,arrival:145},'Inbound 360°, standard turns, arrival 145°. Which initial outbound heading illustrates a teardrop in still air?',['210°','180°','150°'],2,'The outbound reciprocal is 180°. Aim 30° into the holding side for the teardrop, then turn in the direction of the hold to intercept inbound.'],
 ['Parallel entry',{...gps,arrival:235},'What is the initial parallel heading for a standard 360° inbound hold?',['180°','150°','360°'],0,'Parallel the holding course outbound on the nonholding side for one minute, then return to the fix or intercept inbound. Compare the dashed ray with the racetrack.'],
 ['Left turns',{...gps,arrival:215,turn:-1,wind:12,from:90},'Mirror a right-turn teardrop across a north inbound course. Which side is the hold on now?',['East','West','North'],1,'Facing inbound, the holding side is left or west. The no-wind teardrop is 210°. Watch how wind affects actual track and time.']
 ]],
 ['DME arc','DME arcs','Compare station bearing, slant range and radial. Turn and twist in ten-degree steps or explore a lead-in from outside the arc.',
 'FCTM §6.2.7, pp. 154–155 · FAA AIM 1-1-7 · Pilot’s Guide pp. 56–58',
 'DME measures slant range. The plan-view radius is smaller at altitude. A changing station bearing with nearly constant DME is expected on an arc. The FCTM example uses a 0.5 NM entry lead. Lead for the exit radial depends on arc radius and groundspeed. The two leads measure different things. Turn and twist are instantaneous teaching steps. Use bank and the clock for continuous turns.',
 [
 ['Turn ten, twist ten',arc,'North of SAC, arcing west on 20 DME. After heading 270°, which radial comes next?',['010°','350°','090°'],1,'Start with 350° set. At CDI center, turn 10° left and twist to 340°. Repeat in still air and watch range. The method approximates a circle with short legs.'],
 ['Entry lead',{radius:10,x:0,y:11.2,hdg:180,crs:180,turn:1},'Inbound to a 10 DME arc, when does the FCTM example start the turn?',['10.5 DME','10.0 DME','9.5 DME'],0,'The school example leads by 0.5 NM. Monitor DME rather than the horizontal grid. Compare with another groundspeed.'],
 ['Station overhead',{radius:5,x:0,y:0,alt:6076,hdg:90},'Directly over a sea-level DME at 6,076 ft. What distance is indicated?',['0 NM','6 NM','About 1 NM'],2,'DME includes vertical separation. Overhead the VOR bearing is unreliable while the range is approximately one nautical mile.']
 ]],
 ['Intercept','Radial intercepts','Choose a radial and direction. Set the intercept heading, run time, then turn onto a wind-corrected heading as the CDI closes.',
 'FAA IFH Ch. 9 · FCTM §6.1.4 · G1000 Pilot’s Guide pp. 58–60',
 'An inbound course is the reciprocal of the radial. An outbound course matches it. The intercept assistant computes a ground track toward the selected line and adds a wind correction. Compare your station side with the requested radial. A centered needle on the reciprocal side of the station can still be the wrong radial. Lead the rollout for your turn rate. The simulator makes no obstacle or clearance assessment.',
 [
 ['Inbound to SAC',{x:2,y:-10,hdg:330},'Which course tracks inbound on the 180 radial?',['180°','360°','090°'],1,'Set 360° TO. With the aircraft east of course, a 330° track closes from the right. Try Intercept, run time and watch the needle move before selecting Track.'],
 ['Outbound in wind',{x:-1.8,y:5,crs:0,hdg:30,wind:18,from:270,outbound:true},'Tracking northbound with wind from the west. Which way must the nose point to hold the radial?',['West of north','East of north','Exactly north'],0,'The wind pushes east, so the correction is west. Tracking cancels continuing drift. Pointing at a station alone does not hold a course.']
 ]],
 ['Wind','Wind correction','The triangle joins the air vector and the wind vector tip to tail. Set a desired track and compare your actual path with the required crab.',
 'FAA Pilot’s Handbook Ch. 16 · FCTM §4.8.4',
 'The wind direction is where the wind comes from. All directions in this exercise use a common magnetic reference. Positive crosswind means wind from the right. Positive headwind reduces speed along the desired track. The angle that cancels drift is arcsin(crosswind ÷ TAS). Landing alignment and the wind triangle are different exercises. This page gives no landing or solo limits.',
 [
 ['Crosswind from the right',{...gps,wind:20,from:90,hdg:0,x:0},'At 100 kt TAS, wind 090° at 20 kt, desired track 360°. What heading offsets drift?',['348°','360°','About 012°'],2,'A 20 kt right crosswind needs about 11.5° of correction into wind. Apply correction and compare actual track with heading.'],
 ['Quartering tailwind',{...gps,wind:25,from:225,x:0},'On a northbound track what does wind from the southwest contribute?',['Tailwind and drift right','Headwind and drift right','Tailwind and drift left'],0,'The wind blows northeast. Crab left to cancel the eastward component. Compare corrected groundspeed with TAS.']
 ]],
 ['Compass','Magnetic compass','Compare a liquid compass with the AHRS magnetic heading. Change heading, bank, acceleration or hemisphere. The bowl is a qualitative dip model.',
 'FAA Instrument Flying Handbook Ch. 5 · FAA Pilot’s Handbook Chs. 8, 16',
 'Variation relates true and magnetic north. Deviation is installation error. Here positive deviation adds to magnetic heading to get the displayed compass value. In the northern hemisphere a compass lags a turn through north and leads through south. Acceleration appears as a turn north on east or west headings and deceleration as south. Dip effects reverse in the southern hemisphere. The model excludes damping and local field anomalies. It cannot supply rollout lead angles.',
 [
 ['Accelerate east',{hdg:90,accel:1,brg:0},'In the northern hemisphere, accelerate on 090° with wings level. What does the magnetic compass suggest?',['Turn north','Turn south','No dip error'],0,'ANDS means accelerate north, decelerate south. The apparent turn does not require a heading change. Select steady speed to isolate deviation.'],
 ['Turning through north',{hdg:350,bank:15,brg:0},'In a right turn approaching north in the northern hemisphere, what happens?',['Compass leads','Compass lags','AHRS must fail'],1,'UNOS is a northern-hemisphere memory aid for undershooting north and overshooting south when using the magnetic compass. Compare turns near south and reverse hemisphere.']
 ]],
 ['AFCS','GFC 700 · optional','Operate the flight director and autopilot. Read the mode strip after every change. White means armed, green means active. Run time to fly a capture.',
 'G1000 Pilot’s Guide §§7.1–7.5, pp. 395–425 · AFMS Rev. 9 pp. 10–11',
 'The GFC 700 is one optional installation. FD bars are commands. The AP follows them only when engaged. The GFC 700 guide describes navigation capture inside one dot, and arming outside one dot. The lab uses simplified capture laws and wings-level intercepts. NAV tracks lateral guidance. APR on a valid front-course ILS can arm LOC and GS. For this lesson select the source manually. No back course, loaded RNAV approach, VNV, ESP, CWS, trim logic or autothrottle is simulated.',
 [
 ['Director or autopilot?',{fd:true,latMode:'HDG',bug:35,hdg:0,x:0},'HDG and PIT are active. There is no green AP. Who moves the controls?',['The heading bug','The pilot','The servos'],1,'Start time. The magenta command bars ask for a turn. The airplane remains level until you bank manually or engage AP. Press AP DISC to return to hand flying.'],
 ['Capture a GPS leg',{...gps,...autopilot,x:1,y:-12,hdg:330,phase:'TERM',arm:'GPS'},'With HDG active and GPS white, which mode is steering?',['GPS','Both equally','HDG'],2,'The airplane follows the bug until capture. Run at 8× and watch GPS replace HDG. Cycle CDI after capture to observe reversion to ROL.'],
 ['Coupled ILS',{...ils,...autopilot,x:.48,y:-8,hdg:340,arm:'LOC',gsArm:true},'LOC and GS are white. Which guidance is currently flying the airplane?',['HDG and ALT','LOC and GS','GPS and PIT'],0,'Run at 8×. Localizer captures first, followed by glide slope from below. Compare NAV with APR and remove the GS signal. Observe the vertical mode reversion.'],
 ['Climb and capture',{...autopilot,vert:'VS',vsRef:600,vs:600,alts:true,sel:3000},'What does a white ALTS mean next to VS?',['Already holding altitude','Selected altitude capture armed','Glide slope armed'],1,'Watch VS transition through ALTS into ALT. Compare FLC, which controls airspeed with pitch. Change the power margin in FLC to change climb capability.']
 ]]
]
// The GFC 700 lesson stays in the source for the model tests. This airplane has no autopilot, so it is not shown.
const afcsLesson=lessons.pop()
