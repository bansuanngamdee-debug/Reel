# Channel: `comic-pet` — การ์ตูนภาษาน้อง (Pet Science & Animal POV)

- **Style Base (80%):** `comic-toon` (Style 2B: TED-Ed / Indie Comedy Ink — ดูมาตรฐานเทคนิคใน [STYLE.md](../../styles/comic-toon/STYLE.md) และสกิล `reel-comic-toon`)
- **Sister Channel (EN):** ช่องคู่ขนานภาษาอังกฤษ [`comic-pet-en`](../comic-pet-en/CHANNEL.md) (`Comic Pet Lab`) — ใช้แก๊งสัตว์และภาพกายวิภาคกลาง `/style-assets/pets/` ร่วมกัน ~85–90% แยกเฉพาะสคริปต์/มุก เสียง TTS ชื่อตัวละคร พาเลตต์ UI และเพลง BGM
- **Production Folder:** `G:\Reel\channels\comic-pet\episodes\`
- **Cloud-Sync Upload Folder:** `G:\Reel\exports\comic-pet\`
- **Recommended Brand Handles:** `@ComicPetTH` / `@KartoonPasaNong` (สำรอง: `@PasaNongToon`)
- **Export & Metadata Standard (ไฟล์เดียวลงได้ทั้ง YouTube Shorts & Facebook/Meta Reels):**
  - ใช้เพลงประจำช่องสังเคราะห์จากโค้ด 100% ปลอดลิขสิทธิ์ (`G:\Reel\channels\comic-pet\music\bgm.wav` — F major, 120 BPM, ukulele/glockenspiel/woodblock, 64.00s seamless loop) — แยก Audio Fingerprint ชัดเจนจาก `comic-health`, `comic-health-en`, และ `comic-pet-en`
  - ทุกตอนใส่ `metadata.txt` (แยกบล็อก YouTube Shorts + Facebook/Meta Reels) เพื่อให้ `reel.py finish` ส่งออกเข้า `exports/comic-pet/<slug>/` เฉพาะ **3 ไฟล์พร้อมอัปโหลด**: `* (มีเพลง).mp4`, `ปก *.jpg`, และ `metadata.txt` (เก็บ `* (ไม่มีเพลง).mp4` สำรองไว้ใน `<ep>/final/`)

## 1. Niche DNA & จุดขายช่อง
- **ตลาดเป้าหมาย:** คนเลี้ยงหมา–แมวและทาสสัตว์ในไทย (เทรนด์ Pet Humanization) ที่ชอบคลิปตลกเข้าใจง่ายและชอบคอมเมนต์เล่าพฤติกรรมสัตว์ที่บ้านตัวเอง
- **จุดต่าง:** เล่าเรื่อง **ชีววิทยา + พฤติกรรม + สุขภาพเบื้องต้นของสัตว์เลี้ยง** ผ่านมุมมองและบทสนทนาของตัวสัตว์เอง (Animal POV) แบบการ์ตูน 2D ลายเส้น TED-Ed Ink — แทนที่คลิปถ่ายสัตว์จริงหรือสัตวแพทย์นั่งพูดตรง ๆ
- **4 เสาหลักหัวข้อ:**
  1. **ประสาทสัมผัส & กายวิภาค:** ตาเห็นสีอะไร, หูได้ยินแค่ไหน, จมูกเปียกไว้ทำอะไร, เอียงคอเพื่ออะไร
  2. **พฤติกรรมแปลก ๆ มุมมองสัตว์ (Animal POV):** นวดพุง, เอาก้นจ่อหน้า, วิ่งซูมมี่ตี 3, หมุนตัวก่อนนอน, ชอบปิดกั้นประตู
  3. **ความเชื่อผิด ๆ ที่ทาสทำบ่อย (Myth Buster):** แมวกินนมวัวได้ไหม, หมา 1 ปี = คน 7 ปีจริงเหรอ, กระดิกหาง = ดีใจเสมอไปไหม
  4. **อาหาร & อันตรายใกล้ตัว (Danger Alert):** ช็อกโกแลต, องุ่น/ลูกเกด, หัวหอม, ดอกลิลลี่, พื้นปูนร้อนช่วงบ่าย

## 2. Permanent Recurring Pet Cast Bible (`/style-assets/pets/`)
> ตัวละครสัตว์กลางเก็บที่ `G:\Reel\styles\comic-toon\assets\pets\` (เรียกผ่าน `/style-assets/pets/...` หรือ `ref: "style:pets/..."`) เพื่อแชร์ให้ `comic-pet-en` ใช้ซ้ำได้โดยไม่ต้องเจนภาพซ้ำ!

| Asset ID | ชื่อ (TH) | คาแรคเตอร์ / บทบาท | ลักษณะภาพ | Gemini 3.8 Voice |
|---|---|---|---|---|
| `orange_cat` | **เจ้าส้ม** | แมวส้มจอมบงการ ปากแจ๋ว คิดว่าตัวเองเป็นเจ้านายบ้าน ชอบนินทาทาส | แมวแท็บบี้ส้มอวบนิด ๆ หูตั้ง หนวดคม เว้นตา-ปาก | `Puck` |
| `golden_dog` | **เจ้าโบ้** | หมาโกลเด้นสายซื่อ พลังล้น รักทาสสุดหัวใจ ชอบโดนแมวส้มหลอก | โกลเด้นรีทรีฟเวอร์สีทองอบอุ่น หูพับนุ่ม เว้นตา-ปาก | `Sadachbia` |
| `tuxedo_cat` | **คุณดำ** | แมวทักซิโดหน้าขรึม ฉลาด สายจับผิด ข้อเท็จจริงแน่น | แมวขาว-ดำใส่ถุงเท้าขาว หน้าตาย เว้นตา-ปาก | `Kore` |
| `corgi_dog` | **เจ้าปัง** | คอร์กี้ขาสั้นจอมซน สายอยากรู้อยากเห็น ตัวช่วยสร้างมุก | คอร์กี้สีน้ำตาล-ขาว ตู้อ้วน หูใหญ่ เว้นตา-ปาก | `Zephyr` |
| `vet` | **หมอพีท** | สัตวแพทย์ประจำช่อง (อบอุ่น ขี้เล่น สรุป Bio Fact 1–3 ข้อ) | สัตวแพทย์หนุ่มไทยใส่กาวน์สีเขียวน้ำทะเลอ่อน (`#3A8E8C`) + หูฟัง | `Charon` |
| `owner_woman` | **ทาส/เจ้าของ (ญ)** | Reuse `/style-assets/cast/main_woman` (ใส่ชุดอยู่บ้าน/รับมุกต้น–ท้าย) | อ้างอิง `anchors.json` เดิม | `Aoede` |
| `owner_guy` | **ทาส/เจ้าของ (ช)** | Reuse `/style-assets/cast/main_guy` (รับมุกต้น–ท้าย) | อ้างอิง `anchors.json` เดิม | `Orus` *(ห้ามใช้ `Puck` ชนกับเจ้าส้ม!)* |

