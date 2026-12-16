// Refinement 14.2: the conversational orb on every surface. Captures (landing, Today, Atlas, the
// conversation in talk/result/create, the docked row) and lifecycle checks: which orb animations run
// where, that the preview stays "ready", and that open/minimise/resume never piles up work.
// node tests/product/orb.mjs <outDir> [base=http://127.0.0.1:8010/] [tag=after]
import { launch, open, sleep, key } from '../lib/cdp.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2] || 'test-results/orb';
const base = process.argv[3] || 'http://127.0.0.1:8010/';
const tag = process.argv[4] || 'after';
mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, info = '') => { const l = `${pass ? 'ok  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`; console.log(l); results.push(l); };
const shot = async (b, file) => { const r = await b.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${out}/${tag}-${file}`, Buffer.from(r.data, 'base64')); };
const ev = (b, js) => b.evaluate(js);
const w = (ms) => sleep(ms);
// Play state of the orb artwork's own animations inside each surface ('none' when nothing is attached).
const ANIMS = `(()=>{const s=sel=>[...document.querySelectorAll(sel+' .orb-art img')].filter(i=>i.getClientRects().length).flatMap(i=>i.getAnimations()).map(a=>a.playState);
  const f=a=>a.length?(a.every(x=>x==='running')?'running':a.every(x=>x==='paused')?'paused':'mixed:'+a.join('/')):'none';
  return {talk:f(s('#how-it-works .talk-orb')),today:f(s('#route-today .app-ask-orb')),atlas:f(s('#route-atlas .app-ask-orb')),convo:f(s('.convo-orb')),convoCount:s('.convo-orb').length,state:document.querySelector('.convo-orb')?.dataset.orbState||null,level:document.querySelector('.convo-orb')?.style.getPropertyValue('--orb-level')||''}})()`;
const opt = (b, re) => ev(b, `(()=>{const e=[...document.querySelectorAll('.convo button, .convo a')].find(x=>x.offsetParent&&${re}.test(x.textContent));if(!e)return null;e.click();return e.textContent.trim().slice(0,40)})()`);

const VPS = [
  { name: '1440', width: 1440, height: 900 },
  { name: '390', width: 390, height: 844, mobile: true },
  { name: '320', width: 320, height: 640, mobile: true },
];
for (const vp of VPS) for (const reduced of [false, true]) {
  if (reduced && vp.name === '320') continue;
  const v = vp.name + (reduced ? '-reduced' : '');
  const b = await launch();
  try {
    await b.send('Page.enable');
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__mic=0;if(navigator.mediaDevices){navigator.mediaDevices.getUserMedia=()=>{window.__mic++;return Promise.reject(new Error('blocked'))}}` });
    const voice = [];
    b.on((m) => { if (m.method === 'Network.requestWillBeSent' && !m.params.request.url.startsWith(base) && !/^data:/.test(m.params.request.url)) voice.push(m.params.request.url); });
    await open(b, base + '#home', { ...vp, reduced }); await w(1500);
    const expect = reduced ? 'none' : 'running';

    // Landing: on screen it moves, away it rests.
    await ev(b, `document.querySelector('#how-it-works .talk-orb').scrollIntoView({block:'center'})`); await w(900);
    let a = await ev(b, ANIMS);
    ok(`${v} landing orb on screen: ${expect}`, a.talk === expect, a.talk);
    if (!reduced) await shot(b, `${v}-landing.png`);
    await ev(b, `scrollTo(0,0)`); await w(700);
    a = await ev(b, ANIMS);
    ok(`${v} landing orb off screen: rests`, a.talk === (reduced ? 'none' : 'paused'), a.talk);

    // Today and Atlas panels: on screen and off screen.
    for (const [route, k] of [['#today', 'today'], ['#atlas', 'atlas']]) {
      await ev(b, `location.hash='${route}'`); await w(900);
      await ev(b, `document.querySelector('#route-${k} .app-ask-orb').scrollIntoView({block:'center'})`); await w(800);
      a = await ev(b, ANIMS);
      ok(`${v} ${k} panel orb on screen: ${expect}`, a[k] === expect, a[k]);
      if (!reduced) await shot(b, `${v}-${k}-panel.png`);
      await ev(b, `scrollTo(0, document.documentElement.scrollHeight)`); await w(700);
      a = await ev(b, ANIMS);
      ok(`${v} ${k} panel orb off screen: rests`, a[k] === (reduced ? 'none' : 'paused'), a[k]);
    }

    // The conversation from Today's panel.
    await ev(b, `location.hash='#today'`); await w(800);
    await ev(b, `document.querySelector('#route-today .app-ask-orb').scrollIntoView({block:'center'})`); await w(500);
    await ev(b, `document.querySelector('#route-today [data-open-conversation]').click()`); await w(1400);
    a = await ev(b, ANIMS);
    ok(`${v} conversation open: its orb ${expect}, state ready`, a.convo === expect && a.state === 'ready', JSON.stringify(a));
    ok(`${v} conversation open: the panel orb behind it rests`, a.today === (reduced ? 'none' : 'paused'), a.today);
    if (!reduced) await shot(b, `${v}-convo-talk.png`);
    // Typing and replies never move the orb out of "ready".
    await ev(b, `(()=>{const i=document.querySelector('.convo input[type=text], .convo input:not([type]), .convo textarea');i.value='A quiet story for my child';i.form.requestSubmit()})()`); await w(1600);
    a = await ev(b, ANIMS);
    ok(`${v} typed reply: still ready, no level`, a.state === 'ready' && !a.level, JSON.stringify(a));
    await ev(b, `document.querySelector('[data-convo="end"]').click()`); await w(900);
    await ev(b, `document.querySelector('#route-today [data-open-conversation]').click()`); await w(1400);
    await opt(b, '/Train trip/'); await w(1800);
    a = await ev(b, ANIMS);
    ok(`${v} result layout: still ready, orb ${expect}`, a.state === 'ready' && a.convo === expect && (await ev(b, `document.querySelector('.convo').dataset.layout`)) === 'result', JSON.stringify(a));
    if (!reduced) await shot(b, `${v}-convo-result.png`);
    await ev(b, `document.querySelector('[data-convo="end"]').click()`); await w(900);
    await ev(b, `document.querySelector('#route-today [data-open-conversation]').click()`); await w(1400);
    await opt(b, '/^Birthday$/'); await w(1800);
    await opt(b, '/pirate/i'); await w(1800);
    await opt(b, '/Start our pirate/i'); await w(2200);
    const layout = await ev(b, `document.querySelector('.convo').dataset.layout`);
    a = await ev(b, ANIMS);
    ok(`${v} workspace layout: still ready`, layout === 'create' && a.state === 'ready', `${layout} ${JSON.stringify(a)}`);
    if (!reduced) await shot(b, `${v}-convo-create.png`);
    // The orb does not sit on the canvas, replies or field.
    const overlap = await ev(b, `(()=>{const o=document.querySelector('.convo-orb');if(!o.getClientRects().length)return 'hidden';const r=o.getBoundingClientRect();const hit=[...document.querySelectorAll('.convo-canvas, .convo-options button, .convo-form, .convo-line')].filter(e=>e.getClientRects().length).filter(e=>{const q=e.getBoundingClientRect();return q.left<r.right-1&&q.right>r.left+1&&q.top<r.bottom-1&&q.bottom>r.top+1}).map(e=>e.className);return hit.join(',')})()`);
    ok(`${v} workspace: orb clear of canvas, replies and field`, overlap === '' || overlap === 'hidden', overlap);

    // Minimise / resume five times: history kept, one set of animations, nothing left running hidden.
    const before = await ev(b, `document.querySelector('.convo').textContent.replace(/\\s+/g,' ')`);
    for (let i = 0; i < 5; i++) {
      await ev(b, `document.querySelector('[data-convo="minimise"]').click()`); await w(900);
      if (i === 0) {
        a = await ev(b, ANIMS);
        ok(`${v} minimised: conversation orb does no work`, a.convo === 'none', JSON.stringify(a));
        if (!reduced) await shot(b, `${v}-docked.png`);
        const dock = await ev(b, `(()=>{const d=document.querySelector('#bar-convo');const t=d.innerText.replace(/\\s+/g,' ');return {shown:!d.hidden,text:t,claims:/listen|record|think|process|speak/i.test(t)}})()`);
        ok(`${v} docked row: shown, claims no listening or processing`, dock.shown && !dock.claims, dock.text);
      }
      await ev(b, `document.querySelector('#bar-convo-resume').click()`); await w(1100);
    }
    a = await ev(b, ANIMS);
    const after = await ev(b, `document.querySelector('.convo').textContent.replace(/\\s+/g,' ')`);
    const imgs = await ev(b, `document.querySelectorAll('.convo-orb .orb-art img').length`);
    const n = await ev(b, `document.querySelectorAll('.convo-orb .orb-art img')[1]?.getAnimations().length ?? 0`);
    ok(`${v} five minimise/resume cycles: same history, one artwork, no stacked animations`, before === after && imgs === 2 && n <= 1 && a.state === 'ready', `imgs ${imgs} petal animations ${n} ${JSON.stringify(a)}`);

    // The portal menu covers the page: the panel orb rests behind it.
    await ev(b, `document.querySelector('[data-convo="end"]').click()`); await w(900);
    await ev(b, `document.querySelector('#route-today .app-ask-orb').scrollIntoView({block:'center'})`); await w(600);
    await ev(b, `document.querySelector('#menu').click()`); await w(900);
    a = await ev(b, ANIMS);
    ok(`${v} menu open: the panel orb rests behind it`, a.today === (reduced ? 'none' : 'paused'), a.today);
    await key(b, 'Escape', 'Escape', 27); await w(700);
    a = await ev(b, ANIMS);
    ok(`${v} menu closed: the panel orb ${expect} again`, a.today === expect, a.today);

    // A backgrounded document rests every orb (visibilitychange; the tab itself stays in front here).
    await ev(b, `Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'))`); await w(400);
    a = await ev(b, ANIMS);
    ok(`${v} document hidden: orbs rest`, a.today === (reduced ? 'none' : 'paused'), a.today);
    await ev(b, `delete document.hidden;delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))`); await w(400);
    a = await ev(b, ANIMS);
    ok(`${v} document visible again: orbs ${expect}`, a.today === expect, a.today);

    // Tour and story narration never make the conversation "speak".
    await ev(b, `location.hash='#home'`); await w(1000);
    await ev(b, `scrollTo(0,0);document.querySelector('#meet-faraway').click()`); await w(3500);
    await ev(b, `document.querySelector('#nav-ask').click()`); await w(1300);
    a = await ev(b, ANIMS);
    ok(`${v} after the tour played: conversation still ready, no level`, a.state === 'ready' && !a.level, JSON.stringify(a));
    await ev(b, `document.querySelector('[data-convo="end"]').click()`); await w(800);
    ok(`${v} no microphone request`, (await ev(b, 'window.__mic')) === 0);
    ok(`${v} no requests off this site`, !voice.length, voice.slice(0, 3).join(' '));
    ok(`${v} console clean`, !b.logs.length, b.logs.slice(0, 3).join(' | '));
  } finally { b.close(); }
}
writeFileSync(`${out}/${tag}-results.txt`, results.join('\n') + '\n');
console.log(`\n${results.filter((l) => l.startsWith('ok')).length} ok, ${results.filter((l) => l.startsWith('FAIL')).length} FAIL`);
process.exitCode = results.some((r) => r.startsWith('FAIL')) ? 1 : 0;
