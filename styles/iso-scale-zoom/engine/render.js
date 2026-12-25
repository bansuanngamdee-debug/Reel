// Renders an EPISODE folder with the engine (three.js in headless Playwright Chromium, real GPU by default).
//   EP=<episode> node render.js stills <out_dir> <t1> <t2> ...        -> out_dir/t<sec>.jpg
//   EP=<episode> node render.js video <out.mp4> <startFrame> <endFrame> (30 fps, crf 17, video only; endFrame exclusive)
//   EP=<episode> node render.js cues <cues.json>                        SFX cue list (+ zoom.json next to it: scale-zoom times)
//   EP=<episode> node render.js cover <out_dir>                         out_dir/cover0.jpg + cover1.jpg (episode cover(v), no text)
//   EP=<episode> node render.js handcheck <out_dir> <t>                 hand from front / 3-4 / side / back + the shot camera
// Env: CPU=1 (SwiftShader, slow), CHROME=<chromium binary>, Q=<query> (nocap=1 | clean=1), HEADED=1, DBGCAM='[[x,y,z],[tx,ty,tz],fov]'.
// URLs: /episode/* -> EP/*, everything else -> this engine folder.
const path = require('path');
const SHARED_DIR = path.resolve(__dirname, '../../../shared');
const { chromium } = require(path.join(SHARED_DIR, 'node_modules', 'playwright'));
const FONTS_DIR = path.join(SHARED_DIR, 'fonts');
const THREE_DIR = path.join(SHARED_DIR, 'vendor', 'three');
const { spawn } = require('child_process'); const fs = require('fs'); const http = require('http');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.ttf': 'font/ttf', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const EP = path.resolve(process.env.EP || path.join(__dirname, '..', 'templates', 'episode'));
function resolveUrl(u) {
  const p = decodeURIComponent(u.split('?')[0]).replace(/\\/g, '/');
  if (p.includes('..')) return null;
  if (p.startsWith('/fonts/')) return path.join(FONTS_DIR, p.slice(7));
  if (p.startsWith('/lib/three/')) return path.join(THREE_DIR, p.slice(11));
  if (p.startsWith('/episode/')) return path.join(EP, p.slice(9));
  return path.join(__dirname, p === '/' ? 'index.html' : p);
}
function gpuArgs() {
  if (process.env.CPU) return ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const angle = process.platform === 'darwin' ? 'metal' : process.platform === 'win32' ? 'd3d11' : 'gl';
  return ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=' + angle, '--enable-gpu-rasterization'];
}
(async () => {
  const srv = http.createServer((q, r) => { const f = resolveUrl(q.url); if (!f) { r.writeHead(404); r.end(); return; } fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const [mode, out, ...rest] = process.argv.slice(2);
  const b = await chromium.launch({ args: gpuArgs(), headless: !process.env.HEADED, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); let err = 0;
  p.on('pageerror', e => { err++; console.error('PAGEERR', e.message); }); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error('[pg]', m.text().slice(0, 300)); else console.log('[pg]', m.text().slice(0, 4000)); });
  const q = [process.env.Q, mode === 'handcheck' ? 'clean=1' : ''].filter(Boolean).join('&');
  await p.goto(`http://127.0.0.1:${port}/index.html` + (q ? '?' + q : ''));
  const t0 = Date.now(); while (!(await p.evaluate(() => !!(window.ready && window.frame)))) { if (err) { console.error('STOP: page error before ready (see PAGEERR above)'); await b.close(); process.exit(2); } if (Date.now() - t0 > 180000) { console.error('STOP: page not ready after 180 s'); await b.close(); process.exit(2); } await new Promise(r => setTimeout(r, 100)); }
  if (process.env.DBGCAM) await p.evaluate(c => { window.DBGCAM = JSON.parse(c); }, process.env.DBGCAM);
  const save = (f, d) => fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
  if (mode === 'cover') { fs.mkdirSync(out, { recursive: true }); for (const v of [0, 1]) { const d = await p.evaluate(v => coverFrame(v), v); if (d) save(`${out}/cover${v}.jpg`, d); else console.log('episode has no cover(v) - covers.py falls back to frames'); } }
  else if (mode === 'cues') { fs.writeFileSync(out, JSON.stringify(await p.evaluate(() => window.CUES), null, 0)); const z = await p.evaluate(() => window.ZOOM || null); fs.writeFileSync(path.join(path.dirname(out), 'zoom.json'), JSON.stringify(z)); console.log('cues ->', out); }
  else if (mode === 'stills') { fs.mkdirSync(out, { recursive: true });
    for (const t of rest) { const t0 = Date.now(); save(`${out}/t${(+t).toFixed(2)}.jpg`, await p.evaluate(t => frame(+t), t)); console.log('t', t, Date.now() - t0, 'ms'); } }
  else if (mode === 'handcheck') { fs.mkdirSync(out, { recursive: true }); const t = +(rest[0] || 0.5);
    save(`${out}/0-camera.jpg`, await p.evaluate(t => frame(t), t));
    const H = await p.evaluate(() => window.QA_HAND || null); if (!H) { console.error('no window.QA_HAND - the episode has no makeHand()'); process.exit(3); }
    const views = [['1-front', 0, 0.25], ['2-three-quarter', Math.PI / 4, 0.45], ['3-side', Math.PI / 2, 0.15], ['4-back', Math.PI, 0.25]];
    for (const [n, da, el] of views) { const az = H.ry + da, d = H.r * 9; const c = H.c;
      const cam = [[c[0] + d * Math.cos(el) * Math.sin(az), c[1] + d * Math.sin(el), c[2] + d * Math.cos(el) * Math.cos(az)], c, 22];
      await p.evaluate(c => { window.DBGCAM = c; }, cam); save(`${out}/${n}.jpg`, await p.evaluate(t => frame(t), t)); }
  } else {
    const [a, z] = rest.map(Number);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    let T = Date.now();
    for (let f = a; f < z; f++) { const d = await p.evaluate(t => frame(t), f / 30); if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); if ((f - a) % 30 === 29) console.log(out, f, ((Date.now() - T) / (f - a + 1) | 0) + 'ms/f'); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await b.close(); srv.close(); if (err) process.exitCode = 4;
})();
