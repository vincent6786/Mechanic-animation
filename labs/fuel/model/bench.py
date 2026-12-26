"""Supply bench: the parts of the fuel supply cut open and laid out in one plane.

It is a teaching layout for the Pumps view only. The other views keep the parts at their real places.
Coordinates are mm from BENCH. x runs toward the engine, z up, and the viewer looks along +y.
The open cut faces are at y = 0. Moving parts carry a drive name for web/control.js.
"""

from math import asin
from cutaways import *

SUPPLY_BENCH = "38  Supply bench"
BENCH = Vector((0, -9000, 930))
VALVE = Vector((-452, 0, 0))  # fuel selector core
ENGINE_PUMP = 545  # x of the diaphragm pump chamber
CAM_AXIS = Vector((ENGINE_PUMP + 116, 0, -203))
FLOW_SENSOR = 750
SERVO = 910
# Right above left, so that the handle turns clockwise from left over right to off.
TANKS = [("L", "left", -215, -1), ("R", "right", 215, 1)]  # key, role, height, selector state


def bpart(name, role):
    return part(name, SUPPLY_BENCH, role)


def put(p, at=ZERO, drive=None):
    """Finish a part. A moving part hangs below an empty, which keeps its pivot through mesh compression."""
    if not drive:
        return p.finish(BENCH + Vector(at))
    pivot = empty(p.name, p.layer, p.role, BENCH + Vector(at))
    pivot["drive"] = drive
    p.name += "_mesh"
    mesh = p.finish()
    mesh.parent = pivot
    return pivot


def slab(p, x0, x1, z0, z1, mat="Gunmetal", y0=0, y1=46, cut="Cut"):
    """A wall of a cut casing: the body, with a pale face where it was cut."""
    c = ((x0 + x1) / 2, 0, (z0 + z1) / 2)
    w, h = x1 - x0, z1 - z0
    p.block(Vector(c) + Y * ((y0 + y1) / 2 + 1.5), (w, y1 - y0 - 3, h), mat, 1.5, 0.8)
    if cut:
        p.block(Vector(c) + Y * (y0 + 1.5), (w, 3, h), cut, 0.6, 0.3)


def run(name, role, pts, glass=17, fill=True):
    """One stretch of the fuel path: a clear pipe, the standing fuel in it and the moving runs."""
    world = [BENCH + Vector(v) for v in pts]
    if glass:
        p = bpart("Bench_pipe_" + name, role)
        p.hose([Vector(v) for v in pts], glass, "Bench glass", 18, 6)
        put(p)
    if fill:
        p = bpart("Bench_fill_" + name, role)
        p.hose([Vector(v) for v in pts], 9, "Bench fuel", 12, 6)
        put(p)
    length = sum((b - a).length for a, b in zip(world, world[1:]))
    trace("Bench_" + name, SUPPLY_BENCH, role, world, 9, "fuel", max(1, round(length / 75)), 13.5, False)


def union(p, at, axis="x", r=17):
    """A hex union with a collar on each side, along any axis."""
    a = {"x": X, "y": Y, "z": Z}[axis] if isinstance(axis, str) else Vector(axis).normalized()
    p.tube(at, axis, r * 1.3, r * 1.5, "Brass", 6, bevel=2)
    for s in [-1, 1]:
        p.tube(Vector(at) + a * s * r * 1.05, axis, r * 1.12, r * 0.6, "Nickel", 20, bevel=2)


def drops(name, role, at, fall):
    """Two strings of drops below an open drain."""
    for j in range(2):
        w = BENCH + Vector(at) + X * (7 - 14 * j)
        pts = [w, w - Z * fall * 0.45, w - Z * fall]
        trace("Bench_" + name + "_" + str(j), SUPPLY_BENCH, role, pts, 3, "spray", 3, 6.5, False)


