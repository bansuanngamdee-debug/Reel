// Renders a geo-chibi-map episode with zero symlinks via server.js.
//   EP=<episode> node render.js <from_frame> <to_frame> <out.mp4>
//   EP=<episode> node render.js --stills t1,t2,... <outdir>
//   EP=<episode> node render.js --cover <out.jpg>
// Env: CPU=1 (SwiftShader), HEADED=1, CHROME=<binary>
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { getPlaywright, gpuArgs, startServer } = require('./server');

const EP = path.resolve(process.env.EP || path.resolve(__dirname, '../../../episodes/example-geo-bangkok'));

(async () => {
  const { chromium } = getPlaywright();
  const { srv, port } = await startServer(EP);
  const a = process.argv.slice(2);
  let b;
  let err = 0;
  try {
    b = await chromium.launch({
      args: gpuArgs(),
      headless: !process.env.HEADED,
      ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
    });
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    p.on('console', m => {
      if (m.type() === 'error') {
        const txt = m.text();
        // Ignore expected missing satellite tiles when sat/ is not downloaded
        if (!txt.includes('404') && !txt.includes('Failed to load resource')) {
          console.error('PAGE', txt);
        }
      }
    });
    p.on('pageerror', e => { err++; console.error('PAGEERR', e.message); });
    await p.goto(`http://127.0.0.1:${port}/index.html`);
    await p.evaluate(() => window.READY);

    const grab = async t => {
      await p.evaluate(t => window.frame(t), t);
      const d = await p.evaluate(() => document.getElementById('c').toDataURL('image/jpeg', 0.93));
      return Buffer.from(d.split(',')[1], 'base64');
    };

    if (a[0] === '--cover') {
      fs.mkdirSync(path.dirname(path.resolve(a[1])), { recursive: true });
      await p.evaluate(() => window.cover());
      const d = await p.evaluate(() => document.getElementById('c').toDataURL('image/jpeg', 0.92));
      fs.writeFileSync(a[1], Buffer.from(d.split(',')[1], 'base64'));
      console.log('cover ->', a[1]);
    } else if (a[0] === '--stills') {
      fs.mkdirSync(a[2], { recursive: true });
      for (const t of a[1].split(',').map(Number)) {
        const t0 = Date.now();
        fs.writeFileSync(path.join(a[2], `s_${t.toFixed(2)}.jpg`), await grab(t));
        console.log('t', t, Date.now() - t0, 'ms');
      }
    } else {
      const f0 = +a[0], f1 = +a[1];
      fs.mkdirSync(path.dirname(path.resolve(a[2])), { recursive: true });
      const ff = spawn('ffmpeg', [
        '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30',
        '-c:v', 'mjpeg', '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', a[2],
      ], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = f0; f < f1; f++) {
        const buf = await grab(f / 30);
        if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
        if ((f - f0) % 60 === 0) console.log('frame', f);
      }
      ff.stdin.end();
      await new Promise(r => ff.on('close', r));
    }
  } finally {
    if (b) await b.close();
    srv.close();
  }
  if (err) process.exitCode = 4;
})();
