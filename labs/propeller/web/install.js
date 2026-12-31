// Keep the aircraft's crankshaft drive. The two study benches and both aircraft
// views use the very same rotor and the same pitch-to-piston kinematics.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import binary from '../assets/DA40-Propeller.glb';
import { animator } from './control.js';
import { parts } from './parts.js';
import { MeshStandardMaterial, Mesh, Vector3 } from 'three';

// Finish of the school's aircraft: polished spinner, silver blade fronts with matt black backs, and
// black, white, black at the tips.
function finish(rotor) {
  const mat = (name, color, metalness, roughness) => new MeshStandardMaterial({ name, color, metalness, roughness });
  const polish = mat('Polished aluminum', 0xeef1f3, 0.86, 0.2),
    silver = mat('Blade silver', 0xa9afb4, 0.42, 0.36),
    white = mat('Blade white', 0xf1f3f0, 0.1, 0.34),
    black = mat('Blade black', 0x14181b, 0.12, 0.42);
  rotor.updateMatrixWorld(true);
  const change = [];
  rotor.traverse((o) => {
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !/^(Spinner|Blade_tip)/.test(owner.name)) owner = owner.parent;
    if (owner) change.push([o, owner.name.startsWith('Spinner'), o.material.name]);
  });
  const n = new Vector3(), a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (const [o, spinner, name] of change) {
    if (spinner) { if (name === 'Stripe') o.material = polish; continue; }
    if (name === 'Stripe') o.material = black;
    if (name === 'Vermilion') o.material = white;
    if (name !== 'Blade') continue;
    // Split the skin into the face toward the oncoming air and the back.
    const geo = o.geometry, ix = geo.index, pos = geo.attributes.position, front = [], back = [];
    const read = (v, i) => v.fromBufferAttribute(pos, ix.getX(i)).applyMatrix4(o.matrixWorld);
    for (let i = 0; i < ix.count; i += 3) {
      read(a, i); read(b, i + 1); read(c, i + 2);
      n.crossVectors(b.sub(a), c.sub(a));
      (n.z < 0 ? front : back).push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2));
    }
    o.material = black;
    o.geometry = geo.clone().setIndex(back);
    o.add(new Mesh(geo.clone().setIndex(front), silver));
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
