"""IO-360-M1A exterior and a physically split cylinder section.

Positions and sizes were measured in the drawings of the Lycoming (L)IO-360-M1A Operation and
Installation Manual 60297-36, Figures 2-1 to 2-3, to about 5 mm. Shapes are simplified and the inside
is illustrative. x right, y forward, z up, in mm from the crankshaft axis.
"""

import bpy
from math import acos, atan2, cos, hypot, pi, radians, sin
from mathutils import Vector, Matrix
from geometry import MATS, TAU, U, Part, basis, layer, rounded
from motion import ARM, BORE, CAM, CYLINDERS, MIDDLE, OFF, PERIOD, PORT
from mechanism import CUT, DRIVE, FIXED, SHELL

# Alternator belt. It runs in a plane just behind the starter ring gear.
BELT_Y = 260
DRIVE_R = 118  # pitch radius on the crankshaft
ALT_R = DRIVE_R / 3.2  # drive ratio in the Lycoming manual
ALT_X, ALT_Z = 130, -180  # right side, low: opposite the starter
STARTER = (-75, -149.5)  # axis of the starter: its pinion meets the ring gear at lower left
INLET_Z = -259  # axis of the fuel servo and of the lower intake pipes
# Where the four intake pipes enter the sump, front pair and rear pair
ENTRY = {1: -112, 2: -118, 3: -220, 4: -222}
# The spark plugs lean outwards by 45 degrees. Seat in the head, outer end of the lead.
PLUG = ((305, 62), (352, 109))


def mirror(poly):
    """Right half of an outline in (z, x), from top to bottom, completed to both sides."""
    return [(z, -x) for z, x in poly[::-1]] + [(z, x) for z, x in poly]


# Crankcase behind the front cylinders, and its narrower nose
BODY = mirror([(152, 28), (138, 52), (104, 104), (58, 128), (-58, 128), (-72, 108), (-132, 104)])
NOSE = mirror([(126, 26), (108, 62), (62, 98), (-46, 98), (-78, 62)])
# Accessory housing at the rear
REAR = mirror(
    [(173, 22), (152, 62), (120, 96), (62, 126), (10, 136), (-34, 128), (-62, 108), (-146, 108)]
)


def casing():
    p = Part("Split_crankcase", SHELL, "case")
    p.solid((0, -57, 0), "y", BODY, 350, "Case grey", 6)
    p.solid((0, 180.5, 0), "y", NOSE, 129, "Case grey", 6)
    # Seam between the two halves with its bolts, and the two lifting straps
    p.block((0, -30, 156), (27, 380, 13), "Case grey", 5, 2)
    p.block((0, -30, 162.4), (3, 376, 1.6), "Graphite", 1, 0.3)
    p.block((0, 182, 146), (34, 46, 48), "Case grey", 12, 4)
    for y in (134, 62, 30, 0, -30, -90, -120, -196):
        p.tube((0, y, 156), "x", 9, 34, "Case grey", 20, bevel=2)
        for d in (-1, 1):
            p.bolt((d * 17, y, 156), "x", 5.5, "Nickel", d)
    for y in (90, -158):
        p.hose([(-17, y, 150), (-17, y, 188), (-11, y, 203), (0, y, 207)], 4, "Steel", 10, 4)
        p.hose([(17, y, 150), (17, y, 188), (11, y, 203), (0, y, 207)], 4, "Steel", 10, 4)
        p.bolt((21, y, 155), "x", 6, "Nickel", 1)
    # Cylinder pads, tappet bosses and through bolts
    for num, s, y, _ in CYLINDERS:
        p.tube((s * 131, y, 0), "x", 89, 10, "Case grey", 48, bevel=2)
        for off in (-OFF, OFF):
            p.bar((s * 62, y + off, 114), (s * 158, y + off, 99), 21, "Case grey", 24, e=3)
    for s in (-1, 1):
        for y in (-196, MIDDLE, 136):
            p.bolt((s * 128, y, 48), "x", 8, "Nickel", s)
            p.bolt((s * 128, y, -48), "x", 8, "Nickel", s)
        for z in (3, -34, 40):
            p.block((s * 98, 182, z), (7, 126, 5), "Case grey", 2, 1)
        p.bar((s * 60, 122, 112), (s * 40, 240, 98), 7, "Case grey")
    # Front bearing with the oil seal
    p.tube((0, 245, 0), "y", 82, 10, "Case grey", 56, bevel=4)
    p.tube((0, 251, 0), "y", 62, 4, "Aluminum", 48, inner=31, bevel=1.5)
    for j in range(8):
        a = TAU * (j + 0.5) / 8
        p.bolt((72 * sin(a), 249, 72 * cos(a)), "y", 4)
    governor_pad(p)
    # Pads for the starter at lower left and for the alternator at lower right
    p.block((-66, 192, -88), (62, 106, 30), "Case grey", 9, 3)
    p.block((72, 176, -86), (54, 78, 26), "Case grey", 9, 3)
    p.finish()
    p = Part("Lower_crankcase_section", CUT, "case")
    p.block((0, -57, -118), (206, 350, 26), "Case grey", 15, 3)
    p.block((0, 176, -74), (122, 122, 18), "Case grey", 12, 3)
    for s in (-1, 1):
        p.block((s * 94, -57, -103), (17, 344, 13), "Section orange", 4, 1)
        for y in range(-214, 110, 53):
            p.bolt((s * 94, y, -96), "z", 4)
    p.tube((0, 243, 0), "y", 76, 18, "Case grey", 36, inner=32, bevel=2, arc=(pi / 2, 1.5 * pi))
    for y, z in [(-205, -72), (MIDDLE, -72), (150, -52), (226, -52)]:
        p.tube((0, y, 0), "y", 49, 22, "Forged steel", 32, inner=33, bevel=2, arc=(pi / 2, 1.5 * pi))
        p.block((0, y, z), (68, 22, 48), "Steel", 9, 2, "y")
    p.finish()
    sump()


