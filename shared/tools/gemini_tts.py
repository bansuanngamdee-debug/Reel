"""Google Gemini 3.8 TTS generator for G:\\Reel (replaces ElevenLabs).
Uses the official google-genai SDK Interactions API (v1beta) with:
  - gemini-3.8-flash-tts (default, expressive studio quality)
  - gemini-3.8-flash-lite-tts (fast / budget)

API key / voice lookup order (API key is never printed or logged):
  1. GEMINI_API_KEY / GOOGLE_API_KEY env var
  2. G:\\Reel\\.env file
  VOICE_ID from env or G:\\Reel\\.env (e.g. replicated voice_... ID) is supported
  alongside prebuilt voices and custom --style "..." delivery instructions.

Modes:
  --mode single : reads <ep>/script.txt -> writes <ep>/vo.wav + <ep>/vo.mp3 (xray-body, geo-chibi-map)
  --mode lines  : reads <ep>/lines.txt  -> writes <ep>/vo/L01.mp3 + L01.json (iso-scale-zoom, aligned via faster-whisper)
"""
import argparse
import base64
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
ENV_FILE = ROOT / ".env"

DEFAULT_TTS = {
    "xray-body": {"model": "gemini-3.8-flash-tts", "voice": "Charon", "style": "calm, clear Thai documentary explainer narrator"},
    "geo-chibi-map": {"model": "gemini-3.8-flash-tts", "voice": "Kore", "style": "engaging, clear Thai geography and history storyteller"},
    "iso-scale-zoom": {"model": "gemini-3.8-flash-tts", "voice": "Puck", "style": "playful, curious, energetic Thai science narrator"},
    "whatif-flat": {"model": "gemini-3.8-flash-tts", "voice": "Puck", "style": "lively, expressive Thai storytelling narrator for What-If comedy and explainer shorts"},
}


def read_env_file() -> dict[str, str]:
    values: dict[str, str] = {}
    if ENV_FILE.exists():
        for raw in ENV_FILE.read_text(encoding="utf-8").splitlines():
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k:
                values[k] = v
    return values


def load_api_key() -> str:
    for var in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
        val = os.environ.get(var, "").strip()
        if val:
            return val
    env_vals = read_env_file()
    for var in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
        val = env_vals.get(var, "").strip()
        if val and val != "your_gemini_api_key_here":
            return val
    return ""


def load_env_voice_id() -> str:
    val = os.environ.get("VOICE_ID", "").strip()
    if val:
        return val
    val = read_env_file().get("VOICE_ID", "").strip()
    if val and val != "voice_your_custom_voice_id_here":
        return val
    return ""


def make_client(api_key: str):
    from google import genai
    return genai.Client(api_key=api_key, http_options={"api_version": "v1beta"})


def synthesize_wav(client, text: str, model: str, voice: str, style: str, max_retries: int = 3) -> bytes:
    annotation = {"type": "speech_metadata"}
    if style:
        annotation["style"] = style
    last_err: Exception | None = None
    for attempt in range(1, max_retries + 1):
        try:
            interaction = client.interactions.create(
                model=model,
                input=[{
                    "type": "user_input",
                    "content": [{
                        "type": "text",
                        "text": text,
                        "annotations": [annotation],
                    }],
                }],
                response_format={"type": "audio"},
                generation_config={
                    "speech_config": [{"voice": voice}],
                },
            )
            if not interaction.output_audio or not interaction.output_audio.data:
                raise RuntimeError(f"Gemini TTS returned no audio (status={interaction.status})")
            return base64.b64decode(interaction.output_audio.data)
        except Exception as exc:
            last_err = exc
            if attempt >= max_retries:
                raise
            wait_s = 2 * attempt
            print(f"[WARN] TTS attempt {attempt}/{max_retries} failed: {exc} (retrying in {wait_s}s)", flush=True)
            time.sleep(wait_s)
    raise RuntimeError(f"Gemini TTS failed after {max_retries} attempts: {last_err}")


def wav_to_mp3(wav_path: Path, mp3_path: Path):
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(wav_path), "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "192k", str(mp3_path)],
        check=True,
    )


def parse_script_single(path: Path) -> tuple[str, str]:
    """Read script.txt, extracting optional leading [speaker tag] as style hint."""
    style_hint = ""
    spoken = []
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.startswith("[") and line.endswith("]"):
            if not style_hint:
                style_hint = line[1:-1].strip()
            continue
        line = re.sub(r"\[[^\]]*\]", "", line).strip()
        if line:
            spoken.append(line)
    return " ".join(spoken), style_hint


