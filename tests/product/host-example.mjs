// The design system in a host that is not the preview (design-system/examples/host): another router,
// another player, mount and unmount. What the adoption guide promises is checked here.
// node tests/product/host-example.mjs <outDir> [base=http://127.0.0.1:8010/]
import { launch, open, sleep, key } from '../lib/cdp.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const out = process.argv[2] || 'test-results/host-example';
const base = process.argv[3] || 'http://127.0.0.1:8010/';
const page = `${base}design-system/examples/host/index.html`;
mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, info = '') => { const l = `${pass ? 'ok  ' : 'FAIL'} ${name}${pass || !info ? '' : ' — ' + info}`; console.log(l); results.push(l); };
const COUNT = `window.__live=0;for(const t of [window,document]){const a=t.addEventListener.bind(t),r=t.removeEventListener.bind(t),on=new Map();t.addEventListener=(y,f,o)=>{const s=on.get(y)??on.set(y,new Set()).get(y);if(f&&!s.has(f)){s.add(f);window.__live++}a(y,f,o)};t.removeEventListener=(y,f,o)=>{if(on.get(y)?.delete(f))window.__live--;r(y,f,o)}}`;
for (const [width, height, reduced] of [[1440, 900, false], [390, 844, false], [390, 844, true]]) {
  const v = `${width}${reduced ? ' reduced' : ''}`;
  const b = await launch();
  const js = (s) => b.evaluate(s);
  const shot = async (n) => writeFileSync(`${out}/${width}${reduced ? '-reduced' : ''}-${n}.png`, Buffer.from((await b.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  const click = async (s) => { await js(`document.querySelector(${JSON.stringify(s)}).focus()`); await js(`document.querySelector(${JSON.stringify(s)}).click()`); await sleep(1100); };
  const state = () => js(`({query:location.search,hash:location.hash,open:!document.querySelector('#experience-detail')?.hidden,mode:document.querySelector('#experience-detail')?.dataset.mode||'',inert:document.querySelector('#app').inert,flags:document.documentElement.className,playing:!example.audio.paused,convo:example.parts?.conversation?.state,focus:(document.activeElement.className||document.activeElement.id||'').toString(),over:document.documentElement.scrollWidth-innerWidth})`);
  try {
    await b.send('Page.enable'); await b.send('Page.addScriptToEvaluateOnNewDocument', { source: COUNT });
    await open(b, page, { width, height, mobile: width < 700, reduced }); await sleep(1300);
    let s = await state();
    ok(`${v} mounted: three cards, nothing open, nothing plays`, await js(`document.querySelectorAll('#faraway .app-card').length===3&&getComputedStyle(document.querySelector('.convo')).display==='none'`) && !s.open && !s.playing && !s.inert && s.over <= 0, JSON.stringify(s));
    ok(`${v} the production styles are there`, await js(`(()=>{const c=getComputedStyle(document.querySelector('.app-card')),t=getComputedStyle(document.querySelector('.moment-title'));return parseFloat(c.borderRadius)>8&&/Fraunces/.test(t.fontFamily)&&document.fonts.check('20px "Fraunces Variable"')&&parseFloat(getComputedStyle(document.querySelector('.moment-copy')).marginTop)===6})()`));
    await shot('cards');
    await click('a.app-details'); s = await state();
    ok(`${v} Details: the host's route changes, the detail opens over an inert application`, s.query === '?adventure=paper' && !s.hash && s.open && !s.mode && s.inert, JSON.stringify(s));
    ok(`${v} preparation stands before Play`, await js(`(()=>{const t=document.querySelector('#experience-detail').textContent;return t.indexOf('two sheets of paper')>0&&t.indexOf('two sheets of paper')<t.lastIndexOf('Play')})()`));
    await shot('detail');
    await key(b, 'Escape', 'Escape', 27); await sleep(1100); s = await state();
    ok(`${v} Escape: the host goes back, the page is usable, focus returns to Details`, !s.query && !s.open && !s.inert && /app-details/.test(s.focus) && !s.flags, JSON.stringify(s));
    await click('#faraway .app-card:last-child .moment-foot'); s = await state();
    ok(`${v} an idea without a recording offers no Play, on the card or in the detail, and says so`, s.open && !s.playing && await js(`!document.querySelector('#faraway .app-card:last-child [data-moment], #experience-detail [data-moment]')&&/Only an idea so far/.test(document.querySelector('#experience-detail').textContent)`), JSON.stringify(s));
    await key(b, 'Escape', 'Escape', 27); await sleep(1100);
    await click('a.app-details'); await click('#experience-detail .xd-play'); await sleep(500); s = await state();
    ok(`${v} Play: the host's player plays, the detail becomes the stage`, s.playing && s.mode === 'stage' && await js(`document.querySelector('.xd-panel').dataset.playback==='playing'`), JSON.stringify(s));
    await shot('stage');
    await click('[data-xs=minimise]'); s = await state();
    ok(`${v} minimise: closed and still playing, the card shows it`, !s.open && s.playing && await js(`document.querySelector('#faraway .app-card').dataset.state==='playing'`), JSON.stringify(s));
    await click('#faraway .moment-foot'); s = await state();
    ok(`${v} the card pauses the same player`, !s.playing && await js(`document.querySelector('#faraway .moment-label').textContent==='Resume'`), JSON.stringify(s));
    await click('#faraway .moment-foot'); await click('#ask'); s = await state();
    ok(`${v} the conversation opens and the sound waits`, s.convo === 'open' && !s.playing && s.inert && await js(`document.querySelector('.convo-orb').dataset.orbState==='ready'`), JSON.stringify(s));
    await shot('conversation');
    await js(`example.router.show('shadows')`); await sleep(1300); s = await state();
    ok(`${v} the host's router moves on: conversation aside, one layer open`, s.convo === 'minimised' && s.open && s.inert && await js(`[...document.querySelectorAll('[aria-modal=true]')].filter(e=>e.getClientRects().length).length===1`), JSON.stringify(s));
    await js(`document.querySelector('#experience-detail .xd-play').click()`); await sleep(900);
    const live = await js('window.__live');
    await js('example.leave()'); s = await state();
    ok(`${v} unmounted with a layer open: page given back, no layer, no listener, the host's sound goes on`, !s.inert && !s.flags && s.playing && await js(`!document.querySelector('#experience-detail, .convo')&&!document.querySelector('#faraway').childElementCount&&example.listeners.routes===0&&example.listeners.plays===0`) && (await js('window.__live')) < live, JSON.stringify({ s, live, now: await js('window.__live') }));
    await js(`example.router.leave()`); await sleep(500);
    await js(`(async()=>{await example.mount();example.leave();await example.mount();example.leave();await example.mount()})()`); s = await state();
    ok(`${v} mounted and left again and again: one set of parts`, await js(`document.querySelectorAll('#experience-detail').length===1&&document.querySelectorAll('.convo').length===1&&document.querySelectorAll('#faraway .app-card').length===3&&example.listeners.plays===1`) && (await js('window.__live')) === live, JSON.stringify({ live, now: await js('window.__live') }));
    ok(`${v} no console errors`, !b.logs.length, b.logs.slice(0, 3).join(' | '));
  } catch (e) { ok(`${v} run`, false, e.message); } finally { b.close(); }
}
{ // A deep link: the detail opens by itself and closing it lands on the list.
  const b = await launch();
  try {
    await open(b, `${page}?adventure=shadows`, { width: 1440, height: 900 }); await sleep(1800);
    ok('deep link opens the detail, silent', await b.evaluate(`!document.querySelector('#experience-detail').hidden&&document.querySelector('.xd-panel').textContent.includes('Shadows on the wall')&&example.audio.paused`));
    await key(b, 'Escape', 'Escape', 27); await sleep(1000);
    ok('closing a deep link lands on the list', await b.evaluate(`!location.search&&document.querySelector('#experience-detail').hidden&&!document.querySelector('#app').inert`));
  } finally { b.close(); }
}
writeFileSync(`${out}/results.txt`, results.join('\n') + '\n');
const fails = results.filter((l) => l.startsWith('FAIL')).length;
console.log(`\n${results.length - fails} ok, ${fails} FAIL`);
process.exitCode = fails ? 1 : 0;
