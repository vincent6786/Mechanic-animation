"""Render a short propeller overview and the 20 s section at 24 fps.
Use -- --proof for individual frames. Output contains raw frames and projected label points.
"""

import bpy, os, sys, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from pathlib import Path
from math import cos, sin, pi

root = Path(__file__).resolve().parents[2]
s = bpy.context.scene
proof = "--proof" in sys.argv
folder = root / "build" / ("stills" if proof else "render")
folder.mkdir(exist_ok=True, parents=True)
s.render.resolution_x = 1104
s.render.resolution_y = 620
s.render.resolution_percentage = 100
s.render.image_settings.file_format = "PNG"
s.render.image_settings.compression = 9
s.cycles.samples = 3 if "--fast" in sys.argv else 16
s.cycles.max_bounces = 3
s.cycles.use_animated_seed = False
s.cycles.use_adaptive_sampling = False
s.render.use_single_layer = False
s.render.use_persistent_data = True
cam = s.camera
rotor = s.objects["Propeller_rotor"]
for i in [0, 31, 60, 156, 300, 432] if proof else range(540):
    prefix = folder / ("%04d" % i)
    if not proof and prefix.with_suffix(".png").is_file():
        continue
    start = i < 60
    name = "Full propeller" if start else "Section"
    if i in (0, 60) or bpy.context.window.view_layer.name != name:
        for vl in s.view_layers:
            vl.use = vl.name == name
        bpy.context.window.view_layer = s.view_layers[name]
    t = max(0, i - 60) / 24
    s.frame_set(1 + max(0, i - 60))
    if start:
        angle = (35 + 16 * i / 59) * pi / 180
        direction = Vector((cos(angle), -sin(angle), 0.185))
        center = Vector((0.185, 0, 0))
        rotor.rotation_euler.x = i / 60 * 2 * pi
        scale = 3.36
    else:
        direction = Vector((0.11 + 0.13 * sin(t * pi / 10), -1, 0.125 + 0.058 * cos(t * pi / 5)))
        center = Vector((-0.014, 0, 0))
        rotor.rotation_euler.x = 0
        scale = 1.315
    cam.location = center + direction.normalized() * 3
    cam.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    cam.data.ortho_scale = scale
    bpy.context.view_layer.update()
    marks = {}
    for key, pos in {
        "Lever": (-217, -27, 275),
        "Spring": (-336, 0, 183),
        "Weights": (-416, 0, 128),
        "Valve": (-336, -25, -96),
        "Pump": (-462, -24, -173),
        "Sump": (-456, 0, -302),
        "Bore": (5, 0, 0),
        "Root": (193, -62, 141),
        "Piston": (398, -45, 39),
        "Blade": (193, 0, 280),
        "Return": (451, -28, -15),
        "Fork": (193, -66, 81),
        "Oil": (365, -30, 20),
        "Line": (-159, 0, -91),
    }.items():
        v = Vector(pos) * 0.001
        if key == "Valve":
            v.z += s.objects["Valve_stem"].location.z
        if key == "Piston":
            v.x = s.objects["Piston"].location.x
        if key == "Fork":
            v.x += s.objects["Pitch_yoke"].location.x
        if key == "Weights":
            v = s.objects["Flyweight_L"].matrix_world @ Vector((0, -0.02, 0.083))
        if key == "Lever":
            v = s.objects["Speed_lever"].matrix_world @ Vector((0.119, -0.025, 0))
        proj = world_to_camera_view(s, cam, v)
        marks[key] = [round(proj.x * 1104, 2), round((1 - proj.y) * 620, 2)]
    prefix.with_suffix(".json").write_text(json.dumps(marks))
    s.render.filepath = str(prefix.with_suffix(".png"))
    bpy.ops.render.render(write_still=True, layer=name)
    if i % 12 == 0:
        print("FRAME", i, flush=True)
