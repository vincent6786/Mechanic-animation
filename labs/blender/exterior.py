"""Illustrative IO-360-M1A exterior and a physically split cylinder section."""

import bpy
from math import acos, atan2, cos, hypot, pi, radians, sin
from mathutils import Vector, Matrix
from geometry import MATS, TAU, U, Part, basis, layer, rounded
from motion import BORE, CAM, CYLINDERS, PERIOD
from mechanism import CUT, DRIVE, FIXED, SHELL

# Alternator belt. It runs in a plane just behind the starter ring gear.
BELT_Y = 261
DRIVE_R = 120  # pitch radius on the crankshaft
ALT_R = DRIVE_R / 3  # three alternator turns for one crankshaft turn
ALT_X, ALT_Z = 182, -140  # right side, low: opposite the starter (DA40 AMM 80-00-00 p.3)


def casing():
    p = Part("Split_crankcase", SHELL, "case")
    # Cast center housing and a stepped nose
    profile = [
        (-122, -111),
        (42, -111),
        (130, -79),
        (154, -36),
        (154, 36),
        (130, 79),
        (42, 111),
        (-122, 111),
    ]
    p.solid((0, 0, 0), "y", profile, 431, "Cast alloy", 6)
    for y in [-212, 0, 211]:
        p.solid((0, y, 0), "y", [(u * 1.03, v * 1.03) for u, v in profile], 13, "Aluminum", 2)
    p.block((0, 0, 158), (35, 434, 14), "Aluminum", 6, 2)
    p.block((0, 0, 166), (3, 420, 2), "Forged steel", 1, 0.3)
    for y in range(-196, 210, 51):
        p.block((0, y, 160), (49, 20, 19), "Cast alloy", 5, 2)
        for d in (-1, 1):
            p.bolt((d * 24, y, 161), "x", 5.5, "Nickel", d)
    for s in (-1, 1):
        for y in (-187, -105, -21, 64, 148, 192):
            p.bar((s * 38, y, 151), (s * 104, y, 46), 8, "Aluminum")
        p.bar((s * 77, -210, 129), (s * 77, 210, 129), 6, "Aluminum")
    # Front casting, ribbed bearing boss
    p.tube((0, 229, 0), "y", 82, 28, "Cast alloy", 48, bevel=4)
    p.tube((0, 248, 0), "y", 65, 16, "Aluminum", 48, inner=31, bevel=2)
    p.tube((0, 257, 0), "y", 48, 5, "Nitrided steel", 44, inner=30, bevel=1)
    for j in range(10):
        a = TAU * j / 10
        p.bolt((72 * sin(a), 243, 72 * cos(a)), "y", 5)
        p.bar((70 * sin(a), 234, 70 * cos(a)), (113 * sin(a), 218, 113 * cos(a)), 8, "Aluminum")
    p.tube((0, 225, 115), "y", 32, 17, "Aluminum", 36, bevel=2)
    p.tube((0, 235, 115), "y", 22, 5, "Steel", 28, bevel=2)
    for s in (-1, 1):
        for z in (-89, 97):
            p.bolt((s * 82, 219, z), "y", 7)
    p.finish()
    p = Part("Lower_crankcase_section", CUT, "case")
    p.block((0, 0, -108), (223, 435, 27), "Cast alloy", 15, 3)
    for s in (-1, 1):
        p.block((s * 101, 0, -92), (19, 426, 14), "Section orange", 4, 1)
        for y in range(-196, 210, 55):
            p.bolt((s * 101, y, -85), "z", 4)
    p.tube((0, 222, 0), "y", 74, 44, "Cast alloy", 36, inner=32, bevel=2, arc=(pi / 2, 1.5 * pi))
    for y in (-191, 0, 191):
        p.tube((0, y, 0), "y", 49, 22, "Forged steel", 32, inner=33, bevel=2, arc=(pi / 2, 1.5 * pi))
        p.block((0, y, -65), (68, 23, 61), "Steel", 9, 2, "y")
    p.finish()
    p = Part("Wet_sump", FIXED, "sump")
    p.block((0, -8, -134), (260, 458, 27), "Cast alloy", 41, 4)
    p.block((0, -8, -148), (254, 452, 6), "Graphite", 39, 1)
    p.block((0, -10, -172), (248, 441, 46), "Aluminum", 38, 3)
    p.block((0, -24, -211), (216, 360, 55), "Cast alloy", 50, 5)
    p.block((0, -28, -239), (189, 313, 14), "Steel", 42, 2)
    for j in range(-4, 5):
        p.block((j * 19, -35, -248), (8, 251, 9), "Aluminum", 3, 1)
    for s in (-1, 1):
        for y in range(-195, 200, 43):
            p.tube((119 * s, y, -140), "z", 9, 22, "Aluminum", 16, bevel=1)
            p.bolt((119 * s, y, -151), "z", 5, "Nickel", -1)
        for y in range(-143, 150, 45):
            p.bar((99 * s, y, -231), (123 * s, y, -162), 6, "Aluminum")
    p.tube((0, -156, -251), "z", 14, 15, "Bronze", 6, bevel=1)
    p.finish()


