"""Four seats, twin sticks on nested pivots, rudder pedals, toe brakes and an illustrative glass panel."""

from common import *

FACE = Matrix.Rotation(pi / 2, 3, "X")


def legend(name, words, x, y, z, size):
    return label(name, words, PANEL, "Placard", S(x, y, z), FACE, size, "Display white")


def seating():
    p = Part("Cabin_floor", CABIN, "Cabin floor")
    p.block(S(0, 2415, 729), (805, 1950, 29), "Leather", 14, 3)
    for s in (-1, 1):
        p.block(S(446 * s, 2400, 780), (89, 1740, 34), "Leather", 10, 3)
    p.finish()
    for s in (-1, 1):
        for i in (0, 1):
            x = s * (269 - i * 16)
            t = 2410 + 723 * i
            z = 811 + i * 35
            p = Part(
                "Seat_" + ("front" if i == 0 else "rear") + ("_L" if s < 0 else "_R"),
                CABIN,
                "Seat and harness",
            )
            p.block(S(x, t, z), (398, 429, 103), "Leather", 47, 19)
            p.block(S(x, t - 2, z + 39), (275, 378, 49), "Seat insert", 23, 10)
            for k in (-1, 1):
                p.block(S(x + k * 160, t, z + 53), (61, 391, 62), "Leather", 29, 12)

            def back(u, v, h):
                return S(x + u, t + 177 + h * 0.212 + v, z + h)

            for u, w, h, d, mat in [
                (0, 371, 488, 0, "Leather"),
                (0, 253, 430, -35, "Seat insert"),
                (0, 209, 152, -1, "Leather"),
            ]:
                a = len(p.verts)
                p.block(back(u, d, 283 if h > 160 else 572), (w, 81, h), mat, 35, 10, "y")
                for q in range(a, len(p.verts)):
                    v = Vector(p.verts[q])
                    v.y -= (v.z - z - (283 if h > 160 else 572)) * 0.212
                    p.verts[q] = v
            for k in (-1, 1):
                p.hose([back(k * 146, -39, h) for h in (61, 204, 406, 464)], 3, "Seat piping", 8, 3)
                p.hose(
                    [
                        back(k * 92, -57, 520),
                        back(k * 99, -88, 483),
                        back(k * 59, -112, 268),
                        back(21 * k, -149, 114),
                        S(x + k * 154, t + 25, z + 100),
                    ],
                    12,
                    "Graphite",
                    8,
                    3,
                )
            p.block(back(0, -159, 108), (62, 22, 52), "Steel", 8, 3, "y")
            p.block(back(0, -175, 108), (32, 14, 27), "Vermilion", 6, 3, "y")
            p.finish()


