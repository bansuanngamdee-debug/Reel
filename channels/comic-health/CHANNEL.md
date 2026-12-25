# Channel: `comic-health` — การ์ตูนสุขภาพ & อวัยวะ

- **Style Base (80%):** `comic-toon` (Style 2B: TED-Ed / Indie Comedy Ink — ดูมาตรฐานเทคนิคใน [STYLE.md](../../styles/comic-toon/STYLE.md) และสกิล `reel-comic-toon`)
- **Channel Overrides (20%):** ไฟล์นี้อธิบายเฉพาะตัวตนของช่องสุขภาพ ส่วนค่าพาเลตต์ที่นำมา import ในตอนใหม่อยู่ที่ `channel.js`
- **Production Folder:** `G:\Reel\channels\comic-health\episodes\`
- **Cloud-Sync Upload Folder:** `G:\Reel\exports\comic-health\`

## Niche DNA (4 เสาหลักหัวข้อสุขภาพ)
1. **ยา / ฮอร์โมน / เซลล์ในร่างกาย:** ยาแก้ปวด, กาแฟ, แคปซูล, เม็ดเลือดขาว
2. **โรค / อาการใกล้ตัวที่คนสงสัย:** กรดไหลย้อน, แผลร้อนใน, จี๊ดขึ้นสมอง, ปอดรั่ว
3. **หัตถการ / การรักษา:** ผ่ากระเพาะ, รักษารากฟัน, ต่ออวัยวะ (Non-Gore Comedy 100%)
4. **คำถาม "ถ้า...จะเป็นยังไง?":** กินแล้วนอนทันที, อั้นฉี่นาน, กินเผ็ดจัด, นอนดึกทุกวัน

## Script Formula (3 องก์ ~55–72 วินาที)
- **Act 1 (Hook 0:00–0:06):** เปิดกลางเหตุการณ์ในร่างกายหรืออาการทันที ห้ามเกริ่นสวัสดี
- **Act 2 (ละครตลกอวัยวะ 0:06–0:40):** เหยื่ออวัยวะ vs เครื่องมือ/ยา/กรด ปิดฉากรุนแรงด้วยก้อนควันการ์ตูน ใช้ Cavity Clip Mask เมื่อมีของเหลว และแสดง Thought-Cloud คนไข้เมื่อสัมพันธ์กับท่าทาง
- **Act 3 (หมอเฉลย 0:40–จบ):** ฉากคลินิก (`doctor` ซ้าย + คนไข้ขวา `flipX`) พร้อม **Dual-Layer UX** (ซับล่างเปิดตลอด `0:00 → จบ` + กราฟิก Floating Big-Icon โปร่งโซนบน ไม่มีกรอบทึบ)

## Channel Cast & Assets
- **Cast กลาง 6 ตัว (`/style-assets/cast/`):** `doctor` (`Charon`), `main_guy` (`Puck`), `main_woman` (`Aoede`), `elder` (`Orus`), `teen` (`Leda`), `child` (`Zephyr`)
- **ฉากคลินิกกลาง (`/style-assets/cast/`):** `clinic_desk.png`, `clinic_desk_fg.png`, `hospital_bed.png`
- **คลังอวัยวะพร้อมใช้ (`/style-assets/organs/`):**
  - `stomach_cutaway.png`
  - `blood_vessel_cutaway.png`
  - `knee_joint_cutaway.png`
  - `esophagus_valve_cutaway.png`
- **Asset เฉพาะช่องสุขภาพเท่านั้น:** เก็บที่ `G:\Reel\channels\comic-health\assets\` (เรียกผ่าน `/channel-assets/...` หรือ `ref: "channel:..."`)

## Visual / Color Overrides (`channel.js`)
- Import ใน `film.js` ตอนใหม่ด้วย:
  ```js
  import { CHANNEL_ID, HEALTH_PALETTE } from '/channel/channel.js';
  ```
- พาเลตต์ประจำช่อง: `INK #1F1C1A` · `PAPER #F5EFE4` · `SAGE #C4D7C5` · `OCHRE #E9CF97` · `CORAL #E8A695` · `GOLD #FFE066` · `ALERT #E85D4A` · `EMERALD #4D8B68`

## Episode Registry
| EP | Folder | Title | Final Ver | Status |
|---|---|---|---|---|
| 01 | `ep01-painkiller-gps` | ทำไมยาแก้ปวดถึงรู้ว่าเราปวดตรงไหน? | `v4` | Done (Gold Standard) |
| 02 | `ep02-acid-reflux` | ทำไมกินข้าวเสร็จแล้วนอนทันที ถึงเป็นกรดไหลย้อน? | `v3` | Done (Gold Standard) |

## Topic Backlog
- [ ] ทำไมดื่มกาแฟตอนท้องว่าง ถึงใจสั่น-แสบท้อง? (reuse `stomach_cutaway` + `blood_vessel_cutaway`)
- [ ] ทำไม "ห้ามเคี้ยว" หรือ "แกะแคปซูลยา" ก่อนกลืน? (reuse `stomach_cutaway` + `esophagus_valve_cutaway`)
- [ ] ทำไมกินของเย็นเร็ว ๆ แล้ว "จี๊ดขึ้นสมอง" (Brain Freeze)?
- [ ] ทำไมเวลานอนน้อย ถึงชอบเป็น "แผลร้อนใน"?
