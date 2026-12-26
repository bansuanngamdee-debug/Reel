# Channel: `comic-health-en` — Comic Health - Eng (Health Comedy Explainer)

- **Style Base (80%):** `comic-toon` (Style 2B: TED-Ed / Indie Comedy Ink — see [STYLE.md](../../styles/comic-toon/STYLE.md) and skill `reel-comic-toon`)
- **Sister Channel:** Parallel English edition of [`comic-health`](../comic-health/CHANNEL.md) — same proven story concepts & episode numbering, rebuilt with a **dedicated Western/Global stylized cast**, **minimalist Western editorial graphics**, and **worldwide neutral-American English** scripts & Gemini 3.8 TTS.
- **Channel Overrides (20%):** This file defines channel DNA, Western character bible, minimalist visual rules, and Episode Registry. Palette/hook/card helpers live in `channel.js`.
- **Production Folder:** `G:\Reel\channels\comic-health-en\episodes\`
- **Cloud-Sync Upload Folder:** `G:\Reel\exports\comic-health-en\`
- **Export & Metadata Standard (single master for YouTube Shorts & Facebook/Meta Reels):**
  - Uses dedicated 100% copyright-free channel BGM (`G:\Reel\channels\comic-health-en\music\bgm.wav` — G major 114 BPM pizzicato/kalimba/upright-bass groove, synthesized via `music/gen_bgm.py`), completely distinct from Thai `comic-health`'s C-major marimba for clean Audio Fingerprint separation. Auto-inherited by every episode via `channel.json`.
  - Each episode ships `metadata.txt` (YouTube Shorts + Facebook/Meta Reels blocks) so `reel.py finish` exports strictly **3 upload-ready files** to `exports/comic-health-en/<slug>/`: `* (มีเพลง).mp4`, `ปก *.jpg`, and `metadata.txt` (`* (ไม่มีเพลง).mp4` stays inside `<ep>/final/` as backup).

## Visual Identity (Shared Ink, Distinctly Western Arty Cast & Minimal Graphics)
- **Line Art & Texture (Brand Signature):** Same `#1F1C1A` hand-inked dip-pen outline, warm matte gouache shading, and unified watercolor paper grain (`drawPaperOverlay(ctx, { alpha: 0.20, seed: 42 })`).
- **Character Design:** Simplified, quirky, arty Western indie-editorial proportions (inspired by *The Simpsons* / *Bob's Burgers* / *New Yorker* / *TED-Ed* cartoons): bold geometric head silhouettes, playful stylized noses, graphic hair masses with diverse Western/global hair colors & silhouettes, **`eyeStyle: 'sclera'`** (crisp white cartoon eyeballs with `#1F1C1A` ink outline), and **`blush: false`** for crisp international cartoon readability.
- **Shared Organs (80% Reuse):** Pull clean non-gore cutaways from `/style-assets/organs/` (`stomach_cutaway.png`, `blood_vessel_cutaway.png`, `knee_joint_cutout.png`, etc.).
- **Ultra-Clean Full-Frame Cartoon (Group B Standard — EP 09+):** Zero boxed Act-1 hook banners, zero %-meters/multi-word HUDs, zero floating warning pills, zero Act-3 dark summary/verdict cards, and zero redundant text duplicating captions. Keep characters big & full-frame across all acts and return to a locked full-frame contextual room finale where 1:1 characters act out tips visually. Allow only `<= 0.5s` glanceable non-reading cues (`STOP`, `r=72` icon-only corner badges, `✓`/`✗`, and diegetic in-scene props). *(Legacy card helpers `drawMinimalCard`/`drawMinimalPill` remain in `channel.js` for EP 01–08 compatibility only.)*

## 9-Format Rotation Library (Mirroring `comic-health`)
| Code | Format | Narrative Hook | Non-Desk Ending |
|---|---|---|---|
| **A** | `ORGAN_DRAMA` | Everyday habit -> organs/tools bicker | Pharmacy/clinic counter + 3 minimal icon rules *(EP 1)* |
| **B** | `TIMELINE` | Stopwatch / escalating time stages (`00:01 -> 00:15`) | Warning gauge + 3-step brake |
| **C** | `SPLIT_TEST` | Top-vs-Bottom live comparison (`Right` vs `Wrong`) | Verdict Scoreboard |
| **D** | `ORGAN_COURT` | Courtroom trial: organ sues human habit | Gavel verdict + Verdict Card |
| **E** | `BODY_RPG` | 2D game HUD (`HP`, Boss level, damage pops) | `GAME OVER` / `VICTORY` + upgrade tip |
| **F** | `MYTH_BUSTER` | Question + `3-2-1` countdown guess | `MYTH BUSTED!` stamp + contrast card |
| **G** | `BODY_MYSTERY` | Detective board, red yarn, rule out suspects | `CASE CLOSED!` stamp |
| **H** | `POV_24H` | First-person "24H Shift of Organ X" | Overtime Timecard + morning loop |
| **I** | `SURVIVAL_COUNTDOWN` | Trigger event `T+0:00` -> live countdown timer & danger gauge (`green -> yellow -> red`) -> irreversible threshold · **2 tones:** **Tone A (Emergency Golden Hour)** & **Tone B (Everyday Ticking Time-Bomb)** | **Save Point** — 1–3 survival steps before time runs out + loop back to `T+0:00` |

> Full 30-day daily release calendar & format rotation plan (Days 1–30, shared with `comic-health`): [CONTENT_PLAN.md](../comic-health/CONTENT_PLAN.md)

## Shorts Retention v2 Standards
- **Target Duration:** **48–58s** (tight comedic pacing for high completion & loop rate).
- **Audio & Loop Seam:** `model: "gemini-3.8-flash-tts"` (`flash-lite-tts` full-episode fallback only if `429`), `"pacing": "tight"`, `"ending": "loop"`, `"tail_pad": 0.0`, combined head+tail silence `<= 50 ms`, full-volume final `0.2s` (`15 ms` anti-click fade in `audio.py`), audited with 2-loop seam check.
- **Voice Style:** Clear, neutral worldwide English (accessible to US/UK/EU/Asia global audiences).
- **Universal 9:16 Safe Zone:** Always-on captions (`y = H * 0.748`, `x = 490`, `maxW = 740`), hook banner outside `withCamera`, hero props strictly above `y < 1340`.

## Permanent Western/Global Cast (`/channel-assets/cast/`)
| ID | Name | Role | Visual Silhouette | Gemini 3.8 Voice |
|---|---|---|---|---|
| `doctor` | **Dr. Sam** | Channel Doctor / Host (Act 3) | Late 30s, sandy-auburn wavy tuft, rounded-square tortoiseshell glasses, navy-teal tee + lab coat | `Charon` |
| `main_guy` | **Max** | Main Everyday Guy (mid-20s) | Messy honey-blonde graphic hair, fair warm skin, dusty cobalt-blue tee | `Puck` |
| `main_woman` | **Chloe** | Main Everyday Woman (mid-20s) | Copper-ginger wavy bob, light warm skin, mustard sweater over white collar | `Aoede` |
| `elder` | **Arthur** | Older Gentleman (60s) | Fluffy snow-white side-tufts, round wire reading glasses, olive-sage vest (no mustache) | `Orus` |
| `teen` | **Zoe** | Global Teen Girl (~15) | Voluminous dark-brown curly puffs, warm caramel-brown skin, indigo-violet hoodie | `Leda` |
| `child` | **Toby** | Curious Kid (~6) | Big round cartoon head, sandy-blonde mop-top + cowlick, coral/cream striped tee + denim straps | `Zephyr` |

*Wildcard organ/tool voices:* `Sadachbia` (upbeat male pill/mascot), `Fenrir` (grumpy organ/boss), `Kore` (female organ).

## Channel Sets (`/channel-assets/`)
- `pharmacy_interior_standing.png` (minimalist Western pharmacy, 1-point perspective)
- `pharmacy_counter.png` & `pharmacy_counter_fg.png` (minimalist light-oak counter + foreground slice)
- `living_room_sofa.png` (minimalist Western sunlit living room + sage/oatmeal sofa, 1-point perspective)
- `dining_table_bg.png` (minimalist Western dining room + light-oak table + right clear water glass, 1-point perspective)
- `bedroom_nightstand_bg.png` (minimalist Western bedroom + left nightstand & drum-shade lamp, 1-point perspective)
- `office_morning_bg.png` (minimalist Western sunlit home-office desk corner, 1-point perspective)
- `nursery_room_bg.png` (cozy sunlit Western baby nursery + wooden slatted crib)
- `pediatric_nursery_stage_bg.png` (close-up Western pediatric/nursery teaching room + small right side table)
- `doctor_standing.png` (full-body head-to-toe standing Dr. Sam RGBA cutout, blank face)
- `morning_kitchen_bg.png` (bright sunlit minimalist Western morning kitchen + light oak/quartz foreground counter)

## Episode Registry
| EP | Folder | Title | Format | Final Ver | Duration | Status |
|---|---|---|---|---|---|---|
| 01 | `ep01-painkiller-gps` | Do Painkillers Have GPS? | `ORGAN_DRAMA` | `v2` | `58.85s` | Done (`-13.9 LUFS`, `flash-tts`, dedicated EN `bgm.wav` G-major 114 BPM, `0 ms` loop seam, Western 6-cast & minimal pharmacy) |
| 02 | `ep02-acid-reflux` | Why Does Lying Down After Eating Cause Acid Reflux? | `TIMELINE` | `v1` | `58.80s` | Done (`-14.0 LUFS`, `flash-lite-tts` due to `flash-tts` 100 RPD quota, dedicated EN `bgm.wav`, `0 ms` mix loop seam, Chloe + pizza/burger feast) |
| 03 | `ep03-capsule-split-test` | Never Open or Chew a Capsule Before Swallowing! | `SPLIT_TEST` | `v1` | `57.65s` | Done (`-14.0 LUFS`, `flash-lite-tts`, dedicated EN `bgm.wav`, `12 ms` loop seam, Arthur + Dr. Sam `STOP` cut-in, 35 SFX, `SAFE 100%` vs `WRECKED!`) |
| 04 | `ep04-antibiotic-rpg` | Stopping Antibiotics Early = Boss Level 99! | `BODY_RPG` | `v1` | `56.20s` | Done (`-14.0 LUFS`, `flash-lite-tts`, dedicated EN `bgm.wav`, `5 ms` loop seam, Max + Dr. Sam `STOP` cut-in, 29 SFX, 4-actor sync, `GAME OVER`) |
| 05 | `ep05-coffee-empty-stomach-court` | Stomach Sues Iced Coffee! Drinking on an Empty Stomach | `ORGAN_COURT` | `v1` | `57.77s` | Done (`-14.0 LUFS`, `flash-lite-tts`, dedicated EN `bgm.wav`, `2.6 ms` loop seam, Chloe + kraft-sleeve café coffee, 19 SFX, `121 BPM` ECG, `GUILTY!`) |
| 06 | `ep06-rice-up-nose-mystery` | Why Does Rice Shoot Up Your Nose When You Laugh? | `BODY_MYSTERY` | `v1` | `57.83s` | Done (`-14.0 LUFS`, `flash-lite-tts`, dedicated EN `bgm.wav`, `0 ms` loop seam, Max + fork, Western `dining_table_bg`, 24 SFX, `CASE CLOSED!`) |
| 07 | `ep07-baby-water-myth` | Fact or Myth! Why Babies Under 6 Months Cannot Drink Water | `MYTH_BUSTER` | `v1` | `54.47s` | Done (`-14.0 LUFS`, `flash-lite-tts`, dedicated EN `bgm.wav`, `15 ms` loop seam, Arthur + Western baby + standing Dr. Sam, 27 SFX, `MYTH BUSTED!`) |
| 08 | `ep08-liver-24h-pov` | 24 Hours as Your Liver! Why It Never Gets to Sleep | `POV_24H` | `v1` | `56.17s` | Done (`-14.0 LUFS`, `flash-lite-tts`, dedicated EN `bgm.wav`, `5 ms` loop seam, Max + extra-sweet iced caramel latte, 30 SFX, `24H OVERTIME!`) |
