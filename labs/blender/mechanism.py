"""Crankshaft, valve gear and baked motion. Movements are inspectable with Auto Run off."""

import bpy
from math import asin, cos, pi, radians, sin
from mathutils import Vector
from geometry import Part, TAU, U
from motion import (
    check, lift, phase, slider, ARM, BORE, CAM, CROWN, CYLINDERS, DECK, GEARS, L, LIFT, MIDDLE, PERIOD, R, TEETH, VALVES
)

MOVING = "01  Moving parts"
DRIVE = "02  Propeller drive"
FIXED = "03  Section supports"
SHELL = "04  Exterior"
CUT = "05  Section edges"
LIGHTS = "06  Studio"


def key(obj, frame, *paths):
    for path in paths:
        obj.keyframe_insert(data_path=path, frame=frame, group=obj.name)


def shaft():
    p = Part("Crankshaft", MOVING, "crank")
    for start, end in ((-214, -182), (-59, 0), (123, 318)):
        p.tube((0, (start + end) / 2, 0), "y", 30, end - start, "Nickel", 44, inner=13, bevel=1.3)
    for num, s, y, fire in CYLINDERS:
        h = s * (1 if fire % 360 == 0 else -1)
        p.tube((h * R, y, 0), "y", 23, 42, "Chromium", 40, bevel=1.5)
        # Outer cheek between the crankpin and the main journal next to it
        d = s
        j = y + d * 26
        p.block((h * 18, j, 0), (135, 14, 65), "Forged steel", 31, 2.1, "y")
        p.tube((h * R, j + d * 6.2, 0), "y", 19, 4, "Steel", 28, bevel=1)
        p.tube((h * R, j + d * 8, 0), "y", 9, 1.5, "Graphite", 24, bevel=0.6)
        if num in (1, 4):
            p.block((-h * 45, j, 0), (40, 21, 78), "Nitrided steel", 15, 2, "y")
            for z in (-21, 21):
                p.bolt((-h * 43, j + d * 10, z), "y", 6, "Nickel", d)
    # One long cheek joins the two opposite crankpins of a pair
    for y in ((CYLINDERS[0][2] + CYLINDERS[1][2]) / 2, (CYLINDERS[2][2] + CYLINDERS[3][2]) / 2):
        p.block((0, y, 0), (2 * R + 58, 23, 62), "Forged steel", 30, 2.1, "y")
        for d in (-1, 1):
            p.tube((0, y + d * 11.8, 0), "y", 22, 1.6, "Steel", 28, bevel=0.6)
    for y in [-205, MIDDLE, 150, 226]:
        p.tube((0, y, 0), "y", 34, 17 if y != MIDDLE else 30, "Bronze", 44, inner=28, bevel=1)
        for d in (-1, 1):
            p.tube((0, y + (15 if y == MIDDLE else 8) * d, 0), "y", 35, 2, "Nickel", 44, inner=28, bevel=0.6)
    timing_gear(p, "crank", "Nickel")
    p.tube((0, -224, 0), "y", 13, 22, "Steel", 32, bevel=1)
    p.bolt((0, -235, 0), "y", 8, "Bronze", -1)
    return p.finish()


