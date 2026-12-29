"""Cutaway parts for a non-counterweighted, oil-to-coarse propeller demonstration."""

from geometry import *
from program import *
from mathutils import Matrix, Quaternion

GOV = "01 Governor"
PUMP = "02 Oil pump"
OIL = "03 Passages"
MOTION = "04 Flow direction"
SHAFT = "05 Shaft"
HUB = "06 Pitch change"
ROOTS = "07 Blade roots"
EXT = "08 Blade extensions"
LIGHTS = "09 Lighting"


def palette():
    FINISH.update(
        {
            "Slate": ("283e55", 0.63, 0.28),
            "Midnight": ("0d2136", 0.55, 0.3),
            "Stripe": ("f1f4ef", 0.23, 0.28),
            "Enamel": ("194956", 0.54, 0.24),
            "Aqua": ("1bcec2", 0.4, 0.27),
            "Blue knob": ("1f80ee", 0.31, 0.18),
            "Gold": ("fab846", 0.52, 0.26),
            "Burnished": ("b16b29", 0.74, 0.3),
            "Coral": ("fc6e41", 0.46, 0.25),
            "Flow in": ("ff7c0c", 0.10, 0.24),
            "Flow out": ("38dfff", 0.10, 0.24),
            "Oil": ("ac580d", 0.27, 0.32),
            "Return": ("14548a", 0.35, 0.32),
            "Trapped oil": ("13746d", 0.40, 0.34),
            "Rubber": ("0d1520", 0.12, 0.7),
            "Bright edge": ("e0edf0", 0.63, 0.18),
            "Section": ("7f9aaa", 0.44, 0.34),
            "Blade": ("192633", 0.18, 0.29),
        }
    )
    init_materials()
    for n, power in [
        ("Flow in", 1.55),
        ("Flow out", 1.6),
        ("Aqua", 0.18),
        ("Oil", 0.2),
        ("Return", 0.18),
        ("Trapped oil", 0.12),
    ]:
        m = MATS[n]
        node = m.node_tree.nodes.get("Principled BSDF")
        node.inputs["Emission Color"].default_value = m.diffuse_color
        node.inputs["Emission Strength"].default_value = power


def part(name, group, role):
    return Part(name, group, role)


def obj(p, pos=(0, 0, 0), m=None, parent=None):
    o = p.finish(pos)
    if parent:
        o.parent = parent
    if m:
        o["drive"] = m
    return o


def axis(name, group, role, pos, parent=None):
    o = bpy.data.objects.new(name, None)
    layer(group).objects.link(o)
    o["layer"] = group
    o["role"] = role
    o.location = Vector(pos) * U
    o.empty_display_size = 0.025
    if parent:
        o.parent = parent
    return o


def screwset(p, center, ax, r, count, size, sign=1):
    a, b, c = basis(ax)
    for i in range(count):
        t = TAU * (i + 0.5) / count
        p.bolt(Vector(center) + r * (b * cos(t) + c * sin(t)), ax, size, "Nickel", sign)


def roundring(p, center, ax, r, wire, mat, n=56):
    a, b, c = basis(ax)
    v = Vector(center)
    p.hose(
        [v + r * (b * cos(i * TAU / n) + c * sin(i * TAU / n)) for i in range(n + 1)],
        wire,
        mat,
        9,
        1,
    )


def spring(name, g, role, at, ax, r, wire, turns, height, m, parent=None):
    p = part(name, g, role)
    a, b, c = basis(ax)
    N = int(32 * (turns + 1))
    pts = []
    for i in range(N + 1):
        u = i / N
        angle = u * TAU * (turns + 1)
        pts.append(
            a * (height * clamp((u * (turns + 1) - 0.5) / turns))
            + r * (b * cos(angle) + c * sin(angle))
        )
    p.hose(pts, wire, "Nickel" if ax == "z" else "Bronze", 12, 1)
    return obj(p, at, m, parent)


SLICE = (-0.795, pi + 0.795)
OPEN = (-pi * 0.63, pi * 0.17)


