# แผนคอนเทนต์และตารางลงคลิปประจำวัน 30 วันแรก (`CONTENT_PLAN.md`)

- **ช่องหลัก (TH):** `comic-health` (`G:\Reel\channels\comic-health\`)
- **ช่องคู่ขนาน (EN):** `comic-health-en` (`G:\Reel\channels\comic-health-en\`)
- **ความถี่เป้าหมาย:** วันละ **1 คลิป** (30 วัน = 30 ตอน · `3 รอบ × 10 ช่องฟอร์แมต`)
- **อ้างอิงฟอร์แมต:** [CHANNEL.md](./CHANNEL.md) · [CHANNEL_SETUP_KIT.md](./branding/CHANNEL_SETUP_KIT.md)

---

## 1. สถานะคลังคลิปปัจจุบัน (EP 1–8 Verified Audit)

ตรวจสอบไฟล์ Export จริงใน `G:\Reel\exports\comic-health\` และ `G:\Reel\exports\comic-health-en\` แล้ว — **ผลิตเสร็จและ Export พร้อมอัปโหลดครบทั้ง 8 ตอน (ทั้ง TH และ EN)**:

| EP | โฟลเดอร์พร้อมลง (TH) | โฟลเดอร์พร้อมลง (EN) | Format | ไฟล์ Export (3 ไฟล์) |
|---|---|---|---|---|
| 01 | `ep01-painkiller-gps-v2` ⚠️ *(ใช้ `-v2` ห้ามลง v1)* | `ep01-painkiller-gps` | `A` `ORGAN_DRAMA` | `.mp4` + `ปก.jpg` + `metadata.txt` ✅ |
| 02 | `ep02-acid-reflux-v2` ⚠️ *(ใช้ `-v2` ห้ามลง v1)* | `ep02-acid-reflux` | `B` `TIMELINE` | `.mp4` + `ปก.jpg` + `metadata.txt` ✅ |
| 03 | `ep03-capsule-split-test` | `ep03-capsule-split-test` | `C` `SPLIT_TEST` | `.mp4` + `ปก.jpg` + `metadata.txt` ✅ |
| 04 | `ep04-antibiotic-rpg` | `ep04-antibiotic-rpg` | `E` `BODY_RPG` | `.mp4` + `ปก.jpg` + `metadata.txt` ✅ |
| 05 | `ep05-coffee-empty-stomach-court` | `ep05-coffee-empty-stomach-court` | `D` `ORGAN_COURT` | `.mp4` + `ปก.jpg` + `metadata.txt` ✅ |
| 06 | `ep06-rice-up-nose-mystery` | `ep06-rice-up-nose-mystery` | `G` `BODY_MYSTERY` | `.mp4` + `ปก.jpg` + `metadata.txt` ✅ |
| 07 | `ep07-baby-water-myth` | `ep07-baby-water-myth` | `F` `MYTH_BUSTER` | `.mp4` + `ปก.jpg` + `metadata.txt` ✅ |
| 08 | `ep08-liver-24h-pov` | `ep08-liver-24h-pov` | `H` `POV_24H` | `.mp4` + `ปก.jpg` + `metadata.txt` ✅ |

> **หมายเหตุ:** โฟลเดอร์ `ep01-painkiller-gps` และ `ep02-acid-reflux` ใน `exports/comic-health/` เป็นไฟล์ v1 Baseline (ไม่มี `metadata.txt` และมีทั้งไฟล์มีเพลง/ไม่มีเพลง) เก็บไว้เทียบ A/B เท่านั้น — ตอนอัปโหลดจริงให้ใช้ตัว `-v2` เสมอ

---

## 2. ระบบ 9 รูปแบบ + 2 โทน (10 Rotation Slots) และกฎการสลับ

ในรอบ 30 วันแรก ทุกช่องฟอร์แมตจะถูกใช้ **ช่องละ 3 ตอนพอดี (`3 × 10 = 30 วัน`)** เพื่อกระจายโทนภาพและกระตุ้น Retention อย่างสม่ำเสมอ:

| ช่องสลับ | Format Constant (`channel.js`) | คำอธิบายย่อ | วันในรอบ 30 วัน | จำนวน |
|---|---|---|---|---|
| **A** | `ORGAN_DRAMA` | ละครอวัยวะคุย/เถียงกัน → คลี่คลาย | Day 5, 12, 26 | 3 |
| **B** | `TIMELINE` | นับเวลาไล่ระดับพฤติกรรมประจำวัน | Day 8, 17, 29 | 3 |
| **C** | `SPLIT_TEST` | แบ่งจอ บน-ล่าง เทียบถูก VS พลาด | Day 2, 10, 21 | 3 |
| **D** | `ORGAN_COURT` | ห้องพิจารณาคดี อวัยวะฟ้องพฤติกรรม | Day 1, 15, 24 | 3 |
| **E** | `BODY_RPG` | เกม 2D มีหลอด HP / บอส / ดาเมจ | Day 7, 16, 25 | 3 |
| **F** | `MYTH_BUSTER` | คำถามชวนเถียง + นับ `3-2-1` เฉลยหักมุม | Day 4, 13, 20 | 3 |
| **G** | `BODY_MYSTERY` | นักสืบไขคดีร่างกาย ตัดผู้ต้องสงสัย | Day 6, 11, 22 | 3 |
| **H** | `POV_24H` | POV 1 วันเต็มของอวัยวะที่ทำงานหนัก | Day 3, 18, 27 | 3 |
| **I-A** | `SURVIVAL_COUNTDOWN` (`tone_a_emergency`) | **โทน A: ฉุกเฉินนาทีทอง** — นับเวลาวิกฤต + Save Point | Day 9, 19, 28 | 3 |
| **I-B** | `SURVIVAL_COUNTDOWN` (`tone_b_everyday`) | **โทน B: ระเบิดเวลาใกล้ตัว** — พฤติกรรมเสี่ยง + Save Point | Day 14, 23, 30 | 3 |

### กฎเหล็กการจัดคิว (Rotation Rules)
1. **ห้ามฟอร์แมตซ้ำติดกัน:** วันติดกันต้องเปลี่ยนโครงสร้างภาพและวิธีปิดฉากทุกครั้ง
2. **ห้ามซ้ำอวัยวะ/อาการติดกัน:** เช่น ตอนหัวใจ ตับ หรือกระเพาะ ต้องเว้นอย่างน้อย 2–3 วันก่อนกลับมา
3. **สลับโทน Format I เสมอ:** สลับระหว่าง **I-A (ฉุกเฉินนาทีทอง — ดัน Save & Share ครอบครัว)** กับ **I-B (ระเบิดเวลาใกล้ตัว — เข้าถึงวัยรุ่น/วัยทำงาน)** ไม่วางติดกัน

---

## 3. ตารางลงคลิปประจำวัน 30 วันแรก (Daily Launch Calendar: Day 1–30)

### Wave 1: Day 1–8 (พร้อมอัปโหลดทันที! ตรงกับ `CHANNEL_SETUP_KIT.md` Section 9)

| Day | EP | Folder / Slug | Format | หัวข้อ (TH) | คู่ขนาน (EN) | Asset Reuse / หมายเหตุ | สถานะ |
|---|---|---|---|---|---|---|---|
| **Day 1** | EP 05 | `ep05-coffee-empty-stomach-court` | `D` `ORGAN_COURT` | กระเพาะฟ้องกาแฟเย็น! ดื่มตอนท้องว่างเกิดอะไรขึ้น? | Stomach Sues Iced Coffee! | เปิดช่องด้วย Hook ชาวออฟฟิศวงกว้างสุด | **Ready (TH + EN)** |
| **Day 2** | EP 03 | `ep03-capsule-split-test` | `C` `SPLIT_TEST` | ห้ามแกะหรือเคี้ยวแคปซูลยาก่อนกลืน! | Never Open or Chew a Capsule! | จอแบ่งครึ่ง A vs B ดันแชร์ | **Ready (TH + EN)** |
| **Day 3** | EP 08 | `ep08-liver-24h-pov` | `H` `POV_24H` | ชีวิต 24 ชม. ของตับ! ทำไมตับไม่เคยได้นอน? | 24 Hours as Your Liver! | คอนเทนต์ Emotional + Shareable สูง | **Ready (TH + EN)** |
| **Day 4** | EP 07 | `ep07-baby-water-myth` | `F` `MYTH_BUSTER` | จริงหรือมั่ว! ทารกต่ำกว่า 6 เดือน ห้ามดื่มน้ำเปล่า | Why Babies Under 6 Months Cannot Drink Water | ขยายฐานผู้ชมพ่อแม่/ครอบครัว | **Ready (TH + EN)** |
| **Day 5** | EP 01-v2 | `ep01-painkiller-gps-v2` *(EN: `ep01-painkiller-gps`)* | `A` `ORGAN_DRAMA` | ทำไมยาแก้ปวดถึงรู้ว่าเราปวดตรงไหน? | Do Painkillers Have GPS? | ใช้ไฟล์ `-v2` สำหรับช่อง TH | **Ready (TH + EN)** |
| **Day 6** | EP 06 | `ep06-rice-up-nose-mystery` | `G` `BODY_MYSTERY` | คดีพิศวง! กินข้าวอยู่ดี ๆ ทำไมเม็ดข้าวพุ่งขึ้นจมูก? | Why Does Rice Shoot Up Your Nose? | เปลี่ยนโทนเป็นนักสืบชวนดูจนจบ | **Ready (TH + EN)** |
| **Day 7** | EP 04 | `ep04-antibiotic-rpg` | `E` `BODY_RPG` | หยุดกินยาฆ่าเชื้อเอง = อัปเวลบอสดื้อยา LV.99! | Stopping Antibiotics Early = Boss Level 99! | ภาพเกม RPG ดึงวัยรุ่น/เกมเมอร์ | **Ready (TH + EN)** |
| **Day 8** | EP 02-v2 | `ep02-acid-reflux-v2` *(EN: `ep02-acid-reflux`)* | `B` `TIMELINE` | ทำไมกินข้าวเสร็จแล้วนอนทันที ถึงเป็นกรดไหลย้อน? | Why Does Lying Down After Eating Cause Acid Reflux? | ใช้ไฟล์ `-v2` สำหรับช่อง TH | **Ready (TH + EN)** |

### Wave 2: Day 9–18 (คิวผลิตถัดไป: เปิดตัว Format I + เก็บ S-Tier Backlog ครบ)

| Day | EP | Folder / Slug | Format | หัวข้อ (TH) | คู่ขนาน (EN) | Asset Reuse / หมายเหตุ | สถานะ |
|---|---|---|---|---|---|---|---|
| **Day 9** | EP 09 | `ep09-heart-attack-countdown` | `I-A` `SURVIVAL_COUNTDOWN` (โทน A) | วินาทีที่หัวใจเริ่มขาดเลือด! นับถอยหลังก่อนกล้ามเนื้อหัวใจพังถาวร | Heart Attack Countdown: Minute-by-Minute Survival | Reuse `blood_vessel_cutaway` + New Heart hero | **Ready (TH)** |
| **Day 10** | EP 10 | `ep10-hot-food-cold-water-split` | `C` `SPLIT_TEST` | กินของร้อน/เผ็ด ห้ามซัดน้ำเย็นจัดทันทีจริงไหม? *(S-Tier #2)* | Ice Water After Hot Spicy Food: Safe or Wrecked? | `dining_table_bg` + `stomach_cutaway` | **Ready (TH) — Group B Clean Test** |
| **Day 11** | EP 11 | `ep11-ingrown-toenail-mystery` | `G` `BODY_MYSTERY` | คดีพิศวง! ตัดเล็บเท้าผิดมุม ทำไมกลายเป็น "เล็บขบ"? *(S-Tier #6)* | The Mystery of Ingrown Toenails | `detective_board_bg` | Planned |
| **Day 12** | EP 12 | `ep12-fasting-before-surgery` | `A` `ORGAN_DRAMA` | ทำไมหมอสั่ง "งดน้ำงดอาหาร" ก่อนผ่าตัด? *(S-Tier #5)* | Why Can't You Eat or Drink Before Surgery? | `hospital_bed` + `stomach_cutaway` | Planned |
| **Day 13** | EP 13 | `ep13-mouth-breathing-myth` | `F` `MYTH_BUSTER` | จริงหรือมั่ว! หายใจทางปากตอนนอน ทำให้ "รูปหน้าเปลี่ยน" จริงเหรอ? *(S-Tier #9)* | Fact or Myth: Mouth Breathing Changes Your Face? | `bedroom_nightstand_bg` + `myth_stage_bg` | Planned |
| **Day 14** | EP 14 | `ep14-holding-pee-countdown` | `I-B` `SURVIVAL_COUNTDOWN` (โทน B) | ถ้าคุณ "กลั้นฉี่" นานเกินไป! 1 → 3 → 6 → 10 ชม. เกิดอะไรขึ้นข้างใน? | Holding Your Pee Too Long: Hour-by-Hour Countdown | Bladder + Kidney cutaway | Planned |
| **Day 15** | EP 15 | `ep15-shabu-broth-court` | `D` `ORGAN_COURT` | ไตยื่นฟ้องน้ำซุปหมูกระทะ/ชาบู! ซดหมดหม้อ 1 มื้อ ไตต้องรับกรรมอะไร? | Kidneys Sue Ramen/Hotpot Broth! | `courtroom_bg` + `dining_table_bg` | Planned |
| **Day 16** | EP 16 | `ep16-white-blood-cell-rpg` | `E` `BODY_RPG` | เม็ดเลือดขาว LV.1 ปะทะไวรัสไข้หวัด! ทำไมร่างกายต้อง "มีไข้" เพื่อชนะ? | White Blood Cell RPG vs Flu Virus! | RPG HUD | Planned |
| **Day 17** | EP 17 | `ep17-constipation-no-water` | `B` `TIMELINE` | กินข้าวไม่ดื่มน้ำ... ลำไส้เปลี่ยนกากอาหารเป็น "หิน" ในกี่ชั่วโมง? *(S-Tier #1)* | Eating Without Water: How Constipation Happens | `intestine_cutaway` | Planned |
| **Day 18** | EP 18 | `ep18-molar-tooth-24h-pov` | `H` `POV_24H` | ชีวิต 24 ชม. ของ "ฟันกราม" สายกินจุกจิก! ทำไมแปรงฟันแล้วยังผุ? | 24 Hours as Your Molar Tooth! | Molar hero + Acid attack | Planned |

### Wave 3: Day 19–30 (รันเวย์ครบ 30 วัน ครบ 3 รอบทุกฟอร์แมต)

| Day | EP | Folder / Slug | Format | หัวข้อ (TH) | คู่ขนาน (EN) | Asset Reuse / หมายเหตุ | สถานะ |
|---|---|---|---|---|---|---|---|
| **Day 19** | EP 19 | `ep19-stroke-golden-hour` | `I-A` `SURVIVAL_COUNTDOWN` (โทน A) | เส้นเลือดสมองตีบ (Stroke)! นับถอยหลังเส้นตาย 4.5 ชม. + กฎช่วยชีวิต BE FAST | Stroke 4.5-Hour Golden Hour Countdown | `blood_vessel_cutaway` + Brain | Planned |
| **Day 20** | EP 20 | `ep20-knuckle-cracking-myth` | `F` `MYTH_BUSTER` | จริงหรือมั่ว! หักนิ้วบ่อย ๆ ทำให้ "ข้อนิ้วเสื่อม" จริงไหม? | Fact or Myth: Does Cracking Knuckles Cause Arthritis? | `myth_stage_bg` | Planned |
| **Day 21** | EP 21 | `ep21-sleep-position-split` | `C` `SPLIT_TEST` | นอนตะแคงซ้าย VS ตะแคงขวา! กระเพาะกับหัวใจชอบท่าไหน? | Sleeping Left vs Right Side: Organ Split Test | `bedroom_nightstand_bg` + `stomach_cutaway` | Planned |
| **Day 22** | EP 22 | `ep22-eye-twitch-mystery` | `G` `BODY_MYSTERY` | คดีพิศวง! ตากระตุกไม่ใช่ลางบอกเหตุ... แต่ใครแอบช็อตเส้นประสาท? | Why Does Your Eyelid Randomly Twitch? | `detective_board_bg` + `office_morning_bg` | Planned |
| **Day 23** | EP 23 | `ep23-paracetamol-overdose-countdown` | `I-B` `SURVIVAL_COUNTDOWN` (โทน B) | กินพาราเกินขนาด/ซ้ำซ้อน! ทำไม 24 ชม. แรกดูปกติ แต่ตับกำลังนับถอยหลัง? | Acetaminophen Overdose: The Silent 72-Hour Trap | Reuse Liver + `liver_factory_bg` + `pharmacy_counter` | Planned |
| **Day 24** | EP 24 | `ep24-doomscroll-eyes-court` | `D` `ORGAN_COURT` | ดวงตายื่นฟ้อง "ปิดไฟเล่นมือถือตอนตี 1"! | Eyes Sue Late-Night Doomscrolling in the Dark! | `courtroom_bg` + `bedroom_nightstand_bg` | Planned |
| **Day 25** | EP 25 | `ep25-allergies-rpg` | `E` `BODY_RPG` | ภูมิแพ้ = ระบบกันขโมยเพี้ยน! เมื่อภูมิคุ้มกันนึกว่าฝุ่น/ขนแมวคือบอสใหญ่ | Allergies RPG: False-Alarm Immune Boss Fight! | RPG HUD | Planned |
| **Day 26** | EP 26 | `ep26-brain-freeze-drama` | `A` `ORGAN_DRAMA` | จี๊ดขึ้นสมอง! กินน้ำปั่นเย็นจัดทำไมปวดหัว ทั้งที่น้ำแข็งอยู่ในปาก? | Brain Freeze Drama: Why Cold Drinks Hurt Your Head | Mouth/nerve/brain drama | Planned |
| **Day 27** | EP 27 | `ep27-heart-24h-pov` | `H` `POV_24H` | ชีวิต 24 ชม. ของ "หัวใจ" เต้นวันละ 100,000 ครั้งแบบห้ามลาป่วย! | 24 Hours as Your Heart (100,000 Beats, Zero Days Off) | Reuse Heart hero from EP 09 | Planned |
| **Day 28** | EP 28 | `ep28-choking-4min-countdown` | `I-A` `SURVIVAL_COUNTDOWN` (โทน A) | ลูกชิ้นติดคอ! นับถอยหลัง 4 นาทีชี้ชะตา + วิธีช่วยตัวเองเมื่ออยู่คนเดียว | Choking 4-Minute Countdown: How to Save Yourself Alone | `dining_table_bg` + `throat_nasal_cutaway` | Planned |
| **Day 29** | EP 29 | `ep29-sugar-crash-timeline` | `B` `TIMELINE` | ซัดชานมไข่มุกหวาน 100%... 15 → 45 → 90 นาที ทำไมง่วงจัดหลังกินเสร็จ? | Sugar Crash Timeline: Why Sweet Drinks Knock You Out | `office_morning_bg` + boba prop | Planned |
| **Day 30** | EP 30 | `ep30-sleep-deprivation-countdown` | `I-B` `SURVIVAL_COUNTDOWN` (โทน B) | เมื่อคุณ "อดนอน" โต้รุ่ง 18 → 24 → 36 → 48 ชม.! จุดไหนสมองเทียบเท่าคนเมา? | Pulling an All-Nighter: 18 to 48-Hour Brain Countdown | `office_morning_bg` + Brain | Planned |

---

## 4. แนวทางบริหาร Buffer สำหรับลงวันละ 1 คลิป

- **รันเวย์เริ่มต้น 8 วัน:** มี EP 01–08 พร้อมอัปโหลดทั้ง TH และ EN แล้ว ตั้งแต่วันที่เริ่มปล่อย Day 1 คุณมีเวลาเตรียมงานล่วงหน้า 8 วันเต็มโดยไม่ขาดตอน
- **จังหวะผลิตแนะนำ (TH → EN):**
  1. ผลิตและผ่าน QA ช่องหลัก `comic-health` (TH) ให้จบก่อน
  2. เมื่อบทและจังหวะภาพ TH นิ่งแล้ว ค่อย Port เป็น `comic-health-en` (EN) โดย Reuse layout/cutaway 80%
  3. พยายามรักษา **Buffer คลิปเสร็จแล้วล่วงหน้าอย่างน้อย 5–7 วัน** (ช่วงเปิดช่องควรเร่งผลิต EP 09–14 ตุนไว้ให้ทันก่อน Wave 1 หมด)
- **การอัปเดตสถานะ:** เมื่อแต่ละตอนผ่าน `reel.py finish` ให้เปลี่ยนสถานะในตารางนี้จาก `Planned` → `Ready (TH)` → `Ready (TH + EN)` → `Published` และติ๊กหัวข้อใน [CHANNEL.md](./CHANNEL.md) ควบคู่กัน
