"""Educational ignition assemblies. Local dimensions are in mm."""

from common import *
from exterior import casing, accessories, head, induction
from motion import CYLINDERS

ENG = "41  Engine and leads"
MAG = "42  Magneto section"
SW = "43  Grounding switch"
FIRE = "44  Combustion chamber"
CAM = "45  Lighting"
ORIGINS = {MAG: (0, -1120, 0), SW: (-1130, 0, 0), FIRE: (1130, 0, 0)}
NAMES = {MAG: "Mag_section", SW: "Switch_section", FIRE: "Bore_section"}
DRIVEN = []
ZERO = (0, 0, 0)
ORDER = [1, 3, 2, 4]
SIDES = [("L", -1, "Blue"), ("R", 1, "Gold")]


def setup():
    FINISH.update(
        {
            "Body": ("384e66", 0.46, 0.34),
            "Rim": ("a8bfcc", 0.68, 0.25),
            "Panel": ("162637", 0.24, 0.35),
            "Wire": ("ad4618", 0.65, 0.28),
            "Copper": ("e98238", 0.62, 0.28),
            "Bone": ("e5e9de", 0.17, 0.27),
            "Blue": ("0b9cff", 0.18, 0.29),
            "Gold": ("ff891a", 0.2, 0.27),
            "North": ("e1423c", 0.3, 0.28),
            "South": ("116dc6", 0.32, 0.31),
            "LiveL": ("5cdeff", 0.15, 0.27),
            "LiveR": ("ffb533", 0.13, 0.26),
            "Arc": ("ddfbff", 0.06, 0.12),
            "Fire": ("ff8227", 0.17, 0.31),
            "Return": ("68e7bc", 0.29, 0.27),
        }
    )
    palette()
    for k, v in [
        ("Arc", 3.5),
        ("LiveL", 1.15),
        ("LiveR", 1.1),
        ("Fire", 0.48),
        ("Return", 0.4),
        ("Blue", 0.15),
        ("Gold", 0.16),
    ]:
        n = MATS[k].node_tree.nodes["Principled BSDF"]
        n.inputs["Emission Color"].default_value = MATS[k].diffuse_color
        n.inputs["Emission Strength"].default_value = v


def make(p, loc=ZERO, drive="", side="", index=0):
    ob = p.finish(loc)
    if side:
        ob["bank"] = side
    if drive:
        ob["drive"] = drive
        ob["index"] = index
        DRIVEN.append(ob)
    return ob


def word(name, txt, group, role, x, y, z, size, ma="Bone"):
    return label(
        name,
        txt,
        group,
        role,
        (x - len(txt) * size * 0.29, y, z - size * 0.36),
        Quaternion(X, pi / 2),
        size,
        ma,
        0.65,
    )


def ring(p, x, y, z, r, w, h, ma):
    p.tube((x, y, z), "y", r, h, ma, 56, inner=r - w, bevel=min(1.6, w * 0.28))


def screw_ring(p, x, y, z, r, n=8):
    for a in samples(0, TAU, n)[:-1]:
        p.bolt((x + r * cos(a), y, z + r * sin(a)), "y", 5.4, "Nickel", -1)


