"""From labs run blender -b --factory-startup --python-exit-code 1 -P landing/tools/import.py."""
from pathlib import Path
import bpy, zipfile
base='DA40-Landing-Gear'
out=Path('build').resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=24
scene.frame_start=0
scene.frame_end=144
bpy.ops.import_scene.gltf(filepath=str(out/(base+'.glb')))
assert len(bpy.data.actions)>0
assert len([o for o in scene.objects if o.type=='MESH'])>100
assert any(o.type=='MESH' and o.data.shape_keys for o in scene.objects)
scene['Purpose']='DA40-180 gear study, fairings removed. Contact and brake motion illustrated at 24 frames per second.'
scene['Reference']='Diamond AMM 6.02.01 Rev 7, ATA 32. Educational geometry only.'
scene.frame_set(84)
bpy.ops.object.select_all(action='DESELECT')
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active
   space.shading.color_type='MATERIAL'
   space.region_3d.view_location=(0,-2.2,.42)
   space.region_3d.view_distance=4.6
bpy.ops.wm.save_as_mainfile(filepath=str(out/(base+'.blend')),compress=True)
archive=Path('../public/models')/(base+'.zip')
archive.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
 for ext in ['.glb','.blend']:
  z.write(out/(base+ext),base+ext)
with zipfile.ZipFile(archive) as z: assert z.testzip() is None
print('Verified',archive,archive.stat().st_size,'bytes')
