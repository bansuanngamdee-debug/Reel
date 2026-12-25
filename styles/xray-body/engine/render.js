// Renders an X-ray body episode using the shared Playwright runtime & Three.js vendor dir.
//   EP=<episode> node render.js stills <out_dir> <t1> <t2> ...      -> out_dir/t<sec>.jpg
//   EP=<episode> node render.js video <out.mp4> <startFrame> <endFrame>  (30 fps, crf 17, video only; endFrame exclusive)
//   EP=<episode> node render.js cover <out_prefix>                   -> <prefix>-A.jpg, -B.jpg ...
// Env: CPU=1 (SwiftShader), CHROME=<chromium binary>, HEADED=1, DBGCAM='{"p":[...],"l":[...],"f":30}'
const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn } = require('child_process');

const SHARED_DIR = path.resolve(__dirname, '../../../shared');
const { chromium } = require(path.join(SHARED_DIR, 'node_modules', 'playwright'));
const FONTS_DIR = path.join(SHARED_DIR, 'fonts');
const THREE_DIR = path.join(SHARED_DIR, 'vendor', 'three');
const EP = path.resolve(process.env.EP || path.resolve(__dirname, '../../../episodes/example-xray-smoking'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.ttf': 'font/ttf',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.hdr': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
};

function safeJoin(base, rel) {
  const full = path.resolve(base, rel);
  if (!full.startsWith(path.resolve(base))) return null;
  return full;
}

function resolveFile(urlPath) {
  const p = decodeURIComponent(urlPath.split('?')[0]).replace(/\\/g, '/');
  if (p.includes('..')) return null;
  if (p.startsWith('/fonts/')) return safeJoin(FONTS_DIR, p.slice(7));
  if (p.startsWith('/lib/three/')) return safeJoin(THREE_DIR, p.slice(11));
  if (p.startsWith('/episode/')) {
    const rel = p.slice(9);
    const epFile = safeJoin(EP, rel);
    if (epFile && fs.existsSync(epFile) && fs.statSync(epFile).isFile()) return epFile;
    return safeJoin(__dirname, rel);
  }
  const rel = p === '/' ? 'index.html' : p.replace(/^\/+/, '');
  return safeJoin(__dirname, rel);
}

function gpuArgs() {
  if (process.env.CPU) {
    return ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  }
  const angle = process.platform === 'darwin' ? 'metal' : process.platform === 'win32' ? 'd3d11' : 'gl';
  return ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=' + angle, '--enable-gpu-rasterization'];
}

(async () => {
  const srv = http.createServer((q, r) => {
    const cleanUrl = decodeURIComponent(q.url.split('?')[0]).replace(/\\/g, '/');
    const f = resolveFile(q.url);
    if (!f) { r.writeHead(404); r.end(); return; }
    fs.readFile(f, (e, d) => {
      if (e) { r.writeHead(404); r.end(); return; }
      let body = d;
      // Canonicalize relative engine imports inside /episode/*.js to root /* so ES modules share a single instance
      if (cleanUrl.startsWith('/episode/') && f.endsWith('.js')) {
        const src = d.toString('utf8').replace(/(from\s+['"])\.\/([^'"]+['"])/g, (m, pfx, rest) => {
          const fname = rest.slice(0, -1);
          const epFile = safeJoin(EP, fname);
          const engFile = safeJoin(__dirname, fname);
          if ((!epFile || !fs.existsSync(epFile)) && engFile && fs.existsSync(engFile)) {
            return pfx + '/' + rest;
          }
          return m;
        });
        body = Buffer.from(src, 'utf8');
      }
      r.writeHead(200, {
        'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      r.end(body);
    });
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const [mode, out, ...rest] = process.argv.slice(2);
  let b;
  let err = 0;
  try {
    b = await chromium.launch({
      args: gpuArgs(),
      headless: !process.env.HEADED,
      ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
    });
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    p.on('pageerror', e => { err++; console.error('PAGEERR', e.message); });
    p.on('console', m => {
      if (m.type() === 'error' || m.type() === 'warning') console.error('[pg]', m.text().slice(0, 300));
      else console.log('[pg]', m.text().slice(0, 300));
    });
    await p.goto(`http://127.0.0.1:${port}/index.html`);
    await p.waitForFunction(() => window.ready && window.frame, null, { timeout: 120000 });
    await p.evaluate(() => window.ready);
    if (process.env.DBGCAM) {
      await p.evaluate(c => { window.DBGCAM = JSON.parse(c); }, process.env.DBGCAM);
    }
    if (mode === 'cover') {
      fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
      const n = await p.evaluate(() => window.NCOVERS);
      for (let v = 0; v < n; v++) {
        const d = await p.evaluate(v => cover(v), v);
        fs.writeFileSync(`${out}-${'ABCDEFGH'[v]}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
        console.log('cover', v);
      }
    } else if (mode === 'stills') {
      fs.mkdirSync(out, { recursive: true });
      for (const t of rest) {
        const t0 = Date.now();
        const d = await p.evaluate(t => frame(+t), t);
        fs.writeFileSync(path.join(out, `t${(+t).toFixed(2)}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
        console.log('t', t, Date.now() - t0, 'ms');
      }
    } else if (mode === 'video') {
      const [a, z] = rest.map(Number);
      fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
      const ff = spawn('ffmpeg', [
        '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30',
        '-c:v', 'mjpeg', '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', out,
      ], { stdio: ['pipe', 'inherit', 'inherit'] });
      const T = Date.now();
      for (let f = a; f < z; f++) {
        const d = await p.evaluate(t => frame(t), f / 30);
        if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) {
          await new Promise(r => ff.stdin.once('drain', r));
        }
        if ((f - a) % 30 === 29) console.log(out, f, ((Date.now() - T) / (f - a + 1) | 0) + 'ms/f');
      }
      ff.stdin.end();
      await new Promise(r => ff.on('close', r));
    } else {
      throw new Error('Unknown mode: ' + mode);
    }
  } finally {
    if (b) await b.close();
    srv.close();
  }
  if (err) process.exitCode = 4;
})();
