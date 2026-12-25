"""DA40-180, legacy G1000. Exploded functional model. Drawing units in mm."""

from common import *
from math import acos, atan2

SYS = "81  Distribution"
PANEL = "82  Flight deck"
LOAD = "83  Bus equipment"
AUX = "84  Independent supply"
CAM = "85  Studio"
ORIGINS = {SYS: (0, 0, 0), PANEL: (0, 1600, 0), LOAD: (0, 3200, 0), AUX: (0, 4800, 0)}
NAMES = {k: v + "_mount" for k, v in zip(ORIGINS, ["Circuit", "Panel", "Loads", "Standby"])}
DRIVEN = []
ZERO = (0, 0, 0)
# Live wires as polylines in mm, in the direction of normal supply. The page draws the current on them.
RUNS = []
# The five branches with their own circuit breaker.
BRANCHES = [("pfd", "PFD", 165), ("gia1", "GIA 1", 65), ("mfd", "MFD", -90), ("gia2", "GIA 2", -200), ("gma", "GMA 1347", -290)]
BUS_OF = dict(pfd="ess", gia1="ess", mfd="main", gia2="av", gma="av")


def setup():
    FINISH.update(
        {
            "Frame": ("34465b", 0.43, 0.31),
            "Casing": ("1b2837", 0.3, 0.39),
            "Dark": ("0a111d", 0.1, 0.35),
            "Edge": ("baccdb", 0.57, 0.28),
            "Track": ("875634", 0.55, 0.3),
            "Blue": ("3dcaff", 0.1, 0.34),
            "Orange": ("ffa443", 0.07, 0.32),
            "Green": ("44edba", 0.12, 0.29),
            "Red": ("ff4949", 0.09, 0.39),
            "Ink": ("e2eef8", 0.08, 0.34),
            "Glass": ("162736", 0.05, 0.28),
            "Sky": ("2374bb", 0.09, 0.45),
            "Earth": ("9a5e39", 0.1, 0.44),
            "MapBG": ("15343a", 0.14, 0.48),
            "Ivory": ("ffefc4", 0.23, 0.34),
        }
    )
    palette()
    for k in ["Blue", "Orange", "Green", "Red", "Ink", "Sky", "Earth", "MapBG", "Ivory"]:
        n = MATS[k].node_tree.nodes["Principled BSDF"]
        n.inputs["Emission Color"].default_value = MATS[k].diffuse_color
        n.inputs["Emission Strength"].default_value = (
            0.45 if k in ["Ink", "Sky", "Earth", "MapBG"] else 1.05
        )


def finish(p, c=ZERO, drive=None, route=None):
    o = p.finish(c)
    if drive:
        o["drive"] = drive
        DRIVEN.append(o)
    if route:
        o["route"] = route
    return o


def txt(g, key, body, x, z, size=20, mat="Ink", y=-51):
    return label(key + "_legend", body, g, key, (x, y, z), Quaternion(X, pi / 2), size, mat)


def block(p, x, z, w, h, mat, y=0, t=12, r=4):
    p.block((x, y, z), (w, t, h), mat, r, min(t * 0.19, 1.5), "y")


def led(g, key, pos, drive, r=9, mat="Green"):
    p = Part(key + "_lens", g, key)
    p.tube(pos, "y", r + 3, 6, "Dark", 24, bevel=1)
    finish(p)
    p = Part(key + "_light", g, key)
    p.tube((0, -4, 0), "y", r, 4, mat, 24, bevel=1)
    finish(p, pos, drive)


def wire(g, key, route, points, y=-17, r=6):
    p = Part(key + "_wire", g, key)
    for (x1, z1), (x2, z2) in zip(points, points[1:]):
        p.bar((x1, y, z1), (x2, y, z2), r, "Dark", 12)
    for x, z in points[1:-1]:
        ball(p, (x, y, z), (r, r, r), "Dark")
    for x, z in (points[0], points[-1]):
        p.tube((x, y, z), "y", r + 4, 15, "Brass", 16, bevel=1)
    finish(p)
    RUNS.append(dict(route=route, layer=g[:2], points=[[x, y, z] for x, z in points]))


