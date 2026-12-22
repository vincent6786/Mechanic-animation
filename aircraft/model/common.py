"""Airframe coordinates are in mm, +X right, +Y forward, +Z up.
Station t increases aft from the spinner tip. All motion is baked for portability.
"""

import os
import bpy
from math import pi, sin, cos, radians
from mathutils import Vector, Quaternion, Matrix
from geometry import Part, layer, MATS, FINISH, U, TAU, X, Y, Z, init_materials
from mechanism import MOVING, DRIVE, FIXED, SHELL, CUT, LIGHTS

COWL = "10  Engine cowling"
HULL = "11  Fuselage and fairings"
GLAZE = "12  Canopy and door"
WING = "13  Wing upper skins"
LOWER = "14  Wing lower skins"
TAIL = "15  Fin and stabilizer"
SURF = "16  Control surfaces"
CABIN = "17  Cabin and seats"
PANEL = "18  Flight deck"
RIG = "19  Pilot controls"
SYSTEM = "20  Rods cables and bellcranks"
FRAME = "21  Spars ribs and frames"
GEAR = "22  Landing gear"
PANTS = "23  Wheel fairings"
PROP = "24  Propeller"
TANK = "25  Fuel system"
MOUNT = "26  Firewall and engine mount"
GLASS = "Canopy tint"
ENGINE = (MOVING, DRIVE, FIXED, SHELL, CUT)


def S(x, t, z):
    return Vector((x, -t, z))


def mix(a, b, k):
    return a + (b - a) * k


def clamp(v, lo=0, hi=1):
    return min(hi, max(lo, v))


# DA40_PROFILE=classroom reproduces the values baked into the prebuilt classroom
# explorer and flight-controls pages. The default matches the sources as published.
CLASSROOM = os.environ.get("DA40_PROFILE") == "classroom"
ELEV_UP, ELEV_DOWN = (18, 17) if CLASSROOM else (23, 16)
RUD_RIGHT, RUD_LEFT = (31, 29) if CLASSROOM else (26, 24)
BLADE_TIP = 915 if CLASSROOM else 938
GOVERNOR_FINE, GOVERNOR_RANGE = (11.5, 19) if CLASSROOM else (15, 24)


def samples(a, b, n):
    return [mix(a, b, i / n) for i in range(n + 1)]


def palette():
    FINISH.update(
        {
            "Porcelain": ("f5f7fa", 0.12, 0.23),
            "Underwing": ("d7e2eb", 0.15, 0.31),
            "Flight blue": ("0a2746", 0.38, 0.24),
            "Lagoon": ("00888f", 0.34, 0.23),
            "Aqua": ("28ced3", 0.26, 0.22),
            "Pinstripe": ("ff913a", 0.35, 0.26),
            "Seam": ("334553", 0.4, 0.48),
            "Rubber": ("151b20", 0.02, 0.76),
            "Leather": ("303a48", 0.02, 0.52),
            "Seat insert": ("726c63", 0.03, 0.63),
            "Seat piping": ("cbab81", 0.21, 0.46),
            "Bezel": ("171f2b", 0.21, 0.53),
            "Screen": ("091726", 0.13, 0.26),
            "Artificial sky": ("2498df", 0.08, 0.28),
            "Terrain": ("ab6536", 0.05, 0.36),
            "Map": ("395e50", 0.08, 0.36),
            "Display white": ("eef9ff", 0.08, 0.26),
            "Magenta": ("f172db", 0.18, 0.3),
            "Position red": ("ff3023", 0.05, 0.25),
            "Position green": ("19fc98", 0.06, 0.26),
            "Landing light": ("fff6c3", 0.06, 0.19),
            GLASS: ("35637c", 0.28, 0.115),
            "Roll": ("10c4ee", 0.32, 0.33),
            "Pitch": ("ff9141", 0.26, 0.32),
            "Yaw": ("f46899", 0.28, 0.31),
            "Flaps": ("f7ce4a", 0.31, 0.28),
            "Trim": ("b196ff", 0.34, 0.28),
            "Fuel tank": ("3a7670", 0.34, 0.34),
            "Fuel feed": ("5cc293", 0.26, 0.33),
            "Hydraulic": ("c65743", 0.22, 0.36),
        }
    )
    init_materials()
    glass = MATS[GLASS]
    node = glass.node_tree.nodes.get("Principled BSDF")
    node.inputs["Alpha"].default_value = 0.46
    node.inputs["Coat Weight"].default_value = 0.6
    node.inputs["Coat Roughness"].default_value = 0.095
    glass.diffuse_color = (0.055, 0.15, 0.24, 0.45)
    glass.surface_render_method = "BLENDED"
    glass.use_backface_culling = False
    for name in [
        "Display white",
        "Artificial sky",
        "Terrain",
        "Map",
        "Magenta",
        "Position red",
        "Position green",
        "Landing light",
        "Aqua",
    ]:
        m = MATS[name]
        n = m.node_tree.nodes.get("Principled BSDF")
        n.inputs["Emission Color"].default_value = m.diffuse_color
        n.inputs["Emission Strength"].default_value = (
            2.6 if name.startswith("Position") or name == "Landing light" else 0.38
        )