def propeller():
    p = Part("Starter_ring_and_prop_flange", DRIVE, "flange")
    # Crankshaft flange with its pilot
    p.tube((0, 309, 0), "y", 74, 14, "Nickel", 64, inner=24, bevel=1)
    p.tube((0, 326, 0), "y", 28.5, 24, "Chromium", 52, inner=23, bevel=1)
    p.tube((0, 327, 0), "y", 23.5, 4, "Graphite", 44)
    # Closed, dished ring gear support. 149 teeth: with the 9 teeth of the pinion this is 16.556 to 1.
    p.wheel(
        (0, 0, 0),
        "y",
        [(272, 113), (278, 113), (278, 146), (291, 146), (291, 105), (324, 84), (324, 29)]
        + [(317, 29), (317, 78), (286, 99), (272, 99)],
        "Steel",
        96,
        smooth=False,
    )
    p.gear((0, 284, 0), "y", 157.7, 149, 12, "Nickel", 145)
    for r in (102, 143):
        p.tube((0, 291.4, 0), "y", r, 1, "Nickel", 96, inner=r - 2)
    # Drive bushings for the propeller, two holes that only save weight
    for j in range(6):
        a = TAU * (j + 0.5) / 6
        x, z = 60.3 * sin(a), 60.3 * cos(a)
        p.tube((x, 326, z), "y", 10, 7, "Chromium", 28, inner=6.5, bevel=0.6)
        p.tube((x, 324.6, z), "y", 6.6, 1, "Graphite", 20)
        a = TAU * j / 6
        p.tube((60.3 * sin(a), 324.2, 60.3 * cos(a)), "y", 7, 0.8, "Graphite", 24)
    # Groove for the alternator belt, just behind the ring gear
    p.wheel(
        (0, 0, 0),
        "y",
        [(248, 126), (254, 126), (257, 115), (263, 115), (266, 126), (272, 126), (272, 100), (248, 100)],
        "Nitrided steel",
        96,
        smooth=False,
    )
    p.wheel((0, 0, 0), "y", [(255, 101), (264, 101), (264, 74), (255, 74)], "Forged steel", 72, smooth=False)
    p.tube((0, 279.5, 0), "y", 75, 47, "Forged steel", 60, inner=30, bevel=2)
    return p.finish()


GEAR_Y = -225


def timing_gear(p, name, mat, at=(0, 0)):
    r = GEARS[name][1]
    n = round(TEETH * r / GEARS["crank"][1])
    if r < 30:
        p.gear((at[0], GEAR_Y, at[1]), "y", r, n, 13, mat, 11, phase(name))
        return
    p.gear((at[0], GEAR_Y, at[1]), "y", r, n, 12, mat, r - 8, phase(name))
    p.tube((at[0], GEAR_Y, at[1]), "y", r - 7, 5, mat, 48, inner=12, bevel=0.6)
    p.tube((at[0], GEAR_Y, at[1]), "y", 17, 18, "Forged steel", 36, inner=10, bevel=1.5)
    p.tube((at[0], GEAR_Y, at[1] + r - 13), "y", 2.4, 5.6, "Graphite", 12)  # timing mark


def timing_train():
    """The gears between crankshaft, camshaft and magnetos. Each has its own object that turns."""
    out = []
    for name in ("idlerL", "idlerR", "magnetoL", "magnetoR"):
        (x, z), r, turns, _ = GEARS[name]
        p = Part("Gear_" + name, MOVING, "gears")
        timing_gear(p, name, "Steel" if r > 30 else "Nickel")
        p.tube((0, GEAR_Y - 8, 0), "y", 10, 22, "Nickel", 28, bevel=1)
        ob = p.finish((x, 0, z))
        ob["turns"] = turns
        out.append(ob)
    return out


def camshaft():
    p = Part("Camshaft", MOVING, "cam")
    p.tube((0, -34, 0), "y", 11, 404, "Nickel", 28, bevel=1)
    for num, s, y, fire in CYLINDERS:
        for name, offset, start in VALVES:
            # Cylinders 1 and 2 use one intake lobe, 3 and 4 the other. It is drawn once.
            shared = name == "Intake"
            if shared and s < 0:
                continue
            # The cam turns the same way as the crankshaft, at half its speed.
            peak = radians(fire + start + 90) / 2
            nose = (pi / 2 if s > 0 else -pi / 2) - peak
            pts = []
            for j in range(64):
                a = j * TAU / 64
                # y-axis basis is (z,x). The nose points along the tappet at full lift.
                delta = (a - nose + pi) % TAU - pi
                r = 15 + (LIFT * cos(2 * delta) ** 2 if abs(delta) < pi / 4 else 0)
                pts.append((r * cos(a), r * sin(a)))
            p.solid((0, y + offset * s, 0), "y", pts, 19 if shared else 14, "Steel", 0.7, True)
    for y in (MIDDLE, -204, 150):
        p.tube((0, y, 0), "y", 16, 17, "Bronze", 32, inner=10, bevel=1)
    timing_gear(p, "cam", "Steel")
    for j in range(4):
        a = TAU * j / 4
        p.bolt((13.5 * sin(a), GEAR_Y - 9, 13.5 * cos(a)), "y", 3, "Bronze", -1)
    return p.finish((0, 0, CAM))


