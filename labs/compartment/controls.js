import {make,inputs,advance,indications,describe,cylinder,stages,colors} from '../integrated/state.js'
export const faultKeys=['filter','mechanical','miss','plug','noSpark','alternator','sensor','oil','flat','gear']
export function setup(mode){
 const stopped=mode==='still',wind=mode==='wind'
 const s=make(stopped||wind?'flight':mode)
 if(wind||stopped){
   s.mix=0;s.wind=wind;s.rpm=wind?925:0;s.oilP=wind?64:0
 }
 return s
}
export function engage(s){
 if(s.flight||s.gear||s.rpm>=450||!inputs(s).essential)return false
 s.start=true;return true
}
export function tick(s,d){
 // Release the simulated contactor once the engine has caught. A held
 // pointer cannot re-engage it during a subsequent coast-down.
 if(s.start&&!inputs(s).starter)s.start=false
 const atRest=!inputs(s).rot,blade=s.blade
 advance(s,d)
 if(atRest&&!inputs(s).rot)s.blade=blade
 if(s.start&&!inputs(s).starter)s.start=false
}
export function read(s,view,warm){
 const i=inputs(s),g=indications(s,i)
 let [title,why]=describe(s,i)
 if(i.live&&!i.gen)why='The magnetos have their own shaft drive. Check the bus voltage and alternator output separately.'
 if(s.oil)why='Oil pressure is decaying. The model does not predict damage or time to seizure.'
 if(s.sensor)why='This is a low indication fault. Actual modeled pressure is '+Math.round(s.oilP)+' psi. The route still depends on the pump.'
 if(!i.rot&&!i.starter&&!s.flight&&!s.gear){
   why=i.boost?'The electric pump is powered. The mechanical pump and shaft are stationary.':'No shaft rotation. Restoring fuel alone cannot turn the crank. Load Ready to crank to demonstrate a start.'
 }
 if(view==='oil'&&i.rot&&!s.oil&&!s.sensor)why=warm?'Warm oil travels through the cooler and then the filter. The return leads to the sump.':'Cold oil bypasses the cooler and flows to the filter. The cooler hoses have no animated flow.'
 if(!i.supply||!i.air||!i.spark||!i.pressure){
   if(i.rot&&!i.live&&i.starter)why='Cranking without combustion. Check '+(!i.supply?'the fuel supply':!i.pressure?'fuel pressure':!i.air?'the intake':'the ignition')+'.'
 }
 if(s.filter&&s.alternate&&i.live)why='Alternate air is supplying the servo through the six open ports. The main filter is still blocked.'
 if(s.gear)why='The shaft is restrained in this demonstration. Neither the starter nor airflow can turn it.'
 return {i,g,title,why}
}
export function phases(s,i){
 return [1,3,2,4].map(n=>{
   const c=cylinder(s,n,i)
   return [n,!i.rot?'Stopped':c.j===2&&c.burn?'Power':stages[c.j],i.rot?(c.j===2&&!c.burn?colors[0]:colors[c.j]):'#a6bacb']
 })
}
