"""Slider-crank and idealized four-stroke cam motion, in mm and crank degrees."""

from math import sin, cos, radians, asin, sqrt

BORE = 5.125 * 25.4
STROKE = 4.375 * 25.4
R = STROKE / 2
L = 193.0  # illustrative rod center spacing
CROWN = 51
DECK = L + R + CROWN + STROKE / (8.5 - 1)
CAM = 121.0
LIFT = 11
PERIOD = 240  # 8 seconds at 30 fps
# number, side from pilot, axial offset, power stroke starts at
CYLINDERS = ((1, 1, 151, 0), (2, -1, 61, 360), (3, 1, -61, 180), (4, -1, -151, 540))
# Axial offsets are for the right-hand cylinders (+y is forward). The left-hand heads are the same
# casting turned round, so multiply by the side: intake aft on 1 and 3, forward on 2 and 4.
VALVES = (("Intake", -34, 360), ("Exhaust", 34, 180))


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