def relay(g, key, x, z, drive):
    """Coil on an iron yoke below, moving contact above, seen from the front."""
    p = Part(key + "_relay", g, key)
    block(p, x, z - 12, 128, 116, "Casing", 4, 16, 10)
    p.tube((x, -20, z - 42), "x", 13, 92, "Forged steel", 20, bevel=1)
    for j in range(17):
        p.tube((x - 32 + j * 4, -20, z - 42), "x", 23, 3.4, "Bronze", 24, bevel=0.8)
    for s in [-1, 1]:
        p.tube((x + s * 38, -20, z - 42), "x", 27, 6, "Graphite", 24, bevel=1)
        block(p, x + s * 51, z - 22, 9, 52, "Forged steel", -20, 16, 2)
        p.tube((x + s * 42, -23, z), "y", 13, 22, "Bronze", 24, bevel=2)
        p.bolt((x + s * 42, -36, z), "y", 7, "Nickel", -1)
    finish(p)
    p = Part(key + "_blade", g, key)
    p.bar((0, 0, 0), (84, 0, 0), 7, "Brass", 16)
    block(p, 42, -9, 14, 12, "Forged steel", 0, 10, 2)
    for a in [0, 84]:
        p.tube((a, -2, 0), "y", 10, 12, "Bronze", 24, bevel=2)
    finish(p, (x - 42, -41, z), drive)


def battery(g, key, x, z, small=False):
    """Lead-acid battery with the front cut open: cells, plates and two posts."""
    k = 0.78 if small else 1
    p = Part(key + "_case", g, key)
    block(p, x, z, 224 * k, 140 * k, "Casing", 30 * k, 76 * k, 10)
    block(p, x, z - 66 * k, 232 * k, 14 * k, "Frame", 0, 140 * k, 4)
    for s in [-1, 1]:
        block(p, x + s * 110 * k, z - 4 * k, 9 * k, 134 * k, "Frame", -8 * k, 76 * k, 2)
    block(p, x, z + 56 * k, 230 * k, 24 * k, "Frame", 0, 138 * k, 6)
    for i in range(6):
        cx = x + (i - 2.5) * 35 * k
        block(p, cx, z - 10 * k, 31 * k, 98 * k, "Glass", -6 * k, 6 * k, 2)
        for j in range(5):
            block(
                p, cx + (j - 2) * 5.6 * k, z - 15 * k, 3 * k, 82 * k,
                "Forged steel" if j % 2 else "Aluminum", -13 * k, 9 * k, 0.5,
            )
        block(p, cx, z + 32 * k, 24 * k, 6 * k, "Bronze", -15 * k, 8 * k, 1)
        p.tube((cx, -30 * k, z + 72 * k), "z", 10 * k, 10 * k, "Graphite", 20, bevel=2)
    for s in [-1, 1]:
        p.tube((x + s * 88 * k, -48 * k, z + 79 * k), "z", 17 * k, 22 * k, "Red edge" if s > 0 else "Graphite", 24, bevel=2)
        p.tube((x + s * 88 * k, -48 * k, z + 94 * k), "z", 9 * k, 14 * k, "Nickel", 16, bevel=1)
        block(p, x + s * 88 * k, z + 56 * k, 13 * k, 3 * k, "Ink", -71 * k, 2, 1)
        if s > 0:
            block(p, x + s * 88 * k, z + 56 * k, 3 * k, 13 * k, "Ink", -71 * k, 2, 1)
    finish(p)
    txt(g, key, "EMER PACK" if small else "24 V BATTERY", x, z + 54 * k, 17 * k, "Ink", -73 * k)
    p = Part(key + "_terminal", g, key)
    p.hose(
        [
            (x + 88 * k, -48 * k, z + 100 * k),
            (x + 112 * k, -40 * k, z + 106 * k),
            (x + 134 * k, -30, z + 80 * k),
            (x + 134 * k, -20, z + 16 * k),
            (x + 140 * k, -17, z),
        ],
        7,
        "Red edge",
    )
    finish(p)


