// The core paths in WebKit, Safari's engine. Not Safari, not iOS: a real device is still needed.
// Optional, because it brings its own browser. Once:
//   npm install --no-save playwright && npx playwright install webkit
//   npm run test:webkit            (at=https://…/ for a deployed copy)
import { serve } from '../design-system/tools/serve.mjs';
const { webkit } = await import('playwright').catch(() => { console.error('Playwright is not installed. See the top of tests/webkit.mjs.'); process.exit(2); });
const server = process.env.at ? null : await serve('.', 8013);
const BASE = process.env.at ?? 'http://127.0.0.1:8013/';
const b = await webkit.launch();
let ok = 0, bad = 0; const t = (n, p, i = '') => { p ? ok++ : bad++; console.log(p ? 'ok  ' : 'FAIL', n, p ? '' : i); };
for (const [w, h, touch] of [[1440, 900, false], [390, 844, true]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  for (const r of ['home', 'today', 'atlas', 'world', 'my', 'create', 'train', 'characters']) {
    await p.goto(BASE + '#' + r); await p.reload(); await p.waitForTimeout(900);
    const d = await p.evaluate(() => ({ o: document.documentElement.scrollWidth - innerWidth, r: [...document.querySelectorAll('.route')].filter(x => !x.hidden).length, broken: [...document.images].filter(i => i.complete && !i.naturalWidth && i.getClientRects().length).length, pills: [...document.querySelectorAll('.fw-listen')].every(x => x.querySelector('button')) }));
    t(`${w} #${r}`, d.o <= 0 && d.r === 1 && !d.broken && d.pills, JSON.stringify(d));
  }
  await p.goto(BASE + '#today'); await p.reload(); await p.waitForTimeout(900);
  await p.click('#today-list a[href="#today/moon"]'); await p.waitForTimeout(900);
  t(`${w} detail: named, modal, page inert`, await p.evaluate(() => { const q = document.querySelector('#experience-detail .xd-panel'); return q.getAttribute('aria-modal') === 'true' && document.getElementById(q.getAttribute('aria-labelledby')).textContent.includes('Moon') && document.querySelector('#main').inert; }));
  await p.click('#experience-detail .xd-play'); await p.waitForTimeout(2500);
  const s = await p.evaluate(() => { const A = document.querySelector('#audio'); return { mode: document.querySelector('#experience-detail').dataset.mode, pb: document.querySelector('.xd-panel').dataset.playback, t: A.currentTime, err: A.error?.message, focus: document.activeElement.className }; });
  t(`${w} stage opens and plays`, s.mode === 'stage' && s.pb === 'playing' && s.t > 0.3, JSON.stringify(s));
  await p.keyboard.press('Escape'); await p.waitForTimeout(800);
  t(`${w} Escape: closed, page usable, player there`, await p.evaluate(() => document.querySelector('#experience-detail').hidden && !document.querySelector('#main').inert && !document.querySelector('#playbar').hidden));
  await p.click('#nav-ask'); await p.waitForTimeout(1200);
  t(`${w} conversation opens, sound waits, orb ready and moving`, await p.evaluate(() => !document.querySelector('.convo').hidden && document.querySelector('#audio').paused && document.querySelector('.convo-orb').dataset.orbState === 'ready' && document.querySelectorAll('.convo-orb img')[1].getAnimations().length === 1));
  await p.click('[data-convo="minimise"]'); await p.waitForTimeout(1200);
  t(`${w} docked`, await p.evaluate(() => !document.querySelector('#bar-convo').hidden));
  await p.click('#menu'); await p.waitForTimeout(800);
  t(`${w} menu`, await p.evaluate(() => document.querySelector('#navlinks').classList.contains('open') && document.querySelector('#main').inert));
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  t(`${w} no errors`, !errs.length, errs.slice(0, 3).join(' | '));
  await c.close();
}
await b.close(); server?.close(); server?.closeAllConnections();
console.log(`${ok} ok, ${bad} FAIL`);
process.exitCode = bad ? 1 : 0;
