"""Lofted composite shell, glazing, paint, cowl, doors and gas struts."""

from common import *
from functools import lru_cache
from math import acos

# station, half-width, belt line, crown, keel
BODY = [
    (375, 254, 1110, 1310, 853),
    (424, 423, 1107, 1371, 792),
    (510, 493, 1102, 1410, 742),
    (680, 500, 1090, 1429, 680),
    (965, 511, 1080, 1431, 618),
    (1260, 523, 1070, 1421, 550),
    (1450, 545, 1060, 1426, 518),
    (1630, 563, 1042, 1510, 496),
    (1990, 595, 1024, 1694, 477),
    (2280, 610, 1025, 1768, 465),
    (2680, 615, 1036, 1785, 463),
    (3020, 601, 1053, 1764, 484),
    (3390, 565, 1072, 1685, 532),
    (3750, 507, 1091, 1552, 599),
    (4170, 425, 1104, 1418, 694),
    (4760, 322, 1108, 1309, 789),
    (5440, 232, 1108, 1242, 858),
    (6150, 171, 1100, 1206, 906),
    (6770, 126, 1074, 1171, 920),
    (7220, 97, 1051, 1143, 928),
    (7570, 47, 1030, 1114, 973),
    (7680, 12, 1030, 1060, 1006),
]
CAN = 1470
POST = 2735
AFT = 3650


@lru_cache(maxsize=4000)
def section(t):
    return spline(BODY, t)


def skin(t, a, extra=0):
    w, m, u, b = section(t)
    c = cos(a)
    # The engine cowl transitions from the spinner to broad cylinder shoulders.
    k = clamp((t - 375) / 112) * clamp((1260 - t) / 190)

    def contour(v):
        return (1 if v >= 0 else -1) * abs(v) ** (1 - 0.39 * k)

    return S((w + extra) * contour(sin(a)), t, m + ((u - m if c >= 0 else m - b) + extra) * contour(c))


def patch(p, ts, lo, hi, n, mat, eps=0):
    def ang(x, t):
        return x(t) if callable(x) else x

    rows = [[skin(t, a, eps) for a in samples(ang(lo, t), ang(hi, t), n)] for t in ts]
    surface(p, rows, mat, True)


def rail(p, t, a, b, r, mat, eps=0):
    p.hose([skin(t, v, eps) for v in samples(a, b, 24)], r, mat, 9, 2)


def longrail(p, t0, t1, a, r, mat, eps=0):
    p.hose([skin(t, a, eps) for t in samples(t0, t1, 18)], r, mat, 9, 2)


def stripe(p, side, rows, mat, eps):
    surfaces = []
    for t in samples(rows[0][0], rows[-1][0], 60):
        m, h = spline(rows, t)
        surfaces.append([skin(t, side * radians(m + h * f), eps) for f in (-1, -0.5, 0, 0.5, 1)])
    surface(p, surfaces, mat, side > 0)