def alternator(x, z, ex, ez):
    """Belt-driven alternator with cooling slots and fan. The engine pulley is at ex, ez."""
    p = Part("Generator", SYS, "alternator")
    p.tube((x, 20, z), "y", 92, 112, "Aluminum", 56, bevel=12)
    for i in range(18):
        a = i * TAU / 18
        p.bar((x + 91 * cos(a), -16, z + 91 * sin(a)), (x + 91 * cos(a), 56, z + 91 * sin(a)), 5.5, "Dark", 8)
    p.tube((x, -38, z), "y", 80, 8, "Graphite", 48, bevel=1)
    for a in [pi / 2, -pi / 6, 7 * pi / 6]:
        p.tube((x + 101 * cos(a), -10, z + 101 * sin(a)), "y", 16, 40, "Aluminum", 20, inner=7, bevel=2)
    p.tube((x + 98, -5, z), "x", 14, 30, "Brass", 6)
    finish(p)
    # Fan and pulley turn together.
    p = Part("Drive_pulley", SYS, "alternator")
    for i in range(11):
        a = i * TAU / 11
        p.bar((30 * cos(a), 6, 30 * sin(a)), (75 * cos(a + 0.34), 0, 75 * sin(a + 0.34)), 6, "Nickel", 8)
    p.tube((0, 6, 0), "y", 34, 12, "Steel", 32, bevel=2)
    for y in [-30, -12]:
        p.tube((0, y, 0), "y", 48, 6, "Nickel", 40, bevel=1.5)
    p.tube((0, -21, 0), "y", 39, 14, "Steel", 40)
    p.bolt((0, -35, 0), "y", 16, "Brass", -1)
    block(p, 0, 34, 6, 18, "Ivory", -34, 3, 1)
    finish(p, (x, -62, z), "rotor")
    p = Part("Engine_pulley", SYS, "alternator")
    for y in [-9, 9]:
        p.tube((0, y, 0), "y", 62, 6, "Forged steel", 48, inner=46, bevel=1.5)
    p.tube((0, 0, 0), "y", 53, 14, "Steel", 48, inner=44)
    for i in range(5):
        a = i * TAU / 5
        p.bar((0, 0, 0), (48 * cos(a), 0, 48 * sin(a)), 7, "Steel", 10)
    p.tube((0, -4, 0), "y", 18, 30, "Nickel", 24, bevel=2)
    finish(p, (ex, -83, ez), "engineRotor")
    p = Part("Belt", SYS, "belt")
    # Two arcs and the two straight runs between them.
    dx, dz = x - ex, z - ez
    d, base = (dx * dx + dz * dz) ** 0.5, atan2(dz, dx)
    r1, r2 = 57, 45
    off = acos((r1 - r2) / d)
    loop = [(ex + r1 * cos(a), ez + r1 * sin(a)) for a in samples(base + off, base + TAU - off, 22)]
    loop += [(x + r2 * cos(a), z + r2 * sin(a)) for a in samples(base - off, base + off, 14)]
    for (x1, z1), (x2, z2) in zip(loop, loop[1:] + loop[:1]):
        p.bar((x1, -83, z1), (x2, -83, z2), 7, "Hose", 10)
        ball(p, (x2, -83, z2), (7, 7, 7), "Hose")
    finish(p)


def breaker(key, x, z):
    """Push-pull breaker seen from the side. A white band shows when it is out."""
    p = Part("cb_" + key + "_body", SYS, "cb_" + key)
    block(p, x, z - 4, 62, 36, "Casing", -12, 34, 6)
    p.tube((x, -26, z + 18), "z", 14, 10, "Nickel", 6, bevel=1)
    for s in [-1, 1]:
        p.tube((x + s * 30, -17, z), "x", 9, 10, "Brass", 16, bevel=1)
    finish(p)
    p = Part("cb_" + key + "_cap", SYS, "cb_" + key)
    p.tube((0, 0, -13), "z", 7, 26, "Nickel", 16)
    p.tube((0, 0, -4), "z", 9.5, 9, "Ivory", 20)
    p.tube((0, 0, 8), "z", 16, 17, "Graphite", 28, bevel=4)
    finish(p, (x, -26, z + 27), "cb_" + key)


