"""Teaching layout of the DA40 pitot-static system, seen from the left side. Aft is to the right.
Sizes and routing are illustrative. The viewer draws the pressure lines, so it can light them.
"""

import bpy, sys
from math import pi, sin, cos, radians, sqrt
from pathlib import Path

here = Path(__file__).parent
sys.path.insert(0, str(here))
from geometry import *

bpy.ops.wm.read_factory_settings(use_empty=True)
FINISH.update(
    {
        "Black": ("0a1623", 0.2, 0.42),
        "Porcelain": ("eef2f5", 0.1, 0.3),
        "Panel": ("1b2734", 0.2, 0.55),
        "Ice": ("e8352a", 0.15, 0.3),
        "Dial": ("dfe8ee", 0.05, 0.4),
    }
)
init_materials()
BACK = (-pi / 2, pi / 2)  # the near half of a shell is cut away


def part(name, role):
    return Part(name, "Pressure system", role)


def disc(name, role, x, z, r, y, depth, mat):
    p = part(name, role)
    p.tube((x, y, z), "y", r, depth, mat, 32, bevel=2)
    p.finish()


# Left wing: a short piece of the leading edge. The viewer makes its skin clear.
p = part("Wing", "wing")
chord = 400
upper, lower = [], []
for i in range(17):
    u = (i / 16) ** 1.6
    t = 5 * 0.19 * chord * (0.2969 * sqrt(u) - 0.126 * u - 0.3516 * u**2 + 0.2843 * u**3 - 0.1015 * u**4)
    upper.append((186 + 1.25 * t, -420 + chord * u))
    lower.append((186 - 0.72 * t, -420 + chord * u))
p.solid((0, 62, 0), "y", upper + lower[::-1][:-1], 150, "Porcelain", smooth=True)
p.finish()
p = part("Stall_hole", "stall")
p.tube((-420, -10, 185), "x", 9, 5, "Black", 24)
p.tube((-421, -10, 185), "x", 13, 4, "Nickel", 24, inner=9)
p.hose([(-418, -10, 185), (-390, -10, 187), (-340, 20, 196), (-250, 60, 196), (-120, 80, 200)], 4, "Graphite", 10)
p.finish()

# Probe: a heated combined head on a strut under the wing.
p = part("Probe_shell", "probe")
nose = [(-434, 12), (-424, 20), (-404, 30), (-380, 35), (-380, 30), (-403, 25), (-422, 15), (-434, 9)]
p.wheel((0, 0, 0), "x", nose, "Chromium", 24, BACK)
p.tube((-276, 0, 0), "x", 35, 208, "Aluminum", 24, inner=30, arc=BACK)
p.tube((-166, 0, 0), "x", 35, 14, "Nickel", 40, bevel=3)
p.tube((-340, 0, 0), "x", 30, 7, "Steel", 24, inner=10, arc=BACK)
p.finish()
p = part("Pitot_tube", "pitot")
p.tube((-333, 0, 0), "x", 11, 202, "Nickel", 24, inner=8, arc=BACK)
p.tube((-433, 0, 0), "x", 12, 6, "Chromium", 32, inner=8)
p.finish()
p = part("Probe_strut", "probe")
p.block((-242, 24, 88), (84, 18, 118), "Cast alloy", 8, 3, "y")
p.block((-242, 18, 142), (132, 44, 10), "Steel", 4, 2)
p.finish()
p = part("Static_holes", "ports")
for x in (-305, -275):
    p.tube((x, -4, -34), "z", 8, 10, "Black", 20)
    p.tube((x, -4, -36), "z", 11, 4, "Nickel", 20, inner=7)
p.finish()
p = part("Drain_hole", "drain")
p.tube((-390, -4, -31), "z", 5, 10, "Black", 16)
p.tube((-390, -4, -33), "z", 8, 3, "Bronze", 16, inner=4)
p.finish()
p = part("Heater", "heater")
for x, r in [(-412, 22), (-398, 26), (-366, 27), (-348, 27), (-258, 27), (-236, 27), (-214, 27), (-192, 27)]:
    p.tube((x, 0, 0), "x", r, 6, "Bronze", 24, inner=r - 5, arc=BACK)
p.finish()

# Removable blockages. The viewer moves each between its parked and fitted places.
p = part("Cover", "cover")
p.tube((-4, 0, 0), "x", 18, 26, "Ice", 32, inner=13, bevel=2)
p.tube((-18, 0, 0), "x", 18, 6, "Ice", 32, bevel=2)
p.block((-20, 0, -34), (14, 3, 44), "Ice", 2)
p.finish((-438, 0, 0))
p = part("Drain_plug", "drainplug")
p.tube((0, 0, 0), "z", 7, 12, "Ice", 20, bevel=2)
p.tube((0, 0, -9), "z", 12, 6, "Ice", 20, bevel=2)
p.finish((-390, -4, -36))
p = part("Tape", "tape")
p.block((0, 0, 0), (66, 24, 7), "Ice", 4)
p.finish((-290, -6, -40))

