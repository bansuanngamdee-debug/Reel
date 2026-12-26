# EP 01 Script Blueprint & Storyboard (`ep01-pet-color-vision` · Group B Clean Cartoon `v2`)

- **Format:** `B` — `SPLIT_VISION` (แบ่งจอบน–ล่างคลีน ๆ เทียบ **"สายตาคน" vs "สายตาหมา–แมว"** ด้วยไอคอนกลมไร้ข้อความ)
- **Visual Standard:** **Group B Full-Frame Clean Cartoon** (เทียบ `comic-health` EP 10 `v4` — **งด** กล่อง Hook Banner ทับหัวตอนเปิด, **งด** การ์ดสรุป/กล่องข้อความซ้ำซับล่าง, ใช้ไอคอน/แสตมป์ `<= 0.5 วินาที` เท่านั้น)
- **Target Duration:** **50–58 วินาที** (`pacing: "tight"`, `ending: "loop"`, `tail_pad: 0.0`, 15 ms seamless loop seam)
- **Channels:**
  - TH (`comic-pet`): **หมาแมวเห็นสีอะไร? ทำไมของเล่นสีแดงที่เราซื้อให้มันถึงไม่ยอมเล่น** (`v2` Clean Benchmark)
  - EN (`comic-pet-en`): **What Colors Do Dogs & Cats See? Why They Ignore Your Red Toy!**

---

## 1. Visual Hook (`0.0–4.9s` — NO Boxed Hook Banner!)
- **Group B Clean Opening:** ไม่มีกล่อง `drawHookBanner` ทับด้านบน ให้ตัวละครเจ้าของ น้องหมา น้องแมว และลูกบอลสีแดงลอยโค้งเด่นเต็มเฟรม (ซับล่าง Safe Zone `y = 1436` ทำหน้าที่พาเรื่องทันที)
- **Glanceable Cue:** เครื่องหมาย `?` ลอยสั้น ๆ เหนือหัวหมาตอนบอลเด้งลงหญ้า (`<= 0.5s`)

---

## 2. Voice Cast Check (Zero Collisions!)
| Role | TH (`comic-pet`) | TH Voice | EN (`comic-pet-en`) | EN Voice |
|---|---|---|---|---|
| เจ้าของ (Owner) | ทาส/เจ้าของ (ญ) `main_woman` | `Aoede` | **Max** `owner_guy` | `Orus` |
| หมาโกลเด้น | **เจ้าโบ้** `golden_dog` | `Sadachbia` | **Barnaby** `golden_dog` | `Sadachbia` |
| แมวส้ม | **เจ้าส้ม** `orange_cat` | `Puck` | **Milo** `orange_cat` | `Puck` |
| สัตวแพทย์ | **หมอพีท** `vet` | `Charon` | **Dr. Clara** `vet` | `Aoede` |

> ทุกเสียงไม่ซ้ำกัน 100% ทั้งในฝั่ง TH และ EN · ใช้ `model: "gemini-3.8-flash-tts"` ทั้งตอน

---

## 3. โครงสร้างภาพ 4 ช่วง (Beat-by-Beat Storyboard — Group B Clean Cartoon)

### Beat 1: Hook — Cold Open สนามหญ้าเต็มเฟรม (`0.0–4.9s` · `L01`)
- **ภาพ:** ฉากสวนหน้าบ้านแดดอุ่น **ไร้กล่อง Hook Banner** เจ้าของถือและโยน **ลูกบอลสีแดงสด** โค้งสูงเหนือระดับซับ (`y < 1340`) สัตว์เลี้ยงสเกลใหญ่ขึ้น (`dog: 430, cat: 375`) ทำหน้างง/เอือมพร้อมเครื่องหมาย `?` ลอยเบา ๆ
- **กล้อง:** Snap push-in `1.00 → 1.11` นุ่มนวล
- **SFX:** `whoosh`, `boing`, `thud`

### Beat 2: Animal POV — `SPLIT_VISION` คลีนบน/ล่าง (`4.9–25.1s` · `L02–L05`)
- **ภาพ:** เรียก `drawCleanSplitDivider()` แบ่งจอครึ่งบน–ล่าง (เส้นกั้น + วงกลม **`VS`** กลางจอเท่านั้น — **ไร้ป้ายข้อความยาว!**):
  - **บน (`drawCornerBadge` ไอคอนดวงตาคน `r=72`):** หญ้าเขียวสด + ลูกบอลสีแดงเด่นชัด + วงประสีขาว
  - **ล่าง (`drawCornerBadge` ไอคอนอุ้งเท้า `r=72`):** ฟิลเตอร์สายตา Dichromatic — หญ้าสีเหลืองหม่น + ลูกบอลแดงกลายเป็น **สีน้ำตาลเหลืองกลืนกับหญ้า**
  - **Strict Lip-Sync Gating:** `L02` ปากขยับเฉพาะหมา (แมวปิดปาก), `L03` ปากขยับเฉพาะแมว (หมาปิดปาก) พร้อมวงประคอรัลรอบบอลกลืนหญ้า
  - **L04–L05:** `L04` แฟลชขาว–ดำเต็มเฟรมที่หน้าเจ้าของช็อก (ไร้ป้ายข้อความ) → `L05` ตัดกลับมาสีสด แมวส้มตัวใหญ่ (`740px`) + **เหรียญกลมขาว–ดำโดนกากบาทแดง `✗`** ลอยด้านบน (สื่อ `ไม่ใช่ขาวดำ!` ใน `<= 0.5s` โดยไม่ต้องอ่าน!)