def engine():
    casing()
    for num, s, y, _ in CYLINDERS:
        head(num, s, y)
        induction(num, s, y)
    accessories()
    for ob in list(bpy.context.scene.objects):
        if ob.get("layer") == CUT or ob.name.startswith(("Magneto_", "Exhaust_stub", "Fuel_servo")):
            bpy.data.objects.remove(ob, do_unlink=True)
            continue
        for c in list(ob.users_collection):
            c.objects.unlink(ob)
        layer(ENG).objects.link(ob)
        ob["layer"] = ENG
        ob["role"] = "engine"
    for c in list(bpy.data.collections):
        if not c.objects:
            bpy.data.collections.remove(c)
    for side, d, ma in SIDES:
        p = Part("Slick_" + side, ENG, "mag" + side)
        for y, r, h, mat in [
            (-312, 71, 38, "Rim"),
            (-361, 61, 71, "Graphite"),
            (-379, 63, 21, ma),
            (-409, 68, 17, "Nickel"),
            (-429, 59, 28, "Body"),
            (-448, 55, 12, "Graphite"),
        ]:
            p.tube((d * 83, y, 71), "y", r, h, mat, 40, bevel=3)
        screw_ring(p, d * 83, -448, 71, 53, 6)
        make(p, side=side)
        for num, s, y, _ in CYLINDERS:
            upper = s == d
            h = 1 if upper else -1
            j = 1 if num <= 2 else -1
            start = (d * 83 + j * 23, -453, 71 + h * 22)
            p = Part("Harness_" + side + str(num), ENG, "lead" + side)
            p.tube(start, "y", 13, 29, "Brass", 6, bevel=1)
            # Route each harness to two top and two bottom plugs.
            route = [start, (start[0], -495, start[2]), (d * 118, -493, 85 + 107 * h)]
            if upper:
                route += [
                    (s * (156 + 30 * j), -338, 184 + 20 * j),
                    (s * (168 + 30 * j), y - 84, 191),
                    (s * 265, y, 178),
                    (s * 282, y, 142),
                ]
            else:
                route += [
                    (d * 95, -461, -159 - 28 * j),
                    (s * 156, -401, -207 - 18 * j),
                    (s * (210 + 21 * j), -281, -191),
                    (s * 245, y - 52, -178),
                    (s * 282, y, -142),
                ]
            p.hose(route, 8.4, ma, 12, 7)
            for z, r, t, m in [
                (86, 16, 21, "Steel"),
                (105, 14, 17, "Nickel"),
                (124, 11, 23, "Ceramic"),
                (139, 14, 12, ma),
            ]:
                p.tube((282 * s, y, z * h), "z", r, t, m, 6 if m == "Nickel" else 18, bevel=1)
            make(p, side=side)
            p = Part("Flash_" + side + str(num), ENG, "spark")
            p.tube(ZERO, "z", 22, 18, "Live" + side, 24, inner=11, bevel=2)
            ball(p, (0, 0, 0), (14, 14, 19), "Arc")
            make(p, (s * 282, y, h * 139), "flash", side, num)


