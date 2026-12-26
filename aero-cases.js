// A number selects a lesson preset. An array gives [mode, ...inputs] in lesson units.
// Preserve case order. Classroom links use one-based case numbers within each lesson.
const cases={
 cg:[
  ['Moving the bags', [0,101.8,2400,0], [0,102.1,2400,0],
   'Preflight. The airplane weighs 2,400 lb and the CG is at 101.8 in. Imagine moving a 30 lb bag 24 in aft. The distances are hypothetical.',
   'What happens to the loading?',
   ['Same CG because weight is unchanged','CG shifts to 102.1 in, beyond the aft limit','CG shifts forward to 101.5 in'],1,
   'The bag adds 30 × 24 = 720 lb·in of moment. Divide by 2,400 lb to get 0.30 in of aft movement. The new CG is 0.10 in past the 102.0 in limit.',
   'Stop before flight. Revise the loading and check the actual stations, baggage limits, takeoff and landing conditions using the aircraft records.',
   'DA40 FCTM [UNVERIFIED — check §§1.6–1.7] · FAA Weight & Balance Handbook, Ch. 1'],
  ['Two flights, same CG', [0,95,2100,0], [0,95,2400,0],
   'Two sample load sheets both show a 95.0 in CG. One weighs 2,100 lb, the other 2,400 lb. Compare them on the plot.',
   'Does the heavier one still meet the flight CG limits?',
   ['Yes, the same arm always works','No, the aft limit moved forward','No, the forward limit moved aft'],2,
   'The forward boundary stays at 94.5 in through 2,161 lb, then slopes aft. At 2,400 lb it is about 96.03 in. The heavier example is roughly 1.03 in too far forward.',
   'A familiar CG arm alone cannot clear a flight. Plot the arm and weight together. Resolve this loading discrepancy before departure.',
   'DA40 FCTM §§1.6–1.7 [UNVERIFIED — check p.11–12]'],
  ['Rotation and flare', 1, 3,
   'At 2,400 lb, compare a forward CG at 96.5 in with a proposed loading at 95.0 in. Think about raising the nose as speed decreases in the flare.',
   'Which control margin is most at risk with the proposed load?',
   ['Nose-up elevator authority','Rudder authority in cruise','Nose-down elevator authority'],0,
   'The wing lift acts farther behind the CG. Balancing the greater nose-down moment usually takes more tail downforce. At low speed even full nose-up elevator may be insufficient.',
   'The proposed load is outside the envelope. Correct it on the ground. Extra trim cannot make this an approved loading.',
   'DA40 FCTM [UNVERIFIED — check §1.7] · FAA Weight & Balance Handbook, Fig. 1-3'],
  ['Same weight, different feel', 1, 2,
   'Two in-limit loadings weigh 2,400 lb. The CG moves from 96.5 to 101.5 in. Compare the same small increase in angle of attack after a gust.',
   'What changes with the more aft CG?',
   ['Greater restoring moment and heavier controls','Less restoring moment and lighter pitch forces','No difference until a limit is crossed'],1,
   'The CG is closer to the neutral point, so the restoring moment is weaker. Select Pitch response. A flatter line means less nose-down response to the same positive AOA disturbance.',
   'Expect greater pitch sensitivity and less natural help lowering the nose after a disturbance. Compare small pitch corrections and trim changes with your instructor.',
   'FAA Pilot’s Handbook, Ch. 5 · DA40 FCTM [UNVERIFIED — check §1.7]'],
  ['Cruise and stall margin', [1,96.5,2400,0], [2,101.5,2400,0],
   'Compare trimmed flight at the same speed, weight and configuration. Both CG positions are inside the limits. Move aft and watch the gold tail arrow.',
   'What tradeoff would you expect?',
   ['Less drag and greater pitch stability','More wing lift required and less drag','Less trim drag and less pitch stability'],2,
   'With less tail downforce, the wing carries less extra load. Induced drag and required AOA generally fall. This can improve cruise efficiency and slightly lower the 1 g stall speed.',
   'Lower stall speed and easier stall recovery are different things. Farther aft there is less restoring tendency. Beyond the aft limit, recovery may be impossible.',
   'FAA Pilot’s Handbook, Ch. 5 · FAA Weight & Balance Handbook, Ch. 1']
 ],
 flow:[
  ['A gust during airwork',[0,13,35,1],[0,19,35,1],
   'In airwork, the relative wind changes quickly. Airspeed is momentarily unchanged as angle of attack (AOA) rises from 13° to 19° in this model.',
   'What happens as the wing passes its critical AOA?',
   ['More lift at every higher angle','Lift drops as separation spreads','No stall until airspeed falls'],1,
   'Past the peak lift coefficient, separated flow grows and lift declines even at the same speed. The model uses 15° as a teaching example. The DA40 critical angle is not specified here.',
   'Airspeed alone cannot tell you the AOA margin. Treat stall cues seriously even above a published one-g stall speed. Discuss unloading the wing with your instructor.',
   'FAA Pilot’s Handbook, Ch. 5 · FAA Airplane Flying Handbook, Ch. 5'],
  ['Slowing on downwind',[0,6,55,1],[0,6,55,.8],
   'A training airplane slows by 20%. For an instant its AOA, air density and configuration stay fixed.',
   'How much of the original lift remains?',
   ['64%','80%','100%'],0,
   'Lift varies with speed squared when the lift coefficient is unchanged. The ratio is 0.8 × 0.8 = 0.64. Compare the two lift readings. Each is measured against the same reference.',
   'To maintain level flight at a lower speed, the wing needs a higher lift coefficient. Watch how pitch, power and trim change as you slow during dual instruction.',
   'FAA Pilot’s Handbook, Ch. 5']
 ],
 prop:[
  ['Climb after takeoff',[1,95,2,0],1,
   'Compare two snapshots at high power. The propeller disc meets the airflow at a larger positive angle in the second snapshot.',
   'Viewed from the cockpit, which blade produces more thrust?',
   ['The rising left blade','Both stay equal','The descending right blade'],2,
   'For this clockwise propeller the descending right blade sees a greater effective angle of attack. More thrust on the right yaws the nose left.',
   'In the climb, compare the outside reference with the coordination indication. Adjust for the actual tendency as speed and power change. The arrows give no rudder setting.',
   'FAA Pilot’s Handbook, Ch. 5 · P-factor'],
  ['Power and roll',[2,30,0,0],2,
   'During a power increase, isolate the reaction to the propeller shaft torque. The example excludes the wake and asymmetric thrust.',
   'Which motion does the reaction directly produce in flight?',
   ['Roll left','Yaw left','Roll right'],0,
   'The propeller is driven clockwise from the pilot’s view. The equal and opposite torque on the airframe acts about the longitudinal axis, rolling it left.',
   'Use the horizon to notice a bank change and a distant reference to notice yaw. On the runway, unequal wheel loading can also contribute to a yaw tendency.',
   'FAA Pilot’s Handbook, Ch. 5 · Torque'],
  ['Wake on the fin',[3,25,6,0],3,
   'As power increases at low speed, the helical propeller wake strengthens. Follow the spiral back to the fin.',
   'What does pressure on the left side of the fin do?',
   ['Moves the tail left and nose right','Moves the tail right and nose left','Only changes pitch'],1,
   'A sideways force behind the CG creates a yawing moment. The fin moves right, turning the nose left. This occurs even with symmetric blade thrust.',
   'When power changes on a go-around, monitor heading and coordination as well as pitch. Select All in Explore to see the other moments acting together.',
   'FAA Pilot’s Handbook, Ch. 5 · Spiraling slipstream'],
  ['Changing pitch rate',[4,80,4,0],[4,80,4,9],
   'Compare a steady pitch attitude with a nose-up pitch rate at the same propeller RPM. Only the gyroscopic reaction is shown.',
   'What happens to this one yaw component?',
   ['It remains zero at constant RPM','It acts left whenever the nose is high','It acts right while pitching up'],2,
   'Reorienting the rotating disc takes torque. With a clockwise propeller seen from the cockpit, pitching up gives a right yaw reaction. Pitching down reverses it.',
   'The effect stops when pitch rate returns to zero. The combined yaw can still be left. Watch the actual nose movement against an outside reference.',
   'FAA Pilot’s Handbook, Ch. 5 · Gyroscopic action']
 ],
 spin:[
  ['Overshooting final',[0,11,-65],2,
   'A pilot overshoots a left base-to-final turn, skids with inside rudder and pulls back. The model holds a left yaw bias as AOA increases.',
   'What can happen if the wing stalls here?',
   ['A rapid roll and yaw to the left','A guaranteed wings-level stall','The skid protects the inside wing'],0,
   'In this example the left wing is more deeply stalled. It loses more lift and gains drag, reinforcing the yaw and roll. The animation is one possible outcome.',
   'The FCTM calls for a go-around on an overshoot. Forcing alignment with inside rudder and back pressure risks loss of control close to the ground.',
   'DA40 FCTM §§1.8, 5.4.4 [UNVERIFIED — check p.120–121]'],
  ['Two stalled wings',1,[1,17,65],
   'In the first snapshot both wings stall symmetrically. The second keeps the same mean AOA and adds a right yaw bias.',
   'Why can the second case develop autorotation?',
   ['The higher wing is always fully stalled','Stall plus yaw creates unequal wing forces','Any symmetric stall must spin'],1,
   'Different local angles give the two wings different lift and drag. The more deeply stalled wing drops and moves back. This can sustain rotation while the airplane descends.',
   'Separate the clues in your debrief. Which indicated high AOA and which indicated yaw? Review recognition and the approved procedures with your instructor. This is awareness only.',
   'DA40 FCTM [UNVERIFIED — check §1.8] · FAA Airplane Flying Handbook, Ch. 5']
 ],
 ground:[
  ['Floating past the aim point',2,3,
   'At the same wing height just above the runway, one approach arrives 20% faster than the reference. Weight is unchanged.',
   'How much extra kinetic energy must be dissipated?',
   ['20%','40%','44%'],2,
   'Energy grows with speed squared. 1.20² = 1.44. Near the surface, induced drag is already reduced. The energy readout changes even though the height-related drag fraction stays the same.',
   'A long float consumes runway. Monitor speed and touchdown area, then follow the applicable go-around criteria. The model does not predict landing distance.',
   'FAA Airplane Flying Handbook, Chs. 6 and 9'],
  ['Liftoff versus climb',2,0,
   'An airplane lifts off close to the runway. Compare one-tenth of a wingspan above the surface with free air at the same speed and lift.',
   'What happens as it leaves ground effect?',
   ['Induced drag increases','Weight increases','Induced drag keeps falling'],0,
   'Farther from the runway there is more downwash and induced drag for the same lift and speed. Less excess power remains for climb at a given power setting.',
   'Being airborne does not establish climb performance. Brief the approved takeoff speeds, runway and obstacles with your instructor before departure.',
   'FAA Airplane Flying Handbook, Ch. 6']
 ],
 yaw:[
  ['Entering a right turn',0,1,
   'The right wing starts down. Before rudder coordination the nose hesitates to the left. Compare the same roll input with coordinated rudder.',
   'Which wing initially causes the extra drag?',
   ['Right, because it descends','Left, because its aileron goes down','Both equally'],1,
   'The left aileron deflects down, increasing lift and drag on the rising left wing. That drag yaws the nose left. Coordinated right rudder offsets the tendency here.',
   'Look outside for the nose swinging opposite the intended roll, then cross-check the ball. The balance point in this model is illustrative.',
   'FAA Pilot’s Handbook, Ch. 6 · DA40 FCTM [UNVERIFIED — check §5.1]'],
  ['Rolling out of a right turn',0,2,
   'Compare the roll input entering a right turn with the opposite roll input used to level the wings. Both snapshots omit rudder.',
   'Which way is adverse yaw during the left roll input?',
   ['Right','Left','Always toward the low wing'],0,
   'During the roll to the left the right aileron goes down. Extra right-wing drag yaws the nose right. The model shows the roll input, not a continuous turn history.',
   'Coordinate the rollout as well as the entry. Reassess control pressure as the ailerons return toward neutral instead of holding the entry correction.',
   'FAA Pilot’s Handbook, Ch. 6 · DA40 FCTM [UNVERIFIED — check §5.1]']
 ],
 slip:[
  ['Left crosswind on final',2,1,
   'With a 10 kt wind from the left the nose is aligned with the runway, yet the airplane drifts right. Compare the wing-low example.',
   'What shows that the correction is working?',
   ['Heading alone is parallel to the runway','The airplane has zero slip angle','The nose stays aligned and drift stops'],2,
   'The upwind wing is low. The lateral component of air velocity offsets the wind while opposite rudder holds alignment. Ground track and heading can match despite a nonzero slip angle.',
   'Check alignment and lateral movement separately using the runway edges. The displayed bank angle is an illustration. Use the school technique and applicable limits.',
   'DA40 FCTM [UNVERIFIED — check §4.8.4] · FAA Airplane Flying Handbook, Ch. 9'],
  ['High on approach',[0,0,0],0,
   'In calm air a forward slip is demonstrated on a straight ground track. The left wing lowers and the nose turns right of the flight path.',
   'What changes in the forward slip?',
   ['Drag falls as bank increases','Drag increases while track stays straight','The ground track must follow the nose'],1,
   'The airplane presents more area to the airflow. More drag allows a steeper descent at a given airspeed. Opposite rudder offsets the heading while the ground track stays on the runway line.',
   'Compare the nose with the actual path over the ground. Discuss configuration restrictions, approach stability and when to go around with your instructor.',
   'DA40 FCTM [UNVERIFIED — check §4.8.7] · FAA Airplane Flying Handbook, Ch. 9']
 ],
 side:[
  ['A gust from the side',[0,0,1,1],0,
   'In level flight a gust makes the airplane slide to the right. The relative wind now comes from the right. You hold the controls still.',
   'What does the airplane tend to do by itself?',
   ['Roll right and turn the nose left','Roll left and turn the nose right','Stay level and turn the nose left'],1,
   'The right wing meets the air at a higher angle and makes more lift, so the airplane rolls left. The side force on the fin turns the nose right, into the wind.',
   'Name the two effects apart. Dihedral effect acts in roll. Weathercock effect acts in yaw. Both start from the same sideslip.',
   'FAA Pilot’s Handbook, Ch. 5 · Lateral and directional stability'],
  ['Without dihedral',1,[1,-10,0,1],
   'The airplane slides to the left. Compare the model with and without the dihedral effect. The fin stays on.',
   'What remains when dihedral is off?',
   ['It still rolls right, and the nose holds','The nose turns right, away from the wind','The nose turns left, into the wind'],2,
   'The fin still meets the side flow and turns the nose left, into the wind. Without dihedral this model has no roll response. The two effects come from different parts.',
   'The balance matters. Strong roll stability with a weak fin gives Dutch roll. A strong fin with weak roll stability gives a slow spiral.',
   'FAA Pilot’s Handbook, Ch. 5 · Lateral and directional stability']
 ],
 load:[
  ['Holding altitude at 45°',0,1,
   'Enter a coordinated 45° bank while holding altitude. Use a hypothetical 50 kt one-g stall speed. Configuration and weight stay fixed.',
   'What load and stall speed does that turn require?',
   ['1.41 g and about 59.5 kt','1.00 g and 50 kt','2.00 g and about 70.7 kt'],0,
   'Only the vertical part of lift supports weight. Load factor is 1 ÷ cos 45° ≈ 1.41. Stall speed rises by the square root of the load factor, about 19%.',
   'Expect increased seat pressure if the turn is sustained. In the debrief, connect pitch pressure and altitude control to how quickly the stall margin changed.',
   'DA40 FCTM [UNVERIFIED — check §§5.1, 5.4.3] · FAA Pilot’s Handbook, Ch. 5'],
  ['Tightening a slow turn',[0,0,1.2,50],3,
   'A hypothetical airplane is flying at 60 kt with a 50 kt one-g stall speed. The pilot now demands a coordinated level turn at 55° of bank.',
   'Can the wing sustain that demand at 60 kt?',
   ['Yes, there is a 10 kt margin','No, the required stall speed is about 66 kt','Yes, bank alone sets the load'],1,
   'The level turn would need about 1.74 g. The wing reaches critical AOA before it can provide that lift. The plotted demand exceeds the available margin.',
   'Bank alone does not set load in a descending or unloaded turn. Discuss why pulling harder to hold altitude can provoke an accelerated stall at a familiar speed.',
   'DA40 FCTM [UNVERIFIED — check §5.4.3] · FAA Pilot’s Handbook, Ch. 5']
 ],
 power:[
  ['Slow flight and sink',2,[3,1.02,.88,1],
   'During slow flight, speed decreases below minimum-power speed. Power available stays at 0.88 on the model scale. Follow the gold power curve.',
   'What happens to the power needed for level flight?',
   ['It falls with speed','It stays constant','It rises above the power available'],2,
   'The extra induced drag at low speed makes power required rise. Here the available power initially covers the demand, then falls short. This is the region of reversed command.',
   'If power is unchanged, maintaining the slower speed can mean losing altitude. In a dual slow-flight debrief, compare the pitch, power and vertical-speed trends.',
   'FAA Pilot’s Handbook, Ch. 11 · Region of reversed command'],
  ['Distance or endurance?',1,[2,1.14,1,1],
   'At the same weight in still air, compare the speed for maximum glide distance with the speed for minimum power required.',
   'Where is the minimum-power speed?',
   ['Slower than the best-glide speed','Exactly the same','Faster than the best-glide speed'],0,
   'Best glide occurs at maximum lift-to-drag ratio. Minimum power occurs at a lower speed because power equals drag times speed. It is an endurance proxy under the stated engine assumptions.',
   'Distinguish covering distance from staying aloft. For a real engine failure use the applicable AFM procedure and speed. These normalized ratios are not DA40 targets.',
   'FAA Pilot’s Handbook, Ch. 11 · Aircraft performance'],
  ['Heavier glide',[1,1.5,1,1],[1,1.5,1,1.1],
   'The airplane is 10% heavier in the second example. Configuration, still air and the aerodynamic polar are unchanged. The speed marker initially stays put.',
   'How does the speed for best glide change?',
   ['It stays fixed','It increases by about 5%','It decreases by about 10%'],1,
   'The same optimal lift coefficient now requires greater speed. The change is √1.10 ≈ 1.049. The best-glide marker moves right. At the new optimum the ideal glide angle is unchanged, but sink rate is higher.',
   'Compare the published weight cases before flight. Never substitute this idealized scaling exercise for approved aircraft speeds.',
   'FAA Pilot’s Handbook, Ch. 5 · FAA Airplane Flying Handbook, Ch. 3']
 ]
}

