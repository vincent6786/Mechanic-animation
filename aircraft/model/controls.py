"""Color-coded schematic kinematics. Bellcrank pins define both ends of each animated link.
Routing, arm lengths and linkage travel are representative, not installation data.
"""

from common import *
from foils import ELEV, RUD, RUD_AXIS, wing_axis, hinge_point, foil


def arm(name, ctrl, mat, at, axis, angle, *ends):
    p = Part(name, SYSTEM, mat + " bellcrank")
    p.bar(at - 23 * axis, at + 23 * axis, 21, "Steel", 16)
    p.bar(at - 29 * axis, at + 29 * axis, 11, "Nickel", 12)
    for end in ends:
        p.bar(at, end, 13, mat, 14)
        p.bar(end - axis * 15, end + axis * 15, 16, mat, 14)
        p.bar(end - axis * 19, end + axis * 19, 8, "Nickel", 12)
    hinge(pivot(p, at), ctrl, axis, angle)

    def socket(end):
        return lambda v: rotated(end, at, axis, angle(v))

    return [socket(e) for e in ends]


def wings():
    roll = lambda v: radians(17 * v)
    fl = lambda v: radians(43 * v)
    # Both stick bases drive a common transverse push-pull tube.
    left, right = [
        arm(
            "Stick_output_" + str(s),
            "roll",
            "Roll",
            S(272 * s, 2110, 741),
            Y,
            roll,
            S(272 * s, 2110, 635),
        )[0]
        for s in [-1, 1]
    ]
    link("Lateral_crosslink", SYSTEM, "Stick interconnect", "roll", left, right, 13, "Roll")
    arm("Roll_mixer", "roll", "Roll", S(0, 2110, 741), Y, roll, S(0, 2110, 635), S(0, 2110, 800))
    p = Part("Roll_torque_tube", SYSTEM, "Roll torque tube")
    p.bar(S(0, 2110, 741), S(0, 3005, 741), 14, "Roll", 16)
    for t in [2170, 2620, 2940]:
        p.tube(S(0, t, 741), "y", 22, 40, "Nickel", 14)
    hinge(pivot(p, S(0, 2110, 741)), "roll", Y, roll)
    mixer = arm("Aileron_drive", "roll", "Roll", S(0, 3005, 741), Y, roll, S(0, 3005, 635))[0]
    m = S(0, 2905, 644)
    drive, crank = arm("Flap_drive", "flaps", "Flaps", m, Y, fl, m + Z * 70, m + X * 92)
    p = Part("Flap_motor", SYSTEM, "Electric flap actuator")
    p.bar(S(93, 2610, 610), S(93, 2760, 610), 37, "Flaps", 18)
    p.tube(S(93, 2622, 610), "y", 40, 26, "Steel", 18)
    p.finish()
    link(
        "Flap_jackscrew", SYSTEM, "Jackscrew", "flaps", lambda v: S(93, 2720, 610), crank, 16, "Chromium"
    )
    for s, tag in [(-1, "L"), (1, "R")]:
        for flap, x, pin, ctrl, mat, name in [
            (False, 3890, mixer, "roll", "Roll", "Aileron"),
            (True, 1410, drive, "flaps", "Flaps", "Flap"),
        ]:
            o, axis = wing_axis(s, flap)
            at = hinge_point(s, x, flap)
            angle = flap_ang if flap else lambda v: roll_ang(s, v)
            # Hinge horn, cranked output and two moving pushrods per surface.
            horn = arm(name + "_horn_" + tag, ctrl, mat, at, axis, angle, at + Y * 36 - Z * 64)[0]
            pivot0 = foil(x * s, 0.623, 0)
            inpin = pivot0 - Y * 92
            outpin = pivot0 + X * 91 * s
            ang = (lambda v: radians(31 * v)) if flap else (lambda v: radians(-19 * v))
            inp, out = arm(name + "_crank_" + tag, ctrl, mat, pivot0, Z, ang, inpin, outpin)
            link(name + "_span_" + tag, SYSTEM, name + " pushrod", ctrl, pin, inp, 13, mat)
            link(name + "_short_" + tag, SYSTEM, name + " pushrod", ctrl, out, horn, 11, mat)


