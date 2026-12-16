// Headless Chrome over the DevTools protocol (Node 22's WebSocket, no dependencies). Port 0 and
// DevToolsActivePort, so it never attaches to a Chrome that is already running; a fresh profile each
// time. CHROME=/path/to/chrome points at another one. launch({autoplay: false}) blocks sound that no
// press started.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = process.env.CHROME ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
export async function launch({ autoplay = true } = {}) {
  if (!CHROME) throw new Error('No Chrome found: set CHROME');
  const profile = mkdtempSync(join(tmpdir(), 'faraway-test-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    // A machine without a mouse (a build server) says hover: none, and the hover states would never show.
    // Phones stay phones: open({mobile}) switches to touch.
    '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4',
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--disk-cache-size=1',
    `--autoplay-policy=${autoplay ? 'no-user-gesture-required' : 'document-user-activation-required'}`, 'about:blank'], { stdio: 'ignore' });
  process.once('exit', () => proc.kill('SIGKILL')); // a check that throws leaves no browser behind
  const file = join(profile, 'DevToolsActivePort');
  // The first start on a fresh machine can take a while; a Chrome that has given up says so at once.
  for (let i = 0; i < 600 && !existsSync(file) && proc.exitCode === null; i++) await sleep(100);
  if (!existsSync(file)) throw new Error(`Chrome did not start (${proc.exitCode === null ? 'no answer in 60 s' : `exit ${proc.exitCode}`}): ${CHROME}`);
  const port = readFileSync(file, 'utf8').split('\n')[0];
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(100); } }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pending = new Map(); const listeners = []; const logs = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
    else if (m.method) {
      if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon/.test(m.params.entry.url || '')) logs.push('LOG ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
      listeners.forEach((fn) => fn(m));
    }
  });
  // A browser that stops answering is a failure with a name, not a check that never ends.
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    const late = setTimeout(() => { pending.delete(n); reject(new Error(`${method}: no answer from Chrome in 60 s`)); }, 60e3);
    pending.set(n, { resolve: (r) => { clearTimeout(late); resolve(r); }, reject: (e) => { clearTimeout(late); reject(e); } });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const close = () => { try { ws.close(); } catch {} proc.kill('SIGKILL'); setTimeout(() => rmSync(profile, { recursive: true, force: true }), 300); };
  return { send, evaluate, close, logs, on: (fn) => listeners.push(fn) };
}
export async function open(b, url, { width, height, mobile, reduced, dpr = 1 }) {
  await b.send('Page.enable'); await b.send('Runtime.enable'); await b.send('Log.enable'); await b.send('Network.enable');
  await b.send('Network.setCacheDisabled', { cacheDisabled: true });
  await b.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: !!mobile });
  if (mobile) await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }] });
  let late;
  const loaded = new Promise((r, no) => { late = setTimeout(() => no(new Error(`${url} did not finish loading in 60 s`)), 60e3); b.on((m) => m.method === 'Page.loadEventFired' && r()); });
  loaded.catch(() => {});
  await b.send('Page.navigate', { url }); await loaded; clearTimeout(late);
}
export const key = async (b, k, code, vk) => { for (const type of ['keyDown', 'keyUp']) await b.send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: vk }); };
