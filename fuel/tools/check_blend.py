"""Check editable parts, camera isolation and the six tour cuts after reopening."""

import bpy
from math import pi, isclose

scenes = bpy.data.scenes
assert set(scenes.keys()) == {
    "Servo",
    "Aircraft",
    "Intake port",
    "Injection lines",
    "Fuel supply",
    "Guided tour",
}
tour = scenes["Guided tour"]
editor = tour.sequence_editor
strips = editor.strips if hasattr(editor, "strips") else editor.sequences
cuts = sorted((s.frame_final_start, s.frame_final_end, s.scene.name) for s in strips)
assert cuts == [
    (1, 97, "Aircraft"),
    (97, 193, "Fuel supply"),
    (193, 361, "Servo"),
    (361, 457, "Injection lines"),
    (457, 553, "Intake port"),
    (553, 673, "Servo"),
], cuts


def part(shot, name):
    return shot.objects[name].evaluated_get(bpy.context.evaluated_depsgraph_get())


for shot in scenes:
    assert shot.frame_start == 1 and shot.frame_end == 672
    if shot == tour:
        continue
    assert shot.camera.type == "CAMERA" and len(shot.objects) > 10
    bpy.context.window.scene = shot
    if shot.name == "Servo":
        shot.frame_set(193)
        a = part(shot, "Throttle_plate").rotation_euler.y
        shot.frame_set(265)
        b = part(shot, "Throttle_plate").rotation_euler.y
        assert b > a and isclose(b, part(shot, "Idle_plate").rotation_euler.y)
        shot.frame_set(337)
        assert isclose(b, part(shot, "Throttle_plate").rotation_euler.y)
        assert part(shot, "Mixture_plate").rotation_euler.y > 0
        shot.frame_set(607)
        assert isclose(part(shot, "Mixture_plate").rotation_euler.y, pi / 2, abs_tol=0.00001)
    elif shot.name == "Intake port":
        shot.frame_set(493)
        assert part(shot, "Poppet_intake").location.x > -0.07
        shot.frame_set(517)
        assert part(shot, "Poppet_intake").location.x < -0.10
        assert max(part(shot, o.name).scale.x for o in shot.objects if o.name.startswith("Mist_")) > 0.5
    elif shot.name == "Injection lines":
        shot.frame_set(609)
        # A linked object may still carry the state of the preceding scene on
        # the original datablock. Query the evaluated scene used for rendering.
        graph = bpy.context.evaluated_depsgraph_get()
        assert all(o.evaluated_get(graph).scale.x < 0.001 for o in shot.objects if o.get("drive") == "flow")
print("Verified five 3D scenes, 672 frames of tour cuts, linkage, poppet and cutoff.")
