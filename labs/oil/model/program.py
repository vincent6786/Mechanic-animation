"""Synchronized presentation clock. The control values are illustrative, not flow ratios."""

from math import pi, cos
from bisect import bisect_right
from motion import slider, CYLINDERS

FPS = 24
DURATION = 28


def ramp(x):
    return 0.5 - 0.5 * cos(pi * min(1, max(0, x)))


def sample(t):
    return (
        ramp((t - 9.4) / 3.2),
        1 - 0.83 * ramp((t - 16.25) / 0.9) + 0.83 * ramp((t - 18.7) / 1.2),
        False,
    )


def mechanics(t, w, a, block):
    spin = pi * t
    extension = 68 * w * (0.24 if block else 1)
    m = dict(
        left=dict(ry=spin),
        right=dict(ry=-spin),
        crank=dict(ry=spin),
        cam=dict(ry=spin / 2),
        idlerL=dict(ry=-spin / 2),
        idlerR=dict(ry=-spin / 2),
        cone=dict(shift=-extension),
        spring=dict(sx=1 + extension / 95),
    )
    for n, s, y, fire in CYLINDERS:
        x, z, wrist, angle = slider(180 * t, s, fire)
        m["rod" + str(n)] = dict(ry=angle, x=x, z=z)
        m["piston" + str(n)] = dict(x=wrist)
    return m


def marker(path, offset, t, w, a, block):
    key = path["kind"]
    strength = (
        (0 if block else 0.2 + 0.8 * w)
        if key == "core"
        else (1 if block else 1 - w)
        if key == "short"
        else a
        if key == "air"
        else 1
    )
    u = (t / path["period"] + offset) % 1
    dist = path["lengths"]
    length = dist[-1] * u
    i = min(len(dist) - 2, bisect_right(dist, length) - 1)
    f = (length - dist[i]) / (dist[i + 1] - dist[i])
    point = [x + f * (y - x) for x, y in zip(path["points"][i], path["points"][i + 1])]
    return point, max(0.0001, min(1, u * 14, (1 - u) * 14) * strength**0.6)