def governor():
    # Spring preload and governor head
    p = part("Governor_frame", GOV, "case")
    for z, r, l, inner in [
        (-101, 62, 215, 44),
        (14, 105, 27, 27),
        (33, 99, 10, 25),
        (217, 122, 13, 92),
    ]:
        p.tube((0, 0, z), "z", r, l, "Slate", 64, inner, 3, SLICE, "Section")
    p.tube((0, 0, -206), "z", 70, 18, "Cast alloy", 48, 32, 2, SLICE)
    for h in (-180, -133, -66, -29):
        p.tube((0, 0, h), "z", 65, 6, "Aluminum", 50, 57, 1, SLICE)
    for side in (-1, 1):
        x = 116 * side
        p.bar((x, 44, 16), (x, 44, 215), 7, "Steel")
        for z in [24, 209]:
            p.tube((x, 44, z), "z", 12, 21, "Nickel", 16, bevel=2)
            p.bolt((x, 44, z + 10), "z", 8)
        p.bar((x, 44, 11), (62 * side, 35, -36), 12, "Slate")
    # Bearing of the lever shaft, carried by the upper ring
    x, z = PIVOT[0] - GX, PIVOT[2]
    p.block((x, 52, z), (54, 26, 54), "Nitrided steel", 13, 3, "y")
    p.bar((x, 54, z - 12), (x - 24, 76, 222), 13, "Steel")
    p.bar((x, 54, z - 12), (x + 38, 92, 222), 13, "Steel")
    obj(p, (GX, 0, 0))
    p = part("Speed_lever", GOV, "lever")
    # The blue lever sits behind the short arm, so the roller on the spring seat stays in sight.
    p.block((62, 25, 0), (160, 15, 22), "Cobalt", 10, 2, "y")
    p.tube((0, 25, 0), "y", 23, 24, "Blue knob", 40, bevel=2)
    p.tube((0, 12, 0), "y", 12, 66, "Steel", 28, bevel=2)
    p.bolt((0, -21, 0), "y", 10, "Nickel", -1)
    for y in (-10, 10):
        p.block((ARM / 2, y, 0), (ARM + 24, 5, 21), "Nitrided steel", 10, 1, "y")
    p.tube((ARM, 0, 0), "y", 10, 14, "Brass", 28, bevel=1)
    p.tube((ARM, 0, 0), "y", 4, 32, "Nickel", 14, bevel=1)
    p.tube((125, -6, 0), "y", 25, 66, "Blue knob", 36, bevel=8)
    for y in (-24, 6):
        p.tube((125, y, 0), "y", 25.5, 3, "Cobalt", 32)
    p.tube((125, -39, 0), "y", 15, 4, "Cobalt", 32, bevel=1)
    p.bar((116, -42, 0), (134, -42, 0), 2, "Stripe")
    obj(p, PIVOT, "lever")
    p = part("Speeder_seat", GOV, "lever")
    p.tube((0, 0, 0), "z", 41, 14, "Gold", 48, 8, 2)
    p.tube((0, 0, 18), "z", 26, 22, "Steel", 32, bevel=2)
    p.tube((0, 0, -9), "z", 31, 8, "Burnished", 32, bevel=1)
    obj(p, (GX, 0, 247), "preload")
    spring(
        "Speeder_spring", GOV, "spring", (GX, 0, 115), "z", 28, 4.6, 6.4, 120, "speeder"
    )
    p = part("Valve_stem", GOV, "valve")
    p.tube((0, 0, -35), "z", 9.5, 310, "Chromium", 24, bevel=2)
    p.tube((0, 0, 108), "z", 38, 12, "Gold", 36, bevel=2)
    p.tube((0, 0, 99), "z", 24, 10, "Burnished", 24, bevel=2)
    p.tube((0, 0, 69), "z", 40, 12, "Steel", 40, bevel=2)
    p.tube((0, 0, 76), "z", 30, 6, "Nickel", 32)
    for i in range(12):
        a = i * TAU / 12
        p.tube((34 * cos(a), 34 * sin(a), 79), "z", 4.7, 7, "Nickel", 10, bevel=3)
    p.tube((0, 0, 85), "z", 39, 7, "Chromium", 32, bevel=2)
    p.tube((0, 0, VALVE), "z", 25, 17, "Coral", 44, bevel=1.4)
    for h in [VALVE + 6, VALVE - 6]:
        p.tube((0, 0, h), "z", 25.4, 2, "Gold", 40, bevel=0.6)
    for h in (-188, -13):
        p.tube((0, 0, h), "z", 25, 18, "Nickel", 36, bevel=2)
    obj(p, (GX, 0, 0), "valve")
    p = part("Pilot_sleeve", GOV, "valve")
    for lo, hi in [(-207, -104), (-88, 5)]:
        p.tube(
            (0, 0, (lo + hi) / 2),
            "z",
            40,
            hi - lo,
            "Nickel",
            56,
            26,
            1,
            (-0.32, pi + 0.32),
            "Bright edge",
        )
    for z1, z2, m in [(-171, VALVE - 9, "Oil"), (VALVE + 9, -35, "Return")]:
        p.tube((0, 0, (z1 + z2) / 2), "z", 24, z2 - z1, m, 32, 14, 0, (0.05, pi - 0.05))
    for z1 in (VALVE - 10, VALVE + 10):
        for s in (-1, 1):
            p.block((s * 34, -11, z1), (19, 10, 4), "Aqua", 1, 1)
    obj(p, (GX, 0, 0))
    carrier = axis("Flyweight_carrier", GOV, "carrier", (GX, 0, 0))
    p = part("Drive_cup", GOV, "carrier")
    p.tube((0, 0, 21), "z", 104, 15, "Enamel", 64, 29, 3)
    p.tube((0, 0, 10), "z", 92, 9, "Nickel", 64, 26, 1)
    for s in [-1, 1]:
        for y in [-19, 19]:
            p.block((s * 80, y, 40), (30, 9, 43), "Nitrided steel", 10, 2, "y")
        p.tube((s * 80, 0, 48), "y", 10, 54, "Nickel", 20, bevel=2)
        p.bolt((s * 80, -28, 48), "y", 7, "Steel", -1)
    obj(p, parent=carrier)
    for s, lbl in [(-1, "L"), (1, "R")]:
        p = part("Flyweight_" + lbl, GOV, "flyweights")
        p.block((-26 * s, 0, 0), (78, 22, 15), "Bronze", 7, 2, "y")
        p.tube((-60 * s, 0, 5), "y", 10, 26, "Chromium", 20, bevel=1)
        p.block((0, 0, 39), (21, 26, 94), "Bronze", 9, 3, "y")
        p.block((0, 0, 83), (42, 54, 66), "Gold", 12, 5, "y")
        p.block((0, -27, 85), (25, 4, 44), "Burnished", 8, 1, "y")
        p.tube((0, -30, 85), "y", 7, 4, "Nickel", 16, bevel=1)
        p.tube((0, 0, 0), "y", 16, 28, "Brass", 24, 9, 1)
        obj(p, (s * 80, 0, 48), "weight" + lbl, carrier)
    pump()


