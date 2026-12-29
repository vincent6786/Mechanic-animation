// Representative ground dynamics. Wheel stations (m) are the nominal static geometry
// of AMM 06-00-00. Loads, compliance, speed, grip and time are teaching scales.
export const track=2.97, base=1.68, limit=30, radius=[.205,.205,.166];
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const blend=(x,y,k)=>x+(y-x)*k;
const ease=(t)=>{let a=clamp(t);return a*a*(3-2*a)};
export function setup(mode='taxi'){
 const air=mode==='flight'||mode==='land', speed=mode==='taxi'?1.12:mode==='land'?2.7:0;
 return {mode,speed,travel:0,t:0,height:air?.18:0,attitude:air?(mode==='land'?.105:.08):0,phase:air?'Airborne':speed?'Taxi roll':'At rest',
   contact:[!air,!air,!air],load:air?[0,0,0]:[.55,.55,.55],compression:.55,weight:0,
   pedal:[0,0],other:[0,0],pressure:[0,0],held:[0,0],lock:false,
   rate:radius.map(r=>air?0:speed/r),angle:[0,0,0],turn:0,heading:0,caster:0,drag:0,defect:'none'};
}
export function hydraulics(s){
 for(let k=0;k<2;k++){
   // AMM 32-40-00 p. 6. Copilot input can augment pilot input on the same circuit.
   // Sum relative commands up to full scale. This is not a calibrated pressure law.
   const assist=k===0&&s.defect==='upstream'?0:s.other[k];
   const active=clamp(s.pedal[k]+assist);
   const leak=k===0&&s.defect==='leak';
   s.held[k]=s.lock&&!leak?Math.max(active,s.held[k]):0;
   s.pressure[k]=leak?0:Math.max(active,s.held[k]);
 }
}
export function step(s,dt){
 if(!(dt>0)){tick(s,0);return s}
 while(dt>1e-9){const h=Math.min(dt,1/120);tick(s,h);dt-=h}
 return s;
}
function tick(s,h){
 s.t+=h;
 hydraulics(s);
 const [L,R]=s.pressure,land=s.mode==='land',flight=s.mode==='flight', t=s.t;
 const main=!flight&&(!land||t>=1.25),nose=main&&(!land||t>=3.05);
 const mainRise=main?(land?ease((t-1.25)/.42):1):0, noseRise=nose?(land?ease((t-3.05)/.42):1):0;
 s.contact=[main,main,nose];
 s.height=flight?.18:land?.18*(1-ease(t/1.25)):0;
 s.attitude=flight?.08:land?.105*(1-ease((t-1.86)/1.19)):0;
 const rolling=main&&s.speed>.001;
 const power=s.mode==='taxi'?.18:0;
 const decel=(L+R)*.67;
 if(main) s.speed=clamp(s.speed+h*(power-(rolling?.09:0)-s.speed*.08-decel),0,3);
 // Caster follows the direction of rolling contact. No mechanical rudder linkage.
 const demand=nose&&s.speed>.001?clamp((R-L)*1.28,-1,1)*limit:0;
 const slip=s.defect==='shimmy'&&s.speed>.08&&nose?Math.sin(t*25)*7*clamp(s.speed):0;
 if(nose&&s.speed>.001)s.caster=clamp(blend(s.caster,demand+slip,1-Math.exp(-h*10)),-limit,limit);
 s.turn=nose?s.speed*Math.tan(s.caster*Math.PI/180)/base:0;
 s.heading+=h*s.turn;s.travel+=s.speed*h;
 const wt=s.compression,transfer=rolling?(L+R)*.086:0;
 const pulse=(dt)=>dt<0?0:.49*Math.sin(Math.min(1,dt/.86)*Math.PI)*Math.exp(-dt*.89);
 const ml=wt*mainRise+(land?pulse(t-1.25):0)-transfer*.58;
 const nl=wt*noseRise+(land?pulse(t-3.05):0)+transfer;
 s.load=[clamp(ml*(1-s.weight)),clamp(ml*(1+s.weight)),clamp(nl)];
 s.phase=!main?'Airborne':!nose?'Mains in contact':s.speed>.001?(L+R>.03?'Braking':land?'Rollout':'Taxi roll'):'At rest';
 for(let i=0;i<3;i++){
   let v=i===2?Math.hypot(s.speed,s.turn*base):s.speed+(i===0?1:-1)*s.turn*track/2;
   let wanted=v/radius[i];
   if(!s.contact[i])s.rate[i]=Math.max(0,s.rate[i]-h*(.4+18*(s.pressure[i]||0)));
   else if(s.speed<=.001)s.rate[i]=0;
   else s.rate[i]=blend(s.rate[i],wanted,1-Math.exp(-h*22));
   s.angle[i]-=s.rate[i]*h;
 }
}
