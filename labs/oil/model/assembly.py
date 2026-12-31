"""Wet-sump lubrication. Drawing units are millimetres, and spacing is exploded for teaching."""

from common import *
from motion import ARM, CAM as CAM_Z, CYLINDERS, MIDDLE, OFF
from mechanism import shaft, camshaft, piston, conrod, timing_train
from exterior import head

FLOW = "51  Oil circuit"
ENG = "52  Open engine"
PUMP = "53  Gear pump"
VALVE = "54  Vernatherm"
CORE = "55  Heat exchanger"
CAM = "56  Studio"
ORIGINS = {ENG: (374, 0, 43), PUMP: (-1480, 0, 0), VALVE: (0, -1340, 0), CORE: (1470, 0, 0)}
NAMES = {ENG: "Engine_mount", PUMP: "Pump_mount", VALVE: "Valve_mount", CORE: "Cooler_mount"}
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
            "Feed": ("e27217", 0.23, 0.28),
            "Warm": ("ff521f", 0.2, 0.33),
            "Drain": ("138477", 0.22, 0.34),
            "Oil": ("b85a0a", 0.27, 0.29),
            "Ribbon": ("2373aa", 0.23, 0.33),
            "Gold dot": ("ffe687", 0.08, 0.27),
            "Mint dot": ("61ffcf", 0.07, 0.3),
            "Blue dot": ("4fccff", 0.07, 0.28),
            "Hot dot": ("ff8041", 0.06, 0.24),
            "Film": ("ffb735", 0.16, 0.26),
        }
    )
    palette()
    for m in ["Feed", "Warm", "Drain", "Gold dot", "Mint dot", "Blue dot", "Hot dot", "Film"]:
        n = MATS[m].node_tree.nodes["Principled BSDF"]
        n.inputs["Emission Color"].default_value = MATS[m].diffuse_color
        n.inputs["Emission Strength"].default_value = 1.1 if "dot" in m else 0.18


def finish(p, pos=ZERO, drive=None):
    ob = p.finish(pos)
    if drive:
        ob["drive"] = drive
        DRIVEN.append(ob)
    return ob


def hang(p, pos, drive):
    """A part moved by the web page only. The empty keeps its pivot through mesh compression."""
    pivot = empty(p.name.removesuffix("_disc").removesuffix("_coil"), p.layer, p.role, pos)
    pivot["drive"] = drive
    p.finish().parent = pivot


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