### กฎเหล็กกันเสียงชน (Voice Collision Matrix)
- **ห้ามใช้ Gemini 3.8 Voice ซ้ำกันในตอนเดียวกันเด็ดขาด!**
- ถ้ามี **เจ้าส้ม (`Puck`)** ในตอน → ฝั่งเจ้าของชายให้ใช้ **`Orus`** (หรือใช้เจ้าของหญิง **`Aoede`**) เสมอ
- ถ้ามี **หมอพีท (`Charon`)** + **เจ้าโบ้ (`Sadachbia`)** + **เจ้าส้ม (`Puck`)** + **เจ้าของหญิง (`Aoede`)** → เสียงไม่ชนกัน 4 ตัวรวด
- ถ้ามี **คุณดำ (`Kore`)** หรือ **เจ้าปัง (`Zephyr`)** เพิ่มเข้ามา → ใช้แทนหรือสลับกับตัวที่ไม่ได้พูดในตอนนั้น

## 3. Pet Face Rig & Art Rules (มาตรฐานเฉพาะสัตว์เลี้ยง)
- **Blank Eyes/Mouth, Baked-in Nose & Muzzle:** เจนภาพสัตว์พื้นใส (`background="transparent"`, `alpha_min=0`) โดย **เว้นเฉพาะพื้นที่ตา คิ้ว และปากโล่งไว้** แต่ **คงรูปจมูกและช่วงสันปากยื่น (muzzle)** ไว้กับตัวสัตว์ เพื่อให้ได้เอกลักษณ์หมา–แมวที่ดูน่ารัก ไม่เหมือนเอาหน้าคนมาแปะ
- **Uniform Fur Color:** ห้ามแปะมาสก์วงรีสีเนื้อ/พีชบนขนสัตว์เด็ดขาด คงสีขนเป็นเนื้อเดียวกันทั้งใบหน้า
- **Universal Face Rig Settings:** ใช้ `PET_FACE_PRESETS` จาก `channel.js` (`eyeStyle: 'sclera'`, `inkStyle: 'hand_inked'`, `blush: false`, `nose: false`) เพื่อให้อารมณ์ตาเหลือก, `resigned` (เอือมทาส), `shock`, `smirk` ชัดเจนบนจอมือถือ
- **PIL Calibration:** หลังเจนภาพสัตว์ทุกท่า (`front`, `tilt`, `side`, `loaf`) ต้องวัดพิกัด `u, v` จริงด้วย Python/PIL จาก `calibration_grid.jpg` ทุกครั้ง — ห้ามเดาพิกัดด้วยตาเปล่า