def raised_type(s, num, y):
    # Extruded lettering is converted to a mesh before export.
    font = bpy.data.curves.new(f"Casting_{num}", type="FONT")
    font.body = "LYCOMING"
    font.align_x = "CENTER"
    font.align_y = "CENTER"
    font.size = 0.0235
    font.space_character = 1.05
    font.extrude = 0.0007
    font.bevel_depth = 0.00018
    font.bevel_resolution = 1
    font.resolution_u = 4
    obj = bpy.data.objects.new(f"Cover_mark_{num}", font)
    layer(FIXED).objects.link(obj)
    obj.location = Vector((s * 452.7, y, 42)) * U
    obj.rotation_euler = Matrix(((0, 0, s), (s, 0, 0), (0, 1, 0))).to_euler()
    obj.data.materials.append(MATS["Fin edge"])
    obj["cylinder"] = num
    obj["layer"] = FIXED
    obj["role"] = "cover"
    ob = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = bpy.data.meshes.new_from_object(ob)
    new = bpy.data.objects.new("Rocker_badge_" + str(num), mesh)
    layer(FIXED).objects.link(new)
    new.matrix_world = obj.matrix_world
    for k in ("cylinder", "layer", "role"):
        new[k] = obj[k]
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(font)


def head(num, s, y):
    part = lambda name, role, group=FIXED: Part(f"{name}_{num}", group, role, num, s)

    def finish(p):
        return p.finish((0, y, 0))

    # Removable section. Preserve the lower half of the bore and parallel cooling fins.
    front = num <= 2
    edge_a, edge_b = radians(153), radians(326)
    arcs = (
        [(FIXED, (edge_a, edge_b), "Lower"), (SHELL, (edge_b, edge_a + TAU), "Upper")]
        if front
        else [(FIXED, None, "Full")]
    )
    for group, arc, label in arcs:
        p = part("Cylinder_" + label, "barrel", group)
        n = 32 if arc else 60

        def ann(x, r, thick, metal, ri, e=0):
            p.tube((x, 0, 0), "x", r, thick, metal, n, inner=ri, bevel=e, arc=arc)

        ann(212, 69, 206, "Nickel", BORE / 2)
        ann(119, 94, 15, "Steel", 68, 1.5)
        ann(129, 82, 7, "Graphite", 68)
        ann(191, 72, 126, "Nitrided steel", 68)
        for i in range(17):
            x = 135 + 6.85 * i
            r = 82 + min(5, i) * 0.87
            ann(x, r, 2.9, "Steel", 70)
            ann(x, r + 0.3, 1.65, "Aluminum", r - 1)
        ann(280.5, 78, 69, "Cast alloy", 68)
        for i in range(11):
            x = 251 + i * 6.1
            ann(x, 96 - min(abs(i - 6), 4) * 0.9, 3.1, "Aluminum", 75)
        finish(p)
    p = part("Finned_head", "head")
    p.tube((324, 0, 0), "x", 84, 18, "Cast alloy", 60, bevel=2)
    for j in range(5):
        p.block((317 + j * 6.6, 0, 2), (3.1, 190, 180 - j * 4), "Aluminum", 55, 1, "x")
    # Four small flange ears and fastening studs
    for j in range(8):
        a = (j + 0.5) * TAU / 8
        group = SHELL if front and not edge_a < a < edge_b else FIXED
        fast = part("Stud_" + str(j), "barrel", group)
        cy, cz = 91 * cos(a), 91 * sin(a)
        fast.tube((118, cy, cz), "x", 11.5, 20, "Cast alloy", 16, inner=4, bevel=1)
        fast.tube((125, cy, cz), "x", 5.5, 28, "Nickel", 14)
        fast.bolt((129, cy, cz), "x", 8, "Bronze")
        finish(fast)
    for d in (-1, 1):
        p.tube((344, d * 34, 0), "x", 22, 6, "Steel", 32, inner=6, bevel=1)
        for face in (-1, 1):
            p.block((372, d * 34 + face * 20, 60), (77, 9, 27), "Cast alloy", 10, 2, "y")
            p.bolt((403, d * 34 + face * 25, 60), "y", 6, "Nickel", face)
    p.block((331, 0, 91), (34, 142, 63), "Cast alloy", 16, 2, "x")
    for i in range(5):
        p.block((318 + i * 6.5, 0, 112), (3.5, 155, 46), "Aluminum", 7, 1, "x")
    for dy in (-34, 34):
        p.tube((351, dy, CAM), "x", 13, 15, "Steel", 24, inner=6, bevel=1)
    finish(p)
    p = part("Rocker_cover", "cover")
    # Stamped cover, lower skirt, rolled lip and a raised inset with ribs
    p.block((347, 0, 39), (12, 181, 221), "Cast alloy", 45, 2, "x")
    p.block((352, 0, 39), (7, 182, 221), "Graphite", 43, 1, "x")
    # Rounded, hollow rocker box with continuous corners
    rows = []
    for x, w, h, rad in [
        (353, 178, 215, 41),
        (425, 171, 207, 39),
        (425, 159, 195, 33),
        (353, 166, 203, 35),
    ]:
        rows.append(p.loop([(x, u, 41 + v) for u, v in rounded(w, h, rad, 8)]))
    for k, row in enumerate(rows):
        p.link(rows[k - 1], row, "Oxide" if k in (0, 3) else "Vermilion", k in (1, 3))
    p.block((423, 0, 41), (15, 182, 217), "Oxide", 44, 2, "x")
    p.block((431, 0, 41), (7, 187, 222), "Red edge", 42, 2, "x")
    p.block((437, 0, 41), (12, 175, 210), "Vermilion", 42, 3, "x")
    p.block((443, 0, 41), (10, 146, 172), "Vermilion", 35, 3, "x")
    p.block((449, 0, 42), (7, 147, 37), "Oxide", 9, 1.5, "x")
    for j in (-1, 1):
        for k in range(3):
            p.block((449, 0, 42 + j * (32 + 12 * k)), (6, 131 - 6 * k, 5), "Red edge", 2, 1, "x")
        for dy in (-65, 65):
            p.bolt((441, dy, 41 + j * 79), "x", 6.5, "Nickel")
        p.bolt((435, 0, 41 + j * 102), "x", 5.5, "Nickel")
    finish(p)
    raised_type(s, num, y)
    # Pushrod shrouds above cylinders, slide off with the removable section
    p = part("Shrouds", "shrouds", SHELL if front else FIXED)
    for off in (-34, 34):
        p.tube((202, off, CAM), "x", 9.5, 243, "Chromium", 24, inner=6.8)
        for x, rad, mat, w in [
            (93, 17, "Cast alloy", 38),
            (114, 14, "Steel", 18),
            (126, 12, "Hose", 9),
            (132, 11, "Bronze", 4),
            (301, 12, "Hose", 17),
            (294, 13, "Nickel", 4),
            (310, 15, "Cast alloy", 9),
        ]:
            p.tube((x, off, CAM), "x", rad, w, mat, 20, inner=6.6, bevel=1)
    finish(p)


