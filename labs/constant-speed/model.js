// One set of state variables for every view. Units are RPM, degrees at 75% R,
// knots and seconds. This is a sign-correct teaching model, not performance data.
export const clamp = (x,a,b)=>Math.max(a,Math.min(x,b))
export const groundPower=60-540/17
export const DROP=[250,500]
export function initial(extra={}) {
  return { target:2400, rpm:2400, pitch:18, power:60, tas:105, drive:'running',
    fault:'', time:0, rotation:0, frozen:0, exercise:'', cycles:0, low:2000, drops:[], ...extra }
}
export const cases={
  powerUp:{power:80}, powerDown:{power:40}, slow:{tas:70}, fast:{tas:150},
  more:{target:2700}, less:{target:2100}, cycle:{target:2100},
  fine:{target:2700,power:10,tas:60}, coarse:{target:1800,power:98,tas:155},
  loss:{fault:'loss'}, jam:{fault:'jam',power:80}, tach:{fault:'tach',frozen:2400,target:2100},
  run:{target:2700,rpm:2000,power:groundPower,tas:0,pitch:11},
  wind:{drive:'windmill',tas:95}, stop:{drive:'off'}
}
export function preset(name) {
  return initial({...cases[name==='watch'?'run':name],exercise:name})
}
export function sense(s){
  const moving=s.rpm>0, pump=moving, jam=s.fault==='jam', loss=s.fault==='loss'
  const error=s.rpm-s.target, stop=s.pitch<=11?'fine':s.pitch>=30?'coarse':''
  const lift=!moving?-1:Math.abs(error)<2?0:clamp(error/190,-1,1)
  const ask=Math.sign(lift)
  const draining=loss || !moving
  const rate=jam?0:draining?-5:lift*5.2
  const travel=(stop==='fine'&&rate<0||stop==='coarse'&&rate>0)?0:rate
  const flow=travel>0?'feed':travel<0?'drain':'hold'
  const valve=ask>0?'Up · feed':ask<0?'Down · return':'Centered'
  const oil=jam?'No travel':loss?(travel?'Releasing':'No pressure'):!moving?(travel?'Releasing':'No delivery'):flow==='feed'?'Into hub':flow==='drain'?'To sump':stop&&ask?'No travel':'Trapped'
  const mode=!moving?'Shaft stopped':s.drive==='off'?'Coasting':s.drive==='windmill'?'Windmilling':jam?'Pitch jam':loss?'Hub pressure lost':stop&&ask&&!travel?(stop==='fine'?'Fine stop':'Coarse stop'):ask>0?'Above target':ask<0?'Below target':'On speed'
  return {moving,pump,loss,jam,error,lift,ask,travel,stop,flow,valve,oil,mode,
    display:s.fault==='tach'?s.frozen:s.rpm,
    weights:ask>0?'Outward':ask<0?'Inward':'Balanced',
    pitch:jam?'Locked':travel>0?'Coarsening':travel<0?'Fining':stop==='fine'?'Fine stop':stop==='coarse'?'Coarse stop':'Steady'}
}
export function setDrive(s,drive){
  s.exercise=''
  s.drive=drive
}
export function step(s,dt){
  // Bounded substeps keep motion independent of renderer frame rate.
  for(let left=Math.min(dt,1);left>1e-8;left-=1/120){
    const t=Math.min(left,1/120)
    s.time+=t
    if(s.exercise==='cycle'&&s.time>=4)s.target=2400
    if(s.exercise==='watch'){
      const u=s.time%8
      s.target=s.time<24?2700-1050*clamp((u-1)/1.25,0,1)+1050*clamp((u-4.2)/1.25,0,1):2700
    }
    const r=sense(s)
    s.pitch=clamp(s.pitch+r.travel*t,11,30)
    // Local force balance around the reference cruise example.
    const load=(s.pitch-18)*80
    const eq=s.drive==='running'?Math.max(600,2400+(s.power-60)*17+4*(s.tas-105)-load)
      :s.drive==='windmill'?Math.max(0,(s.tas-42)*23-(s.pitch-11)*55):0
    const last=s.rpm
    s.rpm+=(eq-last)*(1-Math.exp(-t*(eq?3.6:2.55)))
    if(!eq&&s.rpm<6)s.rpm=0
    s.rotation+=(last+s.rpm)/2*t/2400*.93
    if((s.exercise==='run'||s.exercise==='watch')&&s.cycles<3){
      if(s.rpm<s.low)s.low=s.rpm
      if(s.low<1950&&s.rpm>=1985&&s.target>2680){
        // The flight manual wants a drop of 250 to 500 RPM. Anything else does not count as a cycle.
        const drop=Math.round(2000-s.low)
        s.short=drop<DROP[0]?drop:0;s.deep=drop>DROP[1]?drop:0
        if(!s.short&&!s.deep){s.drops.push(drop);s.cycles++}
        s.low=2000
      }
    }
  }
  return s
}
export function section(s,r=.75){
  const omega=s.rpm*Math.PI/30, tangential=omega*.915*r, axial=s.tas*.514444
  const beta=s.pitch+twist(r)
  const phi=tangential||axial?Math.atan2(axial,tangential)*180/Math.PI:null
  return {beta,phi,alpha:phi===null?null:beta-phi, tangential,axial}
}
export const twist=r=>17*(.75-r)+7*(.75-r)**2
export function explain(s,v=sense(s)){
  if(!v.moving)return s.drive==='windmill'?'Airflow is insufficient to turn the shaft in this example. The governor pump is still idle.':'No drive. The pump and flyweights are still. '+(v.jam?'The jam holds the blade angle.':'The return spring biases the blades toward the fine stop.')
  if(s.drive==='off')return 'Power is off. Inertia still turns the propeller and pump until the shaft comes to rest.'
  if(s.drive==='windmill')return 'The airstream drives the propeller. A turning shaft can drive the governor even without combustion. Vary airspeed to compare.'
  if(s.fault==='tach')return 'The instrument is frozen. Compare indicated RPM with shaft RPM and watch the governor respond to the real shaft speed.'
  if(v.jam)return 'The pilot valve can command oil, but the jam holds blade angle fixed. Change power and compare shaft RPM with the target.'
  if(v.loss)return 'Assume the hub can drain. The spring and twisting moment favor fine pitch. The governor may demand more pitch than the hub can deliver.'
  if(v.stop&&!v.travel&&v.ask)return 'The blades have reached the '+v.stop+' stop. The governor cannot move them farther in this direction. Power and airspeed now determine the RPM error.'
  if(v.ask>0)return 'Flyweights lift the valve. Oil enters the hub and the blades turn coarser. More load slows the shaft toward the selected RPM.'
  if(v.ask<0)return 'The spring pushes the valve down. Oil returns to the sump and the blades turn finer. Less load lets the shaft accelerate.'
  return 'Flyweights balance the speeder spring. The valve traps oil in the hub. Pump output recirculates through the relief valve.'
}

// Tooth and space centers are offset by half a pitch across the line of centers.
export const driveRatio=.947
export const toothPitch=Math.PI/7, phaseOffset=-.19*toothPitch, toothBevel=.003
export const gearProfile=[[0,.293],[.135,.294],[.255,.373],[.435,.373],[.555,.294],[.69,.293]]
export function gears(turn){
 return [-turn*driveRatio,turn*driveRatio+phaseOffset]
}