def trace(name, group, role, pts, r, kind="line", count=4, dot=None, pipe=True, period=2, mat=None):
    mat = mat or ("Drain" if kind == "drain" else "Feed")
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
    shade = {"drain": "Mint dot", "air": "Blue dot"}.get(kind, "Gold dot")
    for j in range(count):
        p = Part(name + "_flow_" + str(j), group, "flow")
        size = dot or 1.56 * r
        if kind == "air":
            # Arrow and long tail follow the air passage, perpendicular to oil.
            p.wheel(ZERO, "y", [(-50, 4), (7, 4), (7, 13), (36, 0.2), (-50, 0.2)], shade, 12)
        else:
            ball(p, ZERO, [size] * 3, shade, 10)
        o = finish(p, drive="flow")
        o["path"] = name
        o["offset"] = (j / count + (len(PATHS) % 7) * 0.08333333333333333) % 1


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

    move(shaft(), "journal", "crank")
    move(camshaft(), "cam", "cam")
    for gear in timing_train():
        if "idler" in gear.name:
            move(gear, "cam", gear.name.split("_")[1])
        else:
            bpy.data.objects.remove(gear, do_unlink=True)
    for n, s, y, fire in CYLINDERS:
        move(conrod(n, s), "journal", "rod" + str(n))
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
        # Tappets, hollow pushrods and rockers. The oil is shown in the one of the intake valve.
        for d in (-1, 1):
            yy = y + d * OFF * s
            p = Part("Tappet_and_rocker_" + str(n) + ("e" if d > 0 else ""), ENG, "valves")
            p.tube((46 * s, yy, CAM_Z), "x", 11, 40, "Nickel", 24, inner=5, bevel=1)
            if d > 0:
                p.bar((66 * s, yy, CAM_Z - 2), (391 * s, yy, ARM), 5, "Nickel", 18)
            p.block((401 * s, yy, ARM / 2), (14, 15, ARM + 4), "Nickel", 6, 1.5, "y")
            p.tube((401 * s, yy, ARM / 2), "y", 13, 27, "Brass", 24, bevel=1)
            finish(p)
        yy = y - OFF * s
        trace(
            "Hollow_rod_" + str(n),
            ENG,
            "valves",
            [(60 * s, yy, CAM_Z - 1), (225 * s, yy, (CAM_Z + ARM) / 2), (391 * s, yy, ARM)],
            6,
            "line",
            3,
            11,
        )
        trace(
            "Rocker_drain_" + str(n),
            ENG,
            "return",
            [
                (367 * s, y, -55),
                (361 * s, y, -92),
                (318 * s, y, -126),
                (239 * s, y, -201),
                (189 * s, y, -286),
            ],
            7,
            "drain",
            3,
            12,
        )
    for side in (-1, 1):
        trace(
            "Gallery_" + str(side),
            ENG,
            "gallery",
            [(side * 61, -202, 88), (side * 61, MIDDLE, 88), (side * 61, 150, 88)],
            9,
            "line",
            4,
            15,
        )
        trace(
            "Fork_" + str(side),
            ENG,
            "gallery",
            [(0, -208, 80), (side * 29, -208, 81), (side * 61, -202, 88)],
            8,
            "line",
            1,
            13,
            period=1,
        )
        for n, s, y, fire in CYLINDERS:
            if s == side:
                p = Part("Tappet_feed_" + str(n), ENG, "valves")
                p.bar((s * 61, y - OFF * s, 88), (s * 54, y - OFF * s, CAM_Z), 7, "Feed")
                finish(p)
    for i, y in enumerate([-205, MIDDLE, 150]):
        trace(
            "Bearing_feed_" + str(i),
            ENG,
            "journal",
            [(-61, y, 88), (-61, y, 52), (-28, y, 16)],
            7,
            "line",
            2,
            12,
            period=1,
        )
        trace(
            "Cam_feed_" + str(i),
            ENG,
            "cam",
            [(61, y, 88), (42, y, 101), (14, y, CAM_Z - 4)],
            6,
            "line",
            1,
            10,
            period=1,
        )
        p = Part("Bearing_film_" + str(i), ENG, "journal")
        p.tube((0, y, 0), "y", 36, 10, "Film", 36, inner=33)
        finish(p)
        trace(
            "Case_drain_" + str(i),
            ENG,
            "return",
            [(0, y, -30), (-14, y, -122), (0, y, -283)],
            7,
            "drain",
            3,
            11,
            False,
        )
    for c in list(bpy.data.collections):
        if not c.objects:
            bpy.data.collections.remove(c)


