"""Build an offline lesson using the classroom DA40, bundled Three.js and meshopt."""
from pathlib import Path
import argparse,re,json,struct,zipfile,base64,subprocess
parser=argparse.ArgumentParser()
parser.add_argument('--out',help='directory for the page instead of public/systems')
args=parser.parse_args()
p=Path('public')
redrawn=re.compile(r'(Composite_shell|Forward_canopy|Left_rear_door|Cabin_arch|Split_engine_cowl|Swept_fin|Rudder|Pitot_static_probe|Upturned_tip_[LR]|Type_badge_.*)$')
def aircraft():
    # Keep the exterior including its real hinge origins and composite materials.
    glb=zipfile.ZipFile(p/'models/DA40-180.zip').read('DA40-180.glb')
    n=struct.unpack_from('<I',glb,12)[0]
    src=json.loads(glb[20:20+n])
    raw=glb[28+n:]
    doc={k:src[k] for k in ('asset','extensionsUsed','extensionsRequired','buffers')}
    data=bytearray()
    cache={}
    def take(key,i):
        if (key,i) in cache:return cache[key,i]
        a=src[key][i]
        out=doc.setdefault(key,[])
        index=cache[key,i]=len(out)
        out.append(a)
        if key=='nodes':
            # exterior.js draws these parts anew. Only their place in the tree is needed.
            if redrawn.match(a.get('name','')):a.pop('mesh',None)
            if 'children' in a:a['children']=[take('nodes',v) for v in a['children'] if retain(v)]
            if 'mesh' in a:a['mesh']=take('meshes',a['mesh'])
        if key=='meshes':
            for v in a['primitives']:
                for k,m in v['attributes'].items():v['attributes'][k]=take('accessors',m)
                for k,j in [('indices','accessors'),('material','materials')]:
                    if k in v:v[k]=take(j,v[k])
        if key=='accessors':a['bufferView']=take('bufferViews',a['bufferView'])
        if key=='bufferViews':
            b=a['extensions']['EXT_meshopt_compression']
            pos=b.get('byteOffset',0)
            b['byteOffset']=len(data)
            data.extend(raw[pos:pos+b['byteLength']])
            data.extend(bytes((-len(data))%4))
        return index
    def retain(i):
        return src['nodes'][i].get('extras',{}).get('layer','')[:2] not in ['20','21','22','23','25','26']
    doc['scene']=0
    doc['scenes']=[{'nodes':[take('nodes',i) for i in src['scenes'][0]['nodes'] if retain(i)]}]
    doc['buffers'][0]['byteLength']=len(data)
    js=json.dumps(doc,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    return struct.pack('<4sIII4s',b'glTF',2,len(data)+len(js)+28,len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data
def encode(a):return base64.b64encode(a).decode()
# The aircraft page supplies the licence comment. A newly built lab wins over the published page.
built=Path('labs/dist/DA40-180.html')
air=(built if built.exists() else p/'systems/DA40-180.html').read_text()
subprocess.run(['node','tools/flightkit.mjs'],cwd='labs',check=True)
lib=Path('labs/dist/flightkit.js').read_text().replace('</script','<\\/script')
cpu=Path('thermal.html').read_text().split('let software=null\n')[1].split('const pressed=')[0]
html=Path('aero.html').read_text()
for tag,src in [('CASES',Path('aero-cases.js').read_text()),('THREE',lib),('SOFTWARE',cpu),('AIRCRAFT',encode(aircraft())),('INTER',encode((p/'fonts/inter.woff2').read_bytes())),('MONO',encode((p/'fonts/mono.woff2').read_bytes()))]:
    assert html.count('%%'+tag+'%%')==1
    html=html.replace('%%'+tag+'%%',src)
html+=air.split('</html>',1)[1]+'\n<!--\n'+(p/'fonts/Plex.txt').read_text()+'\n-->\n'
out=Path(args.out) if args.out else p/'systems'
out.mkdir(parents=True,exist_ok=True)
(out/'DA40-Aerodynamics.html').write_text(html)
print('Built offline lab',len(html))
