"""Assemble two self-contained viewers using the read-only DA40 aircraft bundle.
Run python3 build-thermal.py with Blender 4.3 on PATH, or supply a directory
containing the already exported Blender files and paths.json.
"""
import sys, base64, json, gzip, tempfile, subprocess, zipfile
from pathlib import Path

temp=tempfile.TemporaryDirectory()
export=Path(sys.argv[1]) if len(sys.argv)>1 else Path(temp.name)
if len(sys.argv)==1:
    subprocess.run(['blender','-b','--factory-startup','--python-exit-code','1','-P','thermal-model.py','--',str(export)],check=True)
root=Path('public')
aircraft=(root/'systems/DA40-180.html').read_text()
boot='Vh(),Rh(),bf(),ni("exterior"),Xs(0,F3),V3.render(Cn,lt),ge("loader").hidden=!0,requestAnimationFrame(pu)'
assert aircraft.count(boot)==1, 'Check the airframe viewer bindings before rebuilding'
model=base64.b64encode(gzip.compress((export/'thermal.glb').read_bytes(),mtime=0)).decode()
metadata=(export/'paths.json').read_text()
source=Path('thermal.html').read_text()
styles=source.split('<style>')[1].split('</style>')[0]
guide=source.split('<guide>')[1].split('</guide>')[0]
js=source.split('<script>')[1].split('</script>')[0]
assert not any(x in js for x in ['</script>','</body>'])
# The existing bundle supplies the licensed renderer, loader, aircraft animation
# and styling. Only the boot and UI content of the two derived pages change.
def makepage(cabin):
    title='Cabin heat, ventilation & CO' if cabin else 'Engine cooling & exhaust'
    page=aircraft.replace('Mechanical explorer',title).replace('</style>',styles+'\n</style>',1)
    page=page[:page.index('<h2>Explore the DA40-180')]+guide+page[page.index('</dialog>'):]
    page=page.replace('max="16" step=".01"','max="8" step=".01"').replace('Demo time in seconds','Animation time in seconds')
    page=page.replace('Loading aircraft…','Loading '+title+'…').replace('Mechanical systems'.upper(),'DA40-180 SYSTEMS')
    page=page.replace('<div id="points"></div>','<div id="points"></div><div id="legend"></div><div id="alert" hidden></div>')
    page=page.replace('<div id="note">','<div id="note" aria-live="polite">').replace('</aside>','<button id="swap"></button></aside>')
    page=page.replace('Oh().catch(i=>{console.error(i),ge("loader").textContent=', 'Oh().catch(i=>{console.error(i),window.thermalFallback?.(i),ge("loader").textContent=')
    page=page.replace('Play demonstration','Play animation').replace('Demonstration','Flow animation')
    # Install the diagram-only fallback outside the WebGL boot, including on
    # devices without WebGL. Keep the entire assembly embedded for offline use.
    code=js.replace('START_PHASE',str(cabin).lower()).replace('ASSET_METADATA',metadata).replace('BINARY_ASSET',model)
    page=page.replace('<script>(()=>','<script>async function thermalLesson(runtime){\n'+code+'\n}\nwindow.thermalFallback=()=>thermalLesson(null);</script>\n<script>(()=>',1)
    # Avoid the costly HDR environment prefilter on CPU-only WebGL.
    page=page.replace('function Vh(){let i=new ko,e=new Gi(V3);','function Vh(){if(!qs){let i=new ko,e=new Gi(V3);').replace('e.dispose(),i.dispose();function t(f,U,u,c,p)','e.dispose(),i.dispose()}function t(f,U,u,c,p)')
    assert 'function Vh(){if(!qs)' in page and 'i.dispose()}function t(f,U,u,c,p)' in page
    # Keep the GLTF loaders and real OrbitControls even without WebGL 2.
    page=page.replace('function Oh(){V3=new No(', 'function Oh(){try{V3=new No(').replace('V3.toneMappingExposure=1.13;let t=await new Go()', 'V3.toneMappingExposure=1.13}catch{V3=null;qs=true}let t=await new Go()')
    assert 'catch{V3=null;qs=true}' in page
    bindings='{mf,geometries:{Vector:A},Go,Rf,ks,lf,Cn,lt,V3,Bt,ta,Ot,qs,ru,xf,yf,tu,cf,nu,Eh}'
    return page.replace(boot,'Vh(),await thermalLesson('+bindings+')')
for phase in ['Cabin','Cooling']:
    name='DA40-'+phase
    page=makepage(phase=='Cabin')
    (root/'systems'/(name+'.html')).write_text(page)
    if '--viewer-only' in sys.argv: continue
    with zipfile.ZipFile(root/'models'/(name+'.zip'),'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for ext in ['.glb','.blend']:
            z.write(export/(name+ext),name+ext)
        z.writestr('README.txt','DA40-180 • '+phase+' study hardware\n\nThe GLB contains the system parts alone. The Blender scene includes hidden supporting parts for the companion lesson. The online and downloadable HTML viewers contain the complete installation, the existing aircraft and the interactive animation.\n\nModel aligned to the DA40-180 airframe lab. Append into its Blender file at the world origin. Units in metres. Illustrative shapes, dimensions, and routing. For study only.\n')
        if phase=='Cabin':
            z.write(export/'thermal.glb','Thermal-complete.glb')
            z.write(export/'paths.json','paths.json')
