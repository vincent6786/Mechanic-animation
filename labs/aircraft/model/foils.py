"""Split airfoils, swept hinges, wing core and empennage."""

from common import *
from math import sqrt, tan

D = tan(radians(5))


def wing_station(x):
    a = abs(x)
    return 2110 + max(0, a - 435) * 0.01746, 1280 - max(0, a - 3210) * 0.211, 678 + max(0, a - 455) * D


def foil(x, f, face, offset=0, tail=False):
    if tail:
        t = 7060 + 0.145 * abs(x)
        length = 950 - 0.22 * abs(x)
        return S(x, t + f * length, 1902 + f * 24 + face * length * 0.105 * profile(f) + offset)
    t, length, z = wing_station(x)
    return S(
        x,
        t + f * length,
        z + length * (0.033 * sin(pi * f) - 0.028 * f + face * 0.143 * profile(f)) + offset,
    )


def profile(f):
    return 5 * (0.2969 * sqrt(f) - 0.126 * f - 0.3516 * f**2 + 0.2843 * f**3 - 0.1015 * f**4)


def band(p, a, b, start, end, face, mat, tail=False, offset=0, nx=7, nf=14):
    rows = []
    for x in samples(a, b, nx):
        f0 = start(x) if callable(start) else start
        f1 = end(x) if callable(end) else end
        rows.append(
            [foil(x, mix(f0, f1, (1 - cos(u * pi)) / 2), face, offset, tail) for u in samples(0, 1, nf)]
        )
    surface(p, rows, mat, (b - a) * face < 0)


def closure(p, a, b, f, mat, tail=False):
    rows = []
    for x in samples(a, b, 7):
        ff = f(x) if callable(f) else f
        rows.append([foil(x, ff, -1, tail=tail), foil(x, ff, 1, tail=tail)])
    surface(p, rows, mat)
    surface(p, rows, mat, True)


def rib(p, x, start, end, mat, tail=False):
    rows = [[foil(x, t, -1, tail=tail), foil(x, t, 1, tail=tail)] for t in samples(start, end, 22)]
    surface(p, rows, mat)
    surface(p, rows, mat, True)


def mark(p, a, b, mat, tail=False):
    for face in (-1, 1):
        band(p, a, b, 0, 0.995, face, mat, tail, face * 2.1, 2, 24)


def hinge_point(side, x, flap):
    # Lay the axis along the airfoil's taper and dihedral.
    f = 0.768 if flap else 0.789
    return (foil(side * x, f, 1) + foil(side * x, f, -1)) / 2


def wing_axis(side, flap):
    a, b = (602, 2570) if flap else (3240, 5670)
    u, v = hinge_point(side, a, flap), hinge_point(side, b, flap)
    return u, ((v - u) * side).normalized()


def left_wing_sensors():
    """Pitot-static probe and stall warning opening. Positions are illustrative."""
    base = foil(-3300, 0.3, -1)
    head = base - Z * 135
    p = Part("Pitot_static_probe", LOWER, "Pitot-static probe")
    p.block(base - Z * 3, (64, 130, 8), "Aluminum", 20, 2)
    p.block(base - Z * 70 - Y * 4, (15, 52, 134), "Steel", 7, 3)
    p.bar(head - Y * 26, head + Y * 150, 13, "Nickel", 20, e=4)
    p.tube(head + Y * 162, "y", 9, 26, "Nickel", 18, bevel=6)
    p.tube(head + Y * 176, "y", 4, 3, "Graphite", 10)  # pitot hole in the nose
    for s in (-1, 1):
        p.tube(head + Y * 88 + X * s * 13, "x", 3.5, 2, "Graphite", 10)  # static holes
    p.finish()
    # On the lower part of the leading edge, where the air pressure falls near the stall.
    at = foil(-2100, 0.006, -1)
    along = foil(-2100, 0.011, -1) - foil(-2100, 0.002, -1)
    out = X.cross(along).normalized()
    if out.y < 0:
        out = -out
    p = Part("Stall_warning_opening", LOWER, "Stall warning opening")
    p.tube(at + out * 0.5, out, 19, 7, "Nickel", 28, inner=11, bevel=2)
    p.tube(at + out * 0.5, out, 11.5, 4, "Graphite", 24)
    p.finish()


