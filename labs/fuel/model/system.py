"""DA40 fuel supply, metering and distribution. Drawing coordinates in mm."""

from common import *
from motion import CYLINDERS
from body import cowl, fuselage, glazing
from foils import wing, tail, foil
from installation import powerplant, undercarriage

AIR = "30  DA40 context"
ENG = "31  Lycoming context"
WINGS = "32  Wing tanks"
FEED = "33  Selector and pumps"
SUPPLY = "34  Engine feed"
LINES = "35  Distribution"
RSA = "36  Injection servo"
PORT = "37  Intake port"
SLED = "38  Cutaway mount"
CAM = "39  Studio"
ORIGINS = {RSA: (3050, -5450, 930), PORT: (-3050, -5450, 930)}
PATHS = {}
DRIVEN = []
ZERO = (0, 0, 0)
HALF = (-pi / 2, pi / 2)


def setup():
    FINISH.update(
        {
            "Shell": ("8ba8bc", 0.33, 0.35),
            "Shadow": ("243349", 0.48, 0.27),
            "Gunmetal": ("455a70", 0.57, 0.29),
            "Linen": ("e0e9ee", 0.42, 0.27),
            "Rim": ("91afbe", 0.55, 0.26),
            "Ruby": ("ff543f", 0.28, 0.26),
            "Anodized": ("177d86", 0.52, 0.25),
            "Fuel": ("c3550a", 0.22, 0.32),
            "Metered": ("04745c", 0.2, 0.38),
            "Air": ("43b8ff", 0.27, 0.28),
            "Pulse": ("ffeb9b", 0.01, 0.21),
            "Jet": ("63ffce", 0.03, 0.22),
            "Wind": ("36baff", 0.04, 0.26),
            "Intake": ("3178ac", 0.28, 0.25),
            "Deep green": ("125857", 0.34, 0.27),
            "Tank": ("198c97", 0.36, 0.27),
            "Pump on": ("52ffbe", 0.18, 0.21),
            "Cut": ("ede2b8", 0.48, 0.26),
            # Supply bench. The viewer makes the glass and the fuel translucent.
            "Bench glass": ("9fc4de", 0.1, 0.2),
            "Bench fuel": ("e8891a", 0.0, 0.3),
            "Bench bowl fuel": ("e8891a", 0.0, 0.3),
            "Bench tank fuel": ("e8891a", 0.0, 0.3),
            "Water": ("6fc4ff", 0.0, 0.18),
        }
    )
    palette()
    for m in ["Pulse", "Jet", "Wind", "Pump on", "Air", "Fuel", "Metered"]:
        n = MATS[m].node_tree.nodes["Principled BSDF"]
        n.inputs["Emission Color"].default_value = MATS[m].diffuse_color
        n.inputs["Emission Strength"].default_value = (
            0.85 if m in ["Pulse", "Jet", "Wind", "Pump on"] else 0.13
        )
    mat = MATS["Shell"]
    mat.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.19
    mat.diffuse_color = tuple(mat.diffuse_color[:3]) + (0.19,)
    mat.surface_render_method = "BLENDED"
    mat.use_backface_culling = True


def part(name, group, role):
    return Part(name, group, role)


def finish(p, pos=ZERO, drive=None):
    o = p.finish(pos)
    if drive:
        o["drive"] = drive
        DRIVEN.append(o)
    return o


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


def ferrule(p, c, axis, r, mat="Brass"):
    p.tube(c, axis, r * 1.7, r * 2.6, mat, 6, bevel=r * 0.19)
    for s in [-1, 1]:
        p.tube(
            Vector(c) + s * {"x": X, "y": Y, "z": Z}[axis] * r * 1.4,
            axis,
            r * 1.39,
            r * 0.7,
            "Nickel",
            18,
            bevel=r * 0.17,
        )


