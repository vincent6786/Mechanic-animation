// Run from labs. Bake a six-second demonstration for the Hangar model download.
import { mkdir, writeFile } from 'node:fs/promises';
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { gearModel } from '../web/model.js';
import { setup, step } from '../web/physics.js';
globalThis.FileReader ??= class {
 async readAsArrayBuffer(b){this.result=await b.arrayBuffer();this.onloadend?.()}
 async readAsDataURL(b){this.result='data:'+b.type+';base64,'+Buffer.from(await b.arrayBuffer()).toString('base64');this.onloadend?.()}
};
const model=gearModel(),s=setup('land'),root=new T.Group();
root.name='Touchdown';root.add(model.root);model.root.position.z=-2.89;
const streams=[],times=[],tracks=[];
let id=0;
root.traverse(o=>{
 o.name=(o.name||o.material?.name||'Part')+'_'+(++id);
 if(o.isMesh&&!o.morphTargetInfluences)return;
 for(const field of o.isMesh?['morphTargetInfluences']:['position','quaternion','scale'])
  streams.push({o,field,data:[]})
});
for(let frame=0;frame<=144;frame++){
 if(frame>96)s.pedal.fill(Math.min(1,(frame-96)/10));
 if(frame)step(s,1/24);
 times.push(frame/24);
 model.pose(s);
 root.rotation.x=s.attitude;
 root.position.set(0,s.height-(s.load[0]-.55)*.061,2.89);
 for(const {o,field,data} of streams)data.push(...(o[field].toArray?.()??o[field]))
}
for(const {o,field,data} of streams){
 const n=data.length/times.length;
 if(data.every((v,i)=>Math.abs(v-data[i%n])<1e-7))continue;
 const Track=field==='quaternion'?T.QuaternionKeyframeTrack:field==='morphTargetInfluences'?T.NumberKeyframeTrack:T.VectorKeyframeTrack;
 tracks.push(new Track(o.name+'.'+field,times,data))
}
const clip=new T.AnimationClip('Main_contact_nose_settle_brake',6,tracks);
model.pose(setup('park'));root.rotation.x=0;root.position.y=0;
const glb=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true,animations:[clip]});
await mkdir('build',{recursive:true});
await writeFile('build/DA40-Landing-Gear.glb',Buffer.from(glb));
console.log('GLB',glb.byteLength,'bytes,',tracks.length,'tracks');
