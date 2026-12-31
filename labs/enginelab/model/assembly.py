"""Educational ignition assemblies. Local dimensions are in mm."""

from common import *
from math import atan2
from exterior import STARTER, build_exterior
from mechanism import shaft, propeller, camshaft, timing_train, piston, conrod, valve_gear
from motion import CAM as CAM_Z, CYLINDERS, VALVES, check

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
    # End view down the bore. The page draws the charge and the flame on this face.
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


def engine():
    check()
    build_exterior()
    for name in ("Starter_motor", "Starter_pinion"):
        bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)

    def moving(o, d=1, fire=0, start=0):
        o["drive"] = o["role"]
        o["side"] = d
        o["fire"] = fire
        o["start"] = start
        DRIVEN.append(o)

    for o in [shaft(), propeller(), camshaft(), *timing_train()]:
        moving(o)
    for n, d, y, f in CYLINDERS:
        for o in [conrod(n, d), piston(n, d)]:
            o.location.y = y * U
            moving(o, d, f)
        for name, off, start in VALVES:
            dy, v, spring, rock, push = valve_gear(n, d, y, name, off)
            v.location.y = dy * U
            push.location = Vector((0, dy, CAM_Z)) * U
            for o in [v, spring, rock, push]:
                moving(o, d, f, start)


def starter():
    # Lower left of the nose, seen by the pilot. The pinion moves along the engine axis into the ring gear.
    x, z = STARTER
    beta = atan2(x, z)
    ring_r, small = 157.7, 157.7 * 9 / 149
    # A gap of the pinion stands opposite each tooth of the ring gear
    pitch = TAU * ring_r / 149
    turn = beta + pi - ((-beta * ring_r) % pitch) / small + pitch / small / 2
    p = Part("Motor_housing", MOTOR, "motor")
    for y, r, l, m in [
        (127, 36, 10, "Steel"),
        (160, 37, 68, "Body"),
        (191, 39, 16, "Nickel"),
        (209, 33, 23, "Steel"),
        (225, 22, 12, "Rim"),
        (233, 15, 7, "Bronze"),
    ]:
        p.tube((x, y, z), "y", r, l, m, 48, bevel=2)
    for y in (136, 171, 176, 181):
        ring(p, x, y, z, 38, 3, 3, "Nickel")
    for a in samples(0, TAU, 6)[:-1]:
        xx = x + 35 * cos(a)
        zz = z + 35 * sin(a)
        p.tube((xx, 161, zz), "y", 2.7, 72, "Nickel")
        p.bolt((xx, 199, zz), "y", 4, "Steel", 1)
    make(p)
    p = Part("Drive_shaft", MOTOR, "motor")
    p.tube(ZERO, "y", 5, 66, "Nickel", 24, bevel=1)
    p.bar((0, -31, 4.2), (0, 31, 4.2), 1.5, "Graphite")
    make(p, (x, 264, z), "rotor")
    p = Part("Starter_pinion", MOTOR, "pinion")
    p.gear(ZERO, "y", small, 9, 12, "Gold", 5.1, turn)
    p.tube((0, -9, 0), "y", 8, 7, "Copper", 32, inner=5, bevel=0.9)
    p.tube((0, -15, 0), "y", 11, 5, "Bronze", 32, inner=5, bevel=1)
    p.bolt((0, 6, 6.4), "y", 1.5, "Arc", 1)
    make(p, (x, 262, z), "pinion")
    # The solenoid sits beside the motor, on the outside
    sx, sz = -46, 34
    p = Part("Solenoid_coil", MOTOR, "solenoid")
    for y, r, l, m in [
        (171, 17, 77, "Graphite"),
        (134, 20, 8, "Rim"),
        (206, 20, 10, "Nickel"),
        (215, 13, 9, "Brass"),
    ]:
        p.tube((x + sx, y, z + sz), "y", r, l, m, 32, bevel=1)
    for y in range(142, 202, 4):
        ring(p, x + sx, y, z + sz, 19, 3, 3, "Copper")
    p.block((x + sx * 0.55, 199, z + sz * 0.55), (24, 20, 22), "Steel", 3)
    make(p)
    p = Part("Sliding_fork", MOTOR, "solenoid")
    p.tube((sx, -29, sz), "y", 6, 61, "Nickel", 24, bevel=1)
    p.bar((sx * 0.96, 0, sz * 0.96), (sx * 0.24, 0, sz * 0.24), 4.6, "Rim", 12, e=1)
    p.tube(ZERO, "y", 14, 4, "Rim", 36, inner=10, bevel=1)
    p.bolt((sx, 5, sz), "y", 5, "Steel", 1)
    make(p, (x, 251, z), "fork")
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
            [(-201, 197, 16), (-178, 178, -12), (-190, 140, -40), (-176, 112, -96), (x + sx, 113, z + sz), (x + sx, 128, z + sz)],
            [(-313, 160, 125), (-284, 151, 127), (-283, 143, -80), (-344, 165, -96)],
            [(-304, 165, -119), (-221, 166, -110), (-224, 166, -22)],
            [(x + sx - 8, 130, z + sz - 8), (x + sx - 10, 100, z + sz - 16), (x - 40, 104, z - 6), (x - 14, 108, z - 4), (x - 8, 123, z)],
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
