"""DA40 control paths, shown on an illustrative airframe. Run from the project root."""

from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "aircraft/model"), str(ROOT / "blender")]
from common import *
from body import cowl, glazing, fuselage
from foils import wing, tail, RUD, RUD_AXIS
from installation import powerplant, undercarriage
from cockpit import interior
from controls import wings, tail_controls, MOTOR_FACE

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
            (k + 66, 1),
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
p = Part("Actuator_drive", SYSTEM, "Flap spindle nut")
p.tube((0, 0, 0), "y", 20, 28, "Steel", 32, inner=11, bevel=2)
for i in range(6):
    a = TAU * i / 6
    p.tube((15.5 * sin(a), 0, 15.5 * cos(a)), "y", 3, 30, "Flaps", 12)
hinge(p.finish(MOTOR_FACE + Y * 15), "flaps", Y, lambda v: v * TAU * 2)
# From the flap switch across the front, then under the floor to the motor on the left.
FLAP_WIRE = [
    S(*q)
    for q in [
        (86, 1799, 1018),
        (20, 1772, 962),
        (-92, 1812, 850),
        (-148, 1930, 690),
        (-152, 2600, 690),
        (-142, 3000, 676),
        (-124, 3168, 640),
        (-110, 3172, 612),
    ]
]
p = Part("Flap_command_wire", SYSTEM, "Flap switch circuit")
p.hose(FLAP_WIRE, 5, "Flaps", 10)
p.finish()


# Cable runs are stored on their parts, so the viewer can send a highlight along them.
def keep(obj, points):
    obj["cable"] = [round(c) for q in points for c in (q.x, -q.y, q.z)]


keep(
    bpy.data.objects["Trim_cable"],
    [
        S(*q)
        for q in [
            (-29, 2200, 887),
            (-40, 2395, 590),
            (-36, 3100, 576),
            (-68, 4430, 852),
            (-41, 5680, 935),
            (-23, 7040, 1047),
            (-20, 7250, 1310),
            (-20, 7370, 1766),
            (-24, 7500, 1895),
            (-18, 7771, 1920),
        ]
    ],
)
keep(bpy.data.objects["Flap_command_wire"], FLAP_WIRE)

# The rudder cables cross in the rear fuselage. A cable only pulls, so the cable on the left side
# starts at a right pedal and ends on the right arm of the rudder horn, and the other the reverse.
for tag in "LR":
    for stem in ("Cable_forward_", "Cable_aft_", "Rudder_guides_"):
        bpy.data.objects.remove(bpy.data.objects[stem + tag], do_unlink=True)


def horn_pin(side):
    center = RUD + RUD_AXIS * 72
    return lambda v: rotated(center + X * 112 * side, center, RUD_AXIS, yaw_ang(v))


def pedal_pin(side):
    # Inner pedal: the right pedal of the left seat (side -1) or the left pedal of the right seat.
    at = S(side * 180, 1561, 938)
    return lambda v: rotated(at - Z * 143, at, X, radians(-side * 23 * v))


wall = []
for s, tag in [(-1, "L"), (1, "R")]:
    run = [
        S(s * x, t, h)
        for x, t, h in [
            (369, 1843, 692),
            (302, 2573, 596),
            (245, 3410, 679),
            (145, 4440, 914),
            (-89, 5700, 996 + 24 * s),
            (-69, 7110, 1025 + 22 * s),
        ]
    ]
    p = Part("Rudder_guides_" + tag, SYSTEM, "Rudder cable guides")
    for q in run:
        p.tube(q, "y", 21, 26, "Nickel", 16, inner=10)
        p.tube(q, "y", 25, 8, "Steel", 16, inner=19)
    for a, b in zip(run, run[1:]):
        p.bar(a, b, 8, "Yaw", 10)
    guide = p.finish()
    keep(guide, run)
    wall.append(run)
    pin = pedal_pin(s)
    link("Cable_forward_" + tag, SYSTEM, "Rudder cable", "yaw", pin, lambda v, q=run[0]: q, 8, "Yaw")
    link("Cable_aft_" + tag, SYSTEM, "Rudder cable", "yaw", lambda v, q=run[-1]: q, horn_pin(-s), 8, "Yaw")

# Guides of the long elevator pushrod: a roller above and below on a bracket across the tail cone.
rod = bpy.data.objects["Elevator_pushrod_2"]
hull = [o for o in sc.objects if o.type == "MESH" and o.get("layer") == HULL]
for n, station in enumerate((4900, 6100)):
    heights = []
    for frame in range(97, 194, 4):
        sc.frame_set(frame)
        a = rod.location / U
        d = rod.rotation_quaternion @ Z * (rod.scale.z / U * 1000)
        k = (-station - a.y) / d.y
        heights.append(a.z + d.z * k)
        side = a.x + d.x * k
    low, high = min(heights) - 15, max(heights) + 15
    half = []
    for x in (-1, 1):
        origin = S(side, station, low - 32) * U
        hits = []
        for o in hull:
            ok, where, _, _ = o.ray_cast(origin, X * x)
            if ok:
                hits.append((where - origin).length / U)
        half.append(min(hits) if hits else 120)
    p = Part("Elevator_guide_" + str(n + 1), SYSTEM, "Elevator pushrod guide")
    for h in (low - 17, high + 17):
        p.tube(S(side, station, h), "x", 17, 46, "Graphite", 18, bevel=3)
        p.tube(S(side, station, h), "x", 6, 66, "Nickel", 10)
    for x in (-33, 33):
        p.block(S(side + x, station, (low - 32 + high + 34) / 2), (6, 30, high + 34 - low + 62), "Aluminum", 2)
    p.bar(S(side - half[0] + 3, station, low - 32), S(side + half[1] - 3, station, low - 32), 9, "Aluminum", 10)
    p.finish()
    print("Elevator guide", station, "rod", round(low), round(high), "wall", [round(v) for v in half])
sc.frame_set(1)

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
        o["path"] = next(
            (k for n, k in [("Rudder", "yaw"), ("Trim", "trim"), ("Elevator", "pitch")] if n in o.name), "flaps"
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
