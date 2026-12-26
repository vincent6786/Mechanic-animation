"""Rebuild the DA40 induction model with Blender 4.3."""

import sys, json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / "aircraft/model"), str(ROOT / "blender")]
from assembly import *
from program import sample, mechanics, marker, FPS, DURATION

out = ROOT / "build"
out.mkdir(exist_ok=True)
assets = ROOT / "induction/assets"
assets.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.name = "DA40-180 • Induction and alternate air"
s.frame_start = 0
s.frame_end = FPS * DURATION
s.render.fps = FPS
s.unit_settings.system = "METRIC"
setup()
engine()
feed()
rotary()
servo()
cylinder()
for group, loc in ORIGINS.items():
    base = empty(NAMES[group], group, "mount", loc)
    for o in layer(group).objects:
        if o != base:
            o.parent = base
bpy.context.view_layer.update()


def animate():
    for o in DRIVEN:
        o["base"] = list(o.location)
    for i in range(0, FPS * DURATION + 1):
        t = i / FPS
        controls = sample(t)
        transforms = mechanics(t, *controls)
        for ob in DRIVEN:
            d = ob["drive"]
            if d == "flow":
                # Sample every other frame. Add both sides of a wrap so a tracer
                # cannot cross the screen as it restarts.
                path = PATHS[ob["path"]]
                u = (t / path["period"] + ob["offset"]) % 1
                if i % 2 and min(u, 1 - u) * path["period"] > 1.1 / FPS:
                    continue
                pos, size = marker(PATHS[ob["path"]], ob["offset"], t, *controls)
                ob.location = Vector(pos) * U
                ob.scale = (size,) * 3
                ob.keyframe_insert(data_path="scale", frame=i)
                ob.keyframe_insert(data_path="location", frame=i)
                continue
            q = transforms[d]
            if "shift" in q or "x" in q or "z" in q:
                ob.location.x = (
                    ob["base"][0] + q["shift"] * U if "shift" in q else q.get("x", ob["base"][0] / U) * U
                )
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
        filepath=str(out / "DA40-Induction.glb"),
        export_format="GLB",
        export_extras=True,
        export_materials="EXPORT",
        export_animations=True,
        export_frame_range=True,
        export_anim_slide_to_zero=True,
        export_animation_mode="ACTIVE_ACTIONS",
        export_nla_strips_merged_animation_name="Induction and alternate air",
        export_optimize_animation_size=True,
        export_force_sampling=False,
        export_frame_step=1,
        export_texcoords=False,
        export_normals=True,
        export_cameras=False,
        export_lights=False,
    )
    data = dict(
        paths=PATHS, steps=[sample(i / FPS) for i in range(FPS * DURATION + 1)], fps=FPS, duration=DURATION
    )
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
    (0, 7, "Intake"),
    (7, 12, "Valve"),
    (12, 15, "Intake"),
    (15, 18, "Throttle"),
    (18, 22, "Engine"),
    (22, 26, "Cylinder"),
    (26, 28, "Intake"),
]
for sec, end, title in cuts:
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
    ("Intake", [INLET, VALVE, SERVO], Vector((0, 0, 0.037)), Vector((0.06, -1, 0.13)), 1.38),
    ("Valve", [VALVE], Vector((0.04, 0, 0.019)), Vector((0.48, -1, 0.24)), 1.04),
    ("Throttle", [SERVO], Vector((0.303, 0, 0)), Vector((0.06, -1, 0.14)), 0.63),
    (
        "Engine",
        [ENG],
        Vector(ORIGINS[ENG]) * U + Vector((0, 0.07, -0.105)),
        Vector((0.05, -0.27, -1)),
        1.60,
    ),
    ("Cylinder", [PORT], Vector(ORIGINS[PORT]) * U + Vector((0, 0, 0.071)), Vector((0.0, -1, 0.06)), 1.38),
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
    shot.frame_set(1 + int(FPS * [1, 11, 16, 19, 22.5][idx]))
    shot["Scope"] = "Educational exploded layout. Flow tracers and motion are illustrative."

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
    strip.frame_offset_start = start * FPS
    strip.frame_offset_end = (DURATION - end) * FPS
s.frame_set(1)
bpy.context.window.scene = shots["Intake"]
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
s["Scope"] = "Render the sequence for all seven shots. Open any named assembly scene for direct 3D editing."
s.use_fake_user = True
bpy.context.preferences.filepaths.save_version = 0
print(len(bpy.data.objects), "objects,", len(DRIVEN), "animated components.")
bpy.ops.wm.save_as_mainfile(filepath=str(out / "DA40-Induction.blend"), compress=True)
