// Refinement 13.1: Today checks and review captures.
// node tests/product/today.mjs <outDir> [base=http://127.0.0.1:8010/]   (8010 serves HTTP Range, so audio can seek)
import { launch, open, sleep, key } from '../lib/cdp.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2] || 'test-results/today';
const base = process.argv[3] || 'http://127.0.0.1:8010/';
mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, info = '') => { console.log(pass ? 'ok  ' : 'FAIL', name, pass ? '' : info); results.push(`${pass ? 'ok  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };
async function shot(b, file, { full = false, el = null } = {}) {
  let clip;
  if (el) clip = await b.evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(el)}).getBoundingClientRect();return {x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height,scale:1}})()`);
  else if (full) clip = await b.evaluate('({x:0,y:0,width:innerWidth,height:document.documentElement.scrollHeight,scale:1})');
  const r = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, ...(clip ? { clip } : {}) });
  writeFileSync(`${out}/${file}`, Buffer.from(r.data, 'base64'));
}
const imagesReady = `Promise.all([...document.querySelectorAll('#route-today img')].map(i=>i.complete&&i.naturalWidth?1:new Promise(r=>{i.onload=i.onerror=r}))).then(()=>document.fonts.ready).then(()=>1)`;
const click = (b, sel) => b.evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return 'missing';e.scrollIntoView({block:'center',behavior:'instant'});e.click();return 'ok'})()`);
const realClick = async (b, sel) => {
  const p = await b.evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  await sleep(150);
  for (const type of ['mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
};

for (const vp of [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844, mobile: true }]) {
  const b = await launch();
  try {
    await open(b, base + '#today', { width: vp.width, height: vp.height, mobile: vp.mobile });
    await b.evaluate('localStorage.clear()');
    const reloaded = new Promise((r) => b.on((m) => m.method === 'Page.loadEventFired' && r()));
    await b.send('Page.reload', { ignoreCache: true }); await reloaded;
    console.log(vp.name, 'loaded');
    await b.evaluate(imagesReady); await sleep(600);
    const v = vp.name;

    // Default
    await shot(b, `${v}-today-default.png`, { full: true });
    await shot(b, `${v}-today-first-screen.png`);
    const def = await b.evaluate(`({cards:document.querySelectorAll('#today-list > li.app-card').length, cols:getComputedStyle(document.querySelector('#today-list')).gridTemplateColumns.split(' ').length, count:document.querySelector('#today-count').textContent, back:!!document.querySelector('#route-today .back'), oldPanel:!!document.querySelector('#route-today .detail'), small:[...document.querySelectorAll('#route-today *')].filter(e=>e.offsetParent&&e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)<14).map(e=>e.className||e.tagName), overflow:document.documentElement.scrollWidth>innerWidth})`);
    ok(`${v} four cards`, def.cards === 4, `${def.cards}`);
    ok(`${v} grid columns`, def.cols === (vp.mobile ? 1 : 2), `${def.cols}`);
    ok(`${v} no Back Home, no old white panel`, !def.back && !def.oldPanel);
    ok(`${v} nothing under 14px`, def.small.length === 0, def.small.join(','));
    ok(`${v} no sideways scroll`, !def.overflow);
    const foot = await b.evaluate(`[...document.querySelectorAll('#today-list .app-foot')].map(f=>Math.round(f.getBoundingClientRect().top))`);
    if (!vp.mobile) ok(`${v} footers aligned per row`, foot[0] === foot[1] && foot[2] === foot[3], foot.join(','));

    // Header
    const head = await b.evaluate(`({landing:!document.querySelector('.nav-landing').hidden, app:getComputedStyle(document.querySelector('.nav-app')).display, current:document.querySelector('.nav-app [aria-current]')?.textContent})`);
    ok(`${v} product header on Today`, !head.landing && (vp.mobile ? head.app === 'none' : head.app === 'flex') && head.current === 'Today', JSON.stringify(head));

    // Category filter
    await click(b, '[data-context=quiet]'); await sleep(300);
    const q = await b.evaluate(`({titles:[...document.querySelectorAll('#today-list .moment-title')].map(t=>t.textContent), pressed:document.querySelector('[data-context=quiet]').getAttribute('aria-pressed'), count:document.querySelector('#today-count').textContent})`);
    ok(`${v} Quiet moments filter`, q.titles.join() === 'Mallow’s Missing Moon' && q.pressed === 'true', JSON.stringify(q));
    await click(b, '[data-context=together]'); await sleep(300);
    await b.evaluate(imagesReady);
    await b.evaluate(`window.scrollTo({top:document.querySelector('.app-discover').getBoundingClientRect().top+scrollY-(innerWidth<721?72:96),behavior:'instant'})`); await sleep(300);
    await shot(b, `${v}-today-filtered-play-together.png`);
    const t = await b.evaluate(`[...document.querySelectorAll('#today-list .moment-title')].map(t=>t.textContent).join(' | ')`);
    ok(`${v} Play together filter`, t === 'The Forest of Lost Colours | Finch at the Fruit Market', t);
    await click(b, '[data-context=travel]'); await sleep(200);
    ok(`${v} On the go filter`, (await b.evaluate(`[...document.querySelectorAll('#today-list .moment-title')].map(t=>t.textContent).join()`)) === 'Little railway explorers');
    await click(b, '[data-context=all]'); await sleep(200);

    // Filters: the age
    await realClick(b, '#today-filter-toggle'); await sleep(350);
    const open1 = await b.evaluate(`({hidden:document.querySelector('#today-filter-panel').hidden, exp:document.querySelector('#today-filter-toggle').getAttribute('aria-expanded'), focus:document.activeElement.textContent})`);
    ok(`${v} Filters opens, focus inside`, !open1.hidden && open1.exp === 'true' && open1.focus === 'Any age', JSON.stringify(open1));
    await realClick(b, '#today-filter-panel [data-age="4"]'); await sleep(300);
    const age = await b.evaluate(`({stored:JSON.parse(localStorage.getItem('lgf-v3-preview')).age, badge:document.querySelector('#today-filter-badge').textContent, note:document.querySelector('#age-note').textContent, open:!document.querySelector('#today-filter-panel').hidden})`);
    ok(`${v} age 4 stored and shown`, age.stored === 4 && age.badge === 'Age 4' && age.open, JSON.stringify(age));
    await b.evaluate(`document.querySelector('.app-discover').scrollIntoView({block:'start',behavior:'instant'})`); await sleep(200);
    await shot(b, `${v}-today-age-filter-open.png`);
    await key(b, 'Escape', 'Escape', 27); await sleep(200);
    const esc = await b.evaluate(`({hidden:document.querySelector('#today-filter-panel').hidden, focus:document.activeElement.id})`);
    ok(`${v} Escape closes Filters, focus back on the toggle`, esc.hidden && esc.focus === 'today-filter-toggle', JSON.stringify(esc));
    await realClick(b, '#today-filter-toggle'); await sleep(200);
    await realClick(b, '#today-title'); await sleep(200);
    ok(`${v} click outside closes Filters`, await b.evaluate(`document.querySelector('#today-filter-panel').hidden`));

    // Playback in place
    await realClick(b, '#today-list [data-moment=moon]');
    await sleep(2500);
    const play = await b.evaluate(`({state:document.querySelector('#today-list [data-moment=moon]').closest('.app-card').dataset.state, label:document.querySelector('#today-list [data-moment=moon] .moment-label').textContent, bar:!document.querySelector('#playbar').hidden, title:document.querySelector('#bar-title').textContent, time:document.querySelector('#today-list [data-moment=moon] .moment-time').textContent, view:location.hash})`);
    ok(`${v} Listen plays in place, card shows it`, play.state === 'playing' && play.label === 'Pause' && play.bar && play.view === '#today', JSON.stringify(play));
    await b.evaluate(`document.querySelector('#today-list [data-moment=moon]').closest('.app-card').scrollIntoView({block:'center',behavior:'instant'})`); await sleep(400);
    await shot(b, `${v}-today-playing.png`);
    // One at a time
    await realClick(b, '#today-list [data-moment=colours]'); await sleep(1500);
    const two = await b.evaluate(`[...document.querySelectorAll('#today-list .app-card')].map(c=>c.dataset.state||'-').join()`);
    ok(`${v} only one plays`, two.split(',').filter(s => s === 'playing').length === 1 && two.startsWith('playing'), two);
    await realClick(b, '#today-list [data-moment=colours]'); await sleep(400);
    const paused = await b.evaluate(`({state:document.querySelector('#today-list [data-moment=colours]').closest('.app-card').dataset.state,label:document.querySelector('#today-list [data-moment=colours] .moment-label').textContent})`);
    ok(`${v} pause, then Resume`, paused.state === 'paused' && paused.label === 'Resume', JSON.stringify(paused));
    // Filter keeps the state
    await click(b, '[data-context=together]'); await sleep(300);
    ok(`${v} re-rendered card keeps paused state`, (await b.evaluate(`document.querySelector('#today-list [data-moment=colours]').closest('.app-card').dataset.state`)) === 'paused');
    await click(b, '[data-context=all]'); await sleep(200);
    await realClick(b, '#today-list [data-moment=colours]'); await sleep(800);

    // Ask Faraway: the one conversation; audio waits
    await realClick(b, '.app-ask-cta'); await sleep(1400);
    const convo = await b.evaluate(`({open:!!document.querySelector('.convo:not([hidden])'), paused:document.querySelector('#audio').paused})`);
    ok(`${v} Ask Faraway opens the conversation, audio pauses`, convo.open && convo.paused, JSON.stringify(convo));
    if (!vp.mobile) await shot(b, `${v}-ask-faraway-open.png`);
    await key(b, 'Escape', 'Escape', 27); await sleep(1200);
    const min = await b.evaluate(`({bar:!document.querySelector('#bar-convo').hidden, hash:location.hash})`);
    ok(`${v} Escape minimises into the bar`, min.bar && min.hash === '#today', JSON.stringify(min));
    await realClick(b, '.app-ask-cta'); await sleep(1200);
    ok(`${v} Ask Faraway resumes the minimised conversation`, await b.evaluate(`!!document.querySelector('.convo:not([hidden])')`));
    await b.evaluate(`document.querySelector('#bar-convo-end')?.click()`);
    await key(b, 'Escape', 'Escape', 27); await sleep(1200);
    await b.evaluate(`document.querySelector('#bar-convo-end')?.click()`); await sleep(600);
    await b.evaluate(`document.querySelector('#bar-stop')?.click()`); await sleep(300);

    // Details and back: same place, same card
    await b.evaluate(`document.querySelector('#today-list [href="#train"]').scrollIntoView({block:'center',behavior:'instant'})`); await sleep(300);
    const y0 = await b.evaluate('scrollY');
    await realClick(b, '#today-list [href="#train"]'); await sleep(700);
    const exp = await b.evaluate(`({hash:location.hash, current:document.querySelector('.nav-app [aria-current]')?.textContent+':'+document.querySelector('.nav-app [aria-current]')?.getAttribute('aria-current')})`);
    ok(`${v} the pack opens its page`, exp.hash === '#train', JSON.stringify(exp));
    ok(`${v} Today stays marked under the pack`, exp.current === 'Today:true', exp.current);
    await b.evaluate('history.back()'); await sleep(900);
    const back = await b.evaluate(`({y:scrollY, focus:document.activeElement.getAttribute('href'), filter:document.querySelector('#today-filters [aria-pressed=true]').textContent})`);
    ok(`${v} back to Today restores place and focus`, Math.abs(back.y - y0) < 4 && back.focus === '#train', `${y0} → ${JSON.stringify(back)}`);

    // Other routes: the product header
    for (const r of ['atlas', 'world', 'my', 'train', 'create', 'experience/moon']) {
      await b.evaluate(`location.hash='${r}'`); await sleep(600);
      const h = await b.evaluate(`({landing:document.querySelector('.nav-landing').hidden, app:document.querySelector('.nav-app').hidden, cur:document.querySelector('.nav-app [aria-current]')?.textContent||''})`);
      const want = { atlas: 'Atlas of Play', world: 'Our World', my: 'My Faraway', train: 'My Faraway', create: '', 'experience/moon': 'Today' }[r];
      ok(`${v} #${r}: product header`, h.landing && !h.app && h.cur === want, JSON.stringify(h));
      if (!vp.mobile && (r === 'atlas' || r === 'my')) await shot(b, `${v}-header-${r}.png`);
    }
    // Home: the landing header as before
    await b.evaluate(`location.hash='home'`); await sleep(800);
    const home = await b.evaluate(`({landing:document.querySelector('.nav-landing').hidden, app:document.querySelector('.nav-app').hidden})`);
    ok(`${v} #home: landing anchors`, !home.landing && home.app, JSON.stringify(home));
    if (!vp.mobile) {
      await b.evaluate(`document.querySelector('#beyond').scrollIntoView({block:'start',behavior:'instant'})`); await sleep(1500);
      const spy = await b.evaluate(`document.querySelector('.nav-landing [aria-current]')?.textContent || ''`);
      ok(`${v} landing scroll spy`, spy === 'Beyond the screen', spy);
    }
    ok(`${v} console clean`, b.logs.length === 0, b.logs.join(' | '));
  } finally { b.close(); }
}
console.log(`${results.filter((r) => r.startsWith('ok')).length} ok, ${results.filter((r) => r.startsWith('FAIL')).length} FAIL`);
process.exitCode = results.some((r) => r.startsWith('FAIL')) ? 1 : 0;
