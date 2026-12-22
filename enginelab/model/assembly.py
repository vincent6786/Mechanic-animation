"""Educational ignition assemblies. Local dimensions are in mm."""

from common import *
from exterior import build_exterior
from mechanism import shaft, propeller, camshaft, piston, conrod, valve_gear
from motion import CYLINDERS, VALVES, check

FIRE = "44  Combustion chamber"
MOTOR = "46  Starter drive"
POWER = "47  Starting circuit"
CAM = LIGHTS
ORIGINS = {FIRE: (0, 1600, 0)}
NAMES = {FIRE: "Bore_section"}
DRIVEN = []
ZERO = (0, 0, 0)
ORDER = [1, 3, 2, 4]
SIDES = [("L", -1, "Blue"), ("R", 1, "Gold")]


def setup():
    FINISH.update(
        {
            "Body": ("384e66", 0.46, 0.34),
            "Rim": ("a8bfcc", 0.68, 0.25),
            "Panel": ("162637", 0.24, 0.35),
            "Wire": ("ad4618", 0.65, 0.28),
            "Copper": ("e98238", 0.62, 0.28),
            "Bone": ("e5e9de", 0.17, 0.27),
            "Blue": ("0b9cff", 0.18, 0.29),
            "Gold": ("ff891a", 0.2, 0.27),
            "North": ("e1423c", 0.3, 0.28),
            "South": ("116dc6", 0.32, 0.31),
            "LiveL": ("5cdeff", 0.15, 0.27),
            "LiveR": ("ffb533", 0.13, 0.26),
            "Arc": ("ddfbff", 0.06, 0.12),
            "Fire": ("ff8227", 0.17, 0.31),
            "Return": ("68e7bc", 0.29, 0.27),
        }
    )
    palette()
    for k, v in [
        ("Arc", 3.5),
        ("LiveL", 1.15),
        ("LiveR", 1.1),
        ("Fire", 0.48),
        ("Return", 0.4),
        ("Blue", 0.15),
        ("Gold", 0.16),
    ]:
        n = MATS[k].node_tree.nodes["Principled BSDF"]
        n.inputs["Emission Color"].default_value = MATS[k].diffuse_color
        n.inputs["Emission Strength"].default_value = v


def make(p, loc=ZERO, drive="", side="", index=0):
    ob = p.finish(loc)
    if side:
        ob["bank"] = side
    if drive:
        ob["drive"] = drive
        ob["index"] = index
        DRIVEN.append(ob)
    return ob


def ring(p, x, y, z, r, w, h, ma):
    p.tube((x, y, z), "y", r, h, ma, 56, inner=r - w, bevel=min(1.6, w * 0.28))


def screw_ring(p, x, y, z, r, n=8):
    for a in samples(0, TAU, n)[:-1]:
        p.bolt((x + r * cos(a), y, z + r * sin(a)), "y", 5.4, "Nickel", -1)


def chamber():
    # End view down the bore. Each band is clipped to the circular chamber with a narrow leading edge.
    p = Part("Cylinder_head", FIRE, "chamber")
    p.tube((0, 27, 0), "y", 217, 51, "Body", 96, bevel=5)
    for r, w, y, m in [
        (202, 30, 1, "Nickel"),
        (181, 10, -12, "Graphite"),
        (169, 9, -14, "Copper"),
        (160, 6, -12, "Forged steel"),
    ]:
        ring(p, 0, y, 0, r, w, 19, m)
    p.tube((0, 0, 0), "y", 156, 12, "Panel", 96, bevel=4)
    for r in [148, 116, 80, 42]:
        ring(p, 0, -7, 0, r, 1.5, 3, "Steel")
    screw_ring(p, 0, -11, 0, 191, 12)
    make(p)
    for side, d, ma in SIDES:
        p = Part("Spark_plug_" + side, FIRE, "plug" + side)
        for x, r, h, m in [
            (141, 4, 23, "Nickel"),
            (158, 11, 24, "Ceramic"),
            (189, 24, 49, "Steel"),
            (217, 30, 10, "Rim"),
            (238, 36, 34, "Nickel"),
            (290, 22, 77, "Ceramic"),
            (335, 26, 21, "Bronze"),
            (367, 19, 45, ma),
        ]:
            p.tube((d * x, -31, 0), "x", r, h, m, 6 if x == 238 else 28, bevel=2)
        for x in range(263, 321, 10):
            p.tube((d * x, -31, 0), "x", 26, 5, "Bone", 28, bevel=1)
        for x in range(166, 209, 6):
            p.tube((d * x, -31, 0), "x", 26, 3, "Rim", 24, bevel=0.8)
        p.hose(
            [(165 * d, -31, 20), (137 * d, -31, 20), (120 * d, -31, 16), (120 * d, -31, 0)],
            4,
            "Nickel",
            12,
        )
        make(p, side=side)
        p = Part("Plug_arc_" + side, FIRE, "spark")
        p.hose([(0, 0, 0), (4 * d, 0, 3), (7 * d, 0, -3), (12 * d, 0, 1)], 2.6, "Arc", 9, 2)
        ball(p, (6 * d, 0, 0), (6, 3, 6), "Arc")
        make(p, (119 * d, -36, 0), "arc", side)
        p = Part("Collar_" + side, FIRE, "plug" + side)
        p.tube(ZERO, "x", 28, 9, "Live" + side, 28, inner=16, bevel=1)
        make(p, (324 * d, -31, 0), "enabled", side)
        fronts(side, d * 125, 0, "wave", "Fire", -11)


