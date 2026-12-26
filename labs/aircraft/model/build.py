"""Generate native DA40 airframe and interchange file in a new Blender process."""

import sys, os, json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / "blender")]
from common import *
from body import cowl, glazing, fuselage, elt
from foils import wing, tail
from installation import powerplant, undercarriage

OUT = ROOT / "build"
OUT.mkdir(exist_ok=True)
draft = "--draft" in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
ctx = bpy.context
sc.name = "DA40-180"
sc.unit_settings.system = "METRIC"
sc.frame_start = 1
sc.frame_end = END + 1
sc.render.fps = 30
palette()
powerplant()
cowl()
fuselage()
elt()
glazing()
tail()
for s in [-1, 1]:
    wing(s)
undercarriage()
from cockpit import interior
from controls import controls

interior()
controls()
for act in bpy.data.actions:
    for curve in act.fcurves:
        for k in curve.keyframe_points:
            k.interpolation = "LINEAR"
for f, lab in [
    (1, "Roll"),
    (85, "Pitch"),
    (145, "Yaw"),
    (172, "Flaps"),
    (201, "Trim"),
    (295, "Brakes and caster"),
    (388, "Canopy and door"),
]:
    sc.timeline_markers.new(lab, frame=f)
sc.frame_set(1)
if not draft:
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / "DA40-180.glb"),
        export_format="GLB",
        export_extras=True,
        export_materials="EXPORT",
        export_animations=True,
        export_frame_range=True,
        export_anim_slide_to_zero=True,
        export_animation_mode="ACTIVE_ACTIONS",
        export_nla_strips_merged_animation_name="DA40 systems",
        export_optimize_animation_size=True,
        export_force_sampling=True,
        export_frame_step=1,
        export_texcoords=False,
        export_normals=True,
        export_cameras=False,
        export_lights=False,
    )
    (ROOT / "aircraft/assets/channels.json").write_text(json.dumps(CURVES, indent=1) + "\n")


def lamp(name, pos, watts, width, color, height):
    d = bpy.data.lights.new(name, "AREA")
    d.energy = watts
    d.color = color
    d.shape = "RECTANGLE"
    d.size = width
    d.size_y = height
    ob = bpy.data.objects.new(name, d)
    layer(LIGHTS).objects.link(ob)
    ob.location = pos
    ob.rotation_euler = (Vector((0, -3, 1)) - ob.location).to_track_quat("-Z", "Y").to_euler()


lamp("Day key", (-5, 1, 11), 1350, 8, (1, 0.956, 0.9), 6)
lamp("Front strip", (6, 5, 4), 980, 7, (0.79, 0.91, 1), 3)
lamp("Rim", (1, -10, 6), 1850, 6, (0.86, 0.94, 1), 2)
lamp("Fill", (-4, -6, -1), 365, 5, (0.75, 0.87, 1), 2)
cam = bpy.data.cameras.new("DA40 studio")
ob = bpy.data.objects.new("DA40 studio", cam)
layer(LIGHTS).objects.link(ob)
aim = Vector((0, -3.3, 1.0))
ob.location = aim + Vector((-11.7, 11.1, 6.4))
ob.rotation_euler = (aim - ob.location).to_track_quat("-Z", "Y").to_euler()
cam.lens = 53
cam.clip_start = 0.01
sc.camera = ob
world = bpy.data.worlds.new("Hangar")
sc.world = world
world.use_nodes = True
ns = world.node_tree.nodes
links = world.node_tree.links
bg = ns.get("Background")
bg.inputs["Color"].default_value = (0.47, 0.56, 0.72, 1)
bg.inputs["Strength"].default_value = 0.68
dark = ns.new("ShaderNodeBackground")
dark.inputs["Color"].default_value = (0.013, 0.026, 0.046, 1)
light = ns.new("ShaderNodeLightPath")
mix = ns.new("ShaderNodeMixShader")
links.new(light.outputs["Is Camera Ray"], mix.inputs[0])
links.new(bg.outputs[0], mix.inputs[1])
links.new(dark.outputs[0], mix.inputs[2])
links.new(mix.outputs[0], ns.get("World Output").inputs["Surface"])
sc.render.engine = "CYCLES"
sc.cycles.samples = 48
sc.cycles.use_denoising = False
sc.cycles.max_bounces = 6
sc.render.resolution_x = 1920
sc.render.resolution_y = 1080
sc.render.resolution_percentage = 100
sc.render.filepath = "//frames/Airframe_"
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
v = ctx.view_layer
v.name = "Exterior"
layers = {
    "Exterior": [CUT],
    "Control paths": [HULL, COWL, GLAZE, WING, CABIN, SHELL, TAIL, PANTS],
    "Open engine": [COWL, SHELL],
    "Flight deck": [GLAZE, CUT, CABIN],
    "Running gear": [PANTS, CUT],
    "Structure": [HULL, GLAZE, WING, TAIL, PANTS, COWL, SHELL, CABIN, LOWER],
}
for name, omit in layers.items():
    vl = v if name == "Exterior" else sc.view_layers.new(name)
    for c in omit:
        if c in vl.layer_collection.children:
            vl.layer_collection.children[c].exclude = True
sc.render.use_single_layer = True
sc.frame_end = END
sc.frame_set(1)
for area in ctx.screen.areas:
    if area.type == "VIEW_3D":
        space = area.spaces.active
        space.overlay.show_overlays = False
        space.clip_start = 0.005
        space.region_3d.view_rotation = ob.rotation_euler.to_quaternion()
        space.region_3d.view_distance = 15.9
        space.region_3d.view_location = aim
        space.region_3d.view_perspective = "ORTHO"
        space.shading.light = "STUDIO"
        space.shading.studio_light = "paint.sl"
        space.shading.color_type = "MATERIAL"
        space.shading.show_cavity = True
        space.shading.cavity_type = "BOTH"
sc["scope"] = (
    "Independent instructional animation. Rounded geometry, control routing and component travel are representative. Refer to the README for configuration."
)
ctx.preferences.filepaths.save_version = 0
print("Aircraft", len(bpy.data.objects), "objects", len(bpy.data.actions), "actions")
bpy.ops.wm.save_as_mainfile(
    filepath=str(OUT / ("draft.blend" if draft else "DA40-180.blend")), compress=True
)