def instruments():
    p = Part("Instrument_panel", PANEL, "Instrument panel")
    p.block(S(0, 1694, 1125), (990, 149, 316), "Graphite", 83, 8, "y")
    p.block(S(0, 1690, 1248), (798, 165, 207), "Graphite", 94, 7, "y")
    p.block(S(0, 1684, 1317), (533, 153, 141), "Bezel", 66, 5, "y")
    p.block(S(0, 1662, 1383), (428, 204, 23), "Hose", 11, 3, "y")
    p.block(S(0, 1741, 1020), (878, 86, 116), "Bezel", 29, 7, "y")
    for a in (-1, 0, 1):
        c = S(102 * a, 1783, 1320)
        p.tube(c, "y", 47, 23, "Bezel", 36, bevel=5)
        p.tube(c - Y * 13, "y", 40, 4, "Steel", 32)
        p.tube(c - Y * 16, "y", 36, 3, "Screen", 32)
        for f in samples(0, TAU, 16)[:-1]:
            d = X * sin(f) + Z * cos(f)
            p.bar(c - Y * 19 + 26 * d, c - Y * 19 + 33 * d, 1.2, "Display white", 6)
        p.bar(c - Y * 20, c + X * (15 * a - 2) - Y * 20 + Z * 17, 1.4, "Display white", 8)
        if a == 0:
            p.tube(c - Y * 21, "y", 24, 3, "Artificial sky", 24)
            p.block(c - Y * 24 - Z * 9, (38, 3, 15), "Terrain", 3, 1, "y")
            p.bar(c - Y * 26 - X * 21, c - Y * 26 + X * 21, 2, "Flaps", 8)
    # circuit breakers, switch row and flap position lights
    for a in range(14):
        c = S(-373 + a * 23, 1791, 1011)
        p.block(c, (18, 22, 33), "Vermilion" if a < 2 else "Steel", 3, 1, "y")
        p.block(c - Y * 13 + Z * 6, (13, 5, 9), "Display white", 2, 1, "y")
    for i in range(12):
        for h in (-1, 1):
            p.tube(S(139 + i * 20, 1797, 1011 + 11 * h), "y", 7, 23, "Graphite", 10, bevel=1)
    for k in range(10):
        p.block(S(0, 1795, 1083 + k * 18), (51, 38, 16), "Hose", 3, 1, "y")
        p.block(S(11, 1816, 1084 + k * 18), (16, 3, 3), "Display white", 1, 0.3, "y")
    p.finish()
    for s in (-1, 1):
        x = s * 232
        p = Part(
            "Flight_display" if s < 0 else "Map_display",
            PANEL,
            "Pilot display" if s < 0 else "Map display",
        )
        p.block(S(x, 1787, 1161), (378, 55, 245), "Bezel", 16, 4, "y")
        p.block(S(x, 1818, 1161), (304, 8, 193), "Screen", 5, 1, "y")

        def rect(u, h, w, b, m, depth=1824):
            p.block(S(x + u, depth, 1161 + h), (w, 2, b), m, 0.55, 0.2, "y")

        def dot(u, h, r, m, depth=1827, inner=0):
            p.tube(S(x + u, depth, 1161 + h), "y", r, 1.6, m, 32, inner=inner)

        if s < 0:
            rect(0, 49, 172, 65, "Artificial sky")
            rect(0, -21, 172, 75, "Terrain")
            rect(0, 16, 171, 2, "Display white", 1827)
            for j in range(-3, 4):
                rect(0, 16 + j * 10, 22 if j % 2 else 38, 1, "Display white", 1827)
            for d in (-1, 1):
                rect(d * 104, 10, 41, 132, "Seam")
                for j in range(11):
                    rect(91 * d, -42 + 10 * j, 9 if j % 2 else 14, 1.4, "Display white", 1827)
                rect(d * 106, 11, 48, 16, "Screen", 1830)
                rect(d * 30, 15, 28, 4, "Amber", 1830)
            dot(0, -47, 43, "Screen")
            dot(0, -47, 35, "Display white", 1831, 34)
            for a in samples(0, TAU, 24)[:-1]:
                pt = S(x, 1832, 1114)
                d = sin(a) * X + cos(a) * Z
                p.bar(pt + d * 30, pt + d * 35, 0.8, "Display white", 6)
            p.bar(S(x - 14, 1833, 1086), S(x + 15, 1833, 1142), 1.6, "Magenta", 6)
        else:
            rect(22, 0, 247, 163, "Map")
            for i in (1, 2, 3):
                dot(16, 0, 24 * i, "Steel", 1828, 24 * i - 1)
            for j in (0, 1, 2):
                pts = [
                    S(x + i, 1829, 1161 + 34 * sin(i * 0.027 + j * 2) + j * 17 - 20)
                    for i in range(-92, 138, 19)
                ]
                p.hose(pts, 1.6, "Artificial sky" if j == 0 else "Nickel", 6, 3)
            path = [(-54, -78), (-17, -48), (16, 0), (97, 56)]
            for a, b in zip(path, path[1:]):
                p.bar(S(x + a[0], 1832, 1161 + a[1]), S(x + b[0], 1832, 1161 + b[1]), 2, "Magenta", 8)
                dot(*b, 5, "Display white", 1834, 3)
            for j in range(6):
                rect(-125, -68 + 26 * j, 34, 4, "Position green")
                rect(-118, -68 + 26 * j, 3, 12, "Display white", 1827)
            rect(16, 0, 18, 3, "Display white", 1836)
            rect(16, 0, 3, 19, "Display white", 1836)
        for j in range(12):
            p.block(S(x - 135 + 24.5 * j, 1820, 1054), (18, 12, 10), "Steel", 3, 1, "y")
        for side in (-1, 1):
            for j in range(6):
                p.block(S(x + 170 * side, 1820, 1106 + 20 * j), (16, 12, 12), "Graphite", 3, 1, "y")
            for z in (1071, 1244):
                p.tube(S(x + side * 169, 1826, z), "y", 14, 24, "Hose", 20, bevel=2)
                p.tube(S(x + side * 169, 1840, z), "y", 10, 10, "Steel", 20, bevel=2)
        p.finish()
    legend("Panel_id", "D A 4 0     /     1 8 0", 0, 1799, 1014, 15)
    legend("PFD_caption", "P F D", -232, 1819, 1269, 12)
    legend("MFD_caption", "M F D", 232, 1819, 1269, 12)


