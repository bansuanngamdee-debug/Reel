# G:\Reel — Unified Multi-Style 9:16 Video Production Workspace

ระบบผลิตคลิปแนวตั้ง 1080x1920 30 fps (5 สไตล์) ที่แชร์ส่วนกลางร่วมกันบน Windows โดยใช้ **Google Gemini 3.8 TTS** + **`faster-whisper`** แทน ElevenLabs ทั้งหมด

## โครงสร้างโฟลเดอร์

```text
G:\Reel\
├── Compressed\              # ไฟล์ zip ต้นฉบับ (เก็บเป็น backup ไม่ได้แก้ไข)
├── .env.example             # คัดลอกเป็น .env แล้วใส่ GEMINI_API_KEY
├── shared\
│   ├── node_modules\        # Playwright (ชุดเดียว ใช้ร่วมกันทั้ง 5 สไตล์)
│   ├── vendor\three\        # Three.js r169 ชุดเดียว (รวม gltf/draco/meshopt/rgbe)
│   ├── fonts\               # Anuphan, Kanit, Prompt, Cinzel, Trirong
│   ├── cache\               # แคช Whisper & Natural Earth (อยู่บนไดรฟ์ G ไม่เปลือง C:)
│   ├── PIPELINE.md          # คู่มือ CLI กลาง + Gemini 3.8 TTS + -14 LUFS
│   └── tools\
│       ├── reel.py          # CLI กลางสำหรับรันทุกขั้นตอนบน Windows
│       ├── gemini_tts.py    # Google Gemini 3.8 TTS (single + per-line)
│       └── asr_faster.py    # faster-whisper ASR & alignment
├── styles\
│   ├── xray-body\           # ร่างกายกระจกกรมท่า X-ray 3D + โมเดลอวัยวะจริง (.glb)
│   ├── geo-chibi-map\       # แผนที่ภูมิศาสตร์ + Chibi กระดาษ + พร็อพ 3D toon
│   ├── iso-scale-zoom\      # 3D Isometric Toon ขอบดำ ซูมทะลุสเกล
│   ├── whatif-flat\         # 2D/2.5D การ์ตูนเล่าเรื่องสมมติ + Puppet Rig v3 + UI 6 สกิน + QA 9 ตัว
│   └── comic-toon\          # 2D การ์ตูน/อวัยวะพูดได้ (Hybrid AI RGBA Cutout + Code Face Rig & Physics + Multi-Voice TTS)
├── channels\                # ชั้น 20% Channel Workspaces (แยกตาม Niche/ช่อง ไม่ปนกัน)
│   └── comic-health\        # ช่องสุขภาพ (channel.json, CHANNEL.md, channel.js, assets/, episodes/)
│       └── episodes\
│           ├── ep01-painkiller-gps\
│           └── ep02-acid-reflux\
├── exports\                 # ไฟล์พร้อมอัปโหลดเท่านั้น (Sync ขึ้น Cloud Drive ได้ทันที ไม่มีไฟล์ขยะ/preview/cache)
│   └── comic-health\
│       ├── ep01-painkiller-gps\
│       └── ep02-acid-reflux\
└── episodes\                # ตอนตัวอย่าง/Sandbox เดิม (ep01..ep04, example-*, poc-ear-freeze)
```

## การตั้งค่า API Key (Google Gemini 3.8 TTS)

1. คัดลอก `.env.example` เป็น `.env` ที่ `G:\Reel\.env`
2. ใส่ค่า:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
   (หรือตั้ง environment variable `GEMINI_API_KEY` ใน Windows ก็ได้)

## คำสั่งหลัก (`reel.py`)

```powershell
# ดูรายชื่อช่องทั้งหมด / สร้างช่องใหม่
python G:\Reel\shared\tools\reel.py channel list
python G:\Reel\shared\tools\reel.py channel new comic-pet comic-toon "การ์ตูนสัตว์เลี้ยง"

# สร้างตอนใหม่ (ใส่ --channel เพื่อจัดเข้าช่องอัตโนมัติ)
python G:\Reel\shared\tools\reel.py new comic-toon ep03-coffee-empty "ทำไมดื่มกาแฟตอนท้องว่างถึงใจสั่น" --channel comic-health

# แปลงเสียงพากย์ด้วย Gemini 3.8 TTS (เพิ่ม --dry-run เพื่อตรวจค่าก่อนเรียก API)
python G:\Reel\shared\tools\reel.py tts G:\Reel\channels\comic-health\episodes\ep03-coffee-empty

# เตรียม timeline / captions
python G:\Reel\shared\tools\reel.py prep G:\Reel\channels\comic-health\episodes\ep03-coffee-empty

# เรนเดอร์ภาพนิ่งตรวจสอบ (contact sheet)
python G:\Reel\shared\tools\reel.py stills G:\Reel\channels\comic-health\episodes\ep03-coffee-empty 1 8 20

# เรนเดอร์วิดีโอเต็ม (แบบ chunk 90 เฟรม resume ได้)
python G:\Reel\shared\tools\reel.py render G:\Reel\channels\comic-health\episodes\ep03-coffee-empty --workers 3

# สังเคราะห์เสียง SFX + BGM และมิกซ์
python G:\Reel\shared\tools\reel.py audio G:\Reel\channels\comic-health\episodes\ep03-coffee-empty

# รวมไฟล์ส่งมอบ (-14 LUFS, preview, ปก, review sheet) + auto-export ไป G:\Reel\exports\<channel>\
python G:\Reel\shared\tools\reel.py finish G:\Reel\channels\comic-health\episodes\ep03-coffee-empty "ทำไมดื่มกาแฟตอนท้องว่างถึงใจสั่น" v1

# Export ไฟล์พร้อมลง (เฉพาะ MP4 มีเพลง/ไม่มีเพลง + ปก) ไป exports/ หรือล้าง cache เรนเดอร์ out/
python G:\Reel\shared\tools\reel.py export G:\Reel\channels\comic-health\episodes\ep03-coffee-empty
python G:\Reel\shared\tools\reel.py clean G:\Reel\channels\comic-health\episodes\ep03-coffee-empty --dry-run
```

ดูรายละเอียดเพิ่มเติมใน [shared/PIPELINE.md](shared/PIPELINE.md)
