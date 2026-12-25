// Renders a Comic Toon episode folder with headless Playwright Chromium (GPU d3d11 on Windows by default).
//   EP=<episode> node render.js stills <out_dir> <t1> <t2> ...         -> out_dir/t<sec>.jpg
//   EP=<episode> node render.js video <out.mp4> <startFrame> <endFrame>  (30 fps, crf 17, video only; endFrame exclusive)
//   EP=<episode> node render.js events <out.json>                        -> { dur, ev, shots }
//   EP=<episode> node render.js cover <out.jpg>                          -> cover frame JPEG
// Env: CPU=1 (SwiftShader), CHROME=<binary>, Q=<query>, HEADED=1.
const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn } = require('child_process');

const SHARED_DIR = path.resolve(__dirname, '../../../shared');
const { chromium } = require(path.join(SHARED_DIR, 'node_modules', 'playwright'));
const SHARED_FONTS_DIR = path.join(SHARED_DIR, 'fonts');
const WHATIF_FONTS_DIR = path.resolve(__dirname, '../../whatif-flat/engine/fonts');
const ENGINE_DIR = __dirname;
const STYLE_ASSETS_DIR = path.resolve(ENGINE_DIR, '..', 'assets');
const EP = path.resolve(process.env.EP || path.join(__dirname, '..', 'templates', 'episode'));

