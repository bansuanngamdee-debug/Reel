// Renders cast_showcase.jpg (6 Western characters, 3x2 minimalist editorial grid)
// and pharmacy_scene_test.jpg (1080x1920 Act-3 framing verification)
// using the REAL comic-toon engine + comic-health-en channel overrides.
import path from 'path';
import fs from 'fs';
import http from 'http';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const SHARED_DIR = path.resolve('G:/Reel/shared');
const { chromium } = require(path.join(SHARED_DIR, 'node_modules', 'playwright'));
const ENGINE_DIR = path.resolve('G:/Reel/styles/comic-toon/engine');
const CHANNEL_DIR = path.resolve('G:/Reel/channels/comic-health-en');
const CHANNEL_ASSETS_DIR = path.join(CHANNEL_DIR, 'assets');
const OUT_CAST = path.join(CHANNEL_ASSETS_DIR, 'cast');
const SHARED_FONTS_DIR = path.join(SHARED_DIR, 'fonts');
const WHATIF_FONTS_DIR = path.resolve('G:/Reel/styles/whatif-flat/engine/fonts');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

const SHOWCASE_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<style>* { margin:0; padding:0; box-sizing:border-box; } body { background:#F6F2EA; }</style>
</head><body><canvas id="c" width="1860" height="1560"></canvas>
<script type="module">
import { loadFonts, loadAssets, loadJson, drawWatercolorWash, drawPaperOverlay, drawAnchoredFace } from '/engine.js';
import { EN_PALETTE, drawMinimalCard, drawMinimalPill } from '/channel/channel.js';

await loadFonts('/fonts/');
const bible = await loadJson('/channel-assets/cast/cast_bible.json');
const anchors = await loadJson('/channel-assets/cast/anchors.json');
const imgs = await loadAssets({
  doctor: '/channel-assets/cast/doctor.png',
  main_guy: '/channel-assets/cast/main_guy.png',
  main_woman: '/channel-assets/cast/main_woman.png',
  elder: '/channel-assets/cast/elder.png',
  teen: '/channel-assets/cast/teen.png',
  child: '/channel-assets/cast/child.png',
});

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
ctx.fillStyle = EN_PALETTE.SLATE;
ctx.fillRect(0, 0, cv.width, cv.height);

// Minimalist editorial header
ctx.fillStyle = EN_PALETTE.CREAM;
ctx.font = '700 44px Kanit';
ctx.textAlign = 'center';
ctx.fillText('COMIC HEALTH — ENG  |  Permanent Cast Sheet', cv.width / 2, 60);
ctx.fillStyle = '#B8C2CC';
ctx.font = '600 22px Kanit';
ctx.fillText('Style 2B Hand-Inked Gouache · Stylized Western Editorial Cast · Blank-Face PNG + Live Sclera Face Rig · Gemini 3.8 Voices', cv.width / 2, 98);

const items = [
  { id: 'doctor',     expr: 'happy',   mouth: 0.34, wash: 'rgba(200, 219, 201, 0.58)', x: 60,   y: 136, scaleH: 1.05 },
  { id: 'main_guy',   expr: 'shock',   mouth: 0.72, wash: 'rgba(174, 204, 232, 0.54)', x: 650,  y: 136, scaleH: 1.05 },
  { id: 'main_woman', expr: 'happy',   mouth: 0.0,  wash: 'rgba(233, 207, 151, 0.56)', x: 1240, y: 136, scaleH: 1.05 },
  { id: 'elder',      expr: 'smirk',   mouth: 0.0,  wash: 'rgba(194, 208, 176, 0.56)', x: 60,   y: 842, scaleH: 1.05 },
  { id: 'teen',       expr: 'worried', mouth: 0.0,  wash: 'rgba(198, 198, 228, 0.56)', x: 650,  y: 842, scaleH: 1.05 },
  { id: 'child',      expr: 'happy',   mouth: 0.32, wash: 'rgba(238, 192, 180, 0.56)', x: 1240, y: 842, scaleH: 0.94 },
];

const cardW = 560, cardH = 682, hdrH = 92;

for (const it of items) {
  const meta = bible.cast[it.id];
  const anc = anchors[it.id];
  const img = imgs[it.id];

  drawMinimalCard(ctx, it.x, it.y, cardW, cardH, 20, {
    fill: EN_PALETTE.CREAM,
    stroke: EN_PALETTE.INK,
    lw: 4,
    shadowOffset: 6,
    shadowColor: 'rgba(0,0,0,0.28)',
  });

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(it.x, it.y, cardW, cardH, 20);
  ctx.clip();

  // Clean minimalist light header strip
  ctx.fillStyle = EN_PALETTE.INK;
  ctx.fillRect(it.x, it.y, cardW, hdrH);
  ctx.fillStyle = EN_PALETTE.GOLD;
  ctx.font = '700 26px Kanit';
  ctx.textAlign = 'left';
  ctx.fillText(meta.name + '  —  ' + it.id, it.x + 22, it.y + 38);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 18px Kanit';
  ctx.fillText('Voice: ' + meta.voice + '  ·  ' + it.expr + (it.mouth > 0 ? ' (talking)' : ''), it.x + 22, it.y + 68);

  const px = it.x, py = it.y + hdrH, pw = cardW, ph = cardH - hdrH;
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();
  drawWatercolorWash(ctx, {
    bg: EN_PALETTE.PAPER,
    x: px, y: py, w: pw, h: ph,
    cx: px + pw * 0.5, cy: py + ph * (it.id === 'child' ? 0.54 : 0.48), r: pw * (it.id === 'child' ? 0.39 : 0.42),
    color: it.wash, seed: it.x + it.y,
  });

  const drawH = ph * (it.scaleH || 1.05);
  const drawW = drawH * (img.naturalWidth / img.naturalHeight);
  const dx = px + (pw - drawW) * 0.5;
  const dy = py + ph - drawH + 10;
  ctx.drawImage(img, dx, dy, drawW, drawH);

  drawAnchoredFace(ctx, { x: dx, y: dy, w: drawW, h: drawH }, anc, {
    expr: it.expr,
    mouth: it.mouth,
    t: 0.5,
    seed: it.x,
  });

  drawPaperOverlay(ctx, { x: px, y: py, w: pw, h: ph, alpha: 0.20, seed: 42 });
  ctx.restore();

  // Crisp role pill bottom-right inside card
  drawMinimalPill(ctx, it.x + cardW - 110, it.y + cardH - 36, it.id === 'doctor' ? 'HOST' : meta.voice.toUpperCase(), {
    h: 38,
    padX: 20,
    fill: it.id === 'doctor' ? EN_PALETTE.EMERALD : EN_PALETTE.CREAM,
    textColor: it.id === 'doctor' ? EN_PALETTE.CREAM : EN_PALETTE.INK,
    lw: 3,
    font: '700 18px Kanit',
    shadowOffset: 3,
  });

  ctx.restore();

  // Crisp outer ink frame on top
  ctx.strokeStyle = EN_PALETTE.INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(it.x, it.y, cardW, cardH, 20);
  ctx.stroke();
}

window.__DONE = true;
</script></body></html>`;

const PHARMACY_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<style>* { margin:0; padding:0; box-sizing:border-box; } body { background:#F6F2EA; }</style>
</head><body><canvas id="c" width="1080" height="1920"></canvas>
<script type="module">
import { W, H, loadFonts, loadAssets, loadJson, drawBgCover, drawSprite, drawPaperOverlay, drawAnchoredFace, drawPopCaption } from '/engine.js';
import { EN_PALETTE } from '/channel/channel.js';

await loadFonts('/fonts/');
const anchors = await loadJson('/channel-assets/cast/anchors.json');
const imgs = await loadAssets({
  bg: '/channel-assets/pharmacy_counter.png',
  fg: '/channel-assets/pharmacy_counter_fg.png',
  doctor: '/channel-assets/cast/doctor.png',
  main_guy: '/channel-assets/cast/main_guy.png',
});

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

ctx.fillStyle = EN_PALETTE.PAPER;
ctx.fillRect(0, 0, W, H);
drawBgCover(ctx, imgs.bg, { scale: 1.0 });

const docH = 1000;
const docW = docH * (imgs.doctor.naturalWidth / imgs.doctor.naturalHeight);
const docRect = { x: -115, y: 535, w: docW, h: docH };
drawSprite(ctx, imgs.doctor, docRect.x, docRect.y, docRect.w, docRect.h, { pivotX: 0, pivotY: 0 });

const guyH = 1000;
const guyW = guyH * (imgs.main_guy.naturalWidth / imgs.main_guy.naturalHeight);
const guyRect = { x: 455, y: 580, w: guyW, h: guyH };
drawSprite(ctx, imgs.main_guy, guyRect.x + guyRect.w * 0.5, guyRect.y + guyRect.h * 0.5, guyRect.w, guyRect.h, {
  flipX: true,
});

const docEye = [docRect.x + anchors.doctor.eyeMidU * docRect.w, docRect.y + anchors.doctor.eyeMidV * docRect.h];
const guyEye = [guyRect.x + (1 - anchors.main_guy.eyeMidU) * guyRect.w, guyRect.y + anchors.main_guy.eyeMidV * guyRect.h];

drawAnchoredFace(ctx, docRect, anchors.doctor, {
  expr: 'happy',
  mouth: 0.0,
  lookAt: guyEye,
  t: 0.5,
  seed: 3,
});
drawAnchoredFace(ctx, guyRect, anchors.main_guy, {
  flipX: true,
  expr: 'confused',
  mouth: 0.44,
  lookAt: docEye,
  t: 0.5,
  seed: 7,
});

drawBgCover(ctx, imgs.fg, { scale: 1.0, dy: 0 });
drawPaperOverlay(ctx, { alpha: 0.20, seed: 42 });

drawPopCaption(ctx, {
  captions: [{ t0: 0, t1: 5, text: 'Wait—no GPS?!', color: EN_PALETTE.GOLD }],
}, 0.5, { y: H * 0.748, x: 490, maxW: 740, size: 78, stroke: EN_PALETTE.INK });

window.__DONE = true;
</script></body></html>`;

function resolveUrl(u) {
  const p = decodeURIComponent(u.split('?')[0]).replace(/\\/g, '/');
  if (p === '/showcase.html') return { inline: SHOWCASE_HTML };
  if (p === '/pharmacy.html') return { inline: PHARMACY_HTML };
  if (p.startsWith('/channel-assets/')) return { file: path.join(CHANNEL_ASSETS_DIR, p.slice(16)) };
  if (p.startsWith('/channel/')) return { file: path.join(CHANNEL_DIR, p.slice(9)) };
  if (p.startsWith('/fonts/')) {
    const rel = p.slice(7);
    const w = path.join(WHATIF_FONTS_DIR, rel);
    return { file: fs.existsSync(w) ? w : path.join(SHARED_FONTS_DIR, rel) };
  }
  return { file: path.join(ENGINE_DIR, p.replace(/^\/+/, '')) };
}

(async () => {
  const srv = http.createServer((req, res) => {
    const r = resolveUrl(req.url || '/');
    if (r.inline) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(r.inline);
      return;
    }
    fs.readFile(r.file, (err, data) => {
      if (err) { res.writeHead(404); res.end('Not found: ' + r.file); return; }
      const ext = path.extname(r.file).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(data);
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const browser = await chromium.launch({ headless: true });

  const errs = [];
  const runPage = async (urlPath, w, h, outFile) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(`http://127.0.0.1:${port}${urlPath}`, { waitUntil: 'networkidle' });
    await page.waitForFunction('window.__DONE === true', { timeout: 20000 });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: outFile, type: 'jpeg', quality: 92 });
    await page.close();
    console.log('Saved ->', outFile);
  };

  const mode = process.argv[2] || 'all';
  if (mode === 'all' || mode === 'showcase') {
    await runPage('/showcase.html', 1860, 1560, path.join(OUT_CAST, 'cast_showcase.jpg'));
  }
  if (mode === 'all' || mode === 'pharmacy') {
    await runPage('/pharmacy.html', 1080, 1920, path.join(OUT_CAST, 'pharmacy_scene_test.jpg'));
  }

  await browser.close();
  srv.close();
  if (errs.length) {
    console.error('ERRORS:', errs);
    process.exit(2);
  }
})();