def conrod(num, s):
    p = Part(f"Rod_{num}", MOVING, "rod", num, s)
    # Tapered beam, edge flanges and split big end
    p.solid((0, 0, 0), "y", [(-16, 18), (-9, L - 9), (9, L - 9), (16, 18)], 10, "Bronze", 1)
    for d in (-1, 1):
        p.bar((23, 0, d * 14), (L - 11, 0, d * 8), 4, "Brass", 12)
        p.block((0, 0, d * 29), (28, 29, 10), "Bronze", 3, 1)
        p.bolt((-14, 0, d * 29), "x", 5, "Nickel", -1)
    for x, r, ri, w in [(0, 32, 23, 32), (L, 20, 13, 27)]:
        p.tube((x, 0, 0), "y", r, w, "Bronze", 40, inner=ri, bevel=1.4)
        for d in (-1, 1):
            p.tube((x, d * w / 2, 0), "y", r - 1.8, 1.5, "Brass", 36, inner=ri, bevel=0.5)
    return p.finish()


def piston(num, s):
    p = Part(f"Piston_{num}", MOVING, "piston", num, s)
    r = BORE / 2 - 0.32
    p.tube((7, 0, 0), "x", r - 0.45, 72, "Aluminum", 64, inner=r - 5, bevel=1.5)
    p.tube((44, 0, 0), "x", r, 14, "Aluminum", 64, bevel=1.5)
    p.tube((CROWN, 0, 0), "x", r - 4, 0.24, "Fin edge", 60, inner=r - 6)
    for k in (21, 30, 39):
        p.tube(
            (k, 0, 0),
            "x",
            r + 0.2,
            3.6 if k == 21 else 2.7,
            "Nitrided steel",
            64,
            inner=r - 2,
            bevel=0.32,
        )
        p.tube((k - 2.4, 0, 0), "x", r, 0.9, "Chromium", 64, inner=r - 2)
    p.tube((0, 0, 0), "y", 13, 129.6, "Nickel", 36, inner=8, bevel=1)
    for d in (-1, 1):
        p.tube((0, d * 63, 0), "y", 15, 4, "Steel", 36, inner=9, bevel=0.65)
        p.tube((0, d * 64.6, 0), "y", 9.1, 0.5, "Graphite", 28)
        p.tube((0, d * 65, 0), "y", 11, 0.7, "Bronze", 28, inner=9)
    return p.finish()