def induction(num, s, y):
    # Intake port: aft of the cylinder centre on 1 and 3, forward on 2 and 4. The pipe runs aft
    # and down into the sump (Lycoming 60297-36 Fig 2-2; DA40 AMM engine installation figures).
    p = Part(f"Intake_runner_{num}", FIXED, "intake", num, s)
    dy = -34 * s
    sump = dy - (130 if num <= 2 else 80)
    p.hose(
        [
            (92, sump, -172),
            (144, sump, -173),
            (192, sump, -176),
            (266, dy - 8, -170),
            (298, dy, -132),
            (298, dy, -79),
        ],
        22,
        "Nickel",
        22,
    )
    for x in (144, 184):
        p.tube((x, sump, -174 if x == 144 else -175.5), "x", 26.5, 11, "Chromium", 28, inner=22, bevel=1)
        p.bolt((x, sump + 25, -175), "y", 4.8, "Bronze")
    p.tube((164, sump, -175), "x", 25, 40, "Hose", 26, inner=22)
    p.block((298, dy, -88), (73, 62, 15), "Cast alloy", 19, 2)
    for d in (-1, 1):
        p.bolt((298 + 27 * d, dy, -96), "z", 5, "Bronze", -1)
    p.finish((0, y, 0))
    p = Part(f"Exhaust_stub_{num}", FIXED, "exhaust", num, s)
    dy = 34 * s
    p.tube((293, dy, -122), "z", 22, 99, "Exhaust", 32, inner=19.5, bevel=0.9)
    p.tube((293, dy, -167), "z", 24, 7, "Steel", 28, inner=20, bevel=1)
    p.block((293, dy, -90), (81, 61, 12), "Steel", 23, 1)
    for d in (-1, 1):
        p.bolt((293 + d * 31, dy, -96), "z", 5, "Bronze", -1)
    p.finish((0, y, 0))


