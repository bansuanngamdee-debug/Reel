const path = require('path');
const fs = require('fs');
const http = require('http');

const SHARED_DIR = path.resolve(__dirname, '../../../shared');
const { chromium } = require(path.join(SHARED_DIR, 'node_modules', 'playwright'));
const THREE_DIR = path.join(SHARED_DIR, 'vendor', 'three');

function safeJoin(base, rel) {
  const full = path.resolve(base, rel);
  if (!full.startsWith(path.resolve(base))) return null;
  return full;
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
    const p = decodeURIComponent(q.url.split('?')[0]).replace(/\\/g, '/');
    if (p.includes('..')) { r.writeHead(404); r.end(); return; }
    let f;
    if (p.startsWith('/lib/three/')) f = safeJoin(THREE_DIR, p.slice(11));
    else f = safeJoin(__dirname, p === '/' ? 'inspect.html' : p.replace(/^\/+/, ''));
    if (!f) { r.writeHead(404); r.end(); return; }
    fs.readFile(f, (e, d) => {
      if (e) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' });
      r.end(d);
    });
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  let b;
  try {
    b = await chromium.launch({ args: gpuArgs(), headless: !process.env.HEADED });
    const p = await b.newPage({ viewport: { width: 800, height: 800 } });
    p.on('pageerror', e => console.error('ERR', e.message));
    p.on('console', m => m.type() === 'error' && console.error('[pg]', m.text().slice(0, 200)));
    await p.goto(`http://127.0.0.1:${srv.address().port}/inspect.html`);
    await p.waitForFunction(() => window.ok, null, { timeout: 60000 });
    if (process.env.FACE) await p.evaluate(() => { window.FACE = 1; });
    const out = process.argv[2];
    fs.mkdirSync(out, { recursive: true });
    const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
    for (const f of process.argv.slice(3)) {
      try {
        const d = await p.evaluate(u => insp(u[0], u[1]), [f, only]);
        const n = path.basename(f, '.glb') + (only ? '_' + only.join('+') : '');
        for (const k of ['v0', 'v1', 'v2']) {
          fs.writeFileSync(`${out}/${n}_${k}.jpg`, Buffer.from(d[k].split(',')[1], 'base64'));
          delete d[k];
        }
        fs.writeFileSync(`${out}/${n}.json`, JSON.stringify(d, null, 1));
        console.log(n, JSON.stringify({ size: d.size, tris: d.tris, meshes: d.meshes, skinned: d.skinned, anims: d.anims }));
      } catch (e) {
        console.log('FAIL', f, e.message.slice(0, 200));
      }
    }
  } finally {
    if (b) await b.close();
    srv.close();
  }
})();