def receptacle(x, z):
    p = Part("Ext_socket", SYS, "external")
    block(p, x, z, 130, 84, "Aluminum", 8, 22, 14)
    p.tube((x + 6, -10, z), "y", 33, 22, "Dark", 40, inner=26, bevel=2)
    for dx, r in [(-10, 8), (13, 8)]:
        p.tube((x + 6 + dx, -12, z), "y", r, 18, "Brass", 20, bevel=2)
    p.tube((x + 6, -12, z - 18), "y", 4, 16, "Brass", 12)
    for dx in [-51, 51]:
        for dz in [-28, 28]:
            p.bolt((x + dx, -4, z + dz), "y", 5, "Steel", -1)
    finish(p)
    # The ground cart plug, shown only while connected.
    p = Part("Ext_plug", SYS, "external")
    p.tube((x + 6, -44, z), "y", 30, 52, "Vermilion", 36, bevel=6)
    p.tube((x + 6, -74, z), "y", 18, 14, "Graphite", 24, bevel=3)
    p.hose([(x + 6, -76, z), (x - 26, -90, z - 4), (x - 62, -66, z - 26), (x - 112, -40, z - 34)], 11, "Hose", 12, 8)
    finish(p, ZERO, "ext")
    txt(SYS, "external", "EXT PWR", x, z - 60, 17, "Edge", -10)


def busbar(k, name, z, x1, z_low=None, z_high=None):
    p = Part("Busbar_" + k, SYS, k)
    block(p, (x1 + 150) / 2, z, 150 - x1 + 18, 34, "Bronze", -14, 14, 4)
    if z_low is not None:
        block(p, 150, (z_low + z_high) / 2, 24, z_high - z_low + 24, "Bronze", -14, 14, 4)
    for x in [x1 + 10, 150]:
        p.bolt((x, -24, z), "y", 9, "Nickel", -1)
    for zz in [z_low, z_high] if z_low is not None else []:
        p.bolt((150, -24, zz), "y", 8, "Nickel", -1)
    for x in [x1 + 34, 112]:
        p.tube((x, 8, z), "y", 12, 30, "Ceramic", 16, bevel=2)
    finish(p)
    # A strip on the bar glows while the bus has power.
    p = Part("Rail_" + k, SYS, k)
    block(p, (x1 + 150) / 2, z, 150 - x1 - 30, 9, "Blue", -23, 3, 3)
    finish(p, route=k)
    txt(SYS, k, name, (x1 + 138) / 2, z + 34, 22, "Ink", -30)


def system():
    battery(SYS, "battery", -545, 110)
    alternator(-480, -135, -612, -268)
    receptacle(-545, 285)
    busbar("ess", "ESSENTIAL", 115, -105, 65, 165)
    busbar("main", "MAIN", -90, -105)
    busbar("av", "AVIONICS", -250, 15, -290, -200)
    wire(SYS, "battery", "bat", [(-405, 110), (-330, 110)])
    wire(SYS, "battery", "src", [(-330, 110), (-250, 110)])
    wire(SYS, "ess", "ess", [(-250, 110), (-105, 115)])
    wire(SYS, "external", "ext", [(-480, 285), (-330, 285), (-330, 110)])
    wire(SYS, "alternator", "alt", [(-367, -140), (-330, -140), (-330, -90), (-250, -90)])
    wire(SYS, "main", "main", [(-250, -90), (-105, -90)])
    # Vertical tie, upper supply to lower main. A raised link shows isolation.
    wire(SYS, "tie", "tie", [(-250, 110), (-250, 52)])
    wire(SYS, "tie", "tie", [(-250, -32), (-250, -90)])
    p = Part("Bus_link", SYS, "tie")
    block(p, -250, 10, 100, 122, "Casing", -2, 20, 10)
    for z in [52, -32]:
        p.tube((-250, -31, z), "y", 13, 16, "Brass", 22)
    # Coil and iron core that open the contact.
    p.tube((-283, -22, 10), "z", 7, 74, "Forged steel", 16)
    for j in range(13):
        p.tube((-283, -22, -14 + j * 4), "z", 13, 3.4, "Bronze", 20, bevel=0.8)
    finish(p)
    p = Part("Tie_contact", SYS, "tie")
    p.bar(ZERO, (0, 0, -84), 8, "Brass")
    p.bolt((0, -5, 0), "y", 10, "Brass", -1)
    finish(p, (-250, -46, 52), "tieSwitch")
    txt(SYS, "tie", "TIE", -172, 10, 22, "Edge", -20)
    wire(SYS, "avRelay", "main", [(-250, -90), (-250, -250), (-177, -250)])
    wire(SYS, "avRelay", "av", [(-93, -250), (15, -250)])
    relay(SYS, "avRelay", -135, -250, "avSwitch")
    txt(SYS, "avRelay", "AV MASTER", -135, -186, 16, "Edge", -20)
    for z in [110, -90]:
        p = Part("Junction", SYS, "tie")
        p.tube((-250, -22, z), "y", 14, 18, "Brass", 24, bevel=2)
        finish(p)
    for key, name, z in BRANCHES:
        bus = BUS_OF[key]
        wire(SYS, bus, bus, [(150, z), (262, z)])
        wire(SYS, "cb_" + key, key, [(318, z), (425, z)])
        breaker(key, 290, z)
        role = "audio" if key == "gma" else key
        p = Part("Load_" + key, SYS, role)
        block(p, 522, z, 194, 74, "Frame", 0, 64, 9)
        block(p, 522, z, 180, 62, "Dark", -33, 5, 6)
        for dz in [-18, 0, 18]:
            block(p, 614, z + dz, 12, 9, "Steel", 0, 50, 2)
        finish(p)
        txt(SYS, role, name, 534, z, 25 if key != "gma" else 21, "Ink", -39)
        led(SYS, role, (448, -41, z), key, 9)


