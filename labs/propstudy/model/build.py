"""Build the self-contained cutaway scene and encode editable keyframes."""

import sys, math, json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / "blender")]
from parts import *
from program import *

OUT = ROOT / "build"
OUT.mkdir(exist_ok=True)
ASSETS = ROOT / "propstudy/assets"
ASSETS.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.name = "DA40-180 propeller"
s.frame_start = 1
s.frame_end = FPS * DURATION + 1
s.render.fps = FPS
s.unit_settings.system = "METRIC"
palette()
governor()
propeller()
oil()
details()
paths = {
    "Pressure": path_info(SUPPLY),
    "Return": path_info(RETURN),
    "Bypass": path_info(BYPASS),
}


def pose(o, d, t, f):
    pitch, error, target, measured = program(t)
    up = LIFT * error
    shift = travel(pitch)
    preload = (target - 2300) * 0.119
    keys = []
    if d in ["valve", "speeder", "preload"]:
        o.location.z = U * (
            {"valve": 0, "speeder": 115, "preload": 247}[d]
            + (-preload if d == "preload" else up)
        )
        keys = ["location"]
        if d == "speeder":
            o.scale.z = (120 - up - preload) / 120
            keys.append("scale")
    if d == "lever" or d.startswith("weight") or d.startswith("pump"):
        o.rotation_euler.y = (
            radians(19 * (target - 2300) / 200)
            if d == "lever"
            else (
                t * TAU * 0.35 * (1 if d == "pump0" else -1)
                if d.startswith("pump")
                else radians(15 * error * (1 if d == "weightR" else -1))
            )
        )
        keys = ["rotation_euler"]
    if d == "pitch":
        o.rotation_euler.z = radians(pitch - PIN_MID)
        keys = ["rotation_euler"]
    if d in ("yoke", "piston", "hubSpring"):
        o.location.x = U * ({"yoke": 0, "piston": 398, "hubSpring": 417}[d] + shift)
        keys = ["location"]
        if d == "hubSpring":
            o.scale.x = (62 - shift) / 62
            keys.append("scale")
    if d == "volume":
        o.scale.x = (49.5 + shift) / 50
        keys = ["scale"]
    if d == "flow":
        direction = 1 if o["path"] == "Pressure" else -1
        ratio = (t * 0.7 + o["index"] / o["count"]) % 1
        if t == DURATION:
            ratio = o["index"] / o["count"]
        pos, vector = position(paths[o["path"]], ratio)
        o.location = Vector(pos) * U
        o.rotation_euler.y = math.atan2(-vector[2], vector[0])
        size = max(
            0.0001, min(clamp(direction * error * 10), ratio * 24, (1 - ratio) * 24)
        )
        if o["path"] == "Bypass":
            size = max(
                0.0001,
                min(0.63 * (1 - clamp(abs(error) * 100)), ratio * 24, (1 - ratio) * 24),
            )
        o.scale = (size,) * 3
        keys = ["location", "rotation_euler", "scale"]
    for key in keys:
        o.keyframe_insert(data_path=key, frame=f, group=o.name)


for ob in s.objects:
    if ob.get("drive"):
        for i in range(FPS * DURATION + 1):
            pose(ob, ob["drive"], i / FPS, i + 1)
for act in bpy.data.actions:
    for fc in act.fcurves:
        for k in fc.keyframe_points:
            k.interpolation = "LINEAR"
for t, n in [
    (0, "On speed"),
    (2, "Power increases"),
    (4, "Oil to hub"),
    (6, "Same RPM, coarser blades"),
    (8, "Power decreases"),
    (10, "Oil to sump"),
    (12, "On speed"),
    (14, "Select higher RPM"),
    (17, "Restore selected RPM"),
]:
    s.timeline_markers.new(n, frame=1 + t * FPS)
