"""Unified Windows-native CLI runner for G:\\Reel multi-style video workspace.
Supports: xray-body, geo-chibi-map, iso-scale-zoom, whatif-flat

Examples:
  python G:\\Reel\\shared\\tools\\reel.py new iso-scale-zoom my-salt "เกลือหนึ่งเม็ด"
  python G:\\Reel\\shared\\tools\\reel.py tts G:\\Reel\\episodes\\my-salt --dry-run
  python G:\\Reel\\shared\\tools\\reel.py prep G:\\Reel\\episodes\\my-salt
  python G:\\Reel\\shared\\tools\\reel.py stills G:\\Reel\\episodes\\my-salt 1 8 20
  python G:\\Reel\\shared\\tools\\reel.py render G:\\Reel\\episodes\\my-salt --workers 3
  python G:\\Reel\\shared\\tools\\reel.py audio G:\\Reel\\episodes\\my-salt
  python G:\\Reel\\shared\\tools\\reel.py finish G:\\Reel\\episodes\\my-salt "เกลือหนึ่งเม็ด" v1
  python G:\\Reel\\shared\\tools\\reel.py qa G:\\Reel\\episodes\\example-geo-bangkok bench
"""
import argparse
import concurrent.futures
import glob
import json
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
SHARED = ROOT / "shared"
STYLES = ROOT / "styles"
EPISODES = ROOT / "episodes"
CHANNELS = ROOT / "channels"
EXPORTS = ROOT / "exports"
GEMINI_TTS = SHARED / "tools" / "gemini_tts.py"
PY = sys.executable

DEFAULT_TTS = {
    "xray-body": {"model": "gemini-3.8-flash-tts", "voice": "Charon", "style": "calm, clear Thai documentary explainer narrator"},
    "geo-chibi-map": {"model": "gemini-3.8-flash-tts", "voice": "Kore", "style": "engaging, clear Thai geography and history storyteller"},
    "iso-scale-zoom": {"model": "gemini-3.8-flash-tts", "voice": "Puck", "style": "playful, curious, energetic Thai science narrator"},
    "whatif-flat": {"model": "gemini-3.8-flash-tts", "voice": "Puck", "style": "lively, expressive Thai storytelling narrator for What-If comedy and explainer shorts"},
    "comic-toon": {"model": "gemini-3.8-flash-tts", "voice": "Puck", "style": "lively, comedic Thai character dialogue"},
}

ISO_MUSIC_PRESETS = [
    {"chords": [[57, [57, 60, 64, 67]], [53, [53, 57, 60, 64]], [48, [48, 52, 55, 59]], [55, [55, 59, 62, 65]]], "inst": "marimba", "sparkle": 84},
    {"chords": [[50, [50, 53, 57, 60]], [58, [58, 62, 65, 69]], [53, [53, 57, 60, 64]], [48, [48, 52, 55, 59]]], "inst": "pluck", "sparkle": 86},
    {"chords": [[52, [52, 55, 59, 62]], [48, [48, 52, 55, 59]], [55, [55, 59, 62, 65]], [50, [50, 54, 57, 61]]], "inst": "bell", "sparkle": 88},
]


def base_env(extra: dict | None = None) -> dict:
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    env["PYTHONIOENCODING"] = "utf-8"
    if extra:
        env.update(extra)
    return env


def run(cmd: list[str], cwd: Path | None = None, env: dict | None = None, check: bool = True, capture: bool = False):
    return subprocess.run(
        [str(c) for c in cmd],
        cwd=str(cwd) if cwd else None,
        env=base_env(env),
        check=check,
        capture_output=capture,
        text=capture,
        encoding="utf-8" if capture else None,
        errors="replace" if capture else None,
    )


def detect_style(ep: Path, explicit: str | None = None) -> str:
    if explicit:
        return explicit
    pj = ep / "project.json"
    if pj.exists():
        data = json.loads(pj.read_text(encoding="utf-8"))
        if data.get("style"):
            return data["style"]
    if (ep / "dialogue.json").exists():
        return "comic-toon"
    if (ep / "film.js").exists():
        return "whatif-flat"
    if (ep / "episode.js").exists():
        return "geo-chibi-map"
    if (ep / "timeline.json").exists() or (ep / "lines.json").exists():
        return "iso-scale-zoom"
    if (ep / "shots.js").exists():
        return "xray-body"
    sys.exit(f"Cannot detect style for {ep}. Set 'style' in project.json or pass --style.")


def get_end_seconds(ep: Path, style: str) -> float:
    if style == "iso-scale-zoom":
        return float(json.loads((ep / "timeline.json").read_text(encoding="utf-8"))["END"])
    if style == "xray-body":
        txt = (ep / "shots.js").read_text(encoding="utf-8")
        m = re.search(r"export\s+const\s+END\s*=\s*([0-9.]+)", txt)
        if not m:
            sys.exit(f"Could not find 'export const END = ...' in {ep / 'shots.js'}")
        return float(m.group(1))
    if style == "geo-chibi-map":
        txt = (ep / "episode.js").read_text(encoding="utf-8")
        m = re.search(r"const\s+END\s*=\s*([0-9.]+)", txt)
        if not m:
            sys.exit(f"Could not find 'const END = ...' in {ep / 'episode.js'}")
        return float(m.group(1))
    if style in ("whatif-flat", "comic-toon"):
        ev_file = ep / "build" / "events.json"
        if ev_file.exists():
            data = json.loads(ev_file.read_text(encoding="utf-8"))
            if float(data.get("dur", 0)) > 0:
                return float(data["dur"])
        eng = STYLES / style / "engine"
        ev_file.parent.mkdir(parents=True, exist_ok=True)
        r = run(["node", "render.js", "events", ev_file], cwd=eng, env={"EP": str(ep)}, check=False)
        if r.returncode == 0 and ev_file.exists():
            data = json.loads(ev_file.read_text(encoding="utf-8"))
            if float(data.get("dur", 0)) > 0:
                return float(data["dur"])
        txt = (ep / "film.js").read_text(encoding="utf-8")
        m = re.search(r"(?:const\s+DUR|window\.DUR)\s*=\s*([0-9.]+)", txt)
        if not m:
            sys.exit(f"Could not determine duration for {ep / 'film.js'}")
        return float(m.group(1))
    sys.exit(f"Unknown style: {style}")