def pump():
    p = part("Pump_body", PUMP, "pump")
    p.block((-462, 27, -196), (108, 46, 158), "Slate", 44, 5, "y")
    p.block((-462, 6, -196), (98, 9, 149), "Cast alloy", 44, 3, "y")
    for x in (-503, -422):
        for h in [-225, -167]:
            p.bolt((x, 0, h), "y", 6, "Nickel", -1)
    for z in [-167, -225]:
        p.tube((-462, -12, z), "y", 11, 49, "Nickel", 24, bevel=2)
        p.bolt((-462, -37, z), "y", 8, "Steel", -1)
    p.block((-439, 0, -302), (176, 74, 30), "Slate", 9, 2)
    p.block((-439, -39, -299), (158, 5, 15), "Oil", 4, 1, "y")
    p.bar((-463, 0, -285), (-463, 0, -263), 11, "Steel")
    obj(p)
    for i, z in enumerate([-167, -225]):
        p = part("Pump_gear_" + str(i + 1), PUMP, "pump")
        p.gear(
            (0, 0, 0), "y", 29, 14, 21, "Bronze" if i else "Aluminum", 11, pi * i / 14
        )
        p.tube((0, 0, 0), "y", 17, 26, "Steel", 30, 11, 2)
        for j in range(6):
            a = j * TAU / 6
            p.tube((21 * cos(a), -11, 21 * sin(a)), "y", 3, 2, "Graphite", 12)
        obj(p, (-462, -12, z), "pump" + str(i))
    p = part("Boost_passage", OIL, "pressure")
    p.bar((-425, 0, -168), (GX - 31, 0, -168), 12, "Oil", 24)
    for x in (-422, GX - 55):
        p.tube((x, 0, -168), "x", 17, 20, "Nickel", 12, bevel=2)
    obj(p)
    p = part("Drain_passage", OIL, "drain")
    p.hose(
        [
            (-370, 0, -43),
            (-510, 0, -43),
            (-543, 0, -46),
            (-555, 0, -64),
            (-555, 0, -266),
            (-546, 0, -288),
            (-521, 0, -292),
        ],
        10,
        "Return",
        16,
        6,
    )
    for z in (-78, -257):
        p.tube((-555, 0, z), "z", 15, 19, "Steel", 12, bevel=2)
    p.tube((GX - 64, 0, -43), "x", 17, 27, "Nickel", 12, bevel=2)
    obj(p)
    p = part("Servo_line", OIL, "line")
    pts = [
        (-306, 0, VALVE),
        (-196, 0, VALVE),
        (-153, 0, -93),
        (-139, 0, -74),
        (-139, 0, -26),
        (-129, 0, -3),
        (-101, 0, 0),
    ]
    p.hose(pts, 14, "Trapped oil", 20, 6)
    for x in (-273, -249, -185):
        p.tube((x, 0, VALVE), "x", 21, 18, "Nickel", 8, bevel=3)
    p.tube((-139, 0, -46), "z", 20, 19, "Nickel", 8, bevel=2)
    obj(p)


