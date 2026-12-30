import * as T from 'three'
import {V} from '../constant-speed/workshop.js'
export function studio(renderer,scene){
 const room=new T.Scene();room.background=new T.Color(0x38475b)
 const panel=(dir,w,h,c,power)=>{
   const light=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(power)}))
   light.position.set(...dir);light.lookAt(0,0,0);room.add(light)
 }
 panel([2,7,-3],11,3,0xfff8ea,4.8)
 panel([-6,1,-3],2,9,0xc2dfff,3.8)
 panel([6,2,2],5,11,0xf4fbff,3.2)
 panel([-1,4,6],9,1.9,0xfff6e8,5)
 panel([1,-5,1],13,7,0x88a3c6,.58)
 panel([-1,-1,-7],7,1.2,0xd6eaff,1.9)
 const pm=new T.PMREMGenerator(renderer)
 scene.environment=pm.fromScene(room,.025,.1,30).texture
 for(const o of room.children){o.geometry.dispose();o.material.dispose()}
 pm.dispose();scene.environmentIntensity=.9
 function lamp(x,y,z,c,i){
   const d=new T.DirectionalLight(c,i);d.position.set(x,y,z);scene.add(d);return d
 }
 const key=lamp(500,860,-540,0xffebd3,2.17)
 lamp(-640,350,560,0xd9ebff,1.95);lamp(-440,-340,-280,0x90b2e1,.43)
 key.castShadow=true
 key.shadow.mapSize.set(2048,2048)
 key.shadow.bias=-.00018
 scene.add(key.target)
 return (pos,width)=>{
   const r=width*.62
   key.target.position.copy(pos);key.position.copy(pos).addScaledVector(V(.5,.86,-.54),width*1.85)
   key.shadow.normalBias=.00064*width
   Object.assign(key.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:width,far:width*3.2})
   key.shadow.camera.updateProjectionMatrix();key.shadow.needsUpdate=true
 }
}

// Software WebGL has a high cost for physically based multi-light shaders.
// Bake the same key, fill and rim into small normal-space textures instead.
export function softLights(){
 const cache=new Map()
 function capture(shiny){
   const n=256,pixels=new Uint8Array(n*n*4)
   const lights=[[.43,.73,.54,1,.96,.88],[-.88,.27,.4,.74,.88,1],[.1,-.93,.3,.48,.63,.79]]
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const x=i*2/n-1,y=j*2/n-1,z=Math.sqrt(Math.max(0,1-x*x-y*y))
     const k=(j*n+i)*4
     for(let q=0;q<3;q++){
       let value=.22+[.01,.045,.08][q]+y*.068
       for(const l of lights){
         const d=Math.max(0,l[0]*x+l[1]*y+l[2]*z)
         value+=l[3+q]*(d*.51+Math.pow(d,shiny?49:18)*(shiny?.87:.23))
       }
       if(shiny)value+=.49*Math.exp(-((y+.23)**2)*209)+.31*Math.pow(1-z,3)-.13*Math.exp(-((y-.08)**2)*125)
       pixels[k+q]=Math.min(255,Math.round(255*value/1.34))
     }
     pixels[k+3]=255
   }
   const texture=new T.DataTexture(pixels,n,n)
   texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true
   return texture
 }
 const metal=capture(true),matte=capture(false)
 return material=>{
   if(!material.isMeshStandardMaterial)return material
   if(!cache.has(material))cache.set(material,new T.MeshMatcapMaterial({
     matcap:material.metalness>.45?metal:matte,
     color:material.color.clone().multiplyScalar(material.metalness>.45?1.55:1.46),side:material.side,map:material.map,
     transparent:material.transparent,opacity:material.opacity,depthWrite:material.depthWrite
   }))
   return cache.get(material)
 }
}
