"""Propeller, engine hierarchy and fixed tricycle undercarriage."""

from common import *
from mechanism import build_motion
from exterior import build_exterior, front_accessories

MOTOR = S(0, 731, 1120)  # hub face to flywheel, matching the compartment model
HUB = S(0, 274, 1120)


def powerplant():
    build_motion()
    build_exterior()
    front_accessories()
    eng = empty("Lycoming_IO_360_M1A", MOUNT, "Powerplant", MOTOR)
    for key in ENGINE:
        for obj in layer(key).objects:
            obj.parent = eng
            obj["channel"] = "engine"
            obj["engine"] = True
            if obj.animation_data:
                for curve in obj.animation_data.action.fcurves:
                    # Duplicate the complete crank cycle explicitly for interchange readers.
                    first = [tuple(k.co) for k in curve.keyframe_points]
                    delta = first[-1][1] - first[0][1]
                    for frame, y in first[1:]:
                        curve.keyframe_points.insert(frame + 240, y + delta, options={"FAST"})
                    curve.update()
    # Cone, polished rim and backing plate turn together with the crank flange.
    root = empty("Propeller_hub", PROP, "Propeller hub", HUB)
    key_spin(root, "engine", 1, 4)
    p = Part("Spinner", PROP, "Spinner")
    rings = []
    for t, w in [(0, 3), (8, 33), (30, 64), (83, 110), (154, 147), (213, 169), (291, 188), (350, 192)]:
        rings.append([S(w * sin(a), t - 274, w * cos(a)) for a in samples(0, TAU, 56)[:-1]])
    loft(p, rings, "Chromium", True)
    p.tube(S(0, 81, 0), "y", 193, 14, "Flight blue", 56, bevel=2)
    p.tube(S(0, 96, 0), "y", 95, 27, "Steel", 40, bevel=3)
    for a in samples(0, TAU, 12)[:-1]:
        p.bolt(S(161 * sin(a), 88, 161 * cos(a)), "y", 5, "Nickel", -1)
    p.finish().parent = root
    for k in range(3):
        offset = empty("Blade_station_" + str(k + 1), PROP, "Propeller")
        offset.parent = root
        offset.rotation_euler.y = k * TAU / 3
        p = Part("MT_blade_" + str(k + 1), PROP, "Blade pitch")

        # An airfoil section with radial twist, rounded tip and a contrasting safety band
        def blade_row(r):
            width, thick, twist, shift = spline(
                [
                    (130, 83, 76, 44, 0),
                    (217, 86, 67, 40, 0),
                    (295, 130, 45, 36, 10),
                    (390, 165, 32, 30, 15),
                    (555, 155, 23, 22, 14),
                    (740, 129, 16, 16, 5),
                    (875, 99, 13, 14, -6),
                    (915, 82, 10, 13, -11),
                    (932, 53, 8, 12, -18),
                    (938, 11, 5, 11, -20),
                ],
                r,
            )
            angles = samples(0, TAU, 22)[:-1]
            return [
                Quaternion(Z, radians(twist))
                @ Vector((shift + cos(a) * width * 0.5, sin(a) * thick * 0.5, r))
                for a in angles
            ]

        for a, b, mat in [
            (158, 823, "Graphite"),
            (823, 845, "Porcelain"),
            (845, 875, "Graphite"),
            (875, BLADE_TIP, "Pinstripe"),
        ]:
            loft(p, [blade_row(r) for r in samples(a, b, max(2, int((b - a) / 14)))], mat)
        p.tube((0, 0, 189), "z", 52, 45, "Nickel", 24, bevel=5)
        p.tube((0, 0, 211), "z", 51, 8, "Hose", 24, bevel=2)
        obj = p.finish()
        obj.parent = offset
        hinge(obj, "governor", Z, lambda v: radians(GOVERNOR_FINE - GOVERNOR_RANGE * v))


def wheel(name, parent, r, width, side):
    p = Part(name, GEAR, "Wheel and tire")
    w = width * 0.5
    p.wheel(
        (0, 0, 0),
        "x",
        [
            (-w * 0.66, r),
            (w * 0.66, r),
            (w * 0.93, r * 0.89),
            (w, r * 0.73),
            (w * 0.78, r * 0.46),
            (-w * 0.78, r * 0.46),
            (-w, r * 0.73),
            (-w * 0.93, r * 0.89),
        ],
        "Rubber",
        46,
    )
    for i in (-0.42, 0, 0.42):
        p.tube((w * i, 0, 0), "x", r + 0.5, 5, "Hose", 48, inner=r - 3)
    p.tube((0, 0, 0), "x", r * 0.51, width * 0.92, "Aluminum", 40, inner=23, bevel=5)
    for d in (-1, 1):
        p.tube((d * w * 0.92, 0, 0), "x", r * 0.42, 9, "Steel", 32, bevel=1)
        p.tube((d * w * 0.98, 0, 0), "x", r * 0.21, 19, "Nickel", 24, bevel=4)
        for a in samples(0, TAU, 6)[:-1]:
            p.bolt((d * w * 0.97, r * 0.30 * cos(a), r * 0.30 * sin(a)), "x", 7, "Nickel", d)
    if side:
        p.tube((-side * (w + 14), 0, 0), "x", r * 0.56, 9, "Chromium", 40, inner=51, bevel=2)
    p.block((w * 0.60, 0, -r + 0.5), (12, 22, 3), "Porcelain", 2, 0.8)
    ob = p.finish()
    ob.parent = parent
    key_spin(ob, "wheelR" if side == 1 else "wheelL" if side == -1 else "wheelN", 0, -4 if side else -5)