let studying=false,caseNo=0,choice=-1,after=false
function snapshot(s){
 return typeof s==='number'?[s,...lessons[i][7][s].slice(1)]:s
}
function announceTopic(){
 const topic=id+(studying?'/'+(caseNo+1):'')
 if(parent!==window)parent.postMessage({lesson:topic},location.origin==='null'?'*':location.origin)
 else try{history.replaceState(null,'','#'+topic)}catch{}
}
function routeLesson(){
 const [key,num]=location.hash.slice(1).split('/')
 const k=lessons.findIndex(l=>l[0]===key)
 studying=false
 lesson(Math.max(0,k),false)
 if(k>=0&&/^[1-9]$/.test(num)&&cases[id][num-1])openCase(+num-1,false)
}
function showMode(){
 $('explore').hidden=studying
 $('practice').hidden=!studying
 $('goExplore').setAttribute('aria-pressed',String(!studying))
 $('goPractice').setAttribute('aria-pressed',String(studying))
 $('goPractice').textContent='Flight cases · '+cases[id].length
 $('compareCG').hidden=id!=='cg'
 $('scrub').hidden=studying||!['ground','cg','load','power'].includes(id)
 $('chart').classList.toggle('interactive',!$('scrub').hidden)
 document.querySelector('aside').scrollTop=0
}
function explore(){
 studying=false;choice=-1
 showMode();refresh();announceTopic()
}
function openCase(n,announce=true){
 studying=true;caseNo=n;choice=-1
 const deck=cases[id], [,,,situation,question,answers]=deck[n]
 const select=$('caseSelect')
 select.replaceChildren()
 deck.forEach(([name],k)=>{
  const option=document.createElement('option')
  option.value=k;option.textContent=(k+1)+' / '+deck.length+'   ·   '+name
  select.append(option)
 })
 select.value=String(n)
 $('situation').textContent=situation
 $('question').textContent=question
 $('choices').replaceChildren()
 answers.forEach((a,j)=>{
  const el=document.createElement('button')
  el.innerHTML='<span>'+String.fromCharCode(65+j)+'</span>'+a
  el.onclick=()=>answerCase(j)
  $('choices').append(el)
 })
 $('prediction').hidden=false
 $('debrief').hidden=true
 $('nextCase').textContent=caseKey()===sequence.at(-1)?'Review cases ↗':'Next case →'
 if(breakdown)$('split').onclick()
 pitchPlot=false;showMode();applyCase(false,true)
 if(announce)announceTopic()
}
function applyCase(useAfter,restoreCamera=false){
 after=useAfter
 const state=snapshot(cases[id][caseNo][useAfter?2:1])
 variant=state[0];val=state.slice(1);clock=0
 // A case prescribes the transition point. It keeps following only if it lies on the teaching line.
 follow=id!=='flow'||val[1]===transitionFor(val[0])
 refresh()
 if(restoreCamera||id==='spin')camera(lessons[i][5])
 $('before').setAttribute('aria-pressed',String(!after))
 $('after').setAttribute('aria-pressed',String(after))
 const controls=lessons[i][6]
 $('caseReading').textContent=(id==='prop'?lessons[i][7][variant][0]+' · ':'')+controls.map(([label,,,,format],j)=>{
  if(id==='prop'&&$('v'+j).disabled||id==='cg'&&j===2)return ''
  return label.replace('Free-stream speed','Speed').replace('Angle of attack','AOA').replace('One-g reference stall speed','1 g stall').replace('Speed / reference Vₛ','Speed').replace('Weight / reference','Weight')+' '+format(val[j])
 }).filter(Boolean).join('  ·  ')
 $('caseState').textContent=q.state
 $('caseState').style.color=q.warning?red:green
}
function answerCase(j){
 if(choice!==-1)return
 choice=j;reviewed.add(caseKey());progress()
 const [,,,,,answers,key,reason,takeaway,ref]=cases[id][caseNo]
 const matched=j===key
 $('prediction').hidden=true
 $('debrief').hidden=false
 $('result').textContent=matched?'Correct':'Review your prediction'
 $('result').style.color=matched?green:gold
 $('response').hidden=matched
 $('response').textContent='You chose “'+answers[j]+'”'
 $('solution').textContent=answers[key]
 $('reason').textContent=reason
 $('takeaway').textContent=takeaway
 $('reference').textContent=ref
 applyCase(true)
}
function setupCases(){
 progress()
 $('indexButton').onclick=showIndex
 $('closeIndex').onclick=()=>$('caseIndex').close()
 $('goExplore').onclick=$('trySliders').onclick=explore
 $('goPractice').onclick=()=>{if(!studying)openCase(caseNo)}
 $('caseSelect').onchange=e=>openCase(+e.target.value)
 $('before').onclick=()=>applyCase(false)
 $('after').onclick=()=>applyCase(true)
 $('retry').onclick=()=>openCase(caseNo)
 $('nextCase').onclick=()=>{
  const following=sequence[sequence.indexOf(caseKey())+1]
  if(following)jumpCase(following)
  else showIndex()
 }
 $('seeModel').onclick=()=>window.scrollTo(0,0)
 $('compareCG').onclick=()=>$('tradeoffs').showModal()
 $('doneCG').onclick=()=>$('tradeoffs').close()
}

