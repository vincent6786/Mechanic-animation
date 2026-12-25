"""Exploded teaching assemblies. All drawing coordinates in mm."""

from common import *

SYS = "71  Hydraulic circuit"
MASTER = "72  Toe pedal and master"
DISC = "73  Left brake section"
PARK = "74  Parking valve"
TAXI = "75  Differential braking"
CAM = "76  Studio"
ORIGINS = {
    SYS: (0, 0, 0),
    MASTER: (0, 1200, 0),
    DISC: (0, 2400, 0),
    PARK: (0, 3600, 0),
    TAXI: (0, 5000, 0),
}
NAMES = {k: v + "_mount" for k, v in zip(ORIGINS, ["System", "Master", "Disc", "Park", "Taxi"])}
HALF = (-pi / 2, pi / 2)
ZERO = (0, 0, 0)
DRIVEN = []


def setup():
    FINISH.update(
        {
            "Body": ("395674", 0.43, 0.35),
            "Edge": ("d4e0e5", 0.5, 0.28),
            "Black": ("152532", 0.2, 0.47),
            "Pale": ("f9dcc3", 0.42, 0.28),
            "L": ("42c9ff", 0.26, 0.3),
            "R": ("ff9739", 0.23, 0.29),
            "Pad": ("954528", 0.22, 0.63),
            "Clamp": ("bf5934", 0.57, 0.28),
            "Line": ("506780", 0.42, 0.38),
            "RubberBlue": ("222b37", 0.06, 0.68),
            "Wash": ("71ebc0", 0.28, 0.32),
            "Dark": ("0c1722", 0.15, 0.56),
        }
    )
    palette()
    for k in ["L", "R", "Wash"]:
        n = MATS[k].node_tree.nodes["Principled BSDF"]
        n.inputs["Emission Color"].default_value = MATS[k].diffuse_color
        n.inputs["Emission Strength"].default_value = 0.58


def finish(p, c=ZERO, d=None, route=None, parent=None):
    o = p.finish(c)
    if d:
        o["drive"] = d
        DRIVEN.append(o)
    if route:
        o["route"] = route
    if parent:
        o.parent = parent
    return o


def hose(group, name, pts, key, r=6, parent=None):
    p = Part(name, group, key)
    p.hose(pts, r, key[-1], 14, 6)
    finish(p, route=key, parent=parent)
    # Raised indicators transfer the pressure cue to native and interchange files.
    if group in (SYS, PARK):
        indicator = Part(name + "_pressure", group, key)
        ball(indicator, ZERO, [1.55 * r] * 3, "Ceramic", 12)
        idx = 14 * (33 if key.startswith("link") else 15 if group == SYS else 6)
        center = sum((Vector(v) for v in p.verts[idx : idx + 14]), Vector(ZERO)) / 14
        finish(indicator, center, key, parent=parent)


def tire(p, r=1):
    profile = [(-26, 67), (-42, 71), (-52, 87), (-53, 104), (-49, 125), (-41, 135), (-33, 139)]
    for x in [-21, 0, 21]:
        profile.extend([(x - 3, 140), (x - 2, 135), (x + 2, 135), (x + 3, 140)])
    profile.extend([(33, 139), (41, 135), (49, 125), (53, 104), (52, 87), (42, 71), (26, 67)])
    p.wheel(ZERO, "x", [(x * r, y * r) for x, y in profile], "RubberBlue", 64)
    p.tube(ZERO, "x", 74 * r, 74 * r, "Steel", 56, inner=44 * r, bevel=3 * r)
    p.tube(ZERO, "x", 47 * r, 51 * r, "Body", 48, bevel=2 * r)
    for s in [-1, 1]:
        p.tube((s * 39 * r, 0, 0), "x", 78 * r, 7 * r, "Edge", 56, inner=67 * r, bevel=r)
        p.tube((s * 32 * r, 0, 0), "x", 25 * r, 24 * r, "Nickel", 32, bevel=2 * r)
        for i in range(3):
            a = TAU * i / 3
            p.bolt((s * 37 * r, 55 * r * sin(a), 55 * r * cos(a)), "x", 6 * r, "Brass", s)
    # Painted witness stripe makes wheel motion visible.
    p.block((0, 0, 140 * r), (72 * r, 9 * r, 2 * r), "Porcelain", r, 0.3)
    for s in [-1, 1]:
        p.tube(
            (s * 50 * r, 0, 0),
            "x",
            125 * r,
            9 * r,
            "Ceramic",
            7,
            inner=86 * r,
            arc=(pi / 2 - 0.05, pi / 2 + 0.05),
            cut="Ceramic",
        )


