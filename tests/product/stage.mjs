// Refinement 14.3: the quiet stage (Experience Detail, mode 'stage'). Real controls, real audio
// element. Variants: The Forest of Lost Colours (play together), Mallow's Missing Moon (quiet).
// node tests/product/stage.mjs <outDir> [base=http://127.0.0.1:8010/]
import { launch, open, sleep, key } from '../lib/cdp.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2] || 'test-results/stage';
const base = process.argv[3] || 'http://127.0.0.1:8010/';
mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, info = '') => { const l = `${pass ? 'ok  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`; console.log(l); results.push(l); };
const w = (ms) => sleep(ms);
const ST = `(()=>{const A=document.querySelector('#audio'),L=document.querySelector('#experience-detail'),P=L.querySelector('.xd-panel');const q=s=>P.querySelector(s);
  return {open:!L.hidden,mode:L.dataset.mode||'detail',pb:P.dataset.playback||'',label:q('.xs-play')?.getAttribute('aria-label')||'',word:q('.xs-play-label')?.textContent||'',
    elapsed:q('[data-xs-elapsed]')?.textContent||'',total:q('[data-xs-total]')?.textContent||'',status:q('.xs-status')?.textContent||'',
    back:q('.xs-back')?!q('.xs-back').hidden:null,stop:q('.xs-stop')?!q('.xs-stop').hidden:null,restart:q('.xd-restart')?!q('.xd-restart').hidden:null,
    src:(A.getAttribute('src')||'').split('/').pop(),paused:A.paused,t:+A.currentTime.toFixed(2),dur:+(A.duration||0).toFixed(1),
    playing:[...document.querySelectorAll('audio,video')].filter(x=>!x.paused).length,hash:location.hash,
    bar:!document.querySelector('#playbar').hidden,barTitle:document.querySelector('#bar-title').textContent,barToggle:document.querySelector('#bar-toggle').getAttribute('aria-label'),
    focus:(document.activeElement.className||document.activeElement.tagName)+'',locked:document.documentElement.classList.contains('xd-locked'),
    title:q('.xs-title')?.textContent||'',type:q('.xs-bar .app-type')?.textContent||'',guide:q('.xs-guide')?.textContent||'',art:(q('.xs-art img')?.getAttribute('src')||'').split('/').pop(),
    openDisclosures:P.querySelectorAll('.xs-more details[open]').length}})()`;
const st = (b) => b.evaluate(ST);
const click = (b, sel) => b.evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return 'missing';e.click();return 'ok'})()`);
// A real (trusted) pointer click, for paths that need user activation.
const realClick = async (b, sel) => {
  const p = await b.evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  await w(120);
  for (const type of ['mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
};
const shot = async (b, f) => { const r = await b.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${out}/${f}.png`, Buffer.from(r.data, 'base64')); };
const LAYOUT = `(()=>{const P=document.querySelector('#experience-detail .xd-panel');const vis=e=>{const d=e.closest('details');return e.getClientRects().length&&!e.closest('[hidden]')&&!(d&&!d.open&&!e.closest('summary'))};
  const ctl=[...P.querySelectorAll('button,input,a[href],summary')].filter(vis);
  const name=e=>(e.getAttribute('aria-label')||e.textContent||'').trim();
  const r=P.querySelector('.xs-player').getBoundingClientRect();
  return {overflow:document.documentElement.scrollWidth-innerWidth,panelOverflow:P.scrollWidth-P.clientWidth,unnamed:ctl.filter(e=>!name(e)&&e.tagName!=='INPUT').length,
    small:ctl.filter(e=>{const q=e.getBoundingClientRect();return e.tagName!=='INPUT'&&(q.height<44||q.width<44)}).map(e=>name(e).slice(0,20)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)),
    playerInView:r.top>=0&&r.bottom<=innerHeight,playerBottom:Math.round(r.bottom),h:innerHeight}})()`;
const ORBS = `[...document.querySelectorAll('#route-today .app-ask-orb img')].reduce((n,i)=>n+i.getAnimations().length,0)`;

