import * as T from 'three';
import { passage } from './breath.js';

// Moving streaks are material tracers, not a velocity or pressure solution.
// Two arcs cross the open annulus, then curl inside the available bore.
export function jets(mount) {
  const beads=new T.InstancedMesh(new T.SphereGeometry(1,8,5),
    new T.MeshBasicMaterial({transparent:true,opacity:.94,depthWrite:false,toneMapped:false}),216);
  beads.name='Valve flow'; beads.userData.stream=true;
  beads.frustumCulled=false; beads.renderOrder=5;
  mount.add(beads);
  const o=new T.Object3D(), dir=new T.Vector3(1,0,0), tangent=dir.clone(), tint=new T.Color();
  const outside=new T.Color(0x40caff),warm=new T.Color(0xffb255);
  const wet=new T.Color(0x67ffd7),dry=new T.Color(0x66cdff),spent=new T.Color(0xe1e7f2);
  const inlet=new T.Color(),cloud=new T.Color();
  return (t,crown,turn,air,feed,burn,warmth=0,strength=1)=>{
    const {intake,lift,face,end,gap,burned}=passage(t,crown,turn,air,burn);
    beads.visible=lift>.015;
    if(!beads.visible)return;
    inlet.copy(outside).lerp(warm,warmth);
    cloud.copy(intake?(feed?wet:dry):(burned?spent:dry));
    const amp=Math.sqrt(lift)*(.48+.52*strength),sign=intake?1:-1;
    const path=(side,z)=>{
      const y=side>0?.116:.016;
      const p=[[-.424,.167+side*.013],[-.264,.167+side*.013],[-.195,.16+side*.014],
        [-.163,.118+side*.021],[-.14,.084+side*.026],[-.114,.067+side*.031],
        [(-.101+face)/2,y],[face+.007,y],[face+.31*gap,y*.94],[end-.18*gap,side>0?.072:-.023],
        [end,side>0?.012:-.074],[face+.52*gap,side>0?-.018:-.088]];
      if(!intake)p.reverse();
      return new T.CatmullRomCurve3(p.map(([x,y])=>new T.Vector3(x,sign*y,z)));
    }
    for(let j=0;j<6;j++){
      const arc=path(j%2?1:-1,.017+.011*Math.floor(j/2));
      for(let i=0;i<36;i++){
        const k=j*36+i,u=(i/36+t*1.58+j*.173)%1, f=intake?u:1-u;
        arc.getPoint(u,o.position);
        arc.getPoint(Math.min(1,u+.002),tangent).sub(o.position).normalize();
        o.quaternion.setFromUnitVectors(dir,tangent);
        o.position.y+=Math.sin(13.1*k+u*9)*.0035;
        o.position.x=Math.min(o.position.x,end);
        const w=amp*(.0021+.0011*Math.cos(i*9+j))*Math.min(1,u*22,(1-u)*22);
        o.scale.set(w*(f<.35?4.3:1.9),w,w);
        o.updateMatrix();beads.setMatrixAt(k,o.matrix);
        tint.copy(cloud);
        if(intake)tint.lerp(inlet,1-T.MathUtils.smoothstep(f,.12,.35));
        tint.lerp(new T.Color(0xffffff),.09+.23*Math.sin(j*3.8+i*1.7)**2);
        beads.setColorAt(k,tint);
      }
    }
    beads.instanceMatrix.needsUpdate=true;beads.instanceColor.needsUpdate=true;
  };
}
