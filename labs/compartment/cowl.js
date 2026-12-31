// The cowling of the whole aircraft, moved to the coordinates of the engine. Upper cowl, lower cowl and
// oil door are separate layers here. It sits 65 mm further forward and is 4% wider than on the whole
// aircraft, so that the engine model, which is a little too bulky at the front, fits inside.
import * as T from 'three'
import {cowling,finishes} from '../explorer/exterior.js'
const names={cowl:'lower',upper:'upper',oilDoor:'door',exhaust:'lower'}
const [Y,Z,WIDE]=[1150,1105,1.04]             // crankshaft center in the aircraft, millimeters
export function cowl(add){
 const lid=add('door')
 const make=(_,id)=>{
   const g=new T.Group()
   g.position.set(0,-Y,-Z)
   g.scale.x=WIDE
   add(names[id]).add(g)
   return g
 }
 const hinge=cowling(make,finishes(false),true).sub(new T.Vector3(0,Y,Z))
 hinge.x*=WIDE
 lid.position.copy(hinge)
 for(const g of lid.children)g.position.sub(hinge)
 return lid
}