def panel():
    p = Part("Instrument_panel", PANEL, "deck")
    block(p, 0, 0, 1355, 476, "Frame", 68, 105, 38)
    block(p, 0, 0, 1338, 455, "Casing", 15, 16, 32)
    for x in [-637, 637]:
        for z in [-207, 207]:
            p.bolt((x, 2, z), "y", 8, "Nickel", -1)
    finish(p)
    for x, k in [(-348, "pfd"), (348, "mfd")]:
        p = Part(k + "_bezel", PANEL, k)
        block(p, 0, 0, 582, 400, "Dark", -5, 64, 24)
        block(p, 0, 0, 570, 388, "Frame", -35, 17, 21)
        block(p, 0, 0, 559, 378, "Casing", -44, 9, 18)
        block(p, 0, 0, 442, 325, "Dark", -51, 8, 8)
        for s in [-1, 1]:
            for z in [133, 47, -38, -129]:
                a = 249 * s
                p.tube((a, -55, z), "y", 23, 18, "Dark", 32, bevel=2)
                p.tube((a, -65, z), "y", 18, 17, "Steel", 32, bevel=2)
                p.tube((a, -77, z), "y", 13, 14, "Graphite", 24, bevel=2)
                for j in range(12):
                    b = j * TAU / 12
                    p.tube((a + 17 * cos(b), -68, z + 17 * sin(b)), "y", 1.5, 11, "Nickel", 8)
                block(p, a, z + 8, 2, 7, "Ink", -85, 2, 1)
            for z in [-85, -78, 0, 85]:
                block(p, 248 * s, z, 31, 9, "Steel", -55, 10, 3)
        for j in range(12):
            block(p, -192.5 + 35 * j, -176, 30, 16, "Steel", -56, 12, 4)
        for a in [-262, 262]:
            for z in [-170, 170]:
                p.bolt((a, -49, z), "y", 5, "Nickel", -1)
        finish(p, (x, 0, 0))
        txt(PANEL, k, "PRIMARY FLIGHT" if k == "pfd" else "MULTIFUNCTION", x, 175, 16, "Edge", -54)
        led(PANEL, k, (x - 200, -56, 175), k, 5)
        for a, t in [(-248, "NAV"), (248, "COM")]:
            txt(PANEL, k, t, x + a, 167, 11, "Ink", -55)
        # Native fallbacks. The interactive version adds a high-resolution display layer.
        p = Part(k + "_screen", PANEL, k)
        if k == "pfd":
            block(p, 0, 77, 430, 154, "Sky", 0, 3, 1)
            block(p, 0, -77, 430, 154, "Earth", 0, 3, 1)
            block(p, 0, 0, 430, 2, "Ink", -2, 1, 0)
            for i in range(-4, 5):
                if i:
                    block(p, 0, i * 17, 46 if i % 2 == 0 else 22, 2, "Ink", -3, 2, 0.4)
            for a in [-1, 1]:
                block(p, a * 151, 13, 48, 195, "Glass", -4, 2, 2)
                for j in range(-5, 6):
                    block(p, a * 133, 13 + j * 17, 9, 2, "Ink", -6, 2, 0.3)
                block(p, a * 58, 1, 73, 6, "Ivory", -4, 2, 1)
            p.tube((0, -8, -93), "y", 56, 3, "Dark", 48)
            p.tube((0, -10, -93), "y", 50, 2, "Ink", 48, inner=48)
            block(p, 0, -93, 4, 82, "Green", -13, 2, 1)
        else:
            block(p, 0, 0, 430, 308, "MapBG", 0, 3, 2)
            p.hose(
                [(-112, -4, -153), (-73, -4, -61), (20, -4, -27), (43, -4, 58), (143, -4, 150)], 7, "Sky"
            )
            for i in [46, 95, 142]:
                p.tube((32, -6, 0), "y", i, 2, "Steel", 72, inner=i - 1)
            p.bar((-52, -11, -115), (101, -11, 122), 2, "Magenta")
            block(p, 32, 0, 7, 34, "Ink", -15, 2, 1)
            block(p, 32, 0, 32, 5, "Ink", -15, 2, 1)
        finish(p, (x, -56, 0), k)
        p = Part(k + "_engine_strip", PANEL, k)
        block(p, 0, 0, 79, 308, "Dark", 0, 3, 2)
        for j in range(5):
            block(p, 0, 111 - 53 * j, 62, 7, "Frame", -4, 2, 1)
            block(p, 0, 111 - 53 * j, 40, 6, "Green", -6, 2, 1)
            block(p, 7, 111 - 53 * j, 3, 19, "Ink", -8, 2, 1)
        finish(p, (x - 175, -77, 0), "composite" if k == "pfd" else "mfd")
    p = Part("Audio_panel", PANEL, "audio")
    block(p, 0, 0, 105, 396, "Dark", -20, 83, 11)
    for j in range(10):
        for a in [-1, 1]:
            block(p, a * 22, 145 - j * 25, 36, 15, "Steel", -65, 8, 4)
    for a in [-1, 1]:
        p.tube((a * 22, -70, -157), "y", 16, 23, "Graphite", 24, bevel=2)
    p.tube((0, -68, -113), "y", 13, 9, "Red edge", 24, bevel=1)
    finish(p)
    txt(PANEL, "audio", "AUDIO", 0, 178, 14, "Ink", -64)
    p = Part("Alt_flag", PANEL, "alert")
    block(p, 0, 0, 123, 28, "Red", 0, 3, 2)
    finish(p, (-224, -82, -122), "alarm")

    # In the native model the annunciation is a red warning strip.
    txt(PANEL, "deck", "DA40-180     /     DC ELECTRICAL", 0, -217, 15, "Edge", -25)


