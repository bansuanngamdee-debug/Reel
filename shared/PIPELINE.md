# Shared Windows Pipeline (`G:\Reel\shared\`)

Reference for all 5 video styles (`xray-body`, `geo-chibi-map`, `iso-scale-zoom`, `whatif-flat`, `comic-toon`) and the 4-layer workspace (`shared` -> `styles` -> `channels` -> `exports`).

## Environment
- OS: Windows native Python + Node.js + FFmpeg (no bash/symlinks required).
- Shared Playwright: `G:\Reel\shared\node_modules\playwright` (GPU ANGLE `d3d11` by default; pass `--cpu` to fall back to SwiftShader).
- Shared Three.js: `G:\Reel\shared\vendor\three\` (served at `/lib/three/*`).
- Shared Fonts: `G:\Reel\shared\fonts\` (served at `/fonts/*`).
- Caches on Drive G: `G:\Reel\shared\cache\whisper\` and `G:\Reel\shared\cache\ne\`.

## Google Gemini 3.8 TTS (`gemini_tts.py`)
Replaces ElevenLabs everywhere. Uses the `google-genai` SDK Interactions API (`v1beta`).

- Default model: `gemini-3.8-flash-tts` (expressive studio quality). Budget/fast option: `gemini-3.8-flash-lite-tts`.
- API key lookup order (never logged):
  1. `GEMINI_API_KEY` env var
  2. `GOOGLE_API_KEY` env var
  3. `G:\Reel\.env`
- Voice config lives in `<episode>/project.json`:
  ```json
  "tts": {
    "model": "gemini-3.8-flash-tts",
    "voice": "Puck",
    "style": "playful, curious, energetic Thai science narrator"
  }
  ```
- Recommended prebuilt voices (or pass any custom `voice_...` ID from Voice Design/Replication/Remixing):
  - `xray-body`: `Charon` (calm, documentary)
  - `geo-chibi-map`: `Kore` (clear storyteller)
  - `iso-scale-zoom`: `Puck` (playful, energetic)
  - `whatif-flat`: `Puck` (lively, expressive What-If storyteller)
- Modes:
  - `--mode single` (auto for `xray-body`, `geo-chibi-map`, `whatif-flat`): reads `<ep>/script.txt` -> writes `vo.wav` & `vo.mp3`.
  - `--mode lines` (auto for `iso-scale-zoom`): reads `<ep>/lines.txt` -> writes `vo/L01.mp3` + `vo/L01.json` (character-level alignment via local `faster-whisper`). Pass `L03 L07` to regenerate specific lines, or `--all` to regenerate every line.
  - `--dry-run`: prints resolved model/voice/style/paths without calling the API.
  - `--no-align`: skips `faster-whisper` in lines mode (even character spread).

### User-Recorded Audio (Optional)
- `xray-body` / `geo-chibi-map`: place `vo.mp3` or `vo.wav` in the episode folder and run `reel.py prep <ep>`.
- `iso-scale-zoom`: run `python G:\Reel\styles\iso-scale-zoom\tools\user_vo.py <ep>\vo <ep>\lines.txt <audio_file>` (uses local `faster-whisper` instead of ElevenLabs).

## Unified CLI (`python G:\Reel\shared\tools\reel.py`)
Auto-detects `style` from `<ep>/project.json` (override with `--style`).

| Command | Purpose |
|---|---|
| `channel list` / `channel new <id> <style> "<name>"` | List channels or scaffold `G:\Reel\channels\<id>\` (`channel.json`, `CHANNEL.md`, `channel.js`, `assets/`, `episodes/`) + `G:\Reel\exports\<id>\` |
| `new <style> <slug> "<title>" [--channel <id>]` | Scaffold episode (under `channels/<id>/episodes/<slug>` when `--channel` is given, else `episodes/<slug>`) |
| `tts <ep> [extra flags]` | Run `gemini_tts.py` (supports `--dry-run`, `--model`, `--voice`, `--style`, `--all`, `L03`) |
| `prep <ep> [--gap 0.14 --speed 1.1 \| --map \| --draft]` | Build tightened VO / ASR islands / `timeline.json` / captions |
| `stills <ep> <t1> <t2> ... [--out sheet.jpg] [--cpu] [--q nocap=1]` | Render check stills + 6-column contact sheet |
| `render <ep> [--workers 3] [--range t0 t1] [--redo t0 t1] [--clean] [--cpu]` | Resumable 90-frame chunked render -> `out/full.mp4` |
| `audio <ep>` | Synthesize SFX + music bed -> `build/mix_music.wav` + `mix_nomusic.wav` |
| `finish <ep> "<title>" [v1] [--no-export]` | 2-pass x264 + 2-pass `-14 LUFS / -1.5 dBTP` mux (`มีเพลง` + `ไม่มีเพลง`), preview, covers, review sheet; auto-exports channel deliverables to `exports/<channel>/<ep>/` |
| `export <ep> [--channel <id>]` | Copy only upload-ready finals (`* (มีเพลง).mp4`, `* (ไม่มีเพลง).mp4`, `ปก *.jpg/.png`) into `G:\Reel\exports\<channel>\<ep>\` and prune stale older versions |
| `clean <ep> [--dry-run]` | Delete disposable render cache inside `<ep>/out/` (`chunks/`, `full.mp4`, `enc/`, `full.offset`) without touching source, `assets/`, `final/`, or `exports/` |
| `qa <ep> <bench\|props\|handcheck\|zoom\|review\|checks> [arg]` | Run style-specific QA sheets (`checks` runs the 9 `whatif-flat` automated checks) |

## Audio & Loudness Standard
- Always deliver both `(มีเพลง).mp4` and `(ไม่มีเพลง).mp4`.
- Target loudness: `-14 LUFS` integrated, `-1.5 dBTP` true peak (2-pass linear `loudnorm`).
- Fix rounds: re-render only touched chunks with `--redo t0 t1` (or `--range t0 t1` to test), bump version (`v2`). Old finals are archived to `final/old-vN/`.
