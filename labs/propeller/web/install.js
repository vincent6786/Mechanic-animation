// Keep the aircraft's crankshaft drive. The two study benches and both aircraft
// views use the very same rotor and the same pitch-to-piston kinematics.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import binary from '../assets/DA40-Propeller.glb';
import { animator } from './control.js';
import { parts } from './parts.js';
import { bladePaint, paintBlade } from '../../aircraft/web/dress.js';
import { MeshStandardMaterial } from 'three';

// Finish of the school's aircraft: polished spinner, silver blade fronts with matt black backs, and
// black, white, black at the tips.
function finish(rotor) {
  const polish = new MeshStandardMaterial({ name: 'Polished aluminum', color: 0xeef1f3, metalness: 0.86, roughness: 0.2 });
  const change = [];
  rotor.updateWorldMatrix(true, true);
  rotor.traverse((o) => {
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !/^(Spinner|Blade_tip)/.test(owner.name)) owner = owner.parent;
    if (owner) change.push([o, owner.name.startsWith('Spinner'), o.material.name]);
  });
  for (const [o, spinner, name] of change) {
    if (spinner) {
      if (name === 'Stripe') o.material = polish;
    } else if (name === 'Stripe') o.material = bladePaint.black;
    else if (name === 'Vermilion') o.material = bladePaint.white;
    else if (name === 'Blade') paintBlade(o);
  }
}

export async function install(body) {
  const model = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength), '');
  const move = animator(model).manual;
  const rotor = model.scene.getObjectByName('Propeller_rotor');
  const hub = body.getObjectByName('Propeller_hub');
  const shell = ['Spinner_dome','Front_support','Rear_bulkhead'].map(name=>rotor.getObjectByName(name));
  shell[0].name = 'Spinner';
  hub.clear();
  hub.add(rotor);
  // Blade axis station in the MT section is 193 mm ahead of the local origin.
  rotor.rotation.y = Math.PI/2;
  rotor.position.z = .193;
  finish(rotor);
  rotor.traverse(o=>{
    const data=o.userData;
    if(!data.layer)return;
    data.layer='24  Propeller';
    const item=parts[data.role];
    if(item){data.role=item[0];data.detail=item[1];}
  });
  return (fraction, expose=false)=>{
    move({pitch:11+19*Math.max(0,Math.min(1,fraction)),signal:0,target:2400},0);
    for(const o of shell)o.visible=!expose;
  };
}