def accessories():
    p = Part("Rear_accessory_housing", FIXED, "accessories")
    p.block((0, -256, 2), (259, 68, 309), "Cast alloy", 61, 5, "y")
    for y in (-273, -288):
        p.block((0, y, 1), (272, 9, 323), "Aluminum", 68, 1, "y")
    for x in (-116, 116):
        for z in (-107, -43, 34, 110):
            p.bolt((x, -292, z), "y", 6, "Nickel", -1)
    for s in (-1, 1):
        # Two mounting ears per half
        for z in (112, -118):
            p.bar((s * 105, -249, z * 0.84), (s * 153, -251, z), 22, "Cast alloy")
            p.tube((s * 155, -255, z), "y", 28, 43, "Aluminum", 32, inner=14, bevel=2.5)
            p.tube((s * 155, -255, z), "y", 17, 47, "Forged steel", 28, inner=12, bevel=1.5)
    p.finish()
    for s in (-1, 1):
        p = Part("Magneto_" + ("R" if s > 0 else "L"), FIXED, "magnetos", side=s)
        for y, r, t, m in [
            (-302, 57, 26, "Steel"),
            (-316, 49, 8, "Aluminum"),
            (-347, 46, 55, "Graphite"),
            (-377, 49, 10, "Nickel"),
            (-392, 47, 21, "Nitrided steel"),
            (-405, 36, 9, "Graphite"),
        ]:
            p.tube((72, y, 64), "y", r, t, m, 32, bevel=2)
        for d in (-1, 1):
            for e in (-1, 1):
                p.tube((72 + d * 17, -414, 64 + e * 17), "y", 9, 19, "Bronze", 12, bevel=1)
                p.tube((72 + d * 17, -423, 64 + e * 17), "y", 6, 9, "Hose", 14)
                p.bolt((72 + d * 32, -381, 64 + e * 32), "y", 4, "Nickel", -1)
        p.finish()
    p = Part("Spin_on_oil_filter", FIXED, "filter")
    for y, r, t, mat in [
        (-311, 50, 38, "Steel"),
        (-336, 46, 12, "Nickel"),
        (-389, 44, 101, "Oil filter"),
        (-352, 44.5, 8, "Vermilion"),
        (-362, 44.5, 4, "Graphite"),
        (-433, 43, 15, "Oil filter"),
        (-446, 15, 12, "Steel"),
    ]:
        p.tube((45, y, -63), "y", r, t, mat, 44 if r > 20 else 6, bevel=2)
    p.finish()
    p = Part("Engine_fuel_pump", FIXED, "accessories")
    p.block((-62, -325, -54), (92, 68, 78), "Steel", 23, 4, "y")
    for z, r, t, m in [
        (-48, 45, 50, "Cast alloy"),
        (-74, 53, 10, "Nickel"),
        (-94, 42, 32, "Forged steel"),
    ]:
        p.tube((-62, -343, z), "z", r, t, m, 36, bevel=2)
    p.bar((-98, -349, -58), (-138, -349, -58), 13, "Bronze", 6)
    p.finish()
    # Bottom of the crankcase at the front, on the left (DA40 AMM 80-00-00 p.3).
    p = Part("Starter_motor", FIXED, "starter")
    p.block((-104, 199, -104), (80, 58, 62), "Steel", 22, 3, "y")
    p.tube((-116, 145, -116), "y", 41, 148, "Graphite", 36, bevel=4)
    for j in [82, 193]:
        p.tube((-116, j, -116), "y", 43, 11, "Aluminum", 36, bevel=1.5)
    p.tube((-116, 237, -116), "y", 24, 46, "Cast alloy", 28, bevel=2)
    p.tube((-116, 259, -116), "y", 13, 16, "Steel", 24, bevel=1)
    p.finish()
    p = Part("Fuel_servo", FIXED, "servo")
    p.block((-25, 211, -197), (112, 97, 100), "Steel", 27, 3, "y")
    p.tube((-25, 261, -197), "y", 55, 26, "Cast alloy", 48, inner=37, bevel=2)
    p.tube((-25, 278, -197), "y", 51, 16, "Aluminum", 48, inner=39, bevel=1)
    p.tube((-25, 266, -197), "y", 38, 9, "Graphite", 44)
    p.bar((-62, 274, -197), (12, 274, -197), 4, "Bronze")
    p.bolt((-25, 277, -197), "y", 5, "Brass")
    for s in (-1, 1):
        p.tube((-25 + s * 54, 237, -197), "x", 32, 22, "Forged steel", 24, bevel=1)
        p.bolt((-25 + s * 66, 237, -197), "x", 12, "Bronze", s)
    p.finish()