def sump():
    # The sump hangs below the rear half only. Its lower part is the intake housing: air comes from the
    # fuel servo in front, warms up between the oil walls and leaves through two pipes on each side.
    p = Part("Wet_sump", FIXED, "sump")
    p.block((0, -176, -139), (214, 268, 15), "Case grey", 14, 2)
    p.block((0, -124, -149), (372, 180, 9), "Case grey", 16, 1.5)
    p.block((0, -264, -149), (216, 102, 9), "Case grey", 8, 1.5)
    p.block((0, -142, -148.6), (300, 210, 1.6), "Graphite", 10, 0.3)
    # Upper oil space with one wing on each side
    p.solid(
        (0, -124, 0),
        "y",
        mirror([(-153, 176), (-162, 244), (-176, 256), (-206, 256), (-222, 240), (-236, 178)]),
        148,
        "Case grey",
        9,
    )
    p.block((0, -250, -190), (172, 98, 82), "Case grey", 24, 5)
    # Lower part
    p.block((0, -160, -259), (356, 224, 68), "Case grey", 22, 6)
    for s in (-1, 1):
        for y in (-112, -221):
            p.tube((s * 177, y, INLET_Z), "x", 35, 9, "Case grey", 40, bevel=2)
        for y in (-66, -96, -126, -156, -186):
            p.bolt((s * 176, y, -145), "z", 5, "Nickel", 1)
        for y in (-236, -270, -304):
            p.bolt((s * 99, y, -145), "z", 5, "Nickel", 1)
        for x in (112, 130):
            p.bar((s * x, -273, -286), (s * x, -273, -232), 5, "Case grey")
    for x in (-62, -31, 0, 31, 62):
        p.bar((x, -298, -226), (x, -298, -158), 4, "Case grey")
    for x, y in [(-92, -92), (80, -92), (-92, -246), (80, -246)]:
        p.tube((x, y, -298), "z", 13, 12, "Case grey", 20, bevel=2)
    # Oil screen housing and drain plug at the rear
    p.tube((60, -306, -214), "y", 21, 18, "Aluminum", 32, bevel=2)
    p.tube((60, -318, -214), "y", 10, 9, "Nickel", 6, bevel=1)
    p.tube((-25, -304, -213), "y", 12, 14, "Nickel", 24, bevel=1)
    # Flange for the fuel servo
    p.block((0, -46, INLET_Z), (108, 16, 96), "Case grey", 14, 3, "y")
    p.finish()


def governor_pad(p):
    """Square pad on the left of the nose. It faces straight to the left."""
    p.block((-98, 203, 72), (22, 76, 76), "Case grey", 16, 3, "x")


def raised_type(s, num, y):
    # Extruded lettering is converted to a mesh before export.
    font = bpy.data.curves.new(f"Casting_{num}", type="FONT")
    font.body = "LYCOMING"
    font.align_x = "CENTER"
    font.align_y = "CENTER"
    font.size = 0.0152
    font.space_character = 1.12
    font.extrude = 0.0007
    font.bevel_depth = 0.00018
    font.bevel_resolution = 1
    font.resolution_u = 4
    obj = bpy.data.objects.new(f"Cover_mark_{num}", font)
    layer(FIXED).objects.link(obj)
    obj.location = Vector((s * 423.6, y, 28)) * U
    obj.rotation_euler = Matrix(((0, 0, s), (s, 0, 0), (0, 1, 0))).to_euler()
    obj.data.materials.append(MATS["Graphite"])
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


