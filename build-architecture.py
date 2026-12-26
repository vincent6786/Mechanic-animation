"""Bundle the existing instrument renderer into the standalone architecture lesson."""
from pathlib import Path
import json
root = Path('public/systems')
target = root/'DA40-Architecture.html'
src = (root/'DA40-G1000-Simulator.html').read_text().split('const data=[')[0]
def change(a,b):
    global src
    assert a in src,a
    src=src.replace(a,b,1)
change('</style>',"""
body{padding:0!important;margin:0;max-width:none;min-height:0;overflow:hidden;background:#080f18}
body>*:not(#wrap):not(svg){display:none!important}
#wrap{width:100%;overflow:hidden}
#deck[data-layout]{min-width:0!important;max-width:none!important;width:100%;padding:0;border:0;gap:0}
#deck svg.gdu,#deck #audio{width:100%;height:auto}
/* Both displays above each other with the audio panel beside them. */
#deck[data-layout=stack]{grid-template:auto auto/1360fr 316fr;gap:6px;align-items:center}
#deck[data-layout=stack] #audio{display:block;grid-area:1/2/3/3}
</style>""")
change('<script>',"""<script>
let state={att:true,hdg:true,temp:true,air:true,alt:true,eis:true,rad:[1,2],nav:[1,2],off:[]}
const out=id=>state.off.includes(id),lost=type=>out(type==='mp'?'map':type)
// The lesson around the displays listens for these messages: backup, view, notice.
const up=(deck,value)=>parent.postMessage({deck,value},'*')
""")
change('function drawDeck(state,combo){','function drawDeck(stimulus,combo){')
change('const v=powerData(state),f=v.f','const v=powerData(stimulus),f=v.f')
change('bad:v.f===6','bad:!state.eis')
change('bad=failed(v.f)===9+i','bad=!state.rad.includes(i+1)')
change("const failed=f=>f===9||f===10?f:essOn()?10:Number($('loss').value)","const failed=()=>out('pfd')?9:out('mfd')?10:0")
change("if(dead()||failed(f)===9+i)","if(out(i?'mfd':'pfd'))")
change("if(dead()||failed(f)===9+side", "if(out(side?'mfd':'pfd')")
change("if(n==='SYNC'){if(![8,11].includes(f))","if(n==='SYNC'){if(state.hdg)")
change("if(!n)return\n if(radioKey", """if(!n)return
 if((out('gtx')||!state.rad.length)&&['XPDR','IDENT'].includes(n))return
 if(out('gma')&&/^(mic|listen):/.test(n))return
 if(radioKey""")
change("if(winds&&![7,8,11].includes(f))","if(winds&&state.air&&state.temp&&state.hdg&&state.nav.length)")
change("if(![8,11].includes(f))brg","if(state.hdg)brg")
change("if(b&&!(i&&failed(f)===10))s+=box(706","if(b&&state.rad.includes(i+1))s+=box(706")
change("let cx=combo?517:459,bad=v.f===7","let cx=combo?517:459,bad=!state.temp")
change("let s=horizon(v.f,cx)+tapes(v,cx)+compass(v.f,cx)", """let s=horizon(state.att?0:8,cx)+tapes({...v,f:state.alt?0:7},cx)+compass(state.hdg?0:11,cx)
 const x=cx-292
 if(!state.air&&state.alt)s+=box(x-1,115,85,338,'#112334')+X(x,116,82,336)
 if(!state.air||!state.temp)s+=box(x,453,90,25,ink)+text(x+45,472,'TAS ×',warn,17)
 if(!state.air)s+=text(x+40,104,'IAS',yellow,19)
 if(!state.alt)s+=text(cx+297,474,'ALT / VSI',yellow,17)
 if(!state.hdg&&state.att)s+=X(cx-42,405,84,31)
 if(!source&&!state.nav.length)s+=box(cx-94,522,77,35,ink)+text(cx-56,547,state.dr?'DR':'GPS ×',yellow,20)
 if(source&&!state.rad.includes(source))s+=X(cx-90,526,71,35)
 """)
# The simulator itself now points the course pointer straight up without heading; assert it stays that way.
change("fail?0:routeCourse()-course","fail?0:routeCourse()-course")
change("s+=overlays(v.f)","""s+=overlays(v.f)
 if(out('gtx')||!state.rad.length)s+=box(719,707,164,28,ink)+text(800,727,'XPDR',white,16)+X(722,710,155,21)""")
# No GPS position: the HSI keeps the course pointer but drops the GPS deviation bar.
change("+box(-3,-65,6,130,src)","+(source||state.nav.length?box(-3,-65,6,130,src):'')")
# Without the ADC there is no pressure altitude to report: ALT stays selected, marked × in yellow, as in the simulator.
change("xp.mode==='ALT'&&values(t).f===7?' ×':''","xp.mode==='ALT'&&out('adc')?' ×':''")
change("bad&&xp.mode==='ALT'?yellow:green","out('adc')&&xp.mode==='ALT'?yellow:green")
change("if(inset&&!combo)","if(inset&&!combo&&state.nav.length)")
change("return s+box(216,0", """if(!state.nav.length)s+=box(218,0,552,26,ink)+text(494,21,state.position,yellow,19)
 return s+box(216,0""")
