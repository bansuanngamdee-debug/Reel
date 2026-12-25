# Style #5: `comic-toon` (Hybrid AI Layered Art + Code Face Rig & Physics)

สไตล์ที่ 5 สำหรับ `G:\Reel`: **การ์ตูน 2D เส้นคม + อวัยวะ/พร็อพพูดได้** แบบช่อง Medical Comedy Explainer (`Health Manager`) โดยแยกงานเป็น 2 ชั้นชัดเจน:
- **ชั้นภาพ (Art Layer):** ใช้ `gemini-nano-banana-3` เจนภาพ 2D Cutout พื้นใส (`background: "transparent"`) และฉากแบบ **Blank Face** (เว้นพื้นที่ตา/คิ้ว/ปากว่างไว้) พร้อม **Reference Chaining** (`ref`) เพื่อล็อกสัดส่วนข้ามท่า (เช่น `guy_idle -> guy_grab`, `arm_base -> arm_bulge`)
- **ชั้นการเคลื่อนไหว (Animation Layer):** Canvas 2D 30fps แบบ Deterministic คุม **Universal Face Rig** (`facerig.js`), การกลอกตามองเป้าหมายจริง (`lookAt`), ลิปซิงก์จากคลื่นเสียงจริง (`lipsync.json`), ฟิสิกส์แรงโน้มถ่วง, เส้นมีดกรีด, ก้อนควันการ์ตูน และซับไทยเด้งคำ (`Kanit 700`)

---

## Workflow การผลิต 1 ตอน

```powershell
# 1. สร้างตอนใหม่จากเทมเพลต
python G:\Reel\shared\tools\reel.py new comic-toon <slug> "<ชื่อคลิป>"

# 2. เจนภาพ 2D + calibration_grid.jpg (ตรวจสอบความเนียนและอ่านพิกัด anchor)
python G:\Reel\styles\comic-toon\tools\gen_assets.py G:\Reel\episodes\<slug>

# 3. เจนเสียงหลายตัวละคร + ตัดเดดแอร์ + lipsync.json + dialogue_timing.json
python G:\Reel\shared\tools\reel.py tts G:\Reel\episodes\<slug>

# 4. เช็ก syntax + export events.json
python G:\Reel\shared\tools\reel.py prep G:\Reel\episodes\<slug>

# 5. เรนเดอร์ภาพนิ่งตรวจสอบทุกบีต (ตรวจ qa/stills/sheet.jpg ก่อนเรนเดอร์เต็ม)
python G:\Reel\shared\tools\reel.py stills G:\Reel\episodes\<slug> 0.5 1.8 3.2 5.0 7.0 9.5 12.0 15.0

# 6. เรนเดอร์วิดีโอเต็ม + มิกซ์ SFX/BGM + ปิดงาน -14 LUFS
python G:\Reel\shared\tools\reel.py render G:\Reel\episodes\<slug> --workers 3
python G:\Reel\shared\tools\reel.py audio G:\Reel\episodes\<slug>
python G:\Reel\shared\tools\reel.py finish G:\Reel\episodes\<slug> "<ชื่อคลิป>" v1
```

---

## Universal Face Rig & Engine API (`engine/facerig.js`, `engine/engine.js`)

