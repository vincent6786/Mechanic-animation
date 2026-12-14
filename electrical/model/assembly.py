"""DA40-180, legacy G1000/GFC 700. Exploded functional model. Drawing units in mm."""

from common import *

SYS = "81  Distribution"
PANEL = "82  Flight deck"
LOAD = "83  Bus equipment"
AUX = "84  Independent supply"
CAM = "85  Studio"
ORIGINS = {SYS: (0, 0, 0), PANEL: (0, 1600, 0), LOAD: (0, 3200, 0), AUX: (0, 4800, 0)}
NAMES = {k: v + "_mount" for k, v in zip(ORIGINS, ["Circuit", "Panel", "Loads", "Standby"])}
DRIVEN = []
ZERO = (0, 0, 0)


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


def wire(g, key, route, x1, z1, x2, z2, y=-17, n=2, r=6):
    p = Part(key + "_wire", g, key)
    p.bar((x1, y, z1), (x2, y, z2), r, "Blue", 16)
    finish(p, route=route)
    for i in range(n):
        p = Part(key + "_current", g, key)
        ball(p, ZERO, [r * 1.61] * 3, "Ivory", 10)
        o = finish(p, (x1, y - 3, z1), "dot", route)
        o["offset"] = i / n
        o["dx"] = x2 - x1
        o["dz"] = z2 - z1
        o["rate"] = 148 / max(80, ((x2 - x1) ** 2 + (z2 - z1) ** 2) ** 0.5)


def relay(g, key, x, z, drive):
    p = Part(key + "_relay", g, key)
    block(p, x, z + 17, 122, 88, "Frame", 1, 21, 12)
    block(p, x, z + 17, 110, 77, "Dark", -11, 5, 9)
    for s in [-1, 1]:
        p.tube((x + s * 42, -23, z), "y", 13, 22, "Bronze", 24, bevel=2)
        p.bolt((x + s * 42, -36, z), "y", 7, "Nickel", -1)
    finish(p)
    p = Part(key + "_blade", g, key)
    p.bar((0, 0, 0), (84, 0, 0), 7, "Brass", 16)
    for a in [0, 84]:
        p.tube((a, -2, 0), "y", 10, 12, "Bronze", 24, bevel=2)
    finish(p, (x - 42, -41, z), drive)


def battery(g, key, x, z, small=False):
    k = 0.81 if small else 1
    p = Part(key + "_case", g, key)
    block(p, 0, 0, 221 * k, 141 * k, "Casing", 0, 132 * k, 14)
    block(p, 0, 62 * k, 231 * k, 26 * k, "Frame", 0, 146 * k, 6)
    block(p, 0, -65 * k, 228 * k, 13 * k, "Frame", 0, 142 * k, 4)
    for s in [-1, 1]:
        block(p, s * 86 * k, -4 * k, 16 * k, 150 * k, "Steel", 0, 153 * k, 4)
        p.tube(
            (s * 73 * k, 0, 86 * k),
            "z",
            19 * k,
            28 * k,
            "Red edge" if s > 0 else "Graphite",
            24,
            bevel=2,
        )
        p.bolt((s * 73 * k, 0, 99 * k), "z", 10 * k, "Brass")
        block(p, s * 73 * k, 61 * k, 11 * k, 2.4 * k, "Ink", -74 * k, 2, 1)
        if s > 0:
            block(p, s * 73 * k, 61 * k, 2.4 * k, 11 * k, "Ink", -74 * k, 2, 1)
    block(p, 0, 0, 132 * k, 74 * k, "Dark", -67 * k, 4, 6)
    block(p, 0, 31 * k, 130 * k, 7 * k, "Orange" if small else "Blue", -70 * k, 3, 2)
    finish(p, (x, 0, z))
    txt(g, key, "EMER" if small else "24 V", x, z + 5 * k, 32 * k, "Ink", -72 * k)
    txt(g, key, "PACK" if small else "BATTERY", x, z - 20 * k, 15 * k, "Edge", -72 * k)
    p = Part(key + "_terminal", g, key)
    p.hose(
        [
            (x + 73 * k, 0, z + 102 * k),
            (x + 97 * k, 0, z + 109 * k),
            (x + 133 * k, 0, z + 93 * k),
            (x + 137 * k, -17, z + 28 * k),
            (x + 147 * k, -17, z),
        ],
        7,
        "Red edge",
    )
    finish(p)