def oil():
    for name, path, material, n in [
        ("Pressure", SUPPLY, "Flow in", 11),
        ("Return", RETURN, "Flow out", 14),
        ("Bypass", BYPASS, "Aqua", 5),
    ]:
        for j in range(n):
            p = part(name + "_arrow_" + str(j + 1), MOTION, "flow")
            # Chevron points along the +X axis. All arrows follow the same centerline.
            for sign in (-1, 1):
                p.bar((-9, 0, sign * 9), (7, 0, 0), 4.4, material, 9)
            o = obj(p, m="flow")
            o["path"] = name
            o["index"] = j
            o["count"] = n


def ball_mesh(p, c, r, ma):
    last = None
    for i in range(11):
        a = pi * (i + 0.01) / 10.02
        ring = p.loop(
            [
                Vector(c)
                + Vector(
                    (
                        r * sin(a) * cos(j * TAU / 16),
                        r * sin(a) * sin(j * TAU / 16),
                        r * cos(a),
                    )
                )
                for j in range(16)
            ]
        )
        if last:
            p.link(ring, last, ma)
        last = ring


def details():
    # Enlarged side branch showing the pressure limiter returning to the inlet.
    p = part("Relief_loop", PUMP, "relief")
    p.hose(
        [(-400, -4, -168), (-400, -42, -168), (-400, -48, -195), (-400, -48, -216)],
        6,
        "Oil",
        16,
    )
    p.hose(
        [
            (-400, -48, -229),
            (-400, -48, -259),
            (-421, -48, -269),
            (-453, -48, -269),
            (-462, -21, -269),
            (-462, 0, -269),
        ],
        6,
        "Oil",
        16,
    )
    p.tube(
        (-400, -48, -222),
        "z",
        17,
        59,
        "Steel",
        44,
        13,
        1,
        (-0.2, pi + 0.2),
        "Bright edge",
    )
    for z in (-252, -193):
        p.tube((-400, -48, z), "z", 17, 6, "Bronze", 8, 7, 1)
    p.tube((-400, -48, -206), "z", 13, 6, "Brass", 32, 7, 1, (-0.2, pi + 0.2))
    ball_mesh(p, (-400, -48, -218), 9, "Coral")
    obj(p)
    spring(
        "Relief_spring", PUMP, "relief", (-400, -48, -247), "z", 7, 1.55, 4, 21, None
    )