const VPS = [
  { name: '1440', width: 1440, height: 900 },
  { name: '390', width: 390, height: 844, mobile: true },
  { name: '320', width: 320, height: 640, mobile: true },
  { name: '1280x640', width: 1280, height: 640 },
  { name: '390-reduced', width: 390, height: 844, mobile: true, reduced: true },
];
for (const vp of VPS) {
  const v = vp.name;
  const full = v === '1440' || v === '390';
  const b = await launch();
  try {
    await open(b, base + '#today', vp); await w(1500);
    // Today with a filter and a scroll place, so minimise can prove it comes back to them.
    await click(b, '#today-filters [data-context="together"]'); await w(500);
    await b.evaluate(`document.querySelector('#today-list a[href="#today/colours"]').scrollIntoView({block:'center',behavior:'instant'})`); await w(400);
    const y0 = await b.evaluate('Math.round(scrollY)');
    const orbs0 = await b.evaluate(ORBS);
    await click(b, '#today-list a[href="#today/colours"]'); await w(1300);
    let s = await st(b);
    const before = await b.evaluate(`!!document.querySelector('#experience-detail .xd-before')&&/clear, safe space/.test(document.querySelector('#experience-detail .xd-before').textContent)`);
    ok(`${v} colours detail: preparation shown before playback, nothing playing`, s.open && s.mode === 'detail' && before && !s.src, JSON.stringify({ mode: s.mode, src: s.src }));
    // Play from the detail: same audio, the stage takes over.
    await realClick(b, '#experience-detail .xd-play'); await w(2600);
    s = await st(b);
    ok(`${v} Play adventure → the stage, playing colours.mp3, one audio`, s.mode === 'stage' && s.pb === 'playing' && s.src === 'colours.mp3' && !s.paused && s.playing === 1 && s.hash === '#today/colours', JSON.stringify(s));
    ok(`${v} stage content: play together, title, picture, grown-up line, real length 5:38`, /Play together/.test(s.type) && s.title === 'The Forest of Lost Colours' && s.art === 'leaf-grove.webp' && /clear, safe space/.test(s.guide) && s.total === '5:38' && Math.abs(s.dur - 338.2) < 1, JSON.stringify({ type: s.type, art: s.art, total: s.total, dur: s.dur }));
    ok(`${v} focus on the stage's player; Pause named; page locked; disclosures closed`, s.focus === 'xs-play' && s.label === 'Pause The Forest of Lost Colours' && s.locked && s.openDisclosures === 0, JSON.stringify({ focus: s.focus, label: s.label }));
    const L = await b.evaluate(LAYOUT);
    ok(`${v} stage: no sideways scroll, controls named, targets ≥ 44px, player on the first screen`, L.overflow <= 0 && L.panelOverflow <= 0 && !L.unnamed && !L.small.length && (L.playerInView || v === '1280x640' || v === '320'), JSON.stringify(L));
    if (full || v === '320' || v === '1280x640') await shot(b, `${v}-colours-playing`);
    // Pause / resume with the stage's own button; the shared bar agrees.
    await click(b, '.xs-play'); await w(500);
    s = await st(b);
    const t1 = s.t; await w(600);
    const t2 = (await st(b)).t;
    ok(`${v} pause: Resume shown, playhead held, shared player agrees`, s.pb === 'paused' && s.word === 'Resume' && s.paused && t1 === t2 && s.barToggle === 'Play audio', JSON.stringify({ pb: s.pb, word: s.word, t1, t2, bar: s.barToggle }));
    if (full) await shot(b, `${v}-colours-paused`);
    // Seek while paused: the playhead moves, it stays paused.
    await b.evaluate(`(()=>{const r=document.querySelector('.xs-seek');r.value='500';r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))})()`); await w(900);
    s = await st(b);
    ok(`${v} seek to half-way while paused: there, still paused`, Math.abs(s.t - 169) < 2 && s.paused && s.pb === 'paused' && s.elapsed === '2:49', JSON.stringify({ t: s.t, pb: s.pb, elapsed: s.elapsed }));
    await click(b, '.xs-play'); await w(900);
    s = await st(b);
    ok(`${v} resume: plays on from there`, s.pb === 'playing' && !s.paused && s.t > 169, JSON.stringify({ pb: s.pb, t: s.t }));
    // Start again.
    await click(b, '.xd-restart'); await w(1000);
    s = await st(b);
    ok(`${v} Start again: from the beginning, playing`, s.t < 2.5 && !s.paused, JSON.stringify({ t: s.t }));
    // Minimise: back to Today, same filter and place, audio goes on, player bar shows it.
    await click(b, '.xs-minimise'); await w(1200);
    s = await st(b);
    const back = await b.evaluate(`({y:Math.round(scrollY),filter:document.querySelector('#today-filters [aria-pressed=true]')?.dataset.context,card:document.querySelector('#today-list [data-moment="colours"]')?.closest('[data-moment-item],.moment')?.dataset.state})`);
    ok(`${v} Minimise: Today, filter and place kept, still playing, bar shows it, page unlocked`, !s.open && s.hash === '#today' && !s.paused && s.bar && s.barTitle === 'The Forest of Lost Colours' && back.filter === 'together' && Math.abs(back.y - y0) < 4 && back.card === 'playing' && !s.locked, JSON.stringify({ ...back, y0, hash: s.hash, bar: s.bar }));
    ok(`${v} Minimise: focus back on the card's Details`, /app-details/.test(s.focus), s.focus);
    ok(`${v} the Ask panel's orb kept its animations (nothing cancelled)`, (await b.evaluate(ORBS)) === orbs0, `${orbs0} → ${await b.evaluate(ORBS)}`);
    if (full) await shot(b, `${v}-colours-minimised`);
    // Reopen from the player: same track, same place, not restarted.
    const tBefore = (await st(b)).t;
    await click(b, vp.mobile ? '#bar-open-title' : '#bar-open'); await w(1200);
    s = await st(b);
    ok(`${v} Open adventure: the stage again, same track, not restarted`, s.open && s.mode === 'stage' && s.src === 'colours.mp3' && s.t >= tBefore && s.playing === 1, JSON.stringify({ mode: s.mode, t: s.t, tBefore }));
    if (full) await shot(b, `${v}-colours-reopened`);
    // Paused stays paused when reopened.
    await click(b, '.xs-play'); await w(400);
    await key(b, 'Escape', 'Escape', 27); await w(1000);
    s = await st(b);
    ok(`${v} Escape: closes, playback as it was (paused), nothing restarted`, !s.open && s.paused && s.src === 'colours.mp3', JSON.stringify({ open: s.open, paused: s.paused }));
    await click(b, vp.mobile ? '#bar-open-title' : '#bar-open'); await w(1100);
    s = await st(b);
    ok(`${v} reopened while paused: still paused, Resume`, s.mode === 'stage' && s.paused && s.word === 'Resume', JSON.stringify({ pb: s.pb, word: s.word }));
    // Ended: Replay and Back to browsing; no Stop, no next.
    await b.evaluate(`(()=>{const A=document.querySelector('#audio');A.currentTime=A.duration-1.2;A.play()})()`); await w(2600);
    s = await st(b);
    ok(`${v} ended: Replay, Back to browsing, Save; no Stop, no Start again; said once`, s.pb === 'ended' && s.word === 'Replay' && s.back && !s.stop && !s.restart && /Finished/.test(s.status) && s.elapsed === s.total, JSON.stringify({ pb: s.pb, word: s.word, back: s.back, stop: s.stop, status: s.status, el: s.elapsed }));
    const nothingNext = await b.evaluate(`(()=>{const A=document.querySelector('#audio');return A.paused&&(A.getAttribute('src')||'').endsWith('colours.mp3')})()`);
    ok(`${v} ended: no autoplay of anything else`, nothingNext);
    if (full) await shot(b, `${v}-colours-ended`);
    await click(b, '.xs-play'); await w(1200);
    s = await st(b);
    ok(`${v} Replay: from the start`, s.pb === 'playing' && s.t < 3, JSON.stringify({ pb: s.pb, t: s.t }));
    // Tab stays in the stage.
    let out1 = '';
    for (let i = 0; i < 14; i++) { await key(b, 'Tab', 'Tab', 9); const inside = await b.evaluate(`document.querySelector('#experience-detail .xd-panel').contains(document.activeElement)`); if (!inside) { out1 = await b.evaluate('document.activeElement.outerHTML.slice(0,60)'); break; } }
    ok(`${v} Tab stays in the stage`, !out1, out1);
    // Stop: stops and leaves; the bar goes; focus somewhere sensible.
    await click(b, '.xs-stop'); await w(1100);
    s = await st(b);
    ok(`${v} Stop: playback stopped, stage closed, bar gone, page unlocked`, !s.open && !s.src && s.paused && !s.bar && !s.locked, JSON.stringify({ open: s.open, src: s.src, bar: s.bar }));

    // The quiet variant, from Back on the detail route.
    await click(b, '#today-filters [data-context="all"]'); await w(400);
    await click(b, '#today-list a[href="#today/moon"]'); await w(1200);
    await realClick(b, '#experience-detail .xd-play'); await w(2400);
    s = await st(b);
    ok(`${v} moon: quiet listening stage, studio-forest, stay-nearby line, transcript folded`, s.mode === 'stage' && /Quiet listening/.test(s.type) && s.art === 'studio-forest.webp' && /stays nearby/.test(s.guide) && s.openDisclosures === 0 && s.src === 'moon.mp3' && s.total === '5:45', JSON.stringify({ type: s.type, art: s.art, guide: s.guide, total: s.total }));
    if (full || v === '390-reduced') await shot(b, `${v}-moon-playing`);
    await b.evaluate('history.back()'); await w(1100);
    s = await st(b);
    ok(`${v} Back on the stage: closes to Today, moon goes on`, !s.open && s.hash === '#today' && !s.paused && s.src === 'moon.mp3', JSON.stringify({ hash: s.hash, paused: s.paused }));
    // The card's own Play stays in place (no stage), and takes over from the moon.
    await realClick(b, '#today-list [data-moment="market"]'); await w(1800);
    s = await st(b);
    ok(`${v} card Play: plays in place, no stage, one audio`, !s.open && s.src === 'market.mp3' && !s.paused && s.playing === 1, JSON.stringify({ open: s.open, src: s.src }));
    await realClick(b, '#bar-stop'); await w(600);
    // A direct link never plays by itself and opens the detail, not the stage.
    await b.evaluate(`location.replace(${JSON.stringify(base + '#today/colours')});location.reload()`); await w(2200);
    s = await st(b);
    ok(`${v} reload on #today/colours: the detail, nothing playing`, s.open && s.mode === 'detail' && !s.src, JSON.stringify({ mode: s.mode, src: s.src }));
    await key(b, 'Escape', 'Escape', 27); await w(800);
    ok(`${v} console clean`, !b.logs.length, b.logs.slice(0, 4).join(' | '));
  } finally { b.close(); }
}

