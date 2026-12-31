"""Induction and alternate air. Drawing units are millimetres, and spacing is exploded for teaching."""

from common import *
from motion import CYLINDERS
from mechanism import shaft, camshaft, piston, conrod, timing_train
from exterior import ENTRY, INLET_Z, head, intake_path


INLET = "61  Filter and inlet"
VALVE = "62  Alternate air valve"
SERVO = "63  Air metering"
ENG = "64  Intake runners"
PORT = "65  Cylinder section"
CAM = "66  Studio"
ORIGINS = {ENG: (0, -1430, 0), PORT: (0, 1430, 0)}
NAMES = {ENG: "Engine_mount", PORT: "Cylinder_mount"}
HALF = (-pi / 2, pi / 2)
part = Part
PATHS = {}
DRIVEN = []
ZERO = (0, 0, 0)


def setup():
    FINISH.update(
        {
            "Body": ("344a61", 0.46, 0.36),
            "Rim": ("a7bac7", 0.55, 0.28),
            "Panel": ("142532", 0.3, 0.36),
            "Seal": ("181f2a", 0.2, 0.42),
            "Edge": ("e7ddd2", 0.47, 0.28),
            "Copper": ("d67636", 0.60, 0.29),
            "Blue dot": ("45d6ff", 0.06, 0.23),
            "Hot dot": ("ff981d", 0.06, 0.23),
            "Mint dot": ("56ffca", 0.06, 0.23),
            "Mist": ("ffd661", 0.12, 0.27),
            "Smoke": ("ed7061", 0.16, 0.33),
            "Gunmetal": ("435b73", 0.5, 0.35),
            "Cut": ("f9dcc3", 0.44, 0.28),
            "Intake": ("166690", 0.31, 0.35),
            "Paper": ("eab974", 0.15, 0.51),
            "Flash": ("ee8b1c", 0.32, 0.35),
            "Ice": ("c2e8fa", 0.13, 0.32),
            "Sleeve": ("cc5d22", 0.54, 0.3),
            "Supply": ("0e86b0", 0.26, 0.34),
            "Carbon": ("111b23", 0.26, 0.37),
            "Warm": ("ff7827", 0.16, 0.28),
        }
    )
    palette()
    for m in ["Blue dot", "Hot dot", "Mint dot", "Mist", "Smoke", "Intake", "Flash", "Supply"]:
        n = MATS[m].node_tree.nodes["Principled BSDF"]
        n.inputs["Emission Color"].default_value = MATS[m].diffuse_color
        n.inputs["Emission Strength"].default_value = (
            0.78 if m not in ["Intake", "Flash", "Supply"] else 0.17
        )


def finish(p, pos=ZERO, drive=None):
    ob = p.finish(pos)
    if drive:
        ob["drive"] = drive
        DRIVEN.append(ob)
    return ob


def coil(p, c, ax, r, l, n, wire=2.1, mat="Nickel"):
    a, b, d = {"x": (X, Y, Z), "z": (Z, X, Y)}[ax]
    p.hose(
        [
            Vector(c) + a * l * i + r * (b * cos(TAU * n * i) + d * sin(TAU * n * i))
            for i in samples(0, 1, 14 * n)
        ],
        wire,
        mat,
        8,
        2,
    )