def fuselage():
    p = Part("Composite_shell", HULL, "Fuselage")
    # A continuous lower tub and crown outside the glazed cabin.
    patch(p, samples(1262, 7680, 109), pi / 2, pi * 1.5, 34, "Porcelain")
    patch(p, samples(1262, CAN, 7), -pi / 2, pi / 2, 34, "Porcelain")
    patch(p, samples(AFT, 7680, 79), -pi / 2, pi / 2, 36, "Porcelain")
    for s in (-1, 1):
        stripe(
            p,
            s,
            [
                (1262, 113, 5),
                (2220, 121, 7),
                (3050, 124, 7.4),
                (3870, 115, 8),
                (4600, 101, 10),
                (5550, 87, 15),
                (6420, 75, 21),
                (7050, 54, 14),
                (7240, 28, 1),
            ],
            "Flight blue",
            2.8,
        )
        stripe(
            p,
            s,
            [
                (1262, 120, 1.5),
                (2220, 131, 2.1),
                (3050, 135, 2.6),
                (3870, 128, 3),
                (4600, 118, 4.1),
                (5550, 114, 6),
                (6420, 109, 8),
                (6920, 96, 1),
            ],
            "Lagoon",
            3.5,
        )
        stripe(
            p,
            s,
            [
                (1262, 105, 1.0),
                (2220, 110, 1.3),
                (3050, 112, 1.4),
                (3870, 103, 1.8),
                (4600, 85, 2.3),
                (5550, 63, 3.1),
                (6270, 39, 0.6),
            ],
            "Pinstripe",
            3.8,
        )
        longrail(p, CAN, AFT, s * pi / 2, 13, "Seam")
        for t in (1830, 3215):
            v = skin(t, s * radians(97), 3)
            p.block(v, (13, 100, 22), "Steel", 10, 2, "x")
            p.block(v + X * s * 7, (12, 68, 11), "Nickel", 4, 1, "x")
        # Boarding step at the trailing edge and bonded grab rail
        p.hose(
            [S(418 * s, 3380, 747), S(575 * s, 3550, 505), S(672 * s, 3650, 350), S(808 * s, 3650, 350)],
            14,
            "Steel",
            12,
            6,
        )
        p.block(S(758 * s, 3650, 358), (163, 78, 13), "Graphite", 14, 3)
        for i in range(6):
            p.bar(
                S(
                    s * (704 + 21 * i),
                    3622,
                    365,
                ),
                S(s * (704 + 21 * i), 3678, 365),
                3,
                "Steel",
                8,
            )
        # Conform the lettering to the taper of the composite shell.
        badge = label(
            "Type_badge_" + str(s),
            "D A 4 0",
            HULL,
            "Model badge",
            S(0, 0, 0),
            Matrix.Identity(3),
            145,
            "Flight blue",
            1.2,
        )
        for v in badge.data.vertices:
            h = v.co / U
            t = 4175 - s * h.x
            z = 1207 + h.y
            w, m, top, bot = section(t)
            v.co = S(s * (w * (1 - ((z - m) / (top - m)) ** 2) ** 0.5 + 5 + h.z), t, z) * U
        badge.data.update()
    # Aft spine, aerials and dorsal fillet
    for t, w, h in ((3880, 107, 28), (4100, 117, 29), (4350, 90, 20)):
        v = skin(t, 0)
        ball(p, v, (w * 0.42, w * 0.67, h), "Porcelain")
    p.bar(skin(4110, 0), skin(4110, 0) + S(0, 124, 264), 6, "Graphite")
    p.bar(skin(4565, pi), skin(4565, pi) + S(0, 76, -132), 6, "Aluminum")
    p.finish()

    # Visible fuselage frame stations and the control tunnel inside the lower shell.
    p = Part("Cabin_frames", FRAME, "Frames")
    for t in (1370, 1995, 2660, 3300, 3780, 4150, 4850, 5510, 6180, 6860):
        a0, a1 = (pi / 2, pi * 1.5) if t < 3780 else (0, TAU)
        rail(p, t, a0, a1, 13 if t < 3800 else 9, "Steel", -22)
    for d in (-1, 1):
        longrail(p, 1350, 7060, pi + d * 0.87, 11, "Aluminum", -32)
        longrail(p, 3550, 7060, pi / 2 * d, 8, "Steel", -23)
    p.finish()


def elt():
    """Emergency locator transmitter on a tray behind the baggage compartment, with its
    whip antenna on the fuselage above. The place on the tray is illustrative.
    """
    p = Part("ELT_transmitter", SYSTEM, "Emergency locator transmitter")
    for t in (3995, 4140):  # cross rails just inside the frames
        p.block(S(0, t, 1102), (770, 22, 12), "Aluminum", 4, 1)
    p.block(S(0, 4067, 1111), (270, 215, 6), "Aluminum", 8, 1)
    p.block(S(0, 4067, 1162), (108, 176, 96), "Section orange", 14, 4)
    for t in (4018, 4116):  # hold-down straps
        p.block(S(0, t, 1162), (116, 16, 103), "Graphite", 14, 1)
    p.block(S(0, 4067, 1213), (44, 40, 6), "Graphite", 5, 1)  # switch plate
    p.bar(S(0, 4067, 1215), S(6, 4060, 1232), 4, "Nickel", 8)
    p.tube(S(-28, 3970, 1180), "y", 11, 24, "Nickel", 16, bevel=2)
    top = skin(3985, 0, -9)
    p.hose([S(-28, 3968, 1180), S(-30, 3930, 1215), S(-12, 3950, 1350), top], 5, "Graphite", 10, 8)
    p.finish()
    p = Part("ELT_antenna", HULL, "Emergency locator transmitter")
    foot = skin(3985, 0)
    p.tube(foot + Z * 4, "z", 24, 12, "Graphite", 24, bevel=4)
    p.bar(foot + Z * 6, foot + S(0, 45, 180), 4, "Graphite", 10)
    ball(p, foot + S(0, 45, 180), (7, 7, 7), "Graphite", 10)
    p.finish()