LAMPS = dict(ess0="pfd", ess3="gia1", main0="mfd", av0="gia2", av1="gma")


def loads():
    rows = [
        (
            "ess",
            "ESSENTIAL",
            -431,
            [
                "PFD",
                "ADC  /  AHRS",
                "ENGINE  ·  GEA 71",
                "GPS  /  NAV  /  COM 1",
                "XPDR  /  STARTER",
                "FLAPS  /  PITOT HEAT",
                "LANDING  /  FLOOD",
            ],
        ),
        (
            "main",
            "MAIN",
            0,
            [
                "MFD",
                "AVIONICS FAN",
                "DISPLAY FANS",
                "ELECTRIC FUEL PUMP",
                "TAXI LIGHT",
                "POSITION LIGHTS",
                "STROBES",
            ],
        ),
        (
            "av",
            "AVIONICS",
            431,
            ["GPS  /  NAV  /  COM 2", "AUDIO  ·  GMA 1347", "DATALINK *", "DME *", "ADF *"],
        ),
    ]
    for key, title, x, names in rows:
        p = Part("Rack_" + key, LOAD, key)
        block(p, x, 0, 407, 573, "Frame", 0, 70, 22)
        block(p, x, 0, 394, 558, "Casing", -37, 17, 19)
        block(p, x, 233, 370, 73, "Dark", -46, 12, 9)
        for a in [-175, 175]:
            for z in [-260, 260]:
                p.bolt((x + a, -52, z), "y", 5, "Steel", -1)
        finish(p)
        txt(LOAD, key, title, x, 233, 31, "Ink", -56)
        led(LOAD, key, (x - 149, -58, 233), key, 10)
        for j, name in enumerate(names):
            z = 160 - j * 61
            k = key + str(j)
            p = Part("Load_" + k, LOAD, k)
            block(p, x, z, 363, 53, "Dark", -50, 11, 6)
            p.tube((x - 146, -64, z), "y", 19, 20, "Steel", 24, bevel=3)
            p.tube((x - 146, -74, z), "y", 14, 12, "Graphite", 24, bevel=2)
            finish(p)
            txt(LOAD, k, name, x + 4, z, 21.5, "Ink", -58)
            led(LOAD, k, (x + 148, -61, z), LAMPS.get(k, key), 9)
        if key == "av":
            txt(LOAD, key, "* IF INSTALLED", x, -212, 18, "Edge", -50)