def pilot_controls():
    for s in (-1, 1):
        tag = "L" if s < 0 else "R"
        g = empty("Pitch_gimbal_" + tag, RIG, "Stick pitch", S(272 * s, 2110, 741))
        hinge(g, "pitch", X, lambda v: radians(15 * v))
        p = Part("Control_stick_" + tag, RIG, "Stick roll")
        p.tube((0, 0, 146), "z", 13, 300, "Steel", 20, bevel=3)
        p.tube((0, 0, 291), "z", 19, 110, "Hose", 22, bevel=6)
        for j in range(6):
            p.tube((0, 0, 251 + j * 12), "z", 20, 4, "Graphite", 20, bevel=1)
        p.block((0, 3, 348), (49, 53, 52), "Bezel", 21, 6, "y")
        p.tube((7, -24, 355), "y", 8, 8, "Vermilion", 12, bevel=1)
        p.block((-10, -24, 342), (15, 9, 17), "Steel", 4, 2, "y")
        ball(p, (0, 0, 25), (45, 43, 45), "Hose")
        ob = p.finish()
        ob.parent = g
        hinge(ob, "roll", Y, lambda v: radians(17 * v))
        for d in (-1, 1):
            leg = tag + ("_L" if d < 0 else "_R")
            p = Part("Pedal_arm_" + leg, RIG, "Rudder pedal")
            p.tube((0, 0, 0), "x", 16, 86, "Steel", 16)
            p.bar((0, 0, 0), (0, 0, -143), 12, "Nickel", 12)
            p.tube((0, 0, -143), "x", 14, 105, "Steel", 16)
            o = p.finish(S(272 * s + d * 92, 1561, 938))
            hinge(o, "yaw", X, lambda v: radians(d * 23 * v))
            p = Part("Toe_brake_" + leg, RIG, "Toe brake")
            p.block((0, -12, 38), (111, 16, 94), "Graphite", 11, 3, "y")
            for j in range(5):
                p.bar((-49, -22, 11 + j * 14), (49, -22, 11 + j * 14), 3, "Aluminum", 8)
            br = p.finish((0, 0, -143))
            br.parent = o
            hinge(br, "brakeR" if d > 0 else "brakeL", X, lambda v: radians(-19 * v))


