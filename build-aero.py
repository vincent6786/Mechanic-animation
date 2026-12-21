"""Build an offline lesson using the classroom DA40, bundled Three.js and meshopt."""
from pathlib import Path
import json,struct,zipfile,base64
p=Path('public')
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
        return src['nodes'][i].get('extras',{}).get('layer','')[:2] not in ['20','21','25','26']
    doc['scene']=0
    doc['scenes']=[{'nodes':[take('nodes',i) for i in src['scenes'][0]['nodes'] if retain(i)]}]
    doc['buffers'][0]['byteLength']=len(data)
    js=json.dumps(doc,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    return struct.pack('<4sIII4s',b'glTF',2,len(data)+len(js)+28,len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data
def encode(a):return base64.b64encode(a).decode()
air=(p/'systems/DA40-180.html').read_text()
lib=air.split('<script>')[1].split('var Ns=Rf(')[0]
assert lib.startswith('(()=>{') and 'var QU=' in lib and lib.endswith(';')
lib='\n'.join(line.rstrip() for line in lib.split('\n'))
lib+='window.flightKit={Vector:A,Scene:Hn,Group:kt,Camera:mt,Control:Zo,Renderer:No,Light:Wn,Loader:Go,decoder:QU,unpack:Rf,aces:to}})();'
cpu=Path('thermal.html').read_text().split('let software=null\n')[1].split('const pressed=')[0]
html=Path('aero.html').read_text()
for tag,src in [('CASES',Path('aero-cases.js').read_text()),('THREE',lib),('SOFTWARE',cpu),('AIRCRAFT',encode(aircraft())),('INTER',encode((p/'fonts/inter.woff2').read_bytes())),('MONO',encode((p/'fonts/mono.woff2').read_bytes()))]:
    assert html.count('%%'+tag+'%%')==1
    html=html.replace('%%'+tag+'%%',src)
html+=air.split('</html>',1)[1]+'\n<!--\n'+(p/'fonts/Plex.txt').read_text()+'\n-->\n'
(p/'systems/DA40-Aerodynamics.html').write_text(html)
print('Built offline lab',len(html))
