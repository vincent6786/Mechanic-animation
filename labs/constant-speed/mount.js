import {pi,tau,group,turn,cyl,ring,box,bolt,sleeve,pipe,badge} from './workshop.js'
export const pad=[-307,63,-101]
function flywheel(g,M,section){
 const wheel=group(g,0,0,0,'flywheel')
 const cut=section?[-2.3,2.3,M.cutSteel]:null
 turn(wheel,M.steel,[[-165,69],[-160,81],[-149,95],[-145,138],[-150,148],[-151,152],[-136,152],[-137,146],[-131,143],[-131,82],[-122,76],[-122,37],[-164,37]],'x','flywheel',cut,96)
 turn(wheel,M.gun,[[-155,154],[-154,160],[-138,160],[-137,154],[-137,151],[-155,151]],'x','flywheel',null,112)
 for(const [x,r,w,m] of [[-130,99,3,M.nickel],[-131,124,1.8,M.dark],[-159,79,5,M.nickel],[-153,151,2.9,M.silver]]){
   sleeve(wheel,m,x,x+w,r+1.8,r-1.7,'x','flywheel',cut)
 }
 // A single repeated tooth mesh, with only the retained arc in section.
 const count=149,arc=count
 const teeth=new (T.InstancedMesh)(new T.BoxGeometry(14,6.4,3.35),M.steel,arc)
 const t=new T.Object3D()
 for(let i=0;i<arc;i++){
   const a=tau*(i+.5)/count;t.rotation.x=a;t.position.set(-146,162.1*Math.cos(a),162.1*Math.sin(a));t.updateMatrix()
   teeth.setMatrixAt(i,t.matrix)
 }
 wheel.add(teeth)
 for(let i=0;i<12;i++){
   if(section&&i>=7&&i<=10)continue
   const f=group(wheel);f.rotation.x=tau*(i+.5)/12
   box(f,M.steel,-148,113,0,8,54,7,'flywheel',1.9)
   if(i%2)bolt(f,M,-161,54,0,7,'-x','flywheel','stud')
   for(const r of [111]){
     cyl(f,M.dark,-130.9,r,0,8,1,'x','flywheel',24)
     ring(f,M.gun,-130,r,0,8,.92)
   }
 }
 return wheel
}
import * as T from 'three'
export function buildMount(g,M,mark){
 const assembly=group(g);assembly.name='IO-360-M1A · front case detail'
 const cut=[-2.31,2.31,M.cutSteel]
 const open=flywheel(assembly,M,true),closed=flywheel(assembly,M,false)
 const body=group(assembly,0,0,0,'case'),skins=[]
 for(const half of [true,false]){
   const skin=group(body);skins.push(skin)
   const c=half?[-2.65,2.26,M.cutCase]:null
   turn(skin,M.case,[[-435,117],[-429,121],[-418,121],[-414,112],[-277,109],[-262,105],[-225,76],[-219,69],[-205,65],[-200,60],[-200,43],[-435,43]],'x','case',c)
   sleeve(skin,M.casting,-429,-414,123,115,'x','case',c)
   sleeve(skin,M.silver,-433,-429,121,43,'x','case',c)
   for(const [x,r,w,m] of [[-222,74,8,M.casting],[-205,62,6,M.steel],[-207,47,9,M.rubber],[-370,115,8,M.case],[-327,116,6,M.casting]]){
     sleeve(skin,m,x,x+w,r,r-10,'x','case',c)
   }
   sleeve(skin,M.gold,-402,-206,43.5,37.5,'x','shaft',half?[-2.36,2.36,M.bronzeCut]:null)
   for(const x of [-293,-260])sleeve(skin,M.brass,x,x+6,46,37.4,'x','shaft',half?[-2.36,2.36,M.bronzeCut]:null)
   for(let i=0;i<(half?6:12);i++){
     const q=group(skin);q.rotation.x=tau*(i+.5)/12
     box(q,M.case,-343,111,0,144,10,6,'case',2)
     box(q,M.case,-250,94,0,65,9,6,'case',2).rotation.z=-.652
     bolt(q,M,-415,113,0,6,'x','case','stud')
     bolt(q,M,-215,64,0,4.4,'x','case')
   }
 }
 const crank=group(assembly,0,0,0,'shaft')
 turn(crank,M.steel,[[-439,35],[-417,35],[-412,37],[-201,37],[-199,38],[-188,38],[-182,41],[-170,57],[-166,68],[-156,68],[-136,53],[-124,46],[-122,27],[-115,21],[-115,11],[-436,11]],'x','shaft',cut)
 for(const [x,m,r,w] of [[-408,M.nickel,37.2,12],[-385,M.gun,38,4],[-282,M.gold,37.5,17],[-232,M.steel,37.6,12],[-187,M.nickel,41,6],[-122,M.rubber,29,4]]){
   sleeve(crank,m,x,x+w,r,r-5,'x','shaft',cut)
 }
 const solid=cyl(assembly,M.steel,-275,0,0,37,320,'x','shaft')
 const flange=group(body,...pad,'case')
 box(flange,M.case,0,0,19,117,110,51,'case',10)
 box(flange,M.casting,0,0,0,112,108,8,'case',5)
 for(const x of [-46,46])for(const y of [-42,42]){
   cyl(flange,M.case,x,y,18,13,48,'z','case')
 }
 box(body,M.case,-342,113,0,170,28,32,'case',7)
 for(const x of [-411,-362,-309,-263])bolt(body,M,x,127,0,7,'y','case','stud')
 const bridge=group(body)
 box(bridge,M.case,-383,72,-85,72,75,52,'case',9)
 box(bridge,M.rim,-385,73,-112,60,55,4,'case',3)
 for(const x of [-409,-362])for(const y of [52,94])bolt(bridge,M,x,y,-114,3.4,'-z','case','socket')
 badge(bridge,'IO-360',40,13,-385,73,-114.2,'#d6dfe0','#253641','case').rotation.y=pi
 mark('flywheel',open,-144,-145,32);mark('case',bridge,-389,85,-102)
 mark('shaft',crank,-177,26,-20)
 return (view,opt)=>{
   const system=view==='system',exterior=system&&opt.intact
   assembly.visible=system;crank.visible=!exterior&&(system||view==='hub')
   open.visible=skins[0].visible=!exterior
   closed.visible=solid.visible=skins[1].visible=exterior
 }
}
