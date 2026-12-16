// Every story of the static build in a real Chrome: npm run build-storybook && npm run test:storybook
// For each story: it renders, its play function passes, nothing is logged as an error, every file it
// asks for exists, no sound starts by itself, no microphone, no request leaves this computer, nothing
// is cut off sideways at 390px. Then: opening and leaving stories again and again leaves no listener,
// layer or lock behind. No dependencies: the DevTools protocol over Node's WebSocket.
//   CHROME=/path/to/chrome   only=<text in the story id>
//   at=http://localhost:6006/   a running `npm run storybook` instead of the build
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from './serve.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = process.env.CHROME ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
if (!CHROME) throw new Error('No Chrome found: set CHROME');
if (!process.env.at && !existsSync('storybook-static/index.json')) throw new Error('Build first: npm run build-storybook');
const PORT = 6017;
const BASE = process.env.at ?? `http://127.0.0.1:${PORT}/`;
const server = process.env.at ? null : await serve('storybook-static', PORT);
const profile = mkdtempSync(join(tmpdir(), 'faraway-sb-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4', '--mute-audio', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const portFile = join(profile, 'DevToolsActivePort');
for (let i = 0; i < 600 && !existsSync(portFile) && chrome.exitCode === null; i++) await sleep(100);
if (!existsSync(portFile)) throw new Error(`Chrome did not start (${chrome.exitCode === null ? 'no answer in 60 s' : `exit ${chrome.exitCode}`}): ${CHROME}`);
const devtools = readFileSync(portFile, 'utf8').split('\n')[0];
const target = (await (await fetch(`http://127.0.0.1:${devtools}/json`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const waiting = new Map(); const errors = []; const missing = []; const outside = []; const urls = new Map();
ws.addEventListener('message', ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) { const p = waiting.get(m.id); waiting.delete(m.id); return m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  const e = m.params;
  if (m.method === 'Runtime.exceptionThrown') errors.push(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && e.type === 'error') errors.push(e.args.map((a) => a.value ?? a.description).join(' '));
  if (m.method === 'Network.requestWillBeSent') { urls.set(e.requestId, e.request.url); if (/^https?:/.test(e.request.url) && !e.request.url.startsWith(BASE)) outside.push(e.request.url); }
  if (m.method === 'Network.responseReceived' && e.response.status >= 400) missing.push(`${e.response.status} ${e.response.url}`);
});
const send = (method, params = {}) => new Promise((resolve, reject) => { waiting.set(++id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
for (const domain of ['Page', 'Runtime', 'Network']) await send(`${domain}.enable`);
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Page.addScriptToEvaluateOnNewDocument', { source: `
  window.__mic = 0; if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { window.__mic++; return Promise.reject(new Error('blocked by the test')); };
  window.__live = 0; for (const t of [window, document]) { const add = t.addEventListener.bind(t), off = t.removeEventListener.bind(t); const on = new Map();
    t.addEventListener = (type, fn, o) => { const k = type + (typeof o === 'object' ? !!o?.capture : !!o); if (fn && !o?.once && !on.get(k)?.has(fn)) { (on.get(k) ?? on.set(k, new Set()).get(k)).add(fn); window.__live++; } add(type, fn, o); };
    t.removeEventListener = (type, fn, o) => { const k = type + (typeof o === 'object' ? !!o?.capture : !!o); if (on.get(k)?.delete(fn)) window.__live--; off(type, fn, o); }; }` });
await send('Page.addScriptToEvaluateOnNewDocument', { source: `
  window.__results = []; let channel;
  Object.defineProperty(window, '__STORYBOOK_ADDONS_CHANNEL__', { configurable: true, get: () => channel, set(c) { const fresh = c && c !== channel; channel = c; if (!fresh) return;
    c.on('storyFinished', (r) => window.__results.push({ state: r.status, info: (r.reporters ?? []).filter((x) => x.status === 'failed').map((x) => x.type).join() }));
    for (const bad of ['storyErrored', 'storyThrewException', 'playFunctionThrewException', 'storyMissing']) c.on(bad, (e) => window.__results.unshift({ state: bad, info: String(e?.message ?? e?.error?.message ?? e?.description ?? e).slice(0, 300) })); } });` });
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

let failed = 0; let passed = 0;
const ok = (name, good, info = '') => { good ? passed++ : failed++; if (!good) console.log(`FAIL ${name}${info ? ` — ${info}` : ''}`); };
// The result of the story on screen. The listeners are on the channel before Storybook uses it (RECORD).
const WATCH = `new Promise((done) => { const t0 = Date.now(); const look = () => { const r = window.__results?.shift(); if (r) return done(r); if (Date.now() - t0 > 20000) return done({ state: 'timeout', info: '' }); setTimeout(look, 30); }; look(); })`;

const { entries } = await (await fetch(`${BASE}index.json`)).json();
const all = Object.values(entries).filter((e) => !process.env.only || e.id.includes(process.env.only));
const stories = all.filter((e) => e.type === 'story'); const docs = all.filter((e) => e.type === 'docs');
for (const story of stories) {
  for (const [width, height] of [[1280, 900], [390, 844]]) {
    errors.length = missing.length = outside.length = 0;
    await size(width, height);
    const loaded = new Promise((r) => { const on = ({ data }) => { if (JSON.parse(data).method === 'Page.domContentEventFired') { ws.removeEventListener('message', on); r(); } }; ws.addEventListener('message', on); });
    await send('Page.navigate', { url: `${BASE}iframe.html?viewMode=story&id=${story.id}` });
    await loaded;
    const result = await run(`${WATCH}`).catch((e) => ({ state: 'crashed', info: e.message }));
    await sleep(story.title === 'Page templates' ? 1500 : 250);
    const seen = await run(`(() => { const root = document.querySelector('#storybook-root'); const media = [document, ...[...document.querySelectorAll('iframe')].map((f) => f.contentDocument)].flatMap((d) => [...d.querySelectorAll('audio,video')]);
      return { content: root.textContent.trim().length + root.querySelectorAll('img,svg,iframe,button,input').length, playing: media.filter((a) => !a.paused).length, mic: window.__mic, over: document.documentElement.scrollWidth - innerWidth,
        broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute('src')).map((i) => i.getAttribute('src')) }; })()`);
    const at = `${story.id} @${width}`;
    ok(`${at} renders, interactions pass`, result.state === 'success' && seen.content > 0, `${result.state} ${result.info}`);
    ok(`${at} console clean`, !errors.length, errors.slice(0, 2).join(' | ').slice(0, 400));
    ok(`${at} no missing file`, !missing.length && !seen.broken.length, [...missing, ...seen.broken].slice(0, 3).join(' '));
    ok(`${at} no sound, no microphone, nothing leaves this computer`, !seen.playing && !seen.mic && !outside.length, JSON.stringify({ playing: seen.playing, mic: seen.mic, outside: outside.slice(0, 2) }));
    ok(`${at} nothing cut off sideways`, seen.over <= 0, `${seen.over}px`);
  }
}
for (const page of docs) {
  errors.length = missing.length = 0;
  await size(1280, 900);
  await send('Page.navigate', { url: `${BASE}iframe.html?viewMode=docs&id=${page.id}` });
  let words = 0;
  for (let i = 0; i < 60 && words < 200; i++) { await sleep(100); words = await run(`document.querySelector('#storybook-docs')?.textContent.trim().length ?? 0`).catch(() => 0); }
  const raw = await run(`/\\|\\s*---/.test(document.querySelector('#storybook-docs')?.textContent ?? '') || [...document.querySelectorAll('#storybook-docs p')].some((p) => p.textContent.trim().startsWith('|'))`);
  ok(`${page.id} docs page renders, tables and all`, words >= 200 && !raw, raw ? 'a table came out as text' : `${words} characters`);
  ok(`${page.id} docs page console clean`, !errors.length && !missing.length, [...errors, ...missing].slice(0, 2).join(' | ').slice(0, 300));
}
// The same stories again and again in one document, as someone browsing the sidebar does.
const tour = stories.filter((s) => /experience-detail-overlay|conversation$|creative-workspace|playback-stage-play|persistent-player|orb-states|listen-pill$|map-markers/.test(s.id)).map((s) => s.id);
if (tour.length > 3) {
  await size(1280, 900);
  await send('Page.navigate', { url: `${BASE}iframe.html?viewMode=story&id=${tour[0]}` });
  await sleep(2500);
  const round = async () => { for (const next of tour) { await run('window.__results.length = 0'); const end = run(WATCH); await run(`window.__STORYBOOK_ADDONS_CHANNEL__.emit('setCurrentStory', { storyId: ${JSON.stringify(next)}, viewMode: 'story' })`); await end; await sleep(150); } };
  const state = () => run(`({ listeners: window.__live, layers: document.querySelectorAll('body > .convo, body > .xd').length, inert: [...document.body.children].filter((e) => e.inert).length, flags: document.documentElement.className })`);
  await round(); const once = await state();
  await round(); await round(); const thrice = await state();
  ok('three rounds through the stories: no listener left behind', thrice.listeners <= once.listeners, JSON.stringify({ once, thrice }));
  ok('three rounds through the stories: no layer left behind', thrice.layers <= 1 && thrice.layers <= once.layers, JSON.stringify({ once, thrice }));
}
console.log(`${stories.length} stories at two widths, ${docs.length} docs pages: ${passed} ok, ${failed} FAIL`);
ws.close(); chrome.kill('SIGKILL'); server?.close();
setTimeout(() => { rmSync(profile, { recursive: true, force: true }); process.exit(failed ? 1 : 0); }, 300);
