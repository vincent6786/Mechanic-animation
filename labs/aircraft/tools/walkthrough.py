"""Optional camera tour. Render a PNG sequence to build/tour for editing.
This runs in a fresh Blender process without changing the saved project.
Pass -- --proof to render only the first and final frame of each view.
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
import bpy, mathutils, math, os, time, sys
from math import cos, sin, pi

V = mathutils.Vector
s = bpy.context.scene
proof = "--proof" in sys.argv
s.render.resolution_x, s.render.resolution_y = 1280, 720
s.render.resolution_percentage = 57 if proof else 100
s.render.image_settings.file_format = "PNG"
s.render.image_settings.compression = 10
s.cycles.samples = 24 if not proof else 3
s.cycles.max_bounces = 3
s.cycles.use_adaptive_sampling = False
s.cycles.use_denoising = False
s.cycles.use_animated_seed = False
s.render.use_persistent_data = True
s.render.use_single_layer = False
s.render.threads_mode = "AUTO"
s.render.fps = 24
out = ROOT / "build" / ("proof" if proof else "tour")
out.mkdir(parents=True, exist_ok=True)
ob = s.camera
start = time.time()
k = 0
# view, label, number, first+last offset, azimuth/elevation, range, target, lens
views = [
    ("Exterior", "airframe", 58, 0, 61, -50, -26, 21, 32, 20.3, (0, -3.22, 1.0), 50),
    ("Flight deck", "cockpit", 46, 42, 110, 173, 187, 24, 28, 1.40, (0, -1.97, 1.045), 28),
    ("Control paths", "structure", 48, 164, 256, -175, -196, 58, 69, 19.9, (0, -3.83, 1.02), 46),
    ("Control paths", "flaps", 42, 246, 359, -147, -165, 43, 59, 5.85, (-2.37, -2.945, 0.825), 46),
    ("Exterior", "tail", 53, 95, 238, -118, -149, 18, 30, 6.18, (0, -7.35, 1.485), 50),
    ("Running gear", "gear", 39, 294, 382, -28, -48, 6, 11, 6.25, (0, -2.25, 0.451), 49),
    ("Exterior", "access", 45, 377, 450, -57, -85, 24, 17, 6.5, (0, -2.39, 1.31), 50),
    ("Open engine", "motor", 74, 0, 192, -51, -79, 27, 47, 2.24, (0, -0.705, 1.136), 46),
    ("Exterior", "outro", 51, 453, 534, -56, -40, 25, 19, 19.6, (0, -3.28, 1.04), 51),
]
for nm, label, count, fa, fb, a, b, lo, hi, rad, targ, lens in views:
    bpy.context.window.view_layer = s.view_layers[nm]
    for v in s.view_layers:
        v.use = v.name == nm
    for i in range(count):
        if proof and i not in (0, count - 1):
            continue
        u = i / (count - 1)
        f = 1 + (fa + (fb - fa) * u) % 480
        s.frame_set(int(f), subframe=f - int(f))
        turn = math.radians(a + (b - a) * u)
        tilt = math.radians(lo + (hi - lo) * u)
        target = V(targ)
        ob.data.lens = lens
        ob.location = target + V((sin(turn) * cos(tilt), cos(turn) * cos(tilt), sin(tilt))) * rad
        ob.rotation_euler = (target - ob.location).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = str(out / ("%04d.png" % k))
        if not os.path.exists(s.render.filepath) or proof:
            bpy.ops.render.render(write_still=True, layer=nm)
        if k % 10 == 0:
            print("FILM", k, time.time() - start, flush=True)
        k += 1
