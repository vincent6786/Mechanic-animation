"""DA40 control paths, shown on an illustrative airframe. Run from the project root."""

from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "aircraft/model"), str(ROOT / "blender")]
from common import *
from body import cowl, glazing, fuselage
from foils import wing, tail
from installation import powerplant, undercarriage
from cockpit import interior
from controls import wings, tail_controls

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.frame_start = 1
sc.frame_end = 481
sc.render.fps = 24
palette()
channels = ["roll", "pitch", "yaw", "flaps", "trim"]
for name in CURVES:
    CURVES[name] = [(0, CURVES[name][0][1]), (480, CURVES[name][0][1])]
for i, key in enumerate(channels):
    k = i * 96
    keys = [(k, 0), (k + 24, 1), (k + 72, -1), (k + 96, 0)]
    if key == "flaps":
        keys = [
            (k, 0),
            (k + 15, 20 / 42),
            (k + 30, 20 / 42),
            (k + 48, 1),
            (k + 63, 1),
            (k + 96, 0),
        ]
    CURVES[key] = ([(0, 0)] if k else []) + keys + ([(480, 0)] if k < 384 else [])
    sc.timeline_markers.new(key.title(), frame=k + 1)
powerplant()
for obj in list(sc.objects):
    if obj.get("layer") in ENGINE:
        bpy.data.objects.remove(obj, do_unlink=True)
cowl()
fuselage()
glazing()
tail()
for side in [-1, 1]:
    wing(side)
undercarriage()
interior()
wings()
tail_controls()
bpy.data.objects.remove(bpy.data.objects["Trim_actuator"], do_unlink=True)
tab = S(0, 127, 3)
o = link(
    "Trim_output",
    SYSTEM,
    "Trim push-pull end",
    "trim",
    lambda v: S(-18, 0, 0),
    lambda v: tab + Quaternion(X, trim_ang(v)) @ Vector((-18, 3, -24)),
    7,
    "Trim",
)
o.parent = bpy.data.objects["Elevator"]
p = Part("Actuator_drive", SYSTEM, "Flap spindle")
p.tube((0, 0, 0), "y", 25, 52, "Steel", 32, bevel=2)
for i in range(6):
    a = TAU * i / 6
    p.tube((18 * sin(a), 0, 18 * cos(a)), "y", 4, 56, "Flaps", 12)
hinge(p.finish(S(93, 2781, 610)), "flaps", Y, lambda v: v * TAU * 2)
p = Part("Flap_command_wire", SYSTEM, "Flap switch circuit")
p.hose(
    [
        S(86, 1799, 1018),
        S(127, 1814, 958),
        S(164, 1900, 654),
        S(142, 2260, 617),
        S(93, 2610, 610),
    ],
    5,
    "Flaps",
    10,
)
p.finish()
colors = {
    "roll": "Roll",
    "pitch": "Pitch",
    "yaw": "Yaw",
    "trim": "Trim",
    "flaps": "Flaps",
}
for o in list(sc.objects):
    ch = o.get("channel", "")
    if ch not in channels:
        o.animation_data_clear()
    if o.get("layer") == SURF and ch in colors:
        for slot in o.material_slots:
            if slot.material.name in ["Porcelain", "Underwing"]:
                slot.material = MATS[colors[ch]]
    if o.get("layer") == SYSTEM and not ch:
        o["path"] = (
            "yaw" if "Rudder" in o.name else "trim" if "Trim" in o.name else "flaps"
        )
for a in bpy.data.actions:
    for fc in a.fcurves:
        for k in fc.keyframe_points:
            k.interpolation = "LINEAR"
sc.frame_set(1)
out = ROOT / "build"
out.mkdir(exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=str(out / "DA40-Flight-Controls.glb"),
    export_extras=True,
    export_animation_mode="ACTIVE_ACTIONS",
    export_force_sampling=True,
    export_frame_step=2,
    export_texcoords=False,
)
for pos in [(1, 1, 3), (-2, -1, 1), (1, -3, 1)]:
    bpy.ops.object.light_add(type="SUN")
    ob = bpy.context.object
    ob.data.energy = 1.8
    ob.rotation_euler = (-Vector(pos)).to_track_quat("-Z", "Y").to_euler()
bpy.ops.object.camera_add(location=(3, -13, 11))
cam = bpy.context.object
cam.rotation_euler = (
    (Vector((0, -4, 1)) - cam.location).to_track_quat("-Z", "Y").to_euler()
)
cam.data.type = "ORTHO"
cam.data.ortho_scale = 14
sc.camera = cam
vl = sc.view_layers.new("Linkages")
for c in vl.layer_collection.children:
    if c.name not in [RIG, SYSTEM, SURF]:
        c.exclude = True
for ar in bpy.context.screen.areas:
    if ar.type == "VIEW_3D":
        a = ar.spaces.active
        a.overlay.show_overlays = False
        a.shading.color_type = "MATERIAL"
        a.region_3d.view_perspective = "CAMERA"
sc.frame_end = 480
bpy.ops.wm.save_as_mainfile(
    filepath=str(out / "DA40-Flight-Controls.blend"), compress=True
)
