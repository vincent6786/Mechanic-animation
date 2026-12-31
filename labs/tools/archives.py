"""Pack the model downloads of the site: the Blender scene and the compressed GLB of each lab.

Run in labs/ after the models are built (build/*.blend) and optimised:
    python3 tools/archives.py            every lab whose model changed
    python3 tools/archives.py Oil Fuel   these labs, changed or not
The cabin and cooling archives come from ../build-thermal.py, the propeller archive from
constant-speed/pack.py. Oil and Induction hold the uncompressed GLB, which every 3D program can read.
"""
from pathlib import Path
import sys
import zipfile

here = Path(__file__).resolve().parent.parent
glbs = {p.stem: p for p in [*here.glob('*/assets/*.glb'), *here.glob('*/*.glb')]
        if p.parts[len(here.parts)] not in ('build', 'dist', 'node_modules')}
glbs.update({name: here / 'build' / (name + '.glb') for name in ('DA40-Oil', 'DA40-Induction')})
elsewhere = ('DA40-Cabin', 'DA40-Cooling', 'DA40-Propeller', 'DA40-Propeller-Study')
wanted = sys.argv[1:]
for archive in sorted((here.parent / 'public' / 'models').glob('*.zip')):
    name = archive.stem
    if name in elsewhere or wanted and name.removeprefix('DA40-') not in wanted:
        continue
    glb = glbs.get('engine' if name == 'IO-360-M1A' else name)
    blend = here / 'build' / (name + '.blend')
    if not glb or not blend.exists():
        print(name, 'has no built model here, kept as it is')
        continue
    if not wanted:
        with zipfile.ZipFile(archive) as old:
            if old.read(name + '.glb') == glb.read_bytes():
                continue
    assert blend.stat().st_mtime < glb.stat().st_mtime + 86400, f'{name}: optimise the model first'
    with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for source, target in ((blend, name + '.blend'), (glb, name + '.glb')):
            z.write(source, target)
    print(name, f'{archive.stat().st_size / 1e6:.1f} MB')
