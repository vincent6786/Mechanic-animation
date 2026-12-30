// Offline model builder. The Hangar itself does not need the exporter.
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {materials,group} from './workshop.js'
import {buildProp} from './propulsor.js'
import {buildMount} from './mount.js'
import {buildGovernor} from './regulator.js'
import {names} from './assembly.js'
import {initial,sense} from './model.js'

async function model(layout){
 const scene=new T.Scene(),M=materials(),empty=()=>{},s=initial(),v=sense(s)
 const root=group(scene)
 root.name='DA40-180 · '+layout
 root.scale.setScalar(.001)
 root.userData={units:'metres',configuration:'MTV-12-B/183-59b',pitchAt75R:18,usage:'Illustrative study model'}
 for(const [k,m] of Object.entries(M))m.name=k
 const prop=buildProp(root,M,empty),mount=buildMount(root,M,empty)
 const regulator=buildGovernor(root,M,empty)
 const install=layout==='Installed',opt={spinner:true,intact:install,spin:false}
 prop(s,v,opt,install?'prop':'system',0)
 mount('system',opt);regulator.pose(s,v,opt,'system',0)
 scene.updateMatrixWorld(true)
 const geometries=new Map()
 // Reuse identical sockets, bearings, bolt heads and other repeated solids.
 function geometry(g){
   let h=5381
   for(const attr of Object.values(g.attributes)){
     const b=new Uint8Array(attr.array.buffer,attr.array.byteOffset,attr.array.byteLength)
     for(const i of b)h=(Math.imul(h,33)^i)>>>0
   }
   const a=geometries.get(h)
   if(!a){geometries.set(h,g);return g}
   const same=(x,y)=>x===y||x&&y&&x.length===y.length&&x.every((v,i)=>v===y[i])
   if(!same(a.index?.array,g.index?.array)||JSON.stringify(a.groups)!==JSON.stringify(g.groups))return g
   for(const [k,attr] of Object.entries(g.attributes))if(!same(attr.array,a.attributes[k]?.array))return g
   return a
 }
 function prepare(node,label){
   const key=node.userData.part
   label=names[key]||node.name||label
   if(!node.name||node.name===key)node.name=label
   for(const child of [...node.children]){
     if(!child.visible){node.remove(child);continue}
     if(child.isInstancedMesh){
       // Ordinary objects keep the ring gear editable in older importers.
       node.remove(child)
       for(let i=0;i<child.count;i++){
         const tooth=new T.Mesh(child.geometry,child.material)
         child.getMatrixAt(i,tooth.matrix);tooth.matrix.decompose(tooth.position,tooth.quaternion,tooth.scale)
         tooth.name='Ring gear tooth '+(i+1);node.add(tooth)
       }
       continue
     }
     prepare(child,label)
     if(child.isMesh)child.geometry=geometry(child.geometry)
     else if(!child.children.length)node.remove(child)
   }
 }
 prepare(root,root.name)
 const data=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true,trs:true})
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}))
 a.download=install?'DA40-Propeller-Study.glb':'Section.glb'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
for(const b of document.querySelectorAll('button'))b.onclick=async()=>{
 b.disabled=true
 try{await model(b.id)}finally{b.disabled=false}
}