def spline(rows, t):
    # Nonuniform, shape-preserving cubic interpolation of station sections.
    j = 0
    while j < len(rows) - 2 and t > rows[j + 1][0]:
        j += 1
    a, b = rows[j : j + 2]
    h = b[0] - a[0]
    u = clamp((t - a[0]) / h)

    def slope(j, k):
        def sec(i):
            return (rows[i + 1][k] - rows[i][k]) / (rows[i + 1][0] - rows[i][0])

        if j == 0:
            return sec(0)
        if j == len(rows) - 1:
            return sec(j - 1)
        m, n = sec(j - 1), sec(j)
        return 0 if m * n <= 0 else 2 * m * n / (m + n)

    return [
        mix(a[k], b[k], u * u * (3 - 2 * u))
        + h * u * (1 - u) * ((1 - u) * slope(j, k) - u * slope(j + 1, k))
        for k in range(1, len(a))
    ]


def surface(p, rows, material, reverse=False, smooth=True):
    prev = None
    for row in rows:
        row = p.loop(list(reversed(row)) if reverse else row)
        if prev is not None:
            p.link(prev, row, material, smooth, False)
        prev = row


def loft(p, rings, mat, rev=False, caps=True):
    prev = None
    for row in rings:
        ids = p.loop(list(reversed(row)) if rev else row)
        if prev is not None:
            p.link(prev, ids, mat)
        elif caps:
            p.face(ids[::-1], mat)
        prev = ids
    if caps:
        p.face(prev, mat)


def ball(p, c, size, mat, n=20):
    rings = []
    for v in samples(-pi / 2 + 0.005, pi / 2 - 0.005, 10):
        rings.append(
            [
                Vector(c)
                + Vector((size[0] * cos(u) * cos(v), size[1] * sin(u) * cos(v), size[2] * sin(v)))
                for u in samples(0, TAU, n)[:-1]
            ]
        )
    loft(p, rings, mat)


def label(name, body, group, role, position, rot, size, mat, depth=0.4):
    curve = bpy.data.curves.new(name, type="FONT")
    curve.body = body
    curve.size = size * U
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.extrude = U * depth
    curve.resolution_u = 4
    obj = bpy.data.objects.new(name + "_type", curve)
    col = layer(group)
    col.objects.link(obj)
    obj.data.materials.append(MATS[mat])
    dg = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
    new = bpy.data.objects.new(name, mesh)
    col.objects.link(new)
    new.location = Vector(position) * U
    new.rotation_euler = rot.to_euler()
    new["role"] = role
    new["layer"] = group
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)
    return new


def empty(name, group, role, loc=(0, 0, 0)):
    ob = bpy.data.objects.new(name, None)
    layer(group).objects.link(ob)
    ob.empty_display_size = 0.025
    ob.location = Vector(loc) * U
    ob["role"] = role
    ob["layer"] = group
    return ob


def pivot(part, origin, parent=None):
    # Place object origin on the actual hinge while retaining world-space geometry.
    o = Vector(origin)
    part.verts = [Vector(v) - o for v in part.verts]
    obj = part.finish(origin)
    if parent:
        obj.parent = parent
    return obj


def orient(ob, axis, angle):
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = Quaternion(axis, angle)


