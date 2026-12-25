"""Crankshaft, valve gear and baked motion. Movements are inspectable with Auto Run off."""

import bpy
from math import asin, cos, pi, radians, sin
from mathutils import Vector
from geometry import Part, TAU, U
from motion import check, lift, slider, BORE, CAM, CROWN, CYLINDERS, DECK, L, LIFT, PERIOD, R, VALVES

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
    for start, end in ((-239, -176), (-36, 36), (176, 310)):
        p.tube((0, (start + end) / 2, 0), "y", 30, end - start, "Nickel", 44, inner=13, bevel=1.3)
    for num, s, y, fire in CYLINDERS:
        h = s * (1 if fire % 360 == 0 else -1)
        p.tube((h * R, y, 0), "y", 23, 42, "Chromium", 40, bevel=1.5)
        # Journal webs linking the common main axis to each offset crankpin
        for d in (-1, 1):
            j = y + d * 25
            p.block((h * 18, j, 0), (139, 14, 65), "Forged steel", 31, 2.1, "y")
            p.tube((h * R, j + d * 6.2, 0), "y", 19, 4, "Steel", 28, bevel=1)
            p.tube((h * R, j + d * 8, 0), "y", 9, 1.5, "Graphite", 24, bevel=0.6)
            if y * d > 0:
                p.block((-h * 45, j, 0), (40, 21, 78), "Nitrided steel", 15, 2, "y")
                for z in (-21, 21):
                    p.bolt((-h * 43, j + d * 10, z), "y", 6, "Nickel", d)
    for y in (106, -106):
        p.tube((0, y, 0), "y", 27, 38, "Steel", 32, bevel=1.5)
    for y in [-193, 0, 193]:
        p.tube((0, y, 0), "y", 34, 17, "Bronze", 44, inner=28, bevel=1)
        for d in (-1, 1):
            p.tube((0, y + 8 * d, 0), "y", 35, 2, "Nickel", 44, inner=28, bevel=0.6)
    p.gear((0, -225, 0), "y", CAM / 3, 24, 14, "Nickel", 26)
    p.tube((0, -238, 0), "y", 22, 8, "Steel", 32, bevel=1)
    p.bolt((0, -242, 0), "y", 13, "Bronze", -1)
    return p.finish()


def propeller():
    p = Part("Starter_ring_and_prop_flange", DRIVE, "flange")
    # Spoked support, rim, tooth band, paired grooves and bored mounting flange
    p.tube((0, 275, 0), "y", 54, 43, "Steel", 60, inner=28, bevel=2.2)
    p.gear((0, 276, 0), "y", 151, 144, 11, "Nickel", 136)
    p.tube((0, 278, 0), "y", 140, 22, "Nitrided steel", 96, inner=125, bevel=2)
    p.tube((0, 289, 0), "y", 136, 3, "Nickel", 88, inner=130, bevel=0.8)
    for j in range(12):
        a = TAU * j / 12
        p.wheel(
            (0, 276, 0),
            "y",
            [(-6, 129), (6, 129), (10, 44), (-11, 44)],
            "Steel",
            6,
            (a - 0.089, a + 0.089),
            "Forged steel",
        )
        if j % 2 == 0:
            p.bolt((107 * sin(a), 284, 107 * cos(a)), "y", 5, "Nickel")
    p.tube((0, 297, 0), "y", 86, 13, "Graphite", 72, inner=49, bevel=1)
    for y in (292, 302):
        p.tube((0, y, 0), "y", 90, 3, "Steel", 72, inner=42, bevel=0.9)
    p.tube((0, 306, 0), "y", 51, 21, "Nickel", 64, inner=24, bevel=1)
    p.tube((0, 321, 0), "y", 78, 16, "Aluminum", 72, inner=28, bevel=2.5)
    p.tube((0, 331, 0), "y", 40, 8, "Chromium", 52, inner=25, bevel=1)
    p.tube((0, 330, 0), "y", 25, 7, "Graphite", 44, inner=14)
    p.tube((0, 321, 0), "y", 23, 1, "Hose", 44)
    p.tube((0, 329, 0), "y", 73, 1, "Nickel", 72, inner=70)
    for j in range(6):
        a = TAU * (j + 0.5) / 6
        x, z = 56 * sin(a), 56 * cos(a)
        p.tube((x, 333, z), "y", 10.5, 10, "Forged steel", 24, inner=6, bevel=1)
        p.tube((x, 337, z), "y", 9, 2, "Chromium", 24, inner=6, bevel=0.35)
        p.tube((x, 329.5, z), "y", 6.1, 1.6, "Graphite", 20)
    return p.finish()