def plumbing():
    p = Part("Fuel_flow_divider", SHELL, "fuel")
    p.block((0, -57, 181), (85, 49, 16), "Cast alloy", 9, 1)
    for z, r, t, m in [
        (193, 31, 18, "Forged steel"),
        (205, 39, 9, "Nickel"),
        (214, 32, 11, "Graphite"),
        (221, 23, 6, "Nickel"),
    ]:
        p.tube((0, -57, z), "z", r, t, m, 32, bevel=1)
    for j in range(6):
        p.bolt((33 * sin(j * TAU / 6), -57 + 33 * cos(j * TAU / 6), 209), "z", 3.7, "Bronze")
    p.hose(
        [
            (0, -87, 195),
            (5, -191, 201),
            (-126, -241, 164),
            (-181, -255, 35),
            (-147, -315, -64),
            (-134, -349, -59),
        ],
        6,
        "Hose",
    )
    p.finish()
    for num, s, y, fire in CYLINDERS:
        p = Part(f"Injector_line_{num}", SHELL, "fuel", num, s)
        dy = 16 if num <= 2 else -16
        p.tube((40, -57 + dy, 195), "x", 8, 24, "Bronze", 6, bevel=1)
        # The nozzle screws in under the head at the intake port; the line passes down that side.
        q = -s
        p.hose(
            [
                (49, -57 + dy, 195),
                (86, -57 + dy * 1.5, 199),
                (157, y + 70 * q, 183),
                (223, y + 96 * q, 164),
                (279, y + 102 * q, 110),
                (301, y + 103 * q, 0),
                (327, y + 98 * q, -82),
                (342, y + 68 * q, -112),
                (342, y + 34 * q, -99),
            ],
            2.7,
            "Bronze",
            10,
            6,
        )
        p.tube((342, y + 34 * q, -86), "z", 8, 26, "Brass", 6, bevel=1)
        p.finish()
        # Upper and lower plugs, with simplified lead routing
        for d in (1, -1):
            group = SHELL if d > 0 and num <= 2 else FIXED
            p = Part(f"Plug_{num}_" + ("top" if d > 0 else "bottom"), group, "ignition", num, s)
            for z, r, t, m in [
                (89, 14, 18, "Steel"),
                (101, 12, 14, "Nickel"),
                (114, 9, 21, "Ceramic"),
                (126, 11, 12, "Bronze"),
                (138, 8, 13, "Hose"),
            ]:
                p.tube((282, y, z * d), "z", r, t, m, 6 if m in ("Nickel", "Bronze") else 16, bevel=1)
            for z in (108, 113, 118):
                p.tube((282, y, z * d), "z", 10, 2, "Ceramic", 16)
            # Trim removed along with the top of the front cylinders
            # Each magneto fires one plug in every cylinder: right magneto = top plugs of 1 and 3
            # and bottom plugs of 2 and 4; left magneto = the rest (as in the Ignition lab).
            # j picks the terminal pair. Negative local x is the opposite side of the engine.
            j = 1 if num <= 2 else -1
            if d > 0:
                path = [
                    (282, y, 143),
                    (270, y + 5, 174),
                    (206, y - 14, 174),
                    (179, y - 58, 161),
                    (169 + 17 * j, -191 if j > 0 else -226, 166),
                    (132 + 17 * j, -306, 159),
                    (77 + 17 * j, -407, 133),
                    (72 + 17 * j, -437, 94),
                    (72 + 17 * j, -421, 81),
                ]
            else:
                zc = 22 - 11 * num  # keep the four crossing leads apart behind the magnetos
                path = [
                    (282, y, -143),
                    (259, y - 6, -166),
                    (210, y - 41, -139),
                    (182 + 14 * j, y - 80, -103),
                    (159 + 14 * j, -206 if j > 0 else -258, -76),
                    (178 + 15 * j, -331, -18),
                    (100 + 17 * j, -436, zc),
                    (0, -452 - 6 * num, zc),
                    (-(72 + 17 * j), -440, 32),
                    (-(72 + 17 * j), -438, 44),
                    (-(72 + 17 * j), -422, 47),
                ]
            p.hose(path, 5.2, "Vermilion" if d > 0 else "Hose", 10)
            p.finish()
    p = Part("Oil_filler", FIXED, "sump")
    p.hose(
        [(99, -202, -129), (155, -200, -70), (185, -203, 19), (190, -207, 120), (206, -209, 182)],
        13,
        "Hose",
        16,
    )
    p.tube((206, -209, 183), "z", 18, 24, "Steel", 22, bevel=1)
    p.tube((206, -209, 200), "z", 23, 15, "Amber", 18, bevel=2)
    p.block((206, -209, 211), (44, 12, 12), "Amber", 5, 1)
    p.finish()