function resolveChannelDir(epDir) {
  if (process.env.CHANNEL_DIR && fs.existsSync(process.env.CHANNEL_DIR)) {
    return path.resolve(process.env.CHANNEL_DIR);
  }
  const parent = path.dirname(epDir);
  const grandParent = path.dirname(parent);
  if (path.basename(parent) === 'episodes' && fs.existsSync(path.join(grandParent, 'channel.json'))) {
    return grandParent;
  }
  try {
    const pjPath = path.join(epDir, 'project.json');
    if (fs.existsSync(pjPath)) {
      const data = JSON.parse(fs.readFileSync(pjPath, 'utf-8'));
      if (typeof data.channel === 'string' && data.channel.trim()) {
        const candidate = path.resolve(SHARED_DIR, '..', 'channels', data.channel.trim());
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  } catch {
    // ignore invalid project.json
  }
  return null;
}

const CHANNEL_DIR = resolveChannelDir(EP);
const CHANNEL_ASSETS_DIR = CHANNEL_DIR ? path.join(CHANNEL_DIR, 'assets') : null;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
};

function safeJoin(base, rel) {
  const full = path.resolve(base, rel);
  if (full !== path.resolve(base) && !full.startsWith(path.resolve(base) + path.sep)) return null;
  return full;
}

function resolveUrl(u) {
  const p = decodeURIComponent(u.split('?')[0]).replace(/\\/g, '/');
  if (p.includes('..')) return null;
  if (p === '/' || p === '/index.html') {
    const epIdx = path.join(EP, 'index.html');
    return fs.existsSync(epIdx) ? epIdx : path.join(ENGINE_DIR, 'index.html');
  }
  if (p.startsWith('/episode/')) {
    return safeJoin(EP, p.slice(9));
  }
  if (p.startsWith('/style-assets/')) {
    return safeJoin(STYLE_ASSETS_DIR, p.slice(14));
  }
  if (p.startsWith('/channel-assets/')) {
    return CHANNEL_ASSETS_DIR ? safeJoin(CHANNEL_ASSETS_DIR, p.slice(16)) : null;
  }
  if (p.startsWith('/channel/')) {
    return CHANNEL_DIR ? safeJoin(CHANNEL_DIR, p.slice(9)) : null;
  }
  if (p.startsWith('/fonts/')) {
    const rel = p.slice(7);
    const local = safeJoin(path.join(ENGINE_DIR, 'fonts'), rel);
    if (local && fs.existsSync(local)) return local;
    const whatif = safeJoin(WHATIF_FONTS_DIR, rel);
    if (whatif && fs.existsSync(whatif)) return whatif;
    return safeJoin(SHARED_FONTS_DIR, rel);
  }
  const rel = p.replace(/^\/+/, '');
  const epCandidate = safeJoin(EP, rel);
  if (epCandidate && fs.existsSync(epCandidate) && fs.statSync(epCandidate).isFile()) return epCandidate;
  return safeJoin(ENGINE_DIR, rel);
}

function gpuArgs() {
  if (process.env.CPU) {
    return ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  }
  const angle = process.platform === 'darwin' ? 'metal' : process.platform === 'win32' ? 'd3d11' : 'gl';
  return ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=' + angle, '--enable-gpu-rasterization'];
}

(async () => {
  const srv = http.createServer((req, res) => {
    const f = resolveUrl(req.url || '/');
    if (!f) {
      res.writeHead(404);
      res.end();
      return;
    }
    fs.readFile(f, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(f).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(data);
    });
  });

  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const [mode, out, ...rest] = process.argv.slice(2);
  const browser = await chromium.launch({
    args: gpuArgs(),
    headless: !process.env.HEADED,
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
  });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  let err = 0;
  page.on('pageerror', (e) => {
    err++;
    console.error('PAGEERR', e.message);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') {
      console.error('[pg]', m.text().slice(0, 300));
    }
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().includes('favicon.ico')) {
      console.error(`[http ${r.status()}] ${r.url()}`);
    }
  });

  const q = process.env.Q || '';
  await page.goto(`http://127.0.0.1:${port}/index.html` + (q ? '?' + q : ''));
  const t0 = Date.now();
  while (!(await page.evaluate(() => Boolean(window.READY && typeof window.render === 'function')))) {
    if (err) {
      console.error('STOP: page error before ready (see PAGEERR above)');
      await browser.close();
      srv.close();
      process.exit(2);
    }
    if (Date.now() - t0 > 60000) {
      console.error('STOP: page not ready after 60 s');
      await browser.close();
      srv.close();
      process.exit(2);
    }
    await new Promise((r) => setTimeout(r, 80));
  }

  const saveDataUrl = (file, dataUrl) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
  };

  if (mode === 'events') {
    const payload = await page.evaluate(() => ({
      dur: Number(window.DUR || 0),
      ev: Array.isArray(window.EV) ? window.EV : [],
      shots: typeof window.SHOTLIST === 'function' ? window.SHOTLIST() : null,
    }));
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(payload, null, 2), 'utf-8');
    console.log('events ->', out, `(dur=${payload.dur}s, ev=${payload.ev.length})`);
  } else if (mode === 'cover') {
    const dataUrl = await page.evaluate(() => {
      if (typeof window.coverFrame === 'function') return window.coverFrame();
      const cv = document.getElementById('c');
      if (typeof window.drawCover === 'function') window.drawCover(cv.getContext('2d'));
      else window.render(Math.min(1.0, (window.DUR || 2) * 0.1));
      return cv.toDataURL('image/jpeg', 0.94);
    });
    const outFile = out.toLowerCase().endsWith('.jpg') || out.toLowerCase().endsWith('.jpeg') ? out : `${out}.jpg`;
    saveDataUrl(outFile, dataUrl);
    console.log('cover ->', outFile);
  } else if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    for (const t of rest) {
      const ts = Date.now();
      const dataUrl = await page.evaluate((sec) => {
        if (typeof window.frame === 'function') return window.frame(sec);
        window.render(sec);
        return document.getElementById('c').toDataURL('image/jpeg', 0.92);
      }, +t);
      saveDataUrl(path.join(out, `t${(+t).toFixed(2)}.jpg`), dataUrl);
      console.log('t', t, Date.now() - ts, 'ms');
    }
  } else if (mode === 'video') {
    const [a, z] = rest.map(Number);
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    const ff = spawn(
      'ffmpeg',
      ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', out],
      { stdio: ['pipe', 'inherit', 'inherit'] }
    );
    const ts = Date.now();
    for (let f = a; f < z; f++) {
      const dataUrl = await page.evaluate((sec) => {
        if (typeof window.frame === 'function') return window.frame(sec);
        window.render(sec);
        return document.getElementById('c').toDataURL('image/jpeg', 0.92);
      }, f / 30);
      const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if ((f - a) % 30 === 29) console.log(out, f, (((Date.now() - ts) / (f - a + 1)) | 0) + 'ms/f');
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
  } else {
    console.error(`Unknown mode: ${mode}`);
    err = 1;
  }

  await browser.close();
  srv.close();
  if (err) process.exitCode = 4;
})();
