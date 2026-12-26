# Channel: `comic-pet-en` — Comic Pet Lab (Pet Science & Animal POV)

- **Style Base (80%):** `comic-toon` (Style 2B: TED-Ed / Indie Comedy Ink — see [STYLE.md](../../styles/comic-toon/STYLE.md) and skill `reel-comic-toon`)
- **Sister Channel (TH):** Parallel English edition of [`comic-pet`](../comic-pet/CHANNEL.md) (`การ์ตูนภาษาน้อง`) — **reuses 85–90% of universal pet cast & pet anatomy sprites** from `/style-assets/pets/`, swapping only English scripts/jokes, localized pet names, self-contained Western human pet parents (`/channel-assets/cast/`), Gemini 3.8 English TTS, ultra-clean Group B visuals, and dedicated channel BGM.
- **Production Folder:** `G:\Reel\channels\comic-pet-en\episodes\`
- **Cloud-Sync Upload Folder:** `G:\Reel\exports\comic-pet-en\`
- **Recommended Brand Handles:** `@ComicPetLab` (backup: `@PetPOVLab`, `@ComicPetScience`)
- **Export & Metadata Standard (single master for YouTube Shorts & Facebook/Meta Reels):**
  - Uses dedicated 100% copyright-free channel BGM (`G:\Reel\channels\comic-pet-en\music\bgm.wav` — D major, 116 BPM, fingerpicked acoustic guitar / soft woodwind / pizzicato bass / finger-snap, 66.21s seamless loop) — cleanly separated from `comic-health`, `comic-health-en`, and Thai `comic-pet` for distinct Audio Fingerprints.
  - Every episode ships `metadata.txt` (YouTube Shorts + Facebook/Meta Reels blocks) so `reel.py finish` exports strictly **3 upload-ready files** to `exports/comic-pet-en/<slug>/`: `* (มีเพลง).mp4`, `ปก *.jpg`, and `metadata.txt` (`* (ไม่มีเพลง).mp4` stays inside `<ep>/final/` as backup).

## 1. Visual Identity & Niche DNA
- **Audience:** Global English-speaking dog & cat parents (US/UK/CA/AU/EU/Asia) who love relatable pet POV humor paired with crisp, vet-accurate biology.
- **Tone:** Witty, warm, neutral-American English — feels like *The Secret Life of Pets* meets a clean *TED-Ed* / *New Yorker* cartoon.
- **Ultra-Clean Full-Frame Cartoon (Group B Standard — Strictest Western Cleanliness, matching `comic-health-en` EP 09+):**
  - Keep characters **large and full-frame** so it feels like watching a cartoon, NOT a slide deck.
  - **ZERO** boxed Act-1 hook banners, **ZERO** warning pills / multi-word text boxes / stat cards / %-meters, **ZERO** Act-3 dark or boxed summary cards, and **ZERO** text duplicating spoken captions.
  - Only `<= 0.5s` glanceable non-reading cues are allowed: `STOP`, `r=72` icon-only corner badges (`drawCornerBadge` + `drawHumanEyeIcon` / `drawPetPawIcon`), `✓`/`✗` medallions, floating stamps (`drawGlanceStamp`), pure visual morphs, and diegetic in-scene props.
  - Legacy card helpers (`drawMinimalCard`, `drawMinimalPill`, `drawVisionSplitDivider`, `EN_PET_HOOK_STYLE`) remain in `channel.js` marked `@deprecated` for backward compatibility only.
- **4 Content Pillars:**
  1. **Animal Senses & Anatomy:** Color vision, hearing ranges, wet noses, head tilts, whiskers.
  2. **Weird Pet Behavior (Animal POV):** Kneading, butt-in-face, 3 AM zoomies, spinning before naps, hating closed doors.
  3. **Myth Busting:** Cats drinking milk, "1 dog year = 7 human years", wagging tail always means happy.
  4. **Everyday Household Dangers (Save Point):** Chocolate, grapes/raisins, onions, lilies, hot pavement heatstroke.

## 2. Permanent Recurring Pet Cast Bible (Shared `/style-assets/pets/`)
| Asset ID | Name (EN) | Role / Personality | Visual Silhouette | Gemini 3.8 Voice |
|---|---|---|---|---|
| `orange_cat` | **Milo** | Smug, dramatic ginger tabby who believes he owns the mortgage | Plump ginger tabby, pointed ears, blank eyes/mouth | `Puck` |
| `golden_dog` | **Barnaby** | Hyper-loyal, sweet golden retriever easily tricked by Milo | Warm golden retriever, floppy ears, blank eyes/mouth | `Sadachbia` |
| `tuxedo_cat` | **Cleo** | Deadpan, sharp tuxedo cat who drops dry facts | Black-and-white tuxedo cat, blank eyes/mouth | `Kore` |
| `corgi_dog` | **Biscuit** | Short-legged energetic corgi sidekick | Tan-and-white corgi, oversized ears, blank eyes/mouth | `Zephyr` |
| `vet` | **Dr. Clara** / **Dr. Leo** | Calm, upbeat veterinarian host (1–3 practical rules) | Vet cutout (teal-slate scrubs `#2E8583` + stethoscope) | `Aoede` (Clara) / `Charon` (Leo) |
| `owner_guy` | **Max** | Western pet dad (self-contained `/channel-assets/cast/main_guy.png` + `anchors.json`) | Cozy casual cobalt tee | `Orus` *(NEVER `Puck` alongside Milo!)* |
| `owner_woman` | **Chloe** | Western pet mom (self-contained `/channel-assets/cast/main_woman.png` + `anchors.json`) | Mustard sweater over white collar | `Leda` *(NEVER `Aoede` alongside Dr. Clara!)* |