def undercarriage():
    for s, nm in [(-1, "Left"), (1, "Right"), (0, "Nose")]:
        main = bool(s)
        r = 205 if main else 166
        center = S(1485 * s, 2890 if main else 1210, r)
        caster = S(0, 1155, 375)
        root = empty(
            nm + "_axle", GEAR, "Main axle" if main else "Nose caster", center if main else caster
        )
        axle = root
        if not main:
            hinge(root, "caster", Z, lambda t: radians(-33 * t))
            axle = empty("Nose_axle", GEAR, "Nose axle", center - caster)
            axle.parent = root
            p = Part("Caster_fork", GEAR, "Nose caster")
            for d in [-1, 1]:
                p.hose(
                    [S(0, 0, 0), S(75 * d, 2, -8), S(98 * d, 30, -95), S(98 * d, 55, -209)],
                    17,
                    "Steel",
                    14,
                    6,
                )
            p.tube((0, 0, 5), "z", 49, 51, "Nickel", 28, bevel=4)
            p.finish().parent = root
            p = Part("Nose_strut", GEAR, "Nose strut")
            p.bar(caster, S(0, 1526, 720), 38, "Chromium", 24)
            p.bar(S(0, 1280, 488), S(0, 1546, 740), 57, "Porcelain", 24)
            p.bar(caster, caster + Z * 66, 39, "Steel")
            p.finish()
        else:
            p = Part(nm + "_leaf_strut", GEAR, "Main gear leg")
            rows = []
            for u in samples(0, 1, 15):
                x = mix(365, 1485, u)
                t = mix(2820, 2890, u)
                z = 625 - 351 * u - 65 * u**4
                rows.append(
                    [
                        S(s * x, t + cos(a) * (136 - u * 64), z + sin(a) * (42 - u * 17))
                        for a in samples(0, TAU, 20)[:-1]
                    ]
                )
            loft(p, rows, "Porcelain", s == 1)
            p.tube(center - X * 125 * s, "x", 42, 110, "Steel", 24, bevel=5)
            p.hose(
                [
                    S(390 * s, 2930, 612),
                    S(910 * s, 2960, 423),
                    S(1320 * s, 2965, 306),
                    S(1376 * s, 2980, 214),
                ],
                6,
                "Hydraulic",
                10,
            )
            p.finish()
            p = Part(nm + "_caliper", GEAR, "Disc brake")
            p.block((-s * 100, -90, 0), (76, 59, 95), "Vermilion", 19, 4, "x")
            p.tube((-s * 139, -86, 1), "x", 30, 20, "Nickel", 20, bevel=3)
            p.finish().parent = axle
            p = Part(nm + "_piston", GEAR, "Brake piston")
            p.tube((0, 0, 0), "x", 24, 29, "Steel", 24, bevel=2)
            ob = p.finish()
            ob.parent = axle
            animate(
                ob,
                "brakeR" if s > 0 else "brakeL",
                lambda o, v: setattr(o, "location", S(-s * (131 - 11 * v), 80, 0) * U),
                ("location",),
            )
        wheel(nm + "_wheel", axle, r, 156 if main else 119, s)
        p = Part(nm + "_wheel_fairing", PANTS, "Wheel fairing")
        rings = []
        for u in samples(-1, 1.9, 40):
            width, top, bot = spline(
                [
                    (-1, 0.025, 0.37, 0.32),
                    (-0.91, 0.38, 0.66, -0.06),
                    (-0.60, 0.58, 0.98, -0.35),
                    (0, 0.62, 1.14, -0.45),
                    (0.53, 0.56, 1.08, -0.39),
                    (1.28, 0.35, 0.77, -0.13),
                    (1.83, 0.11, 0.38, 0.14),
                    (1.90, 0.035, 0.29, 0.24),
                ],
                u,
            )
            width = width if width < 5 else 0.025
            rings.append(
                [
                    S(width * r * sin(a), r * u * 1.33, r * (mix(bot, top, 0.5 + 0.5 * cos(a))))
                    for a in samples(0, TAU, 30)[:-1]
                ]
            )
        loft(p, rings, "Porcelain", True)
        for d in (-1, 1):
            stripe = []
            for i, row in enumerate(rings[1:-1]):
                lo, hi = row[15].z, row[0].z
                curve = []
                for t in [0.48, 0.59, 0.69]:
                    u = t - 0.225 * i / 38
                    from math import acos

                    a = acos(2 * u - 1)
                    curve.append(Vector((d * (abs(row[7].x) * sin(a) + 3), row[0].y, mix(lo, hi, u))))
                stripe.append(curve)
            surface(p, stripe, "Flight blue", d < 0)
        p.finish().parent = axle
