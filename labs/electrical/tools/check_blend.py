"""Check the saved animation and alternate feeds in an independent Blender process."""

import bpy

scenes = bpy.data.scenes
assert set(scenes.keys()) == {"Circuit", "G1000", "Loads", "Standby", "Guided tour"}
editor = scenes["Guided tour"].sequence_editor
strips = editor.strips if hasattr(editor, "strips") else editor.sequences
cuts = sorted((s.frame_final_start, s.frame_final_end, s.scene.name) for s in strips)
assert cuts == [
    (1, 169, "Circuit"),
    (169, 313, "G1000"),
    (313, 433, "Circuit"),
    (433, 505, "Loads"),
    (505, 649, "G1000"),
    (649, 769, "Standby"),
], cuts


def at(name, t):
    s = scenes[name]
    bpy.context.window.scene = s
    assert s.camera.type == "CAMERA"
    s.frame_set(1 + int(t * 24))
    dg = bpy.context.evaluated_depsgraph_get()
    return {ob.name: ob.evaluated_get(dg) for ob in s.objects}


for s in scenes:
    assert (s.frame_start, s.frame_end, s.render.fps) == (1, 768, 24)
for sec, pfd, mfd, strip, alarm in [
    (2, 1, 1, 0, 0),
    (8, 1, 1, 0, 0),
    (11, 1, 1, 0, 1),
    (22, 1, 0, 1, 1),
    (26, 0, 0, 0, 0),
    (30, 0, 0, 0, 0),
]:
    panel = at("G1000", sec)
    for key, v in [
        ("pfd_screen", pfd),
        ("mfd_screen", mfd),
        ("pfd_engine_strip", strip),
        ("Alt_flag", alarm),
    ]:
        assert (panel[key].scale.x > 0.5) == bool(v), (sec, key, v)
LAMPS = {"ess": 6, "main": 7, "av": 3}  # users with a lamp on each bus
for sec, ess, main, av in [(1, 1, 1, 0), (8, 1, 1, 1), (12, 1, 1, 1), (19, 1, 0, 0), (30, 0, 0, 0)]:
    row = at("Loads", sec)
    for key, v in [("ess", ess), ("main", main), ("av", av)]:
        signals = [o for o in row.values() if o.get("drive") == key]
        assert len(signals) == LAMPS[key] and all((o.scale.x > 0.5) == bool(v) for o in signals)
assert at("Circuit", 14)["Tie_contact"].rotation_euler.y == 0
assert at("Circuit", 17)["Tie_contact"].rotation_euler.y < -0.9
for sec, active in [(12, True), (28, False), (30, True)]:
    aux = at("Standby", sec)
    for name in ["Horizon_card", "Flood_filament"]:
        assert (aux[name].scale.x > 0.5) == active
print(
    "Validated six camera cuts, tie, displays, alarm, engine data, bus indicators, gyro and floodlight."
)