def rotated(point, at, axis, angle):
    return Vector(at) + Quaternion(axis, angle) @ (Vector(point) - Vector(at))


# Frame offset from the opening pose. The browser samples each control track independently.
END = 480
CURVES = {
    "roll": [(0, 0), (27, 1), (81, -1), (108, 0), (342, 0), (384, 0.6), (420, 0)],
    "pitch": [(0, 0), (84, 0), (117, 1), (153, -1), (180, 0), (348, 0), (384, 0.44), (420, 0)],
    "yaw": [(0, 0), (144, 0), (174, 1), (210, -1), (234, 0), (342, 0), (384, 0.53), (420, 0)],
    "flaps": [(0, 0), (171, 0), (201, 20 / 42), (246, 20 / 42), (288, 1), (315, 1), (357, 0)],
    "trim": [(0, 0), (201, 0), (237, 1), (273, -1), (300, 0)],
    "canopy": [(0, 0), (387, 0), (426, 1), (447, 1), (480, 0)],
    "door": [(0, 0), (393, 0), (423, 1), (441, 1), (471, 0)],
    "throttle": [(0, 0.35), (27, 1), (186, 0.3), (249, 0), (324, 0.75), (384, 0.35)],
    "governor": [(0, 0.76), (57, 1), (168, 0), (276, 1), (384, 0.76)],
    "mixture": [(0, 0.82), (57, 0.82), (147, 1), (294, 0), (354, 0.82)],
    "caster": [(0, 0), (300, 0), (327, 1), (366, -1), (399, 0)],
    "brakeL": [(0, 0), (324, 0), (363, 1), (393, 0)],
    "brakeR": [(0, 0), (294, 0), (327, 1), (348, 0)],
    "selector": [(0, -1), (234, -1), (258, 1), (390, 1), (420, -1)],
}
for keys in CURVES.values():
    if keys[-1][0] < END:
        keys.append((END, keys[0][1]))


def value(ctrl, f):
    keys = CURVES[ctrl]
    for (a, u), (b, v) in zip(keys, keys[1:]):
        if f <= b:
            return mix(u, v, (f - a) / (b - a))
    return keys[-1][1]


def animate(ob, ctrl, apply, paths=("rotation_quaternion",)):
    ob["channel"] = ctrl
    for frame in range(0, END + 1, 3):
        apply(ob, value(ctrl, frame))
        for path in paths:
            ob.keyframe_insert(data_path=path, frame=frame + 1, group=ob.name)
    apply(ob, value(ctrl, 0))
    return ob


def hinge(obj, ctrl, axis, func):
    return animate(obj, ctrl, lambda ob, v: orient(ob, axis, func(v)))


def link(name, group, role, ctrl, start, finish, r, mat):
    # A local +Z shaft, parameterized by the two live joint centers.
    p = Part(name, group, role)
    p.tube((0, 0, 500), "z", r, 1000, mat, 12)
    for z in (18, 982):
        p.tube((0, 0, z), "z", r * 1.42, 34, "Nickel", 12)
    o = p.finish()

    def pose(obj, v):
        a, b = start(v), finish(v)
        delta = b - a
        obj.location = a * U
        obj.scale.z = delta.length * U
        obj.rotation_mode = "QUATERNION"
        obj.rotation_quaternion = Z.rotation_difference(delta.normalized())

    return animate(o, ctrl, pose, ("location", "scale", "rotation_quaternion"))


def key_spin(ob, ctrl, axis, turns):
    ob["channel"] = ctrl
    for f in range(0, END + 1, 6):
        ob.rotation_euler[axis] = turns * TAU * f / END
        ob.keyframe_insert(data_path="rotation_euler", frame=1 + f, group=ob.name)
    ob.rotation_euler[axis] = 0


def roll_ang(side, v):
    return radians(-20 * side * v if side * v > 0 else -13 * side * v)


def pitch_ang(v):
    return radians(-ELEV_UP * v if v > 0 else -ELEV_DOWN * v)


def yaw_ang(v):
    return radians(RUD_RIGHT * v if v > 0 else RUD_LEFT * v)


def trim_ang(v):
    return radians(12 * v if v > 0 else 39 * v)


def flap_ang(v):
    return radians(42 * v)
