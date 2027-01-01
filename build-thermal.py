"""Assemble two self-contained viewers using the shared aircraft viewer and explorer ventilation.
Run python3 build-thermal.py with Blender 4.3 on PATH, or supply a directory
containing the already exported Blender files and paths.json. See --help.
"""
import argparse, base64, json, gzip, tempfile, subprocess, zipfile
from pathlib import Path

parser=argparse.ArgumentParser()
parser.add_argument('export',nargs='?',help='directory that already holds thermal.glb and paths.json')
parser.add_argument('--out',help='directory for the pages and ZIP files instead of public/')
parser.add_argument('--viewer-only',action='store_true',help='skip the ZIP files')
args=parser.parse_args()
temp=tempfile.TemporaryDirectory()
export=Path(args.export or temp.name)
if not args.export:
    subprocess.run(['blender','-b','--factory-startup','--python-exit-code','1','-P','thermal-model.py','--',str(export)],check=True)
root=Path('public')
# Build both linked lessons from the same current geometry, including the
# offline switch between cooling and cabin air. Leave the aircraft page alone.
subprocess.run(['node','aircraft/tools/build.mjs','--thermal'],cwd='labs',check=True)
aircraft=Path('labs/dist/DA40-Thermal.html').read_text()
# The aircraft viewer calls window.thermalLesson() instead of its own interface.
marker='<!--lesson-->'
assert aircraft.count(marker)==1 and 'thermalLesson' in aircraft, 'Build the aircraft lab first: node aircraft/tools/build.mjs'
model=base64.b64encode(gzip.compress((export/'thermal.glb').read_bytes(),mtime=0)).decode()
metadata=(export/'paths.json').read_text()
source=Path('thermal.html').read_text()
styles=source.split('<style>')[1].split('</style>')[0]
guide=source.split('<guide>')[1].split('</guide>')[0]
js=source.split('<script>')[1].split('</script>')[0]
assert not any(x in js for x in ['</script>','</body>'])
code=js.replace('ASSET_METADATA',metadata).replace('BINARY_ASSET',model)
# The aircraft page supplies the renderer, loader, aircraft animation and styling.
# Only the page texts, the styles and the lesson script are added.
def makepage(cabin):
    title='Cabin heat, ventilation & CO' if cabin else 'Engine cooling & exhaust'
    page,viewer=aircraft.split(marker)
    page=page.replace('Mechanical explorer',title).replace('</style>',styles+'\n</style>',1)
    page=page[:page.index('<h2>Explore the DA40-180')]+guide+page[page.index('</dialog>'):]
    page=page.replace('max="16" step=".01"','max="8" step=".01"').replace('Demo time in seconds','Animation time in seconds')
    page=page.replace('Loading aircraft…','Loading '+title+'…').replace('MECHANICAL SYSTEMS','DA40-180 SYSTEMS')
    page=page.replace('<div id="points"></div>','<div id="points"></div><div id="legend"></div><div id="alert" hidden></div>')
    page=page.replace('<div id="note">','<div id="note" aria-live="polite">').replace('</aside>','<button id="swap"></button></aside>')
    page=page.replace('Play demonstration','Play animation').replace('Demonstration','Flow animation')
    # thermalFallback gives the diagram alone when the 3D model cannot start.
    lesson=code.replace('START_PHASE',str(cabin).lower())
    lesson='<script>async function thermalLesson(runtime){\n'+lesson+'\n}\nwindow.thermalFallback=()=>thermalLesson(null);</script>\n'
    return page+lesson+viewer
out=Path(args.out) if args.out else root/'systems'
models=Path(args.out) if args.out else root/'models'
out.mkdir(parents=True,exist_ok=True)
for phase in ['Cabin','Cooling']:
    name='DA40-'+phase
    page=makepage(phase=='Cabin')
    (out/(name+'.html')).write_text(page)
    if args.viewer_only: continue
    with zipfile.ZipFile(models/(name+'.zip'),'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for ext in ['.glb','.blend']:
            z.write(export/(name+ext),name+ext)
        z.writestr('README.txt','DA40-180 • '+phase+' study hardware\n\nThe GLB contains the system parts alone. The Blender scene includes hidden supporting parts for the companion lesson. The online and downloadable HTML viewers contain the complete installation, the existing aircraft and the interactive animation.\n\nModel aligned to the DA40-180 airframe lab. Append into its Blender file at the world origin. Units in metres. Illustrative shapes, dimensions, and routing. For study only.\n')
        if phase=='Cabin':
            z.write(export/'thermal.glb','Thermal-complete.glb')
            z.write(export/'paths.json','paths.json')
