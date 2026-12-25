// Runs all (or selected) whatif-flat QA checks on an episode folder and summarizes PASS / SKIP / FAIL.
// Usage: node run_checks.mjs <episode_dir> [comma_separated_names_or_all]
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ALL_CHECKS = ['shot', 'sub', 'layout', 'contrast', 'head', 'foot', 'layer', 'motion', 'face'];

const epArg = process.argv[2];
if (!epArg) {
  console.error('Usage: node run_checks.mjs <episode_dir> [checks|all]');
  process.exit(2);
}
const epDir = path.resolve(epArg);
const selArg = (process.argv[3] || 'all').trim().toLowerCase();
const list = selArg === 'all' ? ALL_CHECKS : selArg.split(',').map((s) => s.trim()).filter(Boolean);

const results = [];
let failed = 0;

for (const name of list) {
  const script = path.join(__dirname, `${name}check.mjs`);
  const r = spawnSync(process.execPath, [script, epDir, '--size', '1080x1920'], {
    encoding: 'utf-8',
    env: { ...process.env },
  });
  const code = r.status ?? 1;
  const out = ((r.stdout || '') + '\n' + (r.stderr || '')).trim();
  let status = 'FAIL';
  if (code === 0) status = 'PASS';
  else if (code === 2) status = 'SKIP';
  else failed++;

  const lastLine = out.split(/\r?\n/).filter(Boolean).pop() || '';
  results.push({ name, status, detail: lastLine });
  console.log(`\n=== ${name}check [${status}] ===`);
  if (out) console.log(out);
}

console.log('\n--- QA Summary ---');
for (const res of results) {
  console.log(`${res.status.padEnd(5)} ${res.name.padEnd(10)} ${res.detail}`);
}
process.exit(failed ? 1 : 0);
