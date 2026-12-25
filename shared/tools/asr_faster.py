"""Shared faster-whisper ASR & forced-style alignment helper for G:\\Reel.
Keeps downloaded Whisper models in G:\\Reel\\shared\\cache\\whisper (never Drive C).
"""
import difflib
import json
import os
import re
import subprocess
import wave
from pathlib import Path

import numpy as np

SHARED_DIR = Path(__file__).resolve().parent.parent
WHISPER_CACHE = SHARED_DIR / "cache" / "whisper"
_MODEL = None
_MODEL_NAME = None


def get_model(model_name: str | None = None):
    global _MODEL, _MODEL_NAME
    name = model_name or os.environ.get("WHISPER_MODEL", "small")
    if _MODEL is not None and _MODEL_NAME == name:
        return _MODEL
    WHISPER_CACHE.mkdir(parents=True, exist_ok=True)
    from faster_whisper import WhisperModel

    device = "cpu"
    compute_type = "int8"
    try:
        import ctranslate2
        if ctranslate2.get_cuda_device_count() > 0:
            device = "cuda"
            compute_type = "float16"
    except Exception:
        pass

    try:
        _MODEL = WhisperModel(name, device=device, compute_type=compute_type, download_root=str(WHISPER_CACHE))
    except Exception:
        _MODEL = WhisperModel(name, device="cpu", compute_type="int8", download_root=str(WHISPER_CACHE))
    _MODEL_NAME = name
    return _MODEL


def audio_duration(audio_path: str | os.PathLike) -> float:
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(audio_path)],
        capture_output=True, text=True, check=True,
    )
    return float(r.stdout.strip())


def load_pcm16k(audio_path: str | os.PathLike) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(audio_path), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0


