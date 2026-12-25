"""Custom score and SFX for example-whatif-zombie (ported from APROChanel/whatif-flat demo/mix.py)."""
import numpy as np


def build_tracks(dur, ev_list, lib):
    SR = lib.SR
    t_ = lib.t_
    env_exp = lib.env_exp
    bp = lib.bp
    lp = lib.lp
    hp = lib.hp
    noise = lib.noise
    norm = lib.norm
    brown = lib.brown
    click = lib.click
    whoosh = lib.whoosh
    pop = lib.pop
    thump = lib.thump
    heartbeat = lib.heartbeat
    add = lib.add

    N = int(round(dur * SR))
    mus = np.zeros((N, 2), dtype=np.float32)
    fx = np.zeros((N, 2), dtype=np.float32)
    hz = lambda m: 440.0 * 2.0 ** ((m - 69) / 12.0)
    BEAT = 0.6  # 100 bpm

    def saw_pad(freqs, d, att=0.6, cut=900):
        tt = t_(d)
        x = np.zeros_like(tt)
        for f in freqs:
            for det in (-0.004, 0.004):
                for k in range(1, 7):
                    x += np.sin(2 * np.pi * f * (1 + det) * k * tt) / k
        x = lp(x, cut)
        e = np.minimum(1, tt / att) * np.minimum(1, (d - tt) / 0.4)
        return norm(x) * e

    CH = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]]
    ROOT = [33, 29, 26, 28]
    for b in range(7):
        t0 = b * 2.4
        if t0 >= 16.15:
            break
        d = min(2.5, 16.15 - t0)
        add(mus, saw_pad([hz(m) for m in CH[b % 4]], d, att=0.3), t0, 0.16)

    t = 0.0
    while t < 16.15:
        i = int(t // 2.4) % 4
        d = 0.28
        tt = t_(d)
        x = np.tanh(2.2 * np.sin(2 * np.pi * hz(ROOT[i] + 12) * tt)) * env_exp(d, 0.12)
        g = 0.2 if t < 4 else 0.32
        add(mus, x, t, g * (1.25 if int(round(t / 0.3)) % 2 == 0 else 0.8))
        t += 0.3

    t = 4.0
    while t < 16.15:
        h = hp(noise(0.05), 7000) * env_exp(0.05, 0.012)
        add(mus, h, t, 0.08 if int(round(t / 0.15)) % 2 else 0.14, pan=0.3)
        t += 0.15

    t = 8.2
    while t < 12.2:
        add(mus, thump(1, 60), t, 0.5)
        t += BEAT

    if dur > 16.6:
        add(mus, saw_pad([hz(57), hz(64), hz(71), hz(72)], dur - 16.6, att=1.2, cut=700), 16.6, 0.2)

    for e in ev_list:
        k, at = e["type"], float(e["t"])
        if k == "pop":
            add(fx, pop(), at, 0.35)
        elif k == "thump":
            add(fx, thump(1, 85), at, 0.7)
            add(fx, pop(), at, 0.2)
        elif k == "tick":
            add(fx, click(1.3), at, 0.4, pan=0.2)
        elif k == "whoosh":
            add(fx, whoosh(0.4), max(0.0, at - 0.2), 0.45)
        elif k == "growl":
            add(fx, lib.growl(), at, 0.55, pan=0.4)
        elif k == "heart":
            add(fx, heartbeat(), at, 0.45)
        elif k == "stinger":
            g = float(e.get("v", 1.0))
            add(fx, thump(1, 45), at, 0.9 * g)
            add(fx, lp(noise(0.6), 900) * env_exp(0.6, 0.12), at, 0.5 * g)
            add(fx, whoosh(0.25), max(0.0, at - 0.12), 0.3 * g)
        elif k == "riser":
            add(fx, lib.riser(float(e.get("d", 0.7))), at, 0.35)
        elif k == "wind":
            add(fx, lib.wind(max(0.2, dur - at)), at, 0.18)

    # Real silence before the mountain takeaway
    if N > int(16.6 * SR):
        s0, s1 = int(16.15 * SR), int(16.6 * SR)
        mus[s0:s1] = 0
        fx[s0:s1] = 0
        mus[s0 - 480:s0] *= np.linspace(1, 0, 480)[:, None]
        fx[s0 - 480:s0] *= np.linspace(1, 0, 480)[:, None]

    return mus, fx