# Instrument panel and three cutaway instruments.
p = part("Panel", "panel")
p.block((190, 46, 2), (470, 10, 172), "Panel", 18, 3, "y")
p.finish()
for key, cx in (("asi", 45), ("alt", 190), ("vsi", 335)):
    p = part("Case_" + key, key)
    p.tube((cx, 26, 0), "y", 62, 24, "Cast alloy", 56, inner=56, bevel=2)
    p.tube((cx, 39, 0), "y", 60, 6, "Graphite", 56)
    p.tube((cx, 12, 0), "y", 64, 6, "Chromium", 56, inner=57, bevel=2)
    # Scale for the pointer and the fixed end of the capsule.
    for i in range(9):
        a = radians(-64 + 16 * i)
        p.bar((cx + 33 * sin(a), 2, 12 + 33 * cos(a)), (cx + 40 * sin(a), 2, 12 + 40 * cos(a)), 1.4, "Dial", 8)
    p.tube((cx - 33, 0, -20), "x", 16, 8, "Steel", 24, bevel=1)
    p.bar((cx, 30, 12), (cx, -6, 12), 3.5, "Steel", 12)
    p.finish()
    p = part("Capsule_" + key, key)
    mat = "Aluminum" if key == "alt" else "Brass"
    for i in range(7):
        r = 22 if i % 2 == 0 else 14
        p.tube((3.5 + 6 * i, 0, 0), "x", r, 6.4, mat, 32, bevel=2)
    p.tube((45, 0, 0), "x", 8, 8, "Steel", 16)
    p.finish((cx - 29, 0, -20))
    p = part("Needle_" + key, key)
    p.bar((0, 0, -8), (0, 0, 34), 2.4, "Ice", 8)
    p.tube((0, 0, 0), "y", 7, 6, "Chromium", 24, bevel=1)
    p.finish((cx, -8, 12))
p = part("Leak", "vsi")
p.tube((357, 0, -58), "z", 9, 12, "Bronze", 6)
p.finish()

p = part("Air_data_computer", "adc")
p.block((468, 12, 0), (84, 62, 118), "Graphite", 8, 3, "y")
for z in range(-44, 50, 12):
    p.block((468, 12, z), (90, 56, 3), "Steel", 1)
p.block((468, -20, 0), (68, 5, 44), "Black", 4)
p.finish()

# Alternate static valve under the panel, with its opening to the cabin.
p = part("Alt_valve", "valve")
p.block((-48, 6, -122), (44, 30, 44), "Forged steel", 8, 3, "y")
p.tube((-48, -10, -122), "y", 19, 8, "Nickel", 24, bevel=2)
p.finish()
p = part("Alt_lever", "valve")
p.bar((0, 0, 0), (34, 0, 0), 5, "Ice", 12)
p.tube((34, 0, 0), "y", 10, 12, "Ice", 20, bevel=3)
p.tube((0, 0, 0), "y", 8, 10, "Chromium", 20, bevel=1)
p.finish((-48, -20, -122))
p = part("Cabin_port", "cabin")
p.tube((-48, 0, -189), "z", 12, 10, "Nickel", 20, inner=6, bevel=1)
p.finish()

p = part("Switch_plate", "switch")
p.block((235, 6, -172), (96, 12, 58), "Panel", 8, 3, "y")
p.tube((235, -3, -172), "y", 13, 8, "Nickel", 24, bevel=1)
p.finish()
p = part("Switch_toggle", "switch")
p.bar((0, 0, 0), (0, -16, 17), 5, "Chromium", 12)
p.tube((0, -18, 19), "y", 8, 9, "Chromium", 16, bevel=3)
p.finish((235, -7, -172))
p = part("Heater_wire", "wire")
p.hose(
    [(188, 8, -172), (60, 30, -180), (-120, 34, -172), (-205, 30, -100), (-220, 24, -30), (-232, 12, -16)],
    3,
    "Graphite",
    8,
)
p.finish()

# Altitude scale with a small aircraft that can be dragged.
p = part("Altitude_rail", "rail")
p.bar((566, 14, -168), (566, 14, 168), 4, "Steel", 12)
for i in range(6):
    p.block((566, 14, -150 + 60 * i), (30, 4, 3), "Dial", 1)
p.finish()
p = part("Plane", "plane")
body = [(-34, 1), (-30, 7), (-18, 10), (2, 11), (30, 4), (42, 3), (42, 1), (30, -1), (2, -9), (-22, -9), (-34, -3)]
p.solid((0, 0, 0), "y", [(z, x) for x, z in body], 14, "Porcelain", 3)
p.block((-6, -12, -2), (24, 30, 4), "Porcelain", 2)
p.solid((0, 0, 0), "y", [(z, x) for x, z in [(28, 2), (38, 24), (46, 24), (42, 2)]], 4, "Ice")
p.finish((566, -6, -30))

out = here.parent / "build"
out.mkdir(exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out / "DA40-Pitot-Static.glb"), export_extras=True, export_texcoords=False)
bpy.ops.wm.save_as_mainfile(filepath=str(out / "DA40-Pitot-Static.blend"), compress=True)