- **SFX:** `record_scratch`, `pop`, `gasp_sting`, `verdict_stamp`, `cross_out`

### Beat 3: Bio Fact — จอประสาทตาแบบไร้การ์ด (`25.1–45.4s` · `L06–L09`)
- **ภาพ:** ขยายภาพตัดขวางดวงตา (`pet_retina_cutaway.png`, `w=640`) ด้านบนบนกระดาษสีน้ำ **ไร้หัวข้อ/ไร้กรอบการ์ด/ไร้ข้อความซ้ำซับ**:
  - **แถวบน (คน):** ไอคอนตาคน (`r=58`) + โคนสี 3 ชิ้น (แดง/เขียว/น้ำเงิน) + `✓` เขียว + แถบสเปกตรัมสีรุ้ง
  - **แถวล่าง (หมา–แมว):** ไอคอนอุ้งเท้า (`r=58`) + โคนสี 2 ชิ้น (ฟ้า/เหลือง) + โคนเส้นประ `✗` แดง + แถบสเปกตรัมฟ้า–เหลือง
  - **L08 (`เจ้าโบ้`):** ตัวใหญ่ (`640px`) + หลอดไฟปิ๊งข้างหัว ด้านบนเป็น **ภาพ Morph ลอยตัวไร้การ์ด** (`วงหญ้าเขียว+บอลแดง → วงหญ้าเหลือง+บอลกลืนหาย`)
  - **L09 (`เจ้าส้ม`):** ยืนเต็มเฟรมในสนามหญ้าจริง ตัวใหญ่ (`670px`) เอาอุ้งเท้าเขี่ยบอลแดงกระเด็นออกนอกเฟรมขวา
- **SFX:** `whoosh`, `page_pop`, `cross_out`, `sparkle`, `ding`, `snap`

### Beat 4: Vet Tips & Loop Twist ในสนามหญ้าเต็มเฟรม (`45.4–57.2s` · `L10–L11`)
- **ภาพ:** หมอพีท (`vet_standing_th.png`, `h=1010`) ยืนเต็มเฟรมบนสนามหญ้าจริง (กล้องนิ่ง `zoom: 1.00`) ฝั่งขวาเด้งเฉพาะ **เหรียญลูกบอล 3 สีไร้ข้อความ** ซิงก์ `faster-whisper` ทีละอัน:
  1. ลูกบอล **สีน้ำเงิน** + `✓` เขียว
  2. ลูกบอล **สีเหลือง** + `✓` เขียว
  3. ลูกบอล **สีแดง** + กากบาทแดง `✗`
- **L11 (Seamless Loop Bridge):** ตัดกลับมาเจ้าของถือ **ลูกบอลสีฟ้า** ยิ้มเขิน เชื่อมประโยคตรงเข้า `L01`
- **SFX:** `page_pop`, `ding`, `cross_out`, `sparkle`

---

## 4. รายการ Asset ที่จะเจนในเฟสถัดไป (เมื่ออนุมัติบท)

### A. Asset กลาง `/style-assets/pets/` (เจนครั้งเดียว ใช้ทั้ง TH + EN + EP ต่อไป!)
1. `orange_cat_front.png` — แมวส้ม (blank eyes/mouth, baked-in muzzle & nose, `alpha_min=0`)
2. `golden_dog_front.png` — หมาโกลเด้น (blank eyes/mouth, baked-in muzzle & nose, `alpha_min=0`)
3. `pet_retina_cutaway.png` — ไดอะแกรมดวงตาน่ารัก Non-Gore แสดงจุดรับแสง/โคนสี
4. `toy_ball_red.png`, `toy_ball_blue.png`, `toy_ball_yellow.png` — ลูกบอลการ์ตูน 3 สี (พื้นใส)
5. `sunny_backyard_lawn_bg.png` — สนามหญ้าหน้าบ้านแดดอุ่นสไตล์ TED-Ed Ink 1-point perspective

### B. Asset เฉพาะช่อง 20%
- **TH (`channels/comic-pet/assets/`):** `vet_standing_th.png` (หมอพีท), ใช้ `main_woman` จาก `/style-assets/cast/`
- **EN (`channels/comic-pet-en/assets/`):** `vet_standing_en.png` (Dr. Clara — พร้อมสเปกใน `assets_spec.json`), ใช้ `main_guy` (Max) และ `main_woman` (Chloe) จาก `channels/comic-pet-en/assets/cast/` (self-contained)

---

## 5. Pinned Comment Bait (วางใน `metadata.txt` ไม่พูดท้ายคลิป)
- **TH:** `ของเล่นชิ้นโปรดที่น้องหมา/น้องแมวบ้านคุณคลั่งไคล้มากที่สุดคือสีอะไร? และชิ้นที่ซื้อมาแล้วโดนเมินสนิทคือสีไหน มาเล่าให้ฟังหน่อยครับ! 🐶🐱`
- **EN:** `What color is your pet's #1 favorite toy—and which color did they completely ignore? Drop it below! 🐶🐱`

---

## 6. หมายเหตุหลังตรวจบท
- ปรับมุก/ชื่อสัตว์/คำศัพท์ได้ตามต้องการก่อนสั่ง Phase 2 (เจนภาพ Asset กลาง + คาลิเบรตพิกัด PIL + ยิง Gemini 3.8 TTS + ประกอบ `film.js`)