// ---------- Coordination with the tour, a greeting, the conversation dock; other flows ----------
{
  const b = await launch();
  try {
    await open(b, base + '#home', { width: 1440, height: 900 }); await w(1500);
    await realClick(b, '#meet-faraway'); await w(2500);
    await b.evaluate(`location.hash='#today/moon'`); await w(1300);
    await realClick(b, '#experience-detail .xd-play'); await w(2200);
    let s = await st(b);
    ok('tour → experience: the stage plays moon, one audio', s.mode === 'stage' && s.src === 'moon.mp3' && s.playing === 1, JSON.stringify({ src: s.src, playing: s.playing }));
    await click(b, '.xs-minimise'); await w(1100);
    const resume = await b.evaluate(`!document.querySelector('#bar-tour-resume').hidden`);
    ok('after minimise: Resume tour still offered', resume);
    // A greeting on Our World takes over; the stage of the moon is not opened by it.
    await b.evaluate(`location.hash='#world'`); await w(1100);
    await realClick(b, '#route-world [data-moment="hello-finch"]'); await w(1600);
    s = await st(b);
    ok('character greeting: plays lightly, no stage, one audio', !s.open && /colours/.test(s.src) && s.playing === 1, JSON.stringify({ open: s.open, src: s.src }));
    await realClick(b, '#bar-stop'); await w(500);
    // Conversation dock survives a stage.
    await click(b, '#nav-ask'); await w(1300);
    await click(b, '[data-convo="minimise"]'); await w(1000);
    await b.evaluate(`location.hash='#today/colours'`); await w(1300);
    await realClick(b, '#experience-detail .xd-play'); await w(2000);
    s = await st(b);
    const dockHidden = await b.evaluate(`document.querySelector('#playbar').getBoundingClientRect().top>=innerHeight||getComputedStyle(document.querySelector('#experience-detail')).zIndex>getComputedStyle(document.querySelector('#playbar')).zIndex`);
    ok('conversation docked + stage: stage plays, the bar sits under the stage', s.mode === 'stage' && !s.paused && dockHidden, JSON.stringify({ mode: s.mode }));
    await click(b, '.xs-minimise'); await w(1100);
    const dock = await b.evaluate(`({dock:!document.querySelector('#bar-convo').hidden,claims:/listening|recording/i.test(document.querySelector('#bar-convo').textContent)})`);
    ok('after minimise: the conversation still waits in the bar, claiming nothing', dock.dock && !dock.claims, JSON.stringify(dock));
    // Other flows untouched: travel pack link, Our World story Details, favourites.
    await realClick(b, '#bar-stop'); await w(400);
    await b.evaluate(`location.hash='#train'`); await w(900);
    ok('travel pack page still a pack (no stage, downloads there)', await b.evaluate(`!!document.querySelector('#route-train:not([hidden]) [data-media-file="trainPack"]')&&document.querySelector('#experience-detail').hidden`));
    await b.evaluate(`location.hash='#world/moon'`); await w(1200);
    s = await st(b);
    ok('Our World Details: the detail (not the stage) until Listen is pressed', s.open && s.mode === 'detail' && !s.src, JSON.stringify({ mode: s.mode }));
    await realClick(b, '#experience-detail .xd-play'); await w(2000);
    s = await st(b);
    ok('Our World Listen → stage', s.mode === 'stage' && s.src === 'moon.mp3', JSON.stringify({ mode: s.mode, src: s.src }));
    await click(b, '.xd-save'); await w(300);
    const saved = await b.evaluate(`JSON.parse(localStorage.getItem('lgf-v3-preview')||'{}').saved||[]`);
    ok('Save on the stage: kept in favourites', saved.includes('moon'), JSON.stringify(saved));
    await click(b, '.xs-minimise'); await w(1000);
    ok('minimised from Our World: #world, playing', await b.evaluate(`location.hash==='#world'&&!document.querySelector('#audio').paused`));
    ok('coordination console clean', !b.logs.length, b.logs.slice(0, 4).join(' | '));
  } finally { b.close(); }
}