s.frame_set(1)
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "DA40-Propeller-Study.glb"),
    export_format="GLB",
    export_extras=True,
    export_materials="EXPORT",
    export_animations=True,
    export_frame_range=True,
    export_anim_slide_to_zero=True,
    export_animation_mode="ACTIVE_ACTIONS",
    export_nla_strips_merged_animation_name="Governing cycle",
    export_optimize_animation_size=True,
    export_force_sampling=True,
    export_frame_step=1,
    export_texcoords=False,
    export_normals=True,
    export_cameras=False,
    export_lights=False,
)
(ASSETS / "motion.json").write_text(
    json.dumps(
        {
            "supply": SUPPLY,
            "drain": RETURN,
            "bypass": BYPASS,
            "fps": FPS,
            "duration": DURATION,
            "sample": [
                list(map(lambda x: round(x, 7), program(i / FPS)))
                for i in range(FPS * DURATION + 1)
            ],
        },
        separators=(",", ":"),
    )
    + "\n"
)


def area(name, power, pos, size, color):
    d = bpy.data.lights.new(name, "AREA")
    d.energy = power
    d.color = color
    d.shape = "DISK"
    d.size = size
    o = bpy.data.objects.new(name, d)
    layer(LIGHTS).objects.link(o)
    o.location = pos
    o.rotation_euler = (-Vector(pos)).to_track_quat("-Z", "Y").to_euler()


area("Softbox", 38, (-0.37, -0.82, 1.32), 1.2, (1, 0.94, 0.86))
area("Edge light", 56, (0.14, 0.83, 0.71), 1, (0.77, 0.9, 1))
area("Fill", 16, (0.74, -0.78, -0.19), 0.8, (0.8, 0.94, 1))
area("Low strip", 13, (-0.38, -0.21, -0.9), 0.91, (0.68, 0.8, 1))
cam = bpy.data.cameras.new("Studio")
o = bpy.data.objects.new("Studio", cam)
layer(LIGHTS).objects.link(o)
s.camera = o
target = Vector((-0.02, 0, 0.012))
o.location = target + Vector((0.36, -3.4, 0.47))
o.rotation_euler = (target - o.location).to_track_quat("-Z", "Y").to_euler()
o.data.type = "ORTHO"
o.data.ortho_scale = 1.34
s.render.engine = "CYCLES"
s.cycles.samples = 32
s.cycles.use_denoising = False
s.cycles.max_bounces = 5
s.render.resolution_percentage = 100
s.render.resolution_x = 1600
s.render.resolution_y = 900
s.render.filepath = "//frames/Governor_"
s.world = bpy.data.worlds.new("Studio")
s.world.use_nodes = True
nodes = s.world.node_tree.nodes
links = s.world.node_tree.links
bg = nodes.get("Background")
bg.inputs[0].default_value = (0.45, 0.55, 0.74, 1)
bg.inputs[1].default_value = 0.55
dark = nodes.new("ShaderNodeBackground")
dark.inputs[0].default_value = (0.011, 0.021, 0.036, 1)
path = nodes.new("ShaderNodeLightPath")
mix = nodes.new("ShaderNodeMixShader")
links.new(path.outputs["Is Camera Ray"], mix.inputs[0])
links.new(bg.outputs[0], mix.inputs[1])
links.new(dark.outputs[0], mix.inputs[2])
links.new(mix.outputs[0], nodes.get("World Output").inputs["Surface"])
s.view_settings.view_transform = "AgX"
s.view_settings.look = "AgX - Medium High Contrast"
s.render.use_single_layer = True
s.frame_end = FPS * DURATION
s.view_layers[0].name = "Section"
for name, skip in [
    ("Section", [EXT]),
    ("Governor", [HUB, SHAFT, ROOTS, EXT, MOTION]),
    ("Hub", [GOV, PUMP, OIL, MOTION, EXT]),
    ("Full propeller", [GOV, PUMP, OIL, MOTION]),
]:
    vl = s.view_layers[0] if name == "Section" else s.view_layers.new(name)
    for group in skip:
        vl.layer_collection.children[group].exclude = True
s.frame_set(1)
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
        v.view_rotation = o.rotation_euler.to_quaternion()
        v.view_distance = 1.61
        v.view_location = target
        v.view_perspective = "ORTHO"
s["About"] = (
    "Illustrative single-acting governor. Shaft rotation held for inspection. Motion, oil path, time, sizes and RPM response are schematic."
)
bpy.context.preferences.filepaths.save_version = 0
print("Created", len(bpy.data.actions), "actions", len(s.objects), "objects")
bpy.ops.wm.save_as_mainfile(
    filepath=str(OUT / "DA40-Propeller-Study.blend"), compress=True
)
