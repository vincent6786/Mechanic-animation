"""Check the deployed static catalog against the files it references."""
from pathlib import Path
from urllib.parse import urlsplit
import re,zipfile,json,struct
root=Path('public')
home=(root/'index.html').read_text()
assert not (root/'DA40-Review.pdf').exists() and 'DA40-Review.pdf' not in home
references=home.split('<div class="manuals">',1)[1].split('<div class="eyebrow classroom">',1)[0]
for number in ['6.01.01-E','6.02.01','60297-36','E-124']:
 assert number in references,number
publishers={'partners.diamondaircraft.com','support.garmin.com','www.lycoming.com','www.mt-propeller.com'}
links=re.findall(r'<a\s+href="([^"]+)"',references)
assert all(urlsplit(url).scheme=='https' for url in links)
assert {urlsplit(url).hostname for url in links}==publishers
# Review new publishers explicitly before adding links inside offline simulators.
sources=publishers | {'static.garmin.com','www.faa.gov','www.easa.europa.eu','www1.grc.nasa.gov','precisionairmotive.com'}
for page in (root/'systems').glob('*.html'):
 for url in re.findall(r'''href=["'](https?://[^"']+)["']''',page.read_text()):
  assert urlsplit(url).hostname in sources,(page,url)
print('Verified manufacturer references and simulator source domains.')
source=(root/'app.js').read_text()
rows=re.findall(r"^ \['([^']+)','[^']*','([^']+)','[^']*','([^']+)','([^']*)','[^']*'\]",source,re.M)
assert len(rows)==len(set(r[0] for r in rows))==21
# A redirect keeps the old standalone propeller URL working.
pages={p.stem for p in (root/'systems').glob('*.html')}
canonical={r[2] if r[2]=='engine' else 'DA40-'+r[2] for r in rows}
assert pages==canonical|{'DA40-Propeller'}
assert 'location.replace("DA40-Propeller-Study.html"' in (root/'systems/DA40-Propeller.html').read_text()
assert 'propeller' in [r[0] for r in rows] and 'governor' not in [r[0] for r in rows]
assert len(list((root/'models').glob('*.zip')))==16
assert len(list((root/'films').glob('*.mp4')))==4
for id,cat,base,img in rows:
 name=base if base=='engine' else 'DA40-'+base
 assert (root/'systems'/(name+'.html')).is_file(),id
 assert (root/'images'/(img or name+'.webp')).is_file(),id
 if id in ['controls','electrical','ignition','propeller']:
  assert (root/'films'/(name+'.mp4')).is_file()
 if id in ['compartment','nav','aero','architecture','g1000','starting']:continue
 if base=='engine':name='IO-360-M1A'
 with zipfile.ZipFile(root/'models'/(name+'.zip')) as z:
  assert z.testzip() is None
  assert len(z.read(name+'.blend'))>100000
  data=z.read(name+'.glb')
  assert struct.unpack_from('<4sII',data)==(b'glTF',2,len(data))
  n=struct.unpack_from('<I',data,12)[0]
  assert json.loads(data[20:20+n])['meshes']
# The home page lists every view and lesson of a lab under the same key.
names={id:set(re.findall(r'(\w+):\'',row)) for id,row in re.findall(r"^ (\w+):\{(.*?)\},?$",source.split('const views={')[1].split('\n}\n')[0],re.M)}
assert set(names)=={r[0] for r in rows}
# Each page is a card of its own or a chapter of one, never both.
part=source.split('const chapters={')[1].split('\n}\n')[0]
heads=re.findall(r'^ (\w+):\[',part,re.M)
paged={at.split('/')[0] for at in re.findall(r"^  \['([\w/]+)'",part,re.M)}
carded=re.findall(r"'(\w+)'",' '.join(re.findall(r"^ \['[^']*','[^']*',\[(.*?)\]\]",source.split('const groups=[')[1].split('\n]\n')[0],re.M)))
assert len(carded)==len(set(carded))==18 and set(heads)<=set(carded)
assert set(carded)|paged=={r[0] for r in rows} and not (paged-set(heads))&set(carded)
assert re.search(r'Explore 18 systems',home)
assert 'href="explorer.html"' in home
explorer=(root/'explorer.html').read_text()
assert '<canvas id="model"' in explorer and '/*SCRIPT*/' not in explorer and '/*STYLES*/' not in explorer
assert '<script src=' not in explorer and 'download="DA40-Explorer.html"' in home
print('Verified standalone explorer and both Hangar entry points.')
for id,cat,base,img in rows:
 page=re.sub(r'base64,[A-Za-z0-9+/=]+','',(root/'systems'/((base if base=='engine' else 'DA40-'+base)+'.html')).read_text())
 if id=='g1000':continue
 shown=set(re.findall(r'data-(?:view|chapter|scene|mode)="(\w+)"',page))
 if id=='aero':shown=set(re.findall(r"^ \['(\w+)','",page.split('const lessons=[')[1].split('\n]\n')[0],re.M))
 if id=='nav':shown=set(re.findall(r"'(\w+)'",page.split('const topics=[')[1].split(']')[0]))
 assert shown<=names[id],(id,shown-names[id])
 if id in ['aero','nav']:assert shown==names[id],id
print('Verified 18 systems with 21 pages and one legacy redirect, all thumbnails, 16 model sets and 4 film paths.')
