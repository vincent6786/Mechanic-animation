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
        pfd=ess,
        gia1=ess,
        mfd=main,
        gia2=main and av,
        gma=main and av,
        ext=False,
        cb_pfd=0,
        cb_gia1=0,
        cb_mfd=0,
        cb_gia2=0,
        cb_gma=0,
        bat=ess,
        alt=src == 1,
        tie=main,
        ess=ess,
        main=main,
        av=main and av,
        composite=ess and not main,
        alarm=src == 2,
        emer=emg,
        standby=ess or emg,
        feed=ess and not emg,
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
    if k == "engineRotor":
        return dict(ry=4.8 * max(0, t - 3) * 45 / 57)
    if k.startswith("cb_"):
        return dict(z=o["base"][2] * 1000)
    return dict(scale=1 if q[k] else 0.0001)
