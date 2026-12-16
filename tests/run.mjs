// The product's own checks, in a real headless Chrome:  npm run test:product
//   only=today,stage      some suites          jobs=3     several at once (default 1, the steadiest)
//   at=https://…/         a deployed copy instead of this checkout
//   CHROME=/path          another Chrome       out=dir    evidence (default test-results/, not in git)
// Each suite drives the page through its real controls, prints one line per check and ends with
// "N ok, M FAIL". This runner fails on any FAIL, on a suite that stops early, and on a suite that ran
// a different number of checks than tests/expected.json says, so nothing can go missing quietly.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '../design-system/tools/serve.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
process.chdir(root);
const expected = JSON.parse(readFileSync('tests/expected.json', 'utf8'));
const { only, at, jobs = '1', out = 'test-results' } = process.env;
const names = only ? only.split(',') : Object.keys(expected);
const unknown = names.filter((n) => !(n in expected));
if (unknown.length) throw new Error(`No such suite: ${unknown.join(', ')}. There are: ${Object.keys(expected).join(', ')}`);
const freePort = () => new Promise((r) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const port = at ? 0 : await freePort();
const server = at ? null : await serve('.', port);
const base = at ?? `http://127.0.0.1:${port}/`;
console.log(`${names.length} suites against ${base}`);

const rows = [];
const run = (name) => new Promise((done) => {
  mkdirSync(join(out, name), { recursive: true });
  const t0 = Date.now(); let log = '';
  const child = spawn(process.execPath, [`tests/product/${name}.mjs`, join(out, name), base], { stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', (d) => { log += d; }); child.stderr.on('data', (d) => { log += d; });
  const limit = setTimeout(() => { log += '\nstopped after 15 minutes'; child.kill('SIGKILL'); }, 15 * 60e3);
  child.on('close', (code) => {
    clearTimeout(limit);
    writeFileSync(join(out, `${name}.log`), log);
    const end = log.match(/^(\d+) ok, (\d+) FAIL$/m);
    const row = { name, ok: +(end?.[1] ?? 0), fail: +(end?.[2] ?? 0), seconds: Math.round((Date.now() - t0) / 1000), why: '' };
    if (!end) row.why = `stopped early (exit ${code}): ${log.trim().split('\n').slice(-3).join(' | ').slice(0, 400)}`;
    else if (row.ok + row.fail !== expected[name]) row.why = `${row.ok + row.fail} checks ran, tests/expected.json says ${expected[name]}`;
    row.good = !row.why && !row.fail && code === 0;
    rows.push(row);
    console.log(`${row.good ? 'ok  ' : 'FAIL'} ${name}: ${row.ok} ok, ${row.fail} FAIL, ${row.seconds}s${row.why ? ` — ${row.why}` : ''}`);
    for (const line of log.split('\n').filter((l) => l.startsWith('FAIL'))) console.log(`       ${line.slice(0, 400)}`);
    done();
  });
});
const queue = [...names];
await Promise.all(Array.from({ length: Math.max(1, +jobs) }, async () => { while (queue.length) await run(queue.shift()); }));
server?.close(); server?.closeAllConnections();
const bad = rows.filter((r) => !r.good);
writeFileSync(join(out, 'summary.json'), `${JSON.stringify({ base, rows }, null, 2)}\n`);
console.log(`\n${rows.reduce((n, r) => n + r.ok, 0)} ok, ${rows.reduce((n, r) => n + r.fail, 0)} FAIL in ${rows.length} suites${bad.length ? `; not clean: ${bad.map((r) => r.name).join(', ')}` : ''}`);
process.exitCode = bad.length ? 1 : 0;
