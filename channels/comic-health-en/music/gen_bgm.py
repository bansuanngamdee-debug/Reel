"""Generate dedicated 100% copyright-free Western indie-editorial BGM for 'comic-health-en'.
Distinct from Thai comic-health C-major 0.42s marimba:
  - Key: G major (Gmaj7 -> Em7 -> Am7 -> D7)
  - Tempo: 114 BPM, exact bar-aligned seamless 32-bar loop (~67.37s)
  - Instruments: warm pizzicato strings, soft kalimba/muted-Rhodes off-beat accents,
    walking upright bass, ultra-light brush hi-hat & muted rim tick on beats 2 & 4.
"""
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

MUSIC_DIR = Path(__file__).resolve().parent
WHATIF_TOOLS = Path(r"G:\Reel\styles\whatif-flat\tools")
sys.path.insert(0, str(WHATIF_TOOLS))
import audio_lib as lib

SR = lib.SR
BPM = 114.0
BEAT = 60.0 / BPM          # ~0.526316s
BAR = BEAT * 4.0           # ~2.105263s
N_BARS = 32                # ~67.368s exact loop
DUR = BAR * N_BARS
N_SAMPLES = int(round(DUR * SR))


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def pizzicato(midi_note: float, dur: float = 0.28, brightness: float = 1.0) -> np.ndarray:
    """Warm plucked pizzicato string with snappy woody attack and fast organic decay."""
    f = midi_to_hz(midi_note)
    t = lib.t_(dur)
    # Triangle-like harmonic series (warm, woody, zero harsh buzz)
    w = (
        1.00 * np.sin(2 * np.pi * f * t)
        + 0.34 * brightness * np.sin(2 * np.pi * 2 * f * t + 0.15)
        + 0.14 * brightness * np.sin(2 * np.pi * 3 * f * t + 0.3)
        + 0.06 * brightness * np.sin(2 * np.pi * 4 * f * t)
    )
    # Subtle string-pluck transient (short woody thump/click)
    pluck = lib.bp(lib.noise(dur), 900, 3200) * np.exp(-t / 0.008) * 0.18
    env = np.minimum(1.0, t / 0.006) * np.exp(-t / 0.088) * np.minimum(1.0, (t[-1] - t) / 0.02)
    sig = (w * 0.85 + pluck) * env
    return lib.lp(sig, min(4200.0, f * 6.5))


def kalimba_bell(midi_note: float, dur: float = 0.42) -> np.ndarray:
    """Soft wooden kalimba / muted electric piano accent."""
    f = midi_to_hz(midi_note)
    t = lib.t_(dur)
    w = (
        1.00 * np.sin(2 * np.pi * f * t)
        + 0.20 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.09)
        + 0.08 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t / 0.04)
    )
    tine = np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / 0.007) * 0.06
    env = np.minimum(1.0, t / 0.007) * np.exp(-t / 0.145) * np.minimum(1.0, (t[-1] - t) / 0.03)
    return lib.lp((w + tine) * env, 3800.0)


def upright_bass(midi_note: float, dur: float = 0.48) -> np.ndarray:
    """Warm plucked walking upright bass."""
    f = midi_to_hz(midi_note)
    t = lib.t_(dur)
    # Slight pitch settle on pluck
    f_env = f * (1.0 + 0.018 * np.exp(-t / 0.022))
    ph = 2 * np.pi * np.cumsum(f_env) / SR
    w = (
        1.00 * np.sin(ph)
        + 0.42 * np.sin(2 * ph + 0.1) * np.exp(-t / 0.16)
        + 0.12 * np.sin(3 * ph) * np.exp(-t / 0.07)
    )
    finger = lib.bp(lib.noise(dur), 320, 1200) * np.exp(-t / 0.010) * 0.10
    env = np.minimum(1.0, t / 0.010) * np.exp(-t / 0.21) * np.minimum(1.0, (t[-1] - t) / 0.035)
    return lib.lp((w + finger) * env, 780.0)


