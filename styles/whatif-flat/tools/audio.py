"""Unified audio builder for whatif-flat episodes on Windows.
Usage: python audio.py <episode_dir>

1. Extracts/reads <ep>/build/events.json via engine/render.js events.
2. Uses <ep>/audio_custom.py (build_tracks(dur, ev, audio_lib) -> (mus, fx)) if present;
   otherwise synthesizes procedural SFX + playful rhythmic synth/marimba bed.
3. If <ep>/vo.wav or <ep>/vo.mp3 exists -> mixes VO + SFX + ducked music.
   Otherwise (instrumental mode) -> outputs music+SFX as mix_music.wav and SFX-only as mix_nomusic.wav.
Always writes <ep>/build/mix_music.wav and <ep>/build/mix_nomusic.wav (48 kHz stereo float32).
"""
import importlib.util
import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

TOOLS_DIR = Path(__file__).resolve().parent
STYLE_DIR = TOOLS_DIR.parent
ENGINE_DIR = STYLE_DIR / "engine"
sys.path.insert(0, str(TOOLS_DIR))
import audio_lib as lib

SR = lib.SR


def db(x: float) -> float:
    return 10.0 ** (x / 20.0)


def load_vo(vo_path: Path, n_samples: int) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(vo_path), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True,
        check=True,
    ).stdout
    arr = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
    if len(arr) >= n_samples:
        return arr[:n_samples]
    return np.pad(arr, ((0, n_samples - len(arr)), (0, 0)))


