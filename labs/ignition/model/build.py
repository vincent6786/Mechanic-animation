"""Rebuild the DA40 ignition model with Blender 4.3."""

import sys, json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / "aircraft/model"), str(ROOT / "blender")]
from assembly import *
from program import setting, pose, FPS, DURATION

out = ROOT / "build"
out.mkdir(exist_ok=True)
assets = ROOT / "ignition/assets"
assets.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.name = "DA40-180 • Dual ignition"
s.frame_start = 0
s.frame_end = FPS * DURATION
s.render.fps = FPS
s.unit_settings.system = "METRIC"
setup()
engine()
internal()
switch()
chamber()
for group, loc in ORIGINS.items():
    base = empty(NAMES[group], group, "mount", loc)
    for o in layer(group).objects:
        if o != base:
            o.parent = base
bpy.context.view_layer.update()


def animate():
    for o in DRIVEN:
        for i in range(FPS * DURATION + 1):
            path, value = pose(o["drive"], o.get("bank", ""), o["index"], i / FPS)
            if path == "scale":
                o.scale = (value,) * 3
                o.keyframe_insert(data_path="scale", frame=i)
            else:
                o.rotation_euler.y = value
                o.keyframe_insert(data_path="rotation_euler", frame=i)
        for curve in o.animation_data.action.fcurves:
            for k in curve.keyframe_points:
                k.interpolation = "LINEAR" if o["drive"] in ["rotor", "dist", "points"] else "CONSTANT"
    s.frame_set(0)
    bpy.ops.export_scene.gltf(
        filepath=str(out / "DA40-Ignition.glb"),
        export_format="GLB",
        export_extras=True,
        export_materials="EXPORT",
        export_animations=True,
        export_frame_range=True,
        export_anim_slide_to_zero=True,
        export_animation_mode="ACTIVE_ACTIONS",
        export_nla_strips_merged_animation_name="Magneto check",
        export_optimize_animation_size=True,
        export_force_sampling=False,
        export_frame_step=1,
        export_texcoords=False,
        export_normals=True,
        export_cameras=False,
        export_lights=False,
    )
    steps = [setting(i / FPS) for i in range(FPS * DURATION + 1)]
    data = dict(duration=DURATION, fps=FPS, steps=steps, routes=ROUTES)
    (assets / "motion.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")


animate()
# glTF times start at zero. Restore Blender's one-based timeline for the cameras.
s.frame_start = 1
for action in bpy.data.actions:
    for curve in action.fcurves:
        for key in curve.keyframe_points:
            key.co.x += 1
        curve.update()
s.frame_set(1)
for sec, title in [
    (0, "Both magnetos"),
    (3, "Inside the magneto"),
    (9, "P-leads"),
    (10, "Right only"),
    (14, "Recover"),
    (17, "Left only"),
    (21, "Recover"),
    (23, "Two flame fronts"),
]:
    s.timeline_markers.new(title, frame=sec * FPS + 1)
s.render.engine = "CYCLES"
s.cycles.samples = 16
s.render.resolution_x = 1600
s.render.resolution_y = 900
s.world = bpy.data.worlds.new("Studio")
s.world.use_nodes = True
s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.09, 0.14, 0.19, 1)
s.view_settings.view_transform = "AgX"
views = [
    ("Magneto", [MAG], Vector(ORIGINS[MAG]) * U, Vector((0.08, -1, 0.15)), 1.05),
    ("Engine", [ENG], Vector((0, -0.108, 0.015)), Vector((0.12, -0.81, 1)), 1.66),
    ("Switch", [SW], Vector(ORIGINS[SW]) * U, Vector((0.024, -1, 0.095)), 1.03),
    ("Combustion", [FIRE], Vector(ORIGINS[FIRE]) * U, Vector((0.06, -1, 0.12)), 0.98),
]
for i, (d, w) in enumerate([((1, -2, 3), 2.6), ((-3, -1, 1), 1.6), ((2, 2, 2), 2.0)]):
    sun = bpy.data.lights.new("Studio " + str(i), "SUN")
    sun.energy = w
    sun.angle = 0.6
    o = bpy.data.objects.new(sun.name, sun)
    layer(CAM).objects.link(o)
    o.rotation_euler = (-Vector(d)).to_track_quat("-Z", "Y").to_euler()


def settings(scene):
    scene.world = s.world
    scene.unit_settings.system = "METRIC"
    scene.frame_start = 1
    scene.frame_end = FPS * DURATION
    scene.render.fps = FPS
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"


# Link the same parts to independent cameras. Each scene can be played or rendered
# alone at any frame without camera cuts hiding the current assembly.
shots = {}
for idx, (name, groups, target, direction, width) in enumerate(views):
    shot = bpy.data.scenes.new(name)
    shots[name] = shot
    settings(shot)
    for key in groups + [CAM]:
        shot.collection.children.link(layer(key))
    data = bpy.data.cameras.new(name)
    cam = bpy.data.objects.new("Camera " + name, data)
    shot.collection.objects.link(cam)
    cam.location = target + direction.normalized() * max(2, width * 1.5)
    cam.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    data.type = "ORTHO"
    data.ortho_scale = width
    shot.camera = cam
    for m in s.timeline_markers:
        shot.timeline_markers.new(m.name, frame=m.frame)
    shot.frame_set(1 + FPS * [4, 0, 11, 14][idx])
    shot["Scope"] = (
        "Illustrative ignition layout. Mechanical motion, pulse duration and flame fronts are slowed and schematic."
    )

# The master scene renders the whole route through scene strips with source offsets.
s.name = "Guided tour"
for c in list(s.collection.children):
    s.collection.children.unlink(c)
seq = s.sequence_editor_create()
strips = seq.strips if hasattr(seq, "strips") else seq.sequences
for channel, (start, end, name) in enumerate(
    [
        (0, 3, "Engine"),
        (3, 9, "Magneto"),
        (9, 12, "Switch"),
        (12, 16, "Combustion"),
        (16, 19, "Switch"),
        (19, 23, "Engine"),
        (23, 28, "Combustion"),
    ],
    1,
):
    strip = strips.new_scene(name, shots[name], channel, 1)
    strip.frame_offset_start = start * FPS
    strip.frame_offset_end = (DURATION - end) * FPS
s.frame_set(1)
bpy.context.window.scene = shots["Magneto"]
for ar in bpy.context.screen.areas:
    if ar.type == "VIEW_3D":
        space = ar.spaces.active
        space.overlay.show_overlays = False
        space.clip_start = 0.001
        space.shading.light = "STUDIO"
        space.shading.studio_light = "paint.sl"
        space.shading.color_type = "MATERIAL"
        space.shading.show_cavity = True
        v = space.region_3d
        v.view_distance = 1.37
        v.view_rotation = Vector((-0.08, 1, -0.13)).to_track_quat("-Z", "Y")
        v.view_location = Vector(ORIGINS[MAG]) * U
        v.view_perspective = "CAMERA"
        v.view_camera_zoom = 9
s["Scope"] = "Render the sequence for all seven shots. Open any named assembly scene for direct 3D editing."
s.use_fake_user = True
bpy.context.preferences.filepaths.save_version = 0
print(len(bpy.data.objects), "objects,", len(DRIVEN), "animated components.")
bpy.ops.wm.save_as_mainfile(filepath=str(out / "DA40-Ignition.blend"), compress=True)
