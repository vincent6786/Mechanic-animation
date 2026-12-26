"""Slow illustrative response. Dimensions in mm. Angles read at 75% of blade radius."""

from math import sin, cos, pi, radians, asin

FPS = 24
DURATION = 20
# Conventions: X forward toward propeller nose, Z vertical, negative Y toward the viewer.
GX = -336
HX = 193
R = 67
PIN_MID = 20.25
VALVE = -96
LIFT = 60 * sin(radians(15))
# RPM lever. It turns on a shaft beside the spring axis and presses on the spring seat with a roller.
CRUISE = 2400
PIVOT = (GX - 55, 0, 286)
ARM = 55  # mm from the shaft to the roller
SEAT = 0.036  # mm of seat travel per RPM
# Each marker crosses the metering port and the shared hollow-shaft path.
TRUNK = [
    (GX, -41, VALVE),
    (-207, -41, VALVE),
    (-162, -41, VALVE),
    (-145, -41, -89),
    (-139, -41, -72),
    (-139, -41, -31),
    (-133, -41, -9),
    (-111, -41, 0),
    (80, -41, 0),
    (334, -41, 0),
    (355, -41, 0),
]
BYPASS = [
    (-455, -70, -168),
    (-405, -70, -168),
    (-400, -70, -175),
    (-400, -70, -253),
    (-408, -70, -263),
    (-420, -70, -269),
    (-462, -70, -269),
]
SUPPLY = [
    (-464, -41, -168),
    (-398, -41, -168),
    (-358, -41, -168),
    (-342, -41, -163),
    (GX, -41, -147),
] + TRUNK
RETURN = TRUNK[::-1] + [
    (GX, -41, -63),
    (-343, -41, -48),
    (-361, -41, -43),
    (-497, -41, -43),
    (-534, -41, -43),
    (-549, -41, -50),
    (-555, -41, -67),
    (-555, -41, -266),
    (-548, -41, -284),
    (-530, -41, -291),
    (-476, -41, -291),
]


def clamp(x):
    return max(0, min(1, x))


def program(t):
    def phase(start, length):
        u = clamp((t - start) / length)
        return u - sin(2 * pi * u) / (2 * pi), sin(pi * u) ** 2, u * u * (3 - 2 * u)

    a, f, _ = phase(2, 4)
    b, g, _ = phase(8, 4)
    c, h, k = phase(14, 3)
    d, j, l = phase(17, 3)
    pitch = 18 + 6 * (a - b) - 5 * (c - d)
    error = f - g - h + j
    target = CRUISE + 300 * (k - l) + 90 * (h - j)
    measured = target + 180 * error
    return pitch, error, target, measured


def preload(target):
    """How far the lever pushes the spring seat down, in mm."""
    return (target - CRUISE) * SEAT


def lever(target):
    return asin(preload(target) / ARM)


def travel(pitch):
    return R * sin(radians(pitch - PIN_MID))


def path_info(points):
    segs = []
    L = 0
    for a, b in zip(points, points[1:]):
        d = tuple(v - u for u, v in zip(a, b))
        length = sum(x * x for x in d) ** 0.5
        segs.append((L, a, tuple(v / length for v in d), length))
        L += length
    return L, segs


def position(track, u):
    length, segs = track
    dist = u * length
    for start, a, n, l in segs:
        if dist <= start + l:
            break
    return tuple(v + (dist - start) * x for v, x in zip(a, n)), n
