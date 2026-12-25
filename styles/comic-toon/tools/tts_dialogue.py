"""Multi-voice Thai dialogue TTS + lip-sync envelope + pop-caption timing for comic-toon.
Usage:
  python tts_dialogue.py <episode_dir> [L01 L03 ...] [--all] [--dry-run] [--no-align]

Reads <ep>/dialogue.json, synthesizes each line with Gemini 3.8 TTS using its own
speaker voice/style (cached in <ep>/vo/<id>.wav), trims dead air cleanly via
asr_faster.voiced_span, stitches 48 kHz stereo <ep>/vo.wav & <ep>/vo.mp3, extracts
30 fps per-speaker normalized RMS envelopes into <ep>/build/lipsync.json, and
writes clean typo-free pop-caption timings to <ep>/build/dialogue_timing.json.
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

TOOLS_DIR = Path(__file__).resolve().parent
SHARED_TOOLS = TOOLS_DIR.parents[2] / "shared" / "tools"
sys.path.insert(0, str(SHARED_TOOLS))

import gemini_tts as gtts
import asr_faster

SR = 48000
FPS = 30


def load_wav_mono_48k(wav_path: Path, speed: float = 1.0) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-i", str(wav_path)]
    if abs(speed - 1.0) > 0.01:
        sp = max(0.75, min(1.5, float(speed)))
        cmd.extend(["-af", f"atempo={sp:.4f}"])
    cmd.extend(["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"])
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def rms_envelope_30fps(seg: np.ndarray, total_frames: int, start_frame: int) -> list[float]:
    hop = SR // FPS  # 1600 samples per frame at 48kHz
    out = np.zeros(total_frames, dtype=np.float32)
    n_seg_frames = len(seg) // hop
    if n_seg_frames <= 0:
        return [0.0] * total_frames
    rms = np.sqrt(np.mean(seg[: n_seg_frames * hop].reshape(n_seg_frames, hop) ** 2, axis=1) + 1e-12)
    p95 = max(float(np.percentile(rms, 95)), 1e-4)
    norm = np.clip((rms - p95 * 0.08) / (p95 * 0.92), 0.0, 1.0)
    # Mild smoothing for natural jaw movement
    smoothed = np.zeros_like(norm)
    for i in range(len(norm)):
        prev = smoothed[i - 1] if i > 0 else 0.0
        target = float(norm[i])
        coeff = 0.72 if target > prev else 0.45
        smoothed[i] = prev + (target - prev) * coeff
    end_f = min(total_frames, start_frame + len(smoothed))
    span = max(0, end_f - start_frame)
    if span > 0:
        out[start_frame:end_f] = smoothed[:span]
    return [round(float(x), 3) for x in out]


def distribute_captions(tokens: list[str], t0: float, t1: float, color: str | None = None, speaker: str = "") -> list[dict]:
    if not tokens:
        return []
    dur = max(0.15, t1 - t0)
    # Weight slightly by character length (excluding Thai combining marks roughly)
    weights = [max(1.8, len([c for c in tok if not ("\u0e31" <= c <= "\u0e3a" or "\u0e47" <= c <= "\u0e4e")])) for tok in tokens]
    total_w = sum(weights)
    caps = []
    cur = t0
    for i, (tok, w) in enumerate(zip(tokens, weights)):
        dt = dur * (w / total_w)
        nxt = t1 if i == len(tokens) - 1 else cur + dt
        entry = {
            "text": tok,
            "t0": round(cur, 3),
            "t1": round(nxt, 3),
            "speaker": speaker,
        }
        if color:
            entry["color"] = color
        caps.append(entry)
        cur = nxt
    return caps


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="Multi-voice Thai dialogue TTS & lipsync for comic-toon")
    ap.add_argument("episode", help="Episode folder containing dialogue.json")
    ap.add_argument("only", nargs="*", help="Optional line IDs to regenerate (e.g. L01 L03)")
    ap.add_argument("--all", action="store_true", help="Regenerate all lines")
    ap.add_argument("--dry-run", action="store_true", help="Print plan without calling API")
    ap.add_argument("--no-align", action="store_true", help="Skip whisper check")
    args = ap.parse_args()

    ep = Path(args.episode).resolve()
    dlg_path = ep / "dialogue.json"
    if not dlg_path.exists():
        sys.exit(f"Missing {dlg_path}")
    dlg = json.loads(dlg_path.read_text(encoding="utf-8"))
    model = dlg.get("model", "gemini-3.8-flash-lite-tts")
    lines = dlg.get("lines", [])
    if not lines:
        sys.exit("dialogue.json contains no lines.")

    vo_dir = ep / "vo"
    vo_dir.mkdir(parents=True, exist_ok=True)
    only_set = {x.upper() for x in args.only}

    pacing = str(dlg.get("pacing", "standard")).lower()
    ending = str(dlg.get("ending", "standard")).lower()
    default_pre_gap = float(dlg.get("default_pre_gap", 0.05 if pacing == "tight" else 0.15))
    default_post_gap = float(dlg.get("default_post_gap", 0.07 if pacing == "tight" else 0.25))
    lead_pad = 0.025 if pacing == "tight" else 0.04
    trail_pad = 0.035 if pacing == "tight" else 0.06

    print(f"[{'DRY-RUN' if args.dry_run else 'TTS'}] model={model} | pacing={pacing} | ending={ending} | lines={len(lines)} | out={vo_dir}")
    for ln in lines:
        wav = vo_dir / f"{ln['id']}.wav"
        print(f"  {ln['id']} [{ln['speaker']}:{ln['voice']}] cached={wav.exists()} text={ln['text']!r}")
    if args.dry_run:
        return

    need_api = [
        ln for ln in lines
        if args.all or (ln["id"].upper() in only_set) or not (vo_dir / f"{ln['id']}.wav").exists()
    ]
    if need_api:
        api_key = gtts.load_api_key()
        if not api_key:
            sys.exit(
                "GEMINI_API_KEY is not set.\n"
                "Set GEMINI_API_KEY in environment or G:\\Reel\\.env"
            )
        client = gtts.make_client(api_key)
        for ln in need_api:
            wav_path = vo_dir / f"{ln['id']}.wav"
            print(f"  synthesizing {ln['id']} ({ln['speaker']} / {ln['voice']}) ...", flush=True)
            wav_bytes = gtts.synthesize_wav(
                client,
                text=ln["text"],
                model=ln.get("model", model),
                voice=ln["voice"],
                style=ln.get("style", ""),
            )
            wav_path.write_bytes(wav_bytes)
            print(f"    -> {wav_path.name} ({len(wav_bytes):,} bytes)", flush=True)

    # Assemble timeline using trimmed voiced spans + exact pre_gap / post_gap
    cursor = 0.0
    placed = []
    segs = []
    for idx, ln in enumerate(lines):
        wav_path = vo_dir / f"{ln['id']}.wav"
        speed = float(ln.get("speed", 1.0))
        pcm = load_wav_mono_48k(wav_path, speed=speed)
        s0, s1, _ = asr_faster.voiced_span(wav_path, thr_db=-40.0)
        if abs(speed - 1.0) > 0.01:
            sp = max(0.75, min(1.5, speed))
            s0 /= sp
            s1 /= sp
        # Keep tiny safe pad so plosives/breaths stay crisp; optional per-line trim_start / trim_end
        t_start = float(ln.get("trim_start", 0.0))
        t_end = float(ln.get("trim_end", 0.0))
        i0 = max(0, int((s0 - lead_pad + t_start) * SR))
        i1 = min(len(pcm), int((s1 + trail_pad - t_end) * SR))
        trimmed = pcm[i0:i1]
        if len(trimmed) < int(0.1 * SR):
            trimmed = pcm
        # Gentle de-click fade (crisp 8ms on tight loop edges, 12ms otherwise)
        is_loop_edge = (idx == 0 and float(ln.get("pre_gap", 1.0)) == 0.0) or (
            idx == len(lines) - 1 and ending == "loop" and t_end > 0
        )
        fade_s = 0.008 if is_loop_edge else 0.012
        fade = min(int(fade_s * SR), len(trimmed) // 4)
        if fade > 0:
            trimmed[:fade] *= np.linspace(0.0, 1.0, fade, dtype=np.float32)
            trimmed[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)

        if idx == 0 and "pre_gap" not in ln and (pacing == "tight" or ending == "loop"):
            pre_gap = 0.03
        else:
            pre_gap = float(ln.get("pre_gap", default_pre_gap))

        if idx == len(lines) - 1 and "post_gap" not in ln and ending in ("loop", "hard_stop"):
            post_gap = 0.0
        else:
            post_gap = float(ln.get("post_gap", default_post_gap))

        t0 = cursor + pre_gap
        dur_line = len(trimmed) / SR
        t1 = t0 + dur_line
        cursor = t1 + post_gap

        placed.append({
            "id": ln["id"],
            "speaker": ln["speaker"],
            "voice": ln["voice"],
            "text": ln["text"],
            "t0": round(t0, 3),
            "t1": round(t1, 3),
            "dur": round(dur_line, 3),
            "pre_gap": round(pre_gap, 3),
            "post_gap": round(post_gap, 3),
            "captions": ln.get("captions") or ln["text"].split(),
            "caption_color": ln.get("caption_color"),
            "pcm_start": int(round(t0 * SR)),
        })
        segs.append((t0, trimmed))

    if "tail_pad" in dlg:
        tail_pad = float(dlg["tail_pad"])
    elif ending == "loop":
        tail_pad = 0.06
    elif ending == "hard_stop" or pacing == "tight":
        tail_pad = 0.22
    else:
        tail_pad = 0.6
    total_dur = round(cursor + tail_pad, 3)
    n_samples = int(round(total_dur * SR))
    full_mono = np.zeros(n_samples, dtype=np.float32)

    # Normalize each speaker segment gently for balanced dialogue loudness
    for (t0, trimmed), info in zip(segs, placed):
        rms = float(np.sqrt(np.mean(trimmed ** 2) + 1e-12))
        gain = np.clip(0.18 / max(rms, 1e-4), 0.35, 3.0)
        adj = np.clip(trimmed * gain, -0.92, 0.92)
        p0 = int(round(t0 * SR))
        p1 = min(n_samples, p0 + len(adj))
        full_mono[p0:p1] += adj[: p1 - p0]
        info["_adj"] = adj

    full_stereo = np.stack([full_mono, full_mono], axis=1)
    out_wav = ep / "vo.wav"
    out_mp3 = ep / "vo.mp3"
    sf.write(str(out_wav), np.clip(full_stereo, -0.98, 0.98), SR)
    gtts.wav_to_mp3(out_wav, out_mp3)
    print(f"stitched -> {out_wav.name} & {out_mp3.name} ({total_dur:.2f}s)")

    # Build 30 fps per-speaker lip-sync envelopes
    total_frames = int(np.ceil(total_dur * FPS)) + 1
    speakers: dict[str, list[float]] = {}
    speaker_names = sorted({p["speaker"] for p in placed})
    for spk in speaker_names:
        speakers[spk] = [0.0] * total_frames
    for info in placed:
        spk = info["speaker"]
        start_f = int(round(info["t0"] * FPS))
        env = rms_envelope_30fps(info.pop("_adj"), total_frames, start_f)
        arr = speakers[spk]
        for fi in range(total_frames):
            if env[fi] > arr[fi]:
                arr[fi] = env[fi]

    build_dir = ep / "build"
    build_dir.mkdir(parents=True, exist_ok=True)
    lipsync_path = build_dir / "lipsync.json"
    lipsync_path.write_text(
        json.dumps({"fps": FPS, "dur": total_dur, "speakers": speakers}, ensure_ascii=False),
        encoding="utf-8",
    )

    # Build pop caption timeline
    all_caps = []
    for info in placed:
        caps = distribute_captions(
            info["captions"],
            info["t0"],
            info["t1"],
            color=info.get("caption_color"),
            speaker=info["speaker"],
        )
        all_caps.extend(caps)

    timing_path = build_dir / "dialogue_timing.json"
    timing_path.write_text(
        json.dumps({"dur": total_dur, "lines": placed, "captions": all_caps}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"timing -> {timing_path}")
    print(f"lipsync -> {lipsync_path} (speakers={speaker_names})")
    for info in placed:
        print(f"  {info['id']} [{info['speaker']:8s}] {info['t0']:5.2f}s -> {info['t1']:5.2f}s  ({info['dur']:.2f}s)  {info['text']}")


if __name__ == "__main__":
    main()