def vents_bench():
    """Two vents at the outer end of each tank: a capillary and a check valve that only lets air in."""
    for name, role, z, side in TANKS:
        p = bpart("Bench_vent_capillary_" + name, "vent")
        pts = [(-806, 82), (-832, 82), (-866, 82), (-898, 82), (-912, 76), (-917, 60), (-917, 30)]
        pts += [(-917, -30), (-917, -80), (-917, -118)]
        p.hose([Vector((x, 0, z + h)) for x, h in pts], 4, "Chromium", 12, 6)
        p.tube((-917, 0, z - 119), "z", 6.5, 7, "Nickel", 20, inner=3)
        put(p)
        p = bpart("Bench_vent_body_" + name, "vent")
        c = z + 58
        p.block((-863, 30, c), (66, 6, 38), "Shadow", 3, 1)
        slab(p, -896, -830, c + 12, c + 19, "Brass", 0, 26)
        slab(p, -896, -893, c - 19, c - 12, "Brass", 0, 26)
        slab(p, -879, -830, c - 19, c - 12, "Brass", 0, 26)
        slab(p, -896, -891, c - 12, c + 12, "Brass", 0, 26)
        for s in [-1, 1]:
            slab(p, -877, -871, c + s * 9.5 - 2.5, c + s * 9.5 + 2.5, "Nickel", -1, 24)  # seat
            slab(p, -835, -830, c + s * 8.5 - 3.5, c + s * 8.5 + 3.5, "Nickel", -1, 24)  # spring stop
        # The open tube down to the outside air
        p.tube((-886, 0, z + 23), "z", 9, 32, "Brass", 24, inner=6, arc=(0, pi), cut="Cut")
        p.tube((-886, 0, z + 6), "z", 11, 5, "Nickel", 24, inner=6, arc=(0, pi), cut="Cut")
        put(p)
        p = bpart("Bench_vent_ball_" + name, "vent")
        ball(p, ZERO, (11, 11, 11), "Ruby", 28)
        put(p, (-862, 0, c), "vent" + name)
        p = bpart("Bench_vent_spring_" + name, "vent")
        coil(p, (-19, 0, 0), "x", 6.5, 19, 4, 1.5)
        put(p, (-832, 0, c), "ventSpring" + name)
        path = "Bench_vent_" + name
        pts = [(-886, -6, 6), (-886, -6, 32), (-885, -6, 50), (-877, -9, 58), (-863, -14, 60)]
        pts += [(-848, -13, 61), (-834, -8, 58), (-820, -6, 59), (-808, -6, 65), (-798, -6, 68)]
        world = [BENCH + Vector((x, y, z + h)) for x, y, h in pts]
        trace(path, SUPPLY_BENCH, "vent", world, 5, "air", 3, 9, False)
        PATHS[path]["side"] = side  # air moves only while this tank feeds


