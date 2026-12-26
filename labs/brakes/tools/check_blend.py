"""Reopen the saved file to check the cameras, clip, and moving parts."""

import bpy
from math import isclose

scenes = bpy.data.scenes
assert set(scenes.keys()) == {"Circuit", "Master", "Caliper", "Parking", "Taxi", "Guided tour"}
editor = scenes["Guided tour"].sequence_editor
strips = editor.strips if hasattr(editor, "strips") else editor.sequences
cuts = sorted((s.frame_final_start, s.frame_final_end, s.scene.name) for s in strips)
assert cuts == [
    (1, 109, "Circuit"),
    (109, 181, "Master"),
    (181, 289, "Caliper"),
    (289, 397, "Taxi"),
    (397, 457, "Circuit"),
    (457, 577, "Parking"),
    (577, 673, "Circuit"),
], cuts


def at(name, t):
    s = scenes[name]
    bpy.context.window.scene = s
    assert s.camera.type == "CAMERA"
    s.frame_set(1 + int(t * 24))
    dg = bpy.context.evaluated_depsgraph_get()
    return {ob.name: ob.evaluated_get(dg) for ob in s.objects}


for s in scenes:
    assert (s.frame_start, s.frame_end, s.render.fps) == (1, 672, 24)
assert at("Circuit", 1.5)["pilot_toe_L"].rotation_euler.x < -0.3
assert at("Circuit", 3.7)["copilot_toe_R"].rotation_euler.x < -0.3
assert at("Master", 5.5)["Master_piston"].location.x > 0.025
assert at("Taxi", 13)["Gear_frame"].rotation_euler.z > 0
assert at("Taxi", 15)["Gear_frame"].rotation_euler.z < 0
assert at("Parking", 21)["Park_lever"].rotation_euler.y > 0.9
assert at("Parking", 27)["Park_lever"].rotation_euler.y < 0.001
for sec, gap in [(8, 0), (10, 0.017), (24, 0.017), (27, 0)]:
    a = at("Caliper", sec)
    assert isclose(a["Floating_caliper"].location.x, -gap, abs_tol=0.00001)
    assert isclose(a["Piston_and_pressure_plate"].location.x, gap, abs_tol=0.00001)
print("Verified seat selection, seven cuts, taxi yaw, toe input, disc clamp, parking hold and release.")
