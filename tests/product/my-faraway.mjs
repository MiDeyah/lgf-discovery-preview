// Refinement 13.4: My Faraway checks and review captures.
// node tests/product/my-faraway.mjs <outDir> [base=http://127.0.0.1:8010/]   (8010 serves HTTP Range: audio plays)
// Every run starts from a fresh, throwaway browser profile: the favourites and preferences it saves
// are test data in that profile only, cleared again at the end of each viewport.
import { launch, open, sleep, key } from '../lib/cdp.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = process.argv[2] || 'test-results/my-faraway';
const base = process.argv[3] || 'http://127.0.0.1:8010/';
mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, info = '') => { console.log(pass ? 'ok  ' : 'FAIL', name, pass ? '' : info); results.push(`${pass ? 'ok  ' : 'FAIL'} ${name}${info && !pass ? ' — ' + info : ''}`); };
const shot = async (b, file, full = false) => {
  let clip;
  if (full) { const h = await b.evaluate('document.documentElement.scrollHeight'); const w = await b.evaluate('innerWidth'); clip = { x: 0, y: 0, width: w, height: h, scale: 1 }; }
  const r = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, ...(clip ? { clip } : {}) });
  writeFileSync(`${out}/${file}`, Buffer.from(r.data, 'base64'));
};
const ev = (b, js) => b.evaluate(js);
const center = async (b, sel) => ev(b, `(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
async function click(b, sel, { scroll = true } = {}) {
  const p = scroll ? await center(b, sel) : await ev(b, `(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  if (!p) throw new Error('missing ' + sel);
  await sleep(120);
  for (const type of ['mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
}
const reload = async (b, url) => {
  await b.send('Page.navigate', { url: 'about:blank' }); await sleep(200);
  const loaded = new Promise((r) => b.on((m) => m.method === 'Page.loadEventFired' && r()));
  await b.send('Page.navigate', { url }); await loaded;
  await ev(b, 'document.fonts.ready.then(()=>1)'); await sleep(900);
};
const go = async (b, hash) => { await ev(b, `location.hash=${JSON.stringify(hash)}`); await sleep(500); };
const store = (b) => ev(b, `JSON.parse(localStorage.getItem('lgf-v3-preview')||'null')`);
const cards = (b) => ev(b, `[...document.querySelectorAll('#my-list .moment-title')].map(e=>e.textContent)`);
const sheet = (b) => ev(b, `(()=>{const l=document.querySelector('#my-sheet'),p=l.querySelector('.xd-panel');return {open:!l.hidden, name:document.getElementById(p.getAttribute('aria-labelledby'))?.textContent||'', focusIn:!!document.activeElement.closest('#my-sheet'), focus:document.activeElement.className||document.activeElement.tagName, locked:document.documentElement.classList.contains('xd-locked'), headerInert:document.querySelector('#site-header').inert, mainInert:document.querySelector('#main')?.inert??document.querySelector('main').inert, dialogs:[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getClientRects().length).length}})()`);
const tmp = join(tmpdir(), `faraway-check-my-${process.pid}`);
mkdirSync(tmp, { recursive: true });
writeFileSync(join(tmp, 'valid.json'), JSON.stringify({ saved: ['market', 'unknown-id', 'moon'], age: 5, intention: 'Listen to a bedtime story', rhythm: 'At bedtime' }));
writeFileSync(join(tmp, 'invalid.json'), '{"saved": "not a list"}');
async function setFile(b, sel, file) {
  const { root } = await b.send('DOM.getDocument', { depth: 1 });
  const { nodeId } = await b.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel });
  await b.send('DOM.setFileInputFiles', { nodeId, files: [file] });
  await sleep(700);
}

for (const vp of [{ name: '1440', width: 1440, height: 900 }, { name: '1024', width: 1024, height: 768 }, { name: '390', width: 390, height: 844, mobile: true }]) {
  const b = await launch();
  const v = vp.name;
  try {
    await open(b, base + '#my', { width: vp.width, height: vp.height, mobile: vp.mobile });
    await ev(b, 'localStorage.clear(); sessionStorage.clear()');
    await reload(b, base + '#my');

    // Empty state on a clean collection.
    let e = await ev(b, `({empty:!document.querySelector('#my-empty').hidden, list:document.querySelector('#my-list').hidden, cta:document.querySelector('.my-empty-cta').getAttribute('href'), h:document.querySelector('#my-empty-title').textContent, img:document.querySelector('.my-empty-art').naturalWidth>0||document.querySelector('.my-empty-art').complete, storage:document.querySelector('#my-storage').textContent, back:!!document.querySelector('#route-my .back'), eyebrow:document.querySelector('#route-my .eyebrow').textContent, h1:document.querySelector('#my-title').textContent, em:document.querySelector('#my-title em').textContent, time:document.querySelector('#route-my .my-listen .moment-time').textContent, label:document.querySelector('#route-my .my-listen .moment-label').textContent, current:document.querySelector('.nav-app a[aria-current=page]')?.textContent})`);
    ok(`${v} intro: eyebrow, heading, one <em>, no back link, active nav`, e.eyebrow === 'My Faraway' && e.h1 === "Your family's favourites." && e.em === 'favourites.' && !e.back && e.current === 'My Faraway', JSON.stringify(e));
    ok(`${v} intro: Meet your family space with its real length`, e.label === 'Meet your family space' && e.time === '29 sec', JSON.stringify(e));
    ok(`${v} empty state on a clean collection, CTA to Today`, e.empty && e.list && e.cta === '#today' && e.h === 'Room for your favourites.' && e.img, JSON.stringify(e));
    ok(`${v} storage line (storage works)`, e.storage === 'Your favourites and preferences are saved in this browser.', e.storage);
    if (v !== '1024') await shot(b, `empty-${v}.png`);

    // Save two real experiences in Today's detail; they appear in My Faraway in that order.
    for (const id of ['moon', 'colours']) {
      await go(b, `#today/${id}`); await sleep(400);
      await click(b, '.xd .xd-save', { scroll: false }); await sleep(200);
      await key(b, 'Escape', 'Escape', 27); await sleep(500);
    }
    await go(b, '#my'); await sleep(300);
    ok(`${v} saved in Today → shown in My Faraway`, JSON.stringify(await cards(b)) === JSON.stringify(['Mallow’s Missing Moon', 'The Forest of Lost Colours']), JSON.stringify(await cards(b)));
    await reload(b, base + '#my');
    ok(`${v} persists on reload`, (await cards(b)).length === 2 && JSON.stringify((await store(b)).saved) === '["moon","colours"]', JSON.stringify(await store(b)));
    const count = await ev(b, `document.querySelector('#my-count').textContent`);
    ok(`${v} count`, count === '2 saved', count);

    // Card anatomy: Today's card, Play/Listen, Details → #my/<id>, the heart.
    const anat = await ev(b, `[...document.querySelectorAll('#my-list .app-card')].map(c=>({play:c.querySelector('[data-moment]')?.dataset.moment, label:c.querySelector('.moment-label').textContent, details:c.querySelector('.app-details').getAttribute('href'), heart:c.querySelector('.my-unsave')?.getAttribute('aria-label'), meta:c.querySelector('.app-foot-meta').textContent, h:Math.round(c.querySelector('.my-unsave').getBoundingClientRect().height)}))`);
    ok(`${v} cards: action, Details → #my/<id>, accessible heart`, anat[0].details === '#my/moon' && anat[0].label === 'Listen' && anat[0].heart === 'Remove from favourites: Mallow’s Missing Moon' && anat[1].label === 'Play' && anat.every((a) => a.h >= 44), JSON.stringify(anat));
    const grid = await ev(b, `getComputedStyle(document.querySelector('#my-list')).gridTemplateColumns.split(' ').length`);
    ok(`${v} grid columns`, grid === (v === '390' ? 1 : 2), String(grid));

    // The detail over My Faraway: opens at #my/<id>, saved state shown, no audio, Escape returns focus.
    await click(b, '#my-list a[href="#my/moon"]'); await sleep(700);
    let d = await ev(b, `({open:!document.querySelector('#experience-detail').hidden, hash:location.hash, saved:document.querySelector('.xd .xd-save')?.getAttribute('aria-pressed'), paused:document.querySelector('#audio').paused, before:!!document.querySelector('.xd .xd-before'), myRoute:!document.querySelector('#route-my').hidden})`);
    ok(`${v} Details opens the shared overlay at #my/moon over My Faraway`, d.open && d.hash === '#my/moon' && d.saved === 'true' && d.paused && d.before && d.myRoute, JSON.stringify(d));
    await key(b, 'Escape', 'Escape', 27); await sleep(600);
    d = await ev(b, `({open:!document.querySelector('#experience-detail').hidden, hash:location.hash, focus:document.activeElement.getAttribute('href')})`);
    ok(`${v} Escape closes back to #my, focus on Details`, !d.open && d.hash === '#my' && d.focus === '#my/moon', JSON.stringify(d));
    await key(b, 'Escape', 'Escape', 27);
    // Back/Forward: the detail is a history step.
    await click(b, '#my-list a[href="#my/colours"]'); await sleep(600);
    await ev(b, 'history.back()'); await sleep(600);
    d = await ev(b, `({open:!document.querySelector('#experience-detail').hidden, hash:location.hash})`);
    ok(`${v} Back closes the detail`, !d.open && d.hash === '#my', JSON.stringify(d));

    // Unsave inside the detail: the card leaves on close, with feedback and Undo.
    await click(b, '#my-list a[href="#my/colours"]'); await sleep(600);
    await click(b, '.xd .xd-save', { scroll: false }); await sleep(200);
    await key(b, 'Escape', 'Escape', 27); await sleep(700);
    d = await ev(b, `({cards:[...document.querySelectorAll('#my-list .moment-title')].map(e=>e.textContent), fb:document.querySelector('#my-feedback').hidden?'':document.querySelector('#my-feedback-text').textContent, focus:document.activeElement.id})`);
    ok(`${v} unsaved in the detail → removed from the collection with feedback`, JSON.stringify(d.cards) === '["Mallow’s Missing Moon"]' && d.fb === 'The Forest of Lost Colours removed from your favourites.' && d.focus === 'my-undo', JSON.stringify(d));
    await click(b, '#my-undo'); await sleep(300);
    ok(`${v} Undo restores it in place`, JSON.stringify(await cards(b)) === JSON.stringify(['Mallow’s Missing Moon', 'The Forest of Lost Colours']) && JSON.stringify((await store(b)).saved) === '["moon","colours"]', JSON.stringify(await store(b)));

    // Remove with the heart: storage, Today's detail and the Atlas detail agree.
    await click(b, '#my-list [data-unsave=moon]'); await sleep(300);
    d = await ev(b, `({saved:JSON.parse(localStorage.getItem('lgf-v3-preview')).saved, focus:document.activeElement.id, fb:document.querySelector('#my-feedback-text').textContent})`);
    ok(`${v} heart removes: storage updated, feedback, focus on Undo`, JSON.stringify(d.saved) === '["colours"]' && d.focus === 'my-undo' && d.fb.includes('Mallow’s Missing Moon removed'), JSON.stringify(d));
    await go(b, '#today/moon'); await sleep(400);
    const todaySave = await ev(b, `document.querySelector('.xd .xd-save').getAttribute('aria-pressed')`);
    await key(b, 'Escape', 'Escape', 27); await sleep(400);
    await go(b, '#atlas/moon'); await sleep(500);
    const atlasSave = await ev(b, `document.querySelector('.xd .xd-save')?.getAttribute('aria-pressed') ?? 'none'`);
    await key(b, 'Escape', 'Escape', 27); await sleep(400);
    ok(`${v} removal shows everywhere (Today detail, Atlas detail)`, todaySave === 'false' && (atlasSave === 'false' || atlasSave === 'none'), `${todaySave} ${atlasSave}`);
    await go(b, '#my'); await sleep(300);
    await click(b, '#my-list [data-unsave=colours]'); await sleep(300);
    e = await ev(b, `({empty:!document.querySelector('#my-empty').hidden, fb:!document.querySelector('#my-feedback').hidden, saved:JSON.parse(localStorage.getItem('lgf-v3-preview')).saved})`);
    ok(`${v} removing the last favourite shows the empty state (with Undo)`, e.empty && e.fb && e.saved.length === 0, JSON.stringify(e));
    await click(b, '#my-undo'); await sleep(300);
    ok(`${v} Undo from empty brings it back`, (await cards(b)).length === 1, JSON.stringify(await cards(b)));

    // Narration and the one shared player.
    await click(b, '#route-my .my-listen [data-moment]'); await sleep(1200);
    let a = await ev(b, `({paused:document.querySelector('#audio').paused, state:document.querySelector('.my-listen').dataset.state, bar:!document.querySelector('#playbar').hidden, title:document.querySelector('#bar-title').textContent})`);
    ok(`${v} Meet your family space plays in the shared player`, !a.paused && a.state === 'playing' && a.bar, JSON.stringify(a));
    await click(b, '[data-my-settings].my-settings'); await sleep(600);
    a = await ev(b, `({paused:document.querySelector('#audio').paused})`);
    ok(`${v} opening Settings does not stop audio`, !a.paused, JSON.stringify(a));
    await key(b, 'Escape', 'Escape', 27); await sleep(500);
    a = await ev(b, `({paused:document.querySelector('#audio').paused})`);
    ok(`${v} closing Settings does not stop audio`, !a.paused, JSON.stringify(a));
    await click(b, '#my-list [data-moment=colours]'); await sleep(1200);
    a = await ev(b, `({paused:document.querySelector('#audio').paused, pill:document.querySelector('.my-listen').dataset.state, card:document.querySelector('#my-list .app-card').dataset.state})`);
    ok(`${v} one audio at a time (card takes over from the narration)`, !a.paused && a.pill === 'idle' && a.card === 'playing', JSON.stringify(a));
    await click(b, '#my-list [data-moment=colours]'); await sleep(300); // pause

    // Intention: unset → editor → validation → cancel → keep → change → escape → remove.
    let t = await ev(b, `document.querySelector('#my-intention').innerText`);
    ok(`${v} intention unset copy`, t.includes('Something to explore together.') && t.includes('A little idea for your family to come back to. Whenever it feels right.') && t.includes('Choose an intention'), t);
    await click(b, '#my-intention [data-my-intention]'); await sleep(600);
    let s = await sheet(b);
    ok(`${v} Choose opens the intention editor (named modal, page inert, locked)`, s.open && s.name === 'Our family intention' && s.focusIn && s.locked && s.headerInert && s.dialogs === 1, JSON.stringify(s));
    const opts = await ev(b, `({i:[...document.querySelectorAll('#my-sheet input[name=intention]')].map(x=>x.value), r:[...document.querySelectorAll('#my-sheet input[name=rhythm]')].map(x=>x.value), rc:document.querySelector('#my-sheet input[name=rhythm]:checked')?.value})`);
    ok(`${v} editor keeps the existing options and current selection`, opts.i.length === 5 && opts.r.length === 4 && opts.i.includes('Explore nature') && opts.rc === 'Whenever it feels right', JSON.stringify(opts));
    if (v !== '1024') await shot(b, `intention-editor-${v}.png`);
    await click(b, '#my-sheet .mi-keep', { scroll: false }); await sleep(300);
    t = await ev(b, `({err:!document.querySelector('#my-sheet .mi-error').hidden, open:!document.querySelector('#my-sheet').hidden, intention:(JSON.parse(localStorage.getItem('lgf-v3-preview'))||{}).intention})`);
    ok(`${v} keeping without a choice is refused, nothing saved`, t.err && t.open && !t.intention, JSON.stringify(t));
    await click(b, '#my-sheet input[value="Explore nature"]'); await click(b, '#my-sheet input[value="Once a week"]');
    await click(b, '#my-sheet [data-mi-cancel]', { scroll: false }); await sleep(500);
    t = await ev(b, `({open:!document.querySelector('#my-sheet').hidden, intention:JSON.parse(localStorage.getItem('lgf-v3-preview')).intention, focus:document.activeElement.textContent})`);
    ok(`${v} Cancel does not save and returns focus`, !t.open && t.intention === '' && t.focus === 'Choose an intention', JSON.stringify(t));
    await click(b, '#my-intention [data-my-intention]'); await sleep(600);
    await click(b, '#my-sheet input[value="Explore nature"]'); await click(b, '#my-sheet input[value="Once a week"]');
    await click(b, '#my-sheet .mi-keep', { scroll: false }); await sleep(600);
    t = await ev(b, `({open:!document.querySelector('#my-sheet').hidden, data:JSON.parse(localStorage.getItem('lgf-v3-preview')), text:document.querySelector('#my-intention').innerText, focus:document.activeElement.textContent, locked:document.documentElement.classList.contains('xd-locked')})`);
    ok(`${v} Keep saves intention and rhythm; panel shows them; focus on Change`, !t.open && !t.locked && t.data.intention === 'Explore nature' && t.data.rhythm === 'Once a week' && t.text.includes('Our family intention') && t.text.includes('Explore nature.') && t.text.includes('Once a week.') && t.focus === 'Change intention', JSON.stringify(t));
    await reload(b, base + '#my');
    t = await ev(b, `document.querySelector('#my-intention').innerText`);
    ok(`${v} intention persists on reload`, t.includes('Explore nature.') && t.includes('Once a week.') && t.includes('Remove'), t);
    await center(b, '#my-intention'); await sleep(200);
    if (v !== '1024') await shot(b, `intention-selected-${v}.png`);
    await shot(b, `populated-${v}-full.png`, true);
    await click(b, '#my-intention [data-my-intention]'); await sleep(600);
    t = await ev(b, `({i:document.querySelector('#my-sheet input[name=intention]:checked')?.value, r:document.querySelector('#my-sheet input[name=rhythm]:checked')?.value})`);
    ok(`${v} Change preselects the current values`, t.i === 'Explore nature' && t.r === 'Once a week', JSON.stringify(t));
    await click(b, '#my-sheet input[value="Explore nature"]'); await click(b, '#my-sheet input[value="Discover a Sunday game"]');
    await key(b, 'Escape', 'Escape', 27); await sleep(500);
    t = await ev(b, `JSON.parse(localStorage.getItem('lgf-v3-preview')).intention`);
    ok(`${v} Escape dismisses without saving`, t === 'Explore nature', t);

    // Settings and Manage: one sheet.
    await click(b, '.my-settings'); await sleep(600);
    s = await sheet(b);
    ok(`${v} Settings opens the settings sheet`, s.open && s.name === 'Settings' && s.dialogs === 1 && s.headerInert, JSON.stringify(s));
    if (v !== '1024') await shot(b, `settings-${v}.png`);
    // Tab stays in the sheet.
    let inside = true;
    for (let i = 0; i < 30; i++) { await key(b, 'Tab', 'Tab', 9); if (!(await ev(b, `!!document.activeElement.closest('#my-sheet')`))) inside = false; }
    ok(`${v} Tab stays inside the sheet`, inside);
    await key(b, 'Escape', 'Escape', 27); await sleep(500);
    t = await ev(b, `({open:!document.querySelector('#my-sheet').hidden, focus:document.activeElement.classList.contains('my-settings')})`);
    ok(`${v} Escape closes Settings, focus back on Settings`, !t.open && t.focus, JSON.stringify(t));
    await click(b, '.my-manage'); await sleep(600);
    s = await sheet(b);
    ok(`${v} Manage opens the same Settings sheet`, s.open && s.name === 'Settings' && s.dialogs === 1, JSON.stringify(s));
    // Age: consistent with Today's filter.
    await click(b, '#my-sheet [data-ms-age="4"]'); await sleep(300);
    t = await ev(b, `({age:JSON.parse(localStorage.getItem('lgf-v3-preview')).age, badge:document.querySelector('#today-filter-badge').textContent, note:document.querySelector('#my-sheet .ms-note').textContent, pressed:document.querySelector('#my-sheet [data-ms-age="4"]').getAttribute('aria-pressed')})`);
    ok(`${v} age 4 saved and shown in Today's filter`, t.age === 4 && t.badge === 'Age 4' && t.pressed === 'true', JSON.stringify(t));
    await click(b, '#my-sheet [data-ms-age=""]'); await sleep(300);
    t = await ev(b, `({age:JSON.parse(localStorage.getItem('lgf-v3-preview')).age, badgeHidden:document.querySelector('#today-filter-badge').hidden})`);
    ok(`${v} Any age clears it`, t.age === null && t.badgeHidden, JSON.stringify(t));
    // The intention editor from Settings: same layer, Cancel back to Settings.
    await click(b, '#my-sheet [data-ms-intention]'); await sleep(400);
    s = await sheet(b);
    ok(`${v} intention editor opens inside Settings (no second dialog)`, s.open && s.name === 'Our family intention' && s.dialogs === 1, JSON.stringify(s));
    await click(b, '#my-sheet [data-mi-cancel]', { scroll: false }); await sleep(400);
    s = await sheet(b);
    t = await ev(b, `document.activeElement.hasAttribute('data-ms-intention')`);
    ok(`${v} Cancel returns to Settings, focus on the intention control`, s.open && s.name === 'Settings' && t, JSON.stringify(s));
    // Privacy wording.
    t = await ev(b, `document.querySelector('#my-sheet').innerText`);
    ok(`${v} privacy: local storage, no server, export is not a backup`, t.includes('local storage, on this device only') && t.includes('Nothing is sent to a server') && t.includes('isn’t an automatic backup') && t.includes('No photos, recordings or notes are kept'), t.slice(0, 200));
    // Export: the existing file name and data.
    await ev(b, `window.__exp=null; const oc=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){ if(this.download){ fetch(this.href).then(r=>r.text()).then(x=>{window.__exp={name:this.download, body:x}}); return } return oc.call(this) }`);
    await click(b, '#my-sheet [data-ms-export]'); await sleep(500);
    t = await ev(b, `({exp:window.__exp, stored:localStorage.getItem('lgf-v3-preview')})`);
    ok(`${v} export: faraway-preview-preferences.json with the stored data`, t.exp?.name === 'faraway-preview-preferences.json' && JSON.stringify(JSON.parse(t.exp.body)) === JSON.stringify(JSON.parse(t.stored)), JSON.stringify(t));
    // Import: invalid, then valid (unknown ids dropped by validate()).
    await setFile(b, '#my-sheet .ms-file-input', join(tmp, 'invalid.json'));
    t = await ev(b, `({status:document.querySelector('#my-sheet .ms-status').textContent, data:JSON.parse(localStorage.getItem('lgf-v3-preview'))})`);
    ok(`${v} invalid import: message, nothing changed`, t.status === 'Could not import. Choose a valid Faraway preview JSON.' && t.data.intention === 'Explore nature', JSON.stringify(t));
    await setFile(b, '#my-sheet .ms-file-input', join(tmp, 'valid.json'));
    t = await ev(b, `({status:document.querySelector('#my-sheet .ms-status').textContent, data:JSON.parse(localStorage.getItem('lgf-v3-preview')), cards:[...document.querySelectorAll('#my-list .moment-title')].map(e=>e.textContent), intention:document.querySelector('#my-intention h2').textContent})`);
    ok(`${v} valid import replaces the data (validated) and the page`, t.status === 'Imported. Saved on this browser.' && JSON.stringify(t.data) === JSON.stringify({ saved: ['market', 'moon'], age: 5, intention: 'Listen to a bedtime story', rhythm: 'At bedtime' }) && t.cards.length === 2 && t.intention === 'Listen to a bedtime story.', JSON.stringify(t));
    // Reset: confirmation, cancel, reset.
    await click(b, '#my-sheet [data-ms-reset]'); await sleep(300);
    t = await ev(b, `({confirm:!document.querySelector('#my-sheet [data-ms-confirm]').hidden, focus:document.activeElement.hasAttribute('data-ms-reset-no')})`);
    ok(`${v} reset asks first (focus on Cancel)`, t.confirm && t.focus, JSON.stringify(t));
    if (v !== '1024') await shot(b, `settings-reset-${v}.png`);
    await click(b, '#my-sheet [data-ms-reset-no]'); await sleep(300);
    t = await ev(b, `({confirm:!document.querySelector('#my-sheet [data-ms-confirm]').hidden, saved:JSON.parse(localStorage.getItem('lgf-v3-preview')).saved.length})`);
    ok(`${v} Cancel keeps everything`, !t.confirm && t.saved === 2, JSON.stringify(t));
    await click(b, '#my-sheet [data-ms-reset]'); await sleep(300);
    await click(b, '#my-sheet [data-ms-reset-yes]'); await sleep(400);
    t = await ev(b, `({data:JSON.parse(localStorage.getItem('lgf-v3-preview')), status:document.querySelector('#my-sheet .ms-status').textContent, empty:!document.querySelector('#my-empty').hidden, intention:document.querySelector('#my-intention h2').textContent})`);
    ok(`${v} reset = the existing defaults; page empty and unset`, JSON.stringify(t.data) === JSON.stringify({ saved: [], age: null, intention: '', rhythm: 'Whenever it feels right' }) && t.status === 'Preview data reset.' && t.empty && t.intention === 'Something to explore together.', JSON.stringify(t));
    await click(b, '#my-sheet .xd-close', { scroll: false }); await sleep(500);
    t = await sheet(b);
    ok(`${v} close button closes, page unlocked`, !t.open && !t.locked && !t.headerInert, JSON.stringify(t));

    // Layout: no sideways scroll, every control at least 44px.
    t = await ev(b, `({overflow:document.documentElement.scrollWidth-innerWidth, small:[...document.querySelectorAll('#route-my button, #route-my a')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height<44&&!e.closest('.moment-title')).map(e=>e.className+':'+Math.round(e.getBoundingClientRect().height))})`);
    ok(`${v} no horizontal overflow; targets ≥44px`, t.overflow <= 0 && t.small.length === 0, JSON.stringify(t));
    ok(`${v} console clean`, !b.logs.some((l) => /error/i.test(l)), b.logs.join(' | '));
    await ev(b, 'localStorage.clear(); sessionStorage.clear()');
  } catch (err) {
    ok(`${v} run`, false, err.stack);
  } finally { b.close(); }
}

// Storage unavailable: the page says so and claims no persistence.
{
  const b = await launch();
  try {
    await open(b, 'about:blank', { width: 1440, height: 900 });
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: "Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}})" });
    await reload(b, base + '#my');
    const t = await ev(b, `document.querySelector('#my-storage').textContent`);
    ok('no storage: the line says favourites last until reload', t.startsWith('Browser storage is unavailable'), t);
    await click(b, '.my-manage'); await sleep(600);
    const p = await ev(b, `document.querySelector('#my-sheet').innerText`);
    ok('no storage: Settings explains it', p.includes('Browser storage is unavailable here'), p.slice(0, 200));
    await shot(b, 'settings-no-storage-1440.png');
  } catch (err) { ok('no-storage run', false, err.stack); } finally { b.close(); }
}

// Reduced motion: the sheet opens and closes (fade only).
{
  const b = await launch();
  try {
    await open(b, base + '#my', { width: 390, height: 844, mobile: true, reduced: true });
    await sleep(800);
    await click(b, '.my-settings'); await sleep(400);
    let s = await sheet(b);
    ok('reduced motion: Settings opens', s.open && s.name === 'Settings');
    await key(b, 'Escape', 'Escape', 27); await sleep(300);
    s = await sheet(b);
    ok('reduced motion: Settings closes', !s.open);
  } catch (err) { ok('reduced run', false, err.stack); } finally { b.close(); }
}

const fails = results.filter((r) => r.startsWith('FAIL')).length;
writeFileSync(`${out}/checks.txt`, results.join('\n') + `\n\n${results.length - fails} ok, ${fails} failed\n`);
console.log(`\n${results.length - fails} ok, ${fails} FAIL`);
process.exitCode = fails ? 1 : 0;