def tanks_bench():
    for name, role, z, _ in TANKS:
        x0, x1 = -820, -652
        outlet = z - 52
        p = bpart("Bench_tank_" + name, role)
        p.block((-736, 56, z), (x1 - x0, 8, 196), "Shadow", 6, 2)
        # The outer wall has two openings for the vents.
        for low, high in [(-98, 48), (68, 78), (86, 98)]:
            slab(p, x0 - 10, x0, z + low, z + high, "Rim", 0, 52)
        drain = -676
        slab(p, x0, drain - 5, z - 98, z - 88, "Rim", 0, 52)
        slab(p, drain + 5, x1, z - 98, z - 88, "Rim", 0, 52)
        slab(p, x0, -803, z + 88, z + 98, "Rim", 0, 52)
        slab(p, -789, -760, z + 88, z + 98, "Rim", 0, 52)
        slab(p, -724, x1, z + 88, z + 98, "Rim", 0, 52)
        slab(p, x1, x1 + 10, z - 98, outlet - 18, "Rim", 0, 52)
        slab(p, x1, x1 + 10, outlet + 18, z + 98, "Rim", 0, 52)
        # Filler neck and cap
        p.tube((-742, 22, z + 103), "z", 21, 12, "Nickel", 28, bevel=2)
        p.tube((-742, 22, z + 114), "z", 26, 10, "Gunmetal", 28, bevel=3)
        put(p)
        p = bpart("Bench_level_" + name, role)
        p.block((0, 0, 68), (164, 46, 136), "Bench tank fuel", 3, 1)
        p.block((0, 0, 136), (164, 46, 3), "Pulse", 1.5, 0.5)
        put(p, (-736, 27, z - 88), "tank" + name)
        # Finger screen: a coarse basket that stands into the tank around the outlet.
        p = bpart("Bench_screen_" + name, "screen")
        for i in range(10):
            a = i * TAU / 10
            off = Vector((0, cos(a), sin(a)))
            p.bar(Vector((-652, 0, outlet)) + off * 17, Vector((-716, 0, outlet)) + off * 11, 1.9, "Brass", 8)
        for x, r in [(-656, 17), (-676, 15), (-696, 13), (-716, 11)]:
            p.tube((x, 0, outlet), "x", r + 1.6, 3.4, "Brass", 24, inner=r - 1.6)
        union(p, (-640, 0, outlet))
        put(p)
        # Level probe: a slim electric tube from the top at the outer end down to the low point.
        p = bpart("Bench_probe_" + name, "probe")
        top, low = Vector((-796, 0, z + 100)), Vector((-724, 0, z - 82))
        p.bar(top, low, 5, "Linen", 16, e=1)
        for f in [0.08, 0.97]:
            p.bar(top.lerp(low, f - 0.035), top.lerp(low, f + 0.035), 7.5, "Gunmetal", 16, e=1)
        p.block((-796, 6, z + 104), (24, 22, 12), "Gunmetal", 3, 1)
        p.tube((-796, 0, z + 112), "z", 7, 8, "Brass", 16, bevel=1.5)
        p.hose([(-796, 0, z + 115), (-796, 0, z + 125), (-786, 0, z + 131), (-774, 0, z + 132)], 3.2, "Hose")
        put(p)
        # Drain valve at the low point beside the finger screen
        p = bpart("Bench_tankdrain_seat_" + name, "tankdrain")
        p.tube((drain, 0, z - 104), "z", 11, 18, "Brass", 24, inner=4.5, arc=(0, pi), cut="Cut")
        put(p)
        p = bpart("Bench_tankdrain_" + name, "tankdrain")
        p.tube((0, 0, 7), "z", 3.8, 28, "Chromium", 16)
        p.tube((0, 0, 20), "z", 7, 5, "Ruby", 20, bevel=1)
        p.tube((0, 0, -9), "z", 15, 11, "Ruby", 8, bevel=1.5)
        put(p, (drain, -3, z - 116), "drain" + name)
        drops("drain" + name, "tankdrain", (drain, -6, z - 132), 75)


def selector_bench():
    c = VALVE

    def around(deg, r, y=0):
        a = deg * pi / 180
        return c + Vector((r * cos(a), y, r * sin(a)))

    p = bpart("Bench_selector_body", "selector")
    p.tube(c + Y * 52, "y", 92, 12, "Shadow", 56, bevel=2)
    # The casing ring is open at the two tank ports. Angles of wheel() run from +z toward +x.
    gap = 12
    for start, end in [(140 + gap, 220 - gap), (220 + gap, 500 - gap)]:
        arc = ((90 - end) * pi / 180, (90 - start) * pi / 180)
        p.wheel(c, "y", [(0, 92), (50, 92), (50, 66), (0, 66)], "Gunmetal", 60, arc, "Cut")
        p.wheel(c, "y", [(-2, 92), (0, 92), (0, 66), (-2, 66)], "Cut", 60, arc, "Cut")
    for a in [60, 120, 300]:
        p.bolt(around(a, 79, -2), "y", 6, "Nickel", -1)
    for a in [140, 220]:
        union(p, around(a, 101), (cos(a * pi / 180), 0, sin(a * pi / 180)))
    put(p)
    # Core, built with its drilled passage pointing to +x.
    p = bpart("Bench_selector_core", "selector")
    r, half = 62, 15
    edge = asin(half / r)
    outline = [(r * cos(a), r * sin(a)) for a in samples(edge, TAU - edge, 48)]
    outline += [(0, -half)] + [(half * cos(a), half * sin(a)) for a in samples(1.5 * pi, 0.5 * pi, 10)]
    outline += [(0, half)]
    # solid() reads outlines about y as (z, x), which mirrors the order.
    p.solid((0, 22, 0), "y", [(z, x) for x, z in outline][::-1], 44, "Brass", 1.5)
    p.tube((0, 43, 0), "y", 60, 5, "Nitrided steel", 48)
    put(p, c, "valve")
    p = bpart("Bench_selector_passage", "selector")
    p.bar((0, 6, 0), (58, 6, 0), 9, "Bench fuel", 16)
    ball(p, (0, 6, 0), (11, 11, 11), "Bench fuel", 20)
    put(p, c, "valve")
    # The handle is a slim pointer in front of the core, so the passage shows on both sides of it.
    p = bpart("Bench_selector_handle", "selector")
    p.tube((0, -15, 0), "y", 20, 26, "Ruby", 28, bevel=3)
    p.block((38, -29, 0), (132, 8, 13), "Ruby", 5, 2)
    p.tube((104, -33, 0), "y", 15, 22, "Ruby", 24, bevel=4)
    p.tube((104, -45, 0), "y", 7, 4, "Linen", 16, bevel=1)
    put(p, c, "valve")
    # OFF lies past RIGHT, behind a spring catch that must be lifted. A fixed pin blocks the way from LEFT.
    d = Vector((cos(27 * pi / 180), 0, sin(27 * pi / 180)))
    p = bpart("Bench_catch", "catch")
    p.bar(d * -15, d * 16, 8, "Amber", 16, e=2)
    p.bar(d * 16, d * 32, 5, "Nickel", 12)
    o = put(p, around(27, 104, -33), "catch")
    o["at"] = 27
    d.z = -d.z
    p = bpart("Bench_stop", "catch")
    p.bar(d * -12, d * 36, 7.5, "Nickel", 20, e=2)
    put(p, around(-27, 104, -33))
    p = bpart("Bench_catch_base", "catch")
    for a in [27, -27]:
        d = Vector((cos(a * pi / 180), 0, sin(a * pi / 180)))
        p.tube(around(a, 146, -33), tuple(d), 11, 16, "Gunmetal", 20, inner=6)
        p.bar(around(a * 1.25, 150, -26), around(a * 1.25, 80, 12), 6, "Gunmetal", 12)
    arc = (52 * pi / 180, 128 * pi / 180)
    p.wheel(c, "y", [(-38, 158), (-26, 158), (-26, 148), (-38, 148)], "Gunmetal", 24, arc, "Cut")
    put(p)


