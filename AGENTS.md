# G:\Reel Studio Rules (4-Layer Multi-Channel Architecture)

## 1. 4-Layer Workspace Layout
- `shared/`: Core CLI (`shared/tools/reel.py`), Gemini 3.8 TTS, faster-whisper, Playwright, fonts, caches (Single Source of Truth).
- `styles/`: 80% reusable style engines + shared style assets (`comic-toon`, `whatif-flat`, `iso-scale-zoom`, `geo-chibi-map`, `xray-body`).
- `channels/<id>/`: 20% channel workspace (`channel.json`, `CHANNEL.md`, `channel.js`, `assets/`, `episodes/<slug>/`).
- `exports/<id>/<slug>/`: Cloud-sync-ready upload-only deliverables — strictly 3 files per episode: latest `* (มีเพลง).mp4` (single copyright-free master for both YouTube Shorts & Facebook/Meta Reels), `ปก *.jpg/.png`, and `metadata.txt` (YouTube Shorts + Facebook/Meta Reels copy-paste blocks). Keep `* (ไม่มีเพลง).mp4` inside `<ep>/final/` as local backup — zero `preview-*`, `review-sheet-*`, `old-v*`, or `out/` cache in `exports/`.
- `episodes/`: Legacy/sandbox examples kept untouched unless explicitly migrated.

## 2. 80/20 Override & Promotion Rule
- Never clone `shared/` or `styles/<style>/engine/` per niche/channel. Keep 1 Skill per Style and customize each niche via `channels/<id>/CHANNEL.md`, `channel.js`, and `assets/`.
- Always read `channels/<id>/CHANNEL.md` before scripting or generating assets for an episode in that channel.
- Separate `/learn` scope cleanly: reusable technical/engine standards go to the Style Skill; niche tone/cast/palette rules go to `channels/<id>/CHANNEL.md`.
- Promote proven 20% assets or code helpers into `styles/<style>/` when multiple channels need them.

## 3. Standard Channel, Export & Cleanup Commands
- List / create channel: `python G:\Reel\shared\tools\reel.py channel list` | `channel new <id> <style> "<name>"`
- New episode in channel: `python G:\Reel\shared\tools\reel.py new <style> <slug> "<title>" --channel <id>`
- `reel.py finish` auto-exports channel deliverables to `exports/<id>/<slug>/` and prunes stale versions (pass `--no-export` to skip, or run `reel.py export <ep>` manually).
- Free disk space safely with `python G:\Reel\shared\tools\reel.py clean <ep> [--dry-run]` (deletes only disposable `<ep>/out/` render cache; never deletes source, `assets/`, `final/`, or `exports/`).
