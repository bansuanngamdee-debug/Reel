"""Sugary drinks X-ray clip: ambient documentary bed + lab hum + synth SFX. python audio.py vo-tight.wav outdir"""
import sys, numpy as np
from audio_lib import Mix

END = 36.63
m = Mix(END)
SR = m.SR
t = m.t

# Music: calm documentary pad Am - F - C - G + soft 82 BPM pulse + sparse plucks
B = 60 / 82
m.pad([
    (0, 'Am'),
    (4 * B * 2, 'F'),
    (8 * B * 2, 'C'),
    (12 * B * 2, [196.0, 246.94, 293.66]),  # G
    (16 * B * 2, 'Am'),
    (20 * B * 2, 'F'),
    (24 * B * 2, 'C'),
], end=33.1, k=0.07)

def pl(f, d=1.1, k=0.032):
    n = int(d * SR)
    x = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f * h * x) / h ** 1.6 for h in (1, 2, 3)) * np.minimum(1, x / 0.005) * np.exp(-x / 0.42) * k

NOTES = [440, 523.25, 659.25, 523.25, 349.23, 440, 523.25, 440, 392, 523.25, 659.25, 783.99, 392, 493.88, 587.33, 493.88]
i = 0
at = 1.2
while at < 32.8:
    m.put(m.mus, at, pl(NOTES[i % len(NOTES)]))
    at += B * (2 if i % 2 else 1)
    i += 1
m.pulse(3.49, 33.1, period=B, k=0.075, hz=52)

# Ambience: lab hum + muffled body interior rumble during macro vessel shots
m.amb += m.lpf(m.r.standard_normal(m.N), 300) * 0.012 + np.sin(2 * np.pi * 60 * t) * 0.004
inside = m.win(7.82, 12.71, 0.3) + m.win(28.80, 31.76, 0.3)
m.amb += m.lpf(m.r.standard_normal(m.N), 160) * 0.048 * inside

# ---- SFX helpers ----
def fwip(at_t, g=0.07, d=0.17):
    n = int(d * SR)
    x = np.arange(n) / SR
    m.put(m.sfx, at_t - d * 0.6, m.bpf(m.r.standard_normal(n), 1200, 7000) * np.sin(np.pi * x / d) ** 3, g)

def chime(at_t, f=880, g=0.055, d=0.35):
    n = int(d * SR)
    x = np.arange(n) / SR
    sig = (np.sin(2 * np.pi * f * x) + 0.35 * np.sin(2 * np.pi * f * 2 * x)) * np.minimum(1, x / 0.004) * np.exp(-x / 0.14)
    m.put(m.sfx, at_t, sig, g)

def rise(at_t, d=1.2, g=0.048, f0=220, f1=660):
    n = int(d * SR)
    x = np.arange(n) / SR
    f = f0 + (f1 - f0) * (x / d) ** 1.4
    m.put(m.sfx, at_t, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / d) ** 2, g)

def hb(at_t, g=0.30):
    for off, k in ((0, 1), (0.16, 0.65)):
        n = int(0.18 * SR)
        x = np.arange(n) / SR
        m.put(m.sfx, at_t + off, np.sin(2 * np.pi * np.cumsum(48 + 40 * np.exp(-x / 0.02)) / SR) * np.exp(-x / 0.06), g * k)

def blub(at_t, g=0.055):
    n = int(0.1 * SR)
    x = np.arange(n) / SR
    f = 280 + 820 * x / 0.1
    m.put(m.sfx, at_t, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / 0.1), g)

def viscous(t0, t1, g=0.042):
    m.sfx += m.lpf(m.r.standard_normal(m.N), 330) * (0.6 + 0.4 * np.sin(2 * np.pi * 2.1 * t)) * g * m.win(t0, t1, 0.4)

# Shot dissolve fwips
for tb in (3.49, 7.82, 12.71, 17.89, 22.85, 26.29, 28.80, 31.76, 33.18):
    fwip(tb)

# UI pops
for a in (0.12, 0.45, 4.45, 9.05, 12.95, 15.75, 18.2, 26.35, 28.95, 31.82, 33.3):
    m.pop(a, 0.14)

# S2: liquid swirl down esophagus -> stomach
m.whoosh(3.75, 0.065, 2.2)
for a in m.r.uniform(4.4, 7.0, 9):
    blub(a, 0.042)

# S3: 15-minute counter ticks + bright glucose chimes
for k in range(14):
    m.tick(7.95 + k * 1.25 / 14, 0.09)
for k, freq in enumerate((659.25, 783.99, 987.77, 1174.66, 1318.51)):
    chime(9.05 + k * 0.42, freq, 0.045, 0.4)

# S4: dopamine rise shimmer + crash thud
rise(12.85, 1.4, 0.048, 220, 620)
chime(14.3, 1046.5, 0.055, 0.5)
m.hit(15.75, 0.18)

# S5: fructose viscous accumulation pulse
for a in m.r.uniform(18.2, 20.6, 8):
    blub(a, 0.036)
viscous(19.6, 22.7, 0.042)

# S6a: year ticks + racing heartbeats
for k in range(10):
    m.tick(22.95 + k * 2.5 / 10, 0.08)
hz_fn = lambda x: 1.5 + 0.75 * min(1, max(0, (x - 24.4) / 1.0))
a = 24.4
while a < 28.6:
    hb(a, 0.28)
    a += 1 / hz_fn(a)

# S6b: risk reveal low impact
m.hit(27.15, 0.36)

# S7a/S7b: clean airy sweep + uplifting chimes
m.whoosh(29.1, 0.055, 1.5)
for k, freq in enumerate((523.25, 659.25, 783.99, 1046.5)):
    chime(29.5 + k * 0.55, freq, 0.048, 0.45)
chime(32.0, 1174.66, 0.05, 0.55)

# S8: clean soft hit on closing question
m.tick(34.35, 0.14)

m.write(sys.argv[1], sys.argv[2], music_end=33.15, duck=0.5)
