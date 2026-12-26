"""Run with blender -b --factory-startup --python-exit-code 1 -P blender/build.py"""

import bpy
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from mathutils import Vector
from geometry import init_materials, layer
from motion import PERIOD
from mechanism import build_motion, SHELL, CUT, FIXED, DRIVE, LIGHTS
from exterior import build_exterior, front_accessories

OUT = HERE.parent / "build"
OUT.mkdir(exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
ctx = bpy.context
scene = ctx.scene
scene.name = "IO-360-M1A"
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "MILLIMETERS"
scene.frame_start, scene.frame_end = 1, PERIOD + 1
scene.render.fps = 30
init_materials()
build_motion()
build_exterior()
front_accessories()
scene.frame_set(1)
for i, num in enumerate([1, 3, 2, 4, 1]):
    scene.timeline_markers.new(f"Power  /  Cylinder {num}", frame=1 + i * PERIOD // 4)

print(
    "Model built",
    len(bpy.data.objects),
    "objects",
    sum(len(m.polygons) for m in bpy.data.meshes),
    "faces",
    flush=True,
)
# Include all pieces in the interchange file. The viewer filters layer metadata.
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "engine.glb"),
    export_format="GLB",
    export_extras=True,
    export_materials="EXPORT",
    export_animations=True,
    export_frame_range=True,
    export_anim_slide_to_zero=True,
    export_animation_mode="ACTIVE_ACTIONS",
    export_nla_strips_merged_animation_name="Four-stroke cycle",
    export_optimize_animation_size=True,
    export_force_sampling=True,
    export_frame_step=1,
    export_texcoords=False,
    export_normals=True,
    export_cameras=False,
    export_lights=False,
)


def lamp(name, position, watts, width, tint, height=None):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = watts
    data.color = tint
    data.shape = "RECTANGLE"
    data.size = width
    data.size_y = height or width
    obj = bpy.data.objects.new(name, data)
    layer(LIGHTS).objects.link(obj)
    obj.location = position
    obj.rotation_euler = (-Vector(position)).to_track_quat("-Z", "Y").to_euler()


lamp("Softbox • left", (0.85, 0.4, 1.15), 38, 1.15, (1, 0.95, 0.87), 0.65)
lamp("Softbox • right", (-1.1, 0.8, 0.35), 31, 0.85, (0.79, 0.88, 1), 0.26)
lamp("Overhead edge", (-0.52, -0.9, 0.95), 67, 0.91, (0.8, 0.89, 1), 0.32)
lamp("Strip • front", (0.24, 1.05, -0.34), 14, 0.89, (1, 0.95, 0.9), 0.16)
lamp("Strip • back", (0.9, -0.65, 0.08), 25, 0.48, (1, 0.86, 0.74), 0.15)
cam = bpy.data.cameras.new("Inspection")
ob = bpy.data.objects.new("Inspection", cam)
layer(LIGHTS).objects.link(ob)
ob.location = (0.89, 1.72, 1.40)
target = Vector((0, -0.024, -0.025))
ob.rotation_euler = (target - ob.location).to_track_quat("-Z", "Y").to_euler()
cam.lens = 68
cam.clip_start = 0.01
scene.camera = ob
world = bpy.data.worlds.new("Studio")
scene.world = world
world.use_nodes = True
nodes = world.node_tree.nodes
links = world.node_tree.links
bg = nodes.get("Background")
bg.inputs["Color"].default_value = (0.3, 0.35, 0.45, 1)
bg.inputs["Strength"].default_value = 0.46
dark = nodes.new("ShaderNodeBackground")
dark.inputs["Color"].default_value = (0.013, 0.022, 0.038, 1)
paths = nodes.new("ShaderNodeLightPath")
mix = nodes.new("ShaderNodeMixShader")
links.new(paths.outputs["Is Camera Ray"], mix.inputs[0])
links.new(bg.outputs[0], mix.inputs[1])
links.new(dark.outputs[0], mix.inputs[2])
links.new(mix.outputs[0], nodes.get("World Output").inputs["Surface"])
scene.render.engine = "CYCLES"
scene.cycles.samples = 64
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 5
scene.render.resolution_x, scene.render.resolution_y = 1920, 1200
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = "//frames/engine_"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
# Scene variants use the same mesh/action datablocks. Only the chosen one renders.
view = ctx.view_layer
view.name = "Cutaway"
for name, hidden in [
    ("Cutaway", [SHELL]),
    ("Assembled", [CUT]),
    ("Mechanism", [SHELL, CUT, FIXED, DRIVE]),
]:
    v = view if name == "Cutaway" else scene.view_layers.new(name)
    for col in hidden:
        v.layer_collection.children[col].exclude = True
    v.use = True
scene.frame_end = PERIOD
scene.frame_set(22)
for area in ctx.screen.areas:
    if area.type == "VIEW_3D":
        space = area.spaces.active
        space.overlay.show_overlays = False
        space.clip_start = 0.003
        space.region_3d.view_rotation = ob.rotation_euler.to_quaternion()
        space.region_3d.view_distance = 1.51
        space.region_3d.view_location = target
        space.region_3d.view_perspective = "ORTHO"
        space.shading.light = "STUDIO"
        space.shading.studio_light = "paint.sl"
        space.shading.color_type = "MATERIAL"
        space.shading.show_cavity = True
        space.shading.cavity_type = "BOTH"
        space.shading.show_specular_highlight = True
scene.render.use_single_layer = True
scene["description"] = (
    "Illustrative DA40 engine. See README for scope and approximations. Select a view layer. Press Space to play."
)
ctx.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "IO-360-M1A.blend"), compress=True)
print("Saved native Blender scene", flush=True)