def trace(name, group, role, pts, r, kind="fuel", count=4, dot=None, pipe=True):
    # Polyline samples are shared by the interchange animation and the live viewer.
    mat = {
        "air": "Air",
        "charge": "Metered",
        "fuel": "Fuel",
        "left": "Fuel",
        "right": "Fuel",
        "out": "Metered",
        "spray": "Metered",
    }[kind]
    vs = list(map(Vector, pts))
    if pipe:
        p = part(name, group, role)
        p.hose(pts, r, mat, 16, 6)
        finish(p)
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
        count=count,
    )
    shade = "Wind" if kind == "air" else "Jet" if kind in ("out", "charge", "spray") else "Pulse"
    for j in range(count):
        p = part(name + "_flow_" + str(j), group, "flow")
        size = dot or 1.37 * r
        ball(p, ZERO, [size] * 3, shade, 10)
        o = finish(p, drive="flow")
        o["path"] = name
        o["offset"] = j / count


def redress(o, group, role):
    for col in list(o.users_collection):
        col.objects.unlink(o)
    layer(group).objects.link(o)
    o["layer"] = group
    o["role"] = role


def context():
    powerplant()
    cowl()
    fuselage()
    glazing()
    tail()
    for s in [-1, 1]:
        wing(s)
    undercarriage()
    bpy.context.scene.frame_set(1)
    for o in list(bpy.context.scene.objects):
        key = o["layer"]
        if key in (FRAME, TANK, CUT, MOVING) or o["role"] == "fuel" or o.name.startswith("Propeller_shaft"):
            bpy.data.objects.remove(o, do_unlink=True)
            continue
        o.animation_data_clear()
        for k in list(o.keys()):
            if k not in ("role", "layer"):
                del o[k]
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = mw
        if o.type != "MESH":
            continue
        if o.name == "Engine_fuel_pump":
            redress(o, SUPPLY, "mechanical")
        elif o.name == "Fuel_servo":
            redress(o, SUPPLY, "servo")
        elif key in ENGINE:
            redress(o, ENG, "engine")
        else:
            if key in (WING, GLAZE, COWL, HULL):
                for k, mat in enumerate(o.data.materials):
                    if mat.name not in ("Pinstripe", "Flight blue", "Lagoon", "Nickel") and (
                        key != HULL or mat.name == "Porcelain"
                    ):
                        o.data.materials[k] = MATS["Shell"]
            redress(o, AIR, "airframe")
    for o in list(bpy.context.scene.objects):
        if o.type != "MESH":
            bpy.data.objects.remove(o, do_unlink=True)
    for col in list(bpy.data.collections):
        if not col.objects:
            bpy.data.collections.remove(col)


