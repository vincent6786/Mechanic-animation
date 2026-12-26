"""Check the four edited views and the seven cuts in the master scene on disk."""

import bpy
from math import pi, isclose

scenes = bpy.data.scenes
assert set(scenes.keys()) == {"Engine", "Magneto", "Switch", "Combustion", "Guided tour"}
editor = scenes["Guided tour"].sequence_editor
strips = editor.strips if hasattr(editor, "strips") else editor.sequences
cuts = sorted((s.frame_final_start, s.frame_final_end, s.scene.name) for s in strips)
assert cuts == [
    (1, 73, "Engine"),
    (73, 217, "Magneto"),
    (217, 289, "Switch"),
    (289, 385, "Combustion"),
    (385, 457, "Switch"),
    (457, 553, "Engine"),
    (553, 673, "Combustion"),
], cuts

for scene in scenes:
    assert scene.frame_start == 1 and scene.frame_end == 672
    if scene.name == "Guided tour":
        continue
    bpy.context.window.scene = scene
    assert scene.camera.type == "CAMERA"

    def part(name):
        return scene.objects[name].evaluated_get(bpy.context.evaluated_depsgraph_get())

    def lit(name):
        return part(name).scale.x > 0.5

    if scene.name == "Engine":
        for t, side in [(0, "LR"), (10, "R"), (14, "LR"), (18, "L"), (22, "LR")]:
            for i, cyl in enumerate([1, 3, 2, 4]):
                scene.frame_set(t * 24 + 4 + i * 12)  # 0.1 s later the pulse has reached the plug
                for mag in "LR":
                    assert lit("Flash_" + mag + str(cyl)) == (mag in side)
    if scene.name == "Magneto":
        scene.frame_set(97)
        assert lit("Output_1")
        assert isclose(part("Rotating_magnet").rotation_euler.y, -8 * pi, abs_tol=1e-4)
        assert isclose(part("Distributor_gear").rotation_euler.y, 4 * pi, abs_tol=1e-4)
        scene.frame_set(100)  # the points start to open with the spark and are widest 0.12 s later
        assert part("Moving_contact").rotation_euler.y < -0.08
        scene.frame_set(103)
        assert abs(part("Moving_contact").rotation_euler.y) < 1e-5
        scene.frame_set(289)  # t = 12: R selected, the displayed left magneto is grounded
        assert not lit("Output_1")
    if scene.name == "Switch":
        for t, side in [(1, ""), (11, "L"), (15, ""), (18, "R"), (22, "")]:
            scene.frame_set(1 + t * 24)
            for mag in "LR":
                assert lit("Ground_path_" + mag) == (mag == side)
                assert (abs(part("Contact_" + mag).rotation_euler.y) < 0.01) == (mag == side)
    if scene.name == "Combustion":
        scene.frame_set(289)
        assert lit("Plug_arc_R") and not lit("Plug_arc_L")
        scene.frame_set(337)
        assert lit("Plug_arc_L") and lit("Plug_arc_R")
print("Passed ignition checks for all assembly scenes and seven tour cuts.")
