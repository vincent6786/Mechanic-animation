"""Check the deployed static catalog against the files it references."""
from pathlib import Path
import re,zipfile,json,struct
root=Path('public')
source=(root/'app.js').read_text()
rows=re.findall(r"^ \['([^']+)','[^']*','([^']+)','[^']*','([^']+)','([^']*)','[^']*'\]",source,re.M)
assert len(rows)==len(set(r[0] for r in rows))==18
assert len(list((root/'systems').glob('*.html')))==18
assert len(list((root/'models').glob('*.zip')))==13
assert len(list((root/'films').glob('*.mp4')))==4
for id,cat,base,img in rows:
 name=base if base=='engine' else 'DA40-'+base
 assert (root/'systems'/(name+'.html')).is_file(),id
 assert (root/'images'/(img or name+'.webp')).is_file(),id
 if id in ['controls','electrical','ignition','governor']:
  assert (root/'films'/(name+'.mp4')).is_file()
 if id in ['cabin','cooling','architecture','g1000','starting']:continue
 if base=='engine':name='IO-360-M1A'
 with zipfile.ZipFile(root/'models'/(name+'.zip')) as z:
  assert z.testzip() is None
  assert len(z.read(name+'.blend'))>100000
  data=z.read(name+'.glb')
  assert struct.unpack_from('<4sII',data)==(b'glTF',2,len(data))
  n=struct.unpack_from('<I',data,12)[0]
  assert json.loads(data[20:20+n])['meshes']
print('Verified 18 system pages, all thumbnails, 13 model sets and 4 film paths.')
