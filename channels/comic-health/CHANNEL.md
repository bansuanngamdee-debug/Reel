# Channel: `comic-health` — การ์ตูนสุขภาพ & อวัยวะ (Strategy v2)

- **Style Base (80%):** `comic-toon` (Style 2B: TED-Ed / Indie Comedy Ink — ดูมาตรฐานเทคนิคใน [STYLE.md](../../styles/comic-toon/STYLE.md) และสกิล `reel-comic-toon`)
- **Channel Overrides (20%):** ไฟล์นี้กำหนดตัวตน โครงสร้างคอนเทนต์ และกฎ Retention v2 เฉพาะช่องสุขภาพ ส่วนค่าพาเลตต์/รูปแบบ/สไตล์ Hook Banner อยู่ที่ `channel.js`
- **Production Folder:** `G:\Reel\channels\comic-health\episodes\`
- **Cloud-Sync Upload Folder:** `G:\Reel\exports\comic-health\`
- **Export & Metadata Standard (ไฟล์เดียวลงได้ทั้ง YouTube Shorts & Facebook Reels):**
  - ใช้เพลง Marimba สังเคราะห์จากโค้ดใน `audio.py` (ปลอดลิขสิทธิ์ 100% ทุกแพลตฟอร์ม ไม่ติด Content ID/Rights Manager)
  - ทุกตอนใส่ `metadata.txt` (แยกบล็อก YouTube Shorts + Facebook/Meta Reels) เพื่อให้ `reel.py finish` ส่งออกเข้า `exports/comic-health/<slug>/` เฉพาะ **3 ไฟล์พร้อมอัปโหลด**: `* (มีเพลง).mp4`, `ปก *.jpg`, และ `metadata.txt` (เก็บ `* (ไม่มีเพลง).mp4` สำรองไว้ใน `<ep>/final/`)

## Content & Retention Strategy v2 (Anti-Inauthentic & High-Retention Shorts)

### 1. สลับ 9 โครงสร้างการเล่าเรื่อง (Format Library A–I · Format I มี 2 โทน A/B — ห้ามเดินสูตรเดียวติดกัน!)
| รหัส | Format | โครงสร้างภาพ & จังหวะเล่า | วิธีปิดฉาก (ไม่ซ้ำโต๊ะหมอ!) | ตัวอย่างเหมาะกับ |
|---|---|---|---|---|
| **A** | `ORGAN_DRAMA` | ละครอวัยวะคุย/เถียงกัน → คลี่คลาย | โต๊ะหมอ/เภสัชกร + ไอคอนสรุป *(EP 1)* | ยาแก้ปวดหลงทาง, อวัยวะทำงานขัดกัน |
| **B** | `TIMELINE` | นับเวลาถอยหลัง / นาทีต่อนาที (ชม. 1 → 3 → 6) | เกจเตือนสีแดง + วิธีเบรก *(EP 2)* | กลั้นฉี่นาน, กินข้าวไม่ดื่มน้ำ |
| **C** | `SPLIT_TEST` | **แบ่งจอ บน-ล่าง สด ๆ** เทียบ A (ถูก) vs B (พลาด) | Verdict Scoreboard `รอด! ✓` VS `พัง! ✗` *(EP 3)* | แกะ/เคี้ยวแคปซูล, น้ำเย็น vs น้ำอุ่น |
| **D** | `ORGAN_COURT` | ห้องพิจารณาคดี อวัยวะฟ้องพฤติกรรมคน | คำพิพากษาศาล + ค้อนผู้พิพากษา (`ปัง!`) | กาแฟตอนท้องว่าง, น้ำซุปหมูกระทะ |
| **E** | `BODY_RPG` | หน้าจอเกม 2D มีหลอด `HP`, บอส, ดาเมจเด้ง | จอ `GAME OVER` / `VICTORY` + ทริคอัปเวล | ดื้อยาปฏิชีวนะ, เม็ดเลือดขาวสู้ไวรัส |
| **F** | `MYTH_BUSTER` | คำถามชวนเถียง + นับ `3-2-1` → เฉลยหักมุม | ตรา **`ผิดคาด!`** + กฎจำ 1 ประโยค | ทารกห้ามดื่มน้ำเปล่า, หักนิ้วข้อเสื่อมไหม |
| **G** | `BODY_MYSTERY` | นักสืบไขคดีร่างกาย ตัดผู้ต้องสงสัย → ชี้ตัวการ | ตรา **`CASE CLOSED!`** | อาหารขึ้นจมูก, เล็บขบ, หายใจทางปาก |
| **H** | `POV_24H` | เล่ามุมมองบุคคลที่ 1 ชีวิต 1 วันของอวัยวะ | จบหักมุมฮา ๆ แล้ว Loop วนวันใหม่ | ตับวันศุกร์, ฟันกรามสายกินจุกจิก |
| **I** | `SURVIVAL_COUNTDOWN` | สตาร์ทเหตุการณ์ `T+0:00` → นับเวลาวิกฤต (นาที/ชม.) พร้อมแถบนาฬิกา & เกจอันตราย (`เขียว→เหลือง→แดง`) → จุดเลยเส้นตายพังถาวร · แบ่ง **2 โทน**: **โทน A (ฉุกเฉินนาทีทอง / Emergency Golden Hour)** และ **โทน B (ระเบิดเวลาใกล้ตัว / Everyday Time-Bomb)** | **Save Point** — เช็กลิสต์วิธีเอาตัวรอด 1–3 ข้อก่อนหมดเวลา (ดัน Save & Share) + Loop กลับ `T+0:00` | **โทน A:** หัวใจขาดเลือด, Stroke 4.5 ชม., สำลักติดคอ 4 นาที · **โทน B:** พาราเกินขนาด, กลั้นฉี่นาน, อดนอน 18–48 ชม. |

> ดูตารางสลับฟอร์แมตและคิวลงคลิปประจำวัน **Day 1–30 (วันละ 1 คลิป)** ฉบับเต็มได้ที่ [CONTENT_PLAN.md](./CONTENT_PLAN.md)

- **บริบทไทยแท้ 100%:** ดึงพฤติกรรมจริงของคนไทยเข้าบทและฉาก (หมูกระทะ, ส้มตำเผ็ด, กาแฟเย็นตอนท้องว่าง, ซื้อยาแก้ปวดชุดกินเอง, เภสัชกรร้านยาปากซอย) เพื่อให้เป็น Original Content ชัดเจนและเพิ่มยอดแชร์ในไทย

### 2. ความหลากหลายฉากเปิด & ฉากหมอ (Opening & Set Diversity)
- **Behavioral Cold Open (`0.0–2.5s`):** สลับเปิดด้วยภาพ **พฤติกรรมคนจริง** ก่อนแล้วค่อย **Zoom Dive** ทะลุเข้าไปในร่างกาย (ไม่เปิดเป็นอวัยวะลอย ๆ ซ้ำทุกตอน)
- **Contextual Medical Set Library (ทยอยสร้างเพิ่มตามหัวข้อ):**
  - พร้อมใช้แล้ว: `clinic_desk.png` (+ `clinic_desk_fg.png`), `hospital_bed.png`, `pharmacy_counter.png` (+ `pharmacy_counter_fg.png`), `pharmacy_interior_standing.png`, `living_room_sofa.png`, `dining_table_bg.png`, `bedroom_nightstand_bg.png`, `office_morning_bg.png`, `courtroom_bg.png`, `detective_board_bg.png`, `nursery_room_bg.png`, `myth_stage_bg.png`, `pediatric_nursery_stage_bg.png`, `doctor_standing.png`, `morning_kitchen_bg.png`, `liver_factory_bg.png` (ใน `channels/comic-health/assets/`)
  - แผนเพิ่มใน `channels/comic-health/assets/` หรือ promote ขึ้นกลาง: `dental_room` (ห้องทำฟัน), `xray_room` (ห้องเอกซเรย์), `clinic_board` (หมอยืนชี้บอร์ด/โมเดล)

### 3. มาตรฐาน Shorts Retention v2 + Full-Frame Clean Cartoon (Group B — ล็อกมาตรฐานตั้งแต่ EP 10 `v3`)
- **Full-Frame Clean Cartoon Standard (บังคับใช้ตั้งแต่ EP 10+):** ให้คนดูรู้สึกเหมือน **"ดูการ์ตูน"** ไม่ใช่สไลด์สอนหนังสือ — **งดกล่อง Hook Banner ทับหัวตอนเปิด, งดเกจ % / ป้ายเตือนข้อความย่อย, งดการ์ดสรุป/Verdict กล่องใหญ่ใน Act 3 และห้ามย่อตัวหมอเข้ามุม** ทุกกราฟิกเสริมนอกจากซับล่างต้อง **ดูเข้าใจได้ใน `<= 0.5 วินาที` โดยไม่ต้องอ่าน** (`STOP`, ไอคอนกลม `r=72`, เครื่องหมาย `✓`/`✗`, หรือพร็อพจริงในฉาก) และ **ห้ามเขียนซ้ำซับล่าง** ตอนจบให้ตัดกลับมา **ฉากห้องเต็มเฟรม** (`zoom: 1.00` นิ่ง) ตัวละครสเกล 1:1 แสดงภาพทริก 1–3 ข้อแทนการอ่านการ์ด
- **ความยาวเป้าหมาย:** **48–59 วินาที** (กระชับ แน่น เพื่อดัน `% ดูจนจบ` และ `Loop Rate`)
- **Pacing & Dead Air:** ใช้ `"pacing": "tight"` ใน `dialogue.json` (เว้นระหว่างบท `0.06–0.14s`, บรรทัดแรก `0.00–0.03s`, คุมสปีดรายบรรทัดด้วย `"speed"` ได้เมื่อจำเป็น)
- **Motivated Dynamic Camera (`evalCameraTrack`):**
  - `0.0–2.5s` ห้ามแช่นิ่ง ต้องมี Push-in หรือ Snap-zoom + SFX Whoosh
  - Beat Reframe ทุก `3–5s` (Wide → Punch-in `1.15–1.30x` ตอนมุก/ช็อก → Pull-out รับเหตุการณ์ใหญ่)
  - **Screen-Space Lock:** ล็อกซับล่างและกราฟิกไอคอนโซนบนไว้นอก `withCamera` เสมอ
- **Zero-Outro Ending (เลือก 1 แบบ ไม่พูดคำบอกลา):**
  1. `Sentence-Bridge Loop` (`"ending": "loop"`): ประโยคสุดท้ายเชื่อมเข้าคำแรกของคลิปเป๊ะ (`tail_pad: 0.06s`)
  2. `Hard-Stop Punchline` (`"ending": "hard_stop"`): สรุปคมจบปุ๊บ ตัดฉับภายใน `0.22s`
  3. `Visual Callback`: จบที่ภาพตัวละครเปลี่ยนใจ/แก้ไขพฤติกรรมย้อนรับเฟรมเปิด
- **Silent / Pinned Comment-Bait:** ใส่คำถามสั้น ๆ กระตุ้นคอมเมนต์ใน **Pinned Comment / แคปชัน** (ห้ามพูดท้ายคลิปเพื่อไม่ให้ทำลาย Loop)

### 4. เป้าหมาย Launch KPI (Wave 1–3)
- **Wave 1 (EP 1–5):** จูน Hook & Retention ให้ `Stayed to watch > 75%` และ `Average % Viewed > 85–95%` (เช็กใน YouTube Studio หลังลง 48 ชม.)
- **Wave 2 (EP 6–25):** อัดคลังหัวข้อ S-Tier ต่อเนื่อง (~วันละ 1 คลิปถ้าไหว)
- **Wave 3 (ทางเลือกสเกล):** ตอนที่พิสูจน์แล้วว่าปัง สามารถโคลนเป็นช่องภาษาอังกฤษ (`EN`) โดยแปล `dialogue.json` + รัน Gemini TTS อังกฤษ + ปรับซับ

## Niche DNA (4 เสาหลักหัวข้อสุขภาพ)
1. **ยา / ฮอร์โมน / เซลล์ในร่างกาย:** ยาแก้ปวด, กาแฟ, แคปซูล, เม็ดเลือดขาว, ยาปฏิชีวนะ
2. **โรค / อาการใกล้ตัวที่คนสงสัย:** กรดไหลย้อน, ท้องผูก, เล็บขบ, อาหารขึ้นจมูก, แผลร้อนใน
3. **หัตถการ / การรักษา:** งดน้ำก่อนผ่าตัด, ผ่ากระเพาะ, รักษารากฟัน (Non-Gore Comedy 100%)
4. **คำถาม "ถ้า...จะเป็นยังไง?":** กินแล้วนอนทันที, กินของร้อนซัดน้ำเย็น, ทารกกินน้ำเปล่า

## Channel Cast & Assets
- **Cast กลาง 6 ตัว (`/style-assets/cast/`):** `doctor` (`Charon`), `main_guy` (`Puck`), `main_woman` (`Aoede`), `elder` (`Orus`), `teen` (`Leda`), `child` (`Zephyr`)
- **ฉากคลินิกกลาง (`/style-assets/cast/`):** `clinic_desk.png`, `clinic_desk_fg.png`, `hospital_bed.png`
- **คลังอวัยวะพร้อมใช้ (`/style-assets/organs/`):**
  - `stomach_cutaway.png`
  - `blood_vessel_cutaway.png`
  - `knee_joint_cutaway.png`
  - `knee_joint_cutout.png` *(transparent 2-layer tremor cutout)*
  - `esophagus_valve_cutaway.png`
  - `intestine_cutaway.png` *(small intestine absorption tube cutaway)*
  - `throat_nasal_cutaway.png` *(non-gore nasal/oral/esophagus/windpipe cross-section cutaway)*
- **Asset เฉพาะช่องสุขภาพเท่านั้น:** เก็บที่ `G:\Reel\channels\comic-health\assets\` (เรียกผ่าน `/channel-assets/...` หรือ `ref: "channel:..."`)

## Visual / Color Overrides (`channel.js`)
- Import ใน `film.js` ตอนใหม่ด้วย:
  ```js
  import { CHANNEL_ID, HEALTH_PALETTE, HEALTH_FORMATS, HEALTH_HOOK_STYLE } from '/channel/channel.js';
  ```
- พาเลตต์ประจำช่อง: `INK #1F1C1A` · `PAPER #F5EFE4` · `SAGE #C4D7C5` · `OCHRE #E9CF97` · `CORAL #E8A695` · `GOLD #FFE066` · `ALERT #E85D4A` · `EMERALD #4D8B68`