def valve_gear(num, s, y, name, off):
    intake = name == "Intake"
    dy = y + off * s
    lab = f"{name}_{num}"
    base = Part("Pivot_" + lab, MOVING, "pivot", num, s)
    base.tube((401, 0, ARM / 2), "y", 7.5, 44, "Chromium", 24, bevel=1)
    base.tube((342, 0, 0), "x", 17, 3, "Nickel", 24, inner=6, bevel=0.5)
    base.finish((0, dy, 0))
    p = Part("Valve_" + lab, MOVING, "valve", num, s)
    p.tube(
        (DECK + 1.7, 0, 0),
        "x",
        25 if intake else 21,
        5.4,
        "Nickel" if intake else "Exhaust",
        40,
        bevel=1.7,
    )
    p.wheel((DECK, 0, 0), "x", [(4, 20), (8, 10), (13, 5), (13, 3), (4, 3)], "Chromium", 28)
    p.tube(((397 + DECK) / 2, 0, 0), "x", 4.9, 397 - DECK, "Chromium", 20)
    p.tube((386, 0, 0), "x", 17, 5, "Bronze", 32, bevel=1.3)
    p.tube((390, 0, 0), "x", 10, 5, "Nickel", 24, bevel=1)
    valve = p.finish()
    p = Part("Spring_" + lab, MOVING, "spring", num, s)
    pts = [(i * 41 / 84, 13 * sin(TAU * i / 14), 13 * cos(TAU * i / 14)) for i in range(85)]
    p.hose(pts, 2.25, "Steel", 8, 1)
    spring = p.finish((s * 343, dy, 0))
    p = Part("Rocker_" + lab, MOVING, "rocker", num, s)
    p.block((0, 0, 0), (14, 15, ARM + 4), "Forged steel", 6, 1.5, "y")
    for z in (-ARM / 2, ARM / 2):
        p.tube((0, 0, z), "y", 8.5, 19, "Nickel", 24, bevel=1)
        p.tube((0, 0, z), "y", 4.5, 21, "Bronze", 20, bevel=0.6)
    p.tube((0, 0, 0), "y", 14, 26, "Steel", 32, inner=8, bevel=1)
    p.tube((0, 0, 0), "y", 10, 30, "Brass", 24, inner=7, bevel=0.7)
    rocker = p.finish((s * 401, dy, ARM / 2))
    p = Part("Pushrod_" + lab, MOVING, "pushrod", num, s)
    # The tappet slides level with the cam. The rod slopes down to the rocker.
    a, b = Vector((52, 0, 0)), Vector((391, 0, ARM - CAM))
    p.bar(a, b, 4.6, "Nickel", 18)
    p.tube((37, 0, 0), "x", 10, 28, "Steel", 24, bevel=1.4)
    p.tube((22, 0, 0), "y", 7, 12, "Chromium", 24, bevel=0.9)
    for q in (a, b):
        e = (b - a).normalized() * 6
        p.bar(q - e, q + e, 6, "Bronze", 18, e=1)
    push = p.finish()
    for obj in [valve, rocker, push, spring]:
        obj["valveType"] = name
    return dy, valve, spring, rocker, push


def build_motion():
    check()
    shaft_obj = shaft()
    flange = propeller()
    cam = camshaft()
    train = [(ob, ob["turns"]) for ob in timing_train()]
    for i in range(0, PERIOD + 1, 5):
        a = 2 * TAU * i / PERIOD
        for ob, angle in [(shaft_obj, a), (flange, a), (cam, a / 2)] + [(ob, a * t) for ob, t in train]:
            ob.rotation_euler.y = angle
            key(ob, i + 1, "rotation_euler")
    for num, s, y, fire in CYLINDERS:
        rod = conrod(num, s)
        slug = piston(num, s)
        gear = [(valve_gear(num, s, y, name, off), start) for name, off, start in VALVES]
        for i in range(PERIOD + 1):
            theta = i * 720 / PERIOD
            x, z, w, phi = slider(theta, s, fire)
            rod.location = Vector((x, y, z)) * U
            rod.rotation_euler.y = phi
            slug.location = Vector((w, y, 0)) * U
            key(rod, i + 1, "location", "rotation_euler")
            key(slug, i + 1, "location")
            for (dy, v, spr, rock, push), start in gear:
                t = lift(theta, fire, start)
                v.location = Vector((-s * t, dy, 0)) * U
                spr.scale.x = (41 - t) / 41
                rock.rotation_euler.y = s * asin(2 * t / ARM)
                push.location = Vector((s * t, dy, CAM)) * U
                key(v, i + 1, "location")
                key(spr, i + 1, "scale")
                key(rock, i + 1, "rotation_euler")
                key(push, i + 1, "location")
    for action in bpy.data.actions:
        for curve in action.fcurves:
            for k in curve.keyframe_points:
                k.interpolation = "LINEAR"