def v_pulley(p, c, pitch, hub, front, mat):
    """V-groove on a y axis. pitch: radius at the middle of the belt. front: where the pulley ends."""
    outer = pitch + 6
    p.wheel(
        c,
        "y",
        [(-8, outer), (-5, outer), (-3, pitch - 3), (3, pitch - 3), (5, outer), (front, outer)]
        + [(front, hub), (-8, hub)],
        mat,
        96 if pitch > 60 else 48,
        smooth=False,
    )


def spin(obj, turns):
    """Key whole turns per crank cycle, so that the animation closes its loop."""
    for i in range(0, PERIOD + 1, 5):
        obj.rotation_euler.y = turns * TAU * i / PERIOD
        obj.keyframe_insert(data_path="rotation_euler", frame=i + 1, group=obj.name)
    for curve in obj.animation_data.action.fcurves:
        for k in curve.keyframe_points:
            k.interpolation = "LINEAR"


def governor():
    # Upper left front of the crankcase (DA40 AMM and Lycoming manuals). Shape and direction simplified.
    p = Part("Propeller_governor", FIXED, "governor")
    base = Vector((-88, 188, 106))
    n, side, up = basis((-0.6, 0, 0.8))
    at = lambda h: base + n * h
    p.tube(at(-4), n, 30, 18, "Cast alloy", 32, bevel=2)
    p.solid(at(9), n, rounded(60, 60, 11), 9, "Aluminum", 1)
    for i in (-1, 1):
        for j in (-1, 1):
            p.bolt(at(13) + side * 21 * i + up * 21 * j, n, 5.5, "Nickel")
    for h, r, length, mat in [
        (32, 23, 38, "Cast alloy"),
        (53, 27, 5, "Steel"),
        (62, 16, 14, "Cast alloy"),
        (76, 29, 15, "Aluminum"),
        (86, 22, 7, "Aluminum"),
    ]:
        p.tube(at(h), n, r, length, mat, 36, bevel=min(5, length * 0.4))
    # Control arm on the head, with the end of the RPM cable
    out = Vector((-0.8, 0, -0.6))
    pivot, tip = at(95), at(95) + out * 50
    p.tube(at(92), n, 7, 10, "Nickel", 16, bevel=1)
    p.bar(pivot, tip, 5, "Brass", 12)
    p.bolt(pivot + n * 3, n, 5, "Nickel")
    p.tube(tip, n, 7, 9, "Brass", 16, bevel=1)
    end = tip + n * 7
    p.bar(end + Vector((0, 4, 0)), end - Vector((0, 20, 0)), 4.5, "Nickel", 12)
    p.bar(end - Vector((0, 18, 0)), end - Vector((0, 62, 0)), 3.2, "Hose", 10)
    p.tube(end - Vector((0, 60, 0)), "y", 5, 7, "Steel", 12, bevel=1)
    p.tube(tip + n * 4, n, 3.5, 12, "Steel", 10)
    # One thin oil line to the front main bearing
    start = at(22) + Vector((0, 24, 0))
    p.tube(start - Vector((0, 3, 0)), "y", 8, 12, "Brass", 6, bevel=1)
    p.hose(
        [
            start,
            start + Vector((0, 17, -4)),
            (-95, 241, 80),
            (-78, 248, 42),
            (-66, 253, 16),
            (-66, 250, 8),
            (-66, 241, 8),
        ],
        3.6,
        "Bronze",
        10,
        7,
    )
    p.tube((-66, 245, 8), "y", 7.5, 7, "Brass", 6, bevel=1)
    p.finish()
    # The cutaway removes the crankcase top. This piece of the front wall stays to carry the governor.
    p = Part("Front_wall_section", CUT, "case")
    wall = [(-96, -111), (42, -111), (130, -79), (122, -66), (40, -97), (-96, -97)]
    p.solid((0, 191, 0), "y", wall, 52, "Cast alloy", 1)
    front = [(-96, -111), (42, -111), (130, -79), (122, -62), (8, -62), (-20, -97), (-96, -97)]
    p.solid((0, 211, 0), "y", front, 12, "Cast alloy", 1)
    p.solid((0, 164, 0), "y", wall, 2, "Section orange")
    p.tube((0, 229, 0), "y", 82, 28, "Cast alloy", 12, inner=55, bevel=2, arc=(1.5 * pi, 1.78 * pi))
    p.finish()