def internal():
    # Single magneto, opened into one plane. The pinion and distributor gear share a pitch.
    p = Part("Housing", MAG, "housing")
    p.block((0, 65, 0), (840, 32, 412), "Body", 82, 6, "y")
    p.block((0, 45, 0), (812, 19, 387), "Panel", 72, 5, "y")
    for x in [-371, 371]:
        for z in [-162, 162]:
            p.bolt((x, 39, z), "y", 10, "Nickel", -1)
    for z in [-200, 200]:
        p.block((0, 47, z), (616, 15, 10), "Rim", 5)
    make(p)
    p = Part("Laminated_core", MAG, "core")
    for s in [-1, 1]:
        p.block((-246 + s * 107, 4, 58), (35, 58, 163), "Steel", 10, 2, "y")
        p.block((-246 + s * 96, 1, -37), (45, 70, 82), "Rim", 9, 2, "y")
        for j in range(-3, 4):
            p.block((-246 + s * 107, -27, 51 + j * 18), (34, 4, 3), "Rim", 1)
    p.block((-246, 0, 129), (252, 55, 34), "Nickel", 6)
    make(p)
    p = Part("Windings", MAG, "coil")
    for j in [-1, 1]:
        p.tube((-246 + 82 * j, 0, 129), "x", 54, 10, "Graphite", 38, bevel=3)
    for j in range(39):
        x = -322 + j * 4
        p.tube(
            (x, 0, 129),
            "x",
            44 if j >= 13 else 34,
            3.75,
            "Copper" if j >= 13 else "Wire",
            32,
            inner=24,
            bevel=0.7,
        )
    p.tube((-161, 0, 129), "x", 19, 35, "Brass", 8)
    p.hose(
        [
            (-151, 0, 129),
            (-124, 0, 129),
            (-115, -6, 156),
            (-90, 0, 170),
            (107, 0, 170),
            (181, 0, 160),
            (213, 0, 130),
            (213, 42, 100),
            (206, 46, -38),
            (206, 26, -38),
        ],
        6,
        "Gold",
    )
    make(p)
    p = Part("Rotating_magnet", MAG, "rotor")
    p.tube(ZERO, "y", 70, 55, "Steel", 56, bevel=4)
    for s, m in [(-1, "South"), (1, "North")]:
        p.block((s * 32, -29, 0), (62, 18, 73), m, 9, 3, "y")
        p.tube((s * 48, -39, 0), "y", 8, 4, "Bone", 18)
    p.tube((0, -42, 0), "y", 21, 20, "Nickel", 20, inner=8, bevel=2)
    make(p, (-246, 1, -36), "rotor")
    p = Part("Cam_pinion", MAG, "cam")
    p.gear((0, 14, 0), "y", 66, 18, 24, "Bronze", 14)
    p.tube((0, -3, 0), "y", 53, 18, "Steel", 42, bevel=3)
    p.solid(
        (0, -21, 0),
        "y",
        [(42 * cos(a), 31 * sin(a)) for a in samples(0, TAU, 40)[:-1]],
        19,
        "Nickel",
        2,
        True,
    )
    p.tube((0, -36, 0), "y", 14, 15, "Graphite", 8, bevel=1)
    make(p, (8, 0, -38), "rotor")
    p = Part("Moving_contact", MAG, "points")
    p.block((75, 0, 0), (164, 15, 12), "Rim", 5, 2, "y")
    p.block((83, 0, -13), (15, 16, 20), "Graphite", 5, 2, "y")
    p.tube((143, 0, -9), "z", 10, 8, "Brass", 24, bevel=1)
    p.bolt((0, -8, 0), "y", 10, "Bronze", -1)
    make(p, (-75, -21, 20), "points")
    p = Part("Stationary_contact", MAG, "points")
    p.block((91, -6, 31), (15, 10, 92), "Steel", 5)
    p.block((79, -16, -10), (45, 30, 13), "Nickel", 4)
    p.tube((68, -21, 1.5), "z", 10, 11, "Brass", 24)
    p.hose([(-179, -19, 107), (-138, -21, 97), (-118, -21, 28), (-75, -21, 20)], 4, "Copper")
    p.hose([(-74, -20, 23), (-61, -22, 69), (-43, -22, 97)], 4, "Copper")
    make(p)
    p = Part("Capacitor", MAG, "capacitor")
    for x, r, h, m in [
        (-44, 15, 24, "Brass"),
        (-29, 28, 9, "Graphite"),
        (16, 30, 85, "Aluminum"),
        (51, 33, 9, "Steel"),
    ]:
        p.tube((x, -15, 102), "x", r, h, m, 30, bevel=2)
    make(p)
    p = Part("Distributor_gear", MAG, "dist")
    p.gear((0, 14, 0), "y", 132, 36, 22, "Rim", 86, pi / 36)
    for a in samples(0, TAU, 6)[:-1]:
        p.bar(ZERO, (94 * cos(a), 0, 94 * sin(a)), 9, "Steel")
    p.tube((0, 0, 0), "y", 93, 19, "Body", 48, bevel=2)
    ring(p, 0, -10, 0, 91, 5, 5, "Bronze")
    p.block((0, -25, 43), (21, 20, 105), "Graphite", 8, 2, "y")
    p.block((0, -38, 59), (13, 7, 80), "Brass", 4, 1, "y")
    p.tube((0, -37, 0), "y", 21, 22, "Copper", 32, bevel=2)
    p.bolt((0, -50, 0), "y", 9, "Nickel", -1)
    make(p, (206, 0, -38), "dist")
    for j, num in enumerate(ORDER):
        a = j * pi / 2
        x = 206 + sin(a) * 111
        z = -38 + cos(a) * 111
        p = Part("Terminal_" + str(num), MAG, "term")
        p.tube((x, -38, z), "y", 17, 25, "Graphite", 24, bevel=2)
        p.tube((x, -55, z), "y", 13, 12, "Bronze", 16, bevel=1)
        make(p)
        word("Post_" + str(num), str(num), MAG, "term", x, -63, z, 19)
        p = Part("Output_" + str(num), MAG, "spark")
        ring(p, 0, 0, 0, 22, 5, 6, "Arc")
        make(p, (x, -59, z), "post", "", num)
    p = Part("P_terminal", MAG, "plead")
    p.hose(
        [(-73, -18, 20), (-96, -18, -13), (-96, -18, -102), (-72, -18, -147), (-48, -18, -149)], 5, "Blue"
    )
    p.tube((-45, -21, -149), "y", 15, 45, "Brass", 6)
    make(p)
    word("P_mark", "P", MAG, "plead", -45, -46, -149, 18, "Panel")


