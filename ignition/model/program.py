"""The master clock advances one four-stroke cycle every two seconds."""

from math import pi, cos, sin, radians

FPS = 24
DURATION = 28
ORDER = [1, 3, 2, 4]


def setting(t):
    return "L" if 10 <= t < 14 else "R" if 17 <= t < 21 else "BOTH"


def pose(kind, side, index, t):
    key = setting(t)
    active = key == "BOTH" or key == side
    if kind == "rotor":
        return "y", -2 * pi * t
    if kind == "dist":
        return "y", pi * t
    if kind == "points":
        return "y", -0.086 * max(0, cos(4 * pi * t))
    if kind == "key":
        return "y", radians({"L": 0, "R": -58, "BOTH": 58}[key])
    if kind == "contact":
        return "y", (1 if side == "R" else -1) * (0.49 if active else 0)
    if kind == "enabled":
        show = active
    if kind == "grounded":
        show = not active
    if kind in ("flash", "post"):
        show = ((key != "R") if kind == "post" else active) and 0 <= (
            t - 0.5 * ORDER.index(index)
        ) % 2 < 0.16
    if kind == "arc":
        show = active and t % 2 < 0.18
    if kind in ("wave", "far"):
        age = t % 2
        show = (
            active
            and (kind == "wave" or key != "BOTH")
            and 0.04 + index * 0.054 <= age < 0.18 + index * 0.054
        )
    return "scale", 1 if show else 0.0001