def plate(p, x, w, h, thick, mat, inner, n, arc=None, c=(0, 0), power=7):
    """Cooling fin: a rounded rectangle, w across and h high, with a round hole. arc as in tube()."""
    a0, a1 = arc or (0, TAU)
    turn = [a0 + (a1 - a0) * i / n for i in range(n + 1 if arc else n)]
    out = []
    for a in turn:
        r = 1 / ((abs(cos(a)) * 2 / w) ** power + (abs(sin(a)) * 2 / h) ** power) ** (1 / power)
        out.append((c[0] + r * cos(a), c[1] + r * sin(a)))
    hole = [(inner * cos(a), inner * sin(a)) for a in turn]
    rows = [
        p.loop([(x + e * thick / 2, *q) for q in ring])
        for e, ring in [(-1, out), (1, out), (1, hole), (-1, hole)]
    ]
    for k, row in enumerate(rows):
        p.link(rows[k - 1], row, mat, k in (1, 3), arc is None)
    if arc:
        p.face([row[0] for row in rows], "Section orange")
        p.face([row[-1] for row in rows][::-1], "Section orange")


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
        n = 36 if arc else 64

        def ann(x, r, thick, metal, ri, e=0):
            p.tube((x, 0, 0), "x", r, thick, metal, n, inner=ri, bevel=e, arc=arc)

        ann(212, 69, 206, "Nickel", BORE / 2)
        # The neighbour on the same bank is 182 mm away, so the wide parts have flat sides.
        plate(p, 141, 178, 184, 11, "Steel", 68, n, arc)
        ann(191, 71, 100, "Nitrided steel", 68)
        for i in range(17):
            ann(156 + 5 * i, 81, 2.2, "Barrel fin", 70)
        # Head: large fins next to the barrel
        ann(277, 79, 74, "Case grey", 68)
        plate(p, 243, 178, 176, 6, "Case grey", 74, n, arc)
        for i in range(9):
            plate(p, 250 + 5.4 * i, 179, 212, 2.7, "Case grey", 74, n, arc)
        finish(p)
    p = part("Finned_head", "head")
    # Outer half: a box with vertical fins, open towards the valves
    p.tube((322, 0, 0), "x", 74, 14, "Case grey", 60, bevel=2)
    for j in range(13):
        x = 299 + j * 6
        plate(p, x, 152, 113, 2.6, "Case grey", 66 if x < 316 else 50, 48, None, (0, 3), 5)
    for d in (-1, 1):
        p.tube((344, d * OFF, 0), "x", 22, 6, "Steel", 32, inner=6, bevel=1)
        # Rocker shaft supports
        p.block((390, d * 58, ARM / 2), (34, 8, 24), "Case grey", 8, 2, "y")
        p.bolt((401, d * 62, ARM / 2), "y", 6, "Nickel", d)
        # Flanges for intake and exhaust on the lower side
        p.block((333, d * PORT, -64), (76, 58, 17), "Case grey", 15, 2)
    # Rocker box wall that carries the cover
    rows = []
    for x, k in [(371, 1), (380, 1), (380, 0.9), (371, 0.9)]:
        rows.append(p.loop([(x, u * k, 27 + (v - 27) * k) for u, v in COVER]))
    for k, row in enumerate(rows):
        p.link(rows[k - 1], row, "Case grey", False)
    p.block((375, 58, 92), (8, 22, 22), "Case grey", 8, 1.5, "x")
    for dy in (-OFF, OFF):
        p.bar((358, dy, 69), (378, dy, 66), 14, "Case grey", 24, e=1)
    finish(p)
    # Eight studs hold the cylinder on the crankcase
    for j in range(8):
        a = (j + 0.5) * TAU / 8
        group = SHELL if front and not edge_a < a < edge_b else FIXED
        fast = part("Stud_" + str(j), "barrel", group)
        cy, cz = 82 * cos(a), 84 * sin(a)
        fast.tube((141, cy, cz), "x", 4.5, 26, "Nickel", 14)
        fast.bolt((147, cy, cz), "x", 7.5, "Nickel")
        finish(fast)
    p = part("Rocker_cover", "cover")
    # Cast cover: flat flange with six screws, then a dome with rounded shoulders
    rows = []
    for x, k in [(381, 1), (391, 1), (393, 0.975), (393, 0.84), (408, 0.82), (417, 0.76)]:
        rows.append(p.loop([(x, u * k, 27 + (v - 27) * k) for u, v in COVER]))
    rows.append(p.loop([(423, u, v) for u, v in FACE]))
    p.face(rows[0][::-1], "Cover")
    for k in range(1, len(rows)):
        p.link(rows[k - 1], rows[k], "Cover", k in (5, 6))
    p.face(rows[-1], "Cover")
    p.block((380.5, 0, 27), (2, 120, 120), "Graphite", 40, 0.2, "x")
    p.block((423.6, 0, 16.5), (1.4, 86, 3), "Graphite", 1, 0.3, "x")
    for u, v in [(0, 92), (0, -41), (-61, 59), (61, 59), (-61, -11), (61, -11)]:
        p.tube((393.6, u, v), "x", 8.4, 1.6, "Nickel", 20)
        p.tube((395.4, u, v), "x", 5.6, 3, "Nickel", 20, bevel=0.8)
        p.block((397, u, v), (0.5, 9.5, 1.5), "Graphite", 0.4, 0.1, "x")
    finish(p)
    raised_type(s, num, y)
    # Pushrod shrouds above cylinders, slide off with the removable section
    p = part("Shrouds", "shrouds", SHELL if front else FIXED)
    a, b = Vector((150, 0, 100.5)), Vector((372, 0, 67))
    along = (b - a).normalized()
    for off in (-OFF, OFF):
        o = Vector((0, off, 0))
        p.bar(a + o, b + o, 10.4, "Chromium", 24, 6.8)
        for q, rad, mat, w in [
            (a + along * 14, 17, "Case grey", 26),
            (a + along * 29, 13, "Hose", 7),
            (b - along * 14, 13.5, "Hose", 8),
            (b - along * 21, 12.5, "Nickel", 4),
        ]:
            p.bar(q + o - along * w / 2, q + o + along * w / 2, rad, mat, 20, 6.6, 1)
    finish(p)


# Rocker cover seen from outside: flange with cut corners, and the flat front face. (y, z)
COVER = [(69, -14), (69, 57), (50, 82), (22, 95), (-22, 95), (-50, 82), (-69, 57), (-69, -14), (-34, -40), (34, -40)]
FACE = [(43, -8), (43, 52), (34, 66), (20, 72), (-20, 72), (-34, 66), (-43, 52), (-43, -8), (-24, -27), (24, -27)]


def intake_path(num, s):
    """Centre line of an intake pipe from the head to the sump, y relative to the cylinder."""
    y = next(c[2] for c in CYLINDERS if c[0] == num)
    start, end = -PORT * s, ENTRY[num] - y
    points = [(331, 0, -72), (331, 0, -118), (319, 0.07, -160), (299, 0.24, -190), (277, 0.5, -215)]
    points += [(253, 0.77, -238), (226, 0.94, -254), (205, 1, INLET_Z), (178, 1, INLET_Z)]
    return [(x, start + f * (end - start), z) for x, f, z in points]