def trace(name, group, role, pts, r, kind="line", count=4, dot=None, pipe=True, period=2, mat=None):
    mat = mat or ("Brass" if kind == "fuel" else "Supply")
    vs = list(map(Vector, pts))
    if pipe:
        p = Part(name, group, role)
        p.hose(pts, r, mat, 16, 6)
        finish(p)["route"] = kind
    ext = [2 * vs[0] - vs[1]] + vs + [2 * vs[-1] - vs[-2]]
    curve = []
    for a, b, c, d in zip(ext, ext[1:], ext[2:], ext[3:]):
        for i in range(6):
            u = i / 6
            curve.append(
                0.5
                * (
                    2 * b
                    + (c - a) * u
                    + (2 * a - 5 * b + 4 * c - d) * u * u
                    + (-a + 3 * b - 3 * c + d) * u**3
                )
            )
    curve.append(vs[-1])
    dist = [0]
    for a, b in zip(curve, curve[1:]):
        dist.append(dist[-1] + (a - b).length)
    PATHS[name] = dict(
        points=[[round(x, 3) for x in v] for v in curve],
        lengths=[round(d, 3) for d in dist],
        kind=kind,
        period=period,
        count=count,
    )
    shade = {
        "outside": "Blue dot",
        "bay": "Hot dot",
        "fuel": "Mist",
        "exhaust": "Smoke",
        "charge": "Mint dot",
    }.get(kind, "Blue dot")
    for j in range(count):
        p = Part(name + "_flow_" + str(j), group, "flow")
        size = dot or r * 1.48
        if kind == "bay":
            a = TAU * int(name[-1]) / 6
            axis = Vector((0, -cos(a), -sin(a)))
            p.wheel(
                ZERO,
                axis,
                [
                    (-1.7 * size, 0.37 * size),
                    (0, 0.37 * size),
                    (0, size),
                    (1.55 * size, 0.1),
                    (-1.7 * size, 0.1),
                ],
                shade,
                14,
            )
        else:
            ball(p, ZERO, [size] * 3, shade, 10)
        o = finish(p, drive="flow")
        o["path"] = name
        o["offset"] = (j / count + (len(PATHS) % 7) / 12) % 1


def housing(p, x, z, l, r, mat="Rim", inner=None):
    p.tube((x, 0, z), "x", r, l, mat, 48, inner=inner or r - 7, bevel=1.5, arc=HALF, cut="Cut")


def flanges(p, x, z, r):
    housing(p, x, z, 13, r + 9, "Steel", r - 6)
    for a in samples(-1.4, 1.4, 5):
        p.bolt((x + 7, cos(a) * (r + 2), z + sin(a) * (r + 2)), "x", 4.7)


def port_wall(p, sign):
    # Sweep the open induction and exhaust passages around the valve guides.
    points = [
        (-425, 180),
        (-330, 180),
        (-250, 180),
        (-215, 178),
        (-190, 168),
        (-171, 152),
        (-157, 126),
        (-146, 97),
        (-131, 78),
        (-113, 67),
    ]
    outer = inner = None
    for i, (x, z) in enumerate(points):
        a, b = points[max(0, i - 1)], points[min(len(points) - 1, i + 1)]
        tangent = Vector((b[0] - a[0], 0, (b[1] - a[1]) * sign)).normalized()
        normal = tangent.cross(Y)
        center = Vector((x, 0, z * sign))

        def ring(radius):
            return p.loop(
                [center + radius * (cos(u) * Y + sin(u) * normal) for u in samples(-pi / 2, pi / 2, 30)]
            )

        o = ring(46)
        v = ring(39)
        if outer:
            p.link(outer, o, "Rim", True, False)
            p.link(v, inner, "Intake" if sign > 0 else "Steel", True, False)
            for j in [0, -1]:
                p.face([outer[j], inner[j], v[j], o[j]], "Cut")
        else:
            p.link(v, o, "Cut", False, False)
        outer, inner = o, v
    p.link(outer, inner, "Cut", False, False)
    for x in [-410, -360]:
        flanges(p, x, sign * 180, 47)