def voiced_span(audio_path: str | os.PathLike, thr_db: float = -38.0) -> tuple[float, float, float]:
    x = load_pcm16k(audio_path)
    total = len(x) / 16000.0
    if len(x) < 320:
        return 0.0, total, total
    hop = 320  # 20ms
    n = len(x) // hop
    rms = np.sqrt(np.mean(x[:n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    peak = max(float(np.percentile(rms, 95)), 1e-5)
    thr = max(peak * 0.05, 10 ** (thr_db / 20.0))
    on = np.where(rms >= thr)[0]
    if not len(on):
        return 0.0, total, total
    return max(0.0, on[0] * 0.02), min(total, (on[-1] + 1) * 0.02), total


def transcribe_words(audio_path: str | os.PathLike, language: str = "th") -> list[dict]:
    model = get_model()
    segments, _ = model.transcribe(
        str(audio_path),
        language=language,
        word_timestamps=True,
        temperature=0.0,
        condition_on_previous_text=False,
    )
    words = []
    for seg in segments:
        if getattr(seg, "words", None):
            for w in seg.words:
                txt = (w.word or "").strip()
                if txt:
                    words.append({"word": txt, "start": float(w.start), "end": float(w.end)})
        else:
            txt = (seg.text or "").strip()
            if txt:
                words.append({"word": txt, "start": float(seg.start), "end": float(seg.end)})
    return words


def align_text_to_audio(audio_path: str | os.PathLike, expected_text: str, language: str = "th") -> dict:
    """Return ElevenLabs-compatible character alignment dict for expected_text."""
    t0, t1, total = voiced_span(audio_path)
    chars = list(expected_text)
    if not chars:
        return {"characters": [], "character_start_times_seconds": [], "character_end_times_seconds": []}

    def fallback_spread() -> dict:
        w = np.array([0.35 if c == " " else (0.0 if c in "!?.,…" else 1.0) for c in chars], dtype=float)
        span = max(0.05, t1 - t0)
        pos = np.concatenate([[0.0], np.cumsum(w)]) / max(float(w.sum()), 1e-6) * span + t0
        return {
            "characters": chars,
            "character_start_times_seconds": [round(float(v), 3) for v in pos[:-1]],
            "character_end_times_seconds": [round(float(v), 3) for v in pos[1:]],
        }

    if os.environ.get("NO_WHISPER"):
        return fallback_spread()

    try:
        words = transcribe_words(audio_path, language=language)
    except Exception as e:
        print(f"! faster-whisper failed ({e}); using voiced-span fallback")
        return fallback_spread()

    rc = []
    for wd in words:
        tok = re.sub(r"\s+", "", wd["word"])
        n = max(1, len(tok))
        ws, we = wd["start"], max(wd["start"], wd["end"])
        for i, ch in enumerate(tok):
            rc.append((ch, ws + (we - ws) * i / n, ws + (we - ws) * (i + 1) / n))

    sc = [c for c in expected_text if c != " "]
    if not rc or not sc:
        return fallback_spread()

    rt = "".join(c for c, _, _ in rc)
    st = [None] * len(sc)
    en = [None] * len(sc)
    for a, b, n in difflib.SequenceMatcher(None, "".join(sc), rt, autojunk=False).get_matching_blocks():
        for j in range(n):
            st[a + j] = rc[b + j][1]
            en[a + j] = rc[b + j][2]

    known = [i for i in range(len(sc)) if st[i] is not None]
    if len(known) < 0.35 * len(sc):
        return fallback_spread()

    for i in range(len(sc)):
        if st[i] is None:
            lo = max([j for j in known if j < i], default=None)
            hi = min([j for j in known if j > i], default=None)
            a_t = en[lo] if lo is not None else t0
            b_t = st[hi] if hi is not None else t1
            i0 = lo if lo is not None else -1
            i1 = hi if hi is not None else len(sc)
            st[i] = a_t + (b_t - a_t) * (i - i0 - 1) / max(1, i1 - i0 - 1)
            en[i] = a_t + (b_t - a_t) * min(1.0, (i - i0) / max(1, i1 - i0 - 1))

    # Build monotonic alignment including spaces
    out_s, out_e = [], []
    j = 0
    prev = 0.0
    for c in chars:
        if c == " ":
            s_t = prev
            e_t = prev
        else:
            s_t = max(prev, min(total, float(st[j])))
            e_t = max(s_t, min(total, float(en[j])))
            j += 1
        out_s.append(round(s_t, 3))
        out_e.append(round(e_t, 3))
        prev = e_t

    return {
        "characters": chars,
        "character_start_times_seconds": out_s,
        "character_end_times_seconds": out_e,
    }


def extract_islands(project_dir: str | os.PathLike, language: str = "th", silence_db: str = "-38dB", silence_d: float = 0.18):
    """Detect silence-separated speech islands in PROJECT/vo.* and transcribe via faster-whisper."""
    P = Path(project_dir).resolve()
    vo_files = sorted(f for f in P.iterdir() if f.is_file() and f.name.startswith("vo."))
    if not vo_files:
        raise FileNotFoundError(f"No vo.* file found in {P}")
    vo = vo_files[0]

    build = P / "build"
    build.mkdir(parents=True, exist_ok=True)
    wav16 = build / "vo16.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(vo), "-ac", "1", "-ar", "16000", str(wav16)], check=True)

    log = subprocess.run(
        ["ffmpeg", "-i", str(wav16), "-af", f"silencedetect=n={silence_db}:d={silence_d}", "-f", "null", "-"],
        capture_output=True, text=True,
    ).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]

    with wave.open(str(wav16), "rb") as w:
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0
    total = len(x) / 16000.0
    b = [0.0] + ends
    e = starts + [total]
    isl = [(s, t) for s, t in zip(b, e) if t - s > 0.08]

    model = get_model()
    out = []
    txt_lines = [f"# VO length {total:.2f} s. Set END in episode.js to about {total + 1.2:.1f}"]
    pad_l = np.zeros(3200, np.float32)
    pad_r = np.zeros(8000, np.float32)
    for s, t in isl:
        seg_audio = np.concatenate([pad_l, x[max(0, int((s - 0.05) * 16000)):int((t + 0.1) * 16000)], pad_r])
        segs, _ = model.transcribe(seg_audio, language=language, temperature=0.0, condition_on_previous_text=False)
        txt = "".join(sg.text for sg in segs).strip()
        out.append([round(s, 2), round(t, 2), txt])
        line = f"{s:6.2f}-{t:6.2f}  {txt}"
        txt_lines.append(line)
        print(line)

    (P / "islands.txt").write_text("\n".join(txt_lines) + "\n", encoding="utf-8")
    (P / "islands.json").write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"Saved {len(out)} islands -> {P / 'islands.json'}")
    return out


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    p_i = sub.add_parser("islands")
    p_i.add_argument("project")
    p_i.add_argument("--lang", default="th")
    p_a = sub.add_parser("align")
    p_a.add_argument("audio")
    p_a.add_argument("text")
    p_a.add_argument("out_json")
    p_a.add_argument("--lang", default="th")
    args = ap.parse_args()
    if args.cmd == "islands":
        extract_islands(args.project, language=args.lang)
    elif args.cmd == "align":
        al = align_text_to_audio(args.audio, args.text, language=args.lang)
        Path(args.out_json).write_text(json.dumps({"alignment": al, "text": args.text}, ensure_ascii=False), encoding="utf-8")
        print(f"Aligned {len(args.text)} chars -> {args.out_json}")