// A suggested ground-study sequence. Progress stays in memory for the current visit.
const phases=[
 ['Preflight & loading','Can you explain why this loading is acceptable or needs to change?',['cg/1','cg/2','cg/3']],
 ['Takeoff & climb','Which changes would you see on the horizon or feel at the controls?',['prop/2','ground/2','prop/1','prop/3','prop/4']],
 ['Cruise & airwork','Which variable changed? Trace its effect on lift, drag or pitch.',['cg/4','cg/5','flow/1','yaw/1','yaw/2','side/1','side/2','load/1','power/1','spin/2']],
 ['Glide planning','Are you optimizing distance or time? What is held constant?',['power/2','power/3']],
 ['Return & landing','What would make you discontinue this approach?',['flow/2','load/2','spin/1','slip/2','slip/1','ground/1']]
]
const sequence=phases.flatMap(p=>p[2]),reviewed=new Set()
const caseKey=()=>id+'/'+(caseNo+1)
function progress(){
 $('indexButton').textContent='All '+sequence.length+' cases ↗'
 $('progress').textContent=reviewed.size+' / '+sequence.length+' reviewed this visit'
}
function jumpCase(key){
 const [topic,num]=key.split('/')
 studying=true
 lesson(lessons.findIndex(l=>l[0]===topic),false,+num-1)
 announceTopic()
}
function showIndex(){
 $('phaseList').replaceChildren()
 for(const [title,prompt,keys] of phases){
  const group=document.createElement('section')
  group.innerHTML='<h3>'+title+'</h3><p>'+prompt+'</p>'
  for(const key of keys){
   const [topic,num]=key.split('/'),el=document.createElement('button')
   const label=lessons.find(l=>l[0]===topic)[1]
   el.innerHTML='<span>'+(reviewed.has(key)?'✓':String(sequence.indexOf(key)+1).padStart(2,'0'))+'</span>'+cases[topic][num-1][0]+'<small>'+label+'</small>'
   if(reviewed.has(key))el.setAttribute('data-reviewed','true')
   if(studying&&key===caseKey())el.setAttribute('aria-current','step')
   el.onclick=()=>{$('caseIndex').close();jumpCase(key)}
   group.append(el)
  }
  $('phaseList').append(group)
 }
 $('caseIndex').showModal()
 $('caseIndex').scrollTop=0
}