def cylinder():
    # A flattened section through one port. Valve timing is an idealized four-stroke cycle.
    p = part("Bore", PORT, "piston")
    housing(p, 53, 0, 309, 143, "Gunmetal", 131)
    for x in range(-88, 175, 16):
        housing(p, x, 0, 5, 157, "Rim", 142)
    for x in [-99, 192]:
        flanges(p, x, 0, 152)
    finish(p)
    p = part("Piston_crown", PORT, "piston")
    p.tube((12, 0, 0), "x", 129, 24, "Aluminum", 50, bevel=3)
    p.tube((57, 0, 0), "x", 127, 80, "Nickel", 50, inner=116, bevel=3)
    for x in [14, 28, 42]:
        p.tube((x, 0, 0), "x", 130, 5, "Nitrided steel", 48, inner=122)
    p.tube((61, 0, 0), "y", 31, 256, "Forged steel", 32, inner=20, bevel=3)
    finish(p, drive="slug")
    p = part("Wrist_and_rod", PORT, "piston")
    p.block((104, 0, 0), (212, 43, 48), "Forged steel", 14, 3, "y")
    for s in [-1, 1]:
        p.block((106, -19, s * 21), (212, 16, 11), "Nickel", 5, 2)
    for x, r in [(0, 24), (207, 39)]:
        p.tube((x, 0, 0), "y", r, 55, "Rim", 32, inner=r * 0.57, bevel=3)
        p.tube((x, 0, 0), "y", r * 0.55, 64, "Bronze", 32, bevel=2)
    finish(p, drive="conrod")
    p = part("Crank_throw", PORT, "crank")
    p.block((-25, 35, 0), (172, 35, 89), "Steel", 37, 3, "y")
    p.tube((0, 41, 0), "y", 41, 88, "Nitrided steel", 40, inner=22)
    p.tube((-81, 0, 0), "y", 22, 69, "Nickel", 32, bevel=2)
    p.tube((31, 41, 0), "y", 62, 34, "Gunmetal", 32, bevel=3)
    finish(p, (275, 0, 0), "throw")
    for i, (z, role) in enumerate([(67, "intake"), (-67, "exhaust")]):
        p = part("Port_" + role, PORT, role)
        port_wall(p, 1 if i == 0 else -1)
        p.tube((-174, 0, z), "x", 18, 61, "Rim", 32, inner=9, arc=HALF, cut="Cut")
        p.tube((-194, 0, z), "x", 23, 8, "Gunmetal", 28, inner=9, bevel=1)
        housing(p, -117, z, 28, 68, "Steel", 39)
        p.tube((-110, 0, z), "x", 53, 12, "Brass", 40, inner=39, arc=HALF)
        finish(p)
        p = part("Poppet_" + role, PORT, role)
        p.tube((-97, 0, 0), "x", 7, 192, "Nickel", 22)
        p.wheel(
            ZERO,
            "x",
            [(-24, 8), (-12, 19), (-5, 44), (2, 44), (5, 41), (5, 1), (-24, 1)],
            "Bronze" if not i else "Steel",
            42,
        )
        p.tube((-187, 0, 0), "x", 23, 8, "Steel", 28, bevel=1)
        finish(p, (-101, 0, z), role)
        p = part("Spring_" + role, PORT, role)
        coil(p, ZERO, "x", 17, 89, 7, 2.7)
        finish(p, (-284, 0, z), role + "Spring")
    p = part("Nozzle_body", PORT, "nozzle")
    for z, r, l, ma in [
        (259, 20, 32, "Steel"),
        (230, 29, 32, "Brass"),
        (204, 19, 22, "Nickel"),
        (169, 24, 54, "Bronze"),
        (130, 16, 36, "Gunmetal"),
        (106, 11, 15, "Brass"),
    ]:
        p.tube((-231, 0, z + 112), "z", r, l, ma, 28, inner=6, bevel=2, arc=(0, pi), cut="Cut")
    for z in range(148, 195, 8):
        p.tube((-231, 0, z + 112), "z", 28, 3, "Rim", 28, inner=22, arc=(0, pi))
    finish(p)
    trace(
        "Nozzle_inlet",
        PORT,
        "nozzle",
        [(-375, 0, 391), (-310, 0, 391), (-248, 0, 390), (-231, 0, 378), (-231, 0, 287), (-231, 0, 213)],
        6,
        "fuel",
        5,
        8,
    )
    for j in range(4):
        trace(
            "Mist_" + str(j),
            PORT,
            "nozzle",
            [(-231, -9, 212), (-226 + j * 7, -20, 183), (-224 + j * 17, -23, 145)],
            2,
            "fuel",
            5,
            4.9,
            False,
        )
    for j in [0, 1]:
        trace(
            "Breath_" + str(j),
            PORT,
            "intake",
            [
                (-427, -25, 165 + 27 * j),
                (-266, -25, 165 + 27 * j),
                (-206, -25, 156 + 26 * j),
                (-163, -25, 113 + 25 * j),
                (-144, -25, 51 + 52 * j),
                (-113, -25, 35 + 65 * j),
                (-89, -25, 20 + 100 * j),
                (-56, -25, 12 + 94 * j),
                (52, -25, -28 + 91 * j),
            ],
            4,
            "charge",
            7,
            8.5,
            False,
            1,
        )

    for j in [0, 1]:
        trace(
            "Exhaust_gas_" + str(j),
            PORT,
            "exhaust",
            [
                (-46, -26, -27 - 76 * j),
                (-86, -24, -19 - 94 * j),
                (-119, -21, -39 - 64 * j),
                (-173, -20, -130),
                (-231, -18, -164 - 24 * j),
                (-425, -10, -164 - 24 * j),
            ],
            6,
            "exhaust",
            6,
            8,
            False,
            1,
        )