def gears(group, cx, cz, k):
    p = Part("Pump_case_" + str(int(k * 10)), group, "pump")
    for x in [-82, 82]:
        p.tube((x * k, 26 * k, 0), "y", 129 * k, 46 * k, "Body", 64, bevel=k * 6)
        p.tube((x * k, 0, 0), "y", 118 * k, 13 * k, "Rim", 64, bevel=k * 3)
        p.tube((x * k, -7 * k, 0), "y", 103 * k, 8 * k, "Oil", 64)
        for a in (-1, 1):
            for b in [-1, 1]:
                if a * x > 0:
                    p.bolt(((x + 83 * a) * k, -9 * k, b * 78 * k), "y", 9 * k, "Steel", -1)
    for d in [-1, 1]:
        p.block((0, 2 * k, 111 * d * k), (102 * k, 62 * k, 82 * k), "Body", 11 * k, 3 * k)
        p.tube((0, 0, 152 * d * k), "z", 46 * k, 26 * k, "Steel", 6, bevel=2 * k)
        p.tube((0, 0, 170 * d * k), "z", 38 * k, 18 * k, "Bronze", 24, bevel=3 * k)
    finish(p, (cx, 0, cz))
    for d, drive in [(-1, "left"), (1, "right")]:
        p = Part(group[:2] + "_" + drive + "_gear", group, "pump")
        p.gear(
            ZERO, "y", 82 * k, 12, 53 * k, "Nickel" if d < 0 else "Bronze", 34 * k, 0 if d < 0 else pi / 12
        )
        p.tube(ZERO, "y", 36 * k, 61 * k, "Forged steel", 32, bevel=4 * k)
        p.tube((0, -28 * k, 0), "y", 25 * k, 18 * k, "Rim", 28, bevel=3 * k)
        p.bolt((0, -39 * k, 0), "y", 16 * k, "Steel", -1)
        for a in samples(0, TAU, 6)[:-1]:
            p.tube((51 * sin(a) * k, -27 * k, 51 * cos(a) * k), "y", 9 * k, 2 * k, "Body", 18)
        finish(p, (cx + d * 82 * k, -40 * k, cz), drive)
        # Trace fluid round the periphery, away from the meshing teeth.
        pts = [(cx, -75 * k, cz - 163 * k), (cx + 26 * d * k, -75 * k, cz - 109 * k)]
        pts += [
            (cx + d * (82 + 89 * sin(a)) * k, -75 * k, cz - 89 * cos(a) * k) for a in samples(0, pi, 14)
        ]
        pts.extend([(cx + d * 26 * k, -75 * k, cz + 109 * k), (cx, -75 * k, cz + 163 * k)])
        trace(
            group[:2] + "_" + drive + "_pockets", group, "pump", pts, 7 * k, "line", 6, 10 * k, False, 1.5
        )


def pump():
    gears(PUMP, 0, 0, 1)
    for d in [-1, 1]:
        trace(
            "Gear_port_" + str(d),
            PUMP,
            "pump",
            [(0, -17, 161 * d), (0, -12, 199 * d), (0, -12, 227 * d)][::d],
            14,
            "line",
            2,
            18,
            True,
            1,
        )


def radiator(group, x, z, k, detail=False):
    p = Part("Cooler_body_" + group[:2], group, "fins")
    for d in [-1, 1]:
        p.block((d * 272 * k, 0, 0), (82 * k, 136 * k, 335 * k), "Body", 22 * k, 4 * k)
        p.block((d * 272 * k, -69 * k, 0), (52 * k, 12 * k, 317 * k), "Steel", 10 * k, 3 * k)
        p.block((0, 0, d * 163 * k), (663 * k, 153 * k, 16 * k), "Rim", 5 * k, 2 * k)
        p.block((0, -68 * k, d * 164 * k), (655 * k, 18 * k, 31 * k), "Steel", 4 * k, 1 * k)
        for s in [-1, 1]:
            p.bolt((d * 299 * k, -78 * k, 163 * s * k), "y", 9 * k, "Nickel", -1)
        if detail:
            for h, r, t, m in [(192, 35, 45, "Steel"), (213, 38, 22, "Bronze"), (235, 30, 26, "Nickel")]:
                p.tube((d * 272 * k, 0, -h * k), "z", r * k, t * k, m, 6 if h == 213 else 24, bevel=2 * k)
    for j in range(7):
        zz = (j - 3) * 45
        p.block((0, 0, zz * k), (478 * k, 134 * k, 20 * k), "Nickel", 4 * k, 1 * k)
        for d in (-1, 1):
            p.block((0, -67 * k, (zz + d * 9) * k), (478 * k, 12 * k, 3 * k), "Rim", 1 * k, 0.5 * k)
    for j in range(6):
        # One folded aluminium fin sheet in each air passage.
        z0 = (j - 2.5) * 45
        n = 62 if detail else 38
        last = None
        for i in range(n + 1):
            xx = -232 + 464 * i / n
            zz = z0 + 11.5 * (-1) ** i
            row = p.loop(
                [(xx * k, y * k, (zz + v) * k) for y, v in [(-61, -1.2), (-61, 1.2), (60, 1.2), (60, -1.2)]]
            )
            if last:
                p.link(last, row, "Rim" if i % 2 else "Steel")
            last = row
    finish(p, (x, 0, z))
    for d in (-1, 1):
        pts = [(x + d * 272 * k, -80 * k, z + t * k) for t in [-210, -135, -45, 45, 135]][::-d]
        trace(
            group[:2] + "Header" + str(d),
            group,
            "core",
            pts,
            k * 12,
            "core",
            4,
            20 * k,
            True,
            2,
            "Warm" if d < 0 else "Feed",
        )
    for j in range(7):
        yy = -79 * k
        zz = z + (j - 3) * 45 * k
        trace(
            group[:2] + "_tube" + str(j),
            group,
            "core",
            [(x - 272 * k, yy, zz), (x, yy, zz), (x + 272 * k, yy, zz)],
            7 * k,
            "core",
            4 if detail else 2,
            10 * k,
            True,
            2,
        )
    if detail:
        for j in range(6):
            for i in [-1, 1]:
                xx = 146 * i + (-1) ** j * 41
                zz = (j - 2.5) * 45
                trace(
                    "Crossflow_" + str(j) + "_" + str(i),
                    CORE,
                    "air",
                    [(xx, -421, zz), (xx, 0, zz), (xx, 421, zz)],
                    6,
                    "air",
                    4,
                    10,
                    False,
                    2,
                )


