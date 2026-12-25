"""Custom procedural soundtrack & SFX for ep04-luck-score (48 kHz stereo)."""
import numpy as np


def _pluck(lib, f, d, gain=0.14):
    t = lib.t_(d)
    if len(t) < 2:
        return np.zeros(0, dtype=np.float32)
    tone = (
        np.sin(2 * np.pi * f * t)
        + 0.28 * np.sin(4 * np.pi * f * t)
        + 0.08 * np.sin(6 * np.pi * f * t)
    )
    env = np.minimum(1, t / 0.01) * np.exp(-7.2 * t) * np.minimum(1, (t[-1] - t) / 0.03)
    return (tone * env * gain).astype(np.float32)


def _pad(lib, freqs, d, gain=0.06):
    t = lib.t_(d)
    if len(t) < 2:
        return np.zeros(0, dtype=np.float32)
    sig = sum(np.sin(2 * np.pi * f * t) for f in freqs) / max(1, len(freqs))
    env = np.minimum(1, t / 0.25) * np.minimum(1, (t[-1] - t) / 0.35)
    return (sig * env * gain).astype(np.float32)


def build_tracks(dur: float, ev_list: list[dict], lib):
    sr = lib.SR
    n = int(round(dur * sr))
    mus = np.zeros((n, 2), dtype=np.float32)
    fx = np.zeros((n, 2), dtype=np.float32)

    # 1) Playful marimba groove: hook (0–14.1), status (14.1–18.4), pre-freeze (18.4–22.15), ranking (25.05–31.1)
    scale = [261.63, 329.63, 392.00, 329.63, 293.66, 349.23, 440.00, 392.00]
    step = 0.25
    for i, at in enumerate(np.arange(0.0, dur, step)):
        if 22.15 <= at < 24.85:
            # Time-freeze window: drop groove, only clock ticks + eerie drone below
            continue
        if at >= 31.1:
            # Choice finale uses warm rising chords below
            continue
        note_f = scale[i % len(scale)]
        if 14.1 <= at < 18.4:
            note_f *= 0.75  # slightly tense lower octave during system alert
        tone = _pluck(lib, note_f, min(0.45, dur - at), 0.16)
        lib.add(mus, tone, float(at), 1.0, pan=-0.22 if i % 2 == 0 else 0.22)
        if i % 4 == 0:
            bass = _pluck(lib, note_f * 0.5, min(0.75, dur - at), 0.20)
            lib.add(mus, bass, float(at), 1.0, pan=0.0)

    # 2) Time-freeze eerie drone + ticking clock pulses (22.15–24.85)
    fr_d = min(2.75, max(0.2, dur - 22.15))
    drone = _pad(lib, [110.0, 164.81, 207.65], fr_d, 0.16)
    lib.add(mus, drone, 22.15, 1.0)
    for k, at in enumerate(np.arange(22.25, 24.85, 0.32)):
        lib.add(fx, lib.click(1.55 if k % 2 == 0 else 1.15), float(at), 0.52, pan=-0.12 if k % 2 == 0 else 0.12)

    # 3) Rising synth chords for interactive choice ending (31.1–dur)
    chords = [
        (31.1, 3.5, [220.0, 261.63, 329.63]),
        (34.6, 4.25, [261.63, 329.63, 392.00]),
        (38.85, 4.2, [293.66, 369.99, 440.00]),
        (43.05, max(0.4, dur - 43.05), [329.63, 392.00, 523.25]),
    ]
    for t0, cd, freqs in chords:
        if t0 >= dur:
            continue
        seg_d = min(cd, dur - t0)
        lib.add(mus, _pad(lib, freqs, seg_d, 0.18), t0, 1.0)
        # Gentle arpeggio ticks over chord
        for j, at in enumerate(np.arange(t0, t0 + seg_d, 0.5)):
            lib.add(mus, _pluck(lib, freqs[j % len(freqs)] * 2.0, min(0.45, dur - at), 0.08), float(at), 1.0, pan=0.25 if j % 2 else -0.25)

    # 4) Map event cues to procedural SFX
    for e in ev_list:
        kind = e.get("type", "")
        at = float(e.get("t", 0.0))
        g = float(e.get("gain", 1.0))
        if kind == "pop":
            lib.add(fx, lib.pop(), at, 0.42 * g)
        elif kind == "tick":
            lib.add(fx, lib.click(1.35), at, 0.48 * g, pan=0.18)
        elif kind == "whoosh":
            lib.add(fx, lib.whoosh(float(e.get("d", 0.35))), max(0.0, at - 0.14), 0.48 * g)
        elif kind == "thump":
            lib.add(fx, lib.thump(1.0, 82), at, 0.65 * g)
        elif kind == "ding":
            lib.add(fx, lib.ding(), at, 0.30 * g)
        elif kind == "riser":
            lib.add(fx, lib.riser(float(e.get("d", 0.8))), at, 0.35 * g)
        elif kind == "stinger":
            lib.add(fx, lib.thump(1.0, 48), at, 0.85 * g)
            lib.add(fx, lib.lp(lib.noise(0.55), 880) * lib.env_exp(0.55, 0.12), at, 0.45 * g)
            lib.add(fx, lib.whoosh(0.24), max(0.0, at - 0.12), 0.30 * g)
        elif kind == "freeze":
            # Dramatic time-stop drop: descending sub + short silence air
            tt = lib.t_(0.45)
            f = 520 * (0.16 ** (tt / 0.45))
            drop = np.sin(2 * np.pi * np.cumsum(f) / sr) * lib.env_exp(0.45, 0.18)
            lib.add(fx, lib.norm(drop), at, 0.62 * g)
            lib.add(fx, lib.thump(1.0, 52), at, 0.72 * g)

    return mus, fx