## Episode Registry
| EP | Folder | Title | Format | Final Ver | Status |
|---|---|---|---|---|---|
| 01 | `ep01-painkiller-gps` | ทำไมยาแก้ปวดถึงรู้ว่าเราปวดตรงไหน? | `ORGAN_DRAMA` | `v4` | v1 Baseline (70.52s — kept for A/B) |
| 01-v2 | `ep01-painkiller-gps-v2` | ทำไมยาแก้ปวดถึงรู้ว่าเราปวดตรงไหน? (v2) | `ORGAN_DRAMA` | `v4` | Done (55.23s — Gold Standard v2/v4) |
| 02 | `ep02-acid-reflux` | ทำไมกินข้าวเสร็จแล้วนอนทันที ถึงเป็นกรดไหลย้อน? | `ORGAN_DRAMA` | `v3` | v1 Baseline (72.31s — kept for A/B) |
| 02-v2 | `ep02-acid-reflux-v2` | ทำไมกินข้าวเสร็จแล้วนอนทันที ถึงเป็นกรดไหลย้อน? (v2) | `TIMELINE` | `v1` | Done (58.66s — Sofa Cold Open, Loop) |
| 03 | `ep03-capsule-split-test` | ห้ามแกะหรือเคี้ยวแคปซูลยาก่อนกลืน! | `SPLIT_TEST` | `v4` | Done (58.43s — Glass FG, Freeze-Dim Spotlight, Half-Body Doctor + Mint Wash, Loop) |
| 04 | `ep04-antibiotic-rpg` | หยุดกินยาฆ่าเชื้อเอง = อัปเวลบอสดื้อยา LV.99! | `BODY_RPG` | `v3` | Done (55.49s — `flash-tts`, Bigger Hook Tag, 4-Bacteria Voice Fix, Half-Body Doctor + Mint Wash, Loop) |
| 05 | `ep05-coffee-empty-stomach-court` | กระเพาะฟ้องกาแฟเย็น! ดื่มตอนท้องว่างเกิดอะไรขึ้น? | `ORGAN_COURT` | `v2` | Done (55.74s — `flash-tts`, Iced-Coffee Pour+Ice+Splash, 0ms Loop Seam, Judge Brain + Witness Heart 121 BPM, Verdict Card + Half-Body Doctor) |
| 06 | `ep06-rice-up-nose-mystery` | คดีพิศวง! กินข้าวอยู่ดี ๆ ทำไมเม็ดข้าวพุ่งขึ้นจมูก? | `BODY_MYSTERY` | `v2` | Done (58.12s — `flash-tts`, 3D Elevated Detective Study, Grounded Cast Above Captions, Active-Card Spotlight, Throat-Nasal Flap+Wind+Rice Rocket, `15ms` Loop-Edge Full-Volume Seam) |
| 07 | `ep07-baby-water-myth` | จริงหรือมั่ว! ทารกต่ำกว่า 6 เดือน ห้ามดื่มน้ำเปล่า | `MYTH_BUSTER` | `v5` | Done (60.93s — `flash-tts`, Raised Hero Bottle Clear Above Captions, Lying Baby Behind Crib Slats, Close Cozy Baby Nursery Stage + Full-Body Standing Doctor + Small Side Table, Clear Scared `L05`, Enlarged `swollen_brain` Cloud, Distinct `L09` Comparison + `ขอโทษ!` Flag, `15ms` Full-Volume Loop Seam) |
| 08 | `ep08-liver-24h-pov` | ชีวิต 24 ชม. ของตับ! ทำไมตับไม่เคยได้นอน? | `POV_24H` | `v2` | Done (59.35s — `flash-tts`, Uniform Terracotta Liver + `sclera` Eyes Across All Scenes & Cover, Morning Kitchen Counter + Raised Boba Cup Clear Above Captions, Hepatic Factory Porthole Day→Night→Midnight + Sugar/Fried/Fat-Crates/`fat_blob`/`alcohol_intruder`, `02:00` Doomscroll Cloud + Sigh Puff + `อวัยวะเงียบ!` Stamp, 24H Overtime Timecard + Half-Body Doctor, `15ms` Full-Volume Loop Seam) |
| 09 | `ep09-heart-attack-countdown` | วินาทีที่หัวใจเริ่มขาดเลือด! นับถอยหลังก่อนกล้ามเนื้อหัวใจพังถาวร | `SURVIVAL_COUNTDOWN (I-A)` | `v3` | Done (59.10s — `gemini-2.5-pro-preview-tts`, Sofa Cold Open + Pain Ring, Dedicated `coronary_vessel_bg` + Rolling Golden Cholesterol/Calcium `clot_blocker`, 2-Row Survival Countdown HUD + 4-Zone Green→Red Hazard Spectrum Bar, `heart_room_bg` Pipe+CRT ECG + Large Damaged `heart_hero` (`source-atop`) + Screen-Space Stamp, 1:1 Scale Full-Body `doctor_standing`, `SAVE POINT` Card + Half-Body Doctor + 3 Whisper-Synced Icons, `20ms` Loop Seam) |
| 10 | `ep10-hot-food-cold-water-split` | กินของร้อน/เผ็ด ซัดน้ำเย็นจัดทันที! เกิดอะไรขึ้น? | `SPLIT_TEST` *(Group B Ultra-Clean Test)* | `v4` | Done (59.26s — `-14.0 LUFS`, `gemini-2.5-pro-preview-tts`, **Group B Clean Full-Frame Cartoon v4**: Real-life scale `mookata_grill` (`560px`), Anatomically natural 3/4 `mouth_interior_filled` w/ seamless in-row matching molar + perspective-aligned animated face directly on enamel wall (zero loose pasted tooth!), Unified full-height sweeping foamy water & milk waves (sweep completely through & exit), Stomach centerline translucent pour w/ face overlaid on top, Contour-hugging rhythmic tremor arcs, Strict per-panel mouth lip-sync gating, Clean Act-3 steam calm w/o blow puff, `25ms` Full-Volume Loop Seam) |