def system():
    for side, s in [("L", -1), ("R", 1)]:
        for who, x in [("pilot", -308 + s * 91), ("copilot", 308 + s * 91)]:
            p = Part(who + "_toe_" + side, SYS, who + side)
            p.block((0, 0, 62), (110, 23, 136), "Edge", 14, 3, "y")
            p.block((0, -13, 62), (95, 12, 122), "Rubber", 10, 2, "y")
            for z in range(15, 117, 15):
                p.block((0, -21, z), (82, 6, 5), "Line", 2, 1, "y")
            p.block((0, -22, 117), (80, 5, 8), side, 2, 1, "y")
            p.tube(ZERO, "x", 15, 139, "Steel", 24, bevel=3)
            for h in [-1, 1]:
                p.bolt((h * 68, 0, 0), "x", 9, "Brass", h)
            p.bar((0, 5, 98), (0, 58, 98), 10, "Nickel")
            finish(p, (x, -29, 108), who + side)
            p = Part(who + "_hydraulics_" + side, SYS, "master")
            p.tube((x, 41, 141), "z", 25, 136, "Body", 32, bevel=4)
            for z in [77, 185, 205]:
                p.tube((x, 41, z), "z", 29, 13, "Steel", 24, bevel=2)
            p.tube((x, 41, 62), "z", 14, 23, "Bronze", 6, bevel=1)
            p.bar((x, 41, 124), (x, -29, 108), 13, "Nickel")
            p.tube((x, 41, 225), "z", 12, 33, "Brass", 8)
            finish(p)
            if who == "copilot":
                p = Part("Reservoir_" + side, SYS, "reservoir")
                p.wheel(
                    (x, 41, 263),
                    "z",
                    [(-27, 14), (-19, 37), (21, 37), (25, 33), (25, 5), (-27, 5)],
                    "Ceramic",
                    32,
                )
                p.tube((x, 41, 290), "z", 39, 13, "Graphite", 32, bevel=3)
                p.tube((x, 41, 298), "z", 12, 7, "Nickel", 8)
                p.block((x, 3, 260), (34, 5, 9), side)
                finish(p)
        x = -308 + s * 91
        y = 308 + s * 91
        h = 322 + (1 - s) * 20
        hose(
            SYS,
            "Series_" + side,
            [
                (y, 41, 58),
                (y, 55, 19),
                (y - 56, 88, 14),
                (y - 79, 98, 70),
                (y - 79, 98, h - 28),
                (y - 146, 98, h),
                (x + 60, 65, h),
                (x, 41, h - 20),
                (x, 41, 239),
            ],
            "link" + side,
            7,
        )
        z = 44 + 26 * s
        hose(
            SYS,
            "Supply_" + side,
            [
                (x, 41, 56),
                (x, 41, z - 37),
                (x + 54, -4, z - 53),
                (s * 52 - 28, -14, z - 53),
                (s * 52, -12, z - 64),
                (s * 52, -12, -61),
            ],
            "in" + side,
            8,
        )
        w = 505 * s
        hose(
            SYS,
            "Brake_line_" + side,
            [
                (s * 52, -12, -159),
                (s * 52, -12, -218),
                (s * 110, -25, -237),
                (s * 303, -25, -237),
                (s * 343, -25, -207),
                (s * 358, -25, -173),
                (s * 390, -39, -173),
            ],
            "out" + side,
            9,
        )
        p = Part("Wheel_" + side, SYS, "wheel" + side)
        tire(p)
        p.tube((-s * 68, 0, 0), "x", 97, 11, "Nickel", 64, inner=44, bevel=2)
        p.tube((-s * 54, 0, 0), "x", 53, 24, "Steel", 48, inner=38)
        finish(p, (w, 10, -195), "rim" + side)
        p = Part("Caliper_" + side, SYS, "caliper")
        p.block((w - s * 89, -49, -173), (44, 79, 88), "Clamp", 16, 3, "x")
        p.tube((w - s * 110, -49, -173), "x", 32, 22, "Steel", 32, bevel=3)
        for i in [-1, 1]:
            p.bolt((w - s * 112, -49, -173 + 34 * i), "x", 7, "Nickel", -s)
        p.tube((w - s * 123, -49, -173), "x", 18, 9, side, 32, bevel=2)
        finish(p)
    p = Part("Parking_manifold", SYS, "valve")
    p.block((0, 0, -110), (167, 94, 87), "Body", 11, 3, "y")
    for s in [-1, 1]:
        for z in [-62, -158]:
            p.tube((s * 52, -12, z), "z", 17, 25, "Brass", 6, bevel=2)
        for z in [-139, -81]:
            p.bolt((s * 65, -48, z), "y", 6, "Nickel", -1)
    p.tube((0, -52, -110), "y", 29, 22, "Nickel", 32, bevel=3)
    finish(p)
    p = Part("Parking_index", SYS, "valve")
    p.bar(ZERO, (0, 0, 56), 9, "Steel")
    p.block((0, 0, 57), (33, 26, 26), "Wash", 6)
    finish(p, (0, -73, -110), "arm")


