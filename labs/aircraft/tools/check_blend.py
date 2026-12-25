"""Read back the saved Blender project, including its view layers and animated hierarchies."""

import bpy
from math import pi

sc = bpy.context.scene
assert (sc.frame_start, sc.frame_end, sc.render.fps) == (1, 480, 30)
assert bpy.context.view_layer.name == "Exterior"
assert set(v.name for v in sc.view_layers) == {
    "Exterior",
    "Control paths",
    "Open engine",
    "Flight deck",
    "Running gear",
    "Structure",
}
for view in sc.view_layers:
    print(view.name, sum(o.type == "MESH" for o in view.objects), "visible meshes")
assert "Composite_shell" in sc.view_layers["Exterior"].objects
assert "Composite_shell" not in sc.view_layers["Control paths"].objects
assert "Split_engine_cowl" not in sc.view_layers["Open engine"].objects
assert "Left_wheel_fairing" not in sc.view_layers["Running gear"].objects
assert "Upper_wing_L" not in sc.view_layers["Structure"].objects
assert sc.objects["Trim_tab"].parent == sc.objects["Elevator"]
assert sc.objects["Nose_wheel"].parent.parent["channel"] == "caster"
assert sc.objects["Toe_brake_L_R"].parent["channel"] == "yaw"
animated = [o for o in sc.objects if o.animation_data and o.animation_data.action]
assert len(animated) == 131
assert len(set(o["channel"] for o in animated)) == 18
for i in range(0, 481, 30):
    sc.frame_set(i + 1)
    a = i * pi / 60
    assert abs(sc.objects["Propeller_hub"].rotation_euler.y - a) < 0.00001
    assert abs(sc.objects["Crankshaft"].rotation_euler.y - a) < 0.00001
    assert abs(sc.objects["Camshaft"].rotation_euler.y + a / 2) < 0.00001
for i in (0, 60, 120, 180, 240, 300, 360, 420, 480):
    sc.frame_set(i + 1)
    target = 0.2485625 if i % 120 == 0 else 0.1374375
    assert abs(sc.objects["Piston_1"].location.x - target) < 0.000001
print("Read back", len(animated), "animated objects and", len(bpy.data.materials), "materials")