def fuel_selector():
    """LEFT, RIGHT and OFF. The pointer turns -55 degrees per unit, so OFF (3) points aft."""
    hub = S(0, 2470, 947)

    def toward(v, r, h):
        a = radians(-55 * v)
        return S(0, 2470, h) + Vector((-sin(a), cos(a), 0)) * r

    p = Part("Fuel_selector_plate", PANEL, "Fuel selector plate")
    p.tube(S(0, 2470, 936), "z", 100, 4, "Bezel", 48, bevel=1)
    p.tube(S(0, 2470, 937), "z", 100, 3, "Nickel", 48, inner=96)
    for v in (-1, 1, 3):
        p.bar(toward(v, 63, 940), toward(v, 74, 940), 3.5, "Display white", 10)
    p.finish()
    # Words read from the pilot seats, which look forward and down.
    for v, word, x, t in [
        (-1, "LEFT", -52, 2408),
        (1, "RIGHT", 52, 2408),
        (3, "OFF", 24, 2549),
    ]:
        label(
            "Fuel_selector_" + word.lower(),
            word,
            PANEL,
            "Placard",
            S(x, t, 940),
            Matrix.Identity(3),
            22 if v < 3 else 24,
            "Display white" if v < 3 else "Vermilion",
        )
    p = Part("Fuel_selector", RIG, "Fuel selector")
    p.tube((0, 0, -1), "z", 22, 14, "Vermilion", 24, bevel=2)
    p.block((0, 18, 8), (20, 40, 10), "Vermilion", 4, 2)
    p.solid((0, 44, 8), "z", [(-13, -9), (13, -9), (0, 15)], 10, "Display white")  # pointer
    p.block((0, -25, 8), (24, 20, 10), "Vermilion", 6, 2)
    handle = p.finish(hub)
    hinge(handle, "selector", Z, lambda v: radians(-55 * v))
    catch = Part("Fuel_selector_catch", RIG, "Fuel selector")
    catch.tube((0, 0, 17), "z", 9, 9, "Nickel", 18, bevel=2.5)
    catch.finish().parent = handle


def console():
    p = Part("Center_console", PANEL, "Center console")
    p.block(S(0, 2174, 826), (156, 820, 208), "Leather", 27, 9)
    p.block(S(0, 1950, 953), (184, 266, 86), "Graphite", 27, 6)
    for i, k in enumerate(["throttle", "governor", "mixture"]):
        x = 50 * (i - 1)
        p.block(S(x, 1950, 995), (21, 201, 8), "Hose", 6, 1)
        for j in range(11):
            p.bar(S(x + 13, 1860 + j * 18, 1001), S(x + 19, 1860 + j * 18, 1001), 1, "Display white", 6)
        lever = Part(
            k.capitalize() + "_lever",
            RIG,
            {"throttle": "Throttle", "governor": "Propeller control", "mixture": "Mixture"}[k],
        )
        lever.bar((0, 0, 0), (0, 0, 174), 7, "Nickel", 12)
        mat = ["Hose", "Cobalt", "Vermilion"][i]
        if not i:
            lever.block((0, 0, 172), (48, 44, 41), mat, 14, 5, "x")
        elif i == 1:
            lever.tube((0, 0, 172), "x", 21, 39, mat, 22, bevel=5)
        else:
            ball(lever, (0, 0, 172), (21, 22, 22), mat)
        hinge(lever.finish(S(x, 1950, 900)), k, X, lambda v: radians(32 - 64 * v))
    p.tube(S(0, 2470, 925), "z", 63, 19, "Bezel", 36, bevel=3)
    for s in (-1, 1):
        p.tube(S(s * 40, 2441, 937), "z", 6, 4, "Display white", 12)
    p.block(S(0, 2190, 923), (51, 174, 25), "Hose", 10, 3)
    p.finish()
    fuel_selector()
    p = Part("Pitch_trim_wheel", RIG, "Pitch trim wheel")
    p.tube((0, 0, 0), "x", 79, 32, "Graphite", 42, bevel=3)
    for a in samples(0, TAU, 28)[:-1]:
        p.bar(
            (-16, 78 * sin(a), 78 * cos(a)),
            (16, 78 * sin(a), 78 * cos(a)),
            3,
            "Steel" if a > 0.01 else "Display white",
            8,
        )
    hinge(p.finish(S(0, 2190, 890)), "trim", X, lambda v: radians(135 * v))
    p = Part("Flap_switch", RIG, "Flap selector")
    p.bar((0, 0, 0), (0, -48, 0), 6, "Aluminum")
    p.block((0, -49, 0), (34, 19, 12), "Display white", 5, 2, "x")
    hinge(p.finish(S(86, 1799, 1018)), "flaps", X, lambda v: radians(-24 + 48 * v))


def interior():
    seating()
    instruments()
    pilot_controls()
    console()