def engine():
    def move(o, role, d=None):
        for c in list(o.users_collection):
            c.objects.unlink(o)
        layer(ENG).objects.link(o)
        o["layer"] = ENG
        o["role"] = role
        if d:
            o["drive"] = d
            DRIVEN.append(o)

    move(shaft(), "crank", "crank")
    move(camshaft(), "cam", "cam")
    for gear in timing_train():
        if "idler" in gear.name:
            move(gear, "cam", gear.name.split("_")[1])
        else:
            bpy.data.objects.remove(gear, do_unlink=True)
    for n, s, y, fire in CYLINDERS:
        move(conrod(n, s), "crank", "rod" + str(n))
        move(piston(n, s), "piston", "piston" + str(n))
        # Keep each rod and piston on its own crank journal when the X/Z motion is baked.
        for member in DRIVEN[-2:]:
            member.location.y = y * U
        head(n, s, y)
        for o in list(bpy.context.scene.objects):
            if o.get("layer") not in (SHELL, FIXED):
                continue
            if o.name.startswith(("Finned_head", "Cylinder_Lower", "Cylinder_Full")):
                if o.name.startswith("Cylinder_Full"):
                    o.data = bpy.data.objects["Cylinder_Lower_" + str(n - 2)].data
                move(o, "head")
            else:
                bpy.data.objects.remove(o, do_unlink=True)

        # The same pipes as on the engine model, from the housing in the lower sump to the head
        pts = [(s * x, y + dy, z) for x, dy, z in intake_path(n, s)][::-1]
        trace("Runner_" + str(n), ENG, "runner" + str(n), pts, 20.5, "runner" + str(n), 5, 30, True, 1)
        p = Part("Intake_port_" + str(n), ENG, "runner" + str(n))
        for x, r, mat, w in [(174, 30, "Nickel", 10), (190, 24, "Hose", 24)]:
            p.tube((s * x, ENTRY[n], INLET_Z), "x", r, w, mat, 24, inner=19, bevel=2)
        yy = pts[-1][1]
        p.block((s * 331, yy, -77), (74, 50, 10), "Rim", 13, 2)
        for d in [-1, 1]:
            p.bolt((s * 331 + d * 28, yy, -83), "z", 6, "Brass", -1)
        finish(p)
    # Lower part of the sump: the air housing with the fuel injector in front of it
    p = Part("Induction_plenum", ENG, "plenum")
    p.block((0, -160, INLET_Z), (340, 224, 68), "Body", 24, 6)
    p.block((0, -160, INLET_Z - 35), (286, 176, 5), "Intake", 20, 2)
    for x in range(-126, 127, 28):
        p.block((x, -160, INLET_Z - 38), (5, 158, 5), "Steel", 2, 1)
    for x in [-156, 156]:
        for y in [-250, -200, -150, -100, -66]:
            p.bolt((x, y, INLET_Z - 31), "z", 6, "Rim", -1)
    for y, r, t, m in [
        (-42, 50, 14, "Rim"),
        (-8, 44, 56, "Gunmetal"),
        (24, 52, 10, "Nickel"),
        (48, 44, 40, "Supply"),
        (72, 50, 9, "Brass"),
    ]:
        p.tube((0, y, INLET_Z), "y", r, t, m, 30, inner=36, bevel=2)
    finish(p)
    below = INLET_Z - 46
    trace(
        "Manifold_feed",
        ENG,
        "plenum",
        [(0, 92, below), (0, 0, below), (0, -90, below), (0, -238, below)],
        6,
        "main",
        9,
        13,
        False,
        2,
    )
    for n, s, y, fire in CYLINDERS:
        trace(
            "Branch_" + str(n),
            ENG,
            "runner" + str(n),
            [(0, ENTRY[n], below), (s * 96, ENTRY[n], below), (s * 166, ENTRY[n], INLET_Z - 30)],
            6,
            "runner" + str(n),
            3,
            14,
            False,
            1,
        )
    for c in list(bpy.data.collections):
        if not c.objects:
            bpy.data.collections.remove(c)