def circuit():
    # Separate the components while retaining their hydraulic connections.
    p = Part("Wet_sump", FLOW, "sump")
    p.block((374, 11, -310), (634, 373, 151), "Body", 41, 6)
    p.block((374, 4, -279), (602, 335, 101), "Oil", 28, 5)
    p.block((374, -178, -304), (565, 12, 97), "Oil", 20, 3, "y")
    for h in (-369, -242):
        p.block((374, -184, h), (636, 25, 17), "Rim", 7, 2)
        for xx in range(95, 671, 80):
            p.bolt((xx, -198, h), "y", 8, "Steel", -1)
    for xx in range(123, 651, 31):
        p.block((xx, -188, -323), (7, 8, 42), "Bronze", 2, 1)
    p.tube((374, -60, -398), "z", 33, 31, "Nickel", 6, bevel=2)
    finish(p)
    p = Part("Suction_strainer", FLOW, "screen")
    p.tube((115, -200, -298), "x", 31, 155, "Graphite", 30, bevel=3)
    for i in range(14):
        p.tube((60 + 9 * i, -200, -298), "x", 32, 3, "Rim", 24)
    for a in samples(0, TAU, 14)[:-1]:
        p.bar(
            (47, -200 + 32 * cos(a), -298 + 32 * sin(a)),
            (192, -200 + 32 * cos(a), -298 + 32 * sin(a)),
            2,
            "Nickel",
        )
    for i in [42, 192]:
        p.tube((i, -200, -298), "x", 39, 14, "Steel", 24, bevel=2)
    finish(p)
    gears(FLOW, -676, -181, 0.52)
    trace(
        "Suction",
        FLOW,
        "screen",
        [
            (55, -200, -298),
            (-41, -181, -337),
            (-350, -100, -348),
            (-626, -42, -348),
            (-676, -37, -319),
            (-676, -37, -266),
        ],
        13,
        "line",
        6,
        21,
        True,
        3,
    )
    trace(
        "Discharge",
        FLOW,
        "pump",
        [(-676, -37, -96), (-676, -38, -26), (-676, -38, 13)],
        14,
        "line",
        2,
        21,
        True,
        1.5,
    )
    radiator(FLOW, -540, 244, 0.50)
    trace(
        "Hot_hose",
        FLOW,
        "core",
        [(-676, -38, 13), (-676, -40, 73), (-676, -40, 139)],
        13,
        "core",
        2,
        23,
        True,
        1.5,
        "Warm",
    )
    trace(
        "Cool_hose",
        FLOW,
        "core",
        [(-404, -40, 139), (-404, -40, 65), (-404, -40, 13)],
        13,
        "core",
        2,
        23,
        True,
        1.5,
    )
    trace(
        "Shortcut",
        FLOW,
        "bypass",
        [(-676, -38, 13), (-540, -40, 13), (-404, -40, 13)],
        12,
        "short",
        4,
        20,
        True,
        2,
    )
    p = Part("Thermostat", FLOW, "bypass")
    for xx, r, t, m in [(-575, 37, 25, "Steel"), (-540, 29, 53, "Bronze"), (-505, 37, 25, "Steel")]:
        p.tube((xx, -13, 13), "x", r, t, m, 6 if m == "Steel" else 24, bevel=3)
    for xx in [-676, -404]:
        ball(p, (xx, -40, 13), (22, 22, 22), "Nickel", 14)
    finish(p)
    trace(
        "To_filter",
        FLOW,
        "filter",
        [(-404, -40, 13), (-321, -40, 13), (-245, -40, 13)],
        12,
        "line",
        2,
        20,
        True,
        1.5,
    )
    p = Part("Oil_filter", FLOW, "filter")
    for zz, r, t, m in [
        (-94, 71, 17, "Rim"),
        (-73, 68, 24, "Body"),
        (106, 69, 24, "Oil filter"),
        (123, 43, 12, "Nickel"),
        (136, 21, 16, "Steel"),
    ]:
        p.tube((-178, -40, zz), "z", r, t, m, 6 if zz == 136 else 36, bevel=4)
    p.tube((-178, -40, 17), "z", 46, 157, "Seal", 36)
    for a in samples(0, TAU, 36)[:-1]:
        p.bar(
            (-178 + 50 * cos(a), -40 + 50 * sin(a), -62),
            (-178 + 50 * cos(a), -40 + 50 * sin(a), 96),
            5,
            "Edge",
            8,
        )
    p.tube((-178, -40, 16), "z", 68, 156, "Oil filter", 36, inner=61, arc=(0, pi))
    finish(p)
    trace(
        "Filtered_oil",
        FLOW,
        "relief",
        [(-112, -40, 13), (-41, -40, 13), (-18, -40, 13)],
        12,
        "line",
        2,
        20,
        True,
        1,
    )
    trace(
        "Pressure_gallery",
        FLOW,
        "gallery",
        [
            (-18, -40, 13),
            (-22, -110, 164),
            (79, -175, 265),
            (225, -201, 266),
            (360, -242, 240),
            (446, -246, 190),
            (450, -232, 150),
            (435, -202, 131),
        ],
        12,
        "line",
        6,
        19,
        True,
        3,
    )
    p = Part("Pressure_regulator", FLOW, "relief")
    for zz, r, t, m in [
        (11, 41, 61, "Steel"),
        (-69, 23, 71, "Panel"),
        (-110, 31, 17, "Nickel"),
    ]:
        p.tube((-18, -40, zz), "z", r, t, m, 24, bevel=3)
    finish(p)
    # Valve disc and spring move together: the disc drops further when more oil spills back.
    p = Part("Relief_valve_disc", FLOW, "relief")
    p.tube(ZERO, "z", 33, 18, "Bronze", 6, bevel=3)
    hang(p, (-18, -40, -27), "relief")
    p = Part("Relief_spring_coil", FLOW, "relief")
    coil(p, ZERO, "z", 27, 69, 6, 3, "Brass")
    hang(p, (-18, -40, -103), "reliefSpring")
    trace(
        "Relief_return",
        FLOW,
        "relief",
        [(-18, -40, -112), (-15, -50, -175), (36, -64, -205), (105, -73, -251)],
        9,
        "drain",
        2,
        15,
        True,
        2,
    )


    governor()