def extract_events(ep: Path) -> dict:
    events_path = ep / "build" / "events.json"
    events_path.parent.mkdir(parents=True, exist_ok=True)
    env = os.environ.copy()
    env["EP"] = str(ep)
    env["PYTHONUTF8"] = "1"
    r = subprocess.run(
        ["node", str(ENGINE_DIR / "render.js"), "events", str(events_path)],
        cwd=str(ENGINE_DIR),
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if r.returncode != 0:
        if events_path.exists():
            print(f"[WARN] render.js events failed (rc={r.returncode}), using cached {events_path}")
        else:
            raise RuntimeError(f"Failed to extract events from {ep}: {r.stderr or r.stdout}")
    return json.loads(events_path.read_text(encoding="utf-8"))


def build_default_tracks(dur: float, events: list[dict]) -> tuple[np.ndarray, np.ndarray]:
    n = int(round(dur * SR))
    mus = np.zeros((n, 2), dtype=np.float32)
    fx = np.zeros((n, 2), dtype=np.float32)

    # Playful marimba/pluck bed (up to 180 s)
    if not 0 < dur <= 180:
        raise ValueError(f"Expected duration in (0, 180], got {dur}")
    notes = [220.0, 329.63, 261.63, 392.0, 293.66, 349.23, 261.63, 329.63]
    for i, at in enumerate(np.arange(0.0, dur, 0.5)):
        step_d = min(0.5, dur - at)
        t = lib.t_(step_d)
        if len(t) < 2:
            continue
        f = notes[i % len(notes)]
        tone = np.sin(2 * np.pi * f * t) + 0.24 * np.sin(4 * np.pi * f * t)
        env = np.minimum(1, t / 0.012) * np.exp(-7.5 * t) * np.minimum(1, (t[-1] - t) / 0.04)
        lib.add(mus, tone * env, float(at), 0.14, pan=-0.15 if i % 2 == 0 else 0.15)
        if i % 4 == 0:
            bass_t = lib.t_(min(1.0, dur - at))
            bass = np.sin(2 * np.pi * (f * 0.5) * bass_t) * np.minimum(1, bass_t / 0.02) * np.exp(-3.0 * bass_t)
            lib.add(mus, bass, float(at), 0.16)

    silences = []
    for e in events:
        kind = e.get("type", "")
        at = float(e.get("t", 0.0))
        g = float(e.get("gain", e.get("v", 1.0)))
        if kind == "silence":
            silences.append((at, at + float(e.get("d", 0.4))))
            continue
        if kind == "pop":
            lib.add(fx, lib.pop(), at, 0.35 * g)
        elif kind == "tick":
            lib.add(fx, lib.click(1.3), at, 0.40 * g, pan=0.2)
        elif kind == "whoosh":
            lib.add(fx, lib.whoosh(float(e.get("d", 0.4))), max(0.0, at - 0.15), 0.45 * g)
        elif kind == "thump":
            lib.add(fx, lib.thump(1, 85), at, 0.65 * g)
        elif kind == "ding":
            lib.add(fx, lib.ding(), at, 0.30 * g)
        elif kind == "growl":
            lib.add(fx, lib.growl(float(e.get("d", 0.9))), at, 0.50 * g, pan=0.35)
        elif kind == "heart":
            lib.add(fx, lib.heartbeat(), at, 0.45 * g)
        elif kind == "stinger":
            lib.add(fx, lib.thump(1, 45), at, 0.85 * g)
            lib.add(fx, lib.lp(lib.noise(0.6), 900) * lib.env_exp(0.6, 0.12), at, 0.45 * g)
            lib.add(fx, lib.whoosh(0.25), max(0.0, at - 0.12), 0.28 * g)
        elif kind == "riser":
            lib.add(fx, lib.riser(float(e.get("d", 0.7))), at, 0.35 * g)
        elif kind == "wind":
            lib.add(fx, lib.wind(max(0.2, dur - at)), at, 0.18 * g)

    # Apply silence windows cleanly
    for s0_t, s1_t in silences:
        s0 = max(0, min(n, int(s0_t * SR)))
        s1 = max(s0, min(n, int(s1_t * SR)))
        fade = min(480, s0)
        if fade > 0:
            mus[s0 - fade:s0] *= np.linspace(1, 0, fade)[:, None]
            fx[s0 - fade:s0] *= np.linspace(1, 0, fade)[:, None]
        mus[s0:s1] = 0
        fx[s0:s1] = 0

    return mus, fx


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if len(sys.argv) < 2:
        sys.exit("Usage: python audio.py <episode_dir>")
    ep = Path(sys.argv[1]).resolve()
    pj_path = ep / "project.json"
    pj = json.loads(pj_path.read_text(encoding="utf-8")) if pj_path.exists() else {}
    acfg = pj.get("audio", {})

    data = extract_events(ep)
    dur = float(data["dur"])
    events = data.get("ev", [])
    n = int(round(dur * SR))

    custom_py = ep / "audio_custom.py"
    if custom_py.exists():
        spec = importlib.util.spec_from_file_location("audio_custom", str(custom_py))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        mus, fx = mod.build_tracks(dur, events, lib)
        mus = np.asarray(mus, dtype=np.float32)[:n]
        fx = np.asarray(fx, dtype=np.float32)[:n]
        if len(mus) < n:
            mus = np.pad(mus, ((0, n - len(mus)), (0, 0)))
        if len(fx) < n:
            fx = np.pad(fx, ((0, n - len(fx)), (0, 0)))
        print(f"audio: using custom score {custom_py.name}")
    else:
        mus, fx = build_default_tracks(dur, events)

    vo_path = next((ep / name for name in ("vo.wav", "vo.mp3") if (ep / name).exists()), None)
    if vo_path:
        vo = load_vo(vo_path, n)
        sfx_gain = db(float(acfg.get("sfx_db", -10)))
        mus_gain = db(float(acfg.get("music_db", -22)))
        mix_music = vo + fx * sfx_gain + mus * mus_gain
        mix_nomusic = vo + fx * sfx_gain
        print(f"audio: VO mode ({vo_path.name}, sfx={acfg.get('sfx_db', -10)}dB, music={acfg.get('music_db', -22)}dB)")
    else:
        mix_music = mus + fx
        mix_nomusic = fx.copy()
        print("audio: instrumental mode (no vo.wav/vo.mp3 found)")

    fo = min(int(0.45 * SR), n)
    if fo > 0:
        fade = np.linspace(1, 0, fo)[:, None]
        mix_music[-fo:] *= fade
        mix_nomusic[-fo:] *= fade

    mix_music = np.stack([lib.limit(mix_music[:, 0], 0.55), lib.limit(mix_music[:, 1], 0.55)], axis=1).astype(np.float32)
    mix_nomusic = np.stack([lib.limit(mix_nomusic[:, 0], 0.55), lib.limit(mix_nomusic[:, 1], 0.55)], axis=1).astype(np.float32)

    out_dir = ep / "build"
    out_dir.mkdir(parents=True, exist_ok=True)
    sf.write(str(out_dir / "mix_music.wav"), mix_music, SR)
    sf.write(str(out_dir / "mix_nomusic.wav"), mix_nomusic, SR)
    print(f"audio -> {out_dir / 'mix_music.wav'} & mix_nomusic.wav ({dur:.2f}s)")


if __name__ == "__main__":
    main()
