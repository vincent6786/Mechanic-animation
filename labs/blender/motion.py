"""Slider-crank and idealized four-stroke cam motion, in mm and crank degrees."""

from math import sin, cos, radians, asin, sqrt, atan2, pi, hypot

BORE = 5.125 * 25.4
STROKE = 4.375 * 25.4
R = STROKE / 2
L = 193.0  # illustrative rod center spacing
CROWN = 51
DECK = L + R + CROWN + STROKE / (8.5 - 1)
CAM = 114.0  # the tachometer drive on the camshaft end is at this height in Figure 2-1
LIFT = 11
PERIOD = 240  # 8 seconds at 30 fps
# number, side from pilot, axial offset, power stroke starts at
# Measured in Lycoming 60297-36 Figure 2-1: 182 mm between the cylinders of one bank, the left bank
# sits 61 mm behind the right one. y = 0 is 338 mm behind the front face of the crankshaft.
CYLINDERS = ((1, 1, 92, 0), (2, -1, 31, 360), (3, 1, -90, 180), (4, -1, -151, 540))
# Axial offsets are for the right-hand cylinders (+y is forward). The left-hand heads are the same
# casting turned round, so multiply by the side: intake aft on 1 and 3, forward on 2 and 4.
# The two intake valves of a pair of opposite cylinders end up in one plane and share one cam lobe.
OFF = 31
PORT = 46  # the ports in the lower side of the head stand further apart than the valves
VALVES = (("Intake", -OFF, 360), ("Exhaust", OFF, 180))
ARM = 64  # valve to pushrod end of a rocker. The pushrods slope down from the cam to the heads.
MIDDLE = -29.5  # centre main bearing, between cylinders 2 and 3

# Timing gears at the rear, seen in (x, z). The crankshaft gear turns two idler gears at half speed. The
# left one turns the camshaft and the left magneto, the right one the right magneto (Lycoming parts
# catalog, Figure 7). With the cam, the magnetos and these ratios in place, only one gear size fits.
G = 20.0  # pitch radius of the crankshaft gear and of the magneto gears, the others have 2 G
TEETH = 16
MAGNETO = (92, 14)
# name: centre, pitch radius, turns of the gear for one turn of the crankshaft, driven by
GEARS = {
    "crank": ((0, 0), G, 1, None),
    "idlerL": ((-40.3, 44.6), 2 * G, -0.5, "crank"),
    "idlerR": ((51.7, -30.6), 2 * G, -0.5, "crank"),
    "cam": ((0, CAM), 2 * G, 0.5, "idlerL"),
    "magnetoL": ((-MAGNETO[0], MAGNETO[1]), G, 1, "idlerL"),
    "magnetoR": (MAGNETO, G, 1, "idlerR"),
}


def phase(name):
    """Turn a gear so that its teeth stand in the gaps of the gear that drives it. From z towards x."""
    (x, z), r, _, source = GEARS[name]
    if not source:
        return 0
    (a, b), q, _, _ = GEARS[source]
    assert abs(hypot(x - a, z - b) - r - q) < 0.6, name
    line = atan2(x - a, z - b)
    pitch = 2 * pi * G / TEETH  # along the pitch circle
    offset = ((phase(source) - line) * q) % pitch
    return line + pi - offset / r + pitch / r / 2


def slider(theta, side, fire):
    a = radians(theta - fire)
    z = -side * R * sin(a)
    pin = side * R * cos(a)
    wrist = pin + side * sqrt(L * L - z * z)
    return pin, z, wrist, asin(side * z / L)


def lift(theta, fire, start):
    d = (theta - fire - start) % 720
    return LIFT * sin(radians(d)) ** 2 if d < 180 else 0.0


def check():
    for i in range(720):
        phases = []
        for num, side, cy, fire in CYLINDERS:
            x, z, w, phi = slider(i, side, fire)
            assert abs((x - w) ** 2 + z**2 - L**2) < 1e-7
            assert abs(x + side * L * cos(phi) - w) < 1e-8 and abs(z - side * L * sin(phi)) < 1e-8
            assert abs(w) <= L + R + 1e-6 and abs(w) >= L - R - 1e-6
            assert not (lift(i, fire, 180) and lift(i, fire, 360))
            phases.append(((i - fire) % 720) // 180)
        assert sorted(phases) == [0, 1, 2, 3]
    print("Kinematics: all 720 crank degrees passed.")


if __name__ == "__main__":
    check()