def master():
    p = Part("Pedal_mount", MASTER, "pivot")
    p.block((-288, 12, -125), (200, 128, 24), "Body", 9, 3)
    for x in [-360, -216]:
        for y in [-29, 53]:
            p.bolt((x, y, -114), "z", 9)
    p.tube((-284, 0, -87), "y", 33, 120, "Steel", 32, bevel=4)
    p.bar((-284, 55, -87), (-284, 55, -119), 23, "Nickel")
    finish(p)
    p = Part("Toe_plate", MASTER, "toe")
    p.bar(ZERO, (0, 0, 190), 17, "Steel", 24)
    p.block((0, 0, 173), (24, 152, 170), "Edge", 17, 4, "x")
    p.block((-14, 0, 175), (15, 141, 151), "Rubber", 14, 3, "x")
    for z in range(114, 242, 16):
        p.block((-24, 0, z), (8, 125, 7), "Line", 3, 1, "x")
    p.tube((0, -64, 0), "y", 19, 21, "Brass", 8, bevel=2)
    p.tube((0, 0, 112), "y", 21, 162, "Steel", 24, bevel=3)
    p.bolt((0, -81, 112), "y", 13, "Bronze", -1)
    finish(p, (-284, 0, -87), "toe")
    p = Part("Master_body", MASTER, "master")
    for x, r, length, mat in [
        (-18, 66, 322, "Body"),
        (-157, 76, 42, "Edge"),
        (110, 75, 37, "Steel"),
        (76, 71, 13, "Bronze"),
    ]:
        p.tube((x, 0, 25), "x", r, length, mat, 40, inner=51, bevel=2, arc=HALF, cut="Pale")
    p.tube((-184, 0, 25), "x", 58, 23, "Nickel", 36, inner=21, bevel=3)
    p.tube((156, 0, 25), "x", 62, 29, "Steel", 32, inner=15, bevel=2)
    p.tube((188, 0, 25), "x", 31, 48, "Bronze", 6, inner=12, bevel=2)
    p.tube((209, 0, 25), "x", 23, 14, "Nickel", 24, bevel=2)
    p.tube((-80, 0, 99), "z", 23, 43, "Brass", 6, bevel=2)
    finish(p)
    hose(
        MASTER,
        "To_valve",
        [(209, 0, 25), (260, 0, 25), (296, 0, 9), (316, 0, -69), (395, 0, -90)],
        "inL",
        11,
    )
    hose(
        MASTER, "From_copilot", [(-80, 0, 119), (-80, 0, 151), (-36, 0, 165), (145, 0, 165)], "linkL", 9
    )
    p = Part("Master_piston", MASTER, "ram")
    p.tube((-186, 0, 25), "x", 15, 195, "Chromium", 32, bevel=2)
    p.tube((-68, 0, 25), "x", 48, 61, "Nickel", 32, bevel=3)
    for x in [-88, -53]:
        p.tube((x, 0, 25), "x", 51, 10, "Rubber", 32, bevel=1)
    p.tube((-12, 0, 25), "x", 50, 56, "Bronze", 32, bevel=2)
    p.tube((9, 0, 25), "x", 51, 9, "Black", 32, bevel=1)
    finish(p, ZERO, "ram")
    p = Part("Compression_spring", MASTER, "spring")
    p.hose(
        [(125 * u, 27 * cos(u * TAU * 7), 27 * sin(u * TAU * 7)) for u in samples(0, 1, 119)],
        3.8,
        "Edge",
        10,
        2,
    )
    finish(p, (16, 0, 25), "spring")
    p = Part("Master_fluid", MASTER, "fluid")
    p.tube((62.5, 0, 0), "x", 49, 125, "L", 32, inner=31, arc=HALF, cut="L")
    finish(p, (16, 0, 25), "fluid", "inL")