def feed():
    # Section through the lower cowl intake and paper element.
    p = Part("Lower_cowl_duct", INLET, "inlet")
    p.wheel(
        ZERO,
        "x",
        [
            (-536, 118),
            (-512, 117),
            (-474, 100),
            (-391, 99),
            (-378, 139),
            (-362, 139),
            (-362, 89),
            (-470, 89),
            (-514, 104),
            (-536, 106),
        ],
        "Body",
        52,
        HALF,
        "Cut",
    )
    housing(p, -530, 0, 19, 121, "Rim", 105)
    housing(p, -397, 0, 29, 106, "Seal", 88)
    flanges(p, -379, 0, 134)
    finish(p)
    p = Part("Filter_case", INLET, "filter")
    p.wheel(
        ZERO,
        "x",
        [
            (-366, 145),
            (-139, 145),
            (-111, 104),
            (-78, 100),
            (-78, 86),
            (-115, 86),
            (-142, 135),
            (-366, 135),
        ],
        "Gunmetal",
        56,
        HALF,
        "Cut",
    )
    flanges(p, -354, 0, 141)
    flanges(p, -147, 0, 141)
    for x in [-346, -153]:
        housing(p, x, 0, 16, 119, "Carbon", 75)
        housing(p, x + 3, 0, 5, 124, "Nickel", 117)
    # Corrugated paper in half section. Inlet end closed to force the radial path.
    p.tube((-344, 0, 0), "x", 85, 8, "Steel", 36, arc=HALF)
    for i in range(44):
        a = -pi / 2 + i * pi / 44
        b = a + pi / 88
        c = a + pi / 44
        q = [(r * cos(k), r * sin(k)) for r, k in [(82, a), (118, b), (82, c), (78, c), (112, b), (78, a)]]
        p.solid((-251, 0, 0), "x", q, 189, "Paper")
    for z in range(-74, 75, 8):
        p.bar((-336, 3, z), (-162, 3, z), 2, "Bronze", 8)
    for x in [-284, -220]:
        housing(p, x, 0, 5, 119, "Copper", 115)
    finish(p)
    p = Part("Obstructed_element", INLET, "block")
    for i in range(20):
        a = -pi / 2 + i * pi / 20
        ball(p, (-9 * cos(i * 4), 123 * cos(a), 123 * sin(a)), (103, 17 + 5 * cos(i), 19), "Ice", 9)
    # The section overlay makes the obstructed face visible from the cutaway side.
    for j in range(13):
        zz = (j - 6) * 16
        p.block((0, -9, zz), (174 - abs(j - 6) * 3, 10, 14), "Steel" if j % 2 else "Rim", 2, 1, "y")
    for d in [-1, 1]:
        p.bar((-55, -22, d * 58), (55, -22, -d * 58), 9, "Red edge", 14)
    finish(p, (-250, 0, 0), "clog")
    for i, d in enumerate([-1, 1]):
        trace(
            "Outside_" + str(i),
            INLET,
            "inlet",
            [
                (-594, -18, 58 * d),
                (-463, -18, 57 * d),
                (-402, -17, 71 * d),
                (-366, -17, 119 * d),
                (-310, -15, 129 * d),
                (-243, -15, 118 * d),
                (-226, -15, 65 * d),
                (-179, -15, 40 * d),
                (-105, -15, 35 * d),
                (-9, -15, 32 * d),
            ],
            5,
            "outside",
            10,
            10,
            False,
            2,
        )
    # Air also crosses the pleats further forward, so the whole face of the filter is used.
    for i, (x, d) in enumerate([(x, d) for x in [-345, -306, -274] for d in [-1, 1]]):
        trace(
            "Outside_" + str(i + 2),
            INLET,
            "inlet",
            [
                (-594, -18, 34 * d),
                (-463, -18, 40 * d),
                (-402, -17, 71 * d),
                (x - 22, -15, 118 * d),
                (x, -15, 108 * d),
                (x + 8, -15, 62 * d),
                (x + 30, -15, 34 * d),
                (-105, -15, 22 * d),
                (-9, -15, 20 * d),
            ],
            5,
            "outside",
            10,
            10,
            False,
            2,
        )