def induction(num, s, y):
    # Intake port: aft of the cylinder centre on 1 and 3, forward on 2 and 4. The pipe runs down,
    # aft and inwards to the lower part of the sump.
    p = Part(f"Intake_runner_{num}", FIXED, "intake", num, s)
    path = intake_path(num, s)
    dy, sump = path[0][1], path[-1][1]
    p.hose(path, 20.5, "Chromium", 24)
    p.tube((185, sump, INLET_Z), "x", 26, 12, "Hose", 28, inner=20.6, bevel=2)
    p.block((331, dy, -77), (74, 48, 8), "Steel", 18, 1.5)
    for d in (-1, 1):
        p.bolt((331 + 28 * d, dy, -82), "z", 5, "Nickel", -1)
    p.finish((0, y, 0))
    p = Part(f"Exhaust_stub_{num}", FIXED, "exhaust", num, s)
    dy = PORT * s
    p.tube((331, dy, -110), "z", 22, 70, "Exhaust", 32, inner=19.5, bevel=0.9)
    p.tube((331, dy, -141), "z", 24, 6, "Steel", 28, inner=20, bevel=1)
    p.block((331, dy, -77), (74, 48, 8), "Steel", 18, 1.5)
    for d in (-1, 1):
        p.bolt((331 + d * 28, dy, -82), "z", 5, "Bronze", -1)
    p.finish((0, y, 0))