def tanks():
    for side, name in [(-1, "left"), (1, "right")]:
        p = part(name.title() + "_cells", WINGS, name)
        for a, b in [(665, 1525), (1550, 2430)]:
            for f0, f1 in [(0.259, 0.56)]:
                rings = [
                    [foil(x * side, f, d, -d * 16) for f, d in [(f0, -1), (f1, -1), (f1, 1), (f0, 1)]]
                    for x in (a, b)
                ]
                loft(p, rings, "Tank", side > 0)
            for x in [a + 18, b - 18, (a + b) / 2]:
                v = foil(x * side, 0.41, 0)
                p.block(v, (26, 397, 165), "Rim", 7, 3, "x")
                for f in [0.276, 0.538]:
                    p.bolt(foil(x * side, f, 1, -7), "z", 9)
        for x in [1535, 1910]:
            p.tube(foil(x * side, 0.36, 0), "x", 40, 115, "Graphite", 20)
        cap = foil(side * 1910, 0.29, 1)
        for r, h, mat in [(80, 0, "Gunmetal"), (64, 14, "Nickel"), (40, 18, "Steel")]:
            p.tube(cap + Z * h, "z", r, 15, mat, 32, bevel=3)
        p.block(cap + Z * 30, (57, 19, 12), "Linen", 3)
        finish(p)
        p = part(name.title() + "_finger_screen", WINGS, "screen")
        for r, x in [(53, 672), (42, 645), (32, 608)]:
            p.tube(S(x * side, 2550, 707), "x", r, 31, "Brass" if x == 645 else "Steel", 12, bevel=4)
        for x in range(690, 802, 12):
            p.tube(S(x * side, 2550, 707), "x", 29, 5, "Nickel", 20)
        finish(p)
        trace(
            name.title() + "_pickup",
            WINGS,
            name,
            [
                (side * x, -y, z)
                for x, y, z in [
                    (920, 2550, 707),
                    (670, 2550, 707),
                    (452, 2550, 684),
                    (280, 2550, 690),
                    (147, 2550, 770),
                    (75, 2550, 795),
                ]
            ],
            19,
            name,
            4,
            29,
        )
    c = Vector((0, -2550, 795))
    p = part("Selector_body", FEED, "selector")
    p.tube(c, "z", 103, 143, "Gunmetal", 40, bevel=8)
    p.block(c + Z * 82, (285, 261, 25), "Graphite", 25, 4)
    for r, h, ma in [(118, 98, "Nickel"), (106, 102, "Shadow"), (43, 109, "Steel")]:
        p.tube(c + Z * h, "z", r, 9, ma, 40, bevel=2)
    for s in [-1, 1]:
        ferrule(p, c + X * 101 * s, "x", 18)
        p.block(c + Vector((s * 92, 0, 110)), (26, 33, 6), "Fuel", 3)
    p.block(c + Vector((0, -89, 110)), (26, 28, 6), "Ruby", 3)
    for x in (-121, 121):
        for y in (-105, 105):
            p.bolt(c + Vector((x, y, 94)), "z", 9)
    finish(p)
    p = part("Selector_handle", FEED, "selector")
    p.tube(ZERO, "z", 36, 41, "Ruby", 32, bevel=5)
    p.block((33, 0, 1), (120, 42, 39), "Ruby", 10, 4)
    p.block((65, 0, 23), (40, 8, 4), "Linen", 2)
    p.bolt((0, 0, 21), "z", 10)
    finish(p, c + Z * 136, "selector")
    # The feed is opened out for visibility. Heights and fittings are illustrative.
    trace(
        "Selected_feed",
        FEED,
        "selector",
        [(0, -2450, 776), (0, -2300, 760), (0, -2180, 619), (0, -2030, 560), (0, -1880, 555)],
        17,
        count=4,
    )
    p = part("Gascolator", FEED, "gascolator")
    for z, r, h, mat in [
        (556, 85, 57, "Steel"),
        (518, 97, 20, "Nickel"),
        (451, 86, 118, "Gunmetal"),
        (388, 80, 18, "Aluminum"),
        (370, 36, 24, "Brass"),
        (349, 17, 23, "Ruby"),
    ]:
        p.tube((0, -1800, z), "z", r, h, mat, 42, bevel=5)
    for i in range(14):
        p.bar(
            Vector((0, -1800, 0)) + Vector((83 * cos(i * TAU / 14), 83 * sin(i * TAU / 14), 398)),
            Vector((0, -1800, 0)) + Vector((83 * cos(i * TAU / 14), 83 * sin(i * TAU / 14), 503)),
            4,
            "Rim",
        )
    for y in [-1898, -1702]:
        ferrule(p, (0, y, 555), "y", 17)
    finish(p)
    trace(
        "Filtered_supply",
        FEED,
        "gascolator",
        [(0, -1715, 555), (0, -1640, 560), (0, -1592, 602), (0, -1584, 679), (0, -1545, 706)],
        15,
        count=2,
    )
    p = part("Electric_boost", FEED, "boost")
    for y, r, h, mat in [
        (-1531, 33, 55, "Brass"),
        (-1493, 74, 26, "Nickel"),
        (-1417, 71, 142, "Cobalt"),
        (-1417, 72, 71, "Gunmetal"),
        (-1343, 74, 26, "Nickel"),
        (-1311, 18, 42, "Brass"),
    ]:
        p.tube((0, y, 706), "y", r, h, mat, 32, bevel=5)
    for i in range(6):
        p.bar(
            (68 * cos(i * TAU / 6), -1510, 706 + 68 * sin(i * TAU / 6)),
            (68 * cos(i * TAU / 6), -1325, 706 + 68 * sin(i * TAU / 6)),
            5,
            "Aluminum",
        )
    finish(p)
    p = part("Boost_status", FEED, "boost")
    p.tube(ZERO, "y", 76, 34, "Pump on", 32, inner=68, bevel=2)
    finish(p, (0, -1417, 706), "boost")
    trace(
        "Pump_inlet",
        FEED,
        "mechanical",
        [
            (0, -1297, 706),
            (30, -1240, 740),
            (40, -1184, 830),
            (34, -1140, 920),
            (22, -1110, 966),
            (12, -1095, 981),
            (-4, -1091, 982),
        ],
        11,
        count=3,
    )
    trace(
        "Unmetered",
        SUPPLY,
        "mechanical",
        [
            (-118, -1091, 982),
            (-134, -1099, 984),
            (-152, -1106, 986),
            (-186, -1096, 984),
            (-216, -1056, 979),
            (-228, -997, 979),
            (-232, -931, 981),
            (-238, -841, 982),
            (-226, -777, 980),
            (-176, -747, 944),
            (-104, -753, 902),
            (-52, -753, 896),
        ],
        10,
        count=5,
    )
    trace(
        "Metered_feed",
        LINES,
        "servo",
        [
            (-44, -667, 921),
            (-60, -679, 930),
            (-100, -707, 934),
            (-150, -751, 970),
            (-196, -791, 1020),
            (-200, -791, 1120),
            (-196, -791, 1240),
            (-130, -768, 1290),
            (-56, -782, 1306),
        ],
        9,
        "out",
        6,
    )
    p = part("Flow_divider", LINES, "divider")
    for z, r, h, ma in [
        (183, 58, 21, "Gunmetal"),
        (203, 51, 28, "Anodized"),
        (223, 61, 14, "Rim"),
        (235, 54, 11, "Graphite"),
        (251, 42, 31, "Nickel"),
        (271, 32, 15, "Anodized"),
    ]:
        p.tube((0, -792, 1120 + z), "z", r, h, ma, 40, bevel=3)
    for i in range(8):
        p.bolt((52 * cos(i * TAU / 8), -792 + 52 * sin(i * TAU / 8), 1350), "z", 5, "Brass")
    finish(p)
    for num, s, y, _ in CYLINDERS:
        # Same course as on the engine model: over the cylinder, down the outside of the head to the nozzle
        # at the intake port, aft of the cylinder centre on 1 and 3, forward on 2 and 4.
        q = -s
        y -= 731
        dest = (372 * s, y + 62 * q, 1070)
        dy = 21 if num <= 2 else -21
        p = part("Nozzle_" + str(num), LINES, "nozzle")
        ferrule(p, (53 * s, -792 + dy, 1329), "x", 8)
        p.bar(Vector(dest), Vector((350 * s, y + 48 * q, 1054)), 11, "Brass", 6, e=2)
        p.bar(Vector((378 * s, y + 66 * q, 1074)), Vector(dest), 8, "Nickel", 16, e=1)
        finish(p)
        trace(
            "Line_" + str(num),
            LINES,
            "nozzle",
            [
                (52 * s, -792 + dy, 1329),
                (99 * s, -792 + dy * 1.6, 1326),
                (157 * s, y + 8 * q, 1280),
                (250 * s, y + 6 * q, 1244),
                (330 * s, y + 34 * q, 1224),
                (366 * s, y + 72 * q, 1184),
                (366 * s, y + 82 * q, 1130),
                (368 * s, y + 76 * q, 1088),
                dest,
            ],
            6,
            "out",
            4,
            9,
        )
