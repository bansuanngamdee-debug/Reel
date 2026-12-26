"""Generate dedicated 100% copyright-free quirky Western indie pet-comedy BGM for 'comic-pet-en'.
Distinct from comic-health (C-major marimba), comic-health-en (G-major 114 BPM pizzicato/kalimba),
and comic-pet TH (F-major 120 BPM ukulele/glockenspiel/woodblock):
  - Key: D major (Dmaj7 -> Bm7 -> Em7 -> A7)
  - Tempo: 116 BPM, exact bar-aligned seamless 32-bar loop (~66.21s)
  - Instruments: warm fingerpicked acoustic guitar plucks, mellow staccato clarinet-like woodwind
    bouncy motif (warm odd-harmonic blend, zero harsh buzz), playful bouncy pizzicato bass,
    soft muted finger-snap & light brush-shaker groove.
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
BPM = 116.0
BEAT = 60.0 / BPM          # ~0.517241s
BAR = BEAT * 4.0           # ~2.068966s
N_BARS = 32                # ~66.207s exact loop
DUR = BAR * N_BARS
N_SAMPLES = int(round(DUR * SR))


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def acoustic_pluck(midi_note: float, dur: float = 0.34, brightness: float = 1.0) -> np.ndarray:
    """Warm fingerpicked acoustic guitar pluck."""
    f = midi_to_hz(midi_note)
    t = lib.t_(dur)
    w = (
        1.00 * np.sin(2 * np.pi * f * t)
        + 0.44 * brightness * np.sin(2 * np.pi * 2 * f * t + 0.14) * np.exp(-t / 0.17)
        + 0.18 * brightness * np.sin(2 * np.pi * 3 * f * t + 0.28) * np.exp(-t / 0.10)
        + 0.08 * brightness * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.05)
    )
    pick = lib.bp(lib.noise(dur), 1000, 3400) * np.exp(-t / 0.0065) * 0.13
    env = np.minimum(1.0, t / 0.0055) * np.exp(-t / 0.155) * np.minimum(1.0, (t[-1] - t) / 0.03)
    return lib.lp((w * 0.86 + pick) * env, min(4000.0, f * 5.8))


def soft_woodwind(midi_note: float, dur: float = 0.22) -> np.ndarray:
    """Mellow staccato clarinet-like bouncy tone (warm odd-harmonic sine blend, zero harshness)."""
    f = midi_to_hz(midi_note)
    t = lib.t_(dur)
    vib = 1.0 + 0.003 * np.sin(2 * np.pi * 5.2 * t)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    w = (
        1.00 * np.sin(ph)
        + 0.24 * np.sin(3 * ph + 0.2) * np.exp(-t / 0.13)
        + 0.06 * np.sin(2 * ph)
        + 0.04 * np.sin(5 * ph) * np.exp(-t / 0.06)
    )
    breath = lib.bp(lib.noise(dur), max(300.0, f * 0.9), min(3200.0, f * 3.5)) * np.exp(-t / 0.025) * 0.045
    atk = np.minimum(1.0, t / 0.016)
    rel = np.minimum(1.0, (t[-1] - t) / 0.035)
    dec = np.exp(-t / 0.115)
    return lib.lp((w * 0.92 + breath) * atk * dec * rel, 2400.0)


def pizz_bass(midi_note: float, dur: float = 0.44) -> np.ndarray:
    """Playful bouncy pizzicato upright bass."""
    f = midi_to_hz(midi_note)
    t = lib.t_(dur)
    f_env = f * (1.0 + 0.020 * np.exp(-t / 0.020))
    ph = 2 * np.pi * np.cumsum(f_env) / SR
    w = (
        1.00 * np.sin(ph)
        + 0.40 * np.sin(2 * ph + 0.09) * np.exp(-t / 0.145)
        + 0.11 * np.sin(3 * ph) * np.exp(-t / 0.065)
    )
    pluck = lib.bp(lib.noise(dur), 300, 1150) * np.exp(-t / 0.0085) * 0.11
    env = np.minimum(1.0, t / 0.0085) * np.exp(-t / 0.185) * np.minimum(1.0, (t[-1] - t) / 0.032)
    return lib.lp((w + pluck) * env, 760.0)


def finger_snap(dur: float = 0.065) -> np.ndarray:
    """Soft muted finger-snap on beats 2 & 4."""
    t = lib.t_(dur)
    click = lib.bp(lib.noise(dur), 1400, 3800) * np.exp(-t / 0.0095) * 0.72
    body = np.sin(2 * np.pi * 920 * np.exp(-t / 0.015) * t) * np.exp(-t / 0.012) * 0.28
    env = np.minimum(1.0, t / 0.002)
    return lib.lp((click + body) * env, 3400.0)


def brush_shaker(dur: float = 0.08, open_amt: float = 0.0) -> np.ndarray:
    """Soft airy brush-shaker groove."""
    t = lib.t_(dur)
    d_eff = 0.023 + open_amt * 0.032
    env = np.minimum(1.0, t / 0.009) * np.exp(-t / d_eff) * np.minimum(1.0, (t[-1] - t) / 0.014)
    return lib.bp(lib.noise(dur), 3600, 7800) * env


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
    """Gentle 55Hz high-pass + -3.2 dB warmth dip centered at 2.3 kHz so speech stays crystal clear."""
    sos_hp = signal.butter(2, 55.0 / (SR * 0.5), btype="highpass", output="sos")
    out = signal.sosfiltfilt(sos_hp, stereo, axis=0)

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
    rng = np.random.default_rng(2028)
    mix = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    # 4-bar D-major progression: Dmaj7 -> Bm7 -> Em7 -> A7
    chords = [
        {"bass": [38, 45, 42, 45], "gtr": [57, 61, 62, 66], "wind": [69, 73, 74, 78]},  # Dmaj7
        {"bass": [47, 42, 45, 42], "gtr": [59, 62, 66, 69], "wind": [71, 74, 78, 81]},  # Bm7
        {"bass": [40, 47, 43, 47], "gtr": [59, 62, 64, 67], "wind": [71, 74, 76, 79]},  # Em7
        {"bass": [45, 40, 43, 44], "gtr": [57, 61, 64, 67], "wind": [69, 73, 76, 79]},  # A7 (chromatic pickup G#->A)
    ]

    # Quirky fingerpicked guitar patterns
    pick_a = [
        (0.0, 0, 0.34, -0.34),
        (0.5, 2, 0.24, 0.24),
        (1.0, 1, 0.26, -0.18),
        (1.5, 3, 0.28, 0.32),
        (2.0, 0, 0.31, -0.28),
        (2.75, 2, 0.24, 0.22),
        (3.25, 3, 0.25, -0.22),
        (3.75, 1, 0.20, 0.28),
    ]
    pick_b = [
        (0.0, 1, 0.32, 0.30),
        (0.5, 3, 0.25, -0.26),
        (1.0, 2, 0.28, 0.16),
        (1.5, 0, 0.26, -0.32),
        (2.25, 3, 0.27, 0.28),
        (2.75, 1, 0.23, -0.20),
        (3.5, 2, 0.26, 0.22),
    ]

    for bar in range(N_BARS):
        ch = chords[bar % len(chords)]
        bar_t = bar * BAR
        section = (bar // 8) % 2
        is_turn = (bar % 4 == 3)

        # 1. Playful bouncy pizzicato bass
        for bi, b_note in enumerate(ch["bass"]):
            jit = float(rng.uniform(-0.004, 0.004))
            vel = 0.56 if bi in (0, 2) else 0.42
            add_wrap(mix, pizz_bass(b_note, BEAT * 0.88), bar_t + bi * BEAT + jit, gain=vel, pan=-0.04)

        # 2. Warm fingerpicked acoustic guitar
        pat = pick_a if section == 0 else pick_b
        for b_pos, idx, vel, pan in pat:
            jit = float(rng.uniform(-0.004, 0.004))
            add_wrap(mix, acoustic_pluck(ch["gtr"][idx], 0.32, brightness=0.95 if section == 0 else 1.08), bar_t + b_pos * BEAT + jit, gain=vel, pan=pan)

        # 3. Mellow staccato clarinet-like bouncy motif (quirky tip-toe pet comedy)
        if bar % 2 == 0:
            add_wrap(mix, soft_woodwind(ch["wind"][1], 0.20), bar_t + 1.5 * BEAT, gain=0.14, pan=0.30)
            add_wrap(mix, soft_woodwind(ch["wind"][2], 0.22), bar_t + 2.0 * BEAT, gain=0.15, pan=0.34)
        else:
            add_wrap(mix, soft_woodwind(ch["wind"][3], 0.19), bar_t + 0.5 * BEAT, gain=0.13, pan=-0.30)
            add_wrap(mix, soft_woodwind(ch["wind"][2], 0.20), bar_t + 2.5 * BEAT, gain=0.14, pan=-0.26)
        if is_turn:
            add_wrap(mix, soft_woodwind(ch["wind"][1], 0.18), bar_t + 3.25 * BEAT, gain=0.13, pan=0.22)
            add_wrap(mix, soft_woodwind(ch["wind"][0], 0.20), bar_t + 3.75 * BEAT, gain=0.14, pan=0.26)

        # 4. Soft muted finger-snap on beats 2 & 4 + light brush-shaker groove
        for step in range(8):
            st = bar_t + step * (BEAT * 0.5)
            if step % 2 == 1:
                st += 0.015  # subtle swing pocket
            g_br = 0.064 if step % 2 == 0 else 0.040
            add_wrap(mix, brush_shaker(0.08, open_amt=0.18 if step == 7 and is_turn else 0.0), st, gain=g_br, pan=0.22)
        for bi in (1, 3):
            add_wrap(mix, finger_snap(), bar_t + bi * BEAT, gain=0.11, pan=-0.18 if bi == 1 else 0.18)

    mix = apply_speech_pocket_eq(mix)
    rms = float(np.sqrt(np.mean(mix ** 2) + 1e-12))
    mix = mix * (0.145 / max(rms, 1e-5))
    mix = np.stack([lib.limit(mix[:, 0], 0.72), lib.limit(mix[:, 1], 0.72)], axis=1).astype(np.float32)

    out_wav = MUSIC_DIR / "bgm.wav"
    sf.write(str(out_wav), mix, SR, subtype="PCM_16")
    print(f"Generated dedicated EN pet BGM -> {out_wav} ({DUR:.2f}s, {SR} Hz stereo, D major @ {BPM:.0f} BPM)")


if __name__ == "__main__":
    main()