### Strict Voice Collision Matrix
- **Zero duplicate Gemini 3.8 voices inside any single episode.**
- Default **EP 1+ EN Quartet:** **Max (`Orus`)** + **Barnaby (`Sadachbia`)** + **Milo (`Puck`)** + **Dr. Clara (`Aoede`)** — 4 completely distinct voices.
- If using **Chloe (`Leda`)** as pet mom alongside **Dr. Leo (`Charon`)** as vet, both stay collision-free with Milo (`Puck`) and Barnaby (`Sadachbia`).

## 3. Pet Face Rig & Art Rules
- Shared `/style-assets/pets/` cutouts leave eyes/brows/mouth **BLANK** with **baked-in pet nose & muzzle silhouette**, uniform fur color (never paste pale peach skin masks onto fur), `alpha_min=0` cutouts, `eyeStyle: 'sclera'`, `inkStyle: 'hand_inked'`, `blush: false`, `nose: false`.
- Always reuse calibrated `u, v` coordinates from PIL `calibration_grid.jpg` — identical across TH and EN!

## 4. 6-Format Rotation Library (`A–F` · Group B Ultra-Clean)
> Full 30-day bilingual release calendar (shared with `comic-pet`): [CONTENT_PLAN.md](../comic-pet/CONTENT_PLAN.md)

| Code | Format | Clean Full-Frame Visual Structure | Ending (Zero Summary Cards!) |
|---|---|---|---|
| **A** | `PET_POV_DRAMA` | Full-frame hook -> pet banter -> visual Bio Fact (`<= 0.5s` cues) -> owner twist | Confused owner + loop |
| **B** | `SPLIT_VISION` | **Clean Top-vs-Bottom split** (center `VS` + icon-only eye/paw corner badges) | Full-frame vet + toy medallions (`✓`/`✗`) + new toy loop |
| **C** | `PET_COURT` | Full-frame Animal Court: pet sues human habit | Gavel `BANG!` + floating `✗`/`✓` stamp |
| **D** | `MYTH_BUSTER` | Question + `3-2-1` -> pure visual reveal | Floating `✗` / `NO!` stamp + visual consequence |
| **E** | `PET_24H_POV` | 24H inside a pet's brain while you're gone/asleep | Diegetic clock cue + morning loop |
| **F** | `DANGER_ALERT` | Color-only danger gauge (`green -> yellow -> red`) · Tone A Emergency / Tone B Everyday | Full-frame cast acting out 1–3 survival steps + `✓`/`✗` icons |

