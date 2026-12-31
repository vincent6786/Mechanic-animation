// Keep the airframe's existing control times and scrub/drag API. The original GLB
// is still sampled by the rig but the shared landing gear replaces both gear layers.
import {gearModel} from './model.js';
import {limit} from './physics.js';
import {atFrame,FPS} from '../../aircraft/web/motion.js';
// The gear of the landing gear lab in place of the simple one in the airframe file.
function replace(root){
 const legacy=[];
 root.traverse(o=>{if([22,23].includes(parseInt(o.userData.layer)))legacy.push(o)});
 for(const o of legacy)o.removeFromParent();
 const gear=gearModel();
 for(const o of gear.parts){
  o.userData.layer=o.userData.part==='fairing'?'23 Wheel fairings':'22 Landing gear';
 }
 return gear;
}
// Gear that stands still, for pages without wheel or brake motion.
export function standGear(root){
 const gear=replace(root);
 root.add(gear.root);
 gear.pose({load:[.55,.55,.55],pressure:[0,0],angle:[0,0,0],caster:0,defect:'none'},'overview',0,true);
}
export function installGear(root,model,curves,display){
 const gear=replace(root);
 gear.mains.forEach(({wheelKit,brakeKit},i)=>{
   const side=i?'Right':'Left',channel=i?'brakeR':'brakeL';
   wheelKit.tyre.name=side+'_wheel';
   wheelKit.shell.name=side+'_wheel_fairing';
   for(const part of brakeKit.carrier.children){
     if(part.userData.part==='caliper')part.name=side+'_caliper';
     part.userData.channel=channel;
   }
 });
 gear.tags.fork[0].name='Caster_fork';
 gear.tags.fork[0].userData.channel='caster';
 root.add(gear.root);
 const sample=model.apply;
 model.apply=()=>{
   sample();
   const {visible,fair}=display();
   gear.root.visible=visible;
   if(!visible)return;
   const value=key=>atFrame(curves[key],model.times[key]*FPS);
   // Seamless 16 s control clip, four main and five nose wheel revolutions.
   const times=model.times;
   gear.pose({load:[.55,.55,.55],pressure:[value('brakeL'),value('brakeR')],
     angle:[times.wheelL,times.wheelR,times.wheelN*1.25].map(t=>-t*Math.PI/2),
     caster:limit*value('caster'),defect:'none'},'overview',0,fair);
 };
 model.apply();
 return gear;
}