def gascolator_bench():
    x = -205
    p = bpart("Bench_gascolator_head", "gascolator")
    p.block((x, 40, 8), (170, 24, 62), "Gunmetal", 6, 2)
    slab(p, x - 85, x + 85, 20, 40, "Gunmetal", 0, 36)
    slab(p, x - 85, x - 62, -26, -18, "Gunmetal", 0, 36)
    slab(p, x + 24, x + 85, -26, -18, "Gunmetal", 0, 36)
    union(p, (x - 92, 0, 0))
    union(p, (x + 92, 0, 0))
    p.bolt((x, -1, 30), "y", 7, "Nickel", -1)
    put(p)
    p = bpart("Bench_gascolator_bowl", "gascolator")
    back = (0, pi)
    p.tube((x, 0, -108), "z", 80, 164, "Gunmetal", 40, inner=72, arc=back, cut="Cut")
    p.tube((x, 0, -194), "z", 80, 12, "Gunmetal", 40, inner=9, arc=back, cut="Cut")
    for z in [-42, -172]:
        p.tube((x, 0, z), "z", 83, 7, "Nickel", 40, inner=76, arc=back, cut="Cut")
    put(p)
    p = bpart("Bench_gascolator_screen", "gascolator")
    for a in samples(0.08, pi - 0.08, 11):
        v = Vector((x + 42 * cos(a), 42 * sin(a), 0))
        p.bar(v + Z * -28, v + Z * -132, 2.1, "Brass", 8)
    for z in [-30, -64, -98, -132]:
        p.tube((x, 0, z), "z", 45, 4.5, "Brass", 28, inner=39, arc=back, cut="Brass")
    p.tube((x, 0, -137), "z", 45, 7, "Nickel", 28, arc=back, cut="Cut")
    put(p)
    p = bpart("Bench_gascolator_fuel", "gascolator")
    p.tube((x, 1, -96), "z", 70, 138, "Bench bowl fuel", 40, arc=back, cut="Bench bowl fuel")
    put(p)
    p = bpart("Bench_gascolator_water", "gascolator")
    p.tube((x, 1, -177), "z", 70, 22, "Water", 40, arc=back, cut="Water")
    put(p)
    # Drain valve: a sleeve under the bowl with a knob that is pressed up or pulled to open.
    p = bpart("Bench_drain_seat", "drain")
    p.tube((x, 0, -207), "z", 16, 18, "Brass", 24, inner=7, arc=back, cut="Cut")
    put(p)
    p = bpart("Bench_drain", "drain")
    p.tube((0, 0, 10), "z", 6, 44, "Chromium", 16)
    p.tube((0, 0, 30), "z", 11, 8, "Ruby", 20, bevel=2)
    p.tube((0, 0, -16), "z", 24, 16, "Ruby", 8, bevel=2)
    put(p, (x, -3, -218), "drain")
    for j in range(2):
        w = BENCH + Vector((x + 9 - 18 * j, -6, -250))
        trace(
            "Bench_drain_" + str(j),
            SUPPLY_BENCH,
            "drain",
            [w, w + Vector((0, 0, -45)), w + Vector((0, 0, -105))],
            3,
            "spray",
            3,
            6.5,
            False,
        )


