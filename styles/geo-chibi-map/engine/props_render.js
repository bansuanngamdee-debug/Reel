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
    const p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
    p.on('pageerror', e => console.error('ERR', e.message));
    p.on('console', m => { if (m.type() === 'error') console.error(m.text()); });
    await p.goto(`http://127.0.0.1:${port}/props.html`);
    await p.waitForFunction(() => window.PREADY);
    const ids = process.argv[3] ? process.argv[3].split(',') : await p.evaluate(() => window.PROPS);
    fs.mkdirSync(process.argv[2], { recursive: true });
    for (const id of ids) {
      const d = await p.evaluate(id => window.renderProp(id), id);
      fs.writeFileSync(path.join(process.argv[2], `${id}.png`), Buffer.from(d.split(',')[1], 'base64'));
      console.log(id);
    }
  } finally {
    if (b) await b.close();
    srv.close();
  }
})();
