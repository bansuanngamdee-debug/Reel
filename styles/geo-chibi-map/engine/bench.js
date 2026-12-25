const path = require('path');
const fs = require('fs');
const { getPlaywright, gpuArgs, startServer } = require('./server');

const EP = path.resolve(process.env.EP || path.resolve(__dirname, '../../../episodes/example-geo-bangkok'));

(async () => {
  const { chromium } = getPlaywright();
  const { srv, port } = await startServer(EP);
  let b;
  try {
    b = await chromium.launch({ args: gpuArgs(), headless: true });
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    p.on('pageerror', e => console.error('ERR', e.message));
    p.on('console', m => { if (m.type() === 'error') console.error(m.text()); });
    await p.goto(`http://127.0.0.1:${port}/index.html`);
    await p.evaluate(() => window.READY);
    await p.evaluate(t => window.bench(t), +(process.argv[3] || 1));
    const d = await p.evaluate(() => document.getElementById('c').toDataURL('image/jpeg', 0.9));
    fs.mkdirSync(path.dirname(path.resolve(process.argv[2])), { recursive: true });
    fs.writeFileSync(process.argv[2], Buffer.from(d.split(',')[1], 'base64'));
    console.log('bench ->', process.argv[2]);
  } finally {
    if (b) await b.close();
    srv.close();
  }
})();
