"""Comic SFX + BGM mixer for comic-toon episodes.
Usage: python audio.py <episode_dir>

Reads <ep>/build/events.json (via engine/render.js events), synthesizes comic SFX,
loads an optional single channel BGM track (`channels/<id>/music/bgm.*`) or falls back
cleanly to the 100% copyright-free procedural comedy marimba bed, mixes with <ep>/vo.wav
(if present), and writes <ep>/build/mix_music.wav and <ep>/build/mix_nomusic.wav (48 kHz stereo).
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
WHATIF_TOOLS = STYLE_DIR.parent / "whatif-flat" / "tools"
sys.path.insert(0, str(WHATIF_TOOLS))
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
            raise RuntimeError(f"Failed to extract events: {r.stderr or r.stdout}")
    return json.loads(events_path.read_text(encoding="utf-8"))


# ---- Specialized Comic Cartoon SFX ----

def sfx_snap(v=1.0):
    """Crisp frozen crack + cartoon pop snap."""
    d = 0.22
    tt = lib.t_(d)
    crack = lib.bp(lib.noise(d), 1400, 6500) * lib.env_exp(d, 0.012)
    f = 1150 * np.exp(-10.0 * tt) + 210
    twang = np.sin(2 * np.pi * np.cumsum(f) / SR) * lib.env_exp(d, 0.045)
    return lib.norm(crack * 0.9 + twang * 0.75) * v


def sfx_jab(v=1.0):
    """Sharp syringe poke + rubbery comic squeak/boing."""
    d = 0.28
    tt = lib.t_(d)
    poke = lib.hp(lib.noise(d), 2200) * lib.env_exp(d, 0.006)
    f = 420 + 680 * np.sin(np.pi * np.clip(tt / 0.12, 0, 1))
    squeak = np.sin(2 * np.pi * np.cumsum(f) / SR) * lib.env_exp(d, 0.065)
    return lib.norm(poke * 0.8 + squeak * 0.85) * v


def sfx_slice(d=0.45, v=1.0):
    """Metallic surgical scalpel zip along skin."""
    tt = lib.t_(d)
    n = lib.noise(d)
    env = np.sin(np.pi * tt / d) ** 1.2
    zip_s = lib.bp(n, 2400, 7500) * env
    ring = np.sin(2 * np.pi * (2800 - 900 * tt / d) * tt) * env * 0.25
    return lib.norm(zip_s * 0.9 + ring) * v


def sfx_smoke_fight(d=1.35, v=1.0):
    """Classic comic transformation cloud: poof burst + slap/thwack hits + pop finish."""
    n = int(round(d * SR))
    out = np.zeros(n, dtype=np.float32)

    def place(sig, at, gain=1.0):
        i0 = max(0, int(round(at * SR)))
        i1 = min(n, i0 + len(sig))
        if i1 > i0:
            out[i0:i1] += sig[: i1 - i0] * gain

    # Opening poof
    pt = lib.t_(0.22)
    poof = lib.lp(lib.noise(0.22), 1200) * np.exp(-pt / 0.065)
    place(lib.norm(poof), 0.0, 0.9)

    # Rapid cartoon slaps & thwacks
    slap_times = [0.16, 0.30, 0.44, 0.56, 0.72, 0.86, 1.00]
    for idx, st in enumerate(slap_times):
        if st >= d - 0.14:
            break
        sl = lib.bp(lib.noise(0.09), 900 + idx * 140, 4800) * lib.env_exp(0.09, 0.015)
        th = lib.thump(0.7, 130 + (idx % 3) * 45)[: int(0.09 * SR)]
        place(lib.norm(sl * 0.9 + th * 0.55), st, 0.75 + 0.15 * (idx % 2))

    # Closing comic pop reveal
    place(lib.pop(1.0), max(0.0, d - 0.22), 0.95)
    return lib.norm(out) * v


def sfx_gasp_sting(v=1.0):
    """Comedic surprise chord sting (bouncy cartoon reveal)."""
    d = 0.55
    tt = lib.t_(d)
    freqs = [392.0, 493.88, 587.33, 739.99]
    x = sum(np.sin(2 * np.pi * f * (1 + 0.015 * np.exp(-15 * tt)) * tt) for f in freqs)
    env = np.minimum(1.0, tt / 0.008) * np.exp(-5.2 * tt)
    return lib.norm(x * env) * v


def sfx_splash(v=1.0):
    """Watery plop chirp + frothy comic splash burst."""
    d = 0.38
    tt = lib.t_(d)
    f = 320 + 640 * np.clip(tt / 0.14, 0, 1) ** 0.7
    plop = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.065)
    froth = lib.bp(lib.noise(d), 750, 3600) * np.minimum(1.0, tt / 0.015) * np.exp(-tt / 0.095)
    return lib.norm(plop * 0.85 + froth * 0.9) * v


def sfx_bubbles(d=2.2, v=1.0):
    """Playful simmering acid bloops staggered across duration d."""
    n = int(round(d * SR))
    out = np.zeros(n, dtype=np.float32)
    rng = np.random.default_rng(19)
    count = max(8, int(round(d * 6.0)))
    for i in range(count):
        at = float(rng.uniform(0.0, max(0.05, d - 0.14)))
        bd = float(rng.uniform(0.075, 0.13))
        bt = lib.t_(bd)
        f0 = float(rng.uniform(250, 460))
        f1 = f0 + float(rng.uniform(280, 440))
        f = f0 + (f1 - f0) * (bt / bd) ** 0.65
        bloop = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * bt / bd) ** 1.2
        i0 = int(round(at * SR))
        i1 = min(n, i0 + len(bloop))
        if i1 > i0:
            out[i0:i1] += bloop[: i1 - i0] * float(rng.uniform(0.55, 1.0))
    return lib.norm(out) * v


def sfx_stomach_rumble(d=1.0, v=1.0):
    """Soft comic low stomach gurgle + 2 tiny bloops."""
    n = int(round(d * SR))
    out = lib.growl(d, 0.85)[:n].copy()
    if len(out) < n:
        out = np.pad(out, (0, n - len(out)))
    for at, f0 in [(0.24, 210), (0.62, 260)]:
        bd = 0.11
        bt = lib.t_(bd)
        bl = np.sin(2 * np.pi * np.cumsum(f0 + 180 * bt / bd) / SR) * np.sin(np.pi * bt / bd)
        i0 = int(round(at * SR))
        i1 = min(n, i0 + len(bl))
        if i1 > i0:
            out[i0:i1] += bl[: i1 - i0] * 0.45
    return lib.norm(out) * v


def sfx_blood_rush(d=8.0, v=1.0):
    """Subtle rushing bloodstream rollercoaster bed with smooth 2.2 Hz wave."""
    d = max(0.6, d)
    tt = lib.t_(d)
    noise = lib.bp(lib.noise(d), 280, 1400)
    mod = 0.68 + 0.32 * np.sin(2 * np.pi * 2.2 * tt)
    fi = np.minimum(1.0, tt / 0.25)
    fo = np.minimum(1.0, (tt[-1] - tt) / 0.25)
    return lib.norm(noise * mod * fi * fo) * v


def sfx_boing(v=1.0):
    """Bouncy cartoon spring twang."""
    d = 0.32
    tt = lib.t_(d)
    f = 180 + 290 * np.clip(tt / 0.12, 0, 1) + 42 * np.sin(2 * np.pi * 16 * tt)
    x = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * lib.env_exp(d, 0.10)
    return lib.norm(x) * v


def sfx_slide_whistle_down(d=0.42, v=1.0):
    """Comedic descending slide whistle for resigned / deflation beats."""
    tt = lib.t_(d)
    f = 760.0 * ((230.0 / 760.0) ** (tt / d))
    env = np.minimum(1.0, tt / 0.015) * np.minimum(1.0, (tt[-1] - tt) / 0.04)
    wh = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.12 * lib.bp(lib.noise(d), 500, 1600)
    return lib.norm(wh * env) * v


def sfx_alarm_pulse(d=6.0, v=1.0):
    """Soft pulsing pain-alarm beeper with abrupt clean 15ms cut at end."""
    d = max(0.3, d)
    n = int(round(d * SR))
    out = np.zeros(n, dtype=np.float32)
    step = 0.48
    pd = 0.19
    pt = lib.t_(pd)
    penv = np.minimum(1.0, pt / 0.012) * np.minimum(1.0, (pd - pt) / 0.03)
    for idx, at in enumerate(np.arange(0.0, d, step)):
        freq = 860.0 if idx % 2 == 0 else 640.0
        tone = (np.sin(2 * np.pi * freq * pt) + 0.18 * np.sin(4 * np.pi * freq * pt)) * penv
        i0 = int(round(at * SR))
        i1 = min(n, i0 + len(tone))
        if i1 > i0:
            out[i0:i1] += tone[: i1 - i0]
    fade = min(int(0.015 * SR), n // 4)
    if fade > 0:
        out[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
    return lib.norm(out) * v


def sfx_switch_on(v=1.0):
    """Crisp mechanical switch snap ON + tiny rising chirp."""
    d = 0.14
    n = int(round(d * SR))
    out = np.zeros(n, dtype=np.float32)
    clk = lib.click(1.18, 1.0)
    out[: min(n, len(clk))] += clk[: min(n, len(clk))]
    ct = lib.t_(0.055)
    f = 600 + 320 * (ct / 0.055)
    chirp = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * ct / 0.055)
    i0 = int(0.018 * SR)
    i1 = min(n, i0 + len(chirp))
    out[i0:i1] += chirp[: i1 - i0] * 0.65
    return lib.norm(out) * v


def sfx_switch_off(v=1.0):
    """Ultra-satisfying mechanical toggle switch snap OFF + rapid power-down drop."""
    d = 0.18
    n = int(round(d * SR))
    out = np.zeros(n, dtype=np.float32)
    clk = lib.click(0.82, 1.0)
    out[: min(n, len(clk))] += clk[: min(n, len(clk))]
    ct = lib.t_(0.095)
    f = 860.0 * ((210.0 / 860.0) ** (ct / 0.095))
    drop = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.exp(-ct / 0.045)
    i0 = int(0.012 * SR)
    i1 = min(n, i0 + len(drop))
    out[i0:i1] += drop[: i1 - i0] * 0.78
    return lib.norm(out) * v


def sfx_sparkle(v=1.0):
    """Bright relief chime arpeggio."""
    d = 0.65
    n = int(round(d * SR))
    out = np.zeros(n, dtype=np.float32)
    for i, freq in enumerate([1046.5, 1318.5, 1568.0, 2093.0]):
        at = i * 0.065
        td = max(0.18, d - at)
        tt = lib.t_(td)
        ch = (np.sin(2 * np.pi * freq * tt) + 0.22 * np.sin(4 * np.pi * freq * tt)) * np.minimum(1.0, tt / 0.004) * np.exp(-tt / 0.14)
        i0 = int(round(at * SR))
        i1 = min(n, i0 + len(ch))
        if i1 > i0:
            out[i0:i1] += ch[: i1 - i0] * (0.95 - i * 0.12)
    return lib.norm(out) * v


def sfx_page_pop(v=1.0):
    """Crisp storybook card pop-in (soft air puff + warm wood click)."""
    d = 0.16
    n = int(round(d * SR))
    out = np.zeros(n, dtype=np.float32)
    pt = lib.t_(0.09)
    puff = lib.bp(lib.noise(0.09), 900, 3200) * np.sin(np.pi * pt / 0.09) * 0.45
    out[: len(puff)] += puff
    clk = lib.click(0.95, 1.0)
    i0 = int(0.015 * SR)
    i1 = min(n, i0 + len(clk))
    out[i0:i1] += clk[: i1 - i0] * 0.85
    return lib.norm(out) * v


def sfx_record_scratch(v=1.0):
    """Quick funny comic halt sting (zip-wrrt)."""
    d = 0.28
    tt = lib.t_(d)
    f = 950 - 760 * np.sin(np.pi * np.clip(tt / d, 0, 1) * 0.85) + 120 * np.sin(2 * np.pi * 38 * tt)
    saw = np.arcsin(np.sin(2 * np.pi * np.cumsum(np.maximum(60, f)) / SR)) * (2 / np.pi)
    ns = lib.bp(lib.noise(d), 1100, 5200) * 0.42
    env = np.minimum(1.0, tt / 0.008) * np.minimum(1.0, (d - tt) / 0.03)
    return lib.norm((saw * 0.65 + ns) * env) * v


def build_default_tracks(dur: float, events: list[dict]) -> tuple[np.ndarray, np.ndarray]:
    n = int(round(dur * SR))
    mus = np.zeros((n, 2), dtype=np.float32)
    fx = np.zeros((n, 2), dtype=np.float32)

    # Lighthearted bouncy medical-comedy marimba/pizzicato groove
    notes = [261.63, 329.63, 392.00, 329.63, 293.66, 349.23, 440.00, 392.00]
    step = 0.42
    for i, at in enumerate(np.arange(0.0, dur, step)):
        sd = min(step, dur - at)
        t = lib.t_(sd)
        if len(t) < 2:
            continue
        f = notes[i % len(notes)]
        tone = np.sin(2 * np.pi * f * t) + 0.22 * np.sin(4 * np.pi * f * t)
        env = np.minimum(1, t / 0.008) * np.exp(-9.0 * t) * np.minimum(1, (t[-1] - t) / 0.03)
        lib.add(mus, tone * env, float(at), 0.14, pan=-0.18 if i % 2 == 0 else 0.18)
        if i % 2 == 0:
            bt = lib.t_(min(0.65, dur - at))
            bass = np.sin(2 * np.pi * (f * 0.5) * bt) * np.minimum(1, bt / 0.012) * np.exp(-5.5 * bt)
            lib.add(mus, bass, float(at), 0.16)

    for e in events:
        kind = e.get("type", "")
        at = float(e.get("t", 0.0))
        g = float(e.get("gain", e.get("v", 1.0)))
        if kind == "wind":
            lib.add(fx, lib.wind(float(e.get("d", 1.2))), at, 0.26 * g)
        elif kind == "snap":
            lib.add(fx, sfx_snap(), at, 0.78 * g)
        elif kind == "thud":
            lib.add(fx, lib.thump(1.0, 95), at, 0.62 * g, pan=0.25)
        elif kind == "pop":
            lib.add(fx, lib.pop(), at, 0.45 * g)
        elif kind == "jab":
            lib.add(fx, sfx_jab(), at, 0.75 * g)
        elif kind == "slice":
            lib.add(fx, sfx_slice(float(e.get("d", 0.48))), at, 0.58 * g)
        elif kind == "smoke_fight":
            lib.add(fx, sfx_smoke_fight(float(e.get("d", 1.35))), at, 0.85 * g)
        elif kind == "gasp_sting":
            lib.add(fx, sfx_gasp_sting(), at, 0.55 * g)
        elif kind == "whoosh":
            lib.add(fx, lib.whoosh(float(e.get("d", 0.35))), max(0.0, at - 0.12), 0.42 * g)
        elif kind == "ding":
            lib.add(fx, lib.ding(), at, 0.32 * g)
        elif kind == "splash":
            lib.add(fx, sfx_splash(), at, 0.72 * g)
        elif kind == "bubbles":
            lib.add(fx, sfx_bubbles(float(e.get("d", 2.2))), at, 0.55 * g)
        elif kind == "stomach_rumble":
            lib.add(fx, sfx_stomach_rumble(float(e.get("d", 1.0))), at, 0.62 * g)
        elif kind == "blood_rush":
            lib.add(fx, sfx_blood_rush(float(e.get("d", 8.0))), at, 0.45 * g)
        elif kind == "boing":
            lib.add(fx, sfx_boing(), at, 0.62 * g)
        elif kind == "slide_whistle_down":
            lib.add(fx, sfx_slide_whistle_down(float(e.get("d", 0.42))), at, 0.58 * g)
        elif kind == "alarm_pulse":
            lib.add(fx, sfx_alarm_pulse(float(e.get("d", 6.0))), at, 0.42 * g)
        elif kind == "switch_on":
            lib.add(fx, sfx_switch_on(), at, 0.72 * g)
        elif kind == "switch_off":
            lib.add(fx, sfx_switch_off(), at, 0.90 * g)
        elif kind == "sparkle":
            lib.add(fx, sfx_sparkle(), at, 0.52 * g)
        elif kind == "page_pop":
            lib.add(fx, sfx_page_pop(), at, 0.62 * g)
        elif kind == "record_scratch":
            lib.add(fx, sfx_record_scratch(), at, 0.58 * g)

    return mus, fx


AUDIO_EXTS = (".mp3", ".wav", ".m4a", ".ogg", ".flac")


def detect_channel_dir(ep: Path, pj: dict) -> Path | None:
    if ep.parent.name == "episodes" and (ep.parent.parent / "channel.json").exists():
        return ep.parent.parent
    ch = pj.get("channel")
    if isinstance(ch, str) and ch.strip():
        cand = STYLE_DIR.parents[1] / "channels" / ch.strip()
        if cand.exists():
            return cand
    return None


def _find_audio_file(base_dir: Path, raw_rel: str | None, default_stem: str) -> Path | None:
    if raw_rel:
        p = Path(raw_rel)
        if not p.is_absolute():
            p = base_dir / p
        if p.is_file():
            return p
    for ext in AUDIO_EXTS:
        cand = base_dir / "music" / f"{default_stem}{ext}"
        if cand.is_file():
            return cand
    return None


def resolve_channel_bgm(ep: Path, pj: dict, ch_dir: Path | None) -> tuple[Path | None, float, float]:
    ch_meta = {}
    if ch_dir and (ch_dir / "channel.json").exists():
        try:
            ch_meta = json.loads((ch_dir / "channel.json").read_text(encoding="utf-8"))
        except Exception:
            ch_meta = {}
    acfg = pj.get("audio", {})
    ch_mus = ch_meta.get("music", {}) if isinstance(ch_meta.get("music"), dict) else {}
    ep_mus = pj.get("music", {}) if isinstance(pj.get("music"), dict) else {}

    crossfade_s = float(ep_mus.get("loop_crossfade_s", ch_mus.get("loop_crossfade_s", 0.6)))
    default_db = float(acfg.get("music_db", -23.0))
    bgm_db = float(ep_mus.get("db", ch_mus.get("db", -22.0)))

    # 1. Episode override
    ep_rel = ep_mus.get("file")
    if ep_rel:
        ep_file = _find_audio_file(ep, ep_rel, "bgm")
        if ep_file:
            return ep_file, bgm_db, crossfade_s
    # 2. Optional channel-level bgm file
    if ch_dir:
        ch_file = _find_audio_file(ch_dir, ch_mus.get("file"), "bgm")
        if ch_file:
            return ch_file, bgm_db, crossfade_s
    return None, default_db, crossfade_s


def load_looped_bgm(path: Path, n_samples: int, crossfade_s: float = 0.6) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True,
        check=True,
    ).stdout
    src = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
    if len(src) == 0:
        return np.zeros((n_samples, 2), dtype=np.float32)

    # Normalize track RMS so YT Audio Library / Meta Sound Collection tracks sit evenly under VO
    rms = float(np.sqrt(np.mean(src ** 2) + 1e-12))
    gain = float(np.clip(0.14 / max(rms, 1e-5), 0.15, 4.0))
    src = np.clip(src * gain, -0.95, 0.95)

    if len(src) >= n_samples:
        return src[:n_samples]

    xf = min(int(round(max(0.0, crossfade_s) * SR)), len(src) // 4)
    out = src.copy()
    while len(out) < n_samples:
        if xf > 0:
            fade_out = np.linspace(1.0, 0.0, xf, dtype=np.float32)[:, None]
            fade_in = np.linspace(0.0, 1.0, xf, dtype=np.float32)[:, None]
            overlap = out[-xf:] * fade_out + src[:xf] * fade_in
            out = np.concatenate([out[:-xf], overlap, src[xf:]], axis=0)
        else:
            out = np.concatenate([out, src], axis=0)
    return out[:n_samples]


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if len(sys.argv) < 2:
        sys.exit("Usage: python audio.py <episode_dir>")
    ep = Path(sys.argv[1]).resolve()
    pj_path = ep / "project.json"
    pj = json.loads(pj_path.read_text(encoding="utf-8")) if pj_path.exists() else {}
    acfg = pj.get("audio", {})
    ch_dir = detect_channel_dir(ep, pj)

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
    else:
        mus, fx = build_default_tracks(dur, events)

    mus = np.asarray(mus, dtype=np.float32)[:n]
    fx = np.asarray(fx, dtype=np.float32)[:n]
    if len(mus) < n:
        mus = np.pad(mus, ((0, n - len(mus)), (0, 0)))
    if len(fx) < n:
        fx = np.pad(fx, ((0, n - len(fx)), (0, 0)))

    # Resolve optional single BGM override; otherwise use copyright-free procedural marimba synth
    bgm_path, bgm_db, bgm_xf = resolve_channel_bgm(ep, pj, ch_dir)
    if bgm_path:
        bgm = load_looped_bgm(bgm_path, n, crossfade_s=bgm_xf)
        print(f"[BGM] custom: {bgm_path.name} ({bgm_db:+.1f} dB, xf={bgm_xf:.1f}s)")
    else:
        bgm = mus
        print(f"[BGM] procedural marimba synth ({bgm_db:+.1f} dB — 100% copyright-free)")

    vo_path = next((ep / name for name in ("vo.wav", "vo.mp3") if (ep / name).exists()), None)
    if vo_path:
        vo = load_vo(vo_path, n)
        sfx_gain = db(float(acfg.get("sfx_db", -9)))
        mix_music = vo + fx * sfx_gain + bgm * db(bgm_db)
        mix_nomusic = vo + fx * sfx_gain
        print(f"audio: VO mode ({vo_path.name}, sfx={acfg.get('sfx_db', -9)}dB, music={bgm_db}dB)")
    else:
        mix_music = bgm + fx
        mix_nomusic = fx.copy()
        print("audio: instrumental mode")

    fo = min(int(0.4 * SR), n)
    if fo > 0:
        fade = np.linspace(1, 0, fo)[:, None]
        mix_music[-fo:] *= fade
        mix_nomusic[-fo:] *= fade

    def finalize(arr: np.ndarray) -> np.ndarray:
        return np.stack([lib.limit(arr[:, 0], 0.65), lib.limit(arr[:, 1], 0.65)], axis=1).astype(np.float32)

    mix_music = finalize(mix_music)
    mix_nomusic = finalize(mix_nomusic)

    out_dir = ep / "build"
    out_dir.mkdir(parents=True, exist_ok=True)
    sf.write(str(out_dir / "mix_music.wav"), mix_music, SR)
    sf.write(str(out_dir / "mix_nomusic.wav"), mix_nomusic, SR)
    print(f"audio -> {out_dir / 'mix_music.wav'} & mix_nomusic.wav ({dur:.2f}s)")


if __name__ == "__main__":
    main()