def fronts(side, x, z, kind, mat, y):
    for k in range(16):
        p = Part("Front_" + side + "_" + str(k), FIRE, "burn" if kind == "wave" else "hot")

        def at(i, r):
            a = TAU * i / 80
            return Vector((x + r * cos(a), 0, z + r * sin(a)))

        for j in range(80):
            r = k * 18 + 0.001
            poly = [at(j, r), at(j, r + 18), at(j + 1, r + 18), at(j + 1, r)]
            clipped = []
            for a, b in zip(poly, poly[1:] + poly[:1]):
                if a.length < 154:
                    clipped.append(a)
                if (a.length < 154) != (b.length < 154):
                    lo, hi = (a, b) if a.length < 154 else (b, a)
                    for _ in range(10):
                        m = (lo + hi) * 0.5
                        if m.length < 154:
                            lo = m
                        else:
                            hi = m
                    clipped.append(lo)
            if len(clipped) >= 3:
                p.face(p.loop(clipped), mat)
        if p.verts:
            make(p, (0, y - 0.1 * (side == "L"), 0), kind, side, k)


def hotspot():
    fronts("H", 0, 113, "early", "North", -13)
    p = Part("Glowing_deposit", FIRE, "hot")
    ball(p, ZERO, (11, 6, 11), "LiveR")
    ball(p, (0, -4, 0), (6, 5, 6), "Arc")
    make(p, (0, -21, 113), "spot")
    for k in range(3):
        p = Part("Pressure_ring_" + str(k), FIRE, "knock")
        ring(p, 0, 0, 0, 100, 4, 2, "Arc")
        make(p, (0, -22, 45), "shock", "", k)


def engine():
    check()
    build_exterior()
    bpy.data.objects.remove(bpy.data.objects["Starter_motor"], do_unlink=True)

    def moving(o, d=1, fire=0, start=0):
        o["drive"] = o["role"]
        o["side"] = d
        o["fire"] = fire
        o["start"] = start
        DRIVEN.append(o)

    for o in [shaft(), propeller(), camshaft()]:
        moving(o)
    for n, d, y, f in CYLINDERS:
        for o in [conrod(n, d), piston(n, d)]:
            o.location.y = y * U
            moving(o, d, f)
        for name, off, start in VALVES:
            dy, v, spring, rock, push = valve_gear(n, d, y, name, off)
            v.location.y = dy * U
            push.location = Vector((0, dy, 121)) * U
            for o in [v, spring, rock, push]:
                moving(o, d, f, start)