def switch():
    p = Part("Key_bezel", SW, "key")
    for r, y, t, m in [
        (122, 4, 37, "Body"),
        (116, -18, 14, "Nickel"),
        (107, -28, 10, "Panel"),
        (61, -35, 13, "Steel"),
        (52, -42, 8, "Graphite"),
    ]:
        p.tube((0, y, 73), "y", r, t, m, 64, bevel=3)
    for i, (labeltext, a) in enumerate([("R", -58), ("L", 0), ("BOTH", 58)]):
        v = radians(a)
        word("Position_" + labeltext, labeltext, SW, "key", 87 * sin(v), -35, 73 + 87 * cos(v), 17)
        p.tube((69 * sin(v), -34, 73 + 69 * cos(v)), "y", 3, 3, "Bone", 14)
    p.bolt((0, -42, -11), "y", 9, "Rim", -1)
    make(p)
    p = Part("Key_pointer", SW, "key")
    p.tube(ZERO, "y", 39, 33, "Nickel", 44, bevel=4)
    p.block((0, -23, 5), (22, 23, 82), "Graphite", 8, 2, "y")
    p.block((0, -35, 24), (6, 4, 36), "Bone", 2)
    p.solid((0, -37, 50), "y", [(-11, -11), (13, 0), (-11, 11)], 5, "Return")
    make(p, (0, -56, 73), "key")
    for side, d, ma in SIDES:
        x = d * 304
        p = Part(side + "_magneto", SW, "mag" + side)
        for r, y, t, m in [
            (95, 38, 25, "Steel"),
            (88, 5, 56, "Body"),
            (86, -25, 12, ma),
            (78, -32, 9, "Panel"),
        ]:
            p.tube((x, y, 68), "y", r, t, m, 56, bevel=4)
        screw_ring(p, x, -39, 68, 70)
        for i in [-1, 1]:
            p.block((x + 51 * i, -42, 68), (16, 19, 61), "Nickel", 6, 2, "y")
        p.tube((x, -2, -32), "z", 14, 36, "Brass", 6)
        make(p, side=side)
        p = Part("Rotor_" + side, SW, "rotor")
        for i, m in [(-1, "South"), (1, "North")]:
            p.block((22 * i, 0, 0), (43, 24, 44), m, 6, 2, "y")
        p.tube((0, -14, 0), "y", 14, 10, "Nickel", 20, bevel=2)
        make(p, (x, -49, 68), "rotor")
        p = Part("P_lead_" + side, SW, "ground" + side)
        p.hose(
            [(x, 0, -46), (x, 0, -76), (x - d * 23, 0, -99), (d * 204, 0, -99), (d * 149, 0, -99)],
            7,
            ma,
            18,
        )
        for xx in [149, 249]:
            p.tube((d * xx, 0, -99), "x", 10, 26, "Rim", 6, bevel=1)
        p.tube((149 * d, -3, -99), "y", 14, 27, "Bronze", 24)
        p.tube((53 * d, -3, -99), "y", 13, 27, "Brass", 24)
        p.bar((53 * d, 0, -99), (53 * d, 0, -154), 5, "Rim")
        for k in range(3):
            p.block((53 * d, 0, -157 - k * 13), (61 - 18 * k, 11, 6), "Rim", 2)
        make(p)
        p = Part("Contact_" + side, SW, "ground" + side)
        p.block((-d * 48, 0, 0), (107, 16, 12), "Copper", 5, 2, "y")
        for xx in [0, -96 * d]:
            p.bolt((xx, -8, 0), "y", 8, "Nickel", -1)
        make(p, (149 * d, -26, -99), "contact", side)
        p = Part("Powered_" + side, SW, "mag" + side)
        ring(p, 0, 0, 0, 96, 6, 7, "Live" + side)
        make(p, (x, -31, 68), "enabled", side)
        p = Part("Ground_path_" + side, SW, "ground" + side)
        p.bar((0, 0, 0), (-96 * d, 0, 0), 3, "Return")
        for k in range(3):
            p.block((-96 * d, 0, -58 - k * 13), (61 - 18 * k, 6, 6), "Return", 2)
        make(p, (149 * d, -39, -99), "grounded", side)
        word(side + "_designation", side, SW, "mag" + side, x, -39, 196, 29, "Live" + side)


