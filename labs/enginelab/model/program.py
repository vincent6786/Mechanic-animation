"""Illustrative slowed timeline. Running spark reference only."""

from math import radians, asin
from motion import slider, lift
from mathutils import Vector

FPS = 24
DURATION = 32
RELEASE = 9.25  # key returns from START to BOTH; only then does the pinion withdraw


def sat(x):
    return min(1, max(0, x))


def sample(t):
    b = min(2, max(0, int((t - 17) // 5)))
    a = -75 + 36 * (t - 17 - 5 * b)
    theta = 120 * min(3, max(0, t - 6)) + 125.625 * min(8, max(0, t - 9)) if t < 17 else 1440 + a
    return dict(
        theta=theta,
        angle=a if t >= 17 else -75,
        mode=b if t >= 17 else -1,
        mesh=sat((t - 4) / 1.6) - sat((t - RELEASE) / 0.72),
        key=2.35 <= t < RELEASE,
        relay=2.85 <= t < RELEASE,
        motor=6 <= t < RELEASE,
        spin=120 * min(3, max(0, t - 6)),
    )


def generate():
    return [sample(i / FPS) for i in range(FPS * DURATION + 1)]


def states(s):
    return {
        i: (slider(s["theta"], d, f), lift(s["theta"], f, 180), lift(s["theta"], f, 360))
        for i, d, f in [(1, 1, 0), (2, -1, 360), (3, 1, 180), (4, -1, 540)]
    }


def path(p, u):
    points = [Vector(p[i : i + 3]) for i in range(0, len(p), 3)]
    pts = [2 * points[0] - points[1]] + points + [2 * points[-1] - points[-2]]
    v = u * (len(points) - 1)
    i = int(v)
    a, b, c, d = pts[i : i + 4]
    v -= i
    return (
        2 * b + (c - a) * v + (2 * a - 5 * b + 4 * c - d) * v * v + (-a + 3 * b - 3 * c + d) * v**3
    ) * 0.5


def transform(o, t, q, lookup):
    k = o["drive"]
    i = o.get("index", 0)
    a = q["angle"]
    b = q["mode"]
    r = radians(q["theta"])
    if k in ("crank", "flange", "cam"):
        return dict(ry=-r / 2 if k == "cam" else r)
    if k in ("rod", "piston", "valve", "pushrod", "spring", "rocker"):
        (x, z, w, phi), e, h = lookup[o["cylinder"]]
        v = h if o["start"] == 360 else e
        d = o["side"]
        return {
            "rod": dict(x=x, z=z, ry=phi),
            "piston": dict(x=w),
            "valve": dict(x=-d * v),
            "pushrod": dict(x=d * v),
            "spring": dict(sx=1 - v / 41),
            "rocker": dict(ry=d * asin(2 * v / 121)),
        }[k]
    if k == "pinion":
        return dict(y=248 + q["mesh"] * 28, ry=-12 * radians(q["spin"]))
    if k == "rotor":
        return dict(
            ry=-12 * radians(q["spin"] + 120 * sat(t - 9) * 0.75 if t < 9.75 else q["spin"] + 67.5)
        )
    if k == "fork":
        return dict(y=237 + q["mesh"] * 28)
    if k == "contact":
        return dict(z=16 if q["relay"] else 36)
    if k == "key":
        return dict(ry=radians(-60 if q["key"] else -30 if t >= 9.25 else 60))
    if k == "flow":
        x, y, z = path(list(o["path"]), (0.48 * t + o["offset"]) % 1)
        return dict(
            x=x,
            y=y,
            z=z,
            scale=1 if [q["relay"], q["relay"], q["key"], q["key"], q["motor"]][i] else 0.00001,
        )
    draw = {
        "wave": a >= -25 + 4 * i and a < 89,
        "early": (b == 2 and a >= -55 + 4 * i or b == 1 and a >= 6 + 1.3 * i) and a < 82,
        "spot": b == 2 and a < 30 or b == 1 and 6 <= a < 23,
        "arc": -25 <= a < -16,
        "enabled": -25 <= a < -16,
    }
    if k == "shock":
        return dict(scale=(0.08 + ((a - 6 + i * 7) % 21) / 21) if b == 1 and 6 <= a < 39 else 0.00001)
    return dict(scale=1 if draw[k] else 0.00001)
