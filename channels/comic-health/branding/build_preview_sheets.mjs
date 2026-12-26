import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('G:/Reel/shared/node_modules/playwright');

const BRAND_DIR = 'G:/Reel/channels/comic-health/branding';
const OPT_DIR = path.join(BRAND_DIR, 'options');
const FONTS_DIR = 'G:/Reel/shared/fonts';

function imgDataUri(p) {
  const b = fs.readFileSync(p);
  return `data:image/png;base64,${b.toString('base64')}`;
}

function fontDataUri(p) {
  const b = fs.readFileSync(p);
  return `data:font/ttf;base64,${b.toString('base64')}`;
}

const commonFontsCss = `
  @font-face {
    font-family: 'KanitBold';
    src: url('${fontDataUri(path.join(FONTS_DIR, 'Kanit-Bold.ttf'))}') format('truetype');
    font-weight: 700;
  }
  @font-face {
    font-family: 'KanitSemi';
    src: url('${fontDataUri(path.join(FONTS_DIR, 'Kanit-SemiBold.ttf'))}') format('truetype');
    font-weight: 600;
  }
  @font-face {
    font-family: 'PromptReg';
    src: url('${fontDataUri(path.join(FONTS_DIR, 'Prompt-Regular.ttf'))}') format('truetype');
    font-weight: 400;
  }
  @font-face {
    font-family: 'PromptSemi';
    src: url('${fontDataUri(path.join(FONTS_DIR, 'Prompt-SemiBold.ttf'))}') format('truetype');
    font-weight: 600;
  }
`;

const logos = [
  {
    key: 'A',
    title: 'Option A: คุณหมอ + อวัยวะ',
    subtitle: 'ครบ DNA ช่อง — หมอน่าเชื่อถือ + กระเพาะสายฮา',
    file: 'logo_a_duo.png',
    bestFor: 'เหมาะกับ: อวัยวะมีเรื่อง / คลินิกการ์ตูน',
    bgTone: '#C4D7C5',
  },
  {
    key: 'B',
    title: 'Option B: มาสคอตคุณหมอ',
    subtitle: 'เด่นชัดสุดบนจอเล็ก 44px — สร้างภาพจำสายผู้เชี่ยวชาญ',
    file: 'logo_b_doctor.png',
    bestFor: 'เหมาะกับ: หมอการ์ตูน 1 นาที / ด็อกเตอร์ตูน',
    bgTone: '#FFE066',
  },
  {
    key: 'C',
    title: 'Option C: แก๊งอวัยวะ',
    subtitle: 'สมอง + ตับ + กระเพาะ — สนุก ขี้เล่น สื่อถึง 8 รูปแบบ',
    file: 'logo_c_organs.png',
    bestFor: 'เหมาะกับ: สภาอวัยวะ / ข้างในว่าไง?',
    bgTone: '#C4D7C5',
  },
  {
    key: 'D',
    title: 'Option D: หัวใจ + แคปซูล',
    subtitle: 'มินิมอล ไอคอนคม ตัดพื้นดีทั้ง Light & Dark Mode',
    file: 'logo_d_capsule_heart.png',
    bestFor: 'เหมาะกับ: บอดี้คอมิก / รู้ทันร่างกาย',
    bgTone: '#E9CF97',
  },
];