def standby():
    battery(AUX, "reserve", -438, -121, True)
    p = Part("Horizon_feed", AUX, "ess")
    block(p, -438, 127, 196, 72, "Frame", 0, 60, 12)
    finish(p)
    txt(AUX, "ess", "ESSENTIAL", -438, 127, 24, "Ink", -33)
    led(AUX, "ess", (-518, -36, 127), "ess", 7)
    wire(AUX, "feed", "feed", [(-340, 127), (-103, 127), (-103, 5)])
    wire(AUX, "reserve", "emer", [(-327, -121), (-247, -121)])
    wire(AUX, "reserve", "emer", [(-163, -121), (-103, -121), (-103, 5)])
    relay(AUX, "emSwitch", -205, -121, "emSwitch")
    txt(AUX, "emSwitch", "EMER", -211, -190, 21)
    wire(AUX, "standby", "standby", [(-103, 5), (233, 5)])
    wire(AUX, "standby", "standby", [(125, 5), (125, 166), (233, 166)])
    p = Part("Gyro_casing", AUX, "gyro")
    block(p, 359, 0, 267, 264, "Casing", 0, 139, 29)
    for x in [-107, 107]:
        for z in [-104, 104]:
            p.bolt((359 + x, -73, z), "y", 9, "Nickel", -1)
    for r, y, mat in [(126, -75, "Frame"), (119, -88, "Graphite"), (107, -95, "Dark")]:
        p.tube((359, y, 0), "y", r, 22, mat, 64, bevel=4)
    for i in range(-6, 7):
        a = i * pi / 12
        p.bar(
            (359 + 93 * sin(a), -110, 93 * cos(a)), (359 + 102 * sin(a), -110, 102 * cos(a)), 1.8, "Ink"
        )
    finish(p)
    p = Part("Horizon_card", AUX, "gyro")
    for i, k in [(0, "Sky"), (1, "Earth")]:
        p.tube(ZERO, "y", 88, 7, k, 48, inner=0.05, arc=(-pi / 2 + i * pi, pi / 2 + i * pi), cut=k)
    for j in range(-2, 3):
        block(p, 0, j * 19, 30 if j else 174, 2, "Ink", -5, 1, 0)
    for j in [-1, 1]:
        block(p, j * 43, 0, 48, 6, "Amber", -8, 2, 1)
    finish(p, (359, -110, 0), "standby")
    p = Part("Flood_fixture", AUX, "flood")
    block(p, 357, 166, 263, 46, "Steel", -25, 87, 11)
    block(p, 357, 166, 226, 28, "Dark", -72, 6, 9)
    finish(p)
    p = Part("Flood_filament", AUX, "flood")
    block(p, 0, 0, 219, 22, "Ivory", 0, 6, 7)
    finish(p, (357, -79, 166), "standby")