## S-Tier Topic Backlog (10 ตอนหลักเพื่อดันเจลเบรก)
> คิวจัดลำดับผลิตและสลับฟอร์แมตรายวันครบ 30 วันแรก (EP 01–30) อยู่ที่ [CONTENT_PLAN.md](./CONTENT_PLAN.md)
1. [ ] **ทำไมกินข้าวไม่ดื่มน้ำถึงท้องผูก?** (`TIMELINE` · เคสอ้างอิง 28M)
2. [x] **ทำไมกินของร้อน/เผ็ด แล้วห้ามซัดน้ำเย็นจัดทันที?** (`SPLIT_TEST` · EP 10 `ep10-hot-food-cold-water-split` · Done! — Group B Ultra-Clean Test)
3. [x] **ทำไมห้ามเคี้ยว หรือแกะแคปซูลยาก่อนกลืน?** (`SPLIT_TEST` · EP 3 `ep03-capsule-split-test` · Done!)
4. [x] **ทำไมบางทีกินข้าวอยู่ดี ๆ อาหารเด้งขึ้นจมูก?** (`BODY_MYSTERY` · EP 6 `ep06-rice-up-nose-mystery` · Done!)
5. [ ] **ทำไมหมอสั่ง "งดน้ำงดอาหาร" ก่อนผ่าตัด?** (`TIMELINE` · เคสอ้างอิง 32M · reuse `hospital_bed` + `stomach_cutaway`)
6. [ ] **ตัดเล็บเท้าผิดวิธี ทำให้เกิด "เล็บขบ" ได้ยังไง?** (`BODY_MYSTERY` · เคสอ้างอิง 13M)
7. [x] **ดื่มกาแฟตอนท้องว่าง เกิดอะไรขึ้นในกระเพาะกับหัวใจ?** (`ORGAN_COURT` · EP 5 `ep05-coffee-empty-stomach-court` · Done!)
8. [x] **ทำไม "ดื้อยาปฏิชีวนะ" ถึงอันตรายกว่าที่คิด?** (`BODY_RPG` · EP 4 `ep04-antibiotic-rpg` · Done!)
9. [ ] **หายใจทางปากตอนนอน ทำให้ "รูปหน้าเปลี่ยน" จริงเหรอ?** (`BODY_MYSTERY` · เคสอ้างอิง 13M)
10. [x] **ทำไมทารกต่ำกว่า 6 เดือน "ห้ามดื่มน้ำเปล่า"?** (`MYTH_BUSTER` · EP 7 `ep07-baby-water-myth` · Done!)