def parse_lines_file(path: Path) -> list[str]:
    lines = []
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line:
            continue
        m = re.match(r"^L\d+\s+(.*)$", line)
        text = m.group(1).strip() if m else line
        if "[" in text or "]" in text:
            sys.exit(f"STOP: line contains [tag] ({text[:40]}...) - lines.txt must contain spoken text only")
        lines.append(text)
    return lines


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="Generate Thai voice-over via Google Gemini 3.8 TTS")
    ap.add_argument("episode", help="Path to episode folder")
    ap.add_argument("only", nargs="*", help="Optional line IDs to regenerate in lines mode (e.g. L03 L07)")
    ap.add_argument("--mode", choices=["auto", "single", "lines"], default="auto")
    ap.add_argument("--model", default=None, help="gemini-3.8-flash-tts or gemini-3.8-flash-lite-tts")
    ap.add_argument("--voice", default=None, help="Prebuilt voice name (e.g. Kore, Puck, Charon), custom voice_... ID, or 'env' to use VOICE_ID from .env/environment")
    ap.add_argument("--style", default=None, help="Turn-level delivery style instruction for speech_metadata (e.g. 'warm, clear Thai narrator')")
    ap.add_argument("--all", action="store_true", help="Regenerate all lines even if mp3 already exists")
    ap.add_argument("--dry-run", action="store_true", help="Print resolved config and exit without calling API")
    ap.add_argument("--no-align", action="store_true", help="Skip faster-whisper alignment in lines mode")
    args = ap.parse_args()

    ep = Path(args.episode).resolve()
    if not ep.is_dir():
        sys.exit(f"Episode directory not found: {ep}")

    pj_path = ep / "project.json"
    pj = json.loads(pj_path.read_text(encoding="utf-8")) if pj_path.exists() else {}
    style_name = pj.get("style", "")
    defaults = DEFAULT_TTS.get(style_name, {"model": "gemini-3.8-flash-tts", "voice": "Kore", "style": "clear, natural Thai narrator"})
    tts_cfg = pj.get("tts", {})

    model = args.model or tts_cfg.get("model") or defaults["model"]
    if args.voice == "env":
        voice = load_env_voice_id()
        if not voice:
            sys.exit("VOICE_ID is not set in environment or G:\\Reel\\.env (required when using --voice env)")
    else:
        voice = args.voice or tts_cfg.get("voice") or load_env_voice_id() or defaults["voice"]
    delivery_style = args.style or tts_cfg.get("style") or defaults["style"]

    mode = args.mode
    if mode == "auto":
        mode = "lines" if style_name == "iso-scale-zoom" or (ep / "lines.txt").exists() else "single"

    if mode == "single":
        script_path = ep / "script.txt"
        if not script_path.exists():
            sys.exit(f"Missing {script_path}")
        text, tag_hint = parse_script_single(script_path)
        if not args.style and not tts_cfg.get("style") and tag_hint:
            delivery_style = tag_hint
        out_wav = ep / "vo.wav"
        out_mp3 = ep / "vo.mp3"
        print(f"[DRY-RUN] " if args.dry_run else "", end="")
        print(f"TTS mode=single | model={model} | voice={voice} | style={delivery_style!r} | chars={len(text)} | out={out_mp3}")
        if args.dry_run:
            return
        api_key = load_api_key()
        if not api_key:
            sys.exit(
                "GEMINI_API_KEY is not set.\n"
                "วิธีตั้งค่า: สร้างไฟล์ G:\\Reel\\.env แล้วใส่บรรทัด GEMINI_API_KEY=<your_key> "
                "หรือตั้ง environment variable GEMINI_API_KEY"
            )
        client = make_client(api_key)
        wav_bytes = synthesize_wav(client, text, model, voice, delivery_style)
        out_wav.write_bytes(wav_bytes)
        wav_to_mp3(out_wav, out_mp3)
        print(f"OK -> {out_wav} & {out_mp3}")
        return

    # lines mode
    lines_path = ep / "lines.txt"
    if not lines_path.exists():
        sys.exit(f"Missing {lines_path}")
    lines = parse_lines_file(lines_path)
    vo_dir = ep / "vo"
    vo_dir.mkdir(parents=True, exist_ok=True)
    only = {x.upper() for x in args.only if re.match(r"^L\d+$", x, re.I)}
    digits_warn = [f"L{i:02d}" for i, t in enumerate(lines, 1) if any(c.isdigit() for c in t)]
    if digits_warn:
        print("! Note: digits found in", ", ".join(digits_warn), "(Thai words are usually cleaner for TTS)")

    print(f"[DRY-RUN] " if args.dry_run else "", end="")
    print(f"TTS mode=lines | model={model} | voice={voice} | style={delivery_style!r} | lines={len(lines)} | only={sorted(only) or 'missing'} | out={vo_dir}")
    if args.dry_run:
        return

    api_key = load_api_key()
    if not api_key:
        sys.exit(
            "GEMINI_API_KEY is not set.\n"
            "วิธีตั้งค่า: สร้างไฟล์ G:\\Reel\\.env แล้วใส่บรรทัด GEMINI_API_KEY=<your_key> "
            "หรือตั้ง environment variable GEMINI_API_KEY"
        )
    client = make_client(api_key)

    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import asr_faster

    for i, text in enumerate(lines, 1):
        lid = f"L{i:02d}"
        if only and lid not in only:
            continue
        mp3_path = vo_dir / f"{lid}.mp3"
        wav_path = vo_dir / f"{lid}.wav"
        json_path = vo_dir / f"{lid}.json"
        if not only and not args.all and mp3_path.exists():
            print(f"{lid}: exists (skip)")
            continue
        print(f"{lid}: synthesizing ({len(text)} chars)...", flush=True)
        wav_bytes = synthesize_wav(client, text, model, voice, delivery_style)
        wav_path.write_bytes(wav_bytes)
        wav_to_mp3(wav_path, mp3_path)
        if not args.no_align:
            al = asr_faster.align_text_to_audio(wav_path, text, language="th")
        else:
            dur = asr_faster.audio_duration(wav_path)
            chars = list(text)
            step = dur / max(1, len(chars))
            al = {
                "characters": chars,
                "character_start_times_seconds": [round(j * step, 3) for j in range(len(chars))],
                "character_end_times_seconds": [round((j + 1) * step, 3) for j in range(len(chars))],
            }
        json_path.write_text(
            json.dumps({"alignment": al, "model": model, "voice": voice, "style": delivery_style, "text": text}, ensure_ascii=False),
            encoding="utf-8",
        )
        print(f"{lid}: OK -> {mp3_path.name} + {json_path.name}", flush=True)

    print(f"vo ok -> {vo_dir}")


if __name__ == "__main__":
    main()
