# audio_lib.py - own synthesized SFX (a DISTINCT sound per graphic type) + own music bed. No sample files, nothing third-party.
# Used by tools/audio.py. Cue names come from the engine (window.CUES): labels 'pop', cards/tags 'card', counters 'roll' + 'ding',
# zoom 'whoosh' (rev=1 for the way out) and the episode's own ('tok', 'putt', 'squish', 'swish', 'zip', 'ticks', 'thump', 'gulp',
# 'rumble', 'clunk', 'factory', 'blip'). Add a new graphic type = add a s_<name> function + an entry in PALETTE.
# cfg (project.json "sfx"):   {"seed": 42, "pitch": 1.0}          pitch scales every tonal SFX (new_episode.sh randomizes it)
# cfg (project.json "music"): {"bpm": 104, "chords": [[root, [n1, n2, n3, n4]], ...] (MIDI), "pattern": [8 indexes 0-3],
#                              "inst": "marimba" | "pluck" | "bell", "sparkle": 84, "seed": 42}
import numpy as np
from scipy.signal import butter, sosfilt
SR = 44100
class Synth:
    def __init__(s, seed=42, pitch=1.0): s.rng = np.random.default_rng(seed); s.P = pitch
    # ---------- helpers ----------
    def T(s, d): return np.arange(int(d * SR)) / SR
    def env(s, n, a=0.003, r=None, d=None):
        t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4))
        if d is not None: e *= np.exp(-t / d)
        if r: e *= np.clip((n / SR - t) / r, 0, 1)
        return e
    def bp(s, x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
    def lp(s, x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
    def hp(s, x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
    def noise(s, d): return s.rng.standard_normal(int(d * SR))
    def nrm(s, x): m = np.max(np.abs(x)) + 1e-9; return x / m
    def sweep_bp(s, x, f0, f1, q=0.35, blk=512):
        y = np.zeros_like(x); n = len(x)
        for i in range(0, n, blk):
            k = i / max(1, n - 1); f = f0 * (f1 / f0) ** k; lo, hi = f * (1 - q), min(SR / 2 - 100, f * (1 + q))
            seg = x[max(0, i - 2048):i + blk]; y[i:i + blk] = s.bp(seg, lo, hi)[-len(x[i:i + blk]):]
        return y
    def glide(s, f0, f1, d, ph=0):
        t = s.T(d); f = f0 * (f1 / f0) ** (t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR + ph)
    # ---------- SFX palette ----------
    def s_pop(s, i, c):      # callout label: soft pluck
        f = [660, 740, 830, 700, 880][i % 5] * s.P; d = .22; t = s.T(d)
        x = (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / .03)) * s.env(len(t), .002, d=.06)
        x += .25 * s.hp(s.noise(d), 3000) * s.env(len(t), .001, d=.006); return s.nrm(x) * .55
    def s_card(s, i, c):     # number card / tag landing: papery flick
        d = .16; x = s.sweep_bp(s.noise(d), 900, 3800, .5) * s.env(int(d * SR), .01, d=.05); return s.nrm(x) * .45
    def s_roll(s, i, c):     # counter: ticky roll, accelerating then settling
        dur = c.get('dur', .5); x = np.zeros(int((dur + .1) * SR)); t = 0
        while t < dur:
            u = t / dur; gap = .028 + .07 * u ** 2.2; n = int(.018 * SR); tt = np.arange(n) / SR
            f = (2400 + 500 * s.rng.random()) * s.P; cc = np.sin(2 * np.pi * f * tt) * np.exp(-tt / .004); k = int(t * SR); x[k:k + n] += cc * (.7 + .3 * s.rng.random()); t += gap
        return s.nrm(s.hp(x, 800)) * .32
    def s_ding(s, i, c):     # counter done: small bell
        d = 1.1; t = s.T(d); f = (1568 if i % 2 == 0 else 1760) * s.P
        x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / (.45 / m)) for m, a in [(1, 1), (2.76, .35), (5.4, .15)]); x *= s.env(len(t), .002); return s.nrm(x) * .42
    def s_tok(s, i, c):      # crate stacking: wood tok
        d = .14; t = s.T(d); f = (520 + 60 * (i % 4)) * s.P
        x = np.sin(2 * np.pi * f * t) * np.exp(-t / .025) + .6 * s.bp(s.noise(d), 1200, 2600) * np.exp(-t / .012); return s.nrm(x) * .6
    def s_putt(s, i, c):     # tiny van engine putt (subtle)
        dur = c.get('dur', .5); t = s.T(dur); pulse = (np.sin(2 * np.pi * 21 * t) > .55).astype(float); x = s.lp(pulse * (.6 + .4 * s.noise(dur)), 380) + .4 * s.lp(s.noise(dur), 200)
        return s.nrm(x) * s.env(len(t), .4, r=.6) * .22
    def s_squish(s, i, c):   # squeeze: rubbery squish
        d = .26; t = s.T(d); f0 = (340 + 40 * (i % 3)) * s.P
        x = s.glide(f0, 120, d) * (1 + .4 * np.sin(2 * np.pi * 28 * t)) * s.env(len(t), .01, d=.09) + .3 * s.lp(s.noise(d), 900) * s.env(len(t), .005, d=.05); return s.nrm(x) * .4
    def s_swish(s, i, c):    # line wrapping / drawing on: rising swish
        dur = c.get('dur', .5); x = s.sweep_bp(s.noise(dur), 300, 4200, .3) * s.env(int(dur * SR), dur * .5, r=.3); x += .25 * s.glide(220 * s.P, 660 * s.P, dur) * s.env(int(dur * SR), dur * .6, r=.3); return s.nrm(x) * .4
    def s_zip(s, i, c):      # glowing dot running a path
        dur = c.get('dur', .5); t = s.T(dur); x = s.glide(420 * s.P, 840 * s.P, dur) * (.6 + .4 * np.sin(2 * np.pi * 9 * t)) * s.env(len(t), .15, r=.25); return s.nrm(s.lp(x, 2500)) * .22
    def s_ticks(s, i, c):    # clock / day counter ticks
        dur, rate = c.get('dur', .5), c.get('rate', 8); x = np.zeros(int((dur + .1) * SR)); n = int(.03 * SR); tt = np.arange(n) / SR; k = 0
        for q in np.arange(0, dur, 1 / rate):
            f = (3200 if k % 2 == 0 else 2600) * s.P; cc = (np.sin(2 * np.pi * f * tt) + .5 * s.bp(s.rng.standard_normal(n), 2000, 6000)) * np.exp(-tt / .005); x[int(q * SR):int(q * SR) + n] += cc; k += 1
        return s.nrm(x) * .3
    def s_thump(s, i, c):    # heartbeat
        d = .5; t = s.T(d); one = lambda tt: np.sin(2 * np.pi * 55 * tt) * np.exp(-tt / .06)
        x = one(t); k = int(.17 * SR); x[k:] += .7 * one(t[:len(t) - k]); return s.nrm(s.lp(x, 200)) * .55
    def s_gulp(s, i, c):     # swallow
        d = .45; t = s.T(d); x = s.glide(220, 70, d) * s.env(len(t), .01, d=.14) + .4 * s.glide(600, 260, d) * s.env(len(t), .005, d=.05); return s.nrm(s.lp(x, 1500)) * .6
    def s_rumble(s, i, c):   # rolling on a soft surface
        dur = c.get('dur', .5); t = s.T(dur); x = s.lp(s.noise(dur), 160) * (.7 + .3 * np.sin(2 * np.pi * 2.3 * t)); return s.nrm(x) * s.env(len(t), .3, r=.3) * .25
    def s_clunk(s, i, c):    # factory press
        d = .3; t = s.T(d); x = np.sin(2 * np.pi * 95 * t) * np.exp(-t / .05) + .35 * s.bp(s.noise(d), 1800, 3400) * np.exp(-t / .02) + .2 * np.sin(2 * np.pi * 1320 * s.P * t) * np.exp(-t / .08); return s.nrm(x) * .45
    def s_factory(s, i, c):  # machine hum bed
        dur = c.get('dur', .5); t = s.T(dur); x = .5 * np.sin(2 * np.pi * 60 * t) + .3 * np.sin(2 * np.pi * 120 * t) + .25 * s.lp(s.noise(dur), 500) * (.5 + .5 * np.sin(2 * np.pi * 1.6 * t)); return s.nrm(x) * s.env(len(t), .3, r=.4) * .2
    def s_blip(s, i, c):     # phone / UI blip
        d = .12; t = s.T(d); f = (1320 if i % 2 == 0 else 1980) * s.P; x = np.sin(2 * np.pi * f * t) * s.env(len(t), .002, d=.04); return s.nrm(x) * .35
    def s_whoosh(s, i, c):   # scale-zoom dissolve: soft airy whoosh (rev = way out)
        dur = c.get('dur', .5); n = int(dur * SR); x = s.sweep_bp(s.noise(dur), 250, 2600, .45) if not c.get('rev') else s.sweep_bp(s.noise(dur), 2600, 250, .45)
        e = np.sin(np.pi * np.clip(np.arange(n) / n, 0, 1)) ** 1.6; return s.nrm(x * e) * .55
    def sfx(s, cues, N):
        out = np.zeros(N); cnt = {}
        for c in cues:
            n = c['n']; fn = getattr(s, 's_' + n, None)
            if fn is None: print('? unknown cue (add s_%s to audio_lib.py):' % n, c); continue
            i = cnt.get(n, 0); cnt[n] = i + 1; x = fn(i, c) * c.get('g', 1.0)
            k = int(c['t'] * SR); x = x[:max(0, N - k)]; out[k:k + len(x)] += x
        return out, cnt
    # ---------- music: light curious arpeggio bed ----------
    def note(s, f, d=.5, a=1, inst='marimba'):
        t = s.T(d)
        if inst == 'pluck': x = (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / .05) + .2 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t / .02)) * np.exp(-t / .16)
        elif inst == 'bell': x = sum(b * np.sin(2 * np.pi * f * m * t) * np.exp(-t / (.35 / m)) for m, b in [(1, 1), (2.0, .3), (3.01, .18), (4.2, .08)])
        else: x = np.sin(2 * np.pi * f * t) * np.exp(-t / .22) + .3 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / .03) + .15 * np.sin(2 * np.pi * 10 * f * t) * np.exp(-t / .008)
        return a * x * s.env(len(t), .002)
    def pluckbass(s, f, d=.6):
        t = s.T(d); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t / .25) * s.env(len(t), .005)
    def music(s, END, N, m):
        BPM = m.get('bpm', 104); beat = 60 / BPM; mus = np.zeros(N); inst = m.get('inst', 'marimba')
        mid = lambda q: 440 * 2 ** ((q - 69) / 12)
        CH = m.get('chords') or [[65, [65, 69, 72, 76]], [62, [62, 65, 69, 72]], [58, [58, 62, 65, 70]], [60, [60, 64, 67, 72]]]   # F Dm Bb C
        PAT = m.get('pattern') or [0, 2, 1, 3, 2, 1, 3, 2]
        step = beat / 2; nsteps = int(END / step) + 1
        for k in range(nsteps):
            t0 = k * step; bar = int(t0 / (4 * beat)); root, notes = CH[bar % len(CH)]; i0 = int(t0 * SR)
            nt = notes[PAT[k % len(PAT)]] + (12 if (k % 16) in (5, 13) else 0); x = s.note(mid(nt), .5, .55 if k % 2 else .8, inst)
            mus[i0:i0 + len(x)] += x[:max(0, N - i0)]
            if k % 4 == 0: b = s.pluckbass(mid(root - 24), .7); mus[i0:i0 + len(b)] += .9 * b[:max(0, N - i0)]
            if k % 2 == 1: sh = s.hp(s.noise(.06), 6000) * s.env(int(.06 * SR), .004, d=.015) * .08; mus[i0:i0 + len(sh)] += sh[:max(0, N - i0)]
        for t0 in np.arange(0, END, 16 * beat):
            i0 = int(t0 * SR); x = s.note(mid(m.get('sparkle', 84)), .9, .25, inst); mus[i0:i0 + len(x)] += x[:max(0, N - i0)]
        fe = np.ones(N); fi = int(.8 * SR); fe[:fi] = np.linspace(0, 1, fi); fo = int(1.5 * SR); e0 = min(N, int(END * SR)); fe[max(0, e0 - fo):e0] = np.linspace(1, 0, e0 - max(0, e0 - fo)); fe[e0:] = 0
        return s.lp(mus, 7000) * fe
# build r9j7pref9v
