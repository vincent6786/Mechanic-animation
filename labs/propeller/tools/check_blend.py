"""Run using Blender in the saved scene, before optimizing the GLB."""

import bpy
from math import radians, sin

s = bpy.context.scene
assert s.render.fps == 24 and (s.frame_start, s.frame_end) == (1, 480)
assert set(s.view_layers.keys()) == {"Section", "Governor", "Hub", "Full propeller"}
assert len(s.timeline_markers) == 9
assert all(o.animation_data and o.animation_data.action for o in s.objects if o.get("drive"))
assert len([o for o in s.objects if o.get("drive") == "pitch"]) == 3


def verify(actual, expected, name):
    assert abs(actual - expected) < 0.000002, (s.frame_current, name, actual, expected)


for t, pitch, signal in [(0, 18, 0), (4, 21, 1), (6, 24, 0), (10, 21, -1), (12, 18, 0), (17, 13, 0)]:
    s.frame_set(1 + t * 24)
    x = 0.067 * sin(radians(pitch - 20.25))
    lift = 0.060 * sin(radians(15)) * signal
    verify(s.objects["Piston"].location.x, 0.398 + x, "piston")
    verify(s.objects["Pitch_yoke"].location.x, x, "yoke")
    verify(s.objects["Valve_stem"].location.z, lift, "pilot valve")
    verify(s.objects["Speeder_spring"].location.z, 0.115 + lift, "spring seat")
    verify(s.objects["Flyweight_L"].rotation_euler.y, radians(-15 * signal), "left weight")
    verify(s.objects["Flyweight_R"].rotation_euler.y, radians(15 * signal), "right weight")
    for n in (1, 2, 3):
        name = "Blade_root_" + str(n)
        verify(s.objects[name].rotation_euler.z, radians(pitch - 20.25), name)
    if t == 17:
        verify(s.objects["Speeder_seat"].location.z, 0.247 - 0.0108, "preload")
print("Blender scene verified.", len(bpy.data.actions), "actions and four view layers.")