```js
import {
  drawWatercolorWash,
  drawPaperOverlay,
  drawAnchoredFace,
  drawPopCaption,
} from '/engine.js';
import { drawCartoonFace } from '/facerig.js';

// 1. วาดพื้นหลังกระดาษ + วงสีน้ำ (สำหรับฉาก Act 2 หรือคัตเอาต์)
drawWatercolorWash(ctx, { bg: '#F5EFE4', color: 'rgba(182, 206, 185, 0.52)' });

// 2. แปะหน้ามนุษย์ประจำช่องจากพิกัด /style-assets/cast/anchors.json (รองรับ flipX อัตโนมัติ)
drawAnchoredFace(ctx, docRect, anchors.doctor, {
  expr: 'happy',
  mouth: getMouthLevel(lipsync, 'doctor', t),
  lookAt: patientEye,
  t,
  seed: 3,
});

// 3. วาดหน้าอวัยวะ/พร็อพเฉพาะตอน
drawCartoonFace(ctx, {
  x, y,                 // จุดกึ่งกลางระหว่างดวงตา (world coords)
  scale: 1.0,
  rot: 0,               // หมุนตามมุมแขน/อวัยวะ (radians)
  mode: 'organ',        // 'organ' | 'human'
  expr: 'worried',      // 'neutral' | 'worried' | 'shock' | 'pain' | 'smirk' | 'happy' | 'confused' | 'angry' | 'resigned'
  lidColor: null,       // สีเปลือกตาครึ่งดวงสำหรับ expr: 'resigned' (ค่าเริ่มต้น rgba(31,28,26,0.18))
  mouth: 0.45,          // ค่า 0..1 จาก getMouthLevel(lipsync, speaker, t)
  lookAt: [tx, ty],     // พิกัดเป้าหมายบนจอ 1080x1920 ที่ให้ตากลอกมอง
  t, seed: 1,
  eyeGap: 46, eyeRx: 22, eyeRy: 27, mouthY: 48,
  browY: null, browW: null, browThick: 1.0, mouthScale: 1.0,
  ink: '#1F1C1A', lw: 4.2,
  inkStyle: 'hand_inked', // 'clean' | 'hand_inked' (เส้นหมึกซ้อน 2 รอบ + แก้มสีน้ำ)
  eyeStyle: 'sclera',     // 'sclera' (อวัยวะ) | 'dot' (มนุษย์: ตาทึบปกติ ดีดตาขาวเฉพาะ shock)
  blush: false, nose: false, maskCover: false,
});

// 4. เคลือบฟิล์มกระดาษสีน้ำทับทั้งเฟรม (หลัง sprite + Face Rig และก่อนซับไทย Safe Zone)
drawPaperOverlay(ctx, { alpha: 0.20, seed: 42 });
drawPopCaption(ctx, timing, t, { y: H * 0.748, x: 490, maxW: 740, size: 78, stroke: '#1F1C1A' });
```

### Shorts Retention v2 APIs (Backward-Compatible)
- **Motivated Dynamic Camera (`evalCameraTrack`):** คืน `{ zoom, x, y, shakeAmp, t }` พร้อมส่งเข้า `withCamera(ctx, cam, fn)` เพื่อขยับมุมกล้องตามจังหวะบท (เช่น Push-in ช่วง `0–2.5s`, Punch-in/Pull-out ทุก `3–5s`) รองรับ `ease`: `'cut' | 'linear' | 'eo' | 'ei' | 'eio' | 'back'` และ `opts`: `{ driftAmp, driftZoom, driftSpeed }`
  ```js
  import { evalCameraTrack, withCamera, drawHookBanner } from '/engine.js';

  const cam = evalCameraTrack([
    { t: 0.0, zoom: 1.0, x: 540, y: 960 },
    { t: 2.2, zoom: 1.18, x: 520, y: 840, ease: 'eo' },
    { t: 5.0, zoom: 1.04, x: 540, y: 920, ease: 'eio' },
  ], t, { driftAmp: 6, driftZoom: 0.01 });

  withCamera(ctx, cam, () => { /* ฉาก + ตัวละคร + Face Rig */ });
  // Screen-Space Locked (นอก withCamera): ห้ามขยับ/สั่นตามกล้อง
  drawHookBanner(ctx, 'กินเสร็จแล้วนอนทันที\nเกิดอะไรในท้อง?', t, { tStart: 0, tEnd: 2.8, tag: 'จริงไหม?' });
  drawPopCaption(ctx, timing, t);
  ```
- **Top Curiosity Hook Banner (`drawHookBanner`):** ป้ายพาดหัวขอบหมึก TED-Ed Ink เด้งช่วง `0.0–2.8s` โซนบน (`y = 225`, `maxW = 860`) ช่วยดึงสายตาคนไถฟีดแบบปิดเสียง รองรับ `\n` และตัด 2 บรรทัดอัตโนมัติ (เรียกนอก `withCamera` เสมอ)
- **Tight Pacing / Loop / Hard-Stop TTS (`tools/tts_dialogue.py`):** รองรับฟิลด์เสริมใน `dialogue.json` (ถ้าไม่ระบุจะใช้ค่า `standard` เดิมทุกประการ):
  - `"pacing": "tight"` — บีบช่องว่างระหว่างบรรทัด (`pre_gap: 0.05`, `post_gap: 0.07`, บรรทัดแรก `0.03`, `lead_pad/trail_pad` กระชับ)
  - `"ending": "loop" | "hard_stop"` — ตัดจบไวไร้ Outro (`post_gap` ท้าย `0.0`, `tail_pad: 0.06` สำหรับ `loop` หรือ `0.22` สำหรับ `hard_stop`)
  - `"speed": 1.08` (รายบรรทัด, ช่วง `0.75–1.5`) — เร่ง/ผ่อนจังหวะผ่าน `ffmpeg atempo` แบบรักษาเสียงเดิม