def system():
    battery(SYS, "battery", -532, 165)
    p = Part("Generator", SYS, "alternator")
    p.tube(ZERO, "y", 116, 136, "Steel", 64, bevel=5)
    for i in range(24):
        a = i * TAU / 24
        p.bar((111 * cos(a), -77, 111 * sin(a)), (111 * cos(a), 70, 111 * sin(a)), 8, "Edge", 12)
        p.bar((86 * cos(a), -79, 86 * sin(a)), (56 * cos(a), -79, 56 * sin(a)), 8, "Bronze", 12)
    for y in [-70, 52]:
        p.tube((0, y, 0), "y", 126, 18, "Aluminum", 64, inner=91, bevel=3)
    p.tube((0, -87, 0), "y", 97, 15, "Forged steel", 48, inner=86)
    for i in range(6):
        a = TAU * i / 6
        p.bolt((108 * cos(a), -79, 108 * sin(a)), "y", 9, "Nickel", -1)
        p.bar((90 * cos(a), -91, 90 * sin(a)), (30 * cos(a), -91, 30 * sin(a)), 7, "Edge")
    p.tube((127, 0, 0), "x", 17, 37, "Brass", 6)
    finish(p, (-532, 0, -78))
    p = Part("Drive_pulley", SYS, "alternator")
    p.tube(ZERO, "y", 55, 42, "Steel", 48, bevel=4)
    for y in [-18, 12]:
        p.tube((0, y, 0), "y", 62, 5, "Nickel", 48, bevel=1)
    p.bolt((0, -25, 0), "y", 20, "Brass", -1)
    for i in range(8):
        a = i * TAU / 8
        p.tube((38 * cos(a), -22, 38 * sin(a)), "y", 9, 4, "Graphite", 16)
    block(p, 0, 49, 7, 21, "Ivory", -25, 4, 1)
    finish(p, (-532, -122, -78), "rotor")
    for k, z, lamp in [("ess", 165, "ESSENTIAL"), ("main", -78, "MAIN"), ("av", -265, "AVIONICS")]:
        x = 145 if k != "av" else 210
        width = 380 if k != "av" else 250
        p = Part("Busbar_" + k, SYS, k)
        block(p, x, z, width + 20, 72, "Casing", 0, 38, 12)
        block(p, x, z, width, 51, "Track", -22, 12, 7)
        for a in [-1, 1]:
            p.bolt((x + a * (width / 2 - 20), -29, z), "y", 10, "Brass", -1)
        finish(p)
        p = Part("Rail_" + k, SYS, k)
        block(p, x, z, width - 80, 44, "Blue", -29, 3, 5)
        finish(p, route=k)
        blockp = Part("Badge_" + k, SYS, k)
        block(blockp, x, z, width - 91, 35, "Dark", -32, 3, 3)
        finish(blockp)
        txt(SYS, k, lamp, x, z, 23, "Ink", -35)
        wire(SYS, k, k, 336, z, 463, z)
        p = Part("Load_" + k, SYS, k)
        block(p, 542, z, 176, 100, "Frame", 0, 82, 11)
        block(p, 542, z, 160, 86, "Dark", -42, 6, 8)
        finish(p)
        txt(SYS, k, {"ess": "PFD", "main": "MFD", "av": "GIA 2"}[k], 552, z + 8, 26, "Ink", -49)
        txt(
            SYS,
            k,
            {"ess": "COM 1 + ADC", "main": "FANS", "av": "COM 2 + AFCS"}[k],
            542,
            z - 20,
            14,
            "Edge",
            -49,
        )
        led(SYS, k, (491, -51, z + 9), k, 9)
    wire(SYS, "battery", "bat", -385, 165, -164, 165, n=3)
    wire(SYS, "ess", "ess", -164, 165, -49, 165, n=1)
    wire(SYS, "alternator", "alt", -394, -78, -164, -78, n=3)
    wire(SYS, "main", "main", -164, -78, -49, -78, n=1)
    # Vertical tie, upper supply to lower main. A raised link shows isolation.
    wire(SYS, "tie", "tie", -164, 165, -164, 81, n=1)
    wire(SYS, "tie", "tie", -164, -3, -164, -78, n=1)
    p = Part("Bus_link", SYS, "tie")
    block(p, -164, 39, 113, 130, "Frame", -5, 25, 10)
    block(p, -164, 39, 96, 116, "Dark", -20, 6, 8)
    for z in [81, -3]:
        p.tube((-164, -31, z), "y", 13, 16, "Brass", 22)
    finish(p)
    p = Part("Tie_contact", SYS, "tie")
    p.bar(ZERO, (0, 0, -84), 8, "Bronze")
    p.bolt((0, -5, 0), "y", 10, "Brass", -1)
    finish(p, (-164, -46, 81), "tieSwitch")
    txt(SYS, "tie", "TIE", -263, 38, 23, "Edge", -38)
    wire(SYS, "avRelay", "main", -164, -78, -164, -265, n=2)
    wire(SYS, "avRelay", "main", -164, -265, -86, -265, n=1)
    wire(SYS, "avRelay", "av", -2, -265, 84, -265, n=1)
    relay(SYS, "avRelay", -44, -265, "avSwitch")
    txt(SYS, "avRelay", "AV MASTER", -44, -170, 17, "Edge", -14)
    for z in [165, -78]:
        p = Part("Junction", SYS, "tie")
        p.tube((-164, -22, z), "y", 13, 18, "Brass", 24, bevel=2)
        finish(p)


