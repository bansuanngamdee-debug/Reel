"""Generate dedicated 100% copyright-free playful pet-cafe BGM for 'comic-pet' (TH).
Distinct from comic-health (C-major marimba), comic-health-en (G-major 114 BPM pizzicato/kalimba),
and comic-pet-en (D-major 116 BPM acoustic guitar/woodwind):
  - Key: F major (Fmaj7 -> Dm7 -> Gm7 -> C7)
  - Tempo: 120 BPM, exact bar-aligned seamless 32-bar loop (64.00s)
  - Instruments: warm nylon ukulele-style plucked chords/arpeggios, soft glockenspiel/celesta
    paw-step sparkles on off-beats, bouncy acoustic wood-bass, light shaker & muted woodblock
    clip-clop on beats 2 & 4.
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
BPM = 120.0
BEAT = 60.0 / BPM          # 0.500s exact
BAR = BEAT * 4.0           # 2.000s exact
N_BARS = 32                # 64.000s exact loop
DUR = BAR * N_BARS
N_SAMPLES = int(round(DUR * SR))


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def uke_pluck(midi_note: float, dur: float = 0.30, brightness: float = 1.0) -> np.ndarray:
    """Warm nylon ukulele pluck with soft finger attack and cheerful woody ring."""
    f = midi_to_hz(midi_note)
    t = lib.t_(dur)
    # Nylon string: warm fundamental, moderate 2nd, gentle 3rd, quick decay on higher harmonics
    w = (
        1.00 * np.sin(2 * np.pi * f * t)
        + 0.38 * brightness * np.sin(2 * np.pi * 2 * f * t + 0.08) * np.exp(-t / 0.14)
        + 0.13 * brightness * np.sin(2 * np.pi * 3 * f * t + 0.22) * np.exp(-t / 0.075)
        + 0.04 * brightness * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.04)
    )
    nail = lib.bp(lib.noise(dur), 1200, 3600) * np.exp(-t / 0.0055) * 0.14
    env = np.minimum(1.0, t / 0.0045) * np.exp(-t / 0.135) * np.minimum(1.0, (t[-1] - t) / 0.025)
    return lib.lp((w * 0.88 + nail) * env, min(4600.0, f * 6.0))


def uke_strum(notes: list[float], dur: float = 0.34, spread_s: float = 0.016, up: bool = False) -> np.ndarray:
    """Soft staggered nylon ukulele strum."""
    ordered = list(reversed(notes)) if up else list(notes)
    n_tot = int(round((dur + spread_s * len(ordered)) * SR))
    out = np.zeros(n_tot, dtype=np.float32)
    for i, m in enumerate(ordered):
        sig = uke_pluck(m, dur, brightness=0.92 if up else 1.0)
        i0 = int(round(i * spread_s * SR))
        out[i0:i0 + len(sig)] += sig * (0.34 if i == 0 else 0.27)
    return out


def celesta_sparkle(midi_note: float, dur: float = 0.42) -> np.ndarray:
    """Soft glockenspiel/celesta paw-step sparkle (pure, sweet, non-piercing)."""
    f = midi_to_hz(midi_note)
    t = lib.t_(dur)
    w = (
        1.00 * np.sin(2 * np.pi * f * t)
        + 0.22 * np.sin(2 * np.pi * 2.0 * f * t) * np.exp(-t / 0.11)
        + 0.07 * np.sin(2 * np.pi * 3.0 * f * t) * np.exp(-t / 0.045)
    )
    env = np.minimum(1.0, t / 0.005) * np.exp(-t / 0.155) * np.minimum(1.0, (t[-1] - t) / 0.035)
    return lib.lp(w * env, 4800.0)


def wood_bass(midi_note: float, dur: float = 0.42) -> np.ndarray:
    """Bouncy acoustic wood-bass pluck."""
    f = midi_to_hz(midi_note)
    t = lib.t_(dur)
    f_env = f * (1.0 + 0.022 * np.exp(-t / 0.018))
    ph = 2 * np.pi * np.cumsum(f_env) / SR
    w = (
        1.00 * np.sin(ph)
        + 0.36 * np.sin(2 * ph + 0.12) * np.exp(-t / 0.14)
        + 0.10 * np.sin(3 * ph) * np.exp(-t / 0.06)
    )
    thump = lib.bp(lib.noise(dur), 260, 950) * np.exp(-t / 0.009) * 0.11
    env = np.minimum(1.0, t / 0.009) * np.exp(-t / 0.175) * np.minimum(1.0, (t[-1] - t) / 0.03)
    return lib.lp((w + thump) * env, 720.0)


def woodblock(freq: float = 780.0, dur: float = 0.065) -> np.ndarray:
    """Warm muted woodblock clip-clop on beats 2 & 4."""
    t = lib.t_(dur)
    tone = (
        np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.014)
        + 0.35 * np.sin(2 * np.pi * (freq * 1.48) * t) * np.exp(-t / 0.008)
    )
    knock = lib.bp(lib.noise(dur), 650, 2200) * np.exp(-t / 0.006) * 0.32
    env = np.minimum(1.0, t / 0.0018)
    return lib.lp((tone * 0.72 + knock) * env, 2600.0)


def light_shaker(dur: float = 0.075, accent: bool = False) -> np.ndarray:
    """Airy soft egg-shaker pulse."""
    t = lib.t_(dur)
    d_eff = 0.022 if accent else 0.017
    env = np.minimum(1.0, t / 0.007) * np.exp(-t / d_eff) * np.minimum(1.0, (t[-1] - t) / 0.012)
    return lib.bp(lib.noise(dur), 4200, 8800) * env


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
    rng = np.random.default_rng(2027)
    mix = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    # 4-bar sunny F-major progression: Fmaj7 -> Dm7 -> Gm7 -> C7
    chords = [
        {"bass": [41, 48, 45, 48], "uke": [65, 69, 72, 76], "spark": [77, 81, 84, 88]},  # Fmaj7
        {"bass": [38, 45, 41, 45], "uke": [62, 65, 69, 72], "spark": [74, 77, 81, 84]},  # Dm7
        {"bass": [43, 50, 46, 50], "uke": [62, 65, 67, 70], "spark": [74, 79, 82, 86]},  # Gm7
        {"bass": [36, 43, 46, 48], "uke": [64, 67, 70, 72], "spark": [76, 79, 82, 84]},  # C7
    ]

    # Cheerful alternating ukulele strum & paw-step arpeggio patterns
    arp_a = [(0.5, 1, 0.24, -0.28), (1.5, 2, 0.22, 0.24), (2.5, 3, 0.25, -0.18), (3.5, 1, 0.21, 0.30)]
    arp_b = [(0.5, 2, 0.24, 0.26), (1.0, 3, 0.20, -0.22), (1.75, 1, 0.22, 0.20), (2.5, 0, 0.24, -0.28), (3.5, 2, 0.22, 0.24)]

    for bar in range(N_BARS):
        ch = chords[bar % len(chords)]
        bar_t = bar * BAR
        section = (bar // 8) % 2
        is_turn = (bar % 4 == 3)

        # 1. Bouncy acoustic wood-bass (oom-pah bounce on beats 1 & 3, playful walk on 2 & 4 in section B)
        for bi, b_note in enumerate(ch["bass"]):
            jit = float(rng.uniform(-0.004, 0.004))
            if section == 0 and bi in (1, 3):
                vel = 0.28
            else:
                vel = 0.56 if bi in (0, 2) else 0.40
            if is_turn and bi == 3:
                b_note = 40  # gentle leading tone E back up to F
            add_wrap(mix, wood_bass(b_note, BEAT * 0.85), bar_t + bi * BEAT + jit, gain=vel, pan=-0.06)

        # 2. Warm nylon ukulele strums on beats 1 & 3 (plus cheerful up-strum on beat 4 turnaround)
        add_wrap(mix, uke_strum(ch["uke"], 0.32, spread_s=0.015, up=False), bar_t + 0.0, gain=0.80, pan=-0.18)
        add_wrap(mix, uke_strum(ch["uke"], 0.28, spread_s=0.014, up=True), bar_t + 2.0 * BEAT + float(rng.uniform(-0.004, 0.004)), gain=0.66, pan=0.16)
        if is_turn:
            add_wrap(mix, uke_strum(ch["uke"], 0.22, spread_s=0.012, up=True), bar_t + 3.5 * BEAT, gain=0.55, pan=0.22)

        # Single-note playful ukulele fill
        pat = arp_a if section == 0 else arp_b
        for b_pos, idx, vel, pan in pat:
            jit = float(rng.uniform(-0.004, 0.004))
            add_wrap(mix, uke_pluck(ch["uke"][idx], 0.26, brightness=1.02 if section == 1 else 0.94), bar_t + b_pos * BEAT + jit, gain=vel, pan=pan)

        # 3. Soft glockenspiel/celesta paw-step sparkles on off-beats
        if bar % 2 == 0 or section == 1:
            s_idx = (bar + section) % len(ch["spark"])
            add_wrap(mix, celesta_sparkle(ch["spark"][s_idx], 0.40), bar_t + 1.5 * BEAT, gain=0.14, pan=0.38 if bar % 2 == 0 else -0.36)
        if bar % 4 in (1, 3):
            s_idx2 = (bar + 2) % len(ch["spark"])
            add_wrap(mix, celesta_sparkle(ch["spark"][s_idx2], 0.34), bar_t + 3.5 * BEAT, gain=0.12, pan=-0.30)

        # 4. Light egg-shaker & muted woodblock clip-clop on beats 2 & 4
        for step in range(8):
            st = bar_t + step * (BEAT * 0.5)
            if step % 2 == 1:
                st += 0.012  # gentle bouncy lilt
            g_sh = 0.072 if step % 2 == 0 else 0.046
            add_wrap(mix, light_shaker(0.075, accent=(step % 2 == 0)), st, gain=g_sh, pan=0.26)
        add_wrap(mix, woodblock(790.0), bar_t + 1.0 * BEAT, gain=0.11, pan=-0.20)
        add_wrap(mix, woodblock(680.0 if not is_turn else 860.0), bar_t + 3.0 * BEAT, gain=0.11, pan=0.18)

    mix = apply_speech_pocket_eq(mix)
    rms = float(np.sqrt(np.mean(mix ** 2) + 1e-12))
    mix = mix * (0.145 / max(rms, 1e-5))
    mix = np.stack([lib.limit(mix[:, 0], 0.72), lib.limit(mix[:, 1], 0.72)], axis=1).astype(np.float32)

    out_wav = MUSIC_DIR / "bgm.wav"
    sf.write(str(out_wav), mix, SR, subtype="PCM_16")
    print(f"Generated dedicated TH pet BGM -> {out_wav} ({DUR:.2f}s, {SR} Hz stereo, F major @ {BPM:.0f} BPM)")


if __name__ == "__main__":
    main()
