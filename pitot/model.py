import bpy, sys
from pathlib import Path

here = Path(__file__).parent
sys.path.insert(0, str(here))
from geometry import *

bpy.ops.wm.read_factory_settings(use_empty=True)
FINISH.update(
    {
        "Total": ("2ddc9e", 0.17, 0.3),
        "Static": ("479cff", 0.17, 0.3),
        "Black": ("0a1623", 0.2, 0.42),
        "Ice": ("ff5244", 0.15, 0.26),
    }
)
init_materials()


def part(name, role="body"):
    return Part(name, "Pressure system", role)


p = part("Combined_probe")
for x, r, w, m in [
    (-389, 18, 130, "Chromium"),
    (-345, 21, 13, "Steel"),
    (-306, 33, 66, "Aluminum"),
    (-259, 37, 54, "Nickel"),
    (-231, 39, 10, "Steel"),
    (-204, 36, 46, "Aluminum"),
    (-174, 32, 17, "Forged steel"),
]:
    p.tube((x, 0, 0), "x", r, w, m, 64, inner=10, bevel=1.4)
p.tube((-434, 0, 0), "x", 10, 38, "Black", 48, inner=8)
p.tube((-414, 0, 0), "x", 10, 3, "Total")
p.block((-246, 0, 82), (85, 38, 120), "Cast alloy", 16, 3)
p.block((-246, 0, 146), (159, 99, 11), "Steel", 16, 2)
for x in [-303, -189]:
    for y in [-31, 31]:
        p.bolt((x, y, 151), "z", 7, "Nickel", 1)
for x in [-318, -297, -278]:
    p.tube((x, 0, 0), "x", 34, 3, "Bronze", 48, inner=32)
for x, z in [(-268, -25), (-193, -18)]:
    p.tube((x, -28, z), "y", 9, 9, "Static", 32, inner=5, bevel=0.6)
    p.tube((x, -33, z), "y", 5, 2, "Black")
p.finish()
for n, x, z in [("Inlet", -456, 0), ("Port_A", -268, -25), ("Port_B", -193, -18)]:
    p = part(n, "blockP" if n == "Inlet" else "blockS")
    p.tube(
        (0, 0, 0),
        "x" if n == "Inlet" else "y",
        18 if n == "Inlet" else 11,
        9,
        "Ice",
        32,
        bevel=2,
    )
    ob = p.finish((x, 0 if n == "Inlet" else -37, z))
    for t, v in [
        (1, 0.0001),
        (45, 0.0001),
        (46, 1),
        (95, 1),
        (96, 0.0001),
        (144, 0.0001),
    ]:
        ob.scale = (v,) * 3
        ob.keyframe_insert(
            data_path="scale", frame=t + (48 if n != "Inlet" and t > 1 else 0)
        )
for s, m in [(1, "Total"), (-1, "Static")]:
    p = part(m + "_line", m)
    a = 53 * s
    p.hose(
        [
            (-173, 0, 15 * s),
            (-128, 0, 17 * s),
            (-82, 0, a),
            (0, 0, a),
            (102, 0, a),
            (158, 0, a),
            (232, 0, 120 + 22 * s),
            (321, 0, 120 + 22 * s),
        ],
        7,
        m,
        16,
    )
    p.hose(
        [
            (124, 0, a),
            (124, -40, a - 26),
            (165, -42, -123 + 22 * s),
            (241, -42, -123 + 22 * s),
            (320, 0, -123 + 22 * s),
        ],
        7,
        m,
        16,
    )
    p.hose(
        [(-58, 0, a), (-52, 0, a - 34), (-10, 0, a - 44), (36, 0, a - 36), (45, 0, a)],
        5,
        m,
        12,
    )
    for x in [-58, 45, 124]:
        p.tube((x, 0, a), "x", 11, 27, "Steel", 24, bevel=1)
        for i in [-1, 1]:
            p.tube((x + i * 13, 0, a), "x", 12, 6, "Brass", 6)
    for z in [120 + 22 * s, -123 + 22 * s]:
        p.tube((307, 0, z), "x", 13, 30, "Nickel", 20, bevel=1)
        p.tube((299, 0, z), "x", 14, 9, "Bronze", 6)
    p.finish()
p = part("Air_data_computer", "adc")
p.block((385, 0, 120), (145, 92, 110), "Graphite", 8, 3, "y")
for x in range(328, 453, 10):
    p.block((x, 0, 176), (5, 80, 9), "Steel", 1)
p.block((385, -48, 120), (115, 5, 62), "Black", 4)
for x in [323, 446]:
    for z in [78, 162]:
        p.bolt((x, -47, z), "y", 5, "Nickel", -1)
p.finish()
p = part("Standby_manifold")
p.block((374, 0, -123), (115, 82, 90), "Forged steel", 7, 2, "y")
for z in [-145, -101]:
    p.tube((403, 0, z), "x", 18, 104, "Nickel", 24, bevel=2)
    p.tube((452, 0, z), "x", 19, 12, "Brass", 6)
for x in [345, 399]:
    p.tube((x, -45, -123), "y", 20, 15, "Steel", 32, bevel=2)
    p.tube((x, -55, -123), "y", 17, 7, "Graphite", 32, bevel=1)
p.finish()
sc = bpy.context.scene
sc.frame_end = 192
sc.frame_set(1)
out = here.parent / "build"
out.mkdir(exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=str(out / "DA40-Pitot-Static.glb"),
    export_extras=True,
    export_animation_mode="ACTIVE_ACTIONS",
    export_force_sampling=False,
)
for v in [(1, -2, 3), (-2, -3, 1), (1, 2, 1)]:
    bpy.ops.object.light_add(type="SUN")
    o = bpy.context.object
    o.data.energy = 2
    o.rotation_euler = (-Vector(v)).to_track_quat("-Z", "Y").to_euler()
bpy.ops.object.camera_add(location=(-0.48, -2, 0.44))
o = bpy.context.object
o.rotation_euler = (-o.location).to_track_quat("-Z", "Y").to_euler()
o.data.type = "ORTHO"
o.data.ortho_scale = 1.15
sc.camera = o
for a in bpy.context.screen.areas:
    if a.type == "VIEW_3D":
        v = a.spaces.active
        v.overlay.show_overlays = False
        v.shading.color_type = "MATERIAL"
        v.region_3d.view_perspective = "CAMERA"
bpy.ops.wm.save_as_mainfile(
    filepath=str(out / "DA40-Pitot-Static.blend"), compress=True
)