def brush_hat(dur: float = 0.09, open_amt: float = 0.0) -> np.ndarray:
    """Ultra-light airy brush hi-hat whisper."""
    n = lib.noise(dur)
    t = lib.t_(dur)
    d_eff = 0.026 + open_amt * 0.045
    env = np.minimum(1.0, t / 0.008) * np.exp(-t / d_eff) * np.minimum(1.0, (t[-1] - t) / 0.012)
    return lib.bp(n, 3800, 8200) * env


def rim_tick(dur: float = 0.055) -> np.ndarray:
    """Soft muted wooden rim click on beats 2 & 4."""
    t = lib.t_(dur)
    body = np.sin(2 * np.pi * 640 * np.exp(-t / 0.018) * t) * np.exp(-t / 0.014)
    wood = lib.bp(lib.noise(dur), 1100, 2600) * np.exp(-t / 0.009) * 0.55
    return lib.lp((body * 0.65 + wood * 0.55), 2900.0)


def add_wrap(mix: np.ndarray, sig: np.ndarray, at_s: float, gain: float = 1.0, pan: float = 0.0):
    """Place mono signal onto stereo mix with wrap-around for truly seamless bar loops."""
    n_tot = len(mix)
    i0 = int(round(at_s * SR)) % n_tot
    theta = (pan + 1.0) * (np.pi / 4.0)
    gl = float(gain * np.cos(theta))
    gr = float(gain * np.sin(theta))
    s_len = len(sig)
    if i0 + s_len <= n_tot:
        mix[i0:i0 + s_len, 0] += sig * gl
        mix[i0:i0 + s_len, 1] += sig * gr
    else:
        first = n_tot - i0
        rem = s_len - first
        mix[i0:, 0] += sig[:first] * gl
        mix[i0:, 1] += sig[:first] * gr
        mix[:rem, 0] += sig[first:] * gl
        mix[:rem, 1] += sig[first:] * gr


def apply_speech_pocket_eq(stereo: np.ndarray) -> np.ndarray:
    """Gentle 55Hz high-pass + -3 dB warmth dip centered at 2.3 kHz so speech stays crystal clear."""
    # High-pass 55 Hz (2nd order Butterworth)
    sos_hp = signal.butter(2, 55.0 / (SR * 0.5), btype="highpass", output="sos")
    out = signal.sosfiltfilt(sos_hp, stereo, axis=0)

    # Gentle peaking cut at 2300 Hz, Q=1.1, gain=-3.2 dB
    f0 = 2300.0
    q = 1.1
    gain_db = -3.2
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * np.pi * f0 / SR
    alpha = np.sin(w0) / (2.0 * q)
    b0 = 1.0 + alpha * A
    b1 = -2.0 * np.cos(w0)
    b2 = 1.0 - alpha * A
    a0 = 1.0 + alpha / A
    a1 = -2.0 * np.cos(w0)
    a2 = 1.0 - alpha / A
    b = np.array([b0, b1, b2]) / a0
    a = np.array([1.0, a1 / a0, a2 / a0])
    out = signal.filtfilt(b, a, out, axis=0)
    return out.astype(np.float32)