def camshaft():
    p = Part("Camshaft", MOVING, "cam")
    p.tube((0, -10, 0), "y", 11, 455, "Nickel", 28, bevel=1)
    for num, s, y, fire in CYLINDERS:
        for name, offset, start in VALVES:
            peak = radians(fire + start + 90) / 2 + (pi if s < 0 else 0)
            pts = []
            for j in range(64):
                a = j * TAU / 64
                # y-axis basis is (z,x). The nose points along the tappet at full lift.
                delta = (a - (peak + pi / 2) + pi) % TAU - pi
                r = 15 + (LIFT * cos(2 * delta) ** 2 if abs(delta) < pi / 4 else 0)
                pts.append((r * cos(a), r * sin(a)))
            p.solid((0, y + offset * s, 0), "y", pts, 14, "Steel", 0.7, True)
    for y in (0, -200, 200):
        p.tube((0, y, 0), "y", 16, 17, "Bronze", 32, inner=10, bevel=1)
    p.gear((0, -225, 0), "y", CAM * 2 / 3, 48, 14, "Steel", 67, pi / 48)
    p.tube((0, -225, 0), "y", 32, 21, "Forged steel", 48, inner=10, bevel=1.5)
    for j in range(6):
        a = TAU * j / 6
        p.wheel(
            (0, -225, 0),
            "y",
            [(-5, 69), (5, 69), (7, 26), (-7, 26)],
            "Steel",
            5,
            (a - 0.15, a + 0.15),
            "Steel",
        )
        p.bolt((24 * sin(a), -236, 24 * cos(a)), "y", 4, "Bronze", -1)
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
    base.tube((403, 0, CAM / 2), "y", 7.5, 48, "Chromium", 24, bevel=1)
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
    p.block((0, 0, 0), (15, 16, 126), "Forged steel", 6, 1.5, "y")
    for z in (-CAM / 2, CAM / 2):
        p.tube((0, 0, z), "y", 10, 20, "Nickel", 24, bevel=1)
        p.tube((0, 0, z), "y", 5, 22, "Bronze", 20, bevel=0.6)
    p.tube((0, 0, 0), "y", 17, 26, "Steel", 32, inner=8, bevel=1)
    p.tube((0, 0, 0), "y", 10, 30, "Brass", 24, inner=7, bevel=0.7)
    rocker = p.finish((s * 403, dy, CAM / 2))
    p = Part("Pushrod_" + lab, MOVING, "pushrod", num, s)
    p.tube((221, 0, 0), "x", 4.6, 348, "Nickel", 18)
    p.tube((36, 0, 0), "x", 10, 28, "Steel", 24, bevel=1.4)
    p.tube((22, 0, 0), "y", 7, 12, "Chromium", 24, bevel=0.9)
    for x in (55, 387):
        p.tube((x, 0, 0), "x", 6, 13, "Bronze", 18, bevel=1)
    push = p.finish()
    for obj in [valve, rocker, push, spring]:
        obj["valveType"] = name
    return dy, valve, spring, rocker, push


def build_motion():
    check()
    shaft_obj = shaft()
    flange = propeller()
    cam = camshaft()
    for i in range(0, PERIOD + 1, 5):
        a = 2 * TAU * i / PERIOD
        for ob, angle in ((shaft_obj, a), (flange, a), (cam, -a / 2)):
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
                rock.rotation_euler.y = s * asin(2 * t / CAM)
                push.location = Vector((s * t, dy, CAM)) * U
                key(v, i + 1, "location")
                key(spr, i + 1, "scale")
                key(rock, i + 1, "rotation_euler")
                key(push, i + 1, "location")
    for action in bpy.data.actions:
        for curve in action.fcurves:
            for k in curve.keyframe_points:
                k.interpolation = "LINEAR"