def starter():
    # Pinion pitch circle tangent to the ring. Move along the engine axis.
    beta = radians(225)  # bottom front left of the crankcase (DA40 AMM 80-00-00 p.3)
    x, z = [a * 151 * 13 / 12 for a in [sin(beta), cos(beta)]]
    p = Part("Motor_housing", MOTOR, "motor")
    for y, r, l, m in [
        (69, 37, 10, "Steel"),
        (127, 38, 107, "Body"),
        (177, 41, 16, "Nickel"),
        (195, 34, 23, "Steel"),
        (211, 22, 12, "Rim"),
        (219, 15, 7, "Bronze"),
    ]:
        p.tube((x, y, z), "y", r, l, m, 48, bevel=2)
    for y in (82, 157, 162, 167):
        ring(p, x, y, z, 39, 3, 3, "Nickel")
    for a in samples(0, TAU, 6)[:-1]:
        xx = x + 36 * cos(a)
        zz = z + 36 * sin(a)
        p.tube((xx, 125, zz), "y", 2.7, 116, "Nickel")
        p.bolt((xx, 185, zz), "y", 4, "Steel", 1)
    make(p)
    p = Part("Drive_shaft", MOTOR, "motor")
    p.tube(ZERO, "y", 6, 66, "Nickel", 24, bevel=1)
    p.bar((0, -31, 5), (0, 31, 5), 1.75, "Graphite")
    make(p, (x, 253, z), "rotor")
    p = Part("Starter_pinion", MOTOR, "pinion")
    p.gear(ZERO, "y", 151 / 12, 12, 12, "Gold", 6.1)
    p.tube((0, -9, 0), "y", 10, 7, "Copper", 32, inner=6, bevel=0.9)
    p.tube((0, -15, 0), "y", 12, 5, "Bronze", 32, inner=6, bevel=1)
    p.bolt((0, 6, 8), "y", 1.8, "Arc", 1)
    make(p, (x, 248, z), "pinion")
    p = Part("Solenoid_coil", MOTOR, "solenoid")
    for y, r, l, m in [
        (157, 17, 77, "Graphite"),
        (120, 20, 8, "Rim"),
        (192, 20, 10, "Nickel"),
        (201, 13, 9, "Brass"),
    ]:
        p.tube((x, y, z - 56), "y", r, l, m, 32, bevel=1)
    for y in range(128, 188, 4):
        ring(p, x, y, z - 56, 19, 3, 3, "Copper")
    p.block((x, 185, z - 32), (20, 20, 25), "Steel", 3)
    make(p)
    p = Part("Sliding_fork", MOTOR, "solenoid")
    p.tube((0, -29, -56), "y", 6, 61, "Nickel", 24, bevel=1)
    p.block((0, 0, -35), (9, 9, 49), "Rim", 3)
    p.tube(ZERO, "y", 14, 4, "Rim", 36, inner=10, bevel=1)
    p.bolt((0, 5, -56), "y", 5, "Steel", 1)
    make(p, (x, 237, z), "fork")
    p = Part("Battery", POWER, "battery")
    p.block((-358, 160, 57), (130, 78, 110), "Body", 8)
    p.block((-358, 160, 103), (137, 84, 17), "Panel", 4)
    for a in [-1, 1]:
        p.tube((-358 + 45 * a, 160, 119), "z", 11, 18, "North" if a == 1 else "Steel", 24, bevel=2)
    for j in range(5):
        p.block((-397 + j * 19, 201, 52), (11, 4, 31), "Return", 1)
    make(p)
    p = Part("Starter_relay", POWER, "relay")
    p.block((-225, 167, 16), (79, 48, 84), "Body", 6)
    for xx in [-249, -201]:
        p.tube((xx, 200, 16), "y", 10, 27, "Copper", 24, bevel=2)
    for j in range(7):
        p.tube((-225, 183, -15 + 3 * j), "z", 16, 2.4, "Wire", 32)
    make(p)
    p = Part("Relay_bridge", POWER, "relay")
    p.block(ZERO, (62, 6, 11), "Gold", 3)
    make(p, (-225, 216, 36), "contact")
    p = Part("Ignition_switch", POWER, "key")
    for y, r, l, m in [
        (180, 50, 38, "Panel"),
        (202, 43, 10, "Rim"),
        (209, 36, 7, "Graphite"),
        (214, 15, 8, "Bronze"),
    ]:
        p.tube((-344, y, -118), "y", r, l, m, 48, bevel=2)
    for a in range(-60, 61, 30):
        p.tube((-344 + 26 * sin(radians(a)), 214, -118 + 26 * cos(radians(a))), "y", 3, 3, "Bone", 16)
    make(p)
    p = Part("Key", POWER, "key")
    p.block((0, 0, 11), (12, 13, 43), "Rim", 4)
    p.block((0, 0, 27), (9, 15, 10), "Gold", 2)
    make(p, (-344, 224, -118), "key")
    for i, path in enumerate(
        [
            [(-313, 160, 125), (-289, 173, 142), (-248, 173, 109), (-249, 197, 16)],
            [(-201, 197, 16), (-178, 178, -12), (-186, 155, -213), (-160, 125, z - 56), (x, 119, z - 56)],
            [(-313, 160, 125), (-284, 151, 127), (-283, 143, -80), (-344, 165, -96)],
            [(-304, 165, -119), (-221, 166, -110), (-224, 166, -22)],
            [(x, 126, z - 56), (x - 33, 111, z - 46), (x - 29, 68, z - 16), (x, 68, z)],
        ]
    ):
        p = Part("Cable_" + str(i), POWER, "wire")
        p.hose(path, 5 if i in [0, 1, 4] else 2.8, "Vermilion" if i in [0, 1, 4] else "Blue", 12, 7)
        make(p)
        for k in range(4):
            p = Part("Flow_%d_%d" % (i, k), POWER, "wire")
            ball(p, ZERO, (6, 6, 6), "LiveL" if i in [2, 3] else "LiveR")
            o = make(p, ZERO, "flow", "", i)
            o["offset"] = k / 4
            o["path"] = [v for a in path for v in a]