def main():
    rng = np.random.default_rng(2026)
    mix = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    # 4-bar chord cycle: Gmaj7 -> Em7 -> Am7 -> D7 (distinct quirky editorial charm)
    chords = [
        {"bass": [43, 47, 50, 45], "pizz": [59, 62, 66, 67], "bell": [71, 74, 78, 79]},  # Gmaj7
        {"bass": [40, 43, 47, 43], "pizz": [59, 62, 64, 67], "bell": [67, 71, 74, 76]},  # Em7
        {"bass": [45, 48, 52, 47], "pizz": [60, 64, 67, 69], "bell": [69, 72, 76, 79]},  # Am7
        {"bass": [50, 45, 42, 45], "pizz": [60, 62, 66, 69], "bell": [69, 72, 74, 78]},  # D7
    ]

    # Playful quirky 2-bar motif patterns alternating across sections A / B for variety
    pizz_steps_a = [
        (0.0, 0, 0.34, -0.32),
        (0.75, 2, 0.24, 0.28),
        (1.5, 1, 0.28, -0.18),
        (2.0, 3, 0.32, 0.34),
        (2.75, 2, 0.20, -0.25),
        (3.5, 1, 0.24, 0.20),
    ]
    pizz_steps_b = [
        (0.0, 1, 0.32, 0.28),
        (0.5, 2, 0.22, -0.26),
        (1.0, 3, 0.26, 0.16),
        (1.75, 1, 0.24, -0.30),
        (2.5, 2, 0.28, 0.30),
        (3.0, 0, 0.30, -0.20),
        (3.5, 3, 0.22, 0.22),
    ]

    for bar in range(N_BARS):
        ch = chords[bar % len(chords)]
        bar_t = bar * BAR
        section = (bar // 8) % 2  # A (0..7), B (8..15), A (16..23), B (24..31)
        is_turnaround = (bar % 4 == 3)

        # 1. Walking upright bass (quarter notes, slight human swing/velocity)
        for beat_i, b_note in enumerate(ch["bass"]):
            jit = float(rng.uniform(-0.004, 0.004))
            vel = 0.56 if beat_i in (0, 2) else 0.44
            # Slight extra push on turnaround bar beat 4 leading back into Gmaj7
            if is_turnaround and beat_i == 3:
                b_note = 45
            add_wrap(mix, upright_bass(b_note, BEAT * 0.92), bar_t + beat_i * BEAT + jit, gain=vel, pan=-0.05)

        # 2. Warm pizzicato plucked rhythm
        pat = pizz_steps_a if section == 0 else pizz_steps_b
        for b_pos, idx, vel, pan in pat:
            note = ch["pizz"][idx]
            if is_turnaround and b_pos >= 3.0:
                note += 0 if section == 0 else 2
            jit = float(rng.uniform(-0.005, 0.005))
            add_wrap(mix, pizzicato(note, 0.28, brightness=0.95 if section == 0 else 1.1), bar_t + b_pos * BEAT + jit, gain=vel, pan=pan)

        # 3. Soft kalimba / muted Rhodes off-beat accents (quirky editorial sparkle)
        if bar % 2 == 0 or section == 1:
            accent_pos = 1.5 if bar % 2 == 0 else 2.5
            bell_idx = (bar + section) % len(ch["bell"])
            add_wrap(mix, kalimba_bell(ch["bell"][bell_idx], 0.44), bar_t + accent_pos * BEAT, gain=0.17, pan=0.38 if bar % 2 == 0 else -0.36)
        if is_turnaround:
            add_wrap(mix, kalimba_bell(ch["bell"][-1], 0.36), bar_t + 3.5 * BEAT, gain=0.15, pan=0.22)

        # 4. Ultra-light brush hi-hat + muted rim tick on beats 2 & 4
        for step in range(8):
            st = bar_t + step * (BEAT * 0.5)
            # Gentle swing delay on off-beats
            if step % 2 == 1:
                st += 0.016
            g_hat = 0.068 if step % 2 == 0 else 0.042
            add_wrap(mix, brush_hat(0.085, open_amt=0.15 if step == 7 and is_turnaround else 0.0), st, gain=g_hat, pan=0.24)
        for beat_i in (1, 3):
            add_wrap(mix, rim_tick(), bar_t + beat_i * BEAT, gain=0.11, pan=-0.16)

    # Gentle speech-pocket EQ + normalization + soft limiter
    mix = apply_speech_pocket_eq(mix)
    rms = float(np.sqrt(np.mean(mix ** 2) + 1e-12))
    mix = mix * (0.145 / max(rms, 1e-5))
    mix = np.stack([lib.limit(mix[:, 0], 0.72), lib.limit(mix[:, 1], 0.72)], axis=1).astype(np.float32)

    out_wav = MUSIC_DIR / "bgm.wav"
    sf.write(str(out_wav), mix, SR, subtype="PCM_16")
    print(f"Generated dedicated EN BGM -> {out_wav} ({DUR:.2f}s, {SR} Hz stereo, G major @ {BPM:.0f} BPM)")


if __name__ == "__main__":
    main()