def alternator():
    c = lambda y, x=0, z=0: (ALT_X + x, y, ALT_Z + z)
    p = Part("Alternator", FIXED, "alternator")
    for y, r, length, mat in [
        (176, 40, 12, "Graphite"),
        (186, 50, 12, "Aluminum"),
        (209, 47, 34, "Forged steel"),
        (232, 50, 12, "Aluminum"),
        (240, 20, 6, "Steel"),
    ]:
        p.tube(c(y), "y", r, length, mat, 48, bevel=3)
    p.tube(c(250), "y", 9, 16, "Nickel", 20)
    # Cooling slots round the housing and in the front frame
    for j in range(20):
        a = TAU * j / 20
        x, z = sin(a), cos(a)
        p.bar(c(198, 46.6 * x, 46.6 * z), c(220, 46.6 * x, 46.6 * z), 2.7, "Graphite", 8)
        p.bar(c(238.2, 27 * x, 27 * z), c(238.2, 43 * x, 43 * z), 3, "Graphite", 8)
    # Output terminals at the back
    for x in (-16, 16):
        p.tube(c(166, x, 14), "y", 6, 12, "Brass", 6, bevel=1)
    # Pivot ears under the housing and the mounting bracket to the sump
    for y in (186, 232):
        p.tube(c(y, -36, -36), "y", 12, 12, "Aluminum", 24, inner=5, bevel=1)
        p.bolt(c(y + 6, -36, -36), "y", 6, "Nickel")
    p.tube(c(209, -36, -36), "y", 5, 66, "Steel", 16)
    for a, b in [((-40, 186, -38), (-72, 186, -30)), ((-40, 232, -38), (-82, 206, -30))]:
        p.bar(c(a[1], a[0], a[2]), c(b[1], b[0], b[2]), 8, "Steel", 12)
    p.block(c(194, -71, -31), (16, 34, 30), "Steel", 4, 1.5)
    for y in (184, 204):
        p.bolt(c(y, -63, -31), "x", 5, "Nickel")
    # Slotted tension arm from the crankcase to the top of the alternator, behind the fan
    p.tube(c(232, -36, 43), "y", 11, 12, "Aluminum", 24, inner=4, bevel=1)
    p.bar((104, 213, -102), (108, 236, -100), 8, "Steel", 12)
    p.bar((105, 234, -100), c(234, -34, 42), 6, "Nickel", 12)
    p.bar((115, 239.6, -99.4), (137, 239.6, -98), 2.2, "Graphite", 8)
    p.bolt((108, 239, -100), "y", 5.5, "Brass")
    p.bolt(c(237, -36, 43), "y", 6, "Brass")
    p.finish()
    # Fan and pulley turn together
    p = Part("Alternator_pulley", FIXED, "alternator")
    p.tube((0, 246, 0), "y", 17, 7, "Nickel", 32, bevel=1)
    p.tube((0, 243, 0), "y", 52, 2, "Nickel", 40, inner=15)
    for j in range(10):
        a = TAU * j / 10
        u, v = Vector((sin(a), 0, cos(a))), Vector((cos(a), 0, -sin(a)))
        p.bar(u * 18 + Vector((0, 246.5, 0)), u * 49 + v * 9 + Vector((0, 247, 0)), 3, "Aluminum", 8)
    v_pulley(p, (0, BELT_Y, 0), ALT_R, 9, 8, "Chromium")
    # Front face: hub, a recess and the nut
    p.tube((0, 269.6, 0), "y", 34, 1.2, "Forged steel", 48, inner=17)
    p.tube((0, 270.4, 0), "y", 15, 3, "Nickel", 32, bevel=1)
    p.tube((0, 273, 0), "y", 12, 7, "Brass", 6, bevel=1)
    p.tube((0, 278, 0), "y", 7, 4, "Steel", 16)
    # A mark that shows the rotation
    p.tube((0, 270.3, 26), "y", 5, 1.6, "Brass", 16)
    spin(p.finish((ALT_X, 0, ALT_Z)), 6)