def disc():
    # Lining faces x = +/- 15 when seated. Clearance exaggerated for visibility.
    p = Part("Rotor", DISC, "disc")
    p.tube((0, 0, -51), "x", 191, 30, "Nickel", 96, inner=93, bevel=3)
    for r in [111, 120, 141, 166, 174, 184]:
        for s in [-1, 1]:
            p.tube((s * 15, 0, -51), "x", r, 1, "Steel", 84, inner=r - 1)
    p.tube((33, 0, -51), "x", 102, 65, "Steel", 56, inner=81, bevel=3)
    p.tube((73, 0, -51), "x", 115, 20, "Body", 56, inner=32, bevel=3)
    for a in samples(0, TAU, 3)[:-1]:
        p.bolt((57, 66 * cos(a), -51 + 66 * sin(a)), "x", 14, "Brass", -1)
        p.bolt((83, 66 * cos(a), -51 + 66 * sin(a)), "x", 14, "Nickel", 1)
    p.tube((0, 0, -51), "x", 192, 24, "Ceramic", 9, inner=187, arc=(0.1, 0.27), cut="Ceramic")
    finish(p, (0, 0, 0), "discL")
    # Move the local pivot onto the wheel axle.
    ob = DRIVEN[-1]
    for v in ob.data.vertices:
        v.co.z += 0.051
    ob.location.z = -0.051
    p = Part("Bearing_axis", DISC, "axle")
    p.tube((14, 0, -51), "x", 31, 304, "Steel", 40, bevel=4)
    p.tube((-121, 0, -51), "x", 52, 32, "Body", 32, bevel=3)
    p.tube((-145, 0, -51), "x", 37, 24, "Bronze", 6, bevel=3)
    for z in [68, 134]:
        p.tube((-121, 71, z), "x", 11, 201, "Nickel", 24, bevel=2)
    p.bar((-121, 0, -51), (-121, 71, 134), 18, "Body")
    finish(p)
    p = Part("Floating_caliper", DISC, "bridge")
    for x, r, length, mat in [(-139, 74, 154, "Body"), (-80, 79, 20, "Clamp"), (-188, 79, 32, "Steel")]:
        p.tube((x, 0, 95), "x", r, length, mat, 48, inner=54, bevel=2, arc=HALF, cut="Pale")
    p.tube((-216, 0, 95), "x", 72, 29, "Body", 36, inner=12, bevel=3)
    p.tube((-241, 0, 95), "x", 28, 36, "Bronze", 6, bevel=3)
    p.block((-113, 0, 176), (82, 169, 34), "Clamp", 9, 2)
    p.block((12, 0, 190), (181, 169, 37), "Clamp", 12, 3)
    p.block((81, 0, 138), (38, 169, 126), "Clamp", 10, 2, "x")
    p.block((57, 0, 100), (14, 162, 88), "Steel", 9, 2, "x")
    p.block((41, 0, 100), (18, 138, 70), "Pad", 10, 2, "x")
    for y in [-59, 59]:
        p.bolt((-154, y, 184), "x", 13, "Nickel", -1)
        p.bolt((103, y, 184), "x", 13, "Steel", 1)
        p.tube((-26, y, 184), "x", 12, 242, "Nickel", 16, bevel=2)
    finish(p, ZERO, "bridgeL")
    p = Part("Flexible_inlet", DISC, "fluid")
    p.hose([(-251, 0, 95), (-288, 0, 95), (-317, 0, 144), (-326, 0, 219)], 11, "L", 14, 7)
    finish(p, ZERO, "bridgeL", "outL")
    p = Part("Wheel_pressure", DISC, "fluid")
    p.tube((24, 0, 0), "x", 53, 48, "L", 36, inner=1, arc=HALF, cut="L")
    finish(p, (-202, 0, 95), "chamberL", "outL")
    p = Part("Piston_and_pressure_plate", DISC, "pad")
    p.tube((-109, 0, 95), "x", 52, 90, "Edge", 40, bevel=3)
    for x in [-144, -130]:
        p.tube((x, 0, 95), "x", 54, 7, "Black", 40, bevel=1)
    p.block((-58, 0, 100), (16, 162, 88), "Steel", 9, 2, "x")
    p.block((-41, 0, 100), (18, 138, 70), "Pad", 10, 2, "x")
    finish(p, ZERO, "padL")


