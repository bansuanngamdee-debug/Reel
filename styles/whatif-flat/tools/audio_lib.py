"""Self-contained procedural SFX and mixing helpers (48 kHz numpy/scipy) for whatif-flat."""
import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, sosfilt

SR = 48000
_rng = np.random.default_rng(7)


def t_(d):
    return np.arange(int(round(d * SR))) / SR


def env_exp(d, tau):
    return np.exp(-t_(d) / tau)


def bp(x, lo, hi, o=2):
    return sosfilt(butter(o, [lo, hi], "band", fs=SR, output="sos"), x)


def lp(x, f, o=2):
    return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)


def hp(x, f, o=2):
    return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)


def noise(d):
    return _rng.standard_normal(int(round(d * SR)))


def norm(x, p=1.0):
    m = np.abs(x).max()
    return x * (p / m) if m > 0 else x


def brown(d):
    w = np.cumsum(noise(d))
    w -= np.linspace(w[0], w[-1], len(w))
    return norm(hp(w, 20))


def click(pitch=1.0, v=1.0):
    d = 0.06
    tt = t_(d)
    tr = hp(noise(d), 2500) * env_exp(d, 0.0015)
    res = sum(
        a * np.sin(2 * np.pi * f * pitch * tt + _rng.random() * 6) * env_exp(d, tau)
        for f, a, tau in [(2900, 0.6, 0.012), (4600, 0.4, 0.008), (1500, 0.35, 0.018)]
    )
    body = np.sin(2 * np.pi * 190 * pitch * tt) * env_exp(d, 0.01) * 0.5
    return norm(tr * 0.8 + res + body) * v


def pop(v=1.0):
    d = 0.18
    tt = t_(d)
    f = 500 + 1400 * tt / d
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, 0.05)) * v


def whoosh(d=0.35, v=1.0):
    n = noise(d)
    tt = t_(d)
    out = np.zeros_like(n)
    for i in range(0, len(n), 480):
        hi = min(len(n), i + 480)
        f = 600 + 2600 * np.sin(np.pi * i / len(n))
        seg = bp(n[max(0, i - 2000):hi], f * 0.7, f * 1.3)[-(hi - i):]
        out[i:hi] = seg
    return norm(out * np.sin(np.pi * tt / d) ** 2) * v


def thump(v=1.0, f=70):
    d = 0.35
    tt = t_(d)
    return norm(np.sin(2 * np.pi * f * tt * (1 - 0.3 * tt)) * env_exp(d, 0.07) + lp(noise(d), 300) * env_exp(d, 0.02) * 0.5) * v


def ding(v=1.0):
    d = 1.6
    tt = t_(d)
    x = sum(
        a * np.sin(2 * np.pi * f * tt) * env_exp(d, tau)
        for f, a, tau in [(1318, 1, 0.6), (2637, 0.5, 0.35), (3951, 0.3, 0.2), (1976, 0.25, 0.5), (5274, 0.15, 0.1)]
    )
    return norm(x) * v


def heartbeat(v=1.0):
    base = thump(1, 55)
    return (base + np.pad(thump(0.7, 50), (int(0.22 * SR), 0))[:len(base)]) * v


def growl(d=0.9, v=1.0):
    tt = t_(d)
    x = bp(lp(brown(d), 600), 70, 500) * (1 + 0.6 * np.sin(2 * np.pi * 17 * tt))
    return norm(x) * (np.sin(np.pi * tt / d) ** 1.5) * v


def riser(d=0.7, v=1.0):
    tt = t_(d)
    f = 200 + 1600 * (tt / d) ** 2
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 + bp(noise(d), 1500, 6000) * 0.6
    return norm(x) * ((tt / d) ** 2) * v


def wind(d=2.0, v=1.0):
    d = max(0.1, d)
    tt = t_(d)
    return norm(lp(brown(d), 450)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.3 * tt)) * np.minimum(1, tt / 0.8) * v


def limit(x, ceil=0.9, look=0.005):
    n = int(look * SR)
    pk = np.abs(x)
    m = maximum_filter1d(pk, size=2 * n + 1)
    g = np.minimum(1, ceil / np.maximum(m, 1e-9))
    g = uniform_filter1d(g, size=n)
    return x * g


def add(buf, x, at, gain=1.0, pan=0.0):
    s = int(at * SR)
    if s >= len(buf) or s + len(x) <= 0:
        return
    if s < 0:
        x = x[-s:]
        s = 0
    e = min(len(buf), s + len(x))
    l = np.cos((pan + 1) * np.pi / 4)
    r = np.sin((pan + 1) * np.pi / 4)
    buf[s:e, 0] += x[:e - s] * gain * l * 1.414
    buf[s:e, 1] += x[:e - s] * gain * r * 1.414
