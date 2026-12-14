"""Rebuild the DA40 enginelab model with Blender 4.3."""

import sys, json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / "aircraft/model"), str(ROOT / "blender")]
from assembly import *
from program import generate, transform, states, FPS, DURATION

out = ROOT / "build"
out.mkdir(exist_ok=True)
assets = ROOT / "enginelab/assets"
assets.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.name = "DA40-180 • IO-360-M1A starter and combustion"
s.frame_start = 0
s.frame_end = FPS * DURATION
s.render.fps = FPS
s.unit_settings.system = "METRIC"
setup()
engine()
starter()
chamber()
hotspot()
steps = generate()
for group, loc in ORIGINS.items():
    base = empty(NAMES[group], group, "mount", loc)
    for o in layer(group).objects:
        if o != base and o.parent is None:
            o.parent = base
bpy.context.view_layer.update()


def animate():
    for o in DRIVEN:
        o["base"] = list(o.location)
    for i in range(0, FPS * DURATION + 1):
        state = steps[i]
        qmap = states(state)
        for ob in DRIVEN:
            q = transform(ob, i / FPS, state, qmap)
            if "y" in q or "shift" in q or "x" in q or "z" in q:
                ob.location.x = (
                    ob["base"][0] + q["shift"] * U if "shift" in q else q.get("x", ob["base"][0] / U) * U
                )
                if "y" in q:
                    ob.location.y = q["y"] * U
                if "z" in q:
                    ob.location.z = q["z"] * U
                ob.keyframe_insert(data_path="location", frame=i)
            if "ry" in q or "rz" in q or "rx" in q:
                ob.rotation_euler = (q.get("rx", 0), q.get("ry", 0), q.get("rz", 0))
                ob.keyframe_insert(data_path="rotation_euler", frame=i)
            if "scale" in q or "sx" in q:
                ob.scale = (q["scale"],) * 3 if "scale" in q else (q["sx"], 1, 1)
                ob.keyframe_insert(data_path="scale", frame=i)
    for act in bpy.data.actions:
        for fc in act.fcurves:
            for k in fc.keyframe_points:
                k.interpolation = "LINEAR"
    s.frame_set(0)
    bpy.ops.export_scene.gltf(
        filepath=str(out / "DA40-Engine-Lab.glb"),
        export_format="GLB",
        export_extras=True,
        export_materials="EXPORT",
        export_animations=True,
        export_frame_range=True,
        export_anim_slide_to_zero=True,
        export_animation_mode="ACTIVE_ACTIONS",
        export_nla_strips_merged_animation_name="IO-360-M1A starter and combustion",
        export_optimize_animation_size=True,
        export_force_sampling=False,
        export_frame_step=1,
        export_texcoords=False,
        export_normals=True,
        export_cameras=False,
        export_lights=False,
    )
    data = dict(steps=steps, fps=FPS, duration=DURATION)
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
cuts = [
    (0, 2, "Engine"),
    (2, 4, "Starter"),
    (4, 6, "Pinion"),
    (6, 9, "Starter"),
    (9, 10, "Pinion"),
    (10, 14, "Section"),
    (14, 17, "Mechanism"),
    (17, 32, "Chamber"),
]
for sec, label_ in [(17, "Normal"), (22, "Detonation"), (27, "Preignition")]:
    s.timeline_markers.new(label_, frame=sec * FPS + 1)
for sec, end, title in cuts:
    s.timeline_markers.new(title, frame=int(sec * FPS + 1))
s.render.engine = "CYCLES"
s.cycles.samples = 16
s.render.resolution_x = 1600
s.render.resolution_y = 900
s.world = bpy.data.worlds.new("Studio")
s.world.use_nodes = True
s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.09, 0.14, 0.19, 1)
s.view_settings.view_transform = "AgX"
views = [
    (
        "Engine",
        [MOVING, DRIVE, FIXED, SHELL, MOTOR],
        Vector((0, -0.045, -0.03)),
        Vector((0.55, 1, 0.68)),
        1.48,
    ),
    ("Starter", [DRIVE, MOTOR, POWER], Vector((-0.147, 0.22, -0.036)), Vector((0.44, 1, 0.17)), 0.81),
    ("Pinion", [DRIVE, MOTOR], Vector((0.046, 0.242, -0.158)), Vector((1, 0.45, -0.29)), 0.23),
    (
        "Section",
        [MOVING, DRIVE, FIXED, CUT, MOTOR],
        Vector((0, -0.04, 0)),
        Vector((0.22, 0.39, 1)),
        1.52,
    ),
    ("Mechanism", [MOVING], Vector((0, 0, 0.032)), Vector((0.19, 0.4, 1)), 1.17),
    ("Chamber", [FIRE], Vector((0, 1.6, 0)), Vector((0, -1, 0.018)), 0.91),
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
    shot.frame_set(1 + int(FPS * [0, 7, 5.6, 11, 15, 23.9][idx]))
    shot["Scope"] = "Educational exploded layout. Flame fronts and motion are illustrative."

# The master scene renders the whole route through scene strips with source offsets.
s.name = "Guided tour"
for c in list(s.collection.children):
    s.collection.children.unlink(c)
seq = s.sequence_editor_create()
strips = seq.strips if hasattr(seq, "strips") else seq.sequences
for channel, (start, end, name) in enumerate(
    cuts,
    1,
):
    strip = strips.new_scene(name, shots[name], channel, 1)
    strip.frame_offset_start = int(start * FPS)
    strip.frame_offset_end = int((DURATION - end) * FPS)
s.frame_set(1)
bpy.context.window.scene = shots["Engine"]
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
        v.view_location = Vector((0, 0, -0.035))
        v.view_perspective = "CAMERA"
        v.view_camera_zoom = 9
s["Scope"] = "Render the sequence for all shots. Open any named assembly scene for direct 3D editing."
s.use_fake_user = True
bpy.context.preferences.filepaths.save_version = 0
print(len(bpy.data.objects), "objects,", len(DRIVEN), "animated components.")
bpy.ops.wm.save_as_mainfile(filepath=str(out / "DA40-Engine-Lab.blend"), compress=True)
