# Channel: `comic-health` — การ์ตูนสุขภาพ & อวัยวะ (Strategy v2)

- **Style Base (80%):** `comic-toon` (Style 2B: TED-Ed / Indie Comedy Ink — ดูมาตรฐานเทคนิคใน [STYLE.md](../../styles/comic-toon/STYLE.md) และสกิล `reel-comic-toon`)
- **Channel Overrides (20%):** ไฟล์นี้กำหนดตัวตน โครงสร้างคอนเทนต์ และกฎ Retention v2 เฉพาะช่องสุขภาพ ส่วนค่าพาเลตต์/รูปแบบ/สไตล์ Hook Banner อยู่ที่ `channel.js`
- **Production Folder:** `G:\Reel\channels\comic-health\episodes\`
- **Cloud-Sync Upload Folder:** `G:\Reel\exports\comic-health\`
- **Export & Metadata Standard (ไฟล์เดียวลงได้ทั้ง YouTube Shorts & Facebook Reels):**
  - ใช้เพลง Marimba สังเคราะห์จากโค้ดใน `audio.py` (ปลอดลิขสิทธิ์ 100% ทุกแพลตฟอร์ม ไม่ติด Content ID/Rights Manager)
  - ทุกตอนใส่ `metadata.txt` (แยกบล็อก YouTube Shorts + Facebook/Meta Reels) เพื่อให้ `reel.py finish` ส่งออกเข้า `exports/comic-health/<slug>/` เฉพาะ **3 ไฟล์พร้อมอัปโหลด**: `* (มีเพลง).mp4`, `ปก *.jpg`, และ `metadata.txt` (เก็บ `* (ไม่มีเพลง).mp4` สำรองไว้ใน `<ep>/final/`)

## Content & Retention Strategy v2 (Anti-Inauthentic & High-Retention Shorts)

### 1. สลับ 4 โครงสร้างการเล่าเรื่อง (ห้ามเดินสูตรเดียวติดกัน!)
| รหัส | Format | โครงสร้างการเล่า | ตัวอย่างเหมาะกับ |
|---|---|---|---|
| **A** | `ORGAN_DRAMA` | ละครอวัยวะคุย/เถียงกัน → คลี่คลาย | ยาแก้ปวดหลงทาง, กระเพาะทะเลาะกับกรด |
| **B** | `SPLIT_TEST` | เทียบ A vs B ให้เห็นผลต่างจะ ๆ | กลืนแคปซูลทั้งเม็ด vs แกะ/เคี้ยว, น้ำเย็น vs นม |
| **C** | `TIMELINE` | นับเวลาถอยหลัง / นาทีต่อนาที (ชม. 1 → 3 → 6) | กลั้นฉี่นาน, กินข้าวไม่ดื่มน้ำ, ดื้อยาปฏิชีวนะ |
| **D** | `BODY_MYSTERY` | ไขปริศนาอาการแปลก → ซูมเฉลยเบื้องหลัง | อาหารขึ้นจมูก, หายใจทางปากหน้าเปลี่ยน, เล็บขบ |

- **บริบทไทยแท้ 100%:** ดึงพฤติกรรมจริงของคนไทยเข้าบทและฉาก (หมูกระทะ, ส้มตำเผ็ด, กาแฟเย็นตอนท้องว่าง, ซื้อยาแก้ปวดชุดกินเอง, เภสัชกรร้านยาปากซอย) เพื่อให้เป็น Original Content ชัดเจนและเพิ่มยอดแชร์ในไทย

### 2. ความหลากหลายฉากเปิด & ฉากหมอ (Opening & Set Diversity)
- **Behavioral Cold Open (`0.0–2.5s`):** สลับเปิดด้วยภาพ **พฤติกรรมคนจริง** ก่อนแล้วค่อย **Zoom Dive** ทะลุเข้าไปในร่างกาย (ไม่เปิดเป็นอวัยวะลอย ๆ ซ้ำทุกตอน)
- **Contextual Medical Set Library (ทยอยสร้างเพิ่มตามหัวข้อ):**
  - พร้อมใช้แล้ว: `clinic_desk.png` (+ `clinic_desk_fg.png`), `hospital_bed.png`, `pharmacy_counter.png` (+ `pharmacy_counter_fg.png`), `pharmacy_interior_standing.png`, `living_room_sofa.png` (ใน `channels/comic-health/assets/`)
  - แผนเพิ่มใน `channels/comic-health/assets/` หรือ promote ขึ้นกลาง: `dental_room` (ห้องทำฟัน), `xray_room` (ห้องเอกซเรย์), `clinic_board` (หมอยืนชี้บอร์ด/โมเดล)

### 3. มาตรฐาน Shorts Retention v2
- **ความยาวเป้าหมาย:** **48–58 วินาที** (กระชับ แน่น เพื่อดัน `% ดูจนจบ` และ `Loop Rate`)
- **Pacing & Dead Air:** ใช้ `"pacing": "tight"` ใน `dialogue.json` (เว้นระหว่างบท `0.08–0.15s`, บรรทัดแรก `0.03s`, คุมสปีดรายบรรทัดด้วย `"speed"` ได้เมื่อจำเป็น)
- **Top Curiosity Hook Banner (`0.0–2.8s`):** เรียก `drawHookBanner()` นอก `withCamera` ด้วย `HEALTH_HOOK_STYLE` ดึงคนดูที่ไถฟีดแบบปิดเสียง
- **Motivated Dynamic Camera (`evalCameraTrack`):**
  - `0.0–2.5s` ห้ามแช่นิ่ง ต้องมี Push-in หรือ Snap-zoom + SFX Whoosh
  - Beat Reframe ทุก `3–5s` (Wide → Punch-in `1.15–1.30x` ตอนมุก/ช็อก → Pull-out รับเหตุการณ์ใหญ่)
  - **Screen-Space Lock:** ล็อกซับล่าง, `drawHookBanner`, และกราฟิกโซนบนไว้นอก `withCamera` เสมอ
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

## S-Tier Topic Backlog (10 ตอนหลักเพื่อดันเจลเบรก)
1. [ ] **ทำไมกินข้าวไม่ดื่มน้ำถึงท้องผูก?** (`TIMELINE` · เคสอ้างอิง 28M)
2. [ ] **ทำไมกินของร้อน/เผ็ด แล้วห้ามซัดน้ำเย็นจัดทันที?** (`SPLIT_TEST` · เคสอ้างอิง 21M · บริบทส้มตำ/หมูกระทะ)
3. [ ] **ทำไมห้ามเคี้ยว หรือแกะแคปซูลยาก่อนกลืน?** (`SPLIT_TEST` · reuse `stomach_cutaway` + `esophagus_valve_cutaway` · เพิ่มฉาก `pharmacy_counter`)
4. [ ] **ทำไมบางทีกินข้าวอยู่ดี ๆ อาหารเด้งขึ้นจมูก?** (`BODY_MYSTERY` · เคสอ้างอิง 20M/22M)
5. [ ] **ทำไมหมอสั่ง "งดน้ำงดอาหาร" ก่อนผ่าตัด?** (`TIMELINE` · เคสอ้างอิง 32M · reuse `hospital_bed` + `stomach_cutaway`)
6. [ ] **ตัดเล็บเท้าผิดวิธี ทำให้เกิด "เล็บขบ" ได้ยังไง?** (`BODY_MYSTERY` · เคสอ้างอิง 13M)
7. [ ] **ดื่มกาแฟตอนท้องว่าง เกิดอะไรขึ้นในกระเพาะกับหัวใจ?** (`TIMELINE` · reuse `stomach_cutaway` + `blood_vessel_cutaway` · Mass ในไทยสูงมาก)
8. [ ] **ทำไม "ดื้อยาปฏิชีวนะ" ถึงอันตรายกว่าที่คิด?** (`ORGAN_DRAMA` · เคสอ้างอิง 17M · เพิ่มฉาก `pharmacy_counter`)
9. [ ] **หายใจทางปากตอนนอน ทำให้ "รูปหน้าเปลี่ยน" จริงเหรอ?** (`BODY_MYSTERY` · เคสอ้างอิง 13M)
10. [ ] **ทำไมทารกต่ำกว่า 6 เดือน "ห้ามดื่มน้ำเปล่า"?** (`BODY_MYSTERY` · เคสอ้างอิง 13M · ยอดแชร์กลุ่มพ่อแม่สูงมาก)