const logoHtml = `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8" />
<style>
  ${commonFontsCss}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1720px;
    background: #EFE9DD;
    color: #1F1C1A;
    font-family: 'PromptReg', sans-serif;
    padding: 36px 38px 40px;
  }
  .header {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    margin-bottom: 26px;
    padding-bottom: 16px;
    border-bottom: 3px solid #1F1C1A;
  }
  .header h1 {
    font-family: 'KanitBold', sans-serif;
    font-size: 40px;
    line-height: 1.15;
    letter-spacing: -0.3px;
  }
  .header p {
    font-size: 18px;
    color: #4E4842;
    margin-top: 6px;
  }
  .badge {
    background: #FFE066;
    border: 3px solid #1F1C1A;
    border-radius: 999px;
    padding: 8px 20px;
    font-family: 'KanitSemi', sans-serif;
    font-size: 18px;
    box-shadow: 0 4px 0 #1F1C1A;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 24px;
  }
  .card {
    background: #FFFDF8;
    border: 3px solid #1F1C1A;
    border-radius: 22px;
    padding: 20px 18px 22px;
    box-shadow: 0 6px 0 #1F1C1A;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .opt-pill {
    background: #1F1C1A;
    color: #FFE066;
    font-family: 'KanitBold', sans-serif;
    font-size: 18px;
    padding: 4px 16px;
    border-radius: 999px;
    margin-bottom: 8px;
  }
  .card-title {
    font-family: 'KanitBold', sans-serif;
    font-size: 24px;
    text-align: center;
    line-height: 1.25;
  }
  .card-sub {
    font-size: 14px;
    color: #5C554E;
    text-align: center;
    min-height: 40px;
    margin-top: 4px;
    line-height: 1.38;
  }
  .square-wrap {
    margin-top: 14px;
    width: 310px;
    height: 310px;
    border-radius: 16px;
    overflow: hidden;
    border: 2.5px solid #1F1C1A;
    background: #F5EFE4;
  }
  .square-wrap img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .section-lbl {
    font-family: 'PromptSemi', sans-serif;
    font-size: 13px;
    color: #6B635B;
    margin-top: 14px;
    margin-bottom: 8px;
  }
  .circle-main {
    width: 228px;
    height: 228px;
    border-radius: 50%;
    overflow: hidden;
    border: 3px solid #1F1C1A;
    box-shadow: 0 4px 12px rgba(31,28,26,0.14);
    background: #F5EFE4;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .circle-main img {
    width: 122%;
    height: 122%;
    object-fit: cover;
    display: block;
    flex-shrink: 0;
  }
  .feed-row {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-top: 14px;
  }
  .feed-box {
    border-radius: 14px;
    padding: 12px 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    border: 2px solid #D5CFC4;
  }
  .feed-light { background: #FFFFFF; color: #1F1C1A; }
  .feed-dark  { background: #0F0F0F; color: #F2F2F2; border-color: #2E2E2E; }
  .feed-label {
    font-size: 11px;
    font-family: 'PromptSemi', sans-serif;
    opacity: 0.78;
  }
  .avatars-inline {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .av72, .av44 {
    border-radius: 50%;
    overflow: hidden;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .av72 { width: 72px; height: 72px; }
  .av44 { width: 44px; height: 44px; }
  .av72 img, .av44 img {
    width: 122%;
    height: 122%;
    object-fit: cover;
    display: block;
    flex-shrink: 0;
  }
  .best-for {
    margin-top: 12px;
    width: 100%;
    background: #F5EFE4;
    border: 2px dashed #8F877D;
    border-radius: 10px;
    padding: 7px 10px;
    font-size: 13px;
    font-family: 'PromptSemi', sans-serif;
    text-align: center;
    color: #2E2A26;
  }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>เปรียบเทียบโลโก้ช่อง (Option A–D) • comic-health</h1>
      <p>สไตล์ 2B TED-Ed / Indie Comedy Ink — ตรวจทั้งกรอบสี่เหลี่ยม, ครอปวงกลมโปรไฟล์ และขนาดจริงบนมือถือ (72px / 44px) ทั้ง Light &amp; Dark Mode</p>
    </div>
    <div class="badge">เลือก 1 แบบ เพื่อนำไปทำ 800×800 &amp; Watermark 150×150</div>
  </div>
  <div class="grid">
    ${logos.map(l => {
      const src = imgDataUri(path.join(OPT_DIR, l.file));
      return `
      <div class="card">
        <div class="opt-pill">OPTION ${l.key}</div>
        <div class="card-title">${l.title}</div>
        <div class="card-sub">${l.subtitle}</div>
        <div class="square-wrap"><img src="${src}" /></div>
        <div class="section-lbl">ครอปวงกลมโปรไฟล์ (YouTube / FB / TikTok)</div>
        <div class="circle-main"><img src="${src}" /></div>
        <div class="feed-row">
          <div class="feed-box feed-light">
            <div class="feed-label">Light Mode (72 / 44px)</div>
            <div class="avatars-inline">
              <div class="av72"><img src="${src}" /></div>
              <div class="av44"><img src="${src}" /></div>
            </div>
          </div>
          <div class="feed-box feed-dark">
            <div class="feed-label">Dark Mode (72 / 44px)</div>
            <div class="avatars-inline">
              <div class="av72"><img src="${src}" /></div>
              <div class="av44"><img src="${src}" /></div>
            </div>
          </div>
        </div>
        <div class="best-for">${l.bestFor}</div>
      </div>`;
    }).join('')}
  </div>
</body>
</html>`;

