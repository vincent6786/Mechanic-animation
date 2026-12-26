"""Compile the offline cockpit after building the four mechanical viewers."""
from pathlib import Path
import base64
import gzip
import json

root = Path(__file__).resolve().parent
out = root.parent / 'dist'
src = (root / 'cockpit.template.html').read_text(encoding='utf-8')
for part in ('panel.css', 'panel.html', 'instruments.js', 'console.js'):
    tag = '__' + part + '__'
    assert src.count(tag) == 1, tag
    src = src.replace(tag, (root / part).read_text(encoding='utf-8'))

data = []
for name in ('Electrical', 'Engine-Lab', 'Oil', 'Propeller-Study'):
    viewer = (out / ('DA40-' + name + '.html')).read_bytes()
    data.append(base64.b64encode(gzip.compress(viewer, mtime=0)).decode('ascii'))
assert src.count('__EMBEDDED_VIEWS__') == 1
target = out / 'DA40-G1000-Simulator.html'
target.write_bytes(src.replace('__EMBEDDED_VIEWS__', json.dumps(data)).encode('utf-8'))
print('Built', target.name)