def governor():
    # Schematic body at the front left of the engine, raised so that it shows behind the cylinders.
    p = Part("Prop_governor", FLOW, "governor")
    at = Vector((190, 230, 300))
    for z, r, h, m in [(-30, 58, 16, "Rim"), (2, 45, 48, "Cast alloy"), (52, 38, 52, "Cobalt")]:
        p.tube(at + Z * z, "z", r, h, m, 36, bevel=6)
    p.tube(at + Z * 84, "z", 14, 14, "Steel", 20, bevel=2)
    p.block(at + Vector((27, 0, 93)), (78, 16, 9), "Cobalt", 5, 2)
    p.tube(at + Vector((62, -4, 93)), "z", 9, 20, "Nickel", 16, bevel=2)
    for a in samples(0.4, TAU + 0.4, 4)[:-1]:
        p.bolt(at + Vector((48 * cos(a), 48 * sin(a), -22)), "z", 6)
    for s in [-1, 1]:
        ferrule(p, at + X * 50 * s, "x", 11)
    finish(p)
    trace(
        "Governor_feed",
        FLOW,
        "governor",
        [(313, 192, 138), (322, 226, 190), (310, 232, 270), (275, 230, 301), (244, 230, 302)],
        11,
        "line",
        3,
        18,
        True,
        1.5,
    )
    trace(
        "Governor_return",
        FLOW,
        "governor",
        [(136, 230, 302), (85, 228, 296), (58, 222, 240), (62, 190, 40), (90, 90, -170), (150, -10, -262)],
        9,
        "drain",
        4,
        15,
        True,
        3,
    )


