import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {twist,clamp,gearProfile,gears,toothPitch,toothBevel} from './model.js'
const V=(...v)=>new T.Vector3(...v),pi=Math.PI,tau=pi*2,D=pi/180
const gx=1.45,hx=-1.42
// X points aft. Governor enlarged and separated from the crankcase for study.
// Each preset is a new camera on the same assembly. Dimensions are illustrative.
const cameras={
 system:[[.04,.04,0],[-.2,.115,1],6.65,3.65],
 prop:[[hx,0,0],[-1,.09,.33],6.6,6.75],
 apart:[[hx-.72,.05,0],[-.46,.17,1],8.0,6.95],
 hub:[[hx-.35,.02,0],[-.23,.26,1],3.52,2.14],
 root:[[hx,.56,0],[-.42,.22,1],1.83,1.61],
 governor:[[gx,.5,0],[.11,.09,1],2.76,2.77],
 pump:[[gx+.40,-.76,0],[.06,.065,1],3.15,1.93]
}
export const names={blade:'Blade',tip:'Tip band',ferrule:'Ferrule',balls:'Bearing balls',block:'Sliding block',pin:'Offset pin',hub:'Hub',cover:'Spinner',bulk:'Backplate',plate:'Front support',piston:'Piston',spring:'Return spring',stop:'Stop sleeve',chamber:'Hub oil',shaft:'Crankshaft',lever:'RPM lever',speeder:'Speeder spring',weights:'Flyweights',valve:'Pilot valve',pump:'Gear pump',relief:'Relief valve',inlet:'Engine oil',drain:'To sump',gallery:'Oil passage',drive:'Drive gear',idler:'Idler gear'}
const labels={
 system:['blade','piston','shaft','speeder','weights','valve','pump'],
 prop:['blade','tip','cover','bulk','plate','hub'],
 hub:['spring','stop','piston','chamber','block','ferrule','shaft'],
 root:['balls','ferrule','pin','block','blade','piston'],
 governor:['lever','speeder','weights','valve','pump','gallery'],
 pump:['drive','idler','inlet','relief','valve','drain']
}
export function assembly($,select,drag) {
 const canvas=$('model'),stage=$('stage'),camera=new T.OrthographicCamera(-4,4,2,-2,.02,110)
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})
 const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
 const soft=!!info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
 renderer.setPixelRatio(soft?1:Math.min(devicePixelRatio,1.7)); renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
 const scene=new T.Scene(),pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 scene.environment=pm.fromScene(room,.04).texture;scene.environmentIntensity=.74;room.dispose();pm.dispose()
 const orbit=new OrbitControls(camera,canvas)
 orbit.enablePan=false;orbit.minZoom=.48;orbit.maxZoom=5;orbit.zoomSpeed=.82
 const light=(x,y,z,c,i)=>{const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
 light(-5,7,4,0xfff3da,2.16);light(1,2,-4,0x99cfff,3.2);light(3,-3,1,0x719cd4,1.1)
 const metal=(color,metalness=.77,roughness=.30)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const silver=metal(0xcad4df),bright=metal(0xe7eef4,.91,.16),steel=metal(0x64809a),dark=metal(0x273b50),rubber=metal(0x0b1722,.2,.46),gold=metal(0xe5a14f,.72,.28),brass=metal(0xd77b29,.6),teal=metal(0x24bfa9,.57),blue=metal(0x2864c3,.32),ivory=metal(0xebf2f3,.23),carbon=metal(0x19283b,.31,.37),red=metal(0xbc3427,.42)
 
 const amber=metal(0xffab32,.15,.24);amber.transparent=true;amber.opacity=.74
 const anchors={},pipes=[]
 function item(g,o,x=0,y=0,z=0,k){g.add(o);o.position.set(x,y,z);if(k){o.userData.part=k;anchors[k]??=o}return o}
 const group=(g,...a)=>item(g,new T.Group(),...a)
 const mesh=(g,geo,m,...a)=>item(g,new T.Mesh(geo,m),...a)
 const box=(g,m,x,y,z,w,h,d,k,r=.02)=>mesh(g,new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/3,h/3,d/3)),m,x,y,z,k)
 const cyl=(g,m,x,y,z,r,l,axis='x',k,n=48)=>{let o=mesh(g,new T.CylinderGeometry(r,r,l,n),m,x,y,z,k);if(axis==='x')o.rotation.z=-pi/2;if(axis==='z')o.rotation.x=pi/2;return o}
 const ball=(g,m,x,y,z,r,k)=>mesh(g,new T.SphereGeometry(r,18,12),m,x,y,z,k)
 const ring=(g,m,x,y,z,r,t,axis='x',k)=>{let o=mesh(g,new T.TorusGeometry(r,t,10,64),m,x,y,z,k);if(axis==='x')o.rotation.y=pi/2;if(axis==='y')o.rotation.x=pi/2;return o}
 const shell=(g,m,x,y,z,r,l,axis,k,a=pi)=>{
   const o=group(g,x,y,z,k)
   const path=[[r-.032,-l/2],[r-.005,-l/2],[r,-l/2+.01],[r,l/2-.01],[r-.005,l/2],[r-.032,l/2],[r-.032,-l/2]]
   const s=mesh(o,new T.LatheGeometry(path.map(p=>new T.Vector2(...p)),56,pi-a/2,a),m,0,0,0)
   if(axis==='x')s.rotation.z=-pi/2
   for(const dir of [-1,1]){
     const lip=box(o,silver,0,0,0,.031,l,.009);lip.position.x=dir*(r-.016)*Math.sin(a/2);lip.position.z=-(r-.016)*Math.cos(a/2);lip.rotation.y=dir*(pi/2-a/2)
     if(axis==='x'){lip.position.set(0,lip.position.x,lip.position.z);lip.rotation.y=0;lip.rotation.z=pi/2;lip.rotation.x=-dir*(pi/2-a/2)}
   }
   return o
 }
 const spring=(g,x,y,z,r,loops,t,axis,k,m)=>{
   const o=group(g,x,y,z,k),p=[]
   for(let i=0;i<=loops*32;i++){const a=i/32*tau;p.push(V(r*Math.cos(a),i/(loops*32),r*Math.sin(a)))}
   mesh(o,new T.TubeGeometry(new T.CatmullRomCurve3(p),p.length-1,t,9),m)
   if(axis==='x')o.rotation.z=-pi/2
   return o
 }
 const bolt=(g,x,y,z,r,axis='x')=>{cyl(g,bright,x,y,z,r,r*.8,axis,null,6);cyl(g,dark,x+(axis==='x'?-r*.43:0),y,z+(axis==='z'?r*.43:0),r*.44,r*.09,axis,null,6)}
 const discBolts=(g,x,r,n)=>{for(let i=0;i<n;i++)bolt(g,x,r*Math.sin(i*tau/n),r*Math.cos(i*tau/n),.041)}
 const rotor=group(scene,hx,0,0),casework=group(rotor),inside=group(rotor),crank=group(scene,hx),front=group(rotor),back=group(rotor),dome=group(rotor)
 // Hollow shaft, flanges and a sectioned cylinder. The stem and yoke share one travel.
 shell(crank,steel,1.40,0,0,.194,1.65,'x','shaft')
 for(const x of [.63,.7,1.99,2.15])shell(crank,silver,x,0,0,.235,.066,'x','shaft')
 for(const [x,r,l] of [[.43,.37,.06],[.51,.43,.095],[.59,.30,.08]])shell(inside,steel,x,0,0,r,l,'x','hub')
 shell(inside,silver,-.29,0,0,.432,1.47,'x','hub')
 shell(inside,dark,-1.01,0,0,.39,.24,'x','hub')
 shell(inside,silver,-1.19,0,0,.30,.33,'x','stop')
 for(const x of [-1.35,-1.31,-.93,-.85,-.36,.35])shell(inside,bright,x,0,0,x< -1.2?.337:.458,.035,'x')
 cyl(inside,bright,-1.1,0,0,.06,.8,'x','stop')
 for(let i=0;i<12;i++)ring(inside,steel,-1.51+.012*i,0,0,.061,.007)
 for(const x of [-1.43,-1.37])cyl(inside,silver,x,0,0,.108,.05,'x','stop',6)
 const bias=spring(inside,-1.27,0,0,.208,6,.029,'x','spring',gold)
 const yoke=group(inside)
 const chamber=cyl(inside,amber,0,0,0,.305,1,'x','chamber')
 cyl(yoke,teal,-.644,0,0,.364,.09,'x','piston')
 for(const x of [-.69,-.61])cyl(yoke,bright,x,0,0,.36,.018,'x','piston')
 ring(yoke,rubber,-.642,0,0,.363,.014)
 cyl(yoke,silver,-.87,0,0,.091,.39,'x','piston')
 cyl(yoke,steel,-.36,0,0,.072,.49,'x','piston')
 // Blade cross sections are lofted with a common spanwise twist law.
 function blade(g){
   const profiles=[[.80,.28,.24],[.90,.32,.20],[1.1,.415,.15],[1.55,.51,.104],[1.98,.492,.086],[2.50,.42,.065],[2.91,.336,.049],[3.13,.27,.03],[3.22,.21,.022],[3.25,.14,.016]]
   const points=[],colors=[],idx=[],n=40,rows=108
   for(let i=0;i<=rows;i++){
     const r=.80+2.45*i/rows,j=Math.max(1,profiles.findIndex(p=>p[0]>=r-1e-5)),a=profiles[j-1],b=profiles[j],k=(r-a[0])/(b[0]-a[0]),w=a[1]+(b[1]-a[1])*k,h=a[2]+(b[2]-a[2])*k
     const theta=-D*twist(r/3.25),u=r/3.25
     for(let q=0;q<n;q++){
       const ang=q*tau/n, f=.5-.5*Math.cos(ang), z=(.5-f)*w+.075*u*u,x=.5*h*Math.sin(ang)*(1.35-.7*f)+.026*w*Math.sin(f*pi)
       points.push(x*Math.cos(theta)+z*Math.sin(theta),r,z*Math.cos(theta)-x*Math.sin(theta))
       let c=u>.968?0xeff5fc:u>.948?0xbc312b:u>.92?0xf1f4f7:f<.041&&u>.48?0x9daec0:0x1b293c
       colors.push(...new T.Color(c).toArray())
       if(i<rows){let p=i*n+q,nn=i*n+(q+1)%n;idx.push(p,p+n,nn,nn,p+n,nn+n)}
     }
   }
   for(let i=1;i<n-1;i++)idx.push(rows*n,rows*n+i,rows*n+i+1)
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals()
   const skin=metal(0xffffff,.29,.36);skin.vertexColors=true;skin.side=T.DoubleSide
   mesh(g,geo,skin,0,0,0,'blade')
   if(!anchors.tip){anchors.tip=group(g,0,3.09,0);anchors.blade=group(g,0,1.32,0)}
 }
 const roots=[]
 for(let i=0;i<3;i++){
   const station=group(rotor),foot=group(station),pitch=group(station),link=group(station)
   station.rotation.x=tau*i/3
   // In the indexed cutaway, the near root is removed to uncover the piston.
   shell(foot,silver,0,.53,0,.301,.36,'y','hub')
   for(let y of [.413,.647,.732])shell(foot,steel,0,y,0,.319,.048,'y','hub')
   for(let j=0;j<20;j++){const a=j*tau/20;ball(foot,bright,.244*Math.sin(a),.584,.244*Math.cos(a),.037,'balls')}
   for(let y of [.533,.631])ring(foot,bright,0,y,0,.25,.017,'y')
   cyl(pitch,steel,0,.6,0,.2,.52,'y','ferrule')
   for(const [y,r,m] of [[.37,.212,silver],[.43,.205,dark],[.745,.237,silver],[.78,.222,gold],[.82,.205,rubber],[.865,.178,bright]])cyl(pitch,m,0,y,0,r,.035,'y','ferrule')
   const pin=group(pitch);cyl(pin,gold,0,.273,.233,.048,.203,'y','pin')
   cyl(pin,brass,0,.368,.178,.081,.057,'y','pin')
   box(link,ivory,0,.224,.23,.136,.124,.141,'block')
   for(const sign of [-1,1])box(link,gold,sign*.092,.217,.206,.044,.139,.224,'block')
   box(link,steel,-.185,.177,.142,.245,.086,.12,'piston')
   box(link,teal,-.345,.1,.075,.09,.228,.178,'piston')
   blade(pitch)
   roots.push({station,pitch,link,pin,foot})
 }
 // Fairing with three root openings, two support discs and fasteners.
 const lathe=(g,pr,m,k)=>{
   const geo=new T.LatheGeometry(pr.map(([x,r])=>new T.Vector2(r,x)),100)
   const o=mesh(g,geo,m,0,0,0,k);o.rotation.z=-pi/2;m.side=T.DoubleSide;return o
 }
 lathe(casework,[[-1.37,.11],[-1.33,.32],[-.96,.397],[-.55,.44],[.36,.44],[.5,.29]],silver,'hub')
 for(const x of [-1.26,-1.17,-.92,-.4,.41])ring(casework,steel,x,0,0,x< -1?.35:.441,.019)
 cyl(front,silver,-.95,0,0,.49,.046,'x','plate');discBolts(front,-.99,.425,6)
 cyl(back,steel,.49,0,0,.608,.045,'x','bulk');ring(back,bright,.49,0,0,.59,.026);discBolts(back,.448,.513,6)
 const paint=metal(0xe7f0f5,.48,.225)
 lathe(dome,[[-1.72,0],[-1.707,.09],[-1.67,.156],[-1.6,.232],[-1.48,.314],[-1.28,.415],[-1.03,.496],[-.78,.554],[-.56,.587],[-.38,.601],[-.32,.604]],paint,'cover')
 for(let i=0;i<3;i++){
   const panel=mesh(dome,new T.LatheGeometry([[.604,-.32],[.611,.27],[.609,.48]].map(p=>new T.Vector2(...p)),36,i*tau/3+.55, tau/3-1.10),paint,0,0,0,'cover')
   panel.rotation.z=-pi/2;panel.rotateY(-pi/2)
 }
 for(const [x,r] of [[-.94,.52],[.418,.609]]){
   ring(dome,steel,x,0,0,r,.008)
   for(let i=0;i<12;i++){let a=i*tau/12;if(x>0&&i%4===0)continue;ball(dome,steel,x,Math.cos(a)*r,Math.sin(a)*r,.017)}
 }
 anchors.cover=group(dome,-1.35,0,.36)
 anchors.hub=group(casework,-.56,.35,0)
 anchors.plate=group(front,-.95,.34,.24);anchors.bulk=group(back,.48,-.39,.38)
 anchors.shaft=group(crank,1.38,-.167,0)
 anchors.piston=group(yoke,-.644,.214,.28)
 anchors.stop=group(inside,-1.34,.22,.06)
 anchors.spring=group(inside,-1.05,-.195,.07)
 anchors.ferrule=group(roots[0].pitch,.1,.474,.165)
 anchors.pin=group(roots[0].pin,0,.32,.231)
 anchors.block=group(roots[0].link,.021,.224,.30)
 anchors.blade=group(roots[0].pitch,0,1.205,.022)

 // Sectioned governor and pump. Stem lift directly follows the flyweight signal.
 const gov=group(scene,gx),carrier=group(gov,0,.48,0),spool=group(gov),control=group(gov),pump=group(gov)
 shell(gov,steel,0,.39,0,.57,.76,'y','weights',pi*.89)
 for(const y of [.01,.076,.815]){shell(gov,silver,0,y,0,.609,.052,'y');shell(gov,dark,0,y-.041,0,.594,.02,'y')}
 shell(gov,steel,0,1.12,0,.33,.64,'y','speeder')
 for(const x of [-.395,.395]){
   cyl(gov,bright,x,1.118,-.087,.034,.64,'y')
   for(const y of [.86,1.445])cyl(gov,steel,x,y,-.087,.072,.09,'y',null,6)
 }
 for(const y of [1.422,1.48])cyl(gov,y>1.45?silver:dark,0,y,0,.43,.054,'y','lever')
 const arm=group(gov,-.29,1.586,0,'lever')
 cyl(arm,steel,0,0,0,.103,.34,'z','lever')
 box(arm,silver,.33,0,0,.76,.096,.126,'lever')
 box(arm,blue,.635,0,0,.255,.129,.175,'lever',.042)
 bolt(arm,0,0,.18,.062,'z')
 cyl(control,bright,0,1.416,0,.066,.37,'y','lever')
 cyl(control,gold,0,1.306,0,.238,.057,'y','speeder')
 const speeder=spring(gov,0,.83,0,.186,6,.031,'y','speeder',bright)
 cyl(spool,gold,0,.842,0,.229,.066,'y','speeder')
 cyl(spool,bright,0,.15,0,.048,1.39,'y','valve')
 cyl(spool,teal,0,-.345,0,.135,.133,'y','valve')
 for(const y of [-.635,-.056])cyl(spool,teal,0,y,0,.137,.139,'y','valve')
 shell(gov,steel,0,-.359,0,.187,.777,'y','valve')
 for(const y of [-.55,-.35,-.155])shell(gov,silver,0,y,0,.213,.077,'y','valve')
 for(const [y,r,t,m] of [[.175,.47,.069,dark],[.219,.477,.049,silver],[.274,.22,.046,steel],[.64,.131,.045,bright]])cyl(carrier,m,0,y-.48,0,r,t,'y','weights')
 const weights=[]
 for(const sign of [-1,1]){
   const p=group(carrier,sign*.285,-.178,0)
   box(p,steel,0,.17,0,.076,.38,.147,'weights')
   box(p,gold,0,.318,0,.151,.262,.24,'weights',.04)
   box(p,silver,-sign*.109,.008,0,.28,.077,.14,'weights')
   cyl(p,dark,0,0,0,.066,.271,'z','weights')
   bolt(p,0,0,.139,.042,'z')
   weights.push([p,sign])
 }
 anchors.weights=group(weights[0][0],0,.32,.12)
 anchors.speeder=group(gov,.15,1.105,.087)
 anchors.valve=group(spool,0,-.345,.127)
 anchors.lever=group(arm,.62,0,.09)
 // Close the stem-to-carrier gap. The roller races follow the spool.
 cyl(spool,steel,0,.393,0,.162,.036,'y','weights')
 ring(spool,bright,0,.395,0,.163,.012,'y','weights')
 for(const x of [-.341,.341]){
    cyl(pump,dark,x,-1.04,-.176,.407,.191,'z','pump')
    ring(pump,steel,x,-1.04,-.078,.409,.022,'z','pump')
 }
 const pockets=[]
 const oilFill=metal(0xffaa36,.28,.27)
 oilFill.emissive.setHex(0xff8912)
 const gear=(x,k)=>{
   const p=group(pump,x,-1.04,0,k)
   const shape=new T.Shape()
   for(let i=0;i<14;i++)for(const [f,r] of gearProfile){
     const a=(i+f)*tau/14;shape[i===0&&f===0?'moveTo':'lineTo'](Math.cos(a)*r,Math.sin(a)*r)
   }
   shape.closePath()
   mesh(p,new T.ExtrudeGeometry(shape,{depth:.135,bevelThickness:toothBevel,bevelSize:toothBevel,bevelSegments:2}),k==='drive'?gold:silver,0,0,-.065,k)
   cyl(p,steel,0,0,.075,.215,.023,'z',k)
   ring(p,bright,0,0,.087,.201,.01,'z',k)
   for(let i=0;i<6;i++){let a=i*tau/6;cyl(p,dark,.155*Math.cos(a),.155*Math.sin(a),.09,.028,.012,'z',k,12)}
   cyl(p,dark,0,0,.106,.105,.073,'z',k)
   bolt(p,0,0,.162,.063,'z')
   // Each oil pocket stays between the same pair of teeth. It fills on
   // the inlet side and vanishes as it empties before the gears mesh.
   for(let i=0;i<14;i++){
     const a=(i+.845)*toothPitch
     const bead=ball(p,oilFill,.344*Math.cos(a),.344*Math.sin(a),.024,.033,k)
     bead.rotation.z=a;bead.scale.set(1.23,1,1.19)
     pockets.push({bead,a,sign:Math.sign(x)})
   }
   return p
 }
 const drive=gear(-.341,'drive'),idler=gear(.341,'idler')
 anchors.pump=group(pump,-.34,-1.04,.163)
 const relief=group(pump,.978,-.726,0,'relief')
 shell(relief,steel,0,0,0,.159,.86,'y','relief')
 spring(relief,0,-.23,0,.083,5,.018,'y','relief',bright).scale.y=.466
 for(const y of [-.421,.409])cyl(relief,steel,0,y,0,.181,.077,'y','relief',8)
 const poppet=cyl(relief,gold,0,.276,0,.128,.089,'y','relief')
 // Internal gallery paths are spread apart in space for readability.
 const circuit=group(scene)
 function pipe(g,pts,k,type,r=.042){
   const curve=new T.CatmullRomCurve3(pts.map(a=>V(...a)),false,'catmullrom',.16)
   const mat=new T.MeshStandardMaterial({metalness:.18,roughness:.3,transparent:true,opacity:.78})
   const o=mesh(g,new T.TubeGeometry(curve,64,r,14,false),mat,0,0,0,k)
   const m=new T.MeshBasicMaterial({color:0xffedbb}),points=Array.from({length:Math.max(2,Math.round(curve.getLength()/.265))},()=>mesh(g,new T.SphereGeometry(r*.84,9,7),m,0,0,0,k))
   const arrows=Array.from({length:Math.max(1,Math.round(curve.getLength()/.73))},()=>{
     const arrow=mesh(g,new T.ConeGeometry(r*1.38,r*2.75,12),new T.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true}),0,0,0,k)
     arrow.renderOrder=20;return arrow
   })
   pipes.push({o,curve,points,type,arrows})
   anchors[k]=group(g,...curve.getPointAt(.58).toArray())
 }
 pipe(circuit,[[gx-.13,-.35,.02],[gx-.58,-.35,.02],[gx-.73,-.31,.02],[gx-.78,-.034,.02],[gx-.84,0,.02],[hx+.44,0,.02],[hx+.16,0,.04],[hx-.497,0,.04]],'gallery','hub',.063)
 pipe(gov,[[0,-.691,-.11],[0,-.58,-.1],[-.22,-.534,-.07],[-.136,-.53,.01]],'pump','feed')
 pipe(gov,[[.106,-.6,-.08],[.867,-.6,-.09],[.975,-.464,-.05]],'relief','feed')
 pipe(gov,[[.978,-1.12,-.06],[.97,-1.48,-.03],[.8,-1.54,-.025],[.05,-1.54,-.025],[0,-1.432,-.02]],'relief','bypass')
 pipe(gov,[[-1.12,-1.57,.025],[-.20,-1.57,.025],[0,-1.55,.025],[0,-1.424,.025]],'inlet','inlet')
 pipe(gov,[[.138,-.156,0],[1.256,-.156,0],[1.38,-.251,0],[1.38,-1.464,0]],'drain','return')
 anchors.relief=group(gov,.978,-.665,.103);anchors.pump=group(gov,-.348,-1.04,.102)
 anchors.inlet=group(gov,-.853,-1.57,.03)
 anchors.gallery=group(scene,.806,-.31,.03)
 const jumper=group(gov)
 pipe(jumper,[[0,-.53,.085],[0,-.35,.085],[0,-.155,.085]],'valve','spool',.04)
 anchors.valve=group(spool,0,-.345,.127)
 let apart=false,prevPitch=NaN,view='',width=0,height=0,shown=[],dirty=true,angle=0,previous=0
 const flag=()=>dirty=true;orbit.addEventListener('change',flag)
 function frame(){
   const [pos,dir]=cameras[apart?'apart':view]
   camera.position.copy(V(...pos)).addScaledVector(V(...dir).normalize(),16)
   camera.up.set(0,1,0);orbit.target.set(...pos);camera.zoom=1
   orbit.update();resize();flag()
 }
 function resize(){
   if(!cameras[view])return
   width=stage.clientWidth;height=stage.clientHeight
   const a=width/Math.max(height,1),[, ,fw,fh]=cameras[apart?'apart':view]
   const size=Math.max(fh*(height<350?1.29:1.18),fw*(width<630?1.14:1.11)/a)
   if(soft)renderer.setPixelRatio(Math.min(1,760/width))
   camera.top=size/2;camera.bottom=-size/2;camera.right=size*a/2;camera.left=-size*a/2
   camera.updateProjectionMatrix();renderer.setSize(width,height,false);flag()
 }
 new ResizeObserver(resize).observe(stage)
 function setView(v){
   view=v;apart=false;shown=[];$('tags').replaceChildren();$('leaders').replaceChildren()
   if(!cameras[v])return
   for(const k of labels[v]){
     const b=document.createElement('button');b.className='tag';b.textContent=names[k]
     b.onclick=()=>select(k);$('tags').append(b)
     shown.push({k,b})
   }
   frame()
 }
 function tags(opt){
   const lines=[],edges=[[],[]],limit=width<520?2:height<335?3:4
   for(let {k,b} of shown){
     b.hidden=true
     if(!opt.labels)continue
     if(view==='prop'&&(!opt.explode&&['plate','bulk'].includes(k)))continue
     if(view==='prop'&&((opt.spinner&&!opt.explode&&['bulk','plate','hub'].includes(k))||(!opt.spinner&&k==='cover')))continue
     const p=anchors[k].getWorldPosition(V()).project(camera)
     const x=(p.x+1)*width/2,y=(1-p.y)*height/2
     if(x<0||x>width||y<0||y>height)continue
     const left={system:['blade','piston','shaft'],root:['balls','piston','block'],pump:['drive','inlet','valve'],hub:['spring','piston','stop'],governor:['valve','weights','gallery']}
     const small={system:['blade','piston','valve','pump'],root:['balls','ferrule','pin','block'],pump:['drive','idler','inlet','relief'],hub:['spring','piston','chamber','block'],governor:['weights','valve','lever','speeder']}
     if(width<520&&small[view]&&!small[view].includes(k)&&opt.focus!==k)continue
     const side=left[view]&&camera.zoom===1&&camera.position.z>12?(left[view].includes(k)?0:1):(x>width/2?1:0)
     edges[side].push({k,b,x,y})
   }
   edges.forEach((list,i)=>{
     list.sort((a,b)=>a.y-b.y)
     if(list.length>limit){
       const wanted=list.find(item=>item.k===opt.focus);list.splice(limit)
       if(wanted&&!list.includes(wanted))list[limit-1]=wanted
     }
     list.forEach(({k,b,x,y},j)=>{
       const ty=48+(height-96)*(j+.5)/list.length
       b.hidden=false;b.classList.toggle('focus',opt.focus===k)
       const w=b.offsetWidth,h=b.offsetHeight,left=i?width-w-14:14,at=i?left:left+w
       b.style.left=left+'px';b.style.top=ty-h/2+'px'
       lines.push('<path d="M '+at+' '+ty+' h '+(i?-10:10)+' L '+x+' '+y+'" stroke="#aecad5" stroke-opacity=".67" fill="none"/><circle cx="'+x+'" cy="'+y+'" r="3.3" fill="#78f1d4" stroke="#132d40" stroke-width="1.5"/>')
     })
   })
   $('leaders').innerHTML=lines.join('')
 }
 function render(s,v,opt,force=false){
   if(!cameras[view])return
   const changed=prevPitch!==s.pitch
   prevPitch=s.pitch
   if(!dirty&&!force&&previous===s.rotation&&!changed)return
   const whole=view==='system',prop=view==='prop',root=view==='root',hub=view==='hub'
   if(apart!==(prop&&opt.explode)){apart=prop&&opt.explode;frame()}
   rotor.visible=whole||prop||root||hub;crank.visible=whole||hub
   casework.visible=prop;inside.visible=!prop
   gov.visible=whole||view==='governor'||view==='pump';circuit.visible=whole||hub||root||view==='governor'||view==='pump'
   front.visible=back.visible=prop;dome.visible=prop&&opt.spinner
   front.position.x=apart?-.96:0;back.position.x=apart?1.19:0;dome.position.x=apart?-3.01:0
   const delta=Math.max(0,s.rotation-previous);previous=s.rotation
   if(opt.spin&&v.moving&&!opt.explode&&delta<.5)angle+=delta
   rotor.rotation.x=prop?angle:0
   carrier.rotation.y=view==='governor'?angle*1.7:0
   const travel=.233*Math.sin((20.5-s.pitch)*D)
   yoke.position.x=travel;bias.scale.y=.54+travel
   chamber.scale.y=.53-travel;chamber.position.x=-.335+travel/2;chamber.visible=!v.loss&&v.moving
   for(const [i,o] of roots.entries()){
     o.station.visible=prop||i===0||(!root&&i===2)
     o.pitch.rotation.y=-s.pitch*D;o.pin.rotation.y=20.5*D;o.link.position.x=travel
     o.foot.visible=!prop||!opt.spinner||opt.explode
   }
   const lift=v.lift*.14,preload=(s.target-2100)/600
   spool.position.y=lift
   arm.rotation.z=-preload*.22
   control.position.y=-preload*.077
   speeder.position.y=.865+lift;speeder.scale.y=.407-lift-preload*.077
   for(const [p,sign] of weights)p.rotation.z=-sign*(.156+.33*v.lift)
   const [driveAngle,idlerAngle]=gears(s.rotation)
   drive.rotation.z=driveAngle;idler.rotation.z=idlerAngle
   oilFill.emissiveIntensity=opt.trace?.85:.22
   for(const {bead,a,sign} of pockets){
     const angle=a+bead.parent.rotation.z
     bead.visible=v.pump&&sign*Math.cos(angle)>-.59
   }
   poppet.position.y=v.pump&&!v.travel?.23:.3
   for(const {o,curve,points,type,arrows} of pipes){
     const returning=type==='return'||type==='bypass'||(type==='hub'||type==='spool')&&v.flow==='drain'
     const on=type==='hub'?!!v.travel:type==='spool'||type==='return'?!!v.travel&&!v.loss&&(type==='spool'||v.flow==='drain'):type==='bypass'?v.pump&&!v.travel:v.pump
     const color=returning?0x47e9c3:0xffac40
     o.material.color.setHex(on?color:type==='hub'&&v.moving&&!v.loss?0xd49035:0x50697d)
     o.material.opacity=on?(opt.trace?1:.85):.62
     o.material.emissive.setHex(opt.trace&&on?color:0)
     o.material.emissiveIntensity=.54
     arrows.forEach((b,i)=>{
       b.visible=opt.trace&&on&&type!=='spool'&&!(v.loss&&type==='hub')
       if(!b.visible)return
       const t=(i+.45)/arrows.length
       b.position.copy(curve.getPointAt(t))
       b.quaternion.setFromUnitVectors(V(0,1,0),curve.getTangentAt(t).multiplyScalar(type==='hub'&&returning?-1:1))
       b.material.color.setHex(returning?0xbffff1:0xfff0bd)
     })
     points.forEach((b,i)=>{
       b.visible=on
       if(!on)return
       let t=(i/points.length+s.time*.92/curve.getLength())%1
       if(type==='hub'&&returning)t=1-t
       if(type==='spool')t=t*.5+(returning?.5:0)
       if(type==='hub'&&v.loss&&t<.73)b.visible=false
       b.position.copy(curve.getPointAt(t));b.material.color.setHex(returning?0xdbfff6:0xfff5ce)
     })
   }
   if(dirty||force||delta||changed||v.travel){
     renderer.render(scene,camera)
     if(dirty||force||prop||view==='governor'||v.travel)tags(opt)
     dirty=false
   }
 }
 const ray=new T.Raycaster()
 function hit(e){
   const r=canvas.getBoundingClientRect()
   ray.setFromCamera(new T.Vector2((e.clientX-r.x)*2/r.width-1,1-(e.clientY-r.y)*2/r.height),camera)
   for(const {object,point} of ray.intersectObjects(scene.children,true)){
     
     let k='',show=true
     for(let p=object;p;p=p.parent){k||=p.userData.part;show&&=p.visible}
     if(show&&k)return k==='blade'&&object.worldToLocal(point.clone()).y>2.96?'tip':k
   }
 }
 let start=null
 canvas.addEventListener('pointerdown',e=>{
   if(start){start=null;orbit.enabled=true;return}
   const k=hit(e);start={k,x:e.clientX,y:e.clientY,drag:k==='lever'}
   if(start.drag){orbit.enabled=false;canvas.setPointerCapture(e.pointerId)}
 },true)
 canvas.addEventListener('pointermove',e=>{if(start?.drag)drag((start.y-e.clientY)*7)})
 canvas.addEventListener('pointerup',e=>{
   orbit.enabled=true
   if(start?.k&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<5)select(start.k)
   start=null;drag(null)
 })
 canvas.addEventListener('pointercancel',()=>{orbit.enabled=true;start=null;drag(null)})
 return {render,setView,frame,flag,soft,keys:()=>labels[view]||[],zoom(f){camera.zoom=clamp(camera.zoom*f,orbit.minZoom,orbit.maxZoom);camera.updateProjectionMatrix();flag()}}
}
