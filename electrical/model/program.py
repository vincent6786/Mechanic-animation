"""Illustrative powered states. The sequence is not a checklist or endurance clock."""

from math import pi

FPS = 24
DURATION = 32


def inputs(t):
    # source 0 = engine stopped, 1 = generating, 2 = alternator failed, 3 = battery also depleted
    src = 0 if t < 3 else 1 if t < 10 else 2 if t < 25 else 3
    return src, int(t >= 5), int(t >= 16), int(t >= 29)


def states(s):
    src, av, iso, emg = s
    ess = src != 3
    main = ess and not iso
    return dict(
        bat=ess,
        alt=src == 1,
        tie=main,
        ess=ess,
        main=main,
        av=main and av,
        composite=ess and not main,
        normal=main,
        alarm=src == 2,
        emer=emg,
        standby=ess or emg,
        feed=ess and not emg,
        isolated=iso,
        altFeed=src == 1,
        shipFeed=ess and src != 1,
    )


def generate():
    return [inputs(i / FPS) for i in range(FPS * DURATION + 1)]


def transform(o, t, s, q):
    k = o["drive"]
    if k == "rotor":
        return dict(ry=4.8 * max(0, t - 3))
    if k == "tieSwitch":
        return dict(ry=-0.93 * s[2])
    if k == "avSwitch":
        return dict(ry=-0.93 * (1 - s[1]))
    if k == "emSwitch":
        return dict(ry=-0.93 * (1 - s[3]))
    if k == "dot":
        key = o["route"]
        sign = -1 if s[0] == 1 and key in ("bat", "tie") else 1
        u = (sign * t * o["rate"] + o["offset"]) % 1
        return dict(
            shift=u * o["dx"],
            z=o["base"][2] * 1000 + u * o["dz"],
            scale=max(0.0001, min(1, u * 10, (1 - u) * 10) * q[key]),
        )
    return dict(scale=1 if q[k] else 0.0001)
