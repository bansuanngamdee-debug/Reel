// Self-contained Windows page loader for whatif-flat QA checks.
// Uses G:\Reel\shared\node_modules\playwright and routes engine + episode files with zero dependency on lemo-opuscar.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_DIR = path.resolve(__dirname, '../engine');
const SHARED_DIR = path.resolve(__dirname, '../../../shared');
const SHARED_FONTS_DIR = path.join(SHARED_DIR, 'fonts');
const { chromium } = require(path.join(SHARED_DIR, 'node_modules', 'playwright'));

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

let activeServer = null;

function safeJoin(base, rel) {
  const full = path.resolve(base, rel);
  if (full !== path.resolve(base) && !full.startsWith(path.resolve(base) + path.sep)) return null;
  return full;
}

function makeResolver(epDir) {
  return function resolveUrl(u) {
    const p = decodeURIComponent((u || '/').split('?')[0]).replace(/\\/g, '/');
    if (p.includes('..')) return null;
    if (p === '/' || p === '/index.html') {
      const epIdx = path.join(epDir, 'index.html');
      return fs.existsSync(epIdx) ? epIdx : path.join(ENGINE_DIR, 'index.html');
    }
    if (p.startsWith('/episode/')) {
      return safeJoin(epDir, p.slice(9));
    }
    if (p.startsWith('/core/')) {
      return safeJoin(path.join(ENGINE_DIR, 'core'), p.slice(6));
    }
    if (p.startsWith('/fonts/')) {
      const rel = p.slice(7);
      const local = safeJoin(path.join(ENGINE_DIR, 'fonts'), rel);
      if (local && fs.existsSync(local)) return local;
      return safeJoin(SHARED_FONTS_DIR, rel);
    }
    if (p.startsWith('/blender/')) {
      return safeJoin(path.join(ENGINE_DIR, 'blender'), p.slice(9));
    }
    const rel = p.replace(/^\/+/, '');
    const epCandidate = safeJoin(epDir, rel);
    if (epCandidate && fs.existsSync(epCandidate) && fs.statSync(epCandidate).isFile()) return epCandidate;
    return safeJoin(ENGINE_DIR, rel);
  };
}

export function requireDemo(dir) {
  if (!dir || dir.startsWith('--')) {
    console.error('usage: <episode_dir> must contain film.js or index.html');
    process.exit(2);
  }
  const abs = path.resolve(dir);
  if (!fs.existsSync(path.join(abs, 'film.js')) && !fs.existsSync(path.join(abs, 'index.html'))) {
    console.error(`no film.js or index.html in "${abs}"`);
    process.exit(2);
  }
}

export function takeSize(args) {
  const i = args.indexOf('--size');
  if (i < 0) return { w: 1080, h: 1920 };
  const v = args.splice(i, 2)[1] || '';
  const m = /^(\d+)x(\d+)$/.exec(v);
  const w = m && +m[1];
  const h = m && +m[2];
  if (!m || [w, h].some((n) => n < 16 || n > 8192 || n % 2)) {
    console.error(`bad --size "${v}"`);
    process.exit(2);
  }
  return { w, h };
}

function gpuArgs() {
  if (process.env.CPU) {
    return ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  }
  const angle = process.platform === 'darwin' ? 'metal' : process.platform === 'win32' ? 'd3d11' : 'gl';
  return ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=' + angle, '--enable-gpu-rasterization'];
}

export async function openDemo(dir, { w = 1080, h = 1920, q = '' } = {}) {
  requireDemo(dir);
  const epDir = path.resolve(dir);
  const resolveUrl = makeResolver(epDir);
  if (activeServer) {
    activeServer.close();
    activeServer = null;
  }
  activeServer = http.createServer((req, res) => {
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
  await new Promise((r) => activeServer.listen(0, '127.0.0.1', r));
  const port = activeServer.address().port;

  const browser = await chromium.launch({
    headless: true,
    args: gpuArgs(),
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
  });
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => {
    console.error('[pageerror]', e.message);
    process.exit(1);
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().includes('favicon.ico')) {
      const type = r.request().resourceType();
      if (type === 'script' || type === 'document') {
        console.error(`[page] ${r.status()} ${r.url()}`);
        process.exit(1);
      }
    }
  });
  await page.goto(`http://127.0.0.1:${port}/index.html` + (q ? '?' + q : ''));
  await page.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
  return { browser, page };
}

export function closeServer() {
  if (activeServer) {
    activeServer.close();
    activeServer = null;
  }
}