def make_contact_sheet(image_paths: list[Path], out_path: Path, cols: int = 6, thumb: tuple[int, int] = (360, 640)):
    if not image_paths:
        return
    ims = [Image.open(p).convert("RGB").resize(thumb) for p in image_paths]
    c = min(cols, len(ims))
    r = (len(ims) + c - 1) // c
    sheet = Image.new("RGB", (thumb[0] * c, thumb[1] * r), (18, 18, 18))
    for i, im in enumerate(ims):
        sheet.paste(im, ((i % c) * thumb[0], (i // c) * thumb[1]))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, quality=85)
    print(f"sheet -> {out_path} ({sheet.size[0]}x{sheet.size[1]})")


def make_review_sheet(video_path: Path, out_path: Path, fps: float = 1.0, red_line_y: float = 0.62):
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        run(["ffmpeg", "-v", "error", "-y", "-i", video_path, "-vf", f"fps={fps},scale=180:320", Path(td) / "f%03d.jpg"])
        fs = sorted(glob.glob(os.path.join(td, "f*.jpg")))
        if not fs:
            return
        cols = 10
        rows = (len(fs) + cols - 1) // cols
        canvas = Image.new("RGB", (180 * cols, 340 * rows), "white")
        draw = ImageDraw.Draw(canvas)
        for i, fp in enumerate(fs):
            x, y = (i % cols) * 180, (i // cols) * 340
            canvas.paste(Image.open(fp), (x, y + 20))
            s = i / fps
            lbl = f"{int(s // 60)}:{s % 60:04.1f}" if fps != 1 else f"{int(s // 60)}:{int(s % 60):02d}"
            draw.text((x + 4, y + 4), lbl, fill="black")
            if red_line_y is not None:
                ry = y + 20 + int(320 * red_line_y)
                draw.line([(x, ry), (x + 180, ry)], fill=(255, 0, 0))
        canvas.save(out_path, quality=88)
        print(f"review-sheet -> {out_path} ({canvas.size[0]}x{canvas.size[1]})")


def ffprobe_frames(video_path: Path) -> str:
    r = run(
        ["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v",
         "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", video_path],
        capture=True,
    )
    return r.stdout.strip()


def ffprobe_duration(video_path: Path) -> float:
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video_path], capture=True)
    return float(r.stdout.strip())


def loudnorm_two_pass(in_wav: Path, out_mp4_audio_target: Path, video_in: Path, ss: float = 0.0, dur: float | None = None):
    with tempfile.TemporaryDirectory() as td:
        trimmed = Path(td) / "a.wav"
        cmd_trim = ["ffmpeg", "-v", "error", "-y"]
        if ss > 0:
            cmd_trim += ["-ss", str(ss)]
        if dur is not None:
            cmd_trim += ["-t", str(dur)]
        cmd_trim += ["-i", str(in_wav), str(trimmed)]
        run(cmd_trim)

        p1 = run(
            ["ffmpeg", "-nostats", "-i", trimmed, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", os.devnull],
            capture=True, check=False,
        )
        stderr = p1.stderr or ""
        m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", stderr, re.S)
        if m:
            d = json.loads(m.group(0))
            af = (
                f"loudnorm=I=-14:TP=-1.5:LRA=11:"
                f"measured_I={d['input_i']}:measured_TP={d['input_tp']}:"
                f"measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:"
                f"offset={d['target_offset']}:linear=true"
            )
        else:
            af = "loudnorm=I=-14:TP=-1.5:LRA=11"

        run([
            "ffmpeg", "-v", "error", "-y",
            "-i", video_in, "-i", trimmed,
            "-map", "0:v", "-map", "1:a",
            "-c:v", "copy", "-af", af,
            "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
            "-shortest", "-movflags", "+faststart",
            out_mp4_audio_target,
        ])


def print_audio_stats(mp4_path: Path):
    dur = ffprobe_duration(mp4_path)
    mb = mp4_path.stat().st_size / (1024 * 1024)
    p = run(["ffmpeg", "-nostats", "-i", mp4_path, "-af", "ebur128=peak=true", "-f", "null", os.devnull], capture=True, check=False)
    lines = [ln.strip() for ln in (p.stderr or "").splitlines() if re.match(r"^\s*(I:|Peak:)", ln)]
    stats = " | ".join(lines[-2:]) if lines else ""
    print(f"  {mp4_path.name}: {mb:.2f} MB, {dur:.2f}s  {stats}")


def default_tts_config(style: str) -> dict:
    cfg = dict(DEFAULT_TTS[style])
    voice_id = os.environ.get("VOICE_ID", "").strip()
    if not voice_id:
        env_file = ROOT / ".env"
        if env_file.exists():
            for raw in env_file.read_text(encoding="utf-8").splitlines():
                line = raw.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                if k.strip() == "VOICE_ID":
                    candidate = v.strip().strip('"').strip("'")
                    if candidate and candidate != "voice_your_custom_voice_id_here":
                        voice_id = candidate
                    break
    if voice_id:
        cfg["voice"] = voice_id
    return cfg


# ---------------- Commands ----------------

def detect_channel(ep: Path) -> tuple[str | None, Path | None]:
    if ep.parent.name == "episodes" and (ep.parent.parent / "channel.json").exists():
        return ep.parent.parent.name, ep.parent.parent
    pj_path = ep / "project.json"
    if pj_path.exists():
        try:
            data = json.loads(pj_path.read_text(encoding="utf-8"))
            ch = data.get("channel")
            if isinstance(ch, str) and ch.strip():
                ch_name = ch.strip()
                return ch_name, CHANNELS / ch_name
        except Exception:
            pass
    return None, None


def is_export_deliverable(p: Path) -> bool:
    if not p.is_file():
        return False
    name = p.name
    if name == "metadata.txt":
        return True
    if name.endswith(" (มีเพลง).mp4"):
        return True
    if name.startswith("ปก ") and name.lower().endswith((".jpg", ".png")):
        return True
    return False


def export_episode_finals(ep: Path, channel_override: str | None = None) -> Path:
    detected_ch, _ = detect_channel(ep)
    ch_name = (channel_override or detected_ch or "_unassigned").strip()
    final_dir = ep / "final"
    if not final_dir.exists():
        sys.exit(f"Missing final directory: {final_dir}. Run 'reel.py finish' first.")

    deliverables = sorted(p for p in final_dir.iterdir() if is_export_deliverable(p))
    if not deliverables:
        sys.exit(
            f"No upload-ready deliverables found in {final_dir} "
            "(expected '* (มีเพลง).mp4', 'ปก *.jpg/.png', optional 'metadata.txt')."
        )

    dst = EXPORTS / ch_name / ep.name
    dst.mkdir(parents=True, exist_ok=True)
    keep_names = {p.name for p in deliverables}

    # Remove stale older-version or split (_Y/_M/ไม่มีเพลง) deliverables so Cloud sync folders stay clean
    for old in list(dst.iterdir()):
        if old.is_file() and old.name not in keep_names:
            if (
                old.suffix.lower() == ".mp4"
                or old.name == "metadata.txt"
                or (old.name.startswith("ปก ") and old.suffix.lower() in (".jpg", ".png"))
            ):
                old.unlink()

    total_bytes = 0
    for src in deliverables:
        shutil.copy2(src, dst / src.name)
        total_bytes += src.stat().st_size

    print(f"export -> {dst} ({len(deliverables)} files, {total_bytes / (1024 * 1024):.2f} MB)")
    return dst


def dir_size_bytes(path: Path) -> int:
    if not path.exists():
        return 0
    if path.is_file():
        return path.stat().st_size
    total = 0
    for p in path.rglob("*"):
        if p.is_file():
            total += p.stat().st_size
    return total


def cmd_new(args):
    style = args.style
    if args.channel:
        ch_dir = CHANNELS / args.channel
        if not (ch_dir / "channel.json").exists():
            sys.exit(
                f"Channel '{args.channel}' not found at {ch_dir}.\n"
                f"Create it first with: python G:\\Reel\\shared\\tools\\reel.py channel new {args.channel} {style} \"<ชื่อช่อง>\""
            )
        ep_parent = ch_dir / "episodes"
        ep_parent.mkdir(parents=True, exist_ok=True)
        ep = ep_parent / args.slug
    else:
        ep = EPISODES / args.slug
    if ep.exists():
        sys.exit(f"Episode already exists: {ep}")

    if style == "iso-scale-zoom":
        shutil.copytree(STYLES / "iso-scale-zoom" / "templates" / "episode", ep)
        pj_path = ep / "project.json"
        pj = json.loads(pj_path.read_text(encoding="utf-8"))
        preset = random.choice(ISO_MUSIC_PRESETS)
        pj["style"] = style
        pj["title"] = args.title
        pj.pop("voice", None)
        pj["tts"] = default_tts_config(style)
        pj["sfx"] = {"seed": random.randint(1, 9999), "pitch": round(random.uniform(0.92, 1.08), 3)}
        pj["music"] = {"bpm": random.randint(96, 118), **preset, "pattern": [0, 1, 2, 3, 2, 1, 3, 2], "seed": random.randint(1, 9999)}
        pj_path.write_text(json.dumps(pj, ensure_ascii=False, indent=2), encoding="utf-8")
    elif style == "geo-chibi-map":
        src = EPISODES / "example-geo-bangkok"
        ep.mkdir(parents=True)
        for fn in ("episode.js", "project.json", "audio_cues.json", "script.txt"):
            if (src / fn).exists():
                shutil.copy2(src / fn, ep / fn)
        pj = json.loads((ep / "project.json").read_text(encoding="utf-8"))
        pj["style"] = style
        pj["title"] = args.title
        pj["tts"] = default_tts_config(style)
        (ep / "project.json").write_text(json.dumps(pj, ensure_ascii=False, indent=2), encoding="utf-8")
    elif style == "xray-body":
        src = EPISODES / "example-xray-smoking"
        ep.mkdir(parents=True)
        for fn in ("shots.js", "caps.js", "audio.py", "script.txt", "script.md"):
            if (src / fn).exists():
                shutil.copy2(src / fn, ep / fn)
        pj = {"style": style, "title": args.title, "tts": default_tts_config(style)}
        (ep / "project.json").write_text(json.dumps(pj, ensure_ascii=False, indent=2), encoding="utf-8")
    elif style == "whatif-flat":
        shutil.copytree(STYLES / "whatif-flat" / "templates" / "episode", ep)
        pj_path = ep / "project.json"
        pj = json.loads(pj_path.read_text(encoding="utf-8"))
        pj["style"] = style
        pj["title"] = args.title
        pj["tts"] = default_tts_config(style)
        pj_path.write_text(json.dumps(pj, ensure_ascii=False, indent=2), encoding="utf-8")
    elif style == "comic-toon":
        shutil.copytree(STYLES / "comic-toon" / "templates" / "episode", ep)
        pj_path = ep / "project.json"
        pj = json.loads(pj_path.read_text(encoding="utf-8"))
        pj["style"] = style
        pj["title"] = args.title
        pj_path.write_text(json.dumps(pj, ensure_ascii=False, indent=2), encoding="utf-8")
    else:
        sys.exit(f"Unknown style: {style}")

    if args.channel:
        pj_path = ep / "project.json"
        if pj_path.exists():
            pj = json.loads(pj_path.read_text(encoding="utf-8"))
            pj["channel"] = args.channel
            pj_path.write_text(json.dumps(pj, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Created {style} episode -> {ep}")


def cmd_tts(args, extra):
    ep = Path(args.episode).resolve()
    style = detect_style(ep)
    if style == "comic-toon" and (ep / "dialogue.json").exists():
        run([PY, STYLES / "comic-toon" / "tools" / "tts_dialogue.py", ep, *extra])
    else:
        run([PY, GEMINI_TTS, ep, *extra])


def cmd_prep(args):
    ep = Path(args.episode).resolve()
    style = detect_style(ep, args.style)
    if style == "xray-body":
        work = ep / "work"
        work.mkdir(exist_ok=True)
        vo = next((ep / n for n in ("vo.wav", "vo.mp3", "vo-elevenlabs.mp3") if (ep / n).exists()), None)
        if not vo:
            sys.exit(f"No vo.wav/vo.mp3 found in {ep}")
        tdir = STYLES / "xray-body" / "tools"
        run([PY, tdir / "tighten.py", vo, work / "vo-tight.wav", str(args.gap), str(args.speed)])
        run([PY, tdir / "align.py", work / "vo-tight-chunks.json", ep / "script.txt", work / "phrases.json"])
        run([PY, tdir / "make_caps.py", work / "phrases.json", work / "capsplit.txt", ep / "caps.js"])
    elif style == "geo-chibi-map":
        tdir = STYLES / "geo-chibi-map" / "tools"
        if args.map:
            run([PY, tdir / "prepare_map.py", ep])
        run([PY, tdir / "asr.py", ep])
        run([PY, tdir / "make_caps.py", ep])
    elif style == "iso-scale-zoom":
        tdir = STYLES / "iso-scale-zoom" / "tools"
        if args.draft:
            run([PY, tdir / "draft_tl.py", ep])
        else:
            run([PY, tdir / "build_tl.py", ep])
    elif style == "comic-toon":
        for js_file in sorted(ep.glob("*.js")):
            r = subprocess.run(
                ["node", "--input-type=module", "--check"],
                input=js_file.read_bytes(),
                capture_output=True,
            )
            if r.returncode != 0:
                sys.exit(f"Syntax error in {js_file.name}: {r.stderr.decode('utf-8', errors='replace')}")
        print(f"JS syntax OK ({len(list(ep.glob('*.js')))} files)")
        eng = STYLES / "comic-toon" / "engine"
        ev_file = ep / "build" / "events.json"
        ev_file.parent.mkdir(parents=True, exist_ok=True)
        run(["node", "render.js", "events", ev_file], cwd=eng, env={"EP": str(ep)})
    elif style == "whatif-flat":
        for js_file in sorted(ep.glob("*.js")):
            r = subprocess.run(
                ["node", "--input-type=module", "--check"],
                input=js_file.read_bytes(),
                capture_output=True,
            )
            if r.returncode != 0:
                sys.exit(f"Syntax error in {js_file.name}: {r.stderr.decode('utf-8', errors='replace')}")
        print(f"JS syntax OK ({len(list(ep.glob('*.js')))} files)")
        eng = STYLES / "whatif-flat" / "engine"
        ev_file = ep / "build" / "events.json"
        ev_file.parent.mkdir(parents=True, exist_ok=True)
        run(["node", "render.js", "events", ev_file], cwd=eng, env={"EP": str(ep)})
        vo = next((ep / n for n in ("vo.wav", "vo.mp3") if (ep / n).exists()), None)
        if vo:
            tdir = STYLES / "whatif-flat" / "tools"
            run([PY, tdir / "asr.py", ep])
            run([PY, tdir / "make_caps.py", ep])
        else:
            print("No vo.wav/vo.mp3 found — skipping ASR/caps (instrumental mode).")


def cmd_stills(args):
    ep = Path(args.episode).resolve()
    style = detect_style(ep, args.style)
    eng = STYLES / style / "engine"
    out_dir = ep / "qa" / "stills"
    out_dir.mkdir(parents=True, exist_ok=True)
    env = {"EP": str(ep)}
    if args.cpu:
        env["CPU"] = "1"
    if args.q:
        env["Q"] = args.q

    if style == "geo-chibi-map":
        run(["node", "render.js", "--stills", ",".join(args.times), out_dir], cwd=eng, env=env)
        imgs = [out_dir / f"s_{float(t):.2f}.jpg" for t in args.times]
    else:
        run(["node", "render.js", "stills", out_dir, *args.times], cwd=eng, env=env)
        imgs = [out_dir / f"t{float(t):.2f}.jpg" for t in args.times]

    sheet = Path(args.out).resolve() if args.out else (out_dir / "sheet.jpg")
    make_contact_sheet([p for p in imgs if p.exists()], sheet)


def cmd_render(args):
    ep = Path(args.episode).resolve()
    style = detect_style(ep, args.style)
    eng = STYLES / style / "engine"
    free_mb = shutil.disk_usage(ep).free / (1024 * 1024)
    if not args.force and free_mb < 1000:
        sys.exit(f"STOP: only {free_mb:.0f} MB free on {ep.drive} (need >= 1000 MB)")

    end = get_end_seconds(ep, style)
    total_frames = round(end * 30)
    chunk_size = 90
    chunks_dir = ep / "out" / "chunks"
    chunks_dir.mkdir(parents=True, exist_ok=True)
    if args.clean:
        for f in chunks_dir.glob("c*.mp4"):
            f.unlink()

    lo, hi = 0, total_frames
    offset_file = ep / "out" / "full.offset"
    if offset_file.exists():
        offset_file.unlink()
    if args.range:
        t0, t1 = args.range
        lo = (int(t0 * 30) // chunk_size) * chunk_size
        hi = min(total_frames, int(t1 * 30) + 1)

    if args.redo:
        rt0, rt1 = args.redo
        ra, rb = int(rt0 * 30), int(rt1 * 30) + 1
        for a in range(0, total_frames, chunk_size):
            if a + chunk_size > ra and a < rb:
                f = chunks_dir / f"c{a:05d}.mp4"
                if f.exists():
                    f.unlink()
                    print(f"redo chunk {a} ({a / 30:.2f}s)")

    tasks = []
    for a in range(lo, hi, chunk_size):
        b = min(total_frames, a + chunk_size)
        out_mp4 = chunks_dir / f"c{a:05d}.mp4"
        if not out_mp4.exists():
            tasks.append((a, b, out_mp4))

    env_base = {"EP": str(ep)}
    if args.cpu:
        env_base["CPU"] = "1"

    print(f"Render {style}: {ep.name} | END={end:.2f}s ({total_frames}f) | to_render={len(tasks)} chunks | workers={args.workers}")
    t_start = time.time()
    errors = []

    def render_chunk(item):
        a, b, out_mp4 = item
        tmp_mp4 = chunks_dir / f"tmp_{a:05d}.mp4"
        if style == "geo-chibi-map":
            cmd = ["node", "render.js", str(a), str(b), str(tmp_mp4)]
        else:
            cmd = ["node", "render.js", "video", str(tmp_mp4), str(a), str(b)]
        r = run(cmd, cwd=eng, env=env_base, check=False, capture=True)
        log = (r.stdout or "") + "\n" + (r.stderr or "")
        (chunks_dir / f"log_{a:05d}.txt").write_text(log, encoding="utf-8")
        if r.returncode != 0 or not tmp_mp4.exists():
            return f"chunk {a}-{b} failed (rc={r.returncode}): {log[-300:]}"
        if "PAGEERR" in log:
            return f"chunk {a}-{b} had PAGEERR: {log[-300:]}"
        tmp_mp4.replace(out_mp4)
        print(f"  done {out_mp4.name} ({a}-{b})", flush=True)
        return None

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
        for err in ex.map(render_chunk, tasks):
            if err:
                errors.append(err)

    if errors:
        for e in errors[:5]:
            print("ERROR:", e)
        sys.exit(4)

    list_path = chunks_dir / "list.txt"
    chunk_files = [chunks_dir / f"c{a:05d}.mp4" for a in range(lo, hi, chunk_size)]
    missing = [f.name for f in chunk_files if not f.exists()]
    if missing:
        sys.exit(f"Missing chunks: {missing[:10]}")
    list_path.write_text("\n".join(f"file '{f.name}'" for f in chunk_files) + "\n", encoding="utf-8")
    full_mp4 = ep / "out" / "full.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list_path, "-c", "copy", full_mp4])
    if args.range:
        offset_file.write_text(str(lo / 30.0), encoding="utf-8")
    print(f"full -> {full_mp4} | frames={ffprobe_frames(full_mp4)} | elapsed={time.time() - t_start:.1f}s")


def cmd_audio(args):
    ep = Path(args.episode).resolve()
    style = detect_style(ep, args.style)
    if style == "iso-scale-zoom":
        run([PY, STYLES / "iso-scale-zoom" / "tools" / "audio.py", ep])
    elif style == "geo-chibi-map":
        run([PY, STYLES / "geo-chibi-map" / "tools" / "audio.py", ep])
    elif style == "whatif-flat":
        run([PY, STYLES / "whatif-flat" / "tools" / "audio.py", ep])
    elif style == "comic-toon":
        run([PY, STYLES / "comic-toon" / "tools" / "audio.py", ep])
    elif style == "xray-body":
        audio_py = ep / "audio.py"
        if not audio_py.exists():
            sys.exit(f"Missing {audio_py}")
        vo = next((ep / n for n in ("work/vo-tight.wav", "vo.wav", "vo-elevenlabs.mp3", "vo.mp3") if (ep / n).exists()), None)
        if not vo:
            sys.exit(f"No VO audio found in {ep}")
        out_dir = ep / "build"
        out_dir.mkdir(parents=True, exist_ok=True)
        run([PY, audio_py, vo, out_dir], env={"PYTHONPATH": str(STYLES / "xray-body" / "engine")})


def cmd_finish(args):
    ep = Path(args.episode).resolve()
    style = detect_style(ep, args.style)
    title = args.title
    ver = args.version
    final_dir = ep / "final"
    enc_dir = ep / "out" / "enc"
    final_dir.mkdir(parents=True, exist_ok=True)
    enc_dir.mkdir(parents=True, exist_ok=True)

    # Archive previous version finals
    for f in list(final_dir.glob("* (มีเพลง).mp4")):
        m = re.search(r" (v\d+(?:\.\d+)?) \(มีเพลง\)\.mp4$", f.name)
        if m and m.group(1) != ver:
            old_ver = m.group(1)
            old_dir = final_dir / f"old-{old_ver}"
            old_dir.mkdir(exist_ok=True)
            for g in list(final_dir.glob(f"*{old_ver}*")):
                if g.is_file():
                    shutil.move(str(g), str(old_dir / g.name))

    full_mp4 = ep / "out" / "full.mp4"
    if not full_mp4.exists():
        sys.exit(f"Missing {full_mp4}. Run 'reel.py render' first.")
    dur = ffprobe_duration(full_mp4)
    target_mb = 44 if style == "iso-scale-zoom" else 24
    kb = min(6500, max(1200, int(target_mb * 8192 / max(dur, 1.0) - 220)))
    passlog = enc_dir / "p"
    v_enc = enc_dir / "v.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-i", full_mp4, "-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "slow",
         "-b:v", f"{kb}k", "-pass", "1", "-passlogfile", passlog, "-r", "30", "-fps_mode", "cfr", "-an", "-f", "null", os.devnull])
    run(["ffmpeg", "-v", "error", "-y", "-i", full_mp4, "-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "slow",
         "-b:v", f"{kb}k", "-pass", "2", "-passlogfile", passlog, "-r", "30", "-fps_mode", "cfr", "-an", v_enc])

    offset_file = ep / "out" / "full.offset"
    ss = float(offset_file.read_text(encoding="utf-8").strip()) if offset_file.exists() else 0.0

    # Locate mixed audio files per style (single master 'มีเพลง' exported + 'ไม่มีเพลง' kept in final/ backup)
    candidates = [
        (ep / "build" / "mix_music.wav", ep / "build" / "mix_nomusic.wav"),
        (ep / "build" / "aud" / "mix_music.wav", ep / "build" / "aud" / "mix_nomusic.wav"),
        (ep / "build" / "mix-music-raw.wav", ep / "build" / "mix-nomusic-raw.wav"),
    ]
    pair = next((p for p in candidates if p[0].exists() and p[1].exists()), None)
    if not pair:
        sys.exit(f"Missing mixed audio wavs in {ep / 'build'}. Run 'reel.py audio' first.")

    outs = []
    for label, wav in (("มีเพลง", pair[0]), ("ไม่มีเพลง", pair[1])):
        out_mp4 = final_dir / f"{title} {ver} ({label}).mp4"
        loudnorm_two_pass(wav, out_mp4, v_enc, ss=ss, dur=dur if ss > 0 else None)
        outs.append(out_mp4)
    preview_src = outs[0]
    review_src = outs[1]

    # Copy episode metadata.txt into final/ so export picks it up automatically
    meta_src = ep / "metadata.txt"
    if meta_src.exists():
        shutil.copy2(meta_src, final_dir / "metadata.txt")

    # Preview
    preview = final_dir / f"preview-{ver}.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-i", preview_src, "-vf", "scale=360:640", "-c:v", "libx264", "-b:v", "600k",
         "-preset", "slow", "-c:a", "aac", "-b:a", "80k", "-movflags", "+faststart", preview])

    # Covers
    eng = STYLES / style / "engine"
    if style == "iso-scale-zoom":
        run([PY, STYLES / "iso-scale-zoom" / "tools" / "covers.py", ep, title])
    elif style == "geo-chibi-map":
        run(["node", "render.js", "--cover", final_dir / f"ปก {title}.jpg"], cwd=eng, env={"EP": str(ep)})
    elif style == "xray-body":
        run(["node", "render.js", "cover", final_dir / f"ปก {title}"], cwd=eng, env={"EP": str(ep)})
    elif style in ("whatif-flat", "comic-toon"):
        run(["node", "render.js", "cover", final_dir / f"ปก {title}.jpg"], cwd=eng, env={"EP": str(ep)})

    # QA sheets
    red_y = 0.62 if style == "iso-scale-zoom" else (0.71 if style == "geo-chibi-map" else (0.68 if style == "whatif-flat" else (0.78 if style == "comic-toon" else 0.77)))
    make_review_sheet(review_src, final_dir / f"review-sheet-{ver}.jpg", fps=1.0, red_line_y=red_y)
    if style == "iso-scale-zoom" and (ep / "build" / "zoom.json").exists():
        run([PY, STYLES / "iso-scale-zoom" / "tools" / "zoom_check.py", ep, final_dir / f"zoom-check-{ver}.jpg"], check=False)

    print("Final outputs:")
    for o in outs:
        print_audio_stats(o)

    if not getattr(args, "no_export", False) and detect_channel(ep)[0]:
        export_episode_finals(ep)


def cmd_channel(args):
    CHANNELS.mkdir(parents=True, exist_ok=True)
    if args.action == "list":
        ch_dirs = sorted(d for d in CHANNELS.iterdir() if d.is_dir() and (d / "channel.json").exists())
        if not ch_dirs:
            print("No channels yet. Create one with: reel.py channel new <id> <style> \"<name>\"")
            return
        print(f"{'CHANNEL ID':<18} {'STYLE':<16} {'EPS':>4} {'EXPORTS':>7}  NAME")
        print("-" * 76)
        for d in ch_dirs:
            meta = json.loads((d / "channel.json").read_text(encoding="utf-8"))
            ep_dir = d / "episodes"
            ep_count = sum(1 for x in ep_dir.iterdir() if x.is_dir()) if ep_dir.exists() else 0
            ex_dir = EXPORTS / d.name
            ex_count = sum(1 for x in ex_dir.iterdir() if x.is_dir()) if ex_dir.exists() else 0
            print(f"{meta.get('id', d.name):<18} {meta.get('style', '?'):<16} {ep_count:>4} {ex_count:>7}  {meta.get('name', '')}")
    elif args.action == "new":
        if not args.channel_id or not args.style or not args.name:
            sys.exit('Usage: reel.py channel new <channel_id> <style> "<name>"')
        ch_id = args.channel_id.strip()
        ch_dir = CHANNELS / ch_id
        if ch_dir.exists():
            sys.exit(f"Channel already exists: {ch_dir}")
        (ch_dir / "assets").mkdir(parents=True, exist_ok=True)
        (ch_dir / "episodes").mkdir(parents=True, exist_ok=True)
        (EXPORTS / ch_id).mkdir(parents=True, exist_ok=True)

        meta = {
            "id": ch_id,
            "name": args.name,
            "style": args.style,
            "export_dir": f"exports/{ch_id}",
        }
        (ch_dir / "channel.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")

        md = (
            f"# Channel: `{ch_id}` — {args.name}\n\n"
            f"- **Style Base (80%):** `{args.style}` (`G:\\Reel\\styles\\{args.style}\\STYLE.md`)\n"
            f"- **Export Folder:** `G:\\Reel\\exports\\{ch_id}\\`\n\n"
            "## Niche DNA\n"
            "- (อธิบายกลุ่มเป้าหมายและแนวเรื่องหลักของช่องนี้)\n\n"
            "## Script Formula\n"
            "- Act 1 (Hook 0–6s): ...\n"
            "- Act 2 (Story / Body 6–38s): ...\n"
            "- Act 3 (Payoff / Outro 38–60s): ...\n\n"
            "## Channel Cast & Assets (20% Specific)\n"
            "- ใช้ Asset กลางผ่าน `/style-assets/...` และ Asset เฉพาะช่องผ่าน `/channel-assets/...` (หรือ `ref: \"channel:...\"` ใน `assets_spec.json`)\n\n"
            "## Visual / Color Overrides\n"
            "- แก้ไขค่าที่ต่างจาก Style Base ใน `channel.js` แล้ว import ผ่าน `import { CHANNEL_PALETTE } from '/channel/channel.js';`\n\n"
            "## Topic Backlog\n"
            "- [ ] หัวข้อแรกของช่อง\n"
        )
        (ch_dir / "CHANNEL.md").write_text(md, encoding="utf-8")

        js = (
            f"// Channel-specific 20% overrides for '{ch_id}' ({args.name}).\n"
            "// Import inside episode film.js with: import { CHANNEL_ID, CHANNEL_PALETTE } from '/channel/channel.js';\n"
            f"export const CHANNEL_ID = '{ch_id}';\n"
            "export const CHANNEL_PALETTE = {\n"
            "  // Override only the keys that differ from the shared style palette.\n"
            "};\n"
        )
        (ch_dir / "channel.js").write_text(js, encoding="utf-8")
        print(f"Created channel '{ch_id}' ({args.style}) -> {ch_dir}")
        print(f"Export dir -> {EXPORTS / ch_id}")


def cmd_export(args):
    ep = Path(args.episode).resolve()
    export_episode_finals(ep, channel_override=args.channel)


def cmd_clean(args):
    ep = Path(args.episode).resolve()
    out_dir = ep / "out"
    targets = [out_dir / "chunks", out_dir / "full.mp4", out_dir / "enc", out_dir / "full.offset"]
    existing = [t for t in targets if t.exists()]
    if not existing:
        print(f"Nothing to clean in {out_dir}")
        return

    total_bytes = sum(dir_size_bytes(t) for t in existing)
    action = "Would remove" if args.dry_run else "Removing"
    for t in existing:
        sz_mb = dir_size_bytes(t) / (1024 * 1024)
        print(f"  {action}: {t} ({sz_mb:.2f} MB)")
        if not args.dry_run:
            if t.is_dir():
                shutil.rmtree(t)
            else:
                t.unlink()
    verb = "Would free" if args.dry_run else "Freed"
    print(f"{verb} {total_bytes / (1024 * 1024):.2f} MB from {ep.name}")


def cmd_qa(args):
    ep = Path(args.episode).resolve()
    style = detect_style(ep, args.style)
    eng = STYLES / style / "engine"
    if args.kind == "bench":
        run(["node", "bench.js", ep / "build" / "bench.jpg", "1"], cwd=eng, env={"EP": str(ep)})
    elif args.kind == "props":
        raw = ep / "build" / "props_raw"
        dst = ep / "flow"
        raw.mkdir(parents=True, exist_ok=True)
        dst.mkdir(parents=True, exist_ok=True)
        cmd = ["node", "props_render.js", raw]
        if args.arg:
            cmd.append(args.arg)
        run(cmd, cwd=eng, env={"EP": str(ep)})
        run([PY, STYLES / "geo-chibi-map" / "tools" / "outline_props.py", raw, dst])
    elif args.kind == "handcheck":
        hc_dir = ep / "qa" / "hand"
        run(["node", "render.js", "handcheck", hc_dir, args.arg or "0.5"], cwd=eng, env={"EP": str(ep)})
        imgs = sorted(hc_dir.glob("*.jpg"))
        make_contact_sheet(imgs, ep / "qa" / "hand-check.jpg", cols=5)
    elif args.kind == "zoom":
        run([PY, STYLES / "iso-scale-zoom" / "tools" / "zoom_check.py", ep, ep / "qa" / "zoom-check.jpg"])
    elif args.kind == "checks":
        if style != "whatif-flat":
            sys.exit(f"'qa checks' is currently only supported for whatif-flat (got {style})")
        cmd = ["node", STYLES / "whatif-flat" / "checks" / "run_checks.mjs", ep]
        if args.arg:
            cmd.append(args.arg)
        run(cmd)
    elif args.kind == "review":
        vid = ep / "out" / "full.mp4"
        if not vid.exists():
            sys.exit(f"Missing {vid}")
        red_y = 0.62 if style == "iso-scale-zoom" else (0.71 if style == "geo-chibi-map" else (0.68 if style == "whatif-flat" else (0.78 if style == "comic-toon" else 0.77)))
        make_review_sheet(vid, ep / "qa" / "review-sheet.jpg", fps=1.0, red_line_y=red_y)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="Unified Windows CLI for G:\\Reel")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_new = sub.add_parser("new")
    p_new.add_argument("style", choices=["xray-body", "geo-chibi-map", "iso-scale-zoom", "whatif-flat", "comic-toon"])
    p_new.add_argument("slug")
    p_new.add_argument("title")
    p_new.add_argument("-c", "--channel", help="Create episode under G:\\Reel\\channels\\<channel>\\episodes\\<slug>")

    p_tts = sub.add_parser("tts")
    p_tts.add_argument("episode")

    p_prep = sub.add_parser("prep")
    p_prep.add_argument("episode")
    p_prep.add_argument("--style")
    p_prep.add_argument("--gap", type=float, default=0.14)
    p_prep.add_argument("--speed", type=float, default=1.1)
    p_prep.add_argument("--map", action="store_true")
    p_prep.add_argument("--draft", action="store_true")

    p_st = sub.add_parser("stills")
    p_st.add_argument("episode")
    p_st.add_argument("times", nargs="+")
    p_st.add_argument("--style")
    p_st.add_argument("--out")
    p_st.add_argument("--cpu", action="store_true")
    p_st.add_argument("--q")

    p_rd = sub.add_parser("render")
    p_rd.add_argument("episode")
    p_rd.add_argument("--style")
    p_rd.add_argument("--workers", type=int, default=3)
    p_rd.add_argument("--range", nargs=2, type=float)
    p_rd.add_argument("--redo", nargs=2, type=float)
    p_rd.add_argument("--clean", action="store_true")
    p_rd.add_argument("--cpu", action="store_true")
    p_rd.add_argument("--force", action="store_true")

    p_au = sub.add_parser("audio")
    p_au.add_argument("episode")
    p_au.add_argument("--style")

    p_fin = sub.add_parser("finish")
    p_fin.add_argument("episode")
    p_fin.add_argument("title")
    p_fin.add_argument("version", nargs="?", default="v1")
    p_fin.add_argument("--style")
    p_fin.add_argument("--no-export", action="store_true", help="Skip auto-exporting deliverables to G:\\Reel\\exports\\<channel>\\")

    p_ch = sub.add_parser("channel")
    p_ch.add_argument("action", choices=["list", "new"])
    p_ch.add_argument("channel_id", nargs="?")
    p_ch.add_argument("style", nargs="?", choices=["xray-body", "geo-chibi-map", "iso-scale-zoom", "whatif-flat", "comic-toon"])
    p_ch.add_argument("name", nargs="?")

    p_ex = sub.add_parser("export")
    p_ex.add_argument("episode")
    p_ex.add_argument("-c", "--channel", help="Override target channel folder under G:\\Reel\\exports\\")

    p_cl = sub.add_parser("clean")
    p_cl.add_argument("episode")
    p_cl.add_argument("--dry-run", action="store_true", help="Show reclaimable render cache without deleting")

    p_qa = sub.add_parser("qa")
    p_qa.add_argument("episode")
    p_qa.add_argument("kind", choices=["bench", "props", "handcheck", "zoom", "review", "checks"])
    p_qa.add_argument("arg", nargs="?")
    p_qa.add_argument("--style")

    if len(sys.argv) >= 2 and sys.argv[1] == "tts":
        args, extra = ap.parse_known_args()
        cmd_tts(args, extra)
        return

    args = ap.parse_args()
    {
        "new": cmd_new,
        "prep": cmd_prep,
        "stills": cmd_stills,
        "render": cmd_render,
        "audio": cmd_audio,
        "finish": cmd_finish,
        "qa": cmd_qa,
        "channel": cmd_channel,
        "export": cmd_export,
        "clean": cmd_clean,
    }[args.cmd](args)


if __name__ == "__main__":
    main()