def electric_bench():
    half = HALF
    p = bpart("Bench_boost_casing", "boost")
    p.tube((132, 0, 0), "x", 66, 230, "Cobalt", 48, inner=56, arc=half, cut="Cut")
    for x, w in [(22, 14), (132, 8), (243, 14)]:
        p.tube((x, 0, 0), "x", 72, w, "Nickel", 48, inner=64, arc=half, cut="Cut")
    for x in [22, 243]:
        p.tube((x, 0, 0), "x", 60, 10, "Gunmetal", 40, inner=19, arc=half, cut="Cut")
    for x in [132]:
        p.tube((x, 0, 0), "x", 56, 6, "Gunmetal", 40, inner=36, arc=half, cut="Cut")
    for x in [-2, 267]:
        union(p, (x, 0, 0))
    put(p)
    p = bpart("Bench_boost_stator", "boost")
    for a in [0.42, 1.57, 2.72]:
        d = Vector((0, sin(a), cos(a)))
        for k in range(8):
            x = 148 + k * 11
            p.bar(Vector((x, 0, 0)) + d * 43, Vector((x + 7, 0, 0)) + d * 43, 11, "Bronze", 14)
        p.bar(Vector((143, 0, 0)) + d * 54, Vector((235, 0, 0)) + d * 54, 6, "Steel", 12)
    put(p)
    # Motor armature and pumping screw on one shaft. Turning, the thread moves the fuel along.
    p = bpart("Bench_boost_rotor", "boost")
    p.tube((132, 0, 0), "x", 8, 232, "Chromium", 20)
    p.tube((188, 0, 0), "x", 23, 82, "Steel", 28, bevel=3)
    for i in range(8):
        a = i * TAU / 8
        off = Vector((0, cos(a), sin(a))) * 24
        p.bar(Vector((150, 0, 0)) + off, Vector((226, 0, 0)) + off, 5, "Ruby" if i % 4 == 0 else "Brass", 10)
    n = 84
    rows = []
    for i in range(n + 1):
        a, x = 2.5 * TAU * i / n, 36 + 84 * i / n
        rows.append(
            p.loop([Vector((x + dx, r * cos(a), r * sin(a))) for dx, r in [(0, 7), (0, 34), (7, 34), (7, 7)]])
        )
    for a, b in zip(rows, rows[1:]):
        p.link(a, b, "Aluminum", False)
    p.face(rows[0], "Aluminum")
    p.face(rows[-1][::-1], "Aluminum")
    put(p, ZERO, "rotor")
    p = bpart("Bench_boost_fill", "boost")
    p.tube((132, 2, 0), "x", 55, 214, "Bench bowl fuel", 36, arc=half, cut="Bench bowl fuel")
    put(p)
    # Lamp on top: lit when the pump has power.
    p = bpart("Bench_boost_lamp", "boost")
    p.tube(ZERO, "z", 11, 12, "Pump on", 24, bevel=4)
    put(p, (188, 18, 71), "lamp")
    # Bypass: a second way round the pump, closed by a check valve.
    z = -135
    p = bpart("Bench_bypass_body", "bypass")
    slab(p, 92, 198, z + 27, z + 39, "Gunmetal", 0, 30)
    slab(p, 92, 198, z - 39, z - 27, "Gunmetal", 0, 30)
    p.block((145, 33, z), (106, 6, 78), "Shadow", 4, 1)
    for s in [-1, 1]:
        slab(p, 112, 124, z + s * 21 - 6, z + s * 21 + 6, "Brass", 0, 26)
    union(p, (86, 0, z))
    union(p, (204, 0, z))
    put(p)
    p = bpart("Bench_bypass_ball", "bypass")
    ball(p, ZERO, (19, 19, 19), "Chromium", 28)
    put(p, (138, 0, z), "bypass")
    p = bpart("Bench_bypass_spring", "bypass")
    coil(p, (-40, 0, 0), "x", 13, 40, 4, 2.6)
    put(p, (196, 0, z), "bypassSpring")


