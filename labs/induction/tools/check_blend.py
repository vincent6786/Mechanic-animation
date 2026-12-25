"""Check the saved scenes and the two intake sources after reopening the project."""

import bpy
from math import pi, isclose

scenes = bpy.data.scenes
assert set(scenes.keys()) == {"Intake", "Valve", "Throttle", "Engine", "Cylinder", "Guided tour"}
editor = scenes["Guided tour"].sequence_editor
strips = editor.strips if hasattr(editor, "strips") else editor.sequences
cuts = sorted((s.frame_final_start, s.frame_final_end, s.scene.name) for s in strips)
assert cuts == [
    (1, 169, "Intake"),
    (169, 289, "Valve"),
    (289, 361, "Intake"),
    (361, 433, "Throttle"),
    (433, 529, "Engine"),
    (529, 625, "Cylinder"),
    (625, 673, "Intake"),
], cuts
for scene in scenes:
    assert (scene.frame_start, scene.frame_end, scene.render.fps) == (1, 672, 24)
    if scene.name == "Guided tour":
        continue
    bpy.context.window.scene = scene
    assert scene.camera.type == "CAMERA"

    def get(name):
        return scene.objects[name].evaluated_get(bpy.context.evaluated_depsgraph_get())

    def pulse(name):
        return max(get(o.name).scale.x for o in scene.objects if o.get("path") == name)

    if scene.name == "Intake":
        for sec, normal, bay in [(1, True, False), (6, False, False), (13, False, True), (27, True, True)]:
            scene.frame_set(1 + 24 * sec)
            assert (pulse("Outside_0") > 0.001) == normal
            for idx in range(6):
                assert (pulse("Bay_" + str(idx)) > 0.001) == bay
            assert (pulse("Meter_1") > 0.001) == (normal or bay)
    if scene.name == "Valve":
        scene.frame_set(169)
        angle = get("Rotary_valve_body").rotation_euler.x
        cable = get("Bowden_wire").location.z
        scene.frame_set(265)
        assert isclose(angle - get("Rotary_valve_body").rotation_euler.x, pi / 6, abs_tol=1e-5)
        assert get("Bowden_wire").location.z > cable
    if scene.name == "Throttle":
        scene.frame_set(385)
        assert get("Throttle_butterfly").rotation_euler.y < 0.35
        scene.frame_set(429)
        assert get("Throttle_butterfly").rotation_euler.y > 1.25
    if scene.name == "Engine":
        for i, n in enumerate([1, 3, 2, 4]):
            scene.frame_set(445 + 24 * i)
            for j in range(1, 5):
                assert (pulse("Runner_" + str(j)) > 0.5) == (j == n)
    if scene.name == "Cylinder":
        for i in range(4):
            scene.frame_set(541 + 24 * i)
            assert (pulse("Breath_0") > 0.1) == (i == 0)
            assert (pulse("Exhaust_gas_0") > 0.1) == (i == 3)
            assert (get("Poppet_intake").location.x > -0.09) == (i == 0)
            assert (get("Poppet_exhaust").location.x > -0.09) == (i == 3)
print(
    "Verified five assemblies, seven cuts, valve alignment, both air sources, runner sequence and intake and exhaust strokes."
)
