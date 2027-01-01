export const questions = [
  [
    'What does the blue lever control in the governing range?',
    'It sets the desired RPM by changing speeder spring preload. The governor adjusts oil flow to vary blade pitch as load or power changes.',
  ],
  [
    'Why cycle the propeller during the run-up?',
    'The change in RPM demonstrates pitch response and circulates oil through the hub. The school example uses three cycles at 2,000 RPM and returns to HIGH RPM. The flight manual wants a drop of 250 to 500 RPM [UNVERIFIED — check p.4A-22], the school’s checklist at most 500 RPM [UNVERIFIED — check p.86]. Source: the school’s training manual [UNVERIFIED — check p. 167]. The simulated drop is illustrative.',
  ],
  [
    'Why does nothing happen during the first part of the lever travel in the run-up?',
    'With the lever forward the governor asks for 2,700 RPM. The throttle gives only 2,000, so the blades already rest on the fine stop. The governor acts once the lever asks for less than 2,000.',
  ],
  [
    'Engine oil pressure is lost in flight. What do the blades and the tachometer do?',
    'Without hub pressure the spring and centrifugal twisting moment bias this propeller toward fine pitch. RPM can rise if power or airspeed is sufficient. Refer to the applicable AFM for procedures.',
  ],
  [
    'Both cases show a constant RPM number. How can you tell what is happening?',
    'Compare Frozen RPM display with Pitch jam. A frozen indication can stay at 2,400 while shaft speed and pitch change. With pitch jammed and added power the blade angle stays constant while shaft RPM changes. These examples isolate one fault at a time.',
  ],
  [
    'If the control is moved toward lower RPM, why might you briefly see “Overspeed”?',
    'The requested speed drops first. The propeller is still turning at the old speed. The flyweights now overcome the reduced spring load, the valve rises and more oil moves the blades coarser.',
  ],

  [
    'What does the blue lever actually move?',
    'The linkage changes speeder spring preload. More preload requires more flyweight force for balance, so the selected RPM rises. The governor meters oil to achieve the new speed.',
  ],
  [
    'Power increases while selected RPM stays fixed. Trace the correction.',
    'RPM starts to rise. Flyweights move out and lift the pilot valve. Pump oil enters the hub through the crankshaft. The piston and sliding blocks turn the blades coarser. Increased load brings RPM back down within the governing range.',
  ],
  [
    'Why might both snapshots show 21° while the oil flows in opposite directions?',
    'Pitch is a position. Oil flow changes that position. At the same angle, RPM above target calls for more pitch while RPM below target calls for less. Compare the two off-speed snapshots at the same target.',
  ],
  [
    'What keeps the piston still while the pump is turning?',
    'At balance the pilot valve blocks the hub port. Oil is held in the hub. Excess pump flow can recirculate through the pressure relief valve.',
  ],
  [
    'What happens if airspeed falls at fixed power and selected RPM?',
    'At first the local inflow angle decreases, increasing blade angle of attack at fixed pitch and RPM. In the normal range, load rises and RPM tends to fall. The governor releases oil for finer pitch. Try Slower airspeed.',
  ],
  [
    'At the fine stop, why might the engine stay below selected RPM?',
    'The blades cannot turn any finer. If the available power cannot sustain the selected RPM at this load, the governor has no more pitch travel to reduce it. The valve can still call for finer pitch.',
  ],
  [
    'Why is a pressure loss different from a jam?',
    'With pressure lost and oil free to escape, spring force and centrifugal twisting moment drive this design toward fine pitch. With pitch locked the blade angle stays fixed. Either can leave actual RPM far from selected RPM.',
  ],
  [
    'Is an overspeed indication here an operating limit exceedance?',
    'It only indicates RPM above the governor setting. Determine operating limits from the approved AFM for the specific installation and phase of flight.',
  ],
  [
    'Why does the blade need twist?',
    'Outer sections travel faster around the disc. For the same forward speed their inflow angle is smaller. Less blade angle toward the tip can keep local angles of attack closer together.',
  ],
  [
    'How can a straight piston stroke turn three blades?',
    'The piston moves three sliding blocks against offset pins. Each pin acts at a radius from the blade pitch axis. The resulting torque turns each root within its bearing.',
  ],
  [
    'Is blade angle the same as angle of attack?',
    'Blade angle uses the plane of rotation as its reference. Angle of attack uses local relative wind. Change true airspeed in Airflow and compare β, φ and their difference.',
  ],
  [
    'Which part senses airspeed or manifold pressure directly?',
    'Neither is the feedback signal in this mechanical governor. The flyweights respond to rotational speed. Airspeed and engine power disturb the balance through propeller load and shaft torque.',
  ],
];
questions.push(
 ['The engine has stopped firing. Must the governor pump be stationary?', 'No. A windmilling propeller can still drive the shaft. A stationary shaft cannot turn the pump. Rotation alone does not establish adequate oil pressure.'],
 ['Which oil pressure does the engine instrument show?', 'It indicates engine oil pressure. The governor has a separate gear pump that raises pressure locally. Do not read governor delivery pressure from the engine gauge.'],
 ['Does higher blade angle always mean higher RPM?', 'At the same power and airspeed, coarser pitch generally increases load and opposes a rise in RPM. The lever commands speed, not a fixed blade angle.'],
 ['Where does the oil go at the selected speed?', 'The pilot valve closes both paths at the propeller. Oil in the hub is trapped. The pump can recirculate through the relief path to its inlet.']
)
export const parts={
 fork:['hub','The actuator carries each pair of guide faces fore and aft. The sliding block between them turns a pin offset from the blade axis.'],
 coupling:['system','Oil passes through the crankshaft bore to the propeller. In the section the shaft is shortened to show the transfer into the hub.'],
 case:['system','The governor mounts on the upper left front of the IO-360-M1A crankcase. Toggle Casing to compare the installed housing and the section.'],
 flywheel:['system','The starter ring gear and its support sit behind the propeller hub. The engine shaft and propeller turn together. Here the section is indexed so you can inspect the bore.'],
 blade:['prop','Each blade pivots about its long axis. Change selected RPM, then compare blade angle at 75% radius with the relative wind in Airflow.'],
 tip:['air','A section near the tip moves farther in one revolution. Compare 40% and 90% radius to see how rotational speed changes the local inflow angle.'],
 cover:['prop','The spinner streamlines the hub. Use Explode to separate it from the front support and aft bulkhead. This display exaggerates the clearance.'],
 bulk:['prop','The rear spinner bulkhead mounts behind the hub and supports the aft edge of the spinner.'],
 plate:['prop','The front support locates the spinner around the forward end of the hub. Its fasteners are shown schematically.'],
 hub:['hub','The housing supports three blade bearings and the hydraulic mechanism. The near blade is omitted in section so you can follow the piston.'],
 ferrule:['root','The split inner race seats on this metal sleeve. The balls allow pitch change while retaining the blade in the hub. Watch the offset pin as the blade turns, even with inspection spin off.'],
 balls:['root','The bearing lets the ferrule rotate about its own axis and helps retain the blade against centrifugal loading.'],
 pin:['root','The pin is offset from the blade axis. A fore-and-aft force here creates torque about the blade axis.'],
 block:['root','The plastic block moves with the piston while allowing the pin to slide across the slot. The pin follows an arc as the blade pivots.'],
 piston:['hub','Oil acts against the piston face. The resulting axial stroke displaces all three sliding blocks. A jam can hold pitch despite a valve command.'],
 spring:['hub','The preloaded return spring biases the blades toward fine pitch. Centrifugal twisting moment assists while turning. This is separate from the speeder spring.'],
 stop:['hub','The stop limits travel. Once a mechanical stop is reached, oil routing alone cannot keep RPM at the target.'],
 chamber:['hub','Pressure in the cylinder moves the piston toward coarse pitch. With both ports closed, trapped oil holds pitch. Color indicates routing, not a measured pressure.'],
 shaft:['system','Governor oil travels through the hollow crankshaft to the hub. The same passage carries return flow from the propeller.'],
 gallery:['system','One oil passage connects the valve and hub. Amber shows feed, green shows return. A stationary amber column can be trapped oil.'],
 lever:['governor','The cockpit propeller control moves this arm. Drag the blue handle vertically or use the RPM slider. More spring preload selects a higher speed.'],
 speeder:['governor','The lever changes spring preload. This spring presses down on the pilot valve against the upward pull from the rotating flyweights.'],
 weights:['governor','Shaft speed changes centrifugal force. When actual RPM exceeds the selection, the weights move out and lift the valve.'],
 valve:['governor','The pilot valve connects the hub either to pressurized oil or to the sump. At balance it blocks both paths.'],
 pump:['pump','A drive from the engine turns the governor gear pump. Diamond AMM 61-20-00 lists 270–340 psi at this pump. That is separate from engine oil pressure.'],
 relief:['pump','The relief valve limits pump pressure. When the hub port closes, oil recirculates to the pump inlet. Excess flow can also bypass during pitch changes.'],
 outlet:['governor','Pump oil reaches the pilot valve. When the valve opens the hub feed, oil moves through the crankshaft. At balance the relief loop takes pump output back to the inlet.'],
 inlet:['pump','Engine oil enters the governor pump. Follow the spaces between each pair of teeth around the outside of the gears.'],
 drive:['pump','The driven shaft turns this gear and the meshing idler. Oil travels around the outside in tooth pockets. Meshing teeth displace it at the outlet.'],
 idler:['pump','Contact with the drive gear turns the idler in the opposite direction. Neither gear rotates at zero shaft speed.'],
 drain:['pump','When the pilot valve moves down, oil can leave the hub and return to the engine sump. Compare this with the short relief loop.']
}
export const tour=[
 ['prop','Start at the blades','Turn the assembly with a drag. Select Explode to separate the spinner and supports. Each of the three blades can turn about its root.','prop'],
 ['system','Trace one oil path','Follow the crankshaft from the valve at right to the piston at left. The path carries oil both ways. At balance, the valve traps the oil.','on'],
 ['governor','Select lower RPM','The lever unloads the speeder spring. At the same shaft speed the weights now win. The green valve land rises. Press Resume to follow the response.','over'],
 ['hub','Watch oil enter','Resume to watch oil fill the hub, move the piston and compress the return spring. A coarser blade absorbs more power at the same RPM.','over'],
 ['root','From slide to rotation','Select the offset pin or resume. The sliding block drives a pin off the blade centerline. This turns the ferrule in its bearings.','over'],
 ['pump','Close the hub port','When speeds match, the hub oil is trapped. The gears keep turning. Follow the green relief path back to the inlet.','balanced'],
 ['system','Ask for more RPM','With the spring pressing harder, the valve opens return. Resume. Oil leaves the hub and the blades turn finer.','under'],
 ['air','Compare blade stations','Move the radius slider. Farther from the center the section travels faster. Watch the local inflow angle change.','balanced'],
 ['trend','Separate cause from symptom','The instrument is frozen in this scenario. Observe the shaft respond to a lower selection while the displayed RPM stays fixed.','tach'],
 ['hub','Trace a pressure loss','Watch the pitch move toward fine as the hub drains. Compare with Pitch jam in the scenario menu, where blade angle stays fixed.','loss'],
 ['system','Check the drive','Watch the shaft stop, then try Windmill. Follow the difference between a stopped engine and a rotating shaft without combustion.','stop']
]
export const guide=`<h2>From RPM selection to blade pitch</h2>
<p>Move the RPM lever or change power. Read the four stages below the model from left to right. Select one to zoom in. All eight views follow the same simulation.</p>
<h3>Study the motion</h3><p>Spin displays slow rotation for inspection in Propeller and Governor. Section views index the rotor so you can see travel. Pause holds time. Step advances 0.2 model seconds. Stop shaft removes drive and allows a coast-down. Engine restores the running example without simulating a start procedure.</p>
<p>Underspeed, On speed and Overspeed hold three examples at the same initial pitch. Resume to watch the correction. Run a scenario starts a fresh example. Inject fault adds a fault to the current state. Reset returns to cruise.</p>
<h3>Viewpoints</h3><p>The overview is an indexed section of the front case, with the spinner removed and blades shortened. Casing closes the section. The governor is on the aircraft’s upper left. Governor turns the unit upright for study. Oil pump looks toward the drive pad. Spin turns the rotating group at a reduced display speed. Clear Spin for a stationary inspection.</p>
<p>In Propeller, choose Nose or Pilot to sight along the shaft. The top blade moves to the pilot’s right. It appears to turn clockwise from the cockpit and counterclockwise from in front. Close up shows the spinner fit. Combine it with Explode to see both supports.</p>
<h3>Read the oil paths</h3><p>Select Oil path to add direction arrows and engage ¼ speed. Blue marks the oil supply to the pump. Amber marks boosted oil and oil held in the hub. Green marks return or bypass. Arrows show direction, including in a paused snapshot. On speed, follow the small relief loop in Oil pump. A hub pressure loss assumes a leak, shown in red. The leak location is illustrative. The engine oil pressure indication is separate from governor pressure.</p>
<h3>Controls</h3><p>Drag to orbit, pinch or scroll to zoom. Select labels or parts. Keys 1–8 select views, Space pauses, L toggles labels and H centers the camera. Drag the blue control arm vertically in Governor. Right-drag or use two fingers to pan.</p>
<details open><summary>Installation and limits</summary>
<p>DA40-180 · Lycoming IO-360-M1A · MT MTV-12-B/183-59b. Nominal diameter 1.83 m. Blade angle 11°–30° at 75% radius. Maximum takeoff and continuous speed 2,700 RPM. Above the selection and above the operating limit mean different things.</p>
<p>Single-acting oil-to-coarse example. Governor installations vary. The governor and passages are enlarged for inspection. The gears and weight carrier use the Lycoming 0.947 drive ratio. Internal dimensions, gallery shapes, tooth counts, blade profile, twist, finishes, timing and loads are illustrative. The pitch stops apply to the 183-59b training example. No measured pressure, transient loads, induced velocity, start logic or aircraft performance prediction. Windmilling represents one assumed airflow drive. This model does not determine flight or maintenance actions.</p></details>
<details><summary>Sources and applicability</summary>
<p>Diamond DA 40 Series AMM 6.02.01 Rev. 7, 61-10-00 pp. 1–2 and 61-20-00 pp. 1–4, plus 61-10-00 Figs. 1–2 and 61-20-00 Figs. 1–2. The Rev. 7 installation text also describes 180-17 variants. Its shared mechanism is used here. The 183-59b limits come from the school manual.</p>
<p>The school’s training manual, §1.3 [UNVERIFIED — check pp. 8–9] and the before-takeoff check [UNVERIFIED — check p. 167]. A cycle of the exercise counts when the drop is 250 to 500 RPM, as in the flight manual [UNVERIFIED — check p.4A-22]. Verify the aircraft-specific AFM, supplements and school checklist before flight.</p>
<p><a href="https://www.mt-propeller.com/userdata/Service-Documents/Operation-Manuals/e-124.pdf#page=24" target="_blank" rel="noopener">MT E-124 §4.1 · hub and blade retention</a> · <a href="https://www.mt-propeller.com/userdata/Service-Documents/Operation-Manuals/e-124.pdf#page=102" target="_blank" rel="noopener">MTV-12-B section P-199-1-B</a></p><p><a href="https://www.mt-propeller.com/userdata/Service-Documents/Operation-Manuals/e-1048.pdf" target="_blank" rel="noopener">MT E-1048 §4 · governor, Fig. 7</a></p><p>Lycoming 60297-36, (L)IO-360-M1A Operation and Installation Manual, §§ I–II. Propeller rotation, drive ratio and mounting pad.</p></details>`
