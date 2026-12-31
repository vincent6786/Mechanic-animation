"""Verify saved scenes, drive travel and firing examples in Blender."""

import bpy
from math import isclose

scenes = bpy.data.scenes
names = ["Engine", "Starter", "Pinion", "Starter", "Pinion", "Section", "Mechanism", "Chamber"]
assert set(scenes.keys()) == set(names + ["Guided tour"])
editor = scenes["Guided tour"].sequence_editor
strips = editor.strips if hasattr(editor, "strips") else editor.sequences
cuts = sorted((s.frame_final_start, s.frame_final_end, s.scene.name) for s in strips)
starts = [1 + 24 * i for i in [0, 2, 4, 6, 9, 10, 14, 17, 32]]
assert cuts == list(zip(starts, starts[1:], names)), cuts


def at(name, t):
    s = scenes[name]
    bpy.context.window.scene = s
    assert s.camera.type == "CAMERA"
    s.frame_set(1 + int(t * 24))
    dg = bpy.context.evaluated_depsgraph_get()
    return {ob.name: ob.evaluated_get(dg) for ob in s.objects}


for s in scenes:
    assert (s.frame_start, s.frame_end, s.render.fps) == (1, 768, 24)
for t, y in [(2, 0.262), (4.8, 0.273), (6, 0.284), (8, 0.284), (10, 0.262)]:
    o = at("Starter", t)
    assert abs(o["Starter_pinion"].location.y - y) < 0.001
    assert (
        abs(
            o["Starter_pinion"].rotation_euler.y
            + 149 / 9 * o["Starter_ring_and_prop_flange"].rotation_euler.y
        )
        < 0.0001
        if t <= 9
        else True
    )
for scene in ["Engine", "Mechanism", "Section"]:
    o = at(scene, 12)
    assert isclose(o["Camshaft"].rotation_euler.y, o["Crankshaft"].rotation_euler.y / 2, abs_tol=0.0001)
    assert o["Piston_1"].location.x > 0
# The page itself draws the charge, the flame and the glowing deposit.
for t, arc in [(18, False), (18.5, True), (24.5, False), (28, False)]:
    assert (at("Chamber", t)["Plug_arc_L"].scale.x > 0.01) == arc, t
print("Blender scenes, starter, shaft, cam and combustion checks passed.")
