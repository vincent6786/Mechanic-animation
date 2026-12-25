"""Enlarged functional sections. Axial travel and pressure taps are exaggerated."""

from system import *


def housing(p, x, z, l, r, mat="Rim", inner=None):
    p.tube((x, 0, z), "x", r, l, mat, 48, inner=inner or r - 7, bevel=1.5, arc=HALF, cut="Cut")


def flanges(p, x, z, r):
    housing(p, x, z, 13, r + 9, "Steel", r - 6)
    for a in samples(-1.4, 1.4, 5):
        p.bolt((x + 7, cos(a) * (r + 2), z + sin(a) * (r + 2)), "x", 4.7)


def servo():
    # The pressure side of the impact diaphragm faces the throat side across the membrane.
    p = part("Induction_bore", RSA, "venturi")
    profile = [
        (-373, 79),
        (-351, 85),
        (-300, 85),
        (-223, 67),
        (-175, 64),
        (-75, 82),
        (230, 82),
        (250, 88),
        (269, 88),
        (269, 68),
        (-61, 68),
        (-108, 63),
        (-170, 49),
        (-204, 48),
        (-228, 49),
        (-313, 69),
        (-349, 70),
        (-373, 75),
    ]
    p.wheel((0, 0, 163), "x", profile, "Gunmetal", 56, HALF, "Cut")
    for x, r in [(-341, 86), (-72, 81), (220, 82)]:
        flanges(p, x, 163, r)
    for x in [-300, -286, -272, 56, 69, 181, 193]:
        housing(p, x, 163, 4, 87 if x > -250 else 83, "Steel", 75)
    for x in [-361, 250]:
        for z in [66, 260]:
            p.block((x, 4, z), (21, 60, 24), "Gunmetal", 4)
            p.bolt((x + 12, 0, z), "x", 7)
    finish(p)
    p = part("Throttle_plate", RSA, "throttle")
    p.tube(ZERO, "x", 66, 7, "Bronze", 52, bevel=1.5)
    p.tube(ZERO, "y", 8, 182, "Gunmetal", 28, bevel=1)
    p.tube((0, -93, 0), "y", 15, 12, "Nickel", 26, bevel=2)
    p.block((0, -96, -30), (14, 10, 72), "Steel", 6, 2, "y")
    p.bolt((0, -101, -60), "y", 7, "Brass", -1)
    p.bolt((0, -102, 0), "y", 8, "Nickel", -1)
    finish(p, (122, 0, 163), "throttle")
    for i, z in enumerate([-1, 0, 1]):
        trace(
            "Air_stream_" + str(i),
            RSA,
            "air",
            [
                (-414, -12, 163 + z * 45),
                (-320, -12, 163 + z * 38),
                (-204, -12, 163 + z * 27),
                (-65, -12, 163 + z * 36),
                (52, -12, 163 + z * 41),
                (189, -12, 163 + z * 41),
                (308, -12, 163 + z * 41),
            ],
            4,
            "air",
            7,
            6.4,
            False,
        )
    p = part("Pressure_taps", RSA, "impact")
    p.hose(
        [
            (-342, 1, 147),
            (-319, 1, 147),
            (-313, 1, 122),
            (-313, 1, 62),
            (-279, 1, 39),
            (-171, 1, 39),
            (-106, 1, 37),
            (-99, 1, 15),
        ],
        6,
        "Air",
        16,
    )
    p.tube((-340, 1, 147), "x", 9, 20, "Brass", 20, inner=6)
    p.hose([(-202, -14, 116), (-202, -14, 70), (-203, -14, 38), (-203, -14, 15)], 6, "Intake", 16)
    for x, z in [(-313, 81), (-202, 102), (-203, 17), (-99, 17)]:
        ferrule(p, (x, 0 if x != -202 and x != -203 else -14, z), "z", 7)
    finish(p)
    # Air force acts to the left. Inlet pressure on the left of the fuel diaphragm opposes it.
    p = part("Air_chambers", RSA, "airdisc")
    for x, ma in [(-202, "Intake"), (-99, "Air")]:
        housing(p, x, -49, 99, 70, ma, 61)
        housing(p, x, -49, 85, 61, "Shadow", 59)
    for x in [-252, -151, -48]:
        flanges(p, x, -49, 70)
    for x in [-259, -42]:
        housing(p, x, -49, 12, 70, "Rim", 12)
    finish(p)
    p = part("Fuel_chambers", RSA, "fueldisc")
    for x, ma in [(41, "Fuel"), (126, "Metered")]:
        housing(p, x, -49, 84, 58, ma, 50)
        housing(p, x, -49, 73, 50, "Shadow", 48)
    for x in [-2, 84, 169]:
        flanges(p, x, -49, 58)
    for x in [-4, 177]:
        housing(p, x, -49, 13, 58, "Rim", 10)
    finish(p)
    p = part("Valve_stem", RSA, "balance")
    p.tube((-16, 0, 0), "x", 5.5, 338, "Chromium", 24)
    p.tube((-26, 0, 0), "x", 11, 32, "Steel", 24, inner=5)
    ball(p, (155, 0, 0), (14, 14, 14), "Brass", 32)
    finish(p, (0, 0, -49), "balance")
    for key, x, r, role in [("Air_diaphragm", -151, 61, "airdisc"), ("Fuel_diaphragm", 84, 50, "fueldisc")]:
        p = part(key, RSA, role)
        p.tube(ZERO, "x", r, 6, "Ruby", 48, bevel=2)
        for s in [-1, 1]:
            p.tube((s * 5, 0, 0), "x", r * 0.73, 6, "Nickel", 40, bevel=1)
            p.tube((s * 11, 0, 0), "x", 17, 9, "Bronze", 8, bevel=1)
        finish(p, (x, 0, -49), "balance")
    p = part("Seat", RSA, "ball")
    p.wheel(
        (0, 0, -49), "x", [(164, 24), (182, 24), (182, 9), (170, 9), (164, 14)], "Bronze", 34, HALF, "Brass"
    )
    ferrule(p, (198, 0, -49), "x", 12)
    finish(p)
    # Metering path and sensing branch
    p = part("Inlet_strainer", RSA, "strainer")
    housing(p, -288, -213, 109, 32, "Rim", 27)
    for x in range(-334, -243, 7):
        p.tube((x, 0, -213), "x", 22, 2.9, "Brass", 24, inner=19, arc=HALF)
    for x in [-349, -226]:
        ferrule(p, (x, 0, -213), "x", 19)
    finish(p)
    trace("Servo_inlet", RSA, "strainer", [(-416, 0, -213), (-265, 0, -213), (-157, 0, -213)], 10, count=4)
    p = part("Raw_pressure", RSA, "fueldisc")
    p.hose(
        [
            (-195, 0, -213),
            (-193, 0, -165),
            (-174, 0, -147),
            (-78, 0, -147),
            (19, 0, -147),
            (32, 0, -137),
            (32, 0, -99),
        ],
        6,
        "Fuel",
        14,
    )
    ferrule(p, (32, 0, -117), "z", 7)
    finish(p)
    for x, z, key, drive, ma in [
        (-121, -213, "Mixture", "mixture", "Ruby"),
        (122, -213, "Idle", "idle", "Steel"),
    ]:
        p = part(key + "_body", RSA, drive)
        p.tube((x, 0, z), "y", 47, 44, "Gunmetal", 44, bevel=4)
        p.tube((x, -24, z), "y", 43, 9, "Nickel", 44, inner=33, bevel=1.5)
        for a in samples(0.78, TAU + 0.78, 4)[:-1]:
            p.bolt((x + 38 * cos(a), -30, z + 38 * sin(a)), "y", 3.5, "Brass", -1)
        finish(p)
        p = part(key + "_plate", RSA, drive)
        p.tube((0, -25, 0), "y", 32, 12, ma, 36, bevel=3)
        p.block((0, -32, 0), (56, 6, 12), "Linen", 4, 1, "y")
        if drive == "idle":
            p.block((0, -97, -30), (14, 10, 72), "Rim", 6, 2, "y")
            p.tube((0, -65, 0), "y", 6, 68, "Nickel", 20)
            p.bolt((0, -102, -60), "y", 7, "Brass", -1)
        else:
            p.block((0, -41, 25), (15, 10, 54), "Ruby", 6, 2, "y")
            p.tube((0, -43, 51), "y", 11, 16, "Ruby", 22, bevel=2)
        p.bolt((0, -104 if drive == "idle" else -47, 0), "y", 8, "Nickel", -1)
        finish(p, (x, 0, z), drive)
    p = part("Idle_link", RSA, "idle")
    p.bar((0, 0, -376), ZERO, 4.7, "Chromium")
    for z in [-376, 0]:
        p.tube((0, 0, z), "y", 9, 9, "Brass", 18, inner=4)
    finish(p, (122, -112, 163), "rod")
    trace("Metering_jet", RSA, "jet", [(-78, 0, -213), (0, 0, -213), (80, 0, -213)], 8, "out", 3)
    p = part("Fixed_orifice", RSA, "jet")
    p.wheel(
        (0, 0, -213),
        "x",
        [
            (-35, 18),
            (-21, 18),
            (-16, 26),
            (16, 26),
            (21, 18),
            (35, 18),
            (35, 11),
            (10, 6),
            (-10, 6),
            (-35, 11),
        ],
        "Brass",
        24,
        HALF,
        "Cut",
    )
    finish(p)
    trace(
        "Idle_outlet",
        RSA,
        "idle",
        [
            (164, 0, -213),
            (198, 0, -213),
            (219, 0, -184),
            (194, 0, -147),
            (150, 0, -140),
            (134, 0, -123),
            (134, 0, -97),
        ],
        9,
        "out",
        3,
    )
    trace(
        "Outlet",
        RSA,
        "ball",
        [(171, 0, -49), (224, 0, -49), (288, 0, -49), (338, 0, -43), (353, 0, -16), (353, 0, 42)],
        10,
        "out",
        4,
    )
    p = part("Metered_fittings", RSA, "ball")
    for c, ax in [((353, 0, 22), "z"), ((284, 0, -49), "x"), ((134, 0, -120), "z")]:
        ferrule(p, c, ax, 11)
    finish(p)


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


def intake():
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
    finish(p, drive="piston")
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
    finish(p, (275, 0, 0), "crank")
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
        "out",
        5,
        8,
    )
    for j in range(4):
        trace(
            "Mist_" + str(j),
            PORT,
            "nozzle",
            [(-231, -12, 212), (-235 + j * 3, -20, 185), (-255 + j * 16, -23, 148)],
            2,
            "spray",
            5,
            4.9,
            False,
        )
    # Mist that waits in the port while the intake valve is closed.
    trace(
        "Port_mist",
        PORT,
        "nozzle",
        [(-222, -26, 168), (-188, -26, 160), (-162, -26, 128), (-134, -26, 90)],
        2,
        "spray",
        4,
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
            9,
            5.8,
            False,
        )
