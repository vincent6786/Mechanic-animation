"""One idealized four-stroke cycle every four seconds. Markers show routes only."""

from math import radians, pi, sin, cos, asin
from bisect import bisect_right
from motion import CYLINDERS, slider

FPS = 24
DURATION = 28


def ramp(x):
    return 0.5 - 0.5 * cos(pi * min(1, max(0, x)))


def sample(t):
    opening = ramp((t - 8) / 2.5)
    restriction = ramp((t - 4) / 1.5) - ramp((t - 25.7) / 0.6)
    throttle = 0.8 - 0.65 * ramp((t - 15) / 0.87) + 0.74 * ramp((t - 16.45) / 1.25)
    return opening, restriction, throttle


def delivery(alt, block, throttle):
    normal = (1 - block) * (1 - 0.38 * alt)
    bay = alt * (1 - 0.62 * (1 - block))
    return normal, bay, min(1, normal + bay) * (0.2 + 0.8 * throttle)


def mechanics(t, alt, block, throttle):
    theta = t * pi
    valve = (2 * alt - 1) * pi / 12
    handle = asin(138 * sin(valve) / 72)
    wrist = 275 - 81 * cos(theta) - 207 * cos(asin(-81 * sin(theta) / 207))
    stroke = (t + 2) % 4
    v = sin(theta) ** 2
    m = dict(
        sleeve=dict(rx=-valve),
        lever=dict(ry=handle),
        wire=dict(z=138 * sin(valve)),
        control=dict(x=180 + 72 * sin(handle)),
        clog=dict(scale=max(0.0001, block)),
        throttle=dict(ry=radians(6 + 80 * throttle)),
        crank=dict(ry=theta),
        cam=dict(ry=theta / 2),
        idlerL=dict(ry=-theta / 2),
        idlerR=dict(ry=-theta / 2),
        throw=dict(ry=theta),
        conrod=dict(x=wrist, ry=asin(-81 * sin(theta) / 207)),
        slug=dict(x=wrist - 61),
    )
    for key, lift in [("intake", v if stroke < 1 else 0), ("exhaust", v if stroke >= 3 else 0)]:
        m[key] = dict(shift=35 * lift)
        m[key + "Spring"] = dict(shift=35 * lift, sx=1 - 35 * lift / 89)
    for n, s, y, fire in CYLINDERS:
        x, z, w, phi = slider(t * 180, s, fire)
        m["rod" + str(n)] = dict(x=x, z=z, ry=phi)
        m["piston" + str(n)] = dict(x=w)
    return m


def marker(path, offset, t, alt, block, throttle):
    normal, bay, flow = delivery(alt, block, throttle)
    key = path["kind"]
    stroke = (t + 2) % 4
    strength = {
        "outside": normal,
        "bay": bay,
        "main": flow,
        "charge": flow * (sin(t * pi) ** 2 if stroke < 1 else 0),
        "fuel": flow,
        "exhaust": flow * (sin(t * pi) ** 2 if stroke >= 3 else 0),
    }.get(key, flow)
    if key.startswith("runner"):
        age = (t + 2 - [1, 3, 2, 4].index(int(key[-1]))) % 4
        strength = flow * (sin(pi * age) ** 2 if age < 1 else 0)
    u = (t / path["period"] + offset) % 1
    dist = path["lengths"]
    length = dist[-1] * u
    i = min(len(dist) - 2, bisect_right(dist, length) - 1)
    f = (length - dist[i]) / (dist[i + 1] - dist[i])
    point = [x + f * (y - x) for x, y in zip(path["points"][i], path["points"][i + 1])]
    if path.get("throat"):
        x = point[0] - 392
        angle = radians(6 + 80 * throttle)
        tip = path["throat"] * 68 * sin(angle)
        high = max(32, 35 + 34 * cos(angle))
        point[2] = path["throat"] * (31 + (high - 31) * max(0, 1 - ((x - tip) / 90) ** 2))
    return point, max(0.0001, min(1, u * 14, (1 - u) * 14) * strength**0.5)
