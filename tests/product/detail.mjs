// Refinement 13.1.1: Experience Detail checks and review captures.
// node tests/product/detail.mjs <outDir> [base=http://127.0.0.1:8010/]   (8010 serves HTTP Range: seeking works)
import { launch, open, sleep, key } from '../lib/cdp.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2] || 'test-results/detail';
const base = process.argv[3] || 'http://127.0.0.1:8010/';
mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, info = '') => { console.log(pass ? 'ok  ' : 'FAIL', name, pass ? '' : info); results.push(`${pass ? 'ok  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };
const shot = async (b, file) => { const r = await b.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${out}/${file}`, Buffer.from(r.data, 'base64')); };
const ev = (b, js) => b.evaluate(js);
const center = async (b, sel) => ev(b, `(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
async function click(b, sel, { scroll = true } = {}) {
  const p = scroll ? await center(b, sel) : await ev(b, `(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  if (!p) throw new Error('missing ' + sel);
  await sleep(120);
  for (const type of ['mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
}
const reload = async (b, url) => {
  const loaded = new Promise((r) => b.on((m) => m.method === 'Page.loadEventFired' && r()));
  await b.send('Page.navigate', { url: 'about:blank' }); await sleep(200);
  const loaded2 = new Promise((r) => b.on((m) => m.method === 'Page.loadEventFired' && r()));
  await b.send('Page.navigate', { url }); await loaded2; void loaded;
  await ev(b, 'document.fonts.ready.then(()=>1)'); await sleep(900);
};
const state = (b) => ev(b, `({open:!document.querySelector('#experience-detail').hidden, hash:location.hash, title:document.querySelector('.xd .xd-title')?.textContent||'', art:document.querySelector('.xd .moment-art')?.getAttribute('src')||'', focusIn:!!document.activeElement.closest('.xd'), focus:document.activeElement.getAttribute('href')||document.activeElement.className, y:Math.round(scrollY), locked:document.documentElement.classList.contains('xd-locked'), headerInert:document.querySelector('#site-header').inert, paused:document.querySelector('#audio').paused, filter:document.querySelector('#today-filters [aria-pressed=true]')?.textContent})`);

for (const vp of [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844, mobile: true }]) {
  const b = await launch();
  const v = vp.name;
  try {
    await open(b, base + '#today', { width: vp.width, height: vp.height, mobile: vp.mobile });
    await ev(b, 'localStorage.clear()');
    await reload(b, base + '#today');

    // Each experience: opens in place with its own content and artwork; nothing plays; closes back to the card.
    const want = { colours: ['The Forest of Lost Colours', 'leaf-grove'], moon: ['Mallow’s Missing Moon', 'studio-forest'], market: ['Finch at the Fruit Market', 'studio-ocean'] };
    for (const [id, [title, artName]] of Object.entries(want)) {
      await click(b, `#today-list a[href="#today/${id}"]`); await sleep(700);
      const s = await state(b);
      const dialog = await ev(b, `(()=>{const p=document.querySelector('.xd-panel');return {role:p.getAttribute('role'), modal:p.getAttribute('aria-modal'), name:document.getElementById(p.getAttribute('aria-labelledby'))?.textContent}})()`);
      ok(`${v} ${id}: opens in place`, s.open && s.hash === `#today/${id}` && s.title === title && s.art.includes(artName) && s.focusIn, JSON.stringify(s));
      ok(`${v} ${id}: dialog named, modal, page inert and locked`, dialog.role === 'dialog' && dialog.modal === 'true' && dialog.name === title && s.headerInert && s.locked, JSON.stringify(dialog));
      ok(`${v} ${id}: opening does not start audio`, s.paused && (await ev(b, `document.querySelector('#bar-title').closest('#playbar').hidden`)));
      const before = await ev(b, `document.querySelector('.xd-before')?.textContent||''`);
      ok(`${v} ${id}: before you begin`, before.includes('Before you begin'), before.slice(0, 60));
      const y0 = await ev(b, 'Math.round(scrollY)');
      await click(b, '.xd-close', { scroll: false }); await sleep(600);
      const c = await state(b);
      ok(`${v} ${id}: close returns to Today, place and focus`, !c.open && c.hash === '#today' && c.focus === `#today/${id}` && c.y === y0 && !c.headerInert && !c.locked, JSON.stringify(c));
    }

    // Filter + scroll survive; Escape closes; Back/Forward behave.
    await click(b, '[data-context=together]'); await sleep(250);
    await center(b, '#today-list a[href="#today/market"]'); await sleep(200);
    const y1 = await ev(b, 'Math.round(scrollY)');
    await click(b, '#today-list a[href="#today/market"]'); await sleep(700);
    await key(b, 'Escape', 'Escape', 27); await sleep(600);
    let s = await state(b);
    ok(`${v} Escape closes; filter and scroll kept`, !s.open && s.filter === 'Play together' && s.y === y1 && s.focus === '#today/market', JSON.stringify({ ...s, y1 }));
    await click(b, '#today-list a[href="#today/market"]'); await sleep(700);
    await ev(b, 'history.back()'); await sleep(800);
    s = await state(b);
    ok(`${v} Back closes the detail and stays on Today`, !s.open && s.hash === '#today' && s.y === y1, JSON.stringify(s));
    await ev(b, 'history.forward()'); await sleep(800);
    s = await state(b);
    ok(`${v} Forward opens it again`, s.open && s.hash === '#today/market', JSON.stringify(s));
    await click(b, '.xd-close', { scroll: false }); await sleep(600);
    await click(b, '[data-context=all]'); await sleep(250);

    // Tab stays inside.
    await click(b, '#today-list a[href="#today/colours"]'); await sleep(700);
    let inside = true;
    for (let i = 0; i < 14; i++) { await key(b, 'Tab', 'Tab', 9); if (!(await ev(b, `!!document.activeElement.closest('.xd-panel')`))) inside = false; }
    ok(`${v} focus stays in the dialog`, inside);

    // Playback from the detail: the shared player, the card's state, close keeps playing.
    // 14.3: a real start turns the detail into the quiet stage (check-stage.mjs covers the stage);
    // Minimise leaves it playing, and Details then shows the detail with its footer player.
    await click(b, '.xd-play', { scroll: false }); await sleep(2200);
    s = await state(b);
    const p1 = await ev(b, `({mode:document.querySelector('#experience-detail').dataset.mode, stage:document.querySelector('.xd-panel').dataset.playback, card:document.querySelector('#today-list [data-moment=colours]').closest('.app-card').dataset.state, bar:document.querySelector('#bar-title').textContent, restart:!document.querySelector('.xd-restart').hidden})`);
    ok(`${v} Play adventure plays in the shared player (on the stage)`, !s.paused && p1.mode === 'stage' && p1.stage === 'playing' && p1.card === 'playing' && p1.bar === 'The Forest of Lost Colours' && p1.restart, JSON.stringify(p1));
    await shot(b, `${v}-detail-playing.png`);
    await click(b, '.xs-minimise', { scroll: false }); await sleep(700);
    s = await state(b);
    ok(`${v} closing keeps it playing`, !s.open && !s.paused);
    await click(b, '#today-list a[href="#today/colours"]'); await sleep(800);
    const p2 = await ev(b, `({panel:document.querySelector('.xd-panel').dataset.state, label:document.querySelector('.xd-play .moment-label').textContent})`);
    ok(`${v} reopened detail shows the real state`, p2.panel === 'playing' && p2.label === 'Pause', JSON.stringify(p2));
    await click(b, '.xd-play', { scroll: false }); await sleep(400);
    const p3 = await ev(b, `({panel:document.querySelector('.xd-panel').dataset.state, label:document.querySelector('.xd-play .moment-label').textContent, paused:document.querySelector('#audio').paused})`);
    ok(`${v} pause → Resume`, p3.panel === 'paused' && p3.label === 'Resume' && p3.paused, JSON.stringify(p3));
    await click(b, '.xd-play', { scroll: false }); await sleep(800);
    ok(`${v} resume`, (await ev(b, `document.querySelector('.xd-panel').dataset.state`)) === 'playing');
    // Transcript: closed by default; a part seeks the shared playhead.
    ok(`${v} transcript closed by default`, (await ev(b, `!document.querySelector('[data-disclosure=transcript]').open`)));
    await click(b, '[data-disclosure=transcript] summary'); await sleep(400);
    const target = await ev(b, `window.FARAWAY_MEDIA.tracks.colours.chapters[2].start`);
    await click(b, '[data-xd-seek="2"]'); await sleep(1200);
    const seek = await ev(b, `({t:document.querySelector('#audio').currentTime, current:document.querySelector('.xd-part[aria-current]')?.dataset.part})`);
    ok(`${v} transcript part seeks the shared player`, Math.abs(seek.t - target) < 2.5 && seek.current === '2', JSON.stringify({ ...seek, target }));
    await ev(b, `document.querySelector('.xd-part[data-part="2"]').scrollIntoView({block:'center',behavior:'instant'})`); await sleep(300);
    await shot(b, `${v}-detail-transcript.png`);
    // The footer never covers the end of the content.
    await ev(b, `document.querySelector('.xd-scroll').scrollTop=1e6`); await sleep(300);
    const foot = await ev(b, `(()=>{const last=[...document.querySelectorAll('.xd-scroll .xd-body > *')].pop().getBoundingClientRect(), f=document.querySelector('.xd-foot').getBoundingClientRect(), p=document.querySelector('.xd-panel').getBoundingClientRect(), sc=document.querySelector('.xd-scroll');return {lastBottom:Math.round(last.bottom), footTop:Math.round(f.top), footBottom:Math.round(f.bottom), vh:innerHeight, panelOver:sc.scrollWidth>sc.clientWidth}})()`);
    ok(`${v} sticky footer clear of the content, inside the screen, no sideways scroll`, foot.lastBottom <= foot.footTop && foot.footBottom <= foot.vh && !foot.panelOver, JSON.stringify(foot));
    // Start again
    await click(b, '.xd-restart', { scroll: false }); await sleep(1200);
    const r = await ev(b, `({t:document.querySelector('#audio').currentTime, paused:document.querySelector('#audio').paused})`);
    ok(`${v} Start again`, r.t < 4 && !r.paused, JSON.stringify(r));
    // Save / Saved
    await click(b, '.xd-save', { scroll: false }); await sleep(250);
    let sv = await ev(b, `({pressed:document.querySelector('.xd-save').getAttribute('aria-pressed'), label:document.querySelector('.xd-save .xd-tool-label').textContent, stored:JSON.parse(localStorage.getItem('lgf-v3-preview')).saved})`);
    ok(`${v} Save`, sv.pressed === 'true' && sv.label === 'Saved' && sv.stored.includes('colours'), JSON.stringify(sv));
    await click(b, '.xd-save', { scroll: false }); await sleep(250);
    sv = await ev(b, `({pressed:document.querySelector('.xd-save').getAttribute('aria-pressed'), stored:JSON.parse(localStorage.getItem('lgf-v3-preview')).saved})`);
    ok(`${v} Unsave`, sv.pressed === 'false' && !sv.stored.includes('colours'), JSON.stringify(sv));
    // Downloads resolve
    const dl = await ev(b, `Promise.all([...document.querySelectorAll('.xd-download, .xd-item')].map(a=>fetch(a.href,{method:'HEAD'}).then(r=>[a.getAttribute('href'), r.status, a.hasAttribute('download')])))`);
    ok(`${v} download audio and colouring page resolve`, dl.length === 2 && dl.every(([, st, d]) => st === 200 && d), JSON.stringify(dl));
    await key(b, 'Escape', 'Escape', 27); await sleep(600);
    await ev(b, `document.querySelector('#bar-stop').click()`); await sleep(300);

    // Default overlay capture (reference experience), at the top.
    await click(b, '#today-list a[href="#today/colours"]'); await sleep(900);
    await shot(b, `${v}-detail-colours.png`);
    await key(b, 'Escape', 'Escape', 27); await sleep(600);

    // Direct play from a card still carries the preparation note.
    const label = await ev(b, `document.querySelector('#today-list [data-moment=colours]').getAttribute('aria-label')`);
    ok(`${v} card's direct Play names the preparation`, /clear, safe space/.test(label), label);

    // Direct links
    await reload(b, base + '#today/moon');
    s = await state(b);
    ok(`${v} direct #today/moon opens the detail on Today`, s.open && s.title === 'Mallow’s Missing Moon', JSON.stringify(s));
    const len0 = await ev(b, 'history.length');
    await click(b, '.xd-close', { scroll: false }); await sleep(700);
    s = await state(b);
    ok(`${v} closing a direct link stays on Today`, !s.open && s.hash === '#today' && (await ev(b, 'history.length')) === len0, JSON.stringify(s));
    await reload(b, base + '#experience/market');
    const page = await ev(b, `({h1:document.querySelector('#route-experience h1')?.textContent, foot:!!document.querySelector('#route-experience .xd-foot .xd-play'), overlay:!document.querySelector('#experience-detail').hidden, transcript:!!document.querySelector('#route-experience [data-disclosure=transcript]')})`);
    ok(`${v} #experience/market renders the same detail inline`, page.h1 === 'Finch at the Fruit Market' && page.foot && !page.overlay && page.transcript, JSON.stringify(page));
    if (!vp.mobile) { await ev(b, 'scrollTo({top:0,behavior:"instant"})'); await sleep(200); await shot(b, `${v}-experience-page.png`); }
    await click(b, '#route-experience .xd-play'); await sleep(1500);
    // 14.3: the page's Play opens the stage over the page; the page's own player shows the same state.
    ok(`${v} page Play works`, (await ev(b, `!document.querySelector('#audio').paused && document.querySelector('#route-experience .xd-panel').dataset.state==='playing' && document.querySelector('#experience-detail').dataset.mode==='stage'`)));
    await click(b, '.xs-stop', { scroll: false }); await sleep(700);

    // Reduced motion: opens and closes, nothing left animating.
    await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await reload(b, base + '#today');
    await click(b, '#today-list a[href="#today/moon"]'); await sleep(400);
    const rm = await ev(b, `({open:!document.querySelector('#experience-detail').hidden, running:document.querySelector('#experience-detail').getAnimations({subtree:true}).filter(a=>a.playState==='running').length})`);
    await key(b, 'Escape', 'Escape', 27); await sleep(400);
    ok(`${v} reduced motion: opens and closes`, rm.open && rm.running === 0 && (await ev(b, `document.querySelector('#experience-detail').hidden`)), JSON.stringify(rm));
    await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

    // Conversation: one layer at a time; a minimised conversation survives the detail.
    await reload(b, base + '#today');
    await click(b, '.app-ask-cta'); await sleep(1300);
    await key(b, 'Escape', 'Escape', 27); await sleep(1200);
    const docked = await ev(b, `!document.querySelector('#bar-convo').hidden`);
    await click(b, '#today-list a[href="#today/colours"]'); await sleep(800);
    const both = await ev(b, `({detail:!document.querySelector('#experience-detail').hidden, convo:!!document.querySelector('.convo:not([hidden])'), barInert:document.querySelector('#playbar').inert})`);
    await key(b, 'Escape', 'Escape', 27); await sleep(600);
    const after = await ev(b, `({docked:!document.querySelector('#bar-convo').hidden, barInert:document.querySelector('#playbar').inert})`);
    ok(`${v} conversation stays minimised under the detail, no stacked layers`, docked && both.detail && !both.convo && both.barInert && after.docked && !after.barInert, JSON.stringify({ both, after }));
    await click(b, '#bar-convo-resume', { scroll: false }); await sleep(1300);
    ok(`${v} conversation resumes after the detail`, await ev(b, `!!document.querySelector('.convo:not([hidden])')`));
    await ev(b, `document.querySelector('.convo [data-convo-end], .convo .convo-end, #bar-convo-end')?.click()`); await sleep(800);

    // Narrated Discovery still plays, and a detail on Today leaves it alone.
    await reload(b, base + '#home');
    await click(b, '#meet-faraway'); await sleep(2500);
    const tour = await ev(b, `({paused:document.querySelector('#audio').paused, t:document.querySelector('#audio').currentTime, title:document.querySelector('#bar-title').textContent})`);
    ok(`${v} Narrated Discovery plays`, !tour.paused && tour.t > 0.5, JSON.stringify(tour));
    // Leaving the landing page pauses the tour (tour.js, its own rule); a detail must not discard it.
    await ev(b, `location.hash='today'`); await sleep(900);
    await click(b, '#today-list a[href="#today/market"]'); await sleep(800);
    await key(b, 'Escape', 'Escape', 27); await sleep(700);
    const kept = await ev(b, `({bar:!document.querySelector('#playbar').hidden, title:document.querySelector('#bar-title').textContent, t:document.querySelector('#audio').currentTime})`);
    await click(b, '#bar-toggle', { scroll: false }); await sleep(1200);
    const tour2 = await ev(b, `({paused:document.querySelector('#audio').paused, t:document.querySelector('#audio').currentTime, hash:location.hash})`);
    ok(`${v} the waiting tour survives a detail and resumes`, kept.bar && kept.title === tour.title && !tour2.paused && tour2.t >= kept.t && tour2.hash === '#today', JSON.stringify({ kept, tour2 }));
    ok(`${v} console clean`, b.logs.length === 0, b.logs.join(' | '));
  } catch (e) {
    ok(`${v} run`, false, e.message);
  } finally { b.close(); }
}
console.log(`${results.filter(r => r.startsWith('ok')).length} ok, ${results.filter(r => r.startsWith('FAIL')).length} FAIL`);
process.exitCode = results.some((r) => r.startsWith('FAIL')) ? 1 : 0;