## 5. Shorts Retention v2 + Group B Ultra-Clean Standards
- **Ultra-Clean Rule (`qa_gates.md` #35):** Big full-frame characters, zero card bloat, zero boxed Hook Banners, zero Act-3 summary/verdict cards, zero redundant text duplicating captions. Only `<= 0.5s` glanceable icons/stamps/props + always-on safe-zone captions (`y = H * 0.748`, `x = 490`, `maxW = 740`).
- **Native In-Scene Embedded Actors (`qa_gates.md` #36):** Embedded anatomical parts sit natively inside the 3/4 environment with perspective-aligned `drawCartoonFace` (never paste a flat cutout over an empty socket).
- **Rhythmic Pulsed Shiver (`qa_gates.md` #37):** Use `shiverEnv(t, period, duty)` instead of nonstop jitter.
- **Strict Per-Panel Lip-Sync Gating (`qa_gates.md` #38):** Gate `getMouthLevel` strictly to each panel's active speaking line (`t >= L.Lxx.t0 && t <= L.Lxx.t1`).
- **Target Duration:** **48–58s** (`pacing: "tight"`, `ending: "loop"`, `tail_pad: 0.0`, 15 ms anti-click seam).
- **TTS Model:** **`gemini-3.8-flash-tts`** (full-episode `gemini-3.8-flash-lite-tts` fallback on `429`; emergency backup `gemini-2.5-pro-preview-tts` full-episode per `qa_gates.md` #34 — **never mix models mid-episode**).
- **Hero Clearance:** Primary props strictly above captions (`y < 1340`).
- **Silent / Pinned Comment-Bait:** Put discussion prompt in `metadata.txt` / Pinned Comment — never beg for comments aloud at the end of the clip.

## 6. Visual / Color Overrides (`channel.js`)
```js
import {
  CHANNEL_ID,
  EN_PET_PALETTE,
  PET_FORMATS,
  DANGER_TONES,
  CLEAN_EN_PET_RULES,
  PET_FACE_PRESETS,
  shiverEnv,
  drawCornerBadge,
  drawCleanSplitDivider,
  drawGlanceStamp,
  drawHumanEyeIcon,
  drawPetPawIcon,
} from '/channel/channel.js';
```
*(Legacy helpers `EN_PET_HOOK_STYLE`, `drawMinimalCard`, `drawMinimalPill`, and `drawVisionSplitDivider` remain exported as `@deprecated` for backward compatibility only.)*
- **Sunny Minimalist Western Editorial Palette:** `INK #1F1C1A` · `PAPER #F7F3EB` · `CREAM #FFFDF8` · `HONEY #FFCE54` · `APRICOT #EE9B52` · `CORAL_PAW #E85D4A` · `MEADOW #C1E2C9` · `SKY_TOY #63B3E3` · `BERRY #D9433D` · `TEAL_VET #2E8583` · `SLATE #2D313B`

## 7. Quick-Start After Cloning from GitHub
1. Copy `.env.example` to `.env` in the repo root and set `GEMINI_API_KEY=...`.
2. Respect the **80/20 architecture**: never clone `shared/` or `styles/comic-toon/engine/`. Pull shared pets from `/style-assets/pets/` and self-contained Western pet parents from `/channel-assets/cast/` (`main_guy.png`, `main_woman.png`, `anchors.json`).
3. Standard episode workflow:
```powershell
# Generate Dr. Clara cutout for EN episodes (once):
python styles\comic-toon\tools\gen_assets.py channels\comic-pet-en\episodes\ep01-pet-color-vision --out-dir channels\comic-pet-en\assets
# Synthesize English TTS, prep, inspect stills, render, mix, and export:
python shared\tools\reel.py tts channels\comic-pet-en\episodes\<slug>
python shared\tools\reel.py prep channels\comic-pet-en\episodes\<slug>
python shared\tools\reel.py stills channels\comic-pet-en\episodes\<slug> 1.2 6.5 13.5 22.5 33.2 46.2 54.0
python shared\tools\reel.py render channels\comic-pet-en\episodes\<slug> --clean --workers 3
python shared\tools\reel.py audio channels\comic-pet-en\episodes\<slug>
python shared\tools\reel.py finish channels\comic-pet-en\episodes\<slug> "<Clean NTFS Title>" v1
```
4. Upload-ready deliverables (strictly 3 files) are exported to `exports/comic-pet-en/<slug>/`.

## 8. Episode Registry
| EP | Folder | Title | Format | Status |
|---|---|---|---|---|
| 01 | `ep01-pet-color-vision` | What Colors Do Dogs & Cats See? Why They Ignore Your Red Toy! | `SPLIT_VISION` | Script Draft (`dialogue.json`, mirrored blueprint in `comic-pet`) |
