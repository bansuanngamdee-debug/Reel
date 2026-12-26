# แผนคอนเทนต์คู่ขนาน 30 วันแรก (`CONTENT_PLAN.md`) — Pet Science & Animal POV

- **ช่องหลัก (TH):** `comic-pet` — *การ์ตูนภาษาน้อง* (`G:\Reel\channels\comic-pet\`)
- **ช่องคู่ขนาน (EN):** `comic-pet-en` — *Comic Pet Lab* (`G:\Reel\channels\comic-pet-en\`)
- **ความถี่เป้าหมาย:** วันละ **1 คลิป** (30 วัน = 30 ตอน · `6 รูปแบบ × 5 รอบเต็ม`)
- **ข้อได้เปรียบ TH/EN:** ตัวละครสัตว์ + ไดอะแกรมกายวิภาคสัตว์ใน `/style-assets/pets/` ใช้ซ้ำข้าม 2 ช่องได้ **85–90%** เปลี่ยนเฉพาะสคริปต์/มุก เสียง TTS ชื่อตัวละคร UI พาเลตต์ และ BGM ประจำช่อง

---

## 1. ตารางสลับ 6 รูปแบบ (Format Rotation: `6 × 5 = 30 ตอน` · Group B Full-Frame Clean Cartoon)

> **มาตรฐานภาพบังคับ (TH & EN):** ใช้ **Group B Full-Frame Clean Cartoon** (เทียบ `comic-health` EP 10 `v4`) — **งด** กล่อง Hook Banner ทับหัวตอนเปิด, **งด** การ์ดสรุป/Verdict/Timecard กล่องใหญ่, **งด** ข้อความซ้ำซับล่าง ใช้เฉพาะภาพเต็มเฟรม + ไอคอน/แสตมป์ `<= 0.5 วินาที` (`drawCornerBadge`, `drawCleanSplitDivider`, `drawGlanceStamp`) เท่านั้น

| รหัส | Format Constant | สไตล์ภาพ & การเล่าเรื่อง (คลีนเต็มเฟรม) | วันในรอบ 30 วัน | จำนวน |
|---|---|---|---|---|
| **A** | `PET_POV_DRAMA` | หมา/แมวคุยหรือนินทาทาสเต็มเฟรม → เฉลย Bio Fact ด้วยภาพ/ไอคอน ≤ 0.5 วิ → หักมุม | Day 2, 7, 13, 19, 25 | 5 |
| **B** | `SPLIT_VISION` | แบ่งจอบน–ล่างคลีน ๆ (`VS` + ไอคอนกลมตา/อุ้งเท้า) เทียบ **"สายตาคน" vs "สายตาสัตว์"** | Day 1, 8, 14, 20, 26 | 5 |
| **C** | `PET_COURT` | ศาลสัตว์เลี้ยงเต็มเฟรม ฟ้องพฤติกรรมสุดป่วนของทาส + แสตมป์ค้อนศาล | Day 4, 9, 15, 21, 27 | 5 |
| **D** | `MYTH_BUSTER` | คำถามชวนเถียง + นับ `3-2-1` → แสตมป์ลอย `✗`/`NO!` + ภาพเฉลยเต็มเฟรม | Day 3, 10, 16, 22, 28 | 5 |
| **E** | `PET_24H_POV` | 24 ชม. ในหัวหมา/แมวตอนทาสไม่อยู่บ้านหรือหลับ (ใช้นาฬิกาในฉาก + Loop) | Day 5, 11, 17, 23, 29 | 5 |
| **F** | `DANGER_ALERT` | นับเวลา/เกจสีล้วน (`เขียว→เหลือง→แดง`) + สาธิตป้องกันเต็มเฟรม 1–3 ข้อ (สลับโทน A/B) | Day 6, 12, 18, 24, 30 | 5 |

**กฎเหล็กการจัดคิว:** ห้ามฟอร์แมตซ้ำติดกัน · สลับหัวข้อ **หมา / แมว / ทั้งคู่** ต่อเนื่องไม่กระจุก · ตอนสายเตือนภัย (`F`) สลับ **โทน A (ฉุกเฉินเฉียบพลัน)** กับ **โทน B (พฤติกรรมเสี่ยงใกล้ตัว)** เสมอ

---

## 2. คิวลงคลิปประจำวันครบ 30 ตอน (EP 01–30)

### Wave 1: Launch Wave (Day 1–6 — เปิดตัวแรงด้วย 3 ตอนประเดิม + ไวรัลคอมเมนต์)

| Day | EP | Slug | Format | สัตว์ | หัวข้อ (TH) | คู่ขนาน (EN) | สถานะ |
|---|---|---|---|---|---|---|---|
| **Day 1** | 01 | `ep01-pet-color-vision` | `B` `SPLIT_VISION` | Dog + Cat | หมาแมวเห็นสีอะไร? ทำไมของเล่นสีแดงที่เราซื้อให้มันถึงไม่ยอมเล่น | What Colors Do Dogs & Cats See? Why They Ignore Your Red Toy! | **TH Finished v2 Clean (`57.23s`, `-14.0 LUFS`) · EN Starter Ready** |
| **Day 2** | 02 | `ep02-dog-head-tilt` | `A` `PET_POV_DRAMA` | Dog | ทำไมหมาชอบเอียงคอเวลาเราพูดด้วย? (ความลับของหูและจมูกยาว) | Why Do Dogs Tilt Their Heads When You Talk? | Planned |
| **Day 3** | 03 | `ep03-cat-kneading-belly` | `D` `MYTH_BUSTER` | Cat | ทำไมแมวถึงชอบ "นวด" พุงเราเหมือนนวดแป้ง? | Why Do Cats Knead Your Belly Like Dough? | Planned |
| **Day 4** | 04 | `ep04-cat-butt-in-face` | `C` `PET_COURT` | Cat | ทำไมแมวชอบเอาก้นมาจ่อหน้าเราตอนนอน? | Why Does Your Cat Shove Its Butt in Your Face? | Planned |
| **Day 5** | 05 | `ep05-cat-3am-zoomies` | `E` `PET_24H_POV` | Cat | ตี 3 แล้ววิ่งทำไม?! 24 ชม. ในหัวแมวสายซูมมี่ | 24 Hours Inside a Cat's Brain: Why 3 AM Zoomies Happen! | Planned |
| **Day 6** | 06 | `ep06-chocolate-toxic-dog` | `F` `DANGER_ALERT` *(A)* | Dog | หมาเผลอกินช็อกโกแลต! นับถอยหลังสารพิษ + 3 ขั้นตอนช่วยชีวิต | Dog Ate Chocolate! Toxicity Countdown & Save Point | Planned |

### Wave 2: Senses & Weird Habits (Day 7–18)

| Day | EP | Slug | Format | สัตว์ | หัวข้อ (TH) | คู่ขนาน (EN) | สถานะ |
|---|---|---|---|---|---|---|---|
| **Day 7** | 07 | `ep07-dog-spin-before-sleep` | `A` `PET_POV_DRAMA` | Dog | ทำไมหมาต้องเดินหมุนตัว 3 รอบ ก่อนทิ้งตัวลงนอน? | Why Do Dogs Spin in Circles Before Lying Down? | Planned |
| **Day 8** | 08 | `ep08-dog-hearing-range` | `B` `SPLIT_VISION` | Dog | หูเรา VS หูหมา! เสียงเปิดถุงขนมและพลุดังแค่ไหนในโลกของมัน? | Human Ears vs Dog Ears: How Loud Are Fireworks Really? | Planned |
| **Day 9** | 09 | `ep09-cat-closed-doors-court` | `C` `PET_COURT` | Cat | แมวฟ้องทาสข้อหา "ปิดประตูห้องน้ำ"! ทำไมแมวเกลียดประตูที่ปิดสนิท? | Cats Sue Humans for Closing the Bathroom Door! | Planned |
| **Day 10** | 10 | `ep10-cat-milk-myth` | `D` `MYTH_BUSTER` | Cat | จริงหรือมั่ว! การ์ตูนหลอกเรามาตลอด — แมวโตกินนมวัวได้จริงไหม? | Myth Busted: Should Cats Actually Drink Cow's Milk? | Planned |
| **Day 11** | 11 | `ep11-dog-home-alone-24h` | `E` `PET_24H_POV` | Dog | 24 ชม. ในหัวหมาตอนทาสออกไปทำงาน! ทำไมแค่ 10 นาทีเหมือนรอเป็นปี? | 24 Hours Home Alone: What Your Dog Actually Does All Day | Planned |
| **Day 12** | 12 | `ep12-lilies-toxic-cats` | `F` `DANGER_ALERT` *(B)* | Cat | ดอกลิลลี่ในแจกัน! แค่เลียละอองเกสร ทำไมไตแมวพังได้ใน 48 ชม.? | Household Lilies & Cats: Why Even Pollen Is Deadly | Planned |
| **Day 13** | 13 | `ep13-cat-purring-healing` | `A` `PET_POV_DRAMA` | Cat | เสียงกรน "ครืด ๆ" ของแมว ไม่ได้แปลว่ามีความสุขอย่างเดียว! (คลื่นซ่อมกระดูก 25–150 Hz) | Why Do Cats Purr Even When Stressed? The Healing Frequency | Planned |
| **Day 14** | 14 | `ep14-cat-night-vision` | `B` `SPLIT_VISION` | Cat | มืดสนิทแค่ไหนแมวก็เห็น! เทียบตาคน VS ตาแมวตอนตี 2 | Pitch Black Room: Human Eyes vs Cat Night Vision | Planned |
| **Day 15** | 15 | `ep15-cat-knock-off-table` | `C` `PET_COURT` | Cat | ศาลตัดสินคดีแมวปัดแก้วน้ำตกโต๊ะ! เจตนาแกล้งหรือสัญชาตญาณ? | On Trial: Why Cats Stare at You & Knock Things Off Tables | Planned |
| **Day 16** | 16 | `ep16-dog-age-7-years-myth` | `D` `MYTH_BUSTER` | Dog | หมา 1 ปี = คน 7 ปี จริงเหรอ? สูตรคำนวณอายุจริงที่เจ้าของต้องรู้! | Myth Busted: 1 Dog Year Is NOT 7 Human Years! | Planned |
| **Day 17** | 17 | `ep17-cat-sleep-16h-pov` | `E` `PET_24H_POV` | Cat | ทำไมแมวนอนวันละ 16 ชม. แต่พอทาสจับถุงขนมกลับตื่นใน 0.1 วิ? | 24 Hours as a Cat: 16 Hours of Naps & Instant Snack Radar | Planned |
| **Day 18** | 18 | `ep18-grapes-raisins-danger` | `F` `DANGER_ALERT` *(A)* | Dog | ห้ามให้หมาหลุดกิน "องุ่น/ลูกเกด" เด็ดขาด! แค่ไม่กี่ลูกไตวายเฉียบพลัน | Dogs & Grapes: Why One Handful Is an Emergency | Planned |

### Wave 3: Deep Bio & High-Share Favorites (Day 19–30)

| Day | EP | Slug | Format | สัตว์ | หัวข้อ (TH) | คู่ขนาน (EN) | สถานะ |
|---|---|---|---|---|---|---|---|
| **Day 19** | 19 | `ep19-why-dogs-sniff-butts` | `A` `PET_POV_DRAMA` | Dog | ทำไมหมาทักทายกันด้วยการ "ดมก้น"? (ต่อมกลิ่น = บัตรประชาชน!) | Why Do Dogs Sniff Each Other's Butts to Say Hi? | Planned |
| **Day 20** | 20 | `ep20-dog-smell-world` | `B` `SPLIT_VISION` | Dog | โลกผ่านจมูกหมา VS จมูกคน! หมาดมกลิ่น "เวลา" ได้จริงไหม? | Human Nose vs Dog Nose: Can Dogs Literally Smell Time? | Planned |
| **Day 21** | 21 | `ep21-dog-vacuum-enemy` | `C` `PET_COURT` | Dog | หมาฟ้องเครื่องดูดฝุ่นข้อหาฆาตกรรมหู! ทำไมน้องเกลียดเสียงนี้เข้าไส้? | Dogs vs Vacuum Cleaners: The Ultimate Courtroom Battle | Planned |
| **Day 22** | 22 | `ep22-tail-wag-myth` | `D` `MYTH_BUSTER` | Dog | หมา "กระดิกหาง" = อารมณ์ดีเสมอไปจริงไหม? ระวังสัญญาณเตือนผิด! | Myth Busted: A Wagging Tail Doesn't Always Mean Happy | Planned |
| **Day 23** | 23 | `ep23-dog-walk-pov` | `E` `PET_24H_POV` | Dog | พาหมาเดินเล่น 20 นาที = อ่านโซเชียล 500 โพสต์ของทั้งซอย! | A 20-Minute Walk Through Your Dog's Eyes (and Nose!) | Planned |
| **Day 24** | 24 | `ep24-hot-pavement-countdown` | `F` `DANGER_ALERT` *(B)* | Dog | แดดเที่ยง! พื้นปูนร้อนแค่ไหนอุ้งเท้าหมาพองใน 60 วิ? (กฎหลังมือ 5 วิ) | Hot Pavement Countdown: The 5-Second Paw Burn Test | Planned |
| **Day 25** | 25 | `ep25-cat-slow-blink` | `A` `PET_POV_DRAMA` | Cat | วิธีบอกรักแมวแบบแมวเข้าใจ: ทำไม "กะพริบตาช้า ๆ" = จุ๊บของแมว? | The Cat Slow Blink: How to Say "I Love You" in Cat | Planned |
| **Day 26** | 26 | `ep26-cat-whisker-radar` | `B` `SPLIT_VISION` | Cat | ถ้าไม่มีหนวด แมวจะเป็นยังไง? ระบบเรดาร์วัดช่องแคบระดับมิลลิเมตร! | With vs Without Whiskers: A Cat's Built-In Radar | Planned |
| **Day 27** | 27 | `ep27-cat-cucumber-prank` | `C` `PET_COURT` | Cat | ห้ามแกล้งวางแตงกวาหลังแมว! ศาลสัตว์ชี้เหตุผลที่แมวช็อกกระโดดสูง | Stop Scaring Cats With Cucumbers! The Real Science | Planned |
| **Day 28** | 28 | `ep28-dog-wet-nose-myth` | `D` `MYTH_BUSTER` | Dog | จริงหรือมั่ว! จมูกหมาแห้ง = ป่วย จมูกเปียก = แข็งแรง? | Myth Busted: Does a Dry Nose Mean Your Dog Is Sick? | Planned |
| **Day 29** | 29 | `ep29-dog-grass-eating-pov` | `E` `PET_24H_POV` | Dog | เป็นสัตว์กินเนื้อ แต่ทำไมหมาชอบแอบกิน "หญ้า"? ในหัวมันคิดอะไรอยู่? | Why Does Your Dog Randomly Eat Grass Like a Cow? | Planned |
| **Day 30** | 30 | `ep30-onion-garlic-toxic` | `F` `DANGER_ALERT` *(B)* | Dog + Cat | อาหารคนปรุงรส: หอมใหญ่/กระเทียม ทำไมทำลายเม็ดเลือดแดงหมาแมวเงียบ ๆ? | Onions & Garlic: The Silent Threat in Leftover Human Food | Planned |

---

## 3. สูตรผลิตคู่ TH → EN ที่เร็วและคุ้มที่สุด (Group B Clean Cartoon)
1. **เฟส 1 (ผลิตครั้งเดียวใช้ 2 ช่อง):** เจนชุดตัวละครสัตว์กลาง (`orange_cat`, `golden_dog`, `tuxedo_cat`, `corgi_dog`) และภาพกายวิภาคลง `G:\Reel\styles\comic-toon\assets\pets\` พร้อมคาลิเบรตพิกัด PIL ครั้งเดียว (ตัวละครเจ้าของ EN แยกเก็บใน `channels/comic-pet-en/assets/cast/` เพื่อให้โคลนไปใช้งานได้ครบในตัวเอง)
2. **เฟส 2 (ปั้น TH ให้จบเป๊ะก่อน):** ทำ EP ฝั่ง `comic-pet` (TH) แบบ **Group B Clean Cartoon** (งด Hook Banner / งดการ์ดสรุป / ไอคอนกลม `<= 0.5s` / เกตลิปซิงก์รายบรรทัด) ให้ผ่าน QA ทั้งภาพ เสียง TTS และ loop seam
3. **เฟส 3 (Port เป็น EN ทันที):** ก๊อปโครงสร้างฉาก + ภาพสัตว์กลางจาก TH มาวางใน `comic-pet-en`, เปลี่ยนเฉพาะ `dialogue.json` ภาษาอังกฤษ, ชื่อสัตว์ (`Milo`/`Barnaby`/`Cleo`/`Biscuit`), `CLEAN_EN_PET_RULES` / helper ใน `comic-pet-en/channel.js`, และใช้ `bgm.wav` ประจำช่อง EN อัตโนมัติ
4. **เป้า Buffer:** สะสมคลิปล่วงหน้าไว้ **5–7 ตอน** ก่อนเริ่มปล่อย Day 1 เพื่อลงได้สม่ำเสมอไม่หลุดคิว