def tail_controls():
    pitch = lambda v: radians(15 * v)
    p = Part("Elevator_crossbar", SYSTEM, "Pitch interconnect")
    p.bar(S(-272, 2110, 741), S(272, 2110, 741), 16, "Pitch", 16)
    hinge(pivot(p, S(0, 2110, 741)), "pitch", X, pitch)
    front = arm("Pitch_lever", "pitch", "Pitch", S(57, 2110, 741), X, pitch, S(57, 2110, 607))[0]
    m = S(48, 3900, 866)
    before, after = arm("Pitch_relay", "pitch", "Pitch", m, X, pitch, m - Z * 130, m + Z * 106)
    t = S(15, 7335, 1096)
    t1, t2 = arm(
        "Pitch_tail_crank", "pitch", "Pitch", t, X, lambda v: radians(-15 * v), t - Z * 108, t - Y * 106
    )
    h = arm("Elevator_horn", "pitch", "Pitch", ELEV + X * 15, X, pitch_ang, ELEV + X * 15 + Y * 199)[0]
    for i, (a, b) in enumerate([(front, before), (after, t1), (t2, h)]):
        link("Elevator_pushrod_" + str(i + 1), SYSTEM, "Elevator pushrod", "pitch", a, b, 14, "Pitch")
    p = Part("Trim_cable", SYSTEM, "Trim Bowden cable")
    p.hose(
        [
            S(-29, 2200, 887),
            S(-63, 2395, 598),
            S(-78, 3100, 601),
            S(-68, 4430, 852),
            S(-41, 5680, 935),
            S(-23, 7040, 1047),
            S(-20, 7250, 1310),
            S(-20, 7370, 1766),
            S(-24, 7500, 1895),
            S(-18, 7771, 1920),
        ],
        9,
        "Trim",
        12,
        6,
    )
    p.finish()
    p = Part("Trim_actuator", SYSTEM, "Trim linkage")
    p.bar((-18, 0, 0), (-18, -126, -21), 8, "Trim", 10)
    p.tube((-18, -126, -21), "x", 14, 26, "Steel", 12)
    p.finish().parent = bpy.data.objects["Elevator"]
    p = Part("Trim_horn", SYSTEM, "Trim tab horn")
    p.bar((-18, 0, 0), (-18, 3, -24), 10, "Trim", 10)
    p.finish().parent = bpy.data.objects["Trim_tab"]
    center = RUD + RUD_AXIS * 72
    rud = arm(
        "Rudder_quadrant", "yaw", "Yaw", center, RUD_AXIS, yaw_ang, center - X * 112, center + X * 112
    )
    for s, tag in [(-1, "L"), (1, "R")]:
        a = S(s * 364, 1561, 938)
        pedal = lambda v: rotated(a - Z * 143, a, X, radians(s * 23 * v))
        p = Part("Rudder_guides_" + tag, SYSTEM, "Rudder cable guides")
        g = [
            S(s * x, t, h)
            for x, t, h in [
                (369, 1843, 692),
                (302, 2573, 596),
                (245, 3410, 679),
                (145, 4440, 914),
                (89, 5700, 996),
                (69, 7110, 1025),
            ]
        ]
        for q in g:
            p.tube(q, "z", 22, 17, "Nickel", 14, inner=6)
        for j in range(len(g) - 1):
            p.bar(g[j], g[j + 1], 8, "Yaw", 10)
        p.hose(
            [S(s * 364, 1510, 809), S(s * 362, 1683, 650), S(263 * s, 2232, 572), S(s * 390, 2930, 612)],
            6,
            "Hydraulic",
            10,
        )
        p.finish()
        link("Cable_forward_" + tag, SYSTEM, "Rudder cable", "yaw", pedal, lambda v: g[0], 8, "Yaw")
        link(
            "Cable_aft_" + tag, SYSTEM, "Rudder cable", "yaw", lambda v: g[-1], rud[int(s > 0)], 8, "Yaw"
        )
        link(
            "Pedal_tie_" + tag,
            SYSTEM,
            "Pedal interconnect",
            "yaw",
            pedal,
            lambda v: pedal(v) - s * X * 544,
            10,
            "Yaw",
        )


def engine_controls():
    p = Part("Fuel_supply", TANK, "Fuel routing")
    p.bar(S(0, 2610, 704), S(0, 2470, 802), 11, "Fuel feed", 12)
    p.tube(S(0, 2470, 839), "z", 36, 139, "Steel", 22, bevel=5)
    p.hose(
        [
            S(0, 2470, 802),
            S(51, 2356, 638),
            S(124, 1866, 600),
            S(142, 1364, 698),
            S(223, 1224, 752),
            S(193, 1047, 881),
            S(48, 716, 888),
        ],
        10,
        "Fuel feed",
        12,
    )
    p.tube(S(124, 1866, 610), "y", 32, 139, "Steel", 20, bevel=3)
    for t in (1812, 1920):
        p.tube(S(124, t, 610), "y", 34, 16, "Fuel feed", 20)
    p.finish()
    for i, (key, mat, dest) in enumerate(
        [
            ("throttle", "Nickel", S(-70, 540, 919)),
            ("governor", "Cobalt", S(135, 1031, 1180)),
            ("mixture", "Vermilion", S(76, 582, 898)),
        ]
    ):
        x = (i - 1) * 50
        a = S(x, 1950, 900)
        b = S(x, 1690, 859)
        p = Part(key + "_cable", SYSTEM, "Engine control cable")
        p.hose(
            [b, S(x * 2, 1352, 828), S(dest.x, 1172, dest.z - 25), dest + Y * (-109) - Z * 29],
            5.5,
            mat,
            10,
        )
        p.finish()
        link(
            key + "_pull",
            SYSTEM,
            "Engine control cable",
            key,
            lambda v: b,
            lambda v: rotated(a - Z * 57, a, X, radians(32 - 64 * v)),
            6,
            mat,
        )
        r = arm(key + "_output", key, mat, dest, X, lambda v: radians(32 - 64 * v), dest - Z * 32)[0]
        link(
            key + "_wire",
            SYSTEM,
            "Engine control cable",
            key,
            lambda v: dest - Y * 109 - Z * 29,
            r,
            5,
            mat,
        )


def controls():
    wings()
    tail_controls()
    engine_controls()