def perforated(p, r0, r1, h, offset, mat):
    # Six regular cylindrical segments, each with a circular through port.
    # Map nested rings from an unwrapped rectangular patch onto each cylinder.
    for i in range(6):
        mid = i * pi / 3 + offset
        phi = [2 * pi * j / 56 for j in range(56)]

        def row(r, f):
            coords = []
            for t in phi:
                limit = min(h / max(1e-6, abs(cos(t))), 100 * pi / 6 / max(1e-6, abs(sin(t))))
                dist = 22 + (limit - 22) * f
                a = mid + dist * sin(t) / 100
                coords.append((dist * cos(t), r * cos(a), r * sin(a)))
            return p.loop(coords)

        a, b, c, d = [row(r, f) for r, f in [(r1, 1), (r1, 0), (r0, 0), (r0, 1)]]
        p.link(a, b, mat, True)
        p.link(b, c, "Bronze" if r1 > 100 else "Carbon", True)
        p.link(c, d, "Gunmetal" if r1 < 100 else mat, True)
        for j, t in enumerate(phi):
            if abs(cos(t)) * 100 * pi / 6 > h * abs(sin(t)) and abs(
                cos(phi[j - 1])
            ) * 100 * pi / 6 > h * abs(sin(phi[j - 1])):
                p.face([d[j - 1], d[j], a[j], a[j - 1]], mat)


def rotary():
    p = Part("Fixed_six_port_flange", VALVE, "flange")
    perforated(p, 99, 110, 46, 0, "Rim")
    for d in [-1, 1]:
        for x, r, w, m, b in [
            (52, 116, 12, "Steel", 99),
            (62, 114, 7, "Seal", 99),
            (74, 125, 14, "Body", 85),
            (84, 117, 6, "Rim", 85),
        ]:
            p.tube((d * x, 0, 0), "x", r, w, m, 54, inner=b, bevel=1.5)
        for a in samples(0, TAU, 12)[:-1]:
            p.bolt((d * 86, 107 * cos(a), 107 * sin(a)), "x", 6, "Nickel", d)
    finish(p)
    p = Part("Rotary_valve_body", VALVE, "sleeve")
    perforated(p, 86, 97, 50, pi / 12, "Sleeve")
    for x in [-57, 57]:
        p.tube((x, 0, 0), "x", 98, 15, "Copper", 44, inner=86, bevel=1)
        p.tube((x, 0, 0), "x", 99, 6, "Seal", 44, inner=96)
    p.tube((-94, 0, 0), "x", 111, 15, "Sleeve", 48, inner=86, bevel=2)
    p.tube((-77, 0, 0), "x", 87, 41, "Copper", 48, inner=82)
    p.block((-94, -119, 0), (16, 48, 21), "Copper", 5, 1, "x")
    p.tube((-94, -138, 0), "x", 11, 27, "Brass", 20, bevel=2)
    p.bolt((-110, -138, 0), "x", 6, "Nickel", -1)
    for i in range(12):
        a = i * pi / 6
        p.bar((-94, 105 * cos(a), 105 * sin(a)), (-94, 114 * cos(a), 114 * sin(a)), 3, "Edge")
    finish(p, ZERO, "sleeve")
    # A short representation of the flexible Bowden run.
    p = Part("Bowden_sheath", VALVE, "cable")
    p.hose(
        [
            (-94, -135, 98),
            (-94, -135, 144),
            (-78, -135, 185),
            (-35, -135, 200),
            (23, -135, 200),
            (90, -135, 200),
        ],
        9,
        "Carbon",
        14,
    )
    for z in [96, 112]:
        p.tube((-94, -135, z), "z", 13, 10, "Nickel", 6, bevel=1)
    p.bar((-76, -73, 93), (-94, -135, 104), 7, "Steel")
    for x in [68, 84]:
        p.tube((x, -135, 200), "x", 12, 11, "Brass", 6, bevel=2)
    finish(p)
    p = Part("Bowden_wire", VALVE, "cable")
    p.tube((0, 0, 75), "z", 3.7, 150, "Nickel", 16)
    p.tube(ZERO, "x", 8, 21, "Steel", 12)
    finish(p, (-94, -135, 0), "wire")
    p = Part("Control_wire", VALVE, "cable")
    p.tube((-70, 0, 0), "x", 3.8, 140, "Nickel", 16)
    p.block((0, 0, -6), (10, 13, 29), "Bronze", 3)
    finish(p, (180, -135, 200), "control")
    p = Part("Lever_base", VALVE, "lever")
    p.tube((180, -108, 128), "y", 31, 29, "Steel", 40, bevel=3)
    p.wheel((180, -107, 128), "y", [(-3, 85), (3, 85), (3, 66), (-3, 66)], "Body", 40, (-0.64, 0.64))
    for a in [-0.52, 0, 0.52]:
        p.bar(
            (180 + 69 * sin(a), -112, 128 + 69 * cos(a)),
            (180 + 81 * sin(a), -112, 128 + 81 * cos(a)),
            2,
            "Edge",
        )
    finish(p)
    p = Part("Alternate_air_lever", VALVE, "lever")
    p.block((0, 0, 52), (17, 14, 114), "Rim", 6, 1, "y")
    p.bolt((0, -8, 0), "y", 11, "Brass", -1)
    p.tube((0, -9, 72), "y", 8, 13, "Bronze", 20)
    p.block((0, 0, 118), (51, 33, 34), "Flash", 11, 3, "y")
    for x in [-12, -4, 4, 12]:
        p.block((x, -17, 118), (3, 3, 18), "Copper", 1, 1)
    finish(p, (180, -125, 128), "lever")
    for j in range(6):
        a = j * pi / 3
        trace(
            "Bay_" + str(j),
            VALVE,
            "sleeve",
            [(0, r * cos(a), r * sin(a)) for r in (231, 151, 94, 41)],
            7,
            "bay",
            3,
            12,
            False,
            1,
        )