def belt():
    """Open V-belt: two tangents and the two arcs that join them."""
    toward = atan2(ALT_Z, ALT_X)
    lean = acos((DRIVE_R - ALT_R) / hypot(ALT_X, ALT_Z))
    path = []
    for cx, cz, r, a, b, n in [
        (0, 0, DRIVE_R, toward + lean, toward - lean + TAU, 90),
        (ALT_X, ALT_Z, ALT_R, toward - lean, toward + lean, 36),
    ]:
        for i in range(n + 1):
            t = a + (b - a) * i / n
            path.append((cx + r * cos(t), cz + r * sin(t), cos(t), sin(t)))
    p = Part("Alternator_belt", FIXED, "belt")
    # Trapezoid section that sits on the floor of both grooves
    rows = [
        p.loop([(x + u * h, BELT_Y + y, z + w * h) for x, z, u, w in path])
        for h, y in [(-3, -3), (3, -4.3), (3, 4.3), (-3, 3)]
    ]
    for k, row in enumerate(rows):
        p.link(rows[k - 1], row, "Hose", False)
    p.finish()


def front_accessories():
    """Governor, alternator and belt. Only the engine overview calls this."""
    p = Part("Alternator_drive_pulley", DRIVE, "flange")
    v_pulley(p, (0, BELT_Y, 0), DRIVE_R, 108, 10, "Nickel")
    spin(p.finish(), 2)
    governor()
    alternator()
    belt()


def build_exterior():
    casing()
    for num, s, y, fire in CYLINDERS:
        head(num, s, y)
        induction(num, s, y)
    accessories()
    plumbing()