def firewall_bench():
    p = bpart("Bench_firewall", "firewall")
    x = 372
    slab(p, x - 7, x + 7, 22, 300, "Aluminum", 0, 74)
    slab(p, x - 7, x + 7, -300, -22, "Aluminum", 0, 74)
    p.block((x, 60, 0), (14, 28, 44), "Aluminum", 1, 0.5)
    for s in [-1, 1]:
        slab(p, x - 16, x + 16, s * 24 - 7, s * 24 + 7, "Graphite", -2, 26, None)
        for z in [90, 190, 270]:
            p.bolt((x + 8, 30, s * z), "x", 6)
    put(p)


def engine_pump_bench():
    x = ENGINE_PUMP
    p = bpart("Bench_pump_casing", "mechanical")
    p.block((x, 48, -2), (196, 10, 100), "Shadow", 4, 1)
    p.block((x + 44, 66, -200), (250, 8, 150), "Shadow", 4, 1)
    # Upper chamber with a port in each side wall
    slab(p, x - 98, x + 98, 46, 62)
    for s in [-1, 1]:
        slab(p, x + s * 86 - 12, x + s * 86 + 12, 20, 46)
        slab(p, x + s * 86 - 12, x + s * 86 + 12, -40, -20)
        slab(p, x + s * 92 - 14, x + s * 92 + 14, -54, -40, "Nickel")
    # Spring chamber and the guide for the rod
    for s in [-1, 1]:
        slab(p, x + s * 86 - 10, x + s * 86 + 10, -118, -54, "Gunmetal", 0, 52)
    slab(p, x - 96, x - 8, -130, -116, "Gunmetal", 0, 52)
    slab(p, x + 8, x + 96, -130, -116, "Gunmetal", 0, 52)
    # Drive housing
    slab(p, x - 82, x - 68, -266, -130, "Gunmetal", 0, 62)
    slab(p, x - 82, x + 186, -280, -266, "Gunmetal", 0, 62)
    slab(p, x + 172, x + 186, -266, -130, "Gunmetal", 0, 62)
    slab(p, x + 96, x + 186, -130, -116, "Gunmetal", 0, 62)
    p.tube((x + 55, 32, -150), "y", 7, 56, "Chromium", 16)
    for s in [-1, 1]:
        p.bolt((x + s * 92, -1, -47), "y", 5.5, "Brass", -1)
        union(p, (x + s * 104, 0, 0))
    put(p)
    p = bpart("Bench_pump_fill", "mechanical")
    p.block((0, 0, -43), (146, 38, 86), "Bench bowl fuel", 2, 0.5)
    put(p, (x, 24, 45), "chamber")
    p = bpart("Bench_pump_diaphragm", "mechanical")
    p.block((0, 20, 0), (150, 40, 6), "Graphite", 2, 1)
    p.tube((0, 4, 6), "z", 42, 7, "Nickel", 36, bevel=2, arc=(0, pi), cut="Cut")
    p.tube((0, 4, -6), "z", 42, 7, "Nickel", 36, bevel=2, arc=(0, pi), cut="Cut")
    p.tube((0, 0, -60), "z", 6.5, 110, "Chromium", 18)
    p.tube((0, 0, -108), "z", 11, 14, "Steel", 18, bevel=2)
    put(p, (x, 0, -44), "diaphragm")
    p = bpart("Bench_pump_spring", "mechanical")
    coil(p, ZERO, "z", 24, 60, 5, 3.6)
    put(p, (x, 6, -114), "pumpSpring")
    p = bpart("Bench_pump_rocker", "mechanical")
    p.bar((-55, 0, 0), (61, 0, 0), 9, "Forged steel", 18, e=3)
    for dx in [-55, 61]:
        p.tube((dx, 0, 0), "y", 13, 18, "Nickel", 22, bevel=2)
    p.tube((0, 0, 0), "y", 17, 24, "Steel", 26, inner=8, bevel=2)
    put(p, (x + 55, -2, -152), "rocker")
    # Eccentric on the engine camshaft. It is built with its offset toward +x.
    p = bpart("Bench_pump_cam", "mechanical")
    p.tube((17, 12, 0), "y", 37, 30, "Nitrided steel", 44, bevel=4)
    p.tube((0, 4, 0), "y", 12, 52, "Chromium", 24, bevel=2)
    p.block((8, -5, 0), (26, 3, 7), "Linen", 2, 0.5)
    p.tube((34, -5, 0), "y", 5, 5, "Brass", 12)
    put(p, CAM_AXIS, "cam")
    # Check valves. Both let fuel pass toward +x only.
    for key, seat in [("inlet", x - 76), ("outlet", x + 74)]:
        p = bpart("Bench_pump_" + key + "_seat", "mechanical")
        for s in [-1, 1]:
            slab(p, seat - 5, seat + 5, s * 17 - 5, s * 17 + 5, "Brass", -1, 30)
        put(p)
        p = bpart("Bench_pump_" + key, "mechanical")
        p.tube((9, 0, 0), "x", 18, 7, "Ruby", 30, bevel=2)
        p.tube((20, 0, 0), "x", 4.5, 18, "Chromium", 14)
        put(p, (seat, -1, 0), key)


