// The cowling of the whole aircraft, moved to the coordinates of the engine. Upper cowl, lower cowl and
// oil door are separate layers here.
import * as T from 'three'
import {cowling,finishes} from '../explorer/exterior.js'
// The tail pipe behind the chin goes with the lower cowl, for the closed cowling.
const names={cowl:'lower',upper:'upper',oilDoor:'door',exhaust:'lower'}
const [Y,Z]=[1150,1061]             // origin of the engine in the aircraft, millimeters
export function cowl(add){
 const lid=add('door')
 const make=(_,id)=>{
   const g=new T.Group()
   g.position.set(0,-Y,-Z)
   g.name=id
   add(names[id]).add(g)
   return g
 }
 const hinge=cowling(make,finishes(false),true).sub(new T.Vector3(0,Y,Z))
 lid.position.copy(hinge)
 for(const g of lid.children)g.position.sub(hinge)
 return lid
}
