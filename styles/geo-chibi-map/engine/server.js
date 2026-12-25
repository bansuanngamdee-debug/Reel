// Shared zero-symlink HTTP router + Playwright loader for geo-chibi-map engine
const path = require('path');
const fs = require('fs');
const http = require('http');

const ENGINE_DIR = __dirname;
const SHARED_DIR = path.resolve(__dirname, '../../../shared');
const FONTS_DIR = path.join(SHARED_DIR, 'fonts');
const THREE_DIR = path.join(SHARED_DIR, 'vendor', 'three');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.ttf': 'font/ttf',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

function getPlaywright() {
  return require(path.join(SHARED_DIR, 'node_modules', 'playwright'));
}

function gpuArgs() {
  if (process.env.CPU) {
    return ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  }
  const angle = process.platform === 'darwin' ? 'metal' : process.platform === 'win32' ? 'd3d11' : 'gl';
  return ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=' + angle, '--enable-gpu-rasterization', '--allow-file-access-from-files'];
}

function safeJoin(base, rel) {
  const full = path.resolve(base, rel);
  if (!full.startsWith(path.resolve(base))) return null;
  return full;
}

function resolveFile(epDir, urlPath) {
  const p = decodeURIComponent(urlPath.split('?')[0]).replace(/\\/g, '/');
  if (p.includes('..')) return null;
  if (p.startsWith('/fonts/')) return safeJoin(FONTS_DIR, p.slice(7));
  if (p === '/lib/three.module.js') return safeJoin(THREE_DIR, 'build/three.module.js');
  if (p.startsWith('/lib/three/')) return safeJoin(THREE_DIR, p.slice(11));

  const rel = p === '/' ? 'index.html' : p.replace(/^\/+/, '');
  if (epDir) {
    const epFile = safeJoin(epDir, rel);
    if (epFile && fs.existsSync(epFile) && fs.statSync(epFile).isFile()) return epFile;
  }
  return safeJoin(ENGINE_DIR, rel);
}

async function startServer(epDir) {
  const srv = http.createServer((q, r) => {
    const f = resolveFile(epDir, q.url);
    if (!f) { r.writeHead(404); r.end(); return; }
    fs.readFile(f, (e, d) => {
      if (e) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, {
        'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      r.end(d);
    });
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return { srv, port: srv.address().port };
}

module.exports = { getPlaywright, gpuArgs, startServer, ENGINE_DIR, SHARED_DIR };