const banners = [
  {
    key: '1',
    title: 'Banner 1: คุณหมอ + แก๊งอวัยวะ (Showcase)',
    subtitle: 'ฝั่งซ้ายคุณหมอต้อนรับ · ฝั่งขวาแก๊งกระเพาะ-สมอง-ตับ-แคปซูล · กลางโล่งวางชื่อช่องชัดสุด',
    file: 'banner_1_showcase.png',
  },
  {
    key: '2',
    title: 'Banner 2: รวม 8 รูปแบบคอนเทนต์ (Format Collage)',
    subtitle: 'ศาลอวัยวะ + นักสืบไขคดี + ตับโอที 24 ชม. + กาแฟเย็น + เกม RPG — บ่งบอกความหลากหลายของช่องทันที',
    file: 'banner_2_formats.png',
  },
];

// Proportional to YouTube 2560x1440:
// Desktop strip: 2560x423 -> y = (1440-423)/2 = 508.5..931.5 => 35.31% .. 64.69%
// All-device mobile safe area: 1546x423 -> x = (2560-1546)/2 = 507..2053 => 19.80% .. 80.20%, same y
const bannerHtml = `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8" />
<style>
  ${commonFontsCss}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1700px;
    background: #EFE9DD;
    color: #1F1C1A;
    font-family: 'PromptReg', sans-serif;
    padding: 36px 46px 44px;
  }
  .header {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 24px;
    margin-bottom: 24px;
    padding-bottom: 14px;
    border-bottom: 3px solid #1F1C1A;
  }
  .header h1 {
    font-family: 'KanitBold', sans-serif;
    font-size: 34px;
    line-height: 1.15;
    white-space: nowrap;
  }
  .header p {
    font-size: 16px;
    color: #4E4842;
    margin-top: 6px;
  }
  .legend {
    display: flex;
    gap: 16px;
    align-items: center;
    font-size: 14px;
    font-family: 'PromptSemi', sans-serif;
    flex-shrink: 0;
    white-space: nowrap;
  }
  .lg-item { display: flex; align-items: center; gap: 7px; white-space: nowrap; }
  .lg-desktop { width: 22px; height: 14px; border: 2.5px dashed #2E6F9E; border-radius: 3px; flex-shrink: 0; }
  .lg-mobile  { width: 22px; height: 14px; border: 2.5px dashed #E85D4A; border-radius: 3px; background: rgba(232,93,74,0.10); flex-shrink: 0; }
  .banner-card {
    background: #FFFDF8;
    border: 3px solid #1F1C1A;
    border-radius: 22px;
    padding: 20px 24px 24px;
    box-shadow: 0 6px 0 #1F1C1A;
    margin-bottom: 28px;
  }
  .banner-card:last-child { margin-bottom: 0; }
  .bc-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }
  .bc-title {
    font-family: 'KanitBold', sans-serif;
    font-size: 26px;
  }
  .bc-sub {
    font-size: 15px;
    color: #5C554E;
    margin-top: 2px;
  }
  .bc-note {
    background: #E9CF97;
    border: 2.5px solid #1F1C1A;
    border-radius: 999px;
    padding: 5px 16px;
    font-family: 'PromptSemi', sans-serif;
    font-size: 14px;
  }
  .stage {
    position: relative;
    width: 1560px;
    height: 877.5px;
    border-radius: 12px;
    overflow: hidden;
    border: 2.5px solid #1F1C1A;
    background: #F5EFE4;
  }
  .stage img.bg {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .dim-top, .dim-bottom {
    position: absolute;
    left: 0; right: 0;
    background: rgba(31, 28, 26, 0.24);
    pointer-events: none;
  }
  .dim-top { top: 0; height: 35.31%; }
  .dim-bottom { bottom: 0; height: 35.31%; }
  .desktop-guide {
    position: absolute;
    left: 0; right: 0;
    top: 35.31%; height: 29.38%;
    border-top: 3px dashed #2E6F9E;
    border-bottom: 3px dashed #2E6F9E;
    pointer-events: none;
  }
  .mobile-guide {
    position: absolute;
    left: 19.80%; width: 60.40%;
    top: 35.31%; height: 29.38%;
    border: 3.5px dashed #E85D4A;
    background: rgba(255, 253, 248, 0.08);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
  }
  .zone-tag {
    position: absolute;
    font-family: 'PromptSemi', sans-serif;
    font-size: 14px;
    padding: 3px 10px;
    border-radius: 6px;
    color: #fff;
  }
  .zt-desktop {
    left: 14px; top: calc(35.31% - 34px);
    background: #2E6F9E;
  }
  .zt-mobile {
    left: 19.80%; top: calc(35.31% + 8px);
    transform: translateX(8px);
    background: #E85D4A;
  }
  .sample-pill {
    background: #FFE066;
    border: 3px solid #1F1C1A;
    border-radius: 999px;
    padding: 4px 18px;
    font-family: 'KanitBold', sans-serif;
    font-size: 18px;
    color: #1F1C1A;
    margin-top: 12px;
    margin-bottom: 4px;
    box-shadow: 0 3px 0 #1F1C1A;
  }
  .sample-title {
    font-family: 'KanitBold', sans-serif;
    font-size: 76px;
    line-height: 1.06;
    color: #1F1C1A;
    text-shadow: 0 4px 0 rgba(255, 224, 102, 0.95);
    letter-spacing: 0.5px;
  }
  .sample-sub {
    margin-top: 6px;
    font-family: 'PromptSemi', sans-serif;
    font-size: 22px;
    color: #3D3832;
    background: rgba(245, 239, 228, 0.92);
    padding: 4px 16px;
    border-radius: 10px;
    border: 2px solid rgba(31, 28, 26, 0.16);
  }
  .sample-caption {
    margin-top: 6px;
    font-size: 13px;
    color: #6E665E;
    font-family: 'PromptSemi', sans-serif;
  }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>เปรียบเทียบแบนเนอร์ / คัฟเวอร์ช่อง (Banner 1–2) • ตรวจ Safe Zone 2560×1440</h1>
      <p>พื้นที่มืดด้านบน-ล่างมองเห็นเฉพาะ TV · แถบกลางคือ Desktop · กรอบแดงคือพื้นที่ปลอดภัยทุกอุปกรณ์ (มือถือ / แท็บเล็ต / เดสก์ท็อป)</p>
    </div>
    <div class="legend">
      <div class="lg-item"><span class="lg-desktop"></span>Desktop (2560×423)</div>
      <div class="lg-item"><span class="lg-mobile"></span>Mobile Safe (1546×423)</div>
    </div>
  </div>
  ${banners.map(b => `
    <div class="banner-card">
      <div class="bc-top">
        <div>
          <div class="bc-title">${b.title}</div>
          <div class="bc-sub">${b.subtitle}</div>
        </div>
        <div class="bc-note">ตัวอย่างวางชื่อช่อง — ปรับเป็นชื่อที่เลือกได้ทันที</div>
      </div>
      <div class="stage">
        <img class="bg" src="${imgDataUri(path.join(OPT_DIR, b.file))}" />
        <div class="dim-top"></div>
        <div class="dim-bottom"></div>
        <div class="desktop-guide"></div>
        <div class="zone-tag zt-desktop">แถบ Desktop (2560×423)</div>
        <div class="mobile-guide">
          <div class="sample-pill">สุขภาพสายฮา • 8 รูปแบบไม่ซ้ำ!</div>
          <div class="sample-title">อวัยวะมีเรื่อง</div>
          <div class="sample-sub">การ์ตูนสุขภาพ 1 นาที • ดูสนุก เข้าใจร่างกาย</div>
          <div class="sample-caption">(ตัวอย่างข้อความ — เปลี่ยนตามชื่อช่องที่เลือก)</div>
        </div>
        <div class="zone-tag zt-mobile">Safe Area ทุกอุปกรณ์ (1546×423)</div>
      </div>
    </div>
  `).join('')}
</body>
</html>`;

async function run() {
  const browser = await chromium.launch({ headless: true });
  try {
    const page1 = await browser.newPage({ viewport: { width: 1720, height: 960 }, deviceScaleFactor: 1 });
    await page1.setContent(logoHtml, { waitUntil: 'networkidle' });
    await page1.evaluate(() => document.fonts.ready);
    await page1.waitForTimeout(200);
    await page1.screenshot({ path: path.join(BRAND_DIR, 'logo_comparison_sheet.jpg'), type: 'jpeg', quality: 92, fullPage: true });
    console.log('saved ->', path.join(BRAND_DIR, 'logo_comparison_sheet.jpg'));
    await page1.close();

    const page2 = await browser.newPage({ viewport: { width: 1700, height: 1200 }, deviceScaleFactor: 1 });
    await page2.setContent(bannerHtml, { waitUntil: 'networkidle' });
    await page2.evaluate(() => document.fonts.ready);
    await page2.waitForTimeout(200);
    await page2.screenshot({ path: path.join(BRAND_DIR, 'banner_preview_sheet.jpg'), type: 'jpeg', quality: 92, fullPage: true });
    console.log('saved ->', path.join(BRAND_DIR, 'banner_preview_sheet.jpg'));
    await page2.close();
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