// ---------- Blocked and missing audio ----------
{
  const b = await launch({ autoplay: false });
  try {
    await open(b, base + '#today/colours', { width: 390, height: 844, mobile: true }); await w(1600);
    // An untrusted click: the browser refuses to play.
    await click(b, '#experience-detail .xd-play'); await w(1800);
    let s = await st(b);
    ok('blocked playback: the stage says so and offers Play (no pause shown)', s.mode === 'stage' && s.pb === 'blocked' && s.word === 'Play' && /Press play/.test(s.status) && s.paused, JSON.stringify({ pb: s.pb, word: s.word, status: s.status }));
    await shot(b, '390-blocked');
    await realClick(b, '.xs-play'); await w(1500);
    s = await st(b);
    ok('blocked → a real press plays', s.pb === 'playing' && !s.paused, JSON.stringify({ pb: s.pb }));
  } finally { b.close(); }
  const b2 = await launch();
  try {
    await b2.send('Network.enable'); await b2.send('Network.setBlockedURLs', { urls: ['*colours.mp3*'] });
    await open(b2, base + '#today/colours', { width: 1440, height: 900 }); await w(1500);
    await realClick(b2, '#experience-detail .xd-play'); await w(2500);
    const s = await st(b2);
    ok('missing audio: honest message, a way back, no pause, no exception', s.mode === 'stage' && s.pb === 'error' && /unavailable/.test(s.status) && s.back && s.word === 'Try again' && !b2.logs.some((l) => l.startsWith('EXCEPTION')), JSON.stringify({ pb: s.pb, status: s.status, back: s.back }));
    await shot(b2, '1440-missing');
    await click(b2, '.xs-back'); await w(900);
    ok('missing audio: Back to browsing closes', !(await st(b2)).open);
  } finally { b2.close(); }
}
writeFileSync(`${out}/results.txt`, results.join('\n') + '\n');
console.log(`\n${results.filter((l) => l.startsWith('ok')).length} ok, ${results.filter((l) => l.startsWith('FAIL')).length} FAIL`);
process.exitCode = results.some((r) => r.startsWith('FAIL')) ? 1 : 0;