## 4. ระบบสลับ 6 รูปแบบ (Format Library A–F · Group B Full-Frame Clean Cartoon)
> ดูตารางคิว 30 วันแรก (EP 01–30, `6 formats × 5 รอบ`) ได้ที่ [CONTENT_PLAN.md](./CONTENT_PLAN.md)

| รหัส | Format | โครงสร้างภาพ & จังหวะเล่า (แบบคลีนเต็มเฟรม) | วิธีปิดฉาก (ไม่ใช้การ์ดสรุปใหญ่!) | ตัวอย่างเหมาะกับ |
|---|---|---|---|---|
| **A** | `PET_POV_DRAMA` | Hook → สัตว์คุย/นินทาทาสเต็มเฟรม → เฉลย Bio Fact ด้วยภาพ/ไอคอน ≤ 0.5 วิ → หักมุม | หน้าทาสงงเต็มเฟรม + Loop กลับเฟรมเปิด | หมาเอียงคอ, ทำไมหมาดมก้น |
| **B** | `SPLIT_VISION` | **แบ่งจอบน–ล่างคลีน ๆ** (เส้นกั้น + `VS` + ไอคอนกลมตา/อุ้งเท้า) เทียบ **"สายตาคน" vs "สายตาสัตว์"** | สัตวแพทย์ยืนเต็มเฟรม + ลูกบอล/พร็อพ ✓/✗ + ทาสถือของเล่นใหม่ (Loop) | หมาแมวเห็นสีอะไร, เสียงพลุ/ดูดฝุ่น |
| **C** | `PET_COURT` | ศาลสัตว์เลี้ยงเต็มเฟรม แมว/หมายื่นฟ้องพฤติกรรมทาส | ค้อนศาล `ปัง!` + แสตมป์ ≤ 0.5 วิ (`✗`/`✓`) | เอาก้นจ่อหน้า, แกล้งวางแตงกวา, ปิดประตู |
| **D** | `MYTH_BUSTER` | คำถามชวนเถียง + นับ `3-2-1` → เฉลยด้วยภาพจริง | แสตมป์ `✗`/`NO!` ลอยตัว + ตัวละครแสดงผลลัพธ์ | นวดพุง, แมวกินนมวัว, หมา 1 ปี = 7 ปี |
| **E** | `PET_24H_POV` | POV 1 วันเต็มในหัวสัตว์ตอนทาสไม่อยู่/หลับ | ตัวเลขนับชั่วโมงมุมจอ/นาฬิกาในฉาก + Loop วนเช้าวันใหม่ | ซูมมี่ตี 3, หมาทำอะไรตอนรอเรากลับบ้าน |
| **F** | `DANGER_ALERT` | นับเวลา/เกจสีล้วน (`เขียว→เหลือง→แดง`) · **โทน A ฉุกเฉิน** / **โทน B ของใกล้ตัว** | ตัวละครสาธิตวิธีป้องกัน 1–3 ข้อเต็มเฟรม + ไอคอน `✓`/`✗` (ดัน Save & Share) | ช็อกโกแลต, องุ่น, ดอกลิลลี่, พื้นปูนร้อน |

