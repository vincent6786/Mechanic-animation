"""Build a two-scene Blender study file and the classroom archive.
From labs: blender -b --factory-startup --python-exit-code 1 -P constant-speed/pack.py
"""
from pathlib import Path
from mathutils import Vector
import bpy
import zipfile

dist = Path(__file__).resolve().parents[1] / "dist"
stem = "DA40-Propeller-Study"
bpy.ops.wm.read_factory_settings(use_empty=True)
window = bpy.context.window
installed = window.scene
installed.name = "01 · Installed"
cut = bpy.data.scenes.new("02 · Section")
for scene, file in [(installed, stem), (cut, "Section")]:
    window.scene = scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.length_unit = 'MILLIMETERS'
    bpy.ops.import_scene.gltf(filepath=str(dist / (file + ".glb")), import_pack_images=True)
    bpy.context.view_layer.update()
    base, = (obj for obj in scene.objects if obj.parent is None)
    assert len(base.children) == 3
    # Keep all descendants in the same collection as their physical assembly.
    for index, part in enumerate(base.children, 1):
        coll = bpy.data.collections.new(str(index).zfill(2) + " · " + part.name)
        scene.collection.children.link(coll)
        for obj in (part, *part.children_recursive):
            for owner in list(obj.users_collection):
                owner.objects.unlink(obj)
            coll.objects.link(obj)
    for obj in scene.objects:
        if obj.type == 'EMPTY':
            obj.empty_display_type = 'PLAIN_AXES'
            obj.empty_display_size = .0008 if obj is base else 1.5
    bpy.context.view_layer.update()
    meshes = [o for o in scene.objects if o.type == 'MESH']
    assert len(meshes)>300
    if scene == installed:
        blades = [o for o in meshes if o.name.startswith('Wood / composite blade')]
        assert len(blades) == 3, [o.name for o in blades]
        for blade in blades:
            r = max((blade.matrix_world @ v.co).yz.length for v in blade.data.vertices)
            assert .914 < r < .916, r
    bpy.ops.object.select_all(action='DESELECT')
    print(scene.name, len(meshes), "meshes")
window.scene = cut
for area in window.screen.areas:
    if area.type == 'VIEW_3D':
        space = area.spaces.active
        space.overlay.show_overlays = False
        space.clip_start = .0001
        space.clip_end = 100
        space.shading.color_type = 'MATERIAL'
        space.shading.show_cavity = True
        space.shading.cavity_type = 'BOTH'
        view = space.region_3d
        view.view_perspective = 'ORTHO'
        view.view_rotation = Vector((-.50,-1,-.72)).to_track_quat('-Z','Y')
        view.view_distance = .94
        view.view_location = Vector((-.139,.019,.013))
bpy.data.texts.new("Read me").write(
    "DA40-180 • Propeller & Governor\n"
    "Use the scene selector for the installed assembly or the cutaway. "
    "Frame all after switching. The GLB shows the installed configuration. "
    "The Hangar web lab supplies the interactive controls and flow overlays.\n"
    "MTV-12-B/183-59b study configuration. Radius 915 mm. Pitch 18 degrees "
    "at 75 percent radius. Positive X forward. Shortened blades in section. "
    "Gallery details, blade loft, hardware, surface finishes and proportions "
    "are illustrative. Unsuitable for maintenance, manufacturing or operation.\n"
    "References: Diamond AMM 6.02.01 Rev 7 ATA 61, MT E-124 section 4.1 "
    "and P-199-1-B, MT E-1048 figure 7, Lycoming 60297-36, FCTM Rev 10 section 1.3.")
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(dist / (stem + ".blend")), compress=True)
with zipfile.ZipFile(dist / (stem + ".zip"), "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as out:
    for ext in [".blend", ".glb"]:
        out.write(dist / (stem + ext), stem + ext)