def servo():
    p = Part("Air_meter", SERVO, "venturi")
    profile = [
        (82, 103),
        (114, 107),
        (180, 89),
        (215, 70),
        (253, 71),
        (324, 86),
        (498, 86),
        (525, 96),
        (525, 70),
        (323, 70),
        (248, 48),
        (213, 48),
        (153, 71),
        (82, 83),
    ]
    p.wheel(ZERO, "x", profile, "Gunmetal", 48, HALF, "Cut")
    for x, r in [(107, 102), (156, 90), (311, 88), (479, 88), (519, 95)]:
        flanges(p, x, 0, r)
    for x in [198, 215, 232, 249]:
        housing(p, x, 0, 5, 78, "Steel", 69)
    for d in [-1, 1]:
        p.block((401, 3, 90 * d), (169, 13, 16), "Steel", 6)
        for x in [329, 474]:
            p.bolt((x, -7, 90 * d), "y", 6, "Nickel", -1)
    finish(p)
    p = Part("Throttle_butterfly", SERVO, "throttle")
    p.tube(ZERO, "x", 68, 7, "Bronze", 52, bevel=2)
    p.tube(ZERO, "y", 8, 184, "Steel", 24, bevel=1)
    p.tube((0, -94, 0), "y", 15, 12, "Nickel", 28, bevel=2)
    p.block((0, -96, -30), (14, 10, 72), "Rim", 6, 2, "y")
    p.bolt((0, -101, -60), "y", 8, "Brass", -1)
    p.bolt((0, -102, 0), "y", 8, "Nickel", -1)
    finish(p, (392, 0, 0), "throttle")
    for sign in [-1, 1]:
        name = "Meter_" + str(sign)
        trace(
            name,
            SERVO,
            "throttle",
            [(x, -22, 0) for x in (8, 85, 208, 274, 340, 392, 456, 543, 597)],
            6,
            "main",
            11,
            10,
            False,
            2,
        )
        PATHS[name]["throat"] = sign
