"""Smoking X-ray clip: ambient documentary bed + lab hum + synth SFX. python3 audio.py vo-tight.wav outdir"""
import sys, numpy as np
from audio_lib import Mix
END = 35.2; m = Mix(END); SR = m.SR; t = m.t
# music: slow pad Am-F-C-E (calm, slightly tense) + soft pulse at 80 bpm + sparse piano-ish plucks
B = 60 / 80
m.pad([(0, 'Am'), (4 * B * 2, 'F'), (8 * B * 2, 'C'), (12 * B * 2, [164.81, 207.65, 246.94]), (16 * B * 2, 'Am'), (20 * B * 2, 'F'), (24 * B * 2, 'C')], end=END - .2, k=.07)
def pl(f, d=1.2, k=.035):
    n = int(d * SR); x = np.arange(n) / SR; return sum(np.sin(2 * np.pi * f * h * x) / h ** 1.6 for h in (1, 2, 3)) * np.minimum(1, x / .005) * np.exp(-x / .45) * k
NOTES = [440, 523.25, 659.25, 523.25, 349.23, 440, 523.25, 440, 392, 523.25, 659.25, 783.99, 415.3, 493.88, 659.25, 493.88]
i = 0; at = 1.5
while at < 32.4: m.put(m.mus, at, pl(NOTES[i % len(NOTES)])); at += B * (2 if i % 2 else 1); i += 1
m.pulse(3.4, 32.5, period=B, k=.08, hz=52)
# ambience: lab hum
m.amb += m.lpf(m.r.standard_normal(m.N), 300) * .012 + np.sin(2 * np.pi * 60 * t) * .004
inside = m.win(13.15, 16.15, .3) + m.win(18.62, 21.24, .3) + m.win(30.3, 32.64, .3)
m.amb += m.lpf(m.r.standard_normal(m.N), 160) * .05 * inside          # muffled body interior rumble
# ---- SFX ----
def fwip(at, g=.07, d=.17):
    n = int(d * SR); x = np.arange(n) / SR; m.put(m.sfx, at - d * .6, m.bpf(m.r.standard_normal(n), 1200, 7000) * np.sin(np.pi * x / d) ** 3, g)
def crackle(t0, t1, rate=18, g=.05):
    for a in m.r.uniform(t0, t1, int((t1 - t0) * rate)): n = int(.01 * SR); m.put(m.sfx, a, m.bpf(m.r.standard_normal(n), 2000, 9000) * m.env(n, .0005, .002), g * m.r.uniform(.4, 1.2))
def rise(at, d=1.0, g=.05, f0=180, f1=520):
    n = int(d * SR); x = np.arange(n) / SR; f = f0 + (f1 - f0) * (x / d) ** 1.5; m.put(m.sfx, at, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / d) ** 2, g)
def hb(at, g=.32):
    for off, k in ((0, 1), (.16, .65)):
        n = int(.18 * SR); x = np.arange(n) / SR; m.put(m.sfx, at + off, np.sin(2 * np.pi * np.cumsum(48 + 40 * np.exp(-x / .02)) / SR) * np.exp(-x / .06), g * k)
def blub(at, g=.06):
    n = int(.09 * SR); x = np.arange(n) / SR; f = 300 + 900 * x / .09; m.put(m.sfx, at, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / .09), g)
def goo(t0, t1, g=.05):
    m.sfx += m.lpf(m.r.standard_normal(m.N), 350) * (.6 + .4 * np.sin(2 * np.pi * 2.3 * t)) * g * m.win(t0, t1, .4)
def hiss(at, d=.7, g=.08):
    n = int(d * SR); x = np.arange(n) / SR; m.put(m.sfx, at, m.bpf(m.r.standard_normal(n), 3000, 10000) * np.exp(-x / .2), g)
for tb in (3.42, 8.42, 11.48, 13.15, 16.15, 18.62, 21.24, 24.70, 28.44, 30.30, 32.64): fwip(tb)
crackle(0, 3.5, 10, .04); crackle(3.5, 5.0, 40, .07); crackle(5.0, 13.1, 8, .03)
m.breath(3.5, .09, 1.3)                       # inhale
m.whoosh(4.9, .05, 2.6)                       # smoke flowing down
for a in (.15, .45, 4.95, 9.95, 11.6, 13.3, 13.5, 16.3, 18.75, 24.8, 28.6, 31.55): m.pop(a, .14)
for k in range(10): m.tick(8.55 + k * .105, .1)
rise(9.1, 1.8, .045, 160, 480)
m.hit(10.8, .15)
hz = lambda x: 1.3 + 1.1 * min(1, max(0, (x - 11.5) / .8))
a = 11.5
while a < 13.15: hb(a); a += 1 / hz(a)
for a in m.r.uniform(14.3, 16.0, 14): blub(a, .045)
goo(16.3, 18.5, .04); goo(18.9, 21.2, .05)
m.hit(20.45, .22)
for k in range(19): m.tick(21.4 + k * 3.0 / 19, .08)
m.hit(27.0, .4)
hiss(28.6, .9, .07); m.tick(29.6, .12); m.tick(29.75, .08)
for a in m.r.uniform(30.8, 32.2, 10): blub(a, .04)
m.tick(33.5, .25); m.whoosh(33.53, .07, .35); crackle(33.55, 35.0, 30, .02)   # lighter strike + flame
m.write(sys.argv[1], sys.argv[2], music_end=33.6, duck=.5)