def meter_bench():
    """Fuel flow sensor: a small turbine wheel in a cut-open housing, with its signal wire on top."""
    x = FLOW_SENSOR
    c = Vector((x, 0, 0))
    p = bpart("Bench_meter_casing", "meter")
    p.tube(c + Y * 44, "y", 40, 8, "Shadow", 48, bevel=2)
    # The ring is open at the inlet and the outlet. Angles of wheel() run from +z toward +x.
    gap = 17
    for start, end in [(gap, 180 - gap), (180 + gap, 360 - gap)]:
        arc = ((90 - end) * pi / 180, (90 - start) * pi / 180)
        p.wheel(c, "y", [(0, 40), (40, 40), (40, 32), (0, 32)], "Gunmetal", 40, arc, "Cut")
        p.wheel(c, "y", [(-2, 40), (0, 40), (0, 32), (-2, 32)], "Cut", 40, arc, "Cut")
    for s in [-1, 1]:
        union(p, (x + s * 46, 0, 0), r=13)
    p.block((x, 14, 44), (26, 24, 14), "Graphite", 3, 1)
    p.tube((x, 4, 54), "z", 7, 8, "Brass", 16, bevel=1.5)
    p.hose([(x, 4, 56), (x, 4, 72), (x + 10, 4, 82), (x + 26, 4, 84)], 3.4, "Hose")
    p.tube((x + 29, 4, 84), "x", 5.5, 9, "Brass", 12, bevel=1)
    put(p)
    p = bpart("Bench_meter_fill", "meter")
    p.tube((x, 25, 0), "y", 31, 32, "Bench bowl fuel", 36)
    put(p)
    p = bpart("Bench_meter_wheel", "meter")
    p.tube(ZERO, "y", 8, 16, "Chromium", 24, bevel=2)
    for i in range(6):
        a = i * TAU / 6
        d = Vector((cos(a), 0, sin(a)))
        p.bar(d * 5, d * 24, 3.8, "Ruby" if i == 0 else "Chromium", 10, e=1)
    put(p, (x, 0, 2), "turbine")


def servo_bench():
    x = SERVO
    p = bpart("Bench_servo", "servo")
    p.tube((x, 28, 0), "z", 58, 172, "Gunmetal", 44, inner=47, arc=(0, pi), cut="Cut")
    for z in [-80, 80]:
        p.tube((x, 28, z), "z", 66, 14, "Nickel", 44, inner=47, arc=(0, pi), cut="Cut")
    p.tube((x, 46, 10), "x", 4.5, 92, "Chromium", 14)
    p.tube((x, 46, 10), (0.35, 0, 1), 44, 5, "Bronze", 36, bevel=1)
    slab(p, x - 66, x - 46, -24, 24, "Gunmetal", 0, 40)
    union(p, (x - 72, 0, 0))
    put(p)


