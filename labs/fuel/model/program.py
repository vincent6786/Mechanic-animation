"""Scripted 28-second cutaway tour. Animation ratios are illustrative."""

from math import cos, sin, pi, radians, asin
from bisect import bisect_right

FPS = 24
DURATION = 28


def clip(v):
    return min(1, max(0, v))


def ease(t):
    return 0.5 - 0.5 * cos(pi * clip(t))


def sample(t):
    tank = -1 if t < 3 or t >= 26 else 1
    pump = 2 <= t < 6 or 25.5 <= t < 27
    throttle = 0.35 + 0.5 * ease((t - 8) / 3) - 0.5 * ease((t - 23) / 1.3)
    mixture = (
        1
        - 0.44 * ease((t - 12) / 2.6)
        + 0.44 * ease((t - 21) / 1.6)
        - ease((t - 23.5) / 1.5)
        + ease((t - 26) / 1.5)
    )
    return tank, pump, throttle, mixture


def mechanics(t, tank, pump, throttle, mixture):
    air = 0.19 + 0.81 * throttle
    flow = air * mixture if tank else 0
    angle = radians(82 * throttle + 4)
    theta = pi * t
    rod = asin(-81 * sin(theta) / 207)
    wrist = 275 - 81 * cos(theta) - 207 * cos(rod)
    intake = sin(theta) ** 2 if t % 4 < 1 else 0
    exhaust = sin(theta) ** 2 if t % 4 >= 3 else 0
    return dict(
        selector={"rz": pi if tank < 0 else 0 if tank else -pi / 2},
        boost={"scale": 1 if pump else 0.001},
        throttle={"ry": angle},
        idle={"ry": angle},
        mixture={"ry": (1 - mixture) * pi / 2},
        rod={"x": 122 - 60 * sin(angle), "z": 163 - 60 * cos(angle)},
        balance={"shift": -17 * flow},
        piston={"x": wrist - 61},
        crank={"ry": theta},
        conrod={"x": wrist, "ry": rod},
        intake={"shift": 35 * intake},
        exhaust={"shift": 35 * exhaust},
        intakeSpring={"shift": 35 * intake, "sx": 1 - 35 * intake / 89},
        exhaustSpring={"shift": 35 * exhaust, "sx": 1 - 35 * exhaust / 89},
    )


def marker(path, offset, t, tank, pump, throttle, mixture):
    key = path["kind"]
    air = 0.19 + 0.81 * throttle
    flow = air * mixture if tank else 0
    value = air if key == "air" else flow
    if (key == "left" and tank != -1) or (key == "right" and tank != 1):
        value = 0
    if "side" in path:
        value = flow if tank == path["side"] else 0  # a bench tank vent
    if key == "spray" and path["points"][0][1] < -8000:
        value = 0  # the bench drain is closed in the tour
    if key == "charge":
        value *= sin(pi * t) ** 2 if t % 4 < 1 else 0
    u = (t * (1 if key in ("air", "spray", "charge") else 0.5) + offset) % 1
    dist = path["lengths"]
    length = u * dist[-1]
    i = min(len(dist) - 2, bisect_right(dist, length) - 1)
    f = (length - dist[i]) / (dist[i + 1] - dist[i])
    point = [a + f * (b - a) for a, b in zip(path["points"][i], path["points"][i + 1])]
    # Larger markers keep the low-flow motion visible above the tube surface.
    gain = 1.64 if key in ("left", "right", "fuel", "out") else 1.16
    size = max(0.0001, min(1, u * 16, (1 - u) * 16) * value**0.32 * gain)
    return point, size