def cowl():
    p = Part("Split_engine_cowl", COWL, "Cowling")
    patch(p, samples(375, 1260, 39), 0, TAU, 76, "Porcelain")
    meshrow = [skin(375, a) for a in samples(0, TAU, 72)[:-1]]
    p.face(p.loop(meshrow), "Porcelain")
    for t in (532, 1258):
        rail(p, t, 0, TAU, 2.7, "Seam", 1.3)
    for s in (-1, 1):
        for m, h, c in [(113, 5, "Flight blue"), (120, 1.5, "Lagoon"), (105, 1, "Pinstripe")]:
            stripe(p, s, [(460, 96 + (m - 113) * 0.4, 0.4), (760, m - 5, h * 0.8), (1260, m, h)], c, 3.2)
        longrail(p, 445, 1258, s * pi / 2, 2.6, "Seam", 2)
        for t in range(530, 1250, 105):
            p.tube(skin(t, s * pi / 2, 3), "x", 5.5, 5, "Nickel", 12)
        # Paired curved cooling lips wrap from the nose face onto the shoulders
        rows = []
        for a in samples(0, TAU, 52)[:-1]:
            x = 278 + 110 * cos(a)
            rows.append(S(s * x, 356 + max(0, x - 244) * 0.53, 1120 + 72 * sin(a) + 0.17 * (x - 278)))
        c = S(s * 279, 378, 1120)
        p.hose(rows + [rows[0]], 14, "Porcelain", 12, 2)
        p.face(p.loop(rows if s < 0 else rows[::-1]), "Graphite")
        for j in range(-1, 2):
            p.bar(S(s * 198, 347, 1104 + j * 22), S(s * 363, 411, 1135 + j * 22), 3.4, "Steel", 9)
    # Exhaust below the engine: four pipes into one muffler and a single tail pipe, on the same course as
    # in compartment/installation.js. Points are x right, y up from the propeller shaft, z aft.
    engine = lambda q: S(q[0], q[2] + 731, q[1] + 1120)
    for run in (
        [(331, -150, -138), (338, -200, -114), (345, -248, -58), (326, -276, 22), (290, -300, 92), (240, -332, 150), (196, -366, 190), (150, -370, 194)],
        [(-331, -150, 15), (-336, -200, 32), (-334, -254, 84), (-292, -302, 142), (-230, -342, 180), (-150, -370, 194)],
        [(331, -150, 44), (336, -200, 62), (334, -256, 112), (292, -312, 180), (240, -350, 226), (196, -392, 242), (150, -408, 238)],
        [(-331, -150, 197), (-336, -206, 214), (-318, -276, 240), (-260, -332, 250), (-222, -358, 250), (-190, -390, 244), (-150, -408, 238)],
    ):
        p.hose([engine(q) for q in run], 21, "Exhaust", 16)
    p.tube(engine((0, -390, 215)), "x", 58, 312, "Exhaust", 40, bevel=5)
    p.hose([engine(q) for q in ((88, -406, 232), (96, -424, 268), (97, -450, 320), (95, -462, 410), (95, -520, 560), (95, -650, 730))], 33, "Exhaust", 24)
    # Induction scoop, lower oil cooler opening
    p.block(S(0, 409, 857), (287, 114, 97), "Porcelain", 35, 12, "y")
    p.block(S(0, 350, 858), (236, 11, 61), "Graphite", 25, 3, "y")
    for i in range(-5, 6):
        p.bar(S(i * 18, 342, 833), S(i * 18, 342, 884), 2.7, "Steel", 8)
    p.tube(skin(956, -0.45, 4), "z", 59, 6, "Seam", 40)
    p.tube(skin(956, -0.45, 8), "z", 56, 5, "Porcelain", 40)
    p.finish()
    p = Part("Firewall_and_mount", MOUNT, "Engine mount")
    # The bulkhead inside the cowling, right ahead of station 1300, where the fuselage begins
    half = [(0, 246), (208, 228), (383, 138), (480, 62), (508, 22), (498, -135), (431, -268), (278, -365), (0, -394)]
    outline = half + [(-x, z) for x, z in half[-2:0:-1]]
    for a, b, m in ((1296, 1300, "Steel"), (1300, 1304, "Aluminum")):
        front, back = (p.loop([S(x, y, z + 1120) for x, z in outline]) for y in (a, b))
        p.face(front, m)
        p.face(back[::-1], m)
        for j in range(len(outline)):
            k = (j + 1) % len(outline)
            p.face((front[j], back[j], back[k], front[k]), m)
    # Welded frame: two pads on each side of the firewall and one in the middle, two rubber mounts on each
    # side of the crankcase. The same points as in the engine compartment.
    foot = S(0, 1281, 885)
    for s in (-1, 1):
        A, B = S(s * 355, 1283, 1142), S(s * 205, 1283, 850)
        c, d, e = S(s * 190, 1037, 1240), S(s * 188, 1037, 1016), S(s * 176, 1037, 974)
        for a, b, r in [(A, c, 12), (A, d, 10), (B, e, 12), (c, d, 10), (e, foot, 10), (B, c, 9)]:
            p.bar(a, b, r, "Aluminum", 16)
        for z in (1246, 1004):
            p.tube(S(s * 151, 1032, z), "y", 38, 62, "Hose", 24)
            p.tube(S(s * 151, 1032, z), "y", 42, 11, "Aluminum", 24)
            p.tube(S(s * 151, 1032, z), "y", 12, 116, "Nickel", 6)
        for pad in (A, B):
            p.tube(pad, "y", 30, 12, "Aluminum", 24)
    p.tube(foot, "y", 30, 12, "Aluminum", 24)
    p.finish()