def chamber():
    # End view down the bore. Each band is clipped to the circular chamber with a narrow leading edge.
    p = Part("Cylinder_head", FIRE, "chamber")
    p.tube((0, 27, 0), "y", 217, 51, "Body", 96, bevel=5)
    for r, w, y, m in [
        (202, 30, 1, "Nickel"),
        (181, 10, -12, "Graphite"),
        (169, 9, -14, "Copper"),
        (160, 6, -12, "Forged steel"),
    ]:
        ring(p, 0, y, 0, r, w, 19, m)
    p.tube((0, 0, 0), "y", 156, 12, "Panel", 96, bevel=4)
    for r in [148, 116, 80, 42]:
        ring(p, 0, -7, 0, r, 1.5, 3, "Steel")
    screw_ring(p, 0, -11, 0, 191, 12)
    make(p)
    for side, d, ma in SIDES:
        p = Part("Spark_plug_" + side, FIRE, "plug" + side)
        for x, r, h, m in [
            (141, 4, 23, "Nickel"),
            (158, 11, 24, "Ceramic"),
            (189, 24, 49, "Steel"),
            (217, 30, 10, "Rim"),
            (238, 36, 34, "Nickel"),
            (290, 22, 77, "Ceramic"),
            (335, 26, 21, "Bronze"),
            (367, 19, 45, ma),
        ]:
            p.tube((d * x, -31, 0), "x", r, h, m, 6 if x == 238 else 28, bevel=2)
        for x in range(263, 321, 10):
            p.tube((d * x, -31, 0), "x", 26, 5, "Bone", 28, bevel=1)
        for x in range(166, 209, 6):
            p.tube((d * x, -31, 0), "x", 26, 3, "Rim", 24, bevel=0.8)
        p.hose(
            [(165 * d, -31, 20), (137 * d, -31, 20), (120 * d, -31, 16), (120 * d, -31, 0)], 4, "Nickel", 12
        )
        make(p, side=side)
        p = Part("Plug_arc_" + side, FIRE, "spark")
        p.hose([(0, 0, 0), (4 * d, 0, 3), (7 * d, 0, -3), (12 * d, 0, 1)], 2.6, "Arc", 9, 2)
        ball(p, (6 * d, 0, 0), (6, 3, 6), "Arc")
        make(p, (119 * d, -36, 0), "arc", side)
        p = Part("Collar_" + side, FIRE, "plug" + side)
        p.tube(ZERO, "x", 28, 9, "Live" + side, 28, inner=16, bevel=1)
        make(p, (324 * d, -31, 0), "enabled", side)
        # Circular wavefronts spreading across a projected charge.
        for k in range(16):
            bands = [
                Part("Front_" + side + "_" + str(k) + suffix, FIRE, "burn") for suffix in ("_Near", "_Far")
            ]
            for j in range(64):

                def at(i, r):
                    a = TAU * i / 64
                    return Vector((d * (125 - r * cos(a)), 0, r * sin(a)))

                poly = [
                    at(j, k * 18 + 0.01),
                    at(j, (k + 1) * 18),
                    at(j + 1, (k + 1) * 18),
                    at(j + 1, k * 18 + 0.01),
                ]
                # Clip the wavefront tiles against the bore wall.
                clipped = []
                for a, b in zip(poly, poly[1:] + poly[:1]):
                    if a.length < 154:
                        clipped.append(a)
                    if (a.length < 154) != (b.length < 154):
                        lo, hi = (a, b) if a.length < 154 else (b, a)
                        for _ in range(9):
                            m = (lo + hi) * 0.5
                            if m.length < 154:
                                lo = m
                            else:
                                hi = m
                        clipped.append(lo)
                # When both plugs fire, the two fronts meet and stop at the median plane.
                for p, sign in zip(bands, (d, -d)):
                    half = []
                    for a, b in zip(clipped, clipped[1:] + clipped[:1]):
                        if sign * a.x >= 0:
                            half.append(a)
                        if a.x * b.x < 0:
                            half.append(a.lerp(b, -a.x / (b.x - a.x)))
                    if len(half) >= 3:
                        indices = p.loop(half)
                        p.face(indices if d < 0 else indices[::-1], "Fire")
            for p, kind in zip(bands, ("wave", "far")):
                if p.verts:
                    make(p, (0, -10, 0), kind, side, k)
