"""Teaching layout of the DA40-180 pitot-static system, seen from the left side. Aft is to the right.
The three openings and the filters follow the flight manual (7.12). The hoses with their T-pieces and water traps,
the alternate static valve, the switch and the breaker follow the maintenance manual (34-10). The outline of the
probe, all sizes and the routing are illustrative. The viewer draws the hoses, so it can light them.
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


# Left wing: a short piece of its section. The viewer makes its skin clear.
p = part("Wing", "wing")
chord = 400
upper, lower = [], []
for i in range(17):
    u = (i / 16) ** 1.6
    t = 5 * 0.19 * chord * (0.2969 * sqrt(u) - 0.126 * u - 0.3516 * u**2 + 0.2843 * u**3 - 0.1015 * u**4)
    upper.append((186 + 1.25 * t, -420 + chord * u))
    lower.append((186 - 0.72 * t, -420 + chord * u))
p.solid((0, 52, 0), "y", upper + lower[::-1][:-1], 190, "Porcelain", smooth=True)
p.finish()
p = part("Stall_hole", "stall")
p.tube((-420, -10, 185), "x", 9, 5, "Black", 24)
p.tube((-421, -10, 185), "x", 13, 4, "Nickel", 24, inner=9)
p.hose([(-418, -10, 185), (-390, -10, 187), (-340, 20, 196), (-250, 60, 196), (-120, 80, 200)], 4, "Graphite", 10)
p.finish()

# Probe: one heated blade under the left wing. Total pressure enters at its leading edge, static pressure at two
# holes, one in the lower edge and one in the rear edge.
TOP, FRONT, REAR = 150, -58, -36  # heights of the upper end and of the two lower corners


def edges(z):
    """Where the leading and the rear edge are at a height."""
    k = (TOP - z) / 208
    return -326 + 20 * k, -222 + 8 * k


def half(u):
    """Half the thickness of the blade. The rear edge stays wide enough for a hole."""
    return 110 * (0.2969 * sqrt(u) - 0.126 * u - 0.3516 * u**2 + 0.2843 * u**3 - 0.1036 * u**4) + 3.4 * u


def spot(u, v, y):
    """A point of the blade: u runs from front to rear, v from the top to the slanted lower edge."""
    z = TOP + (FRONT + (REAR - FRONT) * u - TOP) * v
    a, b = edges(z)
    return a + (b - a) * u, y, z


def low(x):
    """Height of the lower edge at x."""
    z = -45
    for _ in range(6):
        a, b = edges(z)
        z = FRONT + (REAR - FRONT) * (x - a) / (b - a)
    return z


US = [(i / 16) ** 1.8 for i in range(17)]  # close together at the round leading edge
VS = [i / 8 for i in range(9)]


def skin(p, side, mat):
    """One half of the outside. side is 1 for the far half and -1 for the near half."""

    def sheet(a, b, smooth=True):
        p.link(*((a, b) if side > 0 else (b, a)), mat, smooth, False)

    rows = [p.loop([spot(u, v, side * half(u)) for u in US]) for v in VS]
    for a, b in zip(rows, rows[1:]):
        sheet(a, b)
    sheet(p.loop([spot(u, 1, side * half(u)) for u in US]), p.loop([spot(u, 1, 0) for u in US]), False)
    sheet(p.loop([spot(1, v, side * half(1)) for v in VS]), p.loop([spot(1, v, 0) for v in VS]), False)


p = part("Probe_shell", "probe")
skin(p, 1, "Aluminum")
# The cut edge in orange, then the hollow inside.
U0, U1, V1 = 0.055, 0.945, 0.972
deep = lambda u: max(half(u) - 2.6, 0.8)
path = [(0, v) for v in VS] + [(u, 1) for u in US[1:]] + [(1, v) for v in VS[::-1][1:]]
inner = [(U0 + (U1 - U0) * u, V1 * v) for u, v in path]
p.link(p.loop([spot(u, v, 0) for u, v in path]), p.loop([spot(u, v, 0) for u, v in inner]), "Section orange", False, False)
p.link(p.loop([spot(u, v, 0) for u, v in inner]), p.loop([spot(u, v, deep(u)) for u, v in inner]), "Panel", False, False)
rows = [p.loop([spot(U0 + (U1 - U0) * u, V1 * v, deep(U0 + (U1 - U0) * u)) for u in US]) for v in VS]
for a, b in zip(rows, rows[1:]):
    p.link(b, a, "Panel", True, False)
# Base plate, line fittings and the heater plug. They sit inside the wing.
p.block((-272, 0, 154), (168, 74, 8), "Aluminum", 12, 2)
for x in (-338, -206):
    for y in (-26, 26):
        p.bolt((x, y, 150), "z", 4, "Steel", -1)
for x in (-288, -250):
    p.tube((x, 0, 165), "z", 9, 14, "Nickel", 6, bevel=1)
p.tube((-312, 8, 164), "z", 7, 12, "Black", 16, bevel=1)
p.finish()
p = part("Probe_skin", "skin")
skin(p, -1, "Aluminum")
p.finish()

p = part("Pitot_opening", "pitot")
p.tube((edges(-22)[0] - 1, 0, -22), "x", 8.5, 9, "Chromium", 28, inner=5.4, bevel=1.4)
p.finish()
p = part("Static_holes", "ports")
p.tube((-250, 0, low(-250) - 1), "z", 7, 6, "Nickel", 24, inner=4)
p.tube((edges(10)[1] + 1, 0, 10), "x", 5, 7, "Nickel", 24, inner=2.8)
p.finish()
p = part("Drain_hole", "drain")
p.tube((-288, 0, low(-288) - 1), "z", 5, 5, "Bronze", 20, inner=2.6)
p.finish()
p = part("Heater", "heater")
for x, r, low_end in ((-303, 3.6, 8), (-269, 4.4, -30), (-233, 2.8, 26)):
    lean = -8 if x == -303 else 0
    p.bar((x, 0, low_end), (x + lean, 0, 146), r, "Bronze", 14)
    n = int((140 - low_end) / 11)
    for i in range(n):
        k = (i + 0.5) / n
        p.tube((x + lean * k, 0, low_end + (146 - low_end) * k), "z", r + 1.5, 3.4, "Brass", 14)
p.finish()

# Removable blockages. The viewer moves each between its parked and fitted places.
p = part("Cover", "cover")
p.tube((-5, 0, 0), "x", 15, 20, "Ice", 32, inner=9.5, bevel=2)
p.tube((-17, 0, 0), "x", 15, 5, "Ice", 32, bevel=2)
p.block((-17, 0, -30), (12, 3, 40), "Ice", 2)
p.finish((-312, 0, -22))
p = part("Drain_plug", "drainplug")
p.tube((0, 0, 0), "z", 5.6, 9, "Ice", 20, bevel=1.5)
p.tube((0, 0, -7), "z", 9.5, 5, "Ice", 20, bevel=1.5)
p.finish((-288, 0, -61))
# The tape goes around the lower rear corner and closes both static holes.
p = part("Tape", "tape")
corner = Vector((edges(REAR)[1], REAR))
under = (Vector((-268, low(-268))) - corner).normalized()
back = (Vector((edges(30)[1], 30)) - corner).normalized()
down, aft = Vector((-under.y, under.x)), Vector((back.y, -back.x))
down, aft = (down if down.y < 0 else -down), (aft if aft.x > 0 else -aft)


def bend(gap):
    """The three corners of a line that follows the two edges at a distance."""
    a, b = corner + down * gap, corner + aft * gap
    t = ((b - a).x * back.y - (b - a).y * back.x) / (under.x * back.y - under.y * back.x)
    return [a + under * 54, a + under * t, b + back * 62]


shape = [q - corner for q in bend(4.5) + bend(10.5)[::-1]]
p.solid((0, 0, 0), "y", [(q.y, q.x) for q in shape], 22, "Ice", 0)
p.finish((corner.x, 0, corner.y))

# One filter in each hose. On the aircraft they can be reached at the wing root.
p = part("Line_filters", "filter")
for x, z in ((-92, 134), (-30, 152)):
    p.tube((x, 0, z), "z", 12, 26, "Porcelain", 28, bevel=2)
    for end in (-15, 15):
        p.tube((x, 0, z + end), "z", 13.5, 6, "Nickel", 28, bevel=1.5)
p.finish()

# Plastic T-pieces join the flexible hoses. Two of them in each hose make a lower run that collects water.
p = part("T_pieces", "tee")
for x, z, along, to in (
    (-10, -40, "x", (0, -1)),
    (36, -40, "x", (0, -1)),
    (56, -20, "z", (1, 0)),
    (-62, -122, "x", (0, -1)),
    (-10, -122, "x", (0, -1)),
    (60, -122, "x", (0, -1)),
    (165, -122, "x", (0, 1)),
    (310, -122, "x", (0, 1)),
):
    p.tube((x, 0, z), along, 9.5, 24, "Graphite", 24, bevel=1)
    p.tube((x + to[0] * 9, 0, z + to[1] * 9), "x" if to[0] else "z", 9.5, 10, "Graphite", 24, bevel=1)
    ends = [(1, 0), (-1, 0)] if along == "x" else [(0, 1), (0, -1)]
    for ux, uz in ends + [to]:
        p.tube((x + ux * 13, 0, z + uz * 13), "x" if ux else "z", 10.6, 4, "Dial", 24, bevel=1)
p.finish()

# Instrument panel with the two mechanical standby instruments, cut open, and the PFD.
p = part("Panel", "panel")
p.block((310, 46, 2), (470, 10, 172), "Panel", 18, 3, "y")
p.finish()
for key, cx in (("asi", 165), ("alt", 310)):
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
# The viewer puts the live picture on the screen.
p = part("Pfd", "pfd")
p.block((455, 16, 2), (142, 20, 108), "Graphite", 9, 2, "y")
p.block((455, 5.5, 8), (112, 3, 82), "Black", 2, 0, "y")
for i in range(12):
    p.block((455 - 52.25 + 9.5 * i, 4, -44), (7, 5, 5), "Steel", 1, 0.6, "y")
for x in (390.5, 519.5):
    for z, r in ((36, 4.4), (12, 3.2), (-14, 5), (-38, 4.4)):
        p.tube((x, 1, z), "y", r, 12, "Steel", 20, bevel=1)
p.finish()

p = part("Air_data_computer", "adc")
p.block((588, 12, 0), (84, 62, 118), "Graphite", 8, 3, "y")
for z in range(-44, 50, 12):
    p.block((588, 12, z), (90, 56, 3), "Steel", 1)
p.block((588, -20, 0), (68, 5, 44), "Black", 4)
p.finish()

# Alternate static valve on its own branch below the panel. Closed, its lever lies along the aircraft. Open, it lies
# along the branch and lets cabin air in at the lower end.
p = part("Alt_valve", "valve")
p.tube((60, 0, -160), "z", 11, 42, "Nickel", 28, bevel=2)
p.tube((60, 0, -160), "z", 16, 18, "Nickel", 6, bevel=2)
p.tube((60, -12, -160), "y", 8, 14, "Steel", 20, bevel=1)
p.finish()
p = part("Alt_lever", "valve")
p.block((22, 0, 0), (52, 5, 12), "Ice", 4, 1.5)
p.tube((0, 0, 0), "y", 9, 8, "Chromium", 20, bevel=1)
p.finish((60, -21, -160))
p = part("Cabin_port", "cabin")
p.tube((60, 0, -188), "z", 14, 14, "Nickel", 28, inner=7.5, bevel=1.5)
p.finish()

# Pitot heat: a rocker switch and, in the same wire, a breaker that can be pulled.
p = part("Switch_plate", "switch")
p.block((362, 6, -176), (52, 12, 62), "Panel", 6, 2, "y")
for x in (-14.5, 14.5):
    p.block((362 + x, -1, -176), (3, 6, 48), "Graphite", 1, 0.8, "y")
for z in (-24, 24):
    p.block((362, -1, -176 + z), (32, 6, 3), "Graphite", 1, 0.8, "y")
p.finish()
p = part("Switch_rocker", "switch")
p.solid((0, 0, 0), "x", [(-3, -20), (5, -21), (5, 21), (-3, 20), (-6, 0)], 24, "Porcelain", 1.5)
p.finish((362, -2, -176))
p = part("Breaker", "breaker")
p.block((262, 4, -206), (40, 26, 24), "Graphite", 4, 2, "y")
p.tube((262, 4, -192), "z", 10.5, 5, "Nickel", 24, bevel=1)
p.finish()
p = part("Breaker_button", "breaker")
p.tube((0, 0, 5), "z", 7.5, 12, "Black", 24, bevel=1.5)
p.tube((0, 0, -7), "z", 6.5, 12, "Dial", 24)
p.finish((262, 4, -190))
p = part("Heater_wire", "wire")
p.hose([(338, 10, -186), (318, 14, -204), (296, 8, -208), (280, 6, -208)], 3, "Graphite", 8)
p.hose(
    [(244, 6, -208), (190, 20, -214), (60, 40, -222), (-70, 40, -218), (-130, 40, -190), (-140, 40, -120), (-140, 38, 60)]
    + [(-150, 36, 178), (-190, 30, 205), (-270, 20, 200), (-306, 10, 184), (-312, 8, 168)],
    3,
    "Graphite",
    8,
)
p.finish()

# Altitude scale with a small aircraft that can be dragged.
p = part("Altitude_rail", "rail")
p.bar((680, 14, -168), (680, 14, 168), 4, "Steel", 12)
for i in range(6):
    p.block((680, 14, -150 + 60 * i), (30, 4, 3), "Dial", 1)
p.finish()
p = part("Plane", "plane")
body = [(-34, 1), (-30, 7), (-18, 10), (2, 11), (30, 4), (42, 3), (42, 1), (30, -1), (2, -9), (-22, -9), (-34, -3)]
p.solid((0, 0, 0), "y", [(z, x) for x, z in body], 14, "Porcelain", 3)
p.block((-6, -12, -2), (24, 30, 4), "Porcelain", 2)
p.solid((0, 0, 0), "y", [(z, x) for x, z in [(28, 2), (38, 24), (46, 24), (42, 2)]], 4, "Ice")
p.finish((680, -6, -30))

out = here.parent / "build"
out.mkdir(exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out / "DA40-Pitot-Static.glb"), export_extras=True, export_texcoords=False)
bpy.ops.wm.save_as_mainfile(filepath=str(out / "DA40-Pitot-Static.blend"), compress=True)
