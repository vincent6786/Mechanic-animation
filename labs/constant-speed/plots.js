import {section,clamp} from './model.js'
import {rad,radius,skinPoint,dimensions} from './mechanism.js'
// Look outward from the blade root, with the nose up. The same section
// samples drive the surface of the 3D blade and this velocity diagram.
function spanCut(s,r,x,y,length){
 const a=r*radius,[chord,,sweep]=dimensions(a),beta=section(s,r).beta*rad
 const points=[]
 for(const face of [1,-1])for(let i=0;i<=48;i++){
   const u=.5-.5*face*Math.cos(i*Math.PI/48)
   const [f,,z]=skinPoint(a,u,face,s.pitch)
   points.push([(x-(z-(.18*chord+sweep)*Math.cos(beta))*length/chord).toFixed(2),
     (y-(f-(.18*chord+sweep)*Math.sin(beta))*length/chord).toFixed(2)])
 }
 return '<path d="M'+points.map(p=>p.join(' ')).join(' L')+'Z" fill="url(#bladeSection)" stroke="#ddedf7" stroke-width="1.6"/>'
}
const blue='#7ac8ff',gold='#ffc06c',mint='#6ce8cb',gray='#adbed0',pale='#f2f8ff'
const line=(x,y,X,Y,c,style='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="2" '+style+'/>'
const txt=(x,y,text,c=gray,size=14,align='start')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-family="Inter,sans-serif" font-size="'+size+'" text-anchor="'+align+'">'+text+'</text>'
const path=(d,color,w=2)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linejoin="round"/>'
const angle=n=>n===null?'—':n.toFixed(1)+'°'
export function plots($){
 let station=.75, cursor=null, rows=[], last=-1
 function record(s,v){
   if(s.time<last){rows=[];last=-1;cursor=null}
   if(s.time-last<.075)return
   rows.push([s.time,s.target,s.rpm,v.display,s.pitch])
   last=s.time;rows=rows.filter(x=>x[0]>=s.time-20)
 }
 function init(view){
   const air=view==='air'
   $('plot').innerHTML='<label for="probe">'+(air?'Blade station':'Review history')+'<input id="probe" type="range" min="'+(air?40:0)+'" max="'+(air?90:100)+'" value="'+(air?station*100:100)+'"><output id="value"></output></label><svg id="diagram" role="img" aria-label="'+(air?'Local blade angle and airflow velocity vectors':'Selected, indicated and actual RPM above blade pitch')+'"></svg><p id="plotNote"></p>'
   cursor=null
   $('probe').oninput=e=>{if(air)station=Number(e.target.value)/100;else cursor=Number(e.target.value)===100?null:Number(e.target.value)/100}
 }
 function draw(view,s){
   const svg=$('diagram'),h=340,w=clamp(h*svg.clientWidth/Math.max(svg.clientHeight,1),410,940),mobile=w<580
   svg.setAttribute('viewBox','0 0 '+w+' '+h)
   let out=''
   if(view==='air'){
     const {beta,phi,alpha,tangential,axial}=section(s,station)
     $('value').textContent=Math.round(station*100)+'% R · '+(.915*station).toFixed(3)+' m'
     const x=w*.39,y=181,l=Math.min(310,w*.4),scale=Math.min(l/Math.max(175,tangential,axial),97/Math.max(1,axial))
     out+=txt(10,24,'β  Blade angle',gold)+txt(10,53,angle(beta),gold,23)
       +txt(w*.38,24,'φ  Inflow',blue)+txt(w*.38,53,angle(phi),blue,23)
       +txt(w*.7,24,'α  Angle of attack',mint)+txt(w*.7,53,angle(alpha),mint,23)
     out+=line(15,y,w-10,y,'#5e778a','stroke-dasharray="5 6"')+txt(16,y+23,'Rotation plane',gray,13)
     const length=Math.min(l,133/Math.max(.1,Math.sin(beta*rad)))
     out+='<defs><linearGradient id="bladeSection" x2="0" y2="1"><stop stop-color="#a4bed2"/><stop offset=".47" stop-color="#526e85"/><stop offset="1" stop-color="#263d52"/></linearGradient></defs>'
     if(phi!==null){
       // Free-stream markers are confined to the upstream region, clear
       // of the airfoil. They do not infer attached flow or stall behavior.
       const phase=(s.rotation*23*station+s.time*axial*.08)%18
       const extent=Math.min(x-12,110)
       out+='<g transform="translate('+x+' '+y+') rotate('+phi+')">'
       for(const n of [-1,0,1]){
         const off=n*17
         out+=line(-length*.32-extent*.58,off,-length*.32-10,off,blue,'stroke-dasharray="7 11" stroke-dashoffset="'+(-phase)+'" opacity=".65"')
       }
       out+='</g>'
     }
     out+=spanCut(s,station,x,y,length)
     out+='<g transform="translate('+x+' '+y+') rotate('+beta+')">'+line(-length*.41,0,length*.75,0,gold)+'</g>'
     const dx=tangential*scale,dy=axial*scale
     function vec(a,b,A,B,c){
       if(Math.hypot(A-a,B-b)<2)return ''
       return line(a,b,A,B,c)+'<path transform="translate('+A+' '+B+') rotate('+(Math.atan2(B-b,A-a)*180/Math.PI)+')" d="M0 0L-10 -4V4Z" fill="'+c+'"/>'
     }
     out+=vec(x,y,x+dx,y,mint)+vec(x+dx,y,x+dx,y+dy,gray)+vec(x,y,x+dx,y+dy,blue)
     if(phi!==null){
       const start=Math.min(beta,phi),end=Math.max(beta,phi),point=a=>[x+70*Math.cos(a*Math.PI/180),y+70*Math.sin(a*Math.PI/180)].join(' ')
       out+=path('M'+point(start)+' A70 70 0 0 1 '+point(end),mint,3)
     }
     out+=txt(10,304,'Rotation  '+tangential.toFixed(1)+' m/s',mint)+txt(w-10,304,'Forward  '+axial.toFixed(1)+' m/s',gray,14,'end')+txt(10,331,'Relative wind  '+Math.hypot(tangential,axial).toFixed(1)+' m/s',blue)+txt(w-10,331,'α = β − φ',pale,15,'end')
     $('plotNote').textContent='Angles use the local chord and rotation plane. View from root to tip, nose up. Blue shows relative wind. Twist is illustrative. Induced flow and swirl are omitted.'
   }else{
     const left=54,right=w-12,b=Math.max(5,s.time),a=Math.max(0,b-20),x=t=>left+(right-left)*(t-a)/(b-a)
     const at=cursor===null?s.time:a+cursor*(Math.min(b,s.time)-a),row=rows.reduce((p,r)=>Math.abs(r[0]-at)<Math.abs(p[0]-at)?r:p,rows[0])
     $('value').textContent=cursor===null?'Live · 20 s':row[0].toFixed(1)+' s'
     const top=Math.max(3000,...rows.map(r=>Math.ceil(r[2]/500)*500))
     const y=(n,i)=>i===4?306-(n-10)*4:191-144*n/top
     const grid=(n,i,c)=>line(left,y(n,i),right,y(n,i),c||'#435a70','stroke-dasharray="3 5"')+txt(45,y(n,i)+4,n+(i===4?'°':''),c||gray,12,'end')
     const points=[...rows,[s.time,s.target,s.rpm,s.fault==='tach'?s.frozen:s.rpm,s.pitch]]
     for(const n of [0,1000,2000,2700])out+=grid(n,2,n===2700?'#ff8f7c':null)
     for(const n of [11,20,30])out+=grid(n,4)
     const colors=[null,blue,mint,'#edacff',gold]
     for(const i of [1,2,3,4]){
       const d=points.map((r,j)=>(j?'L':'M')+x(r[0]).toFixed(1)+' '+y(r[i],i).toFixed(1)).join(' ')
       out+=path(d,colors[i],i===2?3.6:2).replace('<path',i===3?'<path stroke-dasharray="3 6"':i===1?'<path stroke-dasharray="9 6"':'<path')
     }
     out+=line(x(row[0]),37,x(row[0]),310,'#8295a6','stroke-opacity=".6"')
     for(let i=0;i<=4;i++)out+=txt(left+(right-left)*i/4,328,(a+(b-a)*i/4).toFixed(1)+'s',gray,12,i===4?'end':'middle')
     out+=txt(5,24,'Selected '+Math.round(row[1]),blue,mobile?13:16)+txt(w*.36,24,'Shaft '+Math.round(row[2]),mint,mobile?13:16)+txt(w-8,24,'Indicated '+Math.round(row[3]),colors[3],mobile?13:16,'end')+txt(left,217,'Blade angle   '+angle(row[4]),gold)
     $('plotNote').textContent='Upper plot in RPM. Red marks 2,700 RPM. Pause and slide to inspect the recorded values. Try Frozen RPM display to separate the dotted indication from shaft speed.'
   }
   svg.innerHTML=out
 }
 return {init,record,draw,reset(){last=-1;rows=[];cursor=null;if($('probe')&&$('probe').max==='100')$('probe').value=100}}
}