def parking():
    p = Part("Lever_bracket", PARK, "console")
    p.block((-309, 38, 15), (130, 43, 177), "Body", 15, 3, "y")
    for i in [-1, 1]:
        for j in [-1, 1]:
            p.bolt((-309 + i * 48, 15, 15 + j * 69), "y", 8, "Nickel", -1)
    p.tube((-309, -13, 15), "y", 42, 72, "Steel", 36, bevel=3)
    finish(p)
    p = Part("Park_lever", PARK, "lever")
    p.bar(ZERO, (99, 0, 89), 13, "Nickel", 24)
    p.tube((99, 0, 89), "y", 27, 129, "Black", 32, bevel=4)
    for i in [-1, 1]:
        p.tube((99, i * 59, 89), "y", 28, 10, "Wash", 32, bevel=2)
    p.bar(ZERO, (0, 0, 27), 11, "Steel")
    p.bolt((0, -12, 27), "y", 7, "Bronze", -1)
    p.bolt((0, -17, 0), "y", 18, "Brass", -1)
    finish(p, (-309, -65, 15), "handle")
    p = Part("Bowden", PARK, "cable")
    p.bar((-309, -80, 42), (190, -85, 37), 4, "Edge")
    finish(p, ZERO, "wire")
    p = Part("Sheath", PARK, "cable")
    p.bar((-239, -78, 37), (-36, -78, 37), 11, "Hose")
    for x in [-230, -54]:
        p.tube((x, -78, 37), "x", 15, 27, "Bronze", 8, bevel=2)
    finish(p)
    p = Part("Two_channel_body", PARK, "valve")
    p.block((190, 28, 0), (321, 76, 162), "Body", 20, 4, "y")
    for x in [46, 334]:
        for z in [-60, 60]:
            p.bolt((x, -12, z), "y", 8, "Edge", -1)
    p.tube((190, -40, 10), "y", 23, 67, "Steel", 28, bevel=2)
    finish(p)
    p = Part("Valve_crank", PARK, "arm")
    p.bar(ZERO, (0, 0, 27), 11, "Edge")
    p.bolt((0, -9, 27), "y", 8, "Brass", -1)
    p.tube(ZERO, "y", 16, 23, "Wash", 24, bevel=2)
    finish(p, (190, -76, 10), "arm")
    for s, k in [(-1, "L"), (1, "R")]:
        x = 190 + 79 * s
        p = Part("Valve_bore_" + k, PARK, "valve")
        for j in [-1, 1]:
            p.tube((x, -16, 93 * j), "z", 28, 39, "Bronze", 6, inner=14, bevel=3)
            p.tube((x, -16, 63 * j), "z", 30, 35, "Steel", 24, inner=14, bevel=3)
        finish(p)
        for sign, name in [(1, "in"), (-1, "out")]:
            hose(
                PARK,
                name + k,
                [
                    (x, -16, sign * 5),
                    (x, -16, sign * 137),
                    (x + 25 * s, -16, sign * 172),
                    (x + 95 * s, -16, sign * 174),
                ],
                name + k,
                12,
            )
        p = Part("Return_symbol_" + k, PARK, "gate")
        p.block((0, 0, 0), (39, 15, 15), "Wash", 4, 2, "y")
        finish(p, (x - 39, -43, 0), "gate")