def wing(side):
    s = side
    tag = "R" if s == 1 else "L"
    up = Part("Upper_wing_" + tag, WING, "Wing skin")
    low = Part("Lower_wing_" + tag, LOWER, "Wing skin")
    for a, b, end in [
        (380, 585, 1),
        (585, 2570, 0.764),
        (2570, 3210, 0.764),
        (3210, 3226, 1),
        (3226, 5678, 0.784),
        (5678, 5812, 1),
    ]:
        band(up, s * a, s * b, 0, end, 1, "Porcelain", nf=29)
        band(low, s * a, s * b, 0, end, -1, "Underwing", nf=29)
        closure(low, s * a, s * b, end, "Seam")
    for x in (585, 3210, 3226, 5678):
        rib(low, s * x, 0.76, 1, "Seam")
    for x in (1050, 2050, 3050, 4360, 5380):
        band(up, s * x, s * (x + 2.2), 0.035, 0.761, 1, "Steel", offset=1.1, nx=1)
    for face, p in ((1, up), (-1, low)):
        for a, b, mat in [
            (5680, 5812, "Flight blue"),
            (5618, 5664, "Lagoon"),
            (5580, 5604, "Pinstripe"),
        ]:
            band(p, s * a, s * b, 0, 1 if a > 5678 else 0.784, face, mat, offset=face * 2, nx=2, nf=28)
    # Non-slip walk and separate fuel cap with quarter-turn handle.
    band(up, s * 620, s * 827, 0.31, 0.752, 1, "Graphite", offset=3, nf=14)
    for i in range(10):
        band(
            up, s * 639, s * 808, 0.335 + i * 0.042, 0.338 + i * 0.042, 1, "Steel", offset=4, nx=1, nf=1
        )
    v = foil(s * 1910, 0.29, 1)
    up.tube(v + Z * 4, "z", 61, 9, "Seam", 32, bevel=2)
    up.tube(v + Z * 10, "z", 54, 9, "Nickel", 32, bevel=3)
    up.block(v + Z * 16, (62, 16, 7), "Steel", 6, 1)
    if s == -1:
        lamp = foil(-4430, 0, 1)
        low.block(lamp, (258, 48, 71), "Graphite", 30, 4, "y")
        for i in [-1, 1]:
            low.tube(lamp + X * 62 * i + Y * 26, "y", 31, 23, "Nickel", 24, bevel=2)
            low.tube(lamp + X * 62 * i + Y * 38, "y", 24, 4, "Landing light", 24)
    up.finish()
    low.finish()
    if s == -1:
        left_wing_sensors()
    p = Part("Upturned_tip_" + tag, LOWER, "Winglet and position light")
    rings = []
    t, c, z = wing_station(5812)
    for dx, dz, width, sweep, phi in [
        (0, 0, c, 0, 0),
        (48, 8, 718, 22, 18),
        (92, 33, 650, 79, 41),
        (126, 79, 546, 146, 65),
        (139, 139, 431, 219, 81),
        (147, 219, 295, 334, 85),
        (150, 249, 222, 401, 87),
        (152, 256, 179, 442, 89),
    ]:
        pts = []
        for face in (1, -1):
            for f in samples(0.002, 0.998, 22)[::face]:
                h = width * (0.143 * profile(f) * face + 0.028 * sin(f * pi) - 0.028 * f)
                pts.append(
                    S(
                        s * (5812 + dx * 0.94 - h * sin(radians(phi))),
                        t + sweep + f * width,
                        z + dz + h * cos(radians(phi)),
                    )
                )
        rings.append(pts)
    loft(p, rings, "Flight blue", s < 0)
    for j in (4,):
        idx = [v + Vector((s * 2, 0, 1)) for v in rings[j]]
        p.link(p.loop(idx), p.loop([v + Z * 15 for v in idx]), "Lagoon")
    ball(p, S(s * 5885, t + 121, z + 37), (68, 98, 33), "Position green" if s == 1 else "Position red")
    ball(p, S(s * 5916, t + 690, z + 64), (23, 34, 23), "Landing light")
    p.finish()
    # Flap and aileron
    for flap, a, b, f, role, ctrl in [
        (True, 590, 3205, 0.768, "Flap", "flaps"),
        (False, 3231, 5673, 0.789, "Aileron", "roll"),
    ]:
        p = Part(role + "_" + tag, SURF, role)
        origin, axis = wing_axis(s, flap)
        # The tapered flap changes chord near its tip. Its leading edge follows
        # a common straight hinge, and the skin covers the cranked linkage.
        for lo, hi in [(a, 2570), (2570, b)] if flap else [(a, b)]:
            for face in (-1, 1):
                band(p, lo * s, hi * s, f, 1, face, "Porcelain" if face > 0 else "Underwing")
        closure(p, a * s, b * s, f, "Steel")
        closure(p, a * s, b * s, 1, "Underwing")
        for x in [a, b]:
            rib(p, x * s, f, 1, "Steel")
        for q in samples(a + 87, b - 88, 4):
            v = hinge_point(s, q, flap)
            p.bar(v - axis * 27, v + axis * 27, 11, "Nickel", 12)
            p.bar(v - Z * 15, foil(s * q, 0.886, -1), 7, "Steel", 12)
        if not flap:
            v = foil(3960 * s, 0.897, -1)
            p.bar(v, v + S(0, -64, -102), 11, "Steel")
            p.block(v + S(0, -115, -105), (144, 204, 16), "Porcelain", 22, 4)
            for face in (-1, 1):
                for x1, x2, m in [(5618, 5664, "Lagoon"), (5580, 5604, "Pinstripe")]:
                    band(p, x1 * s, x2 * s, f, 1, face, m, offset=face * 2, nx=2)
        if flap:
            band(p, s * 621, s * 827, f, 1, 1, "Graphite", offset=2)
        hinge(pivot(p, origin), ctrl, axis, flap_ang if flap else lambda u: roll_ang(s, u))
    # Illustrative spar caps, control bays and sealed wing tank.
    p = Part("Spars_ribs_" + tag, FRAME, "Spars and ribs")
    for f in [0.23, 0.585]:
        for a, b in [(435, 2570), (2570, 5770)]:
            for d in (-1, 1):
                u, v = [foil(x * s, f, d, offset=-9 * d) for x in (a, b)]
                p.bar(u, v, 10, "Aluminum", 12)
            rows = [[foil(x * s, f, d, offset=-11 * d) for d in (-1, 1)] for x in samples(a, b, 10)]
            surface(p, rows, "Steel")
            surface(p, rows, "Steel", True)
    for x in range(620, 5770, 348):
        # The tank fills the space between the spars, so the ribs beside it stop at them
        for a, b in [(0.012, 0.23), (0.585, 0.735)] if 660 < x < 2420 else [(0.012, 0.735)]:
            rib(p, s * x, a, b, "Cast alloy")
        p.hose([foil(s * x, f, 1, -7) for f in samples(0.018, 0.74, 16)], 7, "Nickel", 8, 2)
    p.finish()
    p = Part("Wing_tank_" + tag, TANK, "Fuel tank")
    for a, b in [(670, 1540), (1550, 2410)]:
        rings = []
        for x in (a, b):
            rings.append(
                [foil(x * s, f, d, -d * 19) for f, d in [(0.26, -1), (0.56, -1), (0.56, 1), (0.26, 1)]]
            )
        loft(p, rings, "Fuel tank", s > 0)
    p.tube(foil(s * 1910, 0.29, 1) - Z * 24, "z", 44, 35, "Steel", 24)
    p.hose(
        [
            S(s * 700, 2530, 710),
            S(s * 472, 2550, 628),
            S(s * 293, 2620, 603),
            S(s * 120, 2572, 660),
            S(s * 76, 2480, 786),
            S(s * 42, 2470, 794),
        ],
        9,
        "Fuel feed",
    )
    p.finish()