### Route `/style-assets/`, `/channel/`, `/channel-assets/` & `gen_assets.py`
- `engine/render.js` ให้บริการไฟล์ส่วนกลางจาก `G:\Reel\styles\comic-toon\assets\` ที่ URL `/style-assets/...` (ดึง `cast/` และ `organs/` ใช้ข้ามตอน/ข้ามช่องได้ตรงๆ ไม่ต้องก๊อปไฟล์ซ้ำ)
- เมื่อตอนอยู่ใน `G:\Reel\channels\<channel>\episodes\<slug>\` (หรือมี `"channel"` ใน `project.json`), `engine/render.js` จะเปิด route `/channel/...` (เช่น `import { HEALTH_PALETTE } from '/channel/channel.js';`) และ `/channel-assets/...` สำหรับ Asset เฉพาะช่อง 20% โดยอัตโนมัติ
- `tools/gen_assets.py` รองรับ `--out-dir` และ `ref: "style:style_ref.png"` หรือ `ref: "channel:<file>.png"` (ส่งหลาย `ref` เป็น list ได้)
- `tools/calibrate_cast.py` ใช้วัดพิกัดหน้า/แว่นตาอัตโนมัติด้วย Python/PIL เพื่อสร้าง `anchors.json`

### โครงสร้าง 80/20 แบบ Multi-Channel
- **80% Style Base:** `G:\Reel\styles\comic-toon\` (`engine/`, `assets/cast/`, `assets/organs/`, `STYLE.md`)
- **20% Channel Workspace:** `G:\Reel\channels\<id>\` (`channel.json`, `CHANNEL.md`, `channel.js`, `assets/`, `episodes/`) — เช่น `comic-health`
- **Upload Deliverables (Cloud Sync):** `G:\Reel\exports\<id>\<ep>\` — เก็บเฉพาะไฟล์พร้อมอัปโหลด (`มีเพลง.mp4`, `ไม่มีเพลง.mp4`, `ปก *.jpg`) อัตโนมัติตอนจบ `reel.py finish` (หรือสั่ง `reel.py export <ep>`)

### วิธี Calibrate พิกัด Anchor
หลังรัน `gen_assets.py` ให้เปิด `assets/calibration_grid.jpg` ซึ่งมีเส้นตาราง normalized `0.0 .. 1.0` ทุกช่อง:
- หากภาพวาดถูกวางในกรอบ `(x, y, w, h)` พิกัดจุดบนจอคือ:
  `screenX = x + u * w`, `screenY = y + v * h`
- ตัวช่วย `anchorOnSprite(x, y, w, h, u, v, opts)` หรือ `drawAnchoredFace(ctx, rect, anchor, opts)` คำนวณพิกัดจริงให้ตรงกันแม้ตอนขยับ/ซูม/กลับด้าน (`flipX`)

---

## แบรนด์ช่องที่ล็อกแล้ว (Style 2B: TED-Ed / Indie Comedy Ink & Permanent 6-Cast)

- **Master Style Ref:** `G:\Reel\styles\comic-toon\assets\style_ref.png` (`ref: "style:style_ref.png"` ทุก Asset ใหม่)
- **พาเลตต์สีหลัก:** เส้นหมึก `#1F1C1A` · กระดาษ `#F5EFE4` · เขียวเสจ `#C4D7C5` · เหลืองโอเคอร์ `#E9CF97` · คอรัล `#E8A695` · ไฮไลต์ซับ `#FFE066` · แจ้งเตือน `#E85D4A`
- **กฎ Non-Gore Medical Comedy:** ฉากผ่าตัด/เย็บ/ต่ออวัยวะต้องระบุ `flat matte gouache, ZERO gore, ZERO blood, ZERO realistic skin pores, ZERO creepy stitches, ZERO wet raw tissue, ZERO horror vibe` และแปะหน้าการ์ตูนคอมเมดี้เพื่อให้ดูอบอุ่น ตลก และปลอดภัยต่อทุกแพลตฟอร์ม
- **คลัง Cast 6 ตัว (`G:\Reel\styles\comic-toon\assets\cast\` + `anchors.json` + `cast_bible.json`):**

| ID | ชื่อ/บทบาท | ไฟล์ | เสียง Gemini 3.8 TTS |
|---|---|---|---|
| `doctor` | คุณหมอ (ประจำช่อง, Act 3) | `cast/doctor.png` | `Charon` |
| `main_guy` | พี่เอก (หนุ่มวัยทำงาน) | `cast/main_guy.png` | `Puck` |
| `main_woman` | น้องมินต์ (สาววัยทำงาน / สุขภาพผู้หญิง) | `cast/main_woman.png` | `Aoede` |
| `elder` | คุณลุงสมชาย (ผู้ใหญ่ / โรคเรื้อรัง) | `cast/elder.png` | `Orus` |
| `teen` | น้องต้น (วัยรุ่น) | `cast/teen.png` | `Leda` |
| `child` | น้องปัน (เด็กเล็ก 5–7 ขวบ) | `cast/child.png` | `Zephyr` |

*(เสียงสำรองสำหรับอวัยวะ/เซลล์/ฮอร์โมนเฉพาะตอน: `Fenrir`, `Kore`)*

- **ฉากคลินิก & ห้องพักฟื้น (3 ชิ้น):** `clinic_desk.png`, `clinic_desk_fg.png` (โต๊ะไม้พื้นใสบน 72%), `hospital_bed.png`
- **มาตรฐานจัดเฟรม Act 3 (กันนั่งจม/เบียด/ลอย):**
  - วาง `doctor` ซ้าย (`x: -115, y: 535, h: 1000`) และคนไข้ขวา (`flipX: true, x: 455, y: 580, h: 1000`) ให้มองตากันด้วย `lookAt`
  - วาง `clinic_desk_fg.png` ที่ `dy: 30` เพื่อให้ขอบโต๊ะอยู่ที่ระดับเอว/ข้อศอก และขอบล่างลำตัวซ่อนหลังโต๊ะสนิท
- **มาตรฐาน Universal 9:16 Safe Zone & Dual-Layer Act-3 UX (Always-On Captions):**
  - `drawPopCaption` ใช้ Safe Zone มาตรฐาน `y = H * 0.748` (`~1436px`, เว้นล่าง ~`484px`), `x = 490`, `maxW = 740` (`x ∈ [120..860]`, เว้นขวา `220px` หลบปุ่มไลก์/แชร์/คอมเมนต์) พร้อมตัดขึ้น 2 บรรทัดอัตโนมัติ และ **เปิดซับล่างต่อเนื่องตลอด `0:00 → จบคลิป`** ห้ามซ่อนซับช่วง Act 3 (กราฟิกโซนบนเริ่ม `y >= 162`, ป้ายล่างปกคลิป `y <= 1385`)
  - โซนบน Act 3 ใช้ **Floating Big-Icon Infographics แบบโปร่ง (ไม่มีกรอบนอกทึบ)** + **คำจำสั้น 1–2 คำ / ตัวเลข** (`นอนราบ → กรดย้อน ↑`, `กระเพาะ ✓ VS หลอดอาหาร ✗`, หรือไทล์ 3 คอลัมน์เด้งทีละใบตามเสียงหมอ `2–3 ชม.` / `งดมัน-เผ็ด` / `ตะแคงซ้าย`) วาดไอคอนด้วย Canvas 2D vector (ห้ามใช้ emoji และห้ามเขียนประโยคซ้ำซับล่าง)
- **มาตรฐาน Cavity Clip Mask, Seamless Tilt & Thought-Cloud Human Inset:**
  - ฉากที่มีของเหลว/กรดในอวัยวะให้สร้างมาสก์ภายในแบบ watertight (`assets/*_cavity_mask.png`) ด้วย Python flood-fill และตัดขอบบน offscreen canvas ด้วย `destination-in` เพื่อไม่ให้ของเหลวล้นผนังอวัยวะ; หากพลิก/หมุนอวัยวะ (เช่น `-68°`) ให้เบลอขอบเป็นวงกลมจางหายบนพื้นสีมุมภาพจริง
  - เมื่ออวัยวะตอบสนองต่อท่าทางคน ให้แสดงตัวละครประจำช่อง (`ref: ["style:style_ref.png", "style:cast/<char>.png"]`) ใน **ก้อนเมฆสีพาสเทลโซนบน 1/4** (`y = 168..520`) พร้อมเส้นประ + หมุดชี้ลงอวัยวะข้างล่าง
- **มาตรฐานป้ายบอกทางมีเสา & สุขอนามัยข้อความไทย:**
  - ป้ายบอกทางฉากแยกใช้ **ป้ายไม้มีเสาปัก + ฐานกลม + หัวเสา + ปลายลูกศรแยกสี** เด้งสปริงด้วย `back()` (`46px` Kanit Bold), ห้ามวาดจุด/หมุดตกแต่งทับพื้นที่ตัวอักษรไทย และวางเส้นทางสไปรต์ที่บินผ่านให้หลบป้ายชัดเจน
- **คลังเสียงเอฟเฟกต์ (`tools/audio.py` — 22 เสียง):**
  - `wind`, `snap`, `thud`, `pop`, `jab`, `slice`, `smoke_fight`, `gasp_sting`, `whoosh`, `ding`, `splash`, `bubbles`, `stomach_rumble`, `blood_rush`, `boing`, `slide_whistle_down`, `alarm_pulse`, `switch_on`, `switch_off`, `sparkle`, `page_pop`, `record_scratch`
  - ค่ามิกซ์แนะนำใน `project.json`: `sfx_db: -7.5`, `music_db: -23`; ambient bed (`blood_rush`, `alarm_pulse`) ใช้ `gain: 0.30–0.34` และตัดดับทันทีเมื่อถึงจังหวะแอ็กชัน (`switch_off`); ฟังตรวจไฟล์มิกซ์จริง (`build/mix_music.wav`) ก่อน `finish` ทุกครั้ง

---

## 7 คันโยกสำหรับปรับจาก Clone Benchmark -> แบรนด์ของช่องเรา

1. **ตัวละครประจำช่อง (Signature Cast):** เปลี่ยน prompt ตัวเอกและคุณหมอให้เป็นคาแรคเตอร์จำง่ายของช่อง (ทรงผม แว่น สีเสื้อ)
2. **ชุดหน้าตาอวัยวะ (Face-Kit):** ปรับรูปตา ไฮไลต์ คิ้ว แก้มแดงใน `facerig.js` ให้เป็นลายเซ็นเฉพาะช่อง
3. **สีพื้นหลังและพื้นผิว (Backdrop Palette & Texture):** เปลี่ยนจากฟ้าเรียบ `#8ED2E0` เป็นสีประจำช่อง + จุด halftone / กระดาษวาดรูปบาง ๆ
4. **อาร์ตไลน์และเงา (Art Line & Shading):** เปลี่ยนเส้น `#1B1B1E` เป็นสีกรมท่า/น้ำตาลอุ่น + เส้นนอกหนา เส้นในบาง
5. **สไตล์ซับไตเติลไทย (Typography):** ปรับฟอนต์ สีไฮไลต์คำสำคัญ และกรอบป้ายใน `drawPopCaption`
6. **แคสต์เสียงและจังหวะมุก (Voice Casting & Writing):** ล็อกคู่เสียงประจำช่องใน Gemini 3.8 TTS และจังหวะตบมุกแบบไทย
7. **ชีวิตชีวากล้อง (Camera & Polish):** ปรับระดับ punch-zoom, screen shake และ `drawSpeechSquash` ให้เด้งกระชับกว่าต้นฉบับ

---

## สูตรสคริปต์ 3 องก์, Niche และคลัง Asset 3 ชั้น (Playbook จาก 7 คลิปต้นแบบ)

### 1. Niche: Medical & Body Comedy Explainer (การ์ตูนอวัยวะพูดได้)
แตกหัวข้อได้ไม่รู้จบจาก 4 เสาหลัก:
1. **หัตถการ / การรักษา:** ผ่ากระเพาะ, สะพานฟัน, รักษารากฟัน, ปลูกถ่าย/ต่ออวัยวะ
2. **โรค / อาการใกล้ตัวที่คนสงสัย:** ปอดรั่วในวัยรุ่นผอมสูง, รูมาตอยด์, หัวล้านแต่หนวด/ขนขาดก
3. **ยา / ฮอร์โมน / เซลล์ในร่างกาย:** ยาแก้ปวดออกฤทธิ์ช้า, เทสโทสเตอโรน/DHT, เม็ดเลือดขาวโจมตีผิดตัว
4. **คำถาม "ถ้า...จะเป็นยังไง?":** หูแข็งจนหลุด, อั้นฉี่นาน, กินเผ็ดจัด, นอนดึกทุกวัน

### 2. โครงสร้างสคริปต์ 3 องก์ (~55–68 วินาที)

| องก์ | ช่วงเวลา | สัดส่วน | หน้าที่ & กฎภาพ |
|---|---|---|---|
| **Act 1: Cold Open / Hook** | `0:00–0:06` | ~10% | ห้ามเกริ่น/สวัสดี เปิดกลางเหตุการณ์ในร่างกายทันที (5/7 คลิป) หรือคนเกิดอาการ 4–5 วิ (2/7 คลิป) |
| **Act 2: ละครตลกอวัยวะ** | `0:06–0:38` | ~50–55% | ตัวละคร 2–3 ตัว: **เหยื่ออวัยวะ** (ขี้บ่น ตกใจ กลัวเจ็บ) vs **เครื่องมือ/เซลล์/ฮอร์โมน/ยา** (เจ้าระเบียบ ขี้เล่น หรือตัวร้าย) ใช้ฉาก 1–3 ฉาก ปิดฉากรุนแรง/ผ่าตัดด้วย `drawComicSmokeCloud` |
| **Act 3: หมอเฉลย** | `0:38–1:02` | ~35–40% | ตัดมาคลินิก/เตียง รพ. คนไข้ถาม `"คุณหมอครับ/คะ ทำไม...?"` (3–4 วิ) → หมออธิบายกลไกจริง + แนะนำดูแลตัวเอง 1–2 ข้อ (18–22 วิ) ภาพนิ่ง ขยับแค่ปาก/ตา/กะพริบ |

### 3. โครงสร้างคลัง Asset 3 ชั้น (`G:\Reel\styles\comic-toon\assets\`)
- **`style_ref.png`:** แม่แบบสไตล์ **2B (TED-Ed / Indie Comedy Ink)** ใช้เป็น `ref: "style:style_ref.png"` ทุก Asset ใหม่
- **`cast/` (สร้างครั้งเดียว ใช้ตลอดชีพ):** ตัวละครมนุษย์ **6 ตัว** (`doctor`, `main_guy`, `main_woman`, `elder`, `teen`, `child`) + ฉากคลินิก 3 ชิ้น (`clinic_desk.png`, `clinic_desk_fg.png`, `hospital_bed.png`) + `anchors.json` & `cast_bible.json`
- **`organs/` (สะสมข้ามตอน):** ฉากผ่าขวางอวัยวะที่ใช้ซ้ำได้ผ่าน `/style-assets/organs/...` — **พร้อมใช้แล้ว 4 ชิ้น:** `stomach_cutaway.png`, `blood_vessel_cutaway.png`, `knee_joint_cutaway.png`, `esophagus_valve_cutaway.png` (ก่อนเจนฉากใหม่ให้เช็กคลังนี้ก่อนเสมอ)
- **`episodes/<slug>/assets/` (เฉพาะตอน):** พร็อพเฉพาะกิจและมาสคอตเซลล์/ฮอร์โมน/ยารูปทรงเรขาคณิตง่ายๆ เจนแบบ **Blank Face** โดยส่ง `ref: "style:style_ref.png"` แล้วคุมเอกลักษณ์เดียวกันด้วย `facerig.js` + `drawPaperOverlay`

**กฎ Promote Asset:** หลังตอนไหนผ่าน QA แล้ว หากมีฉากอวัยวะหรือพร็อพที่นำไปใช้ซ้ำข้ามตอนได้ ให้คัดลอกเข้า `G:\Reel\styles\comic-toon\assets\organs\` เพื่อลดงานเจนและเร่งความเร็วตอนถัดไป