def accessories():
    p = Part("Rear_accessory_housing", FIXED, "accessories")
    p.solid((0, -241, 0), "y", REAR, 18, "Case grey", 3)
    p.solid((0, -250.5, 0), "y", REAR, 1.6, "Graphite")
    p.solid((0, -271, 0), "y", [(z * 0.93 + 1, x * 0.92) for z, x in REAR], 42, "Case grey", 8)
    for z, x in REAR[len(REAR) // 2 :]:
        for s in (-1, 1):
            if abs(z - 173) > 1:
                p.bolt((s * x * 0.94, -250, z * 0.96), "y", 5, "Nickel", -1)
    for s in (-1, 1):
        # Brackets for the four rubber mounts
        for hole, plate_ in [
            (126, [(158, 88), (156, 128), (146, 158), (126, 170), (104, 164), (62, 122), (80, 96)]),
            (-116, [(-60, 104), (-64, 132), (-94, 158), (-116, 170), (-136, 158), (-142, 128), (-140, 102)]),
        ]:
            poly = [(z, s * x) for z, x in plate_]
            p.solid((0, -236, 0), "y", poly[::-1] if s > 0 else poly, 11, "Case grey", 2)
            p.tube((s * 151, -236, hole), "y", 21, 15, "Aluminum", 32, inner=8, bevel=1.5)
    # Covers of the two spare drives, tachometer drive, breather and the two oil hose fittings
    for x, z, w, h in [(57, 118, 64, 62), (56, -91, 66, 66)]:
        p.block((x, -297, z), (w, 12, h), "Aluminum", 9, 2, "y")
        for a in (-1, 1):
            for b in (-1, 1):
                p.bolt((x + a * (w / 2 - 9), -303, z + b * (h / 2 - 9)), "y", 6, "Nickel", -1)
    p.tube((0, -306, 114), "y", 17, 32, "Aluminum", 32, bevel=2)
    p.tube((0, -326, 114), "y", 12, 10, "Nickel", 28, bevel=1)
    p.tube((-73, -300, 96), "y", 20, 26, "Aluminum", 32, bevel=2)
    p.tube((-73, -317, 96), "y", 12, 12, "Cobalt", 6, bevel=1)
    p.bar((-24, -288, 122), (-52, -300, 150), 15, "Case grey", 24, e=2)
    p.bar((-52, -300, 150), (-62, -304, 160), 10, "Nickel", 24, e=1)
    p.bar((26, -292, -8), (34, -318, -20), 13, "Aluminum", 24, e=2)
    p.bar((34, -318, -20), (38, -331, -26), 10, "Cobalt", 6, e=1)
    p.finish()
    for s in (-1, 1):
        # Slick magneto: round body on the housing, distributor cap offset to the outside
        p = Part("Magneto_" + ("R" if s > 0 else "L"), FIXED, "magnetos", side=s)
        p.tube((92, -298, 14), "y", 47, 14, "Aluminum", 40, bevel=2)
        for x, z in [(88, 67), (106, -38)]:
            p.block((x, -298, z), (25, 13, 26), "Aluminum", 6, 1.5, "y")
            p.bolt((x, -305, z), "y", 6.5, "Nickel", -1)
        p.tube((92, -326, 14), "y", 43, 44, "Magneto", 40, bevel=2)
        # The two circles of the housing, joined by their tangents
        outline = []
        for i in range(15):
            a = -pi / 2 + pi * i / 14
            outline.append((20 + 39 * sin(a), 134 + 39 * cos(a)))
        for i in range(11):
            a = pi / 2 + 0.25 + (pi - 0.5) * i / 10
            outline.append((14 + 41 * sin(a), 92 + 41 * cos(a)))
        p.solid((0, -355, 0), "y", outline, 18, "Aluminum", 2)
        p.solid((0, -377, 0), "y", [(20 + (z - 20) * 0.96, 114 + (x - 114) * 0.96) for z, x in outline], 28, "Magneto", 5)
        p.tube((134, -394, 20), "y", 34, 8, "Magneto", 36, bevel=2)
        for x, z in [(148, 40), (116, 34), (154, 9), (121.5, 3)]:
            p.tube((x, -402, z), "y", 8, 10, "Bronze", 16, bevel=1)
            p.tube((x, -409, z), "y", 6, 8, "Hose", 14)
        # Ground terminal of the P-lead
        p.tube((92, -344, -30), "z", 5, 14, "Brass", 6, bevel=0.8)
        p.finish()
    p = Part("Spin_on_oil_filter", FIXED, "filter")
    p.block((0, -330, 58), (58, 72, 56), "Case grey", 14, 4, "y")
    p.block((-26, -352, 74), (18, 26, 18), "Brass", 5, 1.5)
    p.tube((0, -376, 38), "y", 43, 24, "Case grey", 44, bevel=3)
    p.tube((0, -391, 38), "y", 46.5, 6, "Graphite", 48, bevel=1)
    p.wheel(
        (0, 0, 38),
        "y",
        [(-493, 21), (-480, 46), (-476, 46.5), (-394, 46.5), (-394, 6), (-493, 6)],
        "Oil filter",
        56,
    )
    p.tube((0, -470, 38), "y", 47, 7, "Cobalt", 48)
    p.tube((0, -499, 38), "y", 15, 14, "Steel", 6, bevel=1.5)
    p.finish()
    # Engine-driven diaphragm pump, lower left
    p = Part("Engine_fuel_pump", FIXED, "accessories")
    p.block((-58, -305, -76), (74, 28, 74), "Aluminum", 14, 3, "y")
    p.block((-58, -330, -76), (56, 26, 48), "Aluminum", 12, 4, "y")
    for x in (-82, -34):
        p.bolt((x, -319, -80), "y", 6, "Nickel", -1)
    at = lambda z: (-60, -360, z)
    p.wheel(
        (-60, -360, 0),
        "z",
        [(-108, 41), (-106, 27), (-84, 20), (-82, 13), (-48, 11), (-46, 8), (-46, 0.5), (-108, 0.5)],
        "Aluminum",
        36,
    )
    p.tube(at(-113), "z", 42, 11, "Aluminum", 40, bevel=2)
    p.tube(at(-119.5), "z", 41, 2, "Graphite", 40)
    p.tube(at(-139), "z", 40, 36, "Aluminum", 40, bevel=3)
    p.tube(at(-158), "z", 42, 5, "Steel", 40, bevel=1)
    for j in range(8):
        a = TAU * (j + 0.5) / 8
        p.bolt((-60 + 36 * cos(a), -360 + 36 * sin(a), -108), "z", 4.2, "Nickel", 1)
        p.bolt((-60 + 36 * cos(a), -360 + 36 * sin(a), -160), "z", 4.2, "Nickel", -1)
    for d in (-1, 1):
        p.bar((-60 + d * 34, -360, -138), (-60 + d * 58, -360, -138), 9, "Cobalt", 6, e=1)
    p.finish()
    starter_motor()
    servo()


def starter_nose(p, front="Aluminum"):
    """Nose of the starter. It is closed behind the ring gear and open towards it, so that the wheel passes
    between the flange and the front bearing. The pinion slides inside."""
    x, z = STARTER
    away = atan2(x, z)
    p.wheel((x, 0, z), "y", [(236, 38), (244, 36), (248, 34), (248, 6), (236, 6)], front, 40)
    p.wheel((x, 0, z), "y", [(247, 34), (262, 30), (274, 28), (274, 14), (247, 14)], front, 40)
    half = radians(98)
    p.wheel(
        (x, 0, z),
        "y",
        [(273, 28), (294, 22), (294, 14), (273, 14)],
        front,
        28,
        arc=(away - half, away + half),
        cut=front,
    )
    p.wheel((x, 0, z), "y", [(293.5, 20), (300, 19), (304, 14), (304, 1), (297.5, 1), (297.5, 6), (293.5, 6)], front, 40)


def starter_pinion(p, at=0):
    """Shaft and pinion in local coordinates of the starter axis. The pinion rests behind the ring gear."""
    x, z = STARTER
    small = 157.7 * 9 / 149
    beta, pitch = atan2(x, z), TAU * 157.7 / 149
    turn = beta + pi - ((-beta * 157.7) % pitch) / small + pitch / small / 2
    p.gear((0, at, 0), "y", small, 9, 12, "Brass", 5.1, turn)
    p.tube((0, at - 8, 0), "y", 8, 5, "Bronze", 28, inner=5, bevel=0.8)


def starter_motor():
    # Bottom of the nose, on the left, in front of the wide part of the crankcase.
    x, z = STARTER
    p = Part("Starter_motor", FIXED, "starter")
    p.tube((x, 180, z), "y", 37, 112, "Steel", 40, bevel=3)
    for y in (127, 232):
        p.tube((x, y, z), "y", 38, 9, "Aluminum", 40, bevel=1.5)
    starter_nose(p)
    p.tube((x, 271, z), "y", 5, 58, "Nickel", 24, bevel=1)
    p.block((x + 6, 192, z + 38), (60, 84, 14), "Aluminum", 6, 3)
    # The solenoid sits beside the motor, on the outside, as in the starter lab
    sx, sz = -46, 34
    p.tube((x + sx, 190, z + sz), "y", 18, 70, "Aluminum", 36, bevel=3)
    p.block((x + sx * 0.55, 212, z + sz * 0.55), (26, 34, 26), "Aluminum", 5, 2)
    p.tube((x + sx, 151, z + sz), "y", 16.5, 9, "Graphite", 32, bevel=1.5)
    for dz in (-8, 8):
        p.tube((x + sx, 139, z + sz + dz), "y", 4, 16, "Bronze", 12)
        p.tube((x + sx, 142, z + sz + dz), "y", 6.5, 5, "Nickel", 6, bevel=0.8)
    p.finish()
    p = Part("Starter_pinion", FIXED, "starter")
    starter_pinion(p)
    p.finish((x, 262, z))


def servo():
    """Fuel servo in front of the lower sump. Air enters from the front, the regulator is on the left."""
    p = Part("Fuel_servo", FIXED, "servo")
    z = INLET_Z
    p.block((0, -30, z), (100, 15, 92), "Aluminum", 12, 2, "y")
    p.tube((0, 26, z), "y", 45, 104, "Servo", 52, inner=37, bevel=2)
    p.block((0, 80, z), (102, 12, 102), "Servo", 10, 2, "y")
    p.tube((0, 86.6, z), "y", 42, 1.6, "Aluminum", 52, inner=37)
    # Throttle plate and venturi inside
    p.tube((0, -8, z), "y", 36.8, 4, "Brass", 48)
    p.bar((-44, -4, z), (52, -4, z), 4, "Steel")
    p.tube((0, 34, z), "y", 37.4, 30, "Aluminum", 52, inner=29, bevel=6)
    for a in (-1, 1):
        for b in (-1, 1):
            p.bolt((a * 41, 86, z + b * 41), "y", 5.5, "Nickel")
    # Regulator with its diaphragms
    p.tube((-66, 30, -271), "x", 46, 44, "Servo", 48, bevel=3)
    p.tube((-66, 30, -271), "x", 47, 3, "Graphite", 48)
    p.tube((-90, 30, -271), "x", 31, 8, "Servo", 40, bevel=2)
    p.tube((-97, 30, -271), "x", 15, 9, "Nickel", 6, bevel=1)
    for j in range(6):
        a = TAU * j / 6
        p.bolt((-88, 30 + 38 * cos(a), -271 + 38 * sin(a)), "x", 5, "Nickel", -1)
    # Mixture valve and lever at the top, fuel inlet
    p.block((-44, 40, -214), (56, 58, 22), "Servo", 8, 3)
    p.tube((-76, 52, -212), "x", 11, 12, "Nickel", 24, bevel=1)
    p.bar((-82, 52, -212), (-82, 80, -249), 5, "Steel", 10)
    p.tube((-82, 80, -249), "x", 6.5, 8, "Nickel", 16)
    p.bar((-30, 2, -224), (-52, -22, -224), 8, "Cobalt", 6, e=1)  # from the pump
    p.bar((-44, 52, -206), (-44, 64, -199), 8, "Cobalt", 6, e=1)  # to the flow divider
    # Throttle lever on the right
    p.tube((54, -4, z), "x", 9, 10, "Nickel", 24, bevel=1)
    p.bar((58, -4, z), (58, -30, z - 30), 5, "Steel", 10)
    p.tube((58, -30, z - 30), "x", 6.5, 8, "Nickel", 16)
    p.tube((0, 26, -307), "z", 11, 12, "Nickel", 6, bevel=1)
    p.finish()


def plumbing():
    p = Part("Fuel_flow_divider", SHELL, "fuel")
    p.block((0, -61, 166), (66, 62, 9), "Aluminum", 8, 1)
    for z, r, t, m in [(180, 30, 20, "Aluminum"), (193, 31, 5, "Graphite"), (199, 31, 7, "Aluminum")]:
        p.tube((0, -61, z), "z", r, t, m, 36, bevel=1)
    p.tube((0, -61, 205), "z", 12, 6, "Aluminum", 24, bevel=1.5)
    for j in range(6):
        p.bolt((25 * sin(j * TAU / 6), -61 + 25 * cos(j * TAU / 6), 202), "z", 3.7, "Nickel")
    # Metered fuel comes up from the servo, between the cylinders on the left
    p.bar((-12, -36, 178), (-18, -14, 178), 8, "Cobalt", 6, e=1)
    p.hose(
        [(-18, -14, 178), (-60, 0, 172), (-130, -40, 158), (-196, -60, 120), (-200, -60, 0)]
        + [(-196, -60, -100), (-150, -20, -150), (-90, 30, -190), (-44, 62, -200)],
        6,
        "Hose",
    )
    p.finish()
    for num, s, y, fire in CYLINDERS:
        p = Part(f"Injector_line_{num}", SHELL, "fuel", num, s)
        dy = 13 if num <= 2 else -13
        p.tube((38, -61 + dy, 183), "x", 7, 18, "Bronze", 6, bevel=1)
        # The nozzle screws in at the intake port. The line lies on the pushrod tubes, then passes
        # down the outside of the head on that side.
        q = -s
        p.hose(
            [
                (47, -61 + dy, 183),
                (86, -61 + dy * 1.6, 176),
                (150, y + 8 * q, 142),
                (250, y + 6 * q, 118),
                (330, y + 34 * q, 98),
                (362, y + 72 * q, 62),
                (360, y + 82 * q, 10),
                (362, y + 76 * q, -34),
                (368, y + 66 * q, -46),
            ],
            2.7,
            "Steel",
            10,
            6,
        )
        p.bar((372, y + 62 * q, -50), (350, y + 48 * q, -66), 7, "Brass", 6, e=1)
        p.finish()
        # Upper and lower plugs, with the leads bundled as in the DA40 drawings
        for d in (1, -1):
            group = SHELL if d > 0 and num <= 2 else FIXED
            p = Part(f"Plug_{num}_" + ("top" if d > 0 else "bottom"), group, "ignition", num, s)
            plug(p, y, d)
            p.hose(lead(num, s, y, d), 4.6, "Hose", 10)
            p.finish()
    p = Part("Oil_filler", FIXED, "sump")
    a, b = Vector((134, -268, -58)), Vector((278, -288, 146))
    up = (b - a).normalized()
    p.bar(a - up * 6, a + up * 62, 17, "Case grey", 24, e=3)
    p.bar(a + up * 60, b, 13, "Chromium", 24)
    p.bar(b - up * 4, b + up * 18, 19, "Nickel", 6, e=2)
    p.bar(b + up * 18, b + up * 29, 23, "Amber", 24, e=2)
    p.bar(b + up * 29, b + up * 40, 9, "Amber", 8, e=2)
    p.finish()


def plug(p, y, d, lead="Hose"):
    """One spark plug at local y, d = 1 for the upper and -1 for the lower one."""
    a = Vector((PLUG[0][0], y, d * PLUG[0][1]))
    b = Vector((PLUG[1][0], y, d * PLUG[1][1]))
    u = (b - a).normalized()
    for t0, t1, r, mat, n in [
        (0, 14, 9, "Steel", 20),
        (12, 25, 13, "Nickel", 6),
        (25, 40, 9.5, "Steel", 20),
        (40, 52, 11.5, "Nickel", 6),
        (52, 66, 8, lead, 16),
    ]:
        p.bar(a + u * t0, a + u * t1, r, mat, n, e=1)


# Way of each ignition lead from the plug to the magneto: cylinder and 1 for the upper, -1 for the lower plug.
# Local x is positive on the side of the cylinder. Every lead has its own lane, clear of the others, the oil
# filler and the engine mount. compartment/installation.js draws the current along the same line: change both together.
LEADS = {
    (1, 1): [
        (364, 87, 124), (350, 70, 136), (322, -20, 146), (300, -120, 148), (262, -188, 142),
        (230, -246, 128), (209, -288, 106), (217, -332, 87), (214, -372, 74), (182, -420, 62),
        (156, -438, 50), (148, -430, 41), (148, -412, 40),
    ],
    (3, 1): [
        (364, -95, 124), (350, -110, 132), (312, -150, 131), (262, -188, 131), (230, -246, 117),
        (209, -288, 95), (217, -332, 75), (214, -372, 62), (188, -434, 50), (150, -458, 50),
        (126, -452, 42), (116, -434, 35), (116, -412, 34),
    ],
    (1, -1): [
        (364, 74, -120), (384, 36, -100), (393, 9, -40), (393, 9, 50), (396, 9, 98), (396, -20, 124),
        (395, -150, 124), (370, -203, 119), (290, -215, 113), (229, -250, 103), (207, -287, 83),
        (216, -332, 63), (213, -372, 50), (172, -441, 20), (118, -466, 3), (60, -474, -12), (0, -476, -18),
        (-62, -472, -16), (-132, -452, -8), (-154, -436, 6), (-154, -412, 9),
    ],
    (3, -1): [
        (364, -72, -120), (384, -34, -100), (393, -7, -40), (393, -7, 50), (396, -7, 96), (396, -32, 113),
        (395, -150, 113), (370, -203, 108), (290, -215, 102), (228, -250, 90), (203.5, -285, 72),
        (215, -332, 51), (212, -372, 38), (172, -438, 10), (118, -464, -9), (60, -474, -22), (0, -476, -28),
        (-62, -471, -29), (-104, -455, -20), (-121.5, -436, 0), (-121.5, -412, 3),
    ],
    (2, 1): [
        (364, 26, 124), (384, 20, 134), (402, 4, 140), (402, -212, 140), (370, -266, 134), (290, -280, 128),
        (254, -318, 108), (241, -350, 85), (218, -378, 73), (182, -420, 62), (156, -438, 50),
        (148, -430, 41), (148, -412, 40),
    ],
    (4, 1): [
        (364, -156, 124), (384, -162, 134), (394, -178, 130), (395, -212, 129), (368, -264, 122),
        (290, -279, 116), (254, -318, 96), (238, -350, 73), (216, -378, 61), (188, -434, 50),
        (150, -458, 50), (126, -452, 42), (116, -434, 35), (116, -412, 34),
    ],
    (2, -1): [
        (364, 13, -120), (384, -25, -100), (393, -52, -40), (393, -52, 50), (396, -52, 98),
        (396, -84, 118.5), (395, -212, 118.5), (370, -264, 110), (290, -278, 104), (254, -318, 84),
        (237, -350, 60), (215, -378, 48), (192, -434, 14), (160, -452, -24), (110, -462, -40),
        (62, -470, -44), (0, -478, -40), (-62, -470, -36), (-132, -452, -14), (-154, -436, 4),
        (-154, -412, 9),
    ],
    (4, -1): [
        (364, -133, -120), (384, -95, -100), (393, -68, -40), (393, -68, 50), (396, -68, 96),
        (396, -92, 108), (395, -212, 108), (370, -264, 98), (290, -278, 92), (254, -318, 72),
        (236, -350, 47), (214, -378, 35), (188, -428, -4), (158, -448, -36), (110, -460, -51),
        (62, -471, -55), (0, -478, -50), (-62, -468, -48), (-104, -448, -30), (-121.5, -434, -4),
        (-121.5, -412, 3),
    ],
}


def lead(num, s, y, d):
    """Ignition lead in local x, from plug to magneto. Left magneto: top plugs of 2 and 4, bottom plugs of 1
    and 3. Right magneto: the others. In the aircraft the upper leads of 1 and 3 pass the rear baffle, those of
    2 and 4 the left one. The lower leads come up between the rocker covers and stay outside the baffle."""
    return [(352, y, 109 * d)] + LEADS[num, d]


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
    # On its pad at the left of the nose, axis across the aircraft (DA40 maintenance manual drawings).
    # Shape simplified.
    p = Part("Propeller_governor", FIXED, "governor")
    base = Vector((-111, 203, 72))
    n, side, up = Vector((-1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    at = lambda h: base + n * h
    p.block(at(4), (9, 66, 66), "Aluminum", 11, 1, "x")
    for i in (-1, 1):
        for j in (-1, 1):
            p.bolt(at(9) + side * 27 * i + up * 27 * j, "x", 5.5, "Nickel", -1)
    for h, r, length, mat in [
        (32, 24, 46, "Aluminum"),
        (56, 32, 5, "Steel"),
        (66, 27, 16, "Aluminum"),
        (80, 33, 14, "Aluminum"),
        (90, 25, 8, "Aluminum"),
    ]:
        p.tube(at(h), n, r, length, mat, 36, bevel=min(5, length * 0.4))
    # Control arm on the head. The RPM cable comes from behind, over the baffle.
    pivot, tip = at(99) + up * 6, at(99) + up * 40 + side * -14
    p.tube(at(96) + up * 6, n, 8, 10, "Nickel", 16, bevel=1)
    p.bar(pivot, tip, 4.5, "Brass", 12)
    p.bolt(pivot + n * 3, "x", 5, "Nickel", -1)
    p.tube(tip, n, 6.5, 9, "Brass", 16, bevel=1)
    end = tip + n * 6
    p.bar(end + side * 4, end - side * 16, 4.5, "Nickel", 12)
    p.hose([end - side * 14, end - side * 29 + up * 12 - n * 12, end - side * 49 + up * 28 - n * 30], 3.2, "Hose", 10)
    # Oil line to the front main bearing
    p.hose(
        [(-128, 234, 60), (-126, 240, 46), (-117, 241, 30), (-105, 237, 18), (-92, 230, 12)], 3.6, "Steel", 10, 7
    )
    p.finish()
    # The cutaway removes the crankcase top. This piece of the wall stays to carry the governor.
    p = Part("Front_wall_section", CUT, "case")
    governor_pad(p)
    p.block((-92, 203, -6), (14, 76, 128), "Case grey", 5, 2)
    p.block((-92, 162.5, -6), (14, 3, 126), "Section orange", 1, 0.4)
    p.finish()


def alternator():
    c = lambda y, x=0, z=0: (ALT_X + x, y, ALT_Z + z)
    p = Part("Alternator", FIXED, "alternator")
    for y, r, length, mat in [
        (110, 36, 14, "Graphite"),
        (126, 50, 22, "Aluminum"),
        (148, 61, 26, "Aluminum"),
        (174, 57, 32, "Forged steel"),
        (200, 61, 24, "Aluminum"),
        (214, 20, 6, "Steel"),
    ]:
        p.tube(c(y), "y", r, length, mat, 48, bevel=3)
    p.tube(c(236), "y", 9, 44, "Nickel", 20)
    # Cooling slots round the housing and in the front frame
    for j in range(20):
        a = TAU * j / 20
        x, z = sin(a), cos(a)
        p.bar(c(140, 60.4 * x, 60.4 * z), c(156, 60.4 * x, 60.4 * z), 2.9, "Graphite", 8)
        p.bar(c(212.2, 30 * x, 30 * z), c(212.2, 52 * x, 52 * z), 3.4, "Graphite", 8)
    # Output terminals at the back
    for x in (-16, 16):
        p.tube(c(98, x, 14), "y", 6, 12, "Brass", 6, bevel=1)
    # Pivot ears towards the crankcase pad and the tension arm at the outer side
    for y in (148, 200):
        p.tube(c(y, -34, 60), "y", 12, 12, "Aluminum", 24, inner=5, bevel=1)
        p.bolt(c(y + (6 if y > 170 else -6), -34, 60), "y", 6, "Nickel", 1 if y > 170 else -1)
    p.tube(c(174, -34, 60), "y", 5, 70, "Steel", 16)
    p.block(c(174, -40, 78), (30, 40, 26), "Case grey", 5, 2)
    p.tube(c(200, 72, 34), "y", 12, 12, "Aluminum", 24, inner=4, bevel=1)
    p.bar(c(200, 50, 30), c(200, 72, 34), 7, "Aluminum", 12)
    p.bar((96, 208, -88), c(209, 72, 36), 5, "Steel", 12)
    p.bolt(c(212, 72, 34), "y", 6, "Nickel")
    p.finish()
    # Fan and pulley turn together
    p = Part("Alternator_pulley", FIXED, "alternator")
    p.tube((0, 236, 0), "y", 25, 36, "Nickel", 40, bevel=1)
    p.tube((0, 218, 0), "y", 70, 2.4, "Nickel", 56, inner=15)
    for j in range(12):
        a = TAU * j / 12
        u, v = Vector((sin(a), 0, cos(a))), Vector((cos(a), 0, -sin(a)))
        p.bar(u * 30 + Vector((0, 224, 0)), u * 66 + v * 13 + Vector((0, 224, 0)), 5, "Nickel", 8)
    v_pulley(p, (0, BELT_Y, 0), ALT_R, 9, 8, "Chromium")
    # Front face: hub, a recess and the nut
    p.tube((0, 268.6, 0), "y", 31, 1.2, "Forged steel", 48, inner=17)
    p.tube((0, 269.4, 0), "y", 15, 3, "Nickel", 32, bevel=1)
    p.tube((0, 272, 0), "y", 12, 7, "Brass", 6, bevel=1)
    p.tube((0, 277, 0), "y", 7, 4, "Steel", 16)
    # A mark that shows the rotation
    p.tube((0, 269.3, 25), "y", 5, 1.6, "Brass", 16)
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