def panel():
    p = Part("Instrument_panel", PANEL, "deck")
    block(p, 0, 0, 1355, 476, "Frame", 68, 105, 38)
    block(p, 0, 0, 1338, 455, "Casing", 15, 16, 32)
    for x in [-637, 637]:
        for z in [-207, 207]:
            p.bolt((x, 2, z), "y", 8, "Nickel", -1)
    finish(p)
    for x, k, feed in [(-348, "pfd", "ess"), (348, "mfd", "main")]:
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
        led(PANEL, k, (x - 200, -56, 175), feed, 5)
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
        finish(p, (x, -56, 0), feed)
        p = Part(k + "_engine_strip", PANEL, k)
        block(p, 0, 0, 79, 308, "Dark", 0, 3, 2)
        for j in range(5):
            block(p, 0, 111 - 53 * j, 62, 7, "Frame", -4, 2, 1)
            block(p, 0, 111 - 53 * j, 40, 6, "Green", -6, 2, 1)
            block(p, 7, 111 - 53 * j, 3, 19, "Ink", -8, 2, 1)
        finish(p, (x - 175, -77, 0), "composite" if k == "pfd" else "main")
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
    led(PANEL, "audio", (-35, -67, 177), "ess", 4)
    p = Part("Alt_flag", PANEL, "alert")
    block(p, 0, 0, 123, 28, "Red", 0, 3, 2)
    finish(p, (-224, -82, -122), "alarm")

    # In the native model the annunciation is a red warning strip.
    txt(PANEL, "deck", "DA40-180     /     DC ELECTRICAL", 0, -217, 15, "Edge", -25)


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
                "XPDR  /  AUDIO",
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
            ["GPS  /  NAV  /  COM 2", "GFC 700 SERVOS", "DATALINK *", "DME *", "ADF *"],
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
            led(LOAD, k, (x + 148, -61, z), key, 9)
        if key == "av":
            txt(LOAD, key, "* IF INSTALLED", x, -212, 18, "Edge", -50)


def standby():
    battery(AUX, "reserve", -438, -121, True)
    p = Part("Horizon_feed", AUX, "ess")
    block(p, -438, 127, 196, 72, "Frame", 0, 60, 12)
    finish(p)
    txt(AUX, "ess", "ESSENTIAL", -438, 127, 24, "Ink", -33)
    led(AUX, "ess", (-518, -36, 127), "ess", 7)
    wire(AUX, "feed", "feed", -340, 127, -103, 127)
    wire(AUX, "feed", "feed", -103, 127, -103, 5, n=1)
    wire(AUX, "reserve", "emer", -319, -121, -247, -121, n=1)
    wire(AUX, "reserve", "emer", -163, -121, -103, -121, n=1)
    wire(AUX, "reserve", "emer", -103, -121, -103, 5, n=1)
    relay(AUX, "emSwitch", -205, -121, "emSwitch")
    txt(AUX, "emSwitch", "EMER", -211, -190, 21)
    wire(AUX, "standby", "standby", -103, 5, 125, 5)
    wire(AUX, "standby", "standby", 125, 5, 125, 166, n=1)
    wire(AUX, "standby", "standby", 125, 166, 233, 166, n=1)
    wire(AUX, "standby", "standby", 125, 5, 233, 5, n=1)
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