## 5. มาตรฐาน Shorts Retention v2 + Full-Frame Clean Cartoon (Group B — บังคับใช้ทุกตอนตั้งแต่ EP 01 `v2`+)
- **Full-Frame Clean Cartoon Standard (เทียบมาตรฐาน `comic-health` EP 10 `v4`):** ให้คนดูรู้สึกเหมือน **"ดูการ์ตูน"** ไม่ใช่สไลด์สอนหนังสือ:
  - **งด** กล่อง `drawHookBanner` ทับหัวตอนเปิด, **งด** เกจ % / ป้ายเตือนข้อความย่อย, **งด** การ์ดสรุป/Verdict กล่องใหญ่ใน Act 3, **งด** เขียนข้อความซ้ำซับล่าง และ **ห้าม** ย่อตัวสัตว์/สัตวแพทย์เพื่อหลบการ์ด
  - ทุกกราฟิกเสริมนอกจากซับล่างต้อง **ดูเข้าใจได้ใน `<= 0.5 วินาที` โดยไม่ต้องอ่าน** (`STOP`, `r=72` ไอคอนกลมมุมจอไร้ข้อความ, เครื่องหมาย `✓`/`✗`, แสตมป์ลอยตัว, ภาพ Morph/เปรียบเทียบล้วน หรือพร็อพจริงในฉาก)
  - ตอนจบให้ตัดกลับมา **ฉากห้อง/สนามหญ้าเต็มเฟรม** (`zoom: 1.00` นิ่ง) สัตวแพทย์และสัตว์เลี้ยงสเกลเต็มตัวสาธิตทริก 1–3 ข้อแทนการอ่านการ์ด