change("if(routePanel&&routeSide", """if(!pfd&&page!=='ENGINE'&&!state.nav.length){
 if(!state.dr||out('ahrs')||out('mag'))face+=box(151,92,873,642,'#14191e')
 else face+=box(562,352,88,100,'#181d25')+text(606,410,'DR',yellow,34)
 face+=box(325,163,540,50,ink)+text(595,198,state.position,yellow,26)
 }
 if(routePanel&&routeSide""")
change("function roundGauge(x,y,r,type,n,label,bad){","function roundGauge(x,y,r,type,n,label,bad){bad=bad||lost(type)")
change("arr.forEach(([typ,n,title],i)=>{","""arr.forEach(([typ,n,title],i)=>{
 const bad=!state.eis||lost(typ)
 if(state.eis&&lost(typ))s+=X(i?9:-95,-52,86,90)""")
change("let g=graduation(typ,64","let bad=v.bad||lost(typ);let g=graduation(typ,64")
change("let y=314+53*i","let bad=v.bad||lost(typ),y=314+53*i")
change("let y=i<6?342","let bad=v.bad||lost(typ)||!typ&&out('ff'),y=i<6?342")
change("bad?'×':calc[i]","bad||out('ff')?'×':calc[i]")
change("'FF '+v.fuel.toFixed(1)+' GPH'","out('ff')?'FF ×':'FF '+v.fuel.toFixed(1)+' GPH'")
change("$('backup').onclick=()=>{back=!back;rev=['',''];render()}","$('backup').onclick=()=>up('backup')")
change("if(key===' '){e.preventDefault();$('play').click()}","if(key===' ')e.preventDefault()")
change("if(innerWidth<680)setLayout('pfd')\n\nbezel","bezel")
change(" $('deck').dataset.layout=name"," $('deck').dataset.layout=name;up('view',name)")
change("if(layout!=='both'&&layout!==(side","if(!['both','stack'].includes(layout)&&layout!==(side")
change("if(combo){closeMenu();rev[side]='ENGINE'}","if(combo){closeMenu();rev[side]=rev[side]==='ENGINE'?'':'ENGINE'}")
change('render();openAt();requestAnimationFrame(tick)','render()')
# The lesson names its own views, so the displays inside it stay silent.
change("function tell(){if(parent!==window)parent.postMessage({view:tab==='standby'?'dials':tab==='flight'&&withPresets?'presets':linkNames[$('deck').dataset.layout]},location.origin==='null'?'*':location.origin)}",'function tell(){}')
change("else {$('prompt').textContent=n+' is a visual reference only. See Guide for supported controls.';return}","else {up('notice',n+' is a visual reference in this trainer.');return}")
change("if(routeAction(n,side))","if(!state.nav.length&&['D→','FPL','NRST'].includes(n)){up('notice','Route practice is disabled without GPS position.');return}\n if(routeAction(n,side))")
src+="""
window.applyState=next=>{
 state=next
 back=next.rev
 if(next.profile!==$('profile').value){
 $('profile').value=next.profile;schoolPage='';page='MAIN';rev=['',''];lev=false
 }
 if(!next.nav.length)routePanel=''

 if(out('gtx')||!next.rad.length)closeMenu()
 if(out('gma')){mic=0;listen=[true,false,false,false]}
 $('deck').dataset.layout=next.layout
 audio()
 if(out('gma'))$('audio').insertAdjacentHTML('beforeend',box(6,46,146,565,'#080e14ed')+text(79,307,'AUDIO',yellow,23)+text(79,343,'FAIL',yellow,23))
 render()
}
window.engine=()=>$('engineKey').click()
addEventListener('message',e=>{
 if(e.source!==parent)return
 const {deck,value}=e.data??{}
 if(deck==='apply')applyState(value)
 if(deck==='engine')engine()
 if(deck==='reset')resetDeck()
})
window.resetDeck=()=>{closeMenu();schoolPage='';rev=['',''];page='MAIN';lev=false;routePanel='';inset=false;source=0;resetXP();hdg=220;setAlt=3500;baro=29.92;range=2;declutter=0;roads=terrain=true;rx=makeRadios();mic=0;listen=[true,false,true,false];winds=false;brg=[false,false];destination=2;fuelEst=32;spent=8.2;cyl=[-1,-1];assist=[false,false]}
</script></html>"""
prefix=target.read_text().split("$('cockpit').srcdoc=")[0]
target.write_text(prefix+"$('cockpit').srcdoc="+json.dumps(src,ensure_ascii=False).replace('</','<\\/')+'\n</script></html>\n')
