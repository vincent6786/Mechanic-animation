"""Rebuild the DA40 fuel model with Blender 4.3."""

import sys, json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / "aircraft/model"), str(ROOT / "blender")]
from cutaways import *
from bench import bench
from program import sample, mechanics, marker, FPS, DURATION

out = ROOT / "build"
out.mkdir(exist_ok=True)
assets = ROOT / "fuel/assets"
assets.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.name = "DA40-180 • Fuel injection"
s.frame_start = 0
s.frame_end = FPS * DURATION
s.render.fps = FPS
s.unit_settings.system = "METRIC"
setup()
context()
tanks()
servo()
intake()
bench()
for group, loc in ORIGINS.items():
    base = empty("RSA_section" if group == RSA else "Port_section", group, "mount", loc)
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
                if i % 3:
                    continue
                pos, size = marker(PATHS[ob["path"]], ob["offset"], t, *controls)
                ob.location = Vector(pos) * U
                ob.scale = (size,) * 3
                ob.keyframe_insert(data_path="scale", frame=i)
                ob.keyframe_insert(data_path="location", frame=i)
                continue
            q = transforms[d]
            if "shift" in q or "x" in q:
                ob.location.x = ob["base"][0] + q["shift"] * U if "shift" in q else q["x"] * U
                if "z" in q:
                    ob.location.z = q["z"] * U
                ob.keyframe_insert(data_path="location", frame=i)
            if "ry" in q or "rz" in q:
                ob.rotation_euler = (0, q.get("ry", 0), q.get("rz", 0))
                ob.keyframe_insert(data_path="rotation_euler", frame=i)
            if "scale" in q or "sx" in q:
                ob.scale = (q["scale"],) * 3 if "scale" in q else (q["sx"], 1, 1)
                ob.keyframe_insert(data_path="scale", frame=i)
    for act in bpy.data.actions:
        for fc in act.fcurves:
            for k in fc.keyframe_points:
                k.interpolation = (
                    "CONSTANT" if act.name.startswith(("Selector_handle", "Boost_status")) else "LINEAR"
                )
    s.frame_set(0)
    bpy.ops.export_scene.gltf(
        filepath=str(out / "DA40-Fuel.glb"),
        export_format="GLB",
        export_extras=True,
        export_materials="EXPORT",
        export_animations=True,
        export_frame_range=True,
        export_anim_slide_to_zero=True,
        export_animation_mode="ACTIVE_ACTIONS",
        export_nla_strips_merged_animation_name="Fuel and induction",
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
for sec, title in [
    (0, "Left tank"),
    (2, "Electric pump"),
    (3, "Right tank"),
    (4, "Feed"),
    (8, "Throttle"),
    (12, "Mixture"),
    (15, "Flow divider"),
    (19, "Port injection"),
    (23, "Idle cutoff"),
    (26, "Replay"),
]:
    s.timeline_markers.new(title, frame=1 + sec * FPS)
s.render.engine = "CYCLES"
s.cycles.samples = 16
s.render.resolution_x = 1600
s.render.resolution_y = 900
s.world = bpy.data.worlds.new("Studio")
s.world.use_nodes = True
s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.09, 0.14, 0.19, 1)
s.view_settings.view_transform = "AgX"
views = [
    ("Servo", [RSA], Vector(ORIGINS[RSA]) * U, Vector((0.1, -1, 0.11)), 1.29),
    (
        "Aircraft",
        [WINGS, AIR, FEED, SUPPLY, LINES, ENG],
        Vector((0, -3.82, 1)),
        Vector((0.18, -0.78, 1)),
        13.55,
    ),
    ("Fuel supply", [WINGS, FEED, SUPPLY], Vector((0, -1.6, 0.8)), Vector((1, -0.25, 0.32)), 4.44),
    ("Injection lines", [ENG, LINES, SUPPLY], Vector((0, -0.74, 1.17)), Vector((0.18, -0.38, 1)), 1.77),
    ("Intake port", [PORT], Vector(ORIGINS[PORT]) * U + Z * 0.074, Vector((0.05, -1, 0.09)), 1.39),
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
    shot.frame_set(1 + FPS * [8, 0, 4, 15, 20][idx])
    shot["Scope"] = (
        "Illustrative standard tanks and RSA mechanism. Geometry, travel, fluid motion and timing are schematic."
    )

# The master scene renders the whole route through scene strips with source offsets.
s.name = "Guided tour"
for c in list(s.collection.children):
    s.collection.children.unlink(c)
seq = s.sequence_editor_create()
strips = seq.strips if hasattr(seq, "strips") else seq.sequences
for channel, (start, end, name) in enumerate(
    [
        (0, 4, "Aircraft"),
        (4, 8, "Fuel supply"),
        (8, 15, "Servo"),
        (15, 19, "Injection lines"),
        (19, 23, "Intake port"),
        (23, 28, "Servo"),
    ],
    1,
):
    strip = strips.new_scene(name, shots[name], channel, 1)
    strip.frame_offset_start = start * FPS
    strip.frame_offset_end = (DURATION - end) * FPS
s.frame_set(1)
bpy.context.window.scene = shots["Servo"]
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
        v.view_location = Vector(ORIGINS[RSA]) * U
        v.view_perspective = "CAMERA"
        v.view_camera_zoom = 9
s["Scope"] = "Render the sequence for all six shots. Open any named assembly scene for direct 3D editing."
s.use_fake_user = True
bpy.context.preferences.filepaths.save_version = 0
print(len(bpy.data.objects), "objects,", len(DRIVEN), "animated components and flow markers.")
bpy.ops.wm.save_as_mainfile(filepath=str(out / "DA40-Fuel.blend"), compress=True)