- **Native In-Scene Embedded Actors (`qa_gates.md` #36):** หากตัวละครเป็นส่วนหนึ่งของโครงสร้างฉาก/กายวิภาค (เช่น เขี้ยว/เล็บ/อวัยวะฝังในแถว) ให้วาดโครงสร้างนั้นเนียนเป็นมุม 3/4 เดียวกับฉากแล้ววางเฉพาะหน้า `drawCartoonFace` ตามมุม Perspective (`ctx.transform(...)`) — ห้ามแปะตัวละครหน้าตรงลอยทับหลุมว่าง
- **Rhythmic Pulsed Shiver (`qa_gates.md` #37):** ตัวละครสั่นตกใจ/เจ็บ/กลัวใช้ `shiverEnv(t, period, duty)` แบบสั่นเป็นจังหวะมีพัก ไม่สั่นค้างตลอดบรรทัด
- **Strict Per-Panel Lip-Sync Gating (`qa_gates.md` #38):** ฉากแบ่งจอหรือมีตัวละครหลายคน ต้องเกต `getMouthLevel` ตามช่วง `Lxx.t0..Lxx.t1` ของตัวที่พูดจริงเท่านั้น ตัวที่เงียบปากต้องปิดสนิท 100%
- **ความยาวเป้าหมาย:** **48–58 วินาที** (`pacing: "tight"`, `ending: "loop"`, `tail_pad: 0.0`, 15 ms anti-click seam)
- **โมเดลเสียง:** **`gemini-3.8-flash-tts`** ทั้งตอน (fallback `gemini-3.8-flash-lite-tts` เฉพาะตอนติดโควตา 429; กรณี 3.8 ทั้งคู่เต็มโควตา 429 ใช้ `gemini-2.5-pro-preview-tts` ทั้งตอนตาม `qa_gates.md` #34 — **ห้ามผสมโมเดลกลางตอนเด็ดขาด!**)
- **โครงสร้างจังหวะ 4 ช่วง (Hook 0–3s → Animal POV 3–20s → Bio Fact 20–45s → Twist/Loop 45–58s)**
- **Universal 9:16 Safe Zone:** ซับล่าง `y = H * 0.748` (`1436`), `x = 490`, `maxW = 740` (เปิดต่อเนื่อง `0:00 → end`); ของเล่น/Hero prop อยู่สูงกว่า `y < 1340`
- **Pinned Comment Bait:** ไม่พูดขอไลก์/ขอคอมเมนต์ท้ายคลิป (เพื่อรักษา Loop) แต่ใส่คำถามชวนเจ้าของสัตว์มาเล่าเรื่องน้องที่บ้านใน `metadata.txt` / Pinned Comment ทุกตอน

## 6. Visual / Color Overrides (`channel.js`)
```js
import {
  CHANNEL_ID,
  PET_PALETTE,
  PET_FORMATS,
  DANGER_TONES,
  CLEAN_PET_RULES,
  PET_FACE_PRESETS,
  shiverEnv,
  drawCornerBadge,
  drawCleanSplitDivider,
  drawGlanceStamp,
  drawHumanEyeIcon,
  drawPetPawIcon,
} from '/channel/channel.js';
```
*(Helper เก่าอย่าง `PET_HOOK_STYLE`, `drawPetCard`, `drawPetPill`, `drawVisionSplitDivider` ยังคงเก็บไว้ใน `channel.js` เพื่อไม่ให้โค้ดเก่าพัง — ไม่แนะนำให้ใช้ในตอนใหม่แบบ Group B Clean)*
- พาเลตต์ **Warm Honey-Apricot & Meadow Pet Cafe:** `INK #1F1C1A` · `PAPER #F5EFE4` · `CREAM #FFFDF7` · `HONEY #FFD56B` · `APRICOT #F2A663` · `CORAL_PAW #EE6C5B` · `MEADOW #B8DEC2` · `SKY_TOY #7CC2E8` · `BERRY #D9534F` · `TEAL_VET #3A8E8C` · `PLUM_CAT #6E5A7A`

## 7. Quick-Start หลังโคลนจาก GitHub (สำหรับผู้ผลิตต่อ)
1. คัดลอก `.env.example` เป็น `.env` ที่รากโปรเจกต์ `G:\Reel\.env` แล้วใส่ `GEMINI_API_KEY=...`
2. ระบบใช้ **80/20 Architecture**: ห้ามก๊อป `shared/` หรือ `styles/comic-toon/engine/` มาแก้แยกในช่อง ให้ใช้ตัวละครสัตว์กลางจาก `/style-assets/pets/` และแก้เฉพาะไฟล์ใน `channels/comic-pet/`
3. คำสั่งหลักสำหรับผลิตตอนใหม่:
```powershell
python shared\tools\reel.py new comic-toon <slug> "<ชื่อคลิป>" --channel comic-pet
python styles\comic-toon\tools\gen_assets.py channels\comic-pet\episodes\<slug>
python shared\tools\reel.py tts channels\comic-pet\episodes\<slug>
python shared\tools\reel.py prep channels\comic-pet\episodes\<slug>
python shared\tools\reel.py stills channels\comic-pet\episodes\<slug> 1.2 6.5 13.5 22.5 33.2 46.2 54.0
python shared\tools\reel.py render channels\comic-pet\episodes\<slug> --clean --workers 3
python shared\tools\reel.py audio channels\comic-pet\episodes\<slug>
python shared\tools\reel.py finish channels\comic-pet\episodes\<slug> "<ชื่อคลิปไร้เครื่องหมาย ?:*>" v1
```
4. เช็กผลลัพธ์ส่งออก 3 ไฟล์พร้อมอัปโหลดที่ `exports/comic-pet/<slug>/`

## 8. Episode Registry
| EP | Folder | Title | Format | Status |
|---|---|---|---|---|
| 01 | `ep01-pet-color-vision` | หมาแมวเห็นสีอะไร? ทำไมของเล่นสีแดงที่เราซื้อให้มันถึงไม่ยอมเล่น | `SPLIT_VISION` *(Group B Clean)* | Finished v2 Clean (Exported — 57.23s, -14.0 LUFS; v1 kept in `final/`) |
