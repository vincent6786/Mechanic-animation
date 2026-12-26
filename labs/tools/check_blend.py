"""Native file smoke test. Invoke through npm run test:blender."""

import bpy

s = bpy.context.scene
assert s.frame_start == 1 and s.frame_end == 240 and s.render.fps == 30
assert bpy.context.view_layer.name == "Cutaway"
assert set(i.name for i in s.view_layers) == {"Assembled", "Cutaway", "Mechanism"}
for v in s.view_layers:
    print(v.name, len([o for o in v.objects if o.type == "MESH"]))
    assert ("Split_crankcase" in v.objects) == (v.name == "Assembled")
    assert ("Lower_crankcase_section" in v.objects) == (v.name == "Cutaway")
    assert ("Starter_ring_and_prop_flange" in v.objects) == (v.name != "Mechanism")
    assert "Crankshaft" in v.objects and "Camshaft" in v.objects
    for name in ("Propeller_governor", "Alternator", "Alternator_pulley", "Alternator_belt"):
        assert (name in v.objects) == (v.name != "Mechanism")
assert len([o for o in s.objects if o.animation_data and o.animation_data.action]) == 45
print("Animated objects", len(bpy.data.actions), "materials", len(bpy.data.materials))
for frame, expected in [
    (1, 0.2485625),
    (61, 0.1374375),
    (121, 0.2485625),
    (181, 0.1374375),
    (241, 0.2485625),
]:
    s.frame_set(frame)
    assert abs(s.objects["Piston_1"].location.x - expected) < 0.000001
    assert (
        abs(s.objects["Camshaft"].rotation_euler.y + s.objects["Crankshaft"].rotation_euler.y / 2)
        < 0.000001
    )
print("Blender readback OK")