def pipes_bench():
    c = VALVE
    a, b = 140 * pi / 180, 220 * pi / 180
    port = lambda t, r: c + Vector((r * cos(t), 0, r * sin(t)))
    for name, role, z, t in [("right", "right", 163, a), ("left", "left", -267, b)]:
        side = 1 if z > 0 else -1
        run(
            name,
            role,
            [
                (-652, 0, z),
                (-612, 0, z - side * 3),
                (-586, 0, z - side * 30) if z > 0 else (-590, 0, -235),
                tuple(port(t, 112)),
                tuple(port(t, 88)),
            ],
        )
        run("core_" + name, "selector", [tuple(port(t, 88) + Y * 4), tuple(c + Y * 4)], 0, False)
    # From the centre of the core the outlet leaves through the back of the casing.
    run(
        "feed",
        "selector",
        [
            tuple(c + Y * 46),
            (-448, 44, -70),
            (-432, 34, -112),
            (-386, 14, -118),
            (-344, 0, -84),
            (-328, 0, -22),
            (-314, 0, -2),
            (-297, 0, 0),
        ],
    )
    run(
        "gas",
        "gascolator",
        [
            (-297, -4, 0),
            (-272, -4, -2),
            (-261, -4, -28),
            (-261, -4, -76),
            (-249, -4, -92),
            (-220, -4, -92),
            (-207, -4, -74),
            (-205, -4, -30),
            (-199, -4, -6),
            (-180, -4, 0),
            (-113, 0, 0),
        ],
        0,
    )
    run("approach", "gascolator", [(-113, 0, 0), (-70, 0, 0), (-38, 0, 0)])
    run("pumpin", "boost", [(-38, 0, 0), (-2, 0, 0), (20, 0, 0)])
    run(
        "pump",
        "boost",
        [(20, -4, 0), (33, -4, 30), (52, -4, 44), (130, -4, 45), (210, -4, 42), (232, -4, 30), (245, -4, 0)],
        0,
        False,
    )
    run("pumpout", "boost", [(245, 0, 0), (270, 0, 0), (303, 0, 0)])
    run(
        "bypass",
        "bypass",
        [
            (-38, 0, 0),
            (-30, 0, -30),
            (-28, 0, -105),
            (-6, 0, -133),
            (30, 0, -135),
            (86, 0, -135),
            (150, -12, -135),
            (204, 0, -135),
            (272, 0, -133),
            (298, 0, -108),
            (303, 0, -30),
            (303, 0, 0),
        ],
    )
    x = ENGINE_PUMP
    run("mid", "mechanical", [(303, 0, 0), (338, 0, 0), (372, 0, 0), (410, 0, 0), (x - 98, 0, 0)])
    run(
        "chamber",
        "mechanical",
        [(x - 98, -4, 0), (x - 60, -4, 0), (x - 30, -4, 18), (x + 30, -4, 18), (x + 60, -4, 0), (x + 98, -4, 0)],
        0,
        False,
    )
    m = FLOW_SENSOR
    run("out", "servo", [(x + 98, 0, 0), (x + 120, 0, 0), (m - 46, 0, 0)])
    through = [(-46, 0), (-30, -4), (-16, -18), (0, -22), (16, -18), (30, -4), (46, 0)]
    run("meter", "meter", [(m + dx, -6, h) for dx, h in through], 0, False)
    run("toservo", "servo", [(m + 46, 0, 0), (m + 70, 0, 0), (SERVO - 66, 0, 0)])
    p = bpart("Bench_tees", "bypass")
    for at in [(-38, 0, 0), (303, 0, 0)]:
        p.tube(at, "x", 22, 30, "Brass", 6, bevel=3)
        p.tube((at[0], at[1], -18), "z", 19, 16, "Brass", 6, bevel=3)
    put(p)


def bench():
    tanks_bench()
    vents_bench()
    selector_bench()
    gascolator_bench()
    electric_bench()
    firewall_bench()
    engine_pump_bench()
    meter_bench()
    servo_bench()
    pipes_bench()