def glazing():
    # Forward frame and one-piece wraparound windshield, both pivot on the nose hinge.
    origin = S(0, CAN, 1060)
    p = Part("Forward_canopy", GLAZE, "Canopy")
    patch(p, samples(CAN, POST - 31, 39), -pi / 2, pi / 2, 52, GLASS, 3)
    for t, w in [(CAN + 10, 25), (POST - 46, 20)]:
        rail(p, t, -pi / 2, pi / 2, w, "Flight blue", 0)
        rail(p, t, -pi / 2, pi / 2, w * 0.55, "Porcelain", 11)
    for side in (-1, 1):
        longrail(p, CAN + 4, POST - 29, side * pi / 2, 20, "Flight blue")
        longrail(p, CAN + 4, POST - 29, side * pi / 2, 11, "Porcelain", 12)
    # Small sliding vent in the pilot window
    for a in (-1.22, -1.52):
        longrail(p, 2080, 2340, a, 5, "Nickel", 10)
    for t in (2080, 2340):
        rail(p, t, -1.52, -1.22, 5, "Nickel", 10)
    p.hose([skin(2120, -1.46, 21), skin(2140, -1.44, 21), skin(2210, -1.44, 21)], 8, "Graphite")
    angle = lambda v: radians(-51 * v)
    hinge(pivot(p, origin), "canopy", X, angle)
    for s in [-1, 1]:
        a = skin(1690, s * pi / 2, -30)
        b = skin(2030, s * 1.535, -33)
        link(
            "Canopy_strut_" + str(s),
            GLAZE,
            "Canopy damper",
            "canopy",
            lambda v: a,
            lambda v: rotated(b, origin, X, angle(v)),
            9,
            "Chromium",
        )
    # Roof arch and fixed starboard rear glazing
    p = Part("Cabin_arch", GLAZE, "Cabin arch")
    patch(p, samples(POST - 30, POST + 67, 6), -pi / 2, pi / 2, 56, "Porcelain")
    patch(p, samples(POST + 66, AFT, 24), -0.28, 0.38, 12, "Porcelain")
    patch(p, samples(POST + 66, AFT, 26), 0.38, pi / 2, 22, GLASS)
    for t in (POST + 66, AFT):
        rail(p, t, -pi / 2, pi / 2, 17, "Porcelain")
    longrail(p, POST + 64, AFT, 0.39, 17, "Seam")
    longrail(p, POST + 64, AFT, 0.41, 9, "Porcelain", 12)
    longrail(p, POST + 64, AFT, pi / 2, 17, "Porcelain")
    p.finish()
    p = Part("Left_rear_door", GLAZE, "Rear door")
    patch(p, samples(POST + 68, AFT - 3, 22), -pi / 2, -0.28, 22, GLASS)
    for t in (POST + 87, AFT - 18):
        rail(p, t, -pi / 2, -0.28, 13, "Seam", 4)
    for a in (-0.28, -pi / 2):
        longrail(p, POST + 70, AFT - 5, a, 18, "Flight blue")
        longrail(p, POST + 70, AFT - 5, a, 12, "Porcelain", 10)
    p.block(skin(3170, -1.54, 15), (33, 170, 22), "Nickel", 9, 3)
    root = skin(POST + 80, -0.28)
    axis = (root - skin(AFT - 10, -0.28)).normalized()
    doorang = lambda v: radians(83 * v)
    hinge(pivot(p, root), "door", axis, doorang)
    a = skin(AFT, -1.32, -22)
    b = skin(AFT - 59, -0.91, -24)
    link(
        "Door_strut",
        GLAZE,
        "Rear door damper",
        "door",
        lambda v: a,
        lambda v: rotated(b, root, axis, doorang(v)),
        10,
        "Chromium",
    )