ELEV = S(0, 7771, 1920)
RUD = S(0, 7550, 963)
RUD_AXIS = S(0, 120, 880).normalized()


def tail():
    p = Part("Horizontal_stabilizer", TAIL, "Horizontal stabilizer")
    hinge_f = lambda x: (7765 - (7060 + 0.145 * abs(x))) / (950 - 0.22 * abs(x))
    for s in (-1, 1):
        for face in (-1, 1):
            band(p, 0, s * 1605, 0, hinge_f, face, "Porcelain" if face > 0 else "Underwing", True, nf=23)
            for lo, hi, mat in [
                (1435, 1463, "Pinstripe"),
                (1484, 1510, "Lagoon"),
                (1511, 1605, "Flight blue"),
            ]:
                band(p, s * lo, s * hi, 0, hinge_f, face, mat, True, face * 2, 2, 21)
        closure(p, 0, s * 1605, hinge_f, "Seam", True)
        rib(p, s * 1605, 0, hinge_f(1605 * s), "Flight blue", True)
    p.finish()
    p = Part("Elevator", SURF, "Elevator")
    elstart = lambda x: (7773 - (7060 + 0.145 * abs(x))) / (950 - 0.22 * abs(x))
    # One centered trim tab carried by the elevator
    elend = lambda x: (7894 - (7060 + 0.145 * abs(x))) / (950 - 0.22 * abs(x))
    for s in (-1, 1):
        for a, b, finish in [(0, 522, elend), (522, 1595, 1)]:
            for d in (-1, 1):
                band(p, s * a, s * b, elstart, finish, d, "Porcelain", True, nf=7)
            closure(p, a * s, b * s, elstart, "Steel", True)
            closure(p, a * s, b * s, finish, "Steel", True)
        for face in (-1, 1):
            for lo, hi, mat in [
                (1435, 1463, "Pinstripe"),
                (1484, 1510, "Lagoon"),
                (1511, 1595, "Flight blue"),
            ]:
                band(p, s * lo, s * hi, elstart, 1, face, mat, True, face * 2, 2, 6)
        rib(p, 1595 * s, elstart(1595), 1, "Flight blue", True)
    ob = hinge(pivot(p, ELEV), "pitch", X, pitch_ang)
    p = Part("Trim_tab", SURF, "Elevator trim tab")
    tab0 = lambda x: (7900 - (7060 + 0.145 * abs(x))) / (950 - 0.22 * abs(x))
    for s in (-1, 1):
        for d in (-1, 1):
            band(p, 0, s * 517, tab0, 1, d, "Porcelain", True, nf=6)
    closure(p, -517, 517, tab0, "Seam", True)
    tab = S(0, 7898, 1923)
    tr = pivot(p, tab)
    tr.parent = ob
    tr.location = (tab - ELEV) * U
    hinge(tr, "trim", X, trim_ang)

    p = Part("Swept_fin", TAIL, "Vertical stabilizer")
    specs = [
        (965, 6470, 7550, 109),
        (1080, 6150, 7566, 115),
        (1180, 6060, 7580, 111),
        (1250, 6340, 7590, 104),
        (1410, 6630, 7611, 89),
        (1690, 6940, 7650, 73),
        (1878, 7095, 7675, 68),
    ]

    def front(z):
        return spline(specs, z)

    def fp(z, f, s, extra=0):
        a, b, r = front(z)
        return S(s * (r * sqrt(1 - (1 - f) ** 2) * (1 - 0.48 * f) + extra), mix(a, b, f), z)

    for s in (-1, 1):
        rows = [
            [fp(z, f, s) for f in [u * u for u in samples(0, 1, 19)]] for z in samples(965, 1878, 45)
        ]
        surface(p, rows, "Flight blue", s > 0)
        for mat, lo, hi in [("Porcelain", 0, 1), ("Lagoon", 0, 1), ("Pinstripe", 0, 1)]:
            rows = []
            for z in samples(970, 1876, 44):
                a, b, r = front(z)
                k = clamp((z - 1070) / 800)
                f0, f1 = {
                    "Porcelain": (0, 0.98 - 0.90 * k),
                    "Lagoon": (0.99 - 0.90 * k, 1.27 - 0.90 * k),
                    "Pinstripe": (1.31 - 0.90 * k, 1.36 - 0.90 * k),
                }[mat]
                rows.append([fp(z, f, s, 2) for f in samples(clamp(f0), clamp(f1), 11)])
            surface(p, rows, mat, s > 0)
        # Inlaid geometric diamond insignia on each side of fin
        for d in (1, -1):
            pts = [S(s * 85, t, z) for t, z in [(7290, 1745), (7290 + d * 131, 1617), (7290, 1490)]]
            p.hose(pts, 12, "Porcelain", 8, 1)
        p.hose([S(0, 7510, 1780), S(140 * s, 7640, 1763), S(323 * s, 7770, 1750)], 4, "Nickel")
    ball(p, S(0, 7340, 1882), (92, 244, 57), "Porcelain")
    p.finish()
    p = Part("Rudder", SURF, "Rudder")
    rings = []
    for z in (949, 997, 1132, 1350, 1610, 1790, 1845):
        t = 7556 + (z - 963) * 120 / 880
        b = 7998 - abs(z - 1300) * 0.08
        r = 45 - (z - 949) * 0.017
        rings.append(
            [
                S(r * f, t + (b - t) * g, z)
                for f, g in [
                    (0, 0),
                    (0.86, 0.022),
                    (1, 0.11),
                    (0.16, 0.975),
                    (0, 1),
                    (-0.16, 0.975),
                    (-1, 0.11),
                    (-0.86, 0.022),
                ]
            ]
        )
    loft(p, rings, "Porcelain", True)
    p.tube(S(0, 7750, 1011), "y", 26, 36, "Nickel", 24)
    ball(p, S(0, 7987, 1036), (22, 22, 23), "Landing light")
    p.block(S(0, 7971, 1270), (11, 49, 218), "Aluminum", 6, 2, "x")
    hinge(pivot(p, RUD), "yaw", RUD_AXIS, yaw_ang)
