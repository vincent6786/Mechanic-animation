"""Normalized teaching motions. No dimensioned performance or pressure model."""

from math import pi, sin, cos

FPS = 24
DURATION = 28


def rise(x):
    return 0.5 - 0.5 * cos(pi * max(0, min(1, x)))


def inputs(t):
    def pulse(start, end, length=0.65):
        return rise((t - start) / length) - rise((t - end) / length)

    left = (
        0.92 * pulse(0.5, 2.5)
        + 0.85 * pulse(4.5, 6.7)
        + pulse(8.1, 10.45, 0.96)
        + 0.88 * pulse(12.2, 14.0)
        + 0.70 * pulse(16.6, 18.2)
    )
    right = 0.86 * pulse(2.98, 4.0, 0.45) + 0.90 * pulse(14.3, 15.8) + 0.70 * pulse(16.6, 18.2)
    lock = pulse(19.35, 25.6, 0.68)
    pedal = 0.54 * pulse(20.6, 21.45, 0.44) + 0.91 * pulse(22.25, 23.1, 0.44)
    held = (0.54 * rise((t - 20.6) / 0.44) + 0.37 * rise((t - 22.25) / 0.44)) * rise((26.28 - t) / 0.68)
    return (
        left + pedal,
        right + pedal,
        lock,
        float(2.95 <= t < 4.46),
        left + max(pedal, held),
        right + max(pedal, held),
    )


def speed(p):
    return 2.7 * max(0, 1 - 1.05 * p)


def generate():
    data = []
    a = b = 0
    for i in range(FPS * DURATION + 1):
        t = i / FPS
        s = inputs(t)
        if i:
            a -= speed(s[4]) * rise((19 - t) / 2) / FPS
            b -= speed(s[5]) * rise((19 - t) / 2) / FPS
        data.append([*s, a, b])
    return data


def mechanics(s):
    l, r, lock, co, L, R, a, b = s
    pedal = l * (1 - co)
    m = {
        "handle": dict(ry=0.98 * lock),
        "wire": dict(shift=27 * sin(0.98 * lock), z=27 * (cos(0.98 * lock) - 1)),
        "arm": dict(ry=0.98 * lock),
        "gate": dict(shift=39 * lock),
        "toe": dict(ry=0.35 * pedal),
        "ram": dict(shift=112 * sin(0.35 * pedal)),
        "spring": dict(sx=1 - 112 * sin(0.35 * pedal) / 125, shift=112 * sin(0.35 * pedal)),
        "fluid": dict(sx=1 - 112 * sin(0.35 * pedal) / 125, shift=112 * sin(0.35 * pedal)),
        "turn": dict(rz=0.27 * (L - R)),
        "caster": dict(rz=0.42 * (L - R)),
    }
    for side, v, p, w in [("L", l, L, a), ("R", r, R, b)]:
        travel = min(1, p * 2.4)
        for seat, k in [("pilot", 1 - co), ("copilot", co)]:
            m[seat + side] = dict(rx=-0.44 * v * k)
        m["rim" + side] = dict(rx=w)
        m["disc" + side] = dict(rx=w)
        m["pad" + side] = dict(shift=17 * travel)
        m["bridge" + side] = dict(shift=-17 * travel)
        m["chamber" + side] = dict(shift=-17 * travel, sx=1 + 34 * travel / 48)
        for label, f in [("link", co * v), ("in", v), ("out", p)]:
            m[label + side] = dict(scale=0.0001 + 0.9999 * f)
    return m