def taxi():
    # Plan view of the three contact points, with a stationary reference line.
    p = Part("Straight_ahead", TAXI, "track")
    for y in range(-430, 490, 85):
        p.block((0, y, -109), (8, 49, 6), "Bronze", 2)
    for s in [-1, 1]:
        p.block((s * 534, 5, -109), (5, 922, 6), "Line")
        for y in range(-415, 430, 75):
            p.block((s * 515, y, -109), (38, 3, 6), "Line")
    finish(p)
    p = Part("Gear_frame", TAXI, "struts")
    p.block((0, 0, 84), (257, 120, 72), "Body", 26, 4)
    for s in [-1, 1]:
        p.bar((s * 86, 0, 85), (s * 300, 0, 0), 19, "Edge")
        p.bar((s * 278, 0, 8), (s * 348, 0, 0), 16, "Nickel")
        p.bar((s * 88, 16, 83), (s * 87, 360, 78), 10, "Steel")
        p.bar((s * 87, 360, 78), (0, 430, 78), 10, "Steel")
    p.bar((-87, 180, 83), (87, 180, 83), 13, "Edge")
    p.tube((0, 430, 83), "z", 34, 64, "Steel", 32, bevel=4)
    p.bolt((0, 430, 114), "z", 19, "Brass")
    obj = finish(p, (0, -174, 0), "turn")
    for s, k in [(-1, "L"), (1, "R")]:
        p = Part("Taxi_main_" + k, TAXI, "wheel" + k)
        tire(p, 0.72)
        finish(p, (s * 345, 0, 0), "rim" + k, parent=obj)
        p = Part("Brake_force_" + k, TAXI, "out" + k)
        p.solid(
            ZERO,
            "z",
            [(-39, -132), (0, -201), (39, -132), (15, -132), (15, 0), (-15, 0), (-15, -132)],
            9,
            k,
        )
        finish(p, (s * 345, -116, 15), "out" + k, parent=obj)
        p = Part("Brake_cuff_" + k, TAXI, "out" + k)
        p.block((s * 293, -21, 34), (29, 53, 58), k, 7)
        finish(p, route="out" + k, parent=obj)
    p = Part("Trailing_fork", TAXI, "nose")
    for s in [-1, 1]:
        p.bar(ZERO, (s * 39, -71, -55), 10, "Edge")
        p.bar((s * 39, -71, -55), (s * 39, -108, -59), 10, "Edge")
    p.bar((-48, -108, -59), (48, -108, -59), 10, "Bronze")
    wheel = Part("Nose_roller", TAXI, "nose")
    tire(wheel, 0.45)
    fork = finish(p, (0, 430, 62), "caster", parent=obj)
    finish(wheel, (0, -108, -59), parent=fork)
