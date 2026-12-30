// Right handed aircraft axes (mm). X forward, Y up, Z starboard.
// A positive turn about X carries a blade at 12 o'clock toward starboard.
// Governor +Y is OUT of the pad. Clockwise facing the pad is a negative turn.
import {clamp,twist,driveRatio} from './model.js'
export const rad=Math.PI/180, radius=915, pitchStation=.75*radius
export const governorTurn=angle=>-angle*driveRatio
export function stroke(beta){
  const a=(beta-20.5)*rad
  return {x:29*Math.sin(a),z:29*Math.cos(a)}
}
// Interpolated teaching loft. Chord and thickness stations are not type data.
// Radius, chord, thickness ratio, tangential sweep of midchord.
const stations=[
 [94,80,1,0],[134,79,1,0],[174,77,.87,0],[210,81,.64,-1],
 [260,91,.44,-4],[340,109,.295,-6],[460,131,.195,-9],
 [575,139,.155,-8],[686.25,132,.13,-6],[770,116,.116,-3],
 [837,96,.107,1],[878,78,.102,6],[899,63,.099,10],[909,44,.105,12],[914,21,.12,13],[915,.4,.2,13]
]
export function dimensions(r){
 let k=1
 while(k<stations.length-1&&stations[k][0]<r)k++
 const a=stations[k-1],b=stations[k],t=clamp((r-a[0])/(b[0]-a[0]),0,1)
 return [1,2,3].map(i=>a[i]+(b[i]-a[i])*t)
}
// u=0 rounded leading edge. Positive X is suction side. Camber and a
// closed trailing edge are blended into a round, untwisted ferrule seat.
export function skinPoint(r,u,face,beta=0){
 const [c,h,sweep]=dimensions(r), f=clamp((r-134)/120,0,1)
 const yt=5*h*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4)
 const yc=.022*4*u*(1-u)
 const t=c*((yc+face*yt)*f+face*h*Math.sqrt(Math.max(0,u*(1-u)))*(1-f))
 const z=(.5-u)*c+sweep, a=(beta+twist(r/radius))*rad
 return [t*Math.cos(a)+z*Math.sin(a),r,z*Math.cos(a)-t*Math.sin(a)]
}
// Main spool is a command. Oil can only displace an unrestrained piston.
// Pressure loss models a leak in the hub circuit, not an open return port.
export function routes(v){
 const feed=v.flow==='feed', drain=v.flow==='drain'&&!v.loss
 const pressurized=v.pump&&!v.loss
 return {
   pump:pressurized, supply:pressurized&&feed, bypass:pressurized&&!feed,
   feed,drain,leak:v.loss&&v.flow==='drain',
   hub:feed?1:drain?-1:0, held:pressurized&&v.flow==='hold'&&!v.ask
 }
}
export function governorLink(s,v){
 const tipAngle=.06+v.lift*.31
 const lift=13*(Math.sin(tipAngle)-Math.sin(.06))
 const selection=(s.target-2100)/600
 return {tipAngle,lift,selection,seat:121-6*selection}
}
