"""Check the saved scenes, key mechanical positions, routes, and guided sequence."""

from math import isclose, pi
import bpy

scenes = bpy.data.scenes
assert set(scenes.keys()) == {"Circuit", "Pump", "Bypass", "Cooler", "Engine", "Guided tour"}
editor = scenes["Guided tour"].sequence_editor
strips = editor.strips if hasattr(editor, "strips") else editor.sequences
cuts = sorted((s.frame_final_start, s.frame_final_end, s.scene.name) for s in strips)
assert cuts == [
    (1, 97, "Circuit"),
    (97, 193, "Pump"),
    (193, 337, "Bypass"),
    (337, 505, "Cooler"),
    (505, 601, "Engine"),
    (601, 673, "Circuit"),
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

    if scene.name == "Circuit":
        scene.frame_set(25)
        assert pulse("Shortcut") > 0.9 and pulse("Suction") > 0.9 and pulse("Hot_hose") < 0.5
        scene.frame_set(625)
        assert pulse("Shortcut") < 0.01 and pulse("Hot_hose") > 0.9 and pulse("Cool_hose") > 0.9
        assert pulse("Pressure_gallery") > 0.9
    if scene.name == "Pump":
        scene.frame_set(121)
        assert isclose(get("53_left_gear").rotation_euler.y, 5 * pi, abs_tol=1e-4)
        assert isclose(get("53_right_gear").rotation_euler.y, -5 * pi, abs_tol=1e-4)
    if scene.name == "Bypass":
        scene.frame_set(217)
        cold = get("Cone").location.x
        assert pulse("Valve_gap") > 0.9
        scene.frame_set(313)
        assert isclose(cold - get("Cone").location.x, 0.068, abs_tol=1e-6)
        assert pulse("Valve_gap") < 0.01 and pulse("Cooler_detour") > 0.95
    if scene.name == "Cooler":
        for sec in [15, 18, 20]:
            scene.frame_set(1 + sec * 24)
            assert pulse("55_tube3") > 0.9
            assert (pulse("Crossflow_2_1") > 0.8) == (sec != 18)
    if scene.name == "Engine":
        scene.frame_set(529)
        assert isclose(
            get("Crankshaft").rotation_euler.y, -2 * get("Camshaft").rotation_euler.y, abs_tol=1e-4
        )
        for n in range(1, 5):
            assert pulse("Hollow_rod_" + str(n)) > 0.9
            assert pulse("Rocker_drain_" + str(n)) > 0.9
print("All oil system scenes, route changes, mechanical positions and camera cuts passed.")