def thermostat():
    p = Part("Bypass_housing", VALVE, "bypass")
    p.block((0, 53, -47), (655, 29, 163), "Body", 31, 4, "y")
    for z in [-123, 29]:
        p.block((0, 0, z), (678, 150, 20), "Steel", 8, 2)
        p.block((0, -72, z), (678, 14, 20), "Rim", 5, 2)
        for x in [-310, -236, 28, 310]:
            p.bolt((x, -82, z), "y", 8, "Nickel", -1)
    for d in (-1, 1):
        p.block((d * 331, 0, -46), (22, 146, 177), "Rim", 9, 2)
        p.tube((d * 354, 0, -46), "x", 63, 34, "Steel", 6, bevel=3)
    for d in [-1, 1]:
        p.block((0, 0, -47 + d * 46), (22, 136, 42), "Bronze", 2, 1)
    finish(p)
    p = Part("Wax_element", VALVE, "wax")
    for x, r, t, m in [
        (291, 47, 82, "Steel"),
        (234, 38, 79, "Copper"),
        (193, 44, 15, "Brass"),
        (145, 13, 90, "Rim"),
    ]:
        p.tube((x, 0, -47), "x", r, t, m, 32, bevel=3)
    finish(p)
    p = Part("Cone", VALVE, "wax")
    p.wheel(ZERO, "x", [(-24, 5), (-24, 10), (12, 39), (28, 39), (28, 5)], "Nickel", 40)
    p.tube((67, 0, 0), "x", 10, 100, "Brass", 24, bevel=1)
    finish(p, (62, 0, -47), "cone")
    p = Part("Vernatherm_spring", VALVE, "wax")
    coil(p, ZERO, "x", 23, -95, 9, 3.6, "Bronze")
    finish(p, (185, 0, -47), "spring")
    # The parallel branch remains connected even with the short route open.
    trace(
        "Pump_in",
        VALVE,
        "pump",
        [(-412, -55, -47), (-302, -55, -47), (-172, -55, -47)],
        14,
        "line",
        3,
        21,
        True,
        2,
    )
    trace(
        "Valve_gap",
        VALVE,
        "bypass",
        [(-172, -55, -47), (-67, -50, -47), (0, -50, -47), (31, -49, -60), (50, -49, -93), (130, -50, -93)],
        10,
        "short",
        4,
        16,
        True,
        2,
    )
    trace(
        "Valve_out",
        VALVE,
        "filter",
        [(130, -80, -93), (130, -79, -146), (130, -47, -213)],
        13,
        "line",
        2,
        21,
        True,
        1.5,
    )
    trace(
        "Cooler_detour",
        VALVE,
        "core",
        [
            (-172, -55, -47),
            (-172, -59, 70),
            (-153, -60, 149),
            (-80, -60, 156),
            (283, -60, 156),
            (374, -60, 115),
            (375, -60, -53),
            (342, -60, -97),
            (223, -60, -94),
            (130, -50, -93),
        ],
        11,
        "core",
        8,
        18,
        True,
        3,
    )
    p = Part("Oil_core_symbol", VALVE, "core")
    p.block((29, -5, 156), (279, 93, 105), "Panel", 12, 3)
    for xx in range(-94, 158, 12):
        p.block((xx, -43, 156), (6, 20, 96), "Nickel", 2, 1)
    for zz in [103, 209]:
        p.block((29, -21, zz), (295, 91, 13), "Rim", 4, 1)
    finish(p)
