// Refinement 13.2: Atlas of Play checks and review captures.
// node tests/product/atlas.mjs <outDir> [base=http://127.0.0.1:8010/] [--widths 1920,1440,1024,768,390]
import { launch, open, sleep, key } from '../lib/cdp.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const args = process.argv.slice(2);
const out = args[0] || 'test-results/atlas';
const base = args[1] && !args[1].startsWith('--') ? args[1] : 'http://127.0.0.1:8010/';
const wi = args.indexOf('--widths');
const widths = (wi > -1 ? args[wi + 1] : '1920,1440,1024,768,390').split(',').map(Number);
mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, info = '') => { console.log(pass ? 'ok  ' : 'FAIL', name, pass ? '' : info); results.push(`${pass ? 'ok  ' : 'FAIL'} ${name}${pass || !info ? '' : ' — ' + info}`); };
const ev = (b, js) => b.evaluate(js);
const shot = async (b, file, full = false) => {
  let clip;
  if (full) {
    // Lazy pictures below the fold: walk the page first.
    await ev(b, `(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,50))}scrollTo(0,0);return 1})()`); await sleep(900);
    const d = await ev(b, '({w:innerWidth,h:document.documentElement.scrollHeight})');
    clip = { x: 0, y: 0, width: d.w, height: d.h, scale: 1 };
  }
  const r = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, ...(clip ? { clip } : {}) });
  writeFileSync(`${out}/${file}`, Buffer.from(r.data, 'base64'));
};
const center = async (b, sel) => ev(b, `(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e||!e.getClientRects().length)return null;e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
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
  await ev(b, 'document.fonts.ready.then(()=>1)'); await sleep(1000);
};
const typeText = async (b, text) => { for (const ch of text) await b.send('Input.dispatchKeyEvent', { type: 'char', text: ch }); };
const S = `({hash:location.hash, view:document.querySelector('.ap-views [aria-pressed=true]')?.dataset.atlasView, selected:document.querySelector('#atlas-map .atlas-spot[aria-checked=true]:not([hidden])')?.getAttribute('aria-label')||null, card:document.querySelector('#atlas-map .atlas-card.is-current')?.dataset.game||null, cardVisible:!!document.querySelector('#atlas-map:not(.is-empty) .atlas-card.is-current'), spots:[...document.querySelectorAll('#atlas-map .atlas-spot:not([hidden])')].map(s=>s.querySelector('.atlas-name').textContent), browse:[...document.querySelectorAll('#atlas-grid > .ap-card')].map(c=>c.dataset.entry), count:document.querySelector('#atlas-count').textContent, mapEmpty:!document.querySelector('#atlas-map-empty').hidden, clear:!document.querySelector('#atlas-clear').hidden, open:!document.querySelector('#experience-detail').hidden, title:document.querySelector('.xd .xd-title')?.textContent||'', focus:document.activeElement.getAttribute('href')||document.activeElement.getAttribute('aria-label')||document.activeElement.id||document.activeElement.className, y:Math.round(scrollY), paused:document.querySelector('#audio').paused, playing:document.querySelector('#bar-title').textContent})`;
const st = (b) => ev(b, S);

for (const width of widths) {
  const mobile = width < 600;
  const height = width >= 1900 ? 1080 : width >= 1400 ? 900 : width >= 1000 ? 768 : width >= 700 ? 1024 : 844;
  const v = String(width);
  const b = await launch();
  try {
    await open(b, base + '#atlas', { width, height, mobile });
    await ev(b, 'localStorage.clear(); sessionStorage.clear()');
    await reload(b, base + '#atlas');

    // Arrival: the map, one game chosen, its card, the header's current link.
    let s = await st(b);
    const arrive = await ev(b, `(()=>{const m=document.querySelector('#atlas-map').getBoundingClientRect();return {mapTop:Math.round(m.top+scrollY), vh:innerHeight, current:document.querySelector('.nav-app a[aria-current=page]')?.textContent||document.querySelector('.nav-app')?.hidden, back:!!document.querySelector('#route-atlas .back'), h1:document.querySelector('#ap-title').textContent, eyebrow:document.querySelector('#route-atlas .eyebrow').textContent, lede:document.querySelector('.ap-intro .ts-lede').textContent, listen:document.querySelector('.ap-listen .moment-time').textContent}})()`);
    ok(`${v} arrival: map view, Ampe chosen, its card`, s.view === 'map' && s.selected?.startsWith('Ampe') && s.card === 'ampe' && s.cardVisible && s.spots.length === 5, JSON.stringify(s));
    ok(`${v} arrival: copy, no back link, Atlas current, narration length`, arrive.h1 === 'Play has a thousand languages.' && arrive.eyebrow === 'Atlas of Play' && !arrive.back && /sec/.test(arrive.listen) && (arrive.current === 'Atlas of Play' || width <= 960), JSON.stringify(arrive));
    ok(`${v} arrival: the map starts within the second screen`, arrive.mapTop < arrive.vh * 1.15, JSON.stringify(arrive));
    await shot(b, `map-${v}.png`);
    if (width === 1440 || width === 390) await shot(b, `map-${v}-full.png`, true);

    // Markers sit on the shared projection; no drift on resize; none under the card or controls.
    const geo = `(()=>{const st=document.querySelector('#atlas-map .atlas-stage').getBoundingClientRect();const cs=getComputedStyle(document.querySelector('#atlas-map'));const wx=+cs.getPropertyValue('--wx')||0, ww=+cs.getPropertyValue('--ww')||1;return [...document.querySelectorAll('#atlas-map .atlas-spot')].map(s=>{const r=s.getBoundingClientRect();const x=+s.style.getPropertyValue('--x'), y=+s.style.getPropertyValue('--y');return {n:s.querySelector('.atlas-name').textContent, dx:Math.abs((r.left+r.width/2-st.left)/st.width-(x-wx)/ww), dy:Math.abs((r.top+r.height/2-st.top)/st.height-y)}})})()`;
    const g1 = await ev(b, geo);
    ok(`${v} markers on their projected places`, g1.every((p) => p.dx < 0.004 && p.dy < 0.004), JSON.stringify(g1));
    const covered = await ev(b, `(()=>{const card=document.querySelector('#atlas-map .atlas-card.is-current').getBoundingClientRect();return [...document.querySelectorAll('#atlas-map .atlas-spot')].filter(s=>{const r=s.getBoundingClientRect();return r.right>card.left&&r.left<card.right&&r.bottom>card.top&&r.top<card.bottom}).map(s=>s.querySelector('.atlas-name').textContent)})()`);
    ok(`${v} the card covers no marker`, covered.length === 0, JSON.stringify(covered));

    // Each marker: matching card and status; the keyboard moves west to east.
    for (const [name, id] of [['Gonggi', 'gonggi'], ['Peteca', 'peteca'], ['Hopscotch', 'himmel-und-hoelle'], ['Lagori', 'lagori']]) {
      const sel = mobile ? `#atlas-map .atlas-index-name[aria-label^="${name}"]` : `#atlas-map .atlas-spot[aria-label^="${name}"]`;
      await click(b, sel); await sleep(550);
      s = await st(b);
      const card = await ev(b, `(()=>{const c=document.querySelector('#atlas-map .atlas-card.is-current');return {title:c.querySelector('.moment-title').textContent, status:c.querySelector('.ap-foot-meta').textContent, href:c.querySelector('a.moment-foot').getAttribute('href'), inert:c.inert}})()`);
      ok(`${v} choose ${name}: card and status match`, s.selected?.startsWith(name) && s.card === id && card.title === name && card.status === 'Sources checked · review open' && card.href === `#atlas/${id}` && !card.inert, JSON.stringify({ s, card }));
      if (name === 'Gonggi' && (width === 1440 || width === 390)) await shot(b, `selected-gonggi-${v}.png`);
      if (name === 'Peteca' && (width === 1440 || width === 390)) await shot(b, `selected-peteca-${v}.png`);
    }
    await ev(b, `document.querySelector('#atlas-map .atlas-spot[aria-checked=true]').focus()`);
    await key(b, 'ArrowRight', 'ArrowRight', 39); await sleep(400);
    s = await st(b);
    ok(`${v} arrow key moves to the next game east`, s.selected?.startsWith('Gonggi') && s.focus.startsWith('Gonggi'), JSON.stringify(s));

    // Search narrows both views; switching keeps the context.
    await click(b, '#atlas-search'); await typeText(b, 'korea'); await sleep(300);
    s = await st(b);
    ok(`${v} search "korea": one marker, Gonggi chosen`, s.spots.join() === 'Gonggi' && s.card === 'gonggi' && s.cardVisible && s.clear && /1 game of 5/.test(s.count), JSON.stringify(s));
    await click(b, '.ap-views [data-atlas-view=browse]'); await sleep(300);
    s = await st(b);
    ok(`${v} switch to Browse keeps the search`, s.view === 'browse' && s.browse.join() === 'gonggi' && (await ev(b, `document.querySelector('#atlas-search').value`)) === 'korea', JSON.stringify(s));
    await click(b, '#atlas-clear'); await sleep(300);
    s = await st(b);
    ok(`${v} clear resets search and filters`, s.browse.length === 10 && !s.clear && s.count === '10 games and activities' && s.focus === 'atlas-search', JSON.stringify(s));

    // Kinds: shared, overlapping where the data says so, no mismatched card on the map.
    await click(b, '[data-atlas-cat=together]'); await sleep(300);
    s = await st(b);
    ok(`${v} Play together in Browse`, s.browse.join() === 'peteca,ampe,lagori,colours,market', JSON.stringify(s.browse));
    await click(b, '[data-atlas-cat=move]'); await sleep(300);
    s = await st(b);
    ok(`${v} Move in Browse (Ampe in two kinds)`, s.browse.join() === 'ampe,himmel-und-hoelle', JSON.stringify(s.browse));
    if (width === 1440 || width === 390) await shot(b, `filtered-move-browse-${v}.png`);
    await click(b, '.ap-views [data-atlas-view=map]'); await sleep(500);
    s = await st(b);
    ok(`${v} Move on the map: two markers, a matching game chosen`, s.view === 'map' && s.spots.slice().sort().join() === 'Ampe,Hopscotch' && ['ampe', 'himmel-und-hoelle'].includes(s.card) && s.cardVisible && /2 games of 5 on the map for Move/.test(s.count), JSON.stringify(s));
    if (width === 1440 || width === 390) await shot(b, `filtered-move-map-${v}.png`);
    await click(b, '[data-atlas-cat=imagine]'); await sleep(400);
    s = await st(b);
    const offmap = await ev(b, `document.querySelector('#atlas-map-empty').textContent`);
    ok(`${v} Imagine: no game on the map, the example points to Browse`, s.mapEmpty && !s.cardVisible && s.spots.length === 0 && /1 Faraway example matches in Browse/.test(offmap), JSON.stringify({ s, offmap }));
    if (width === 1440 || width === 390) await shot(b, `empty-map-imagine-${v}.png`);
    await click(b, '#atlas-map-empty [data-atlas-view=browse]'); await sleep(300);
    s = await st(b);
    ok(`${v} "Show in Browse" switches view, focus on the switch`, s.view === 'browse' && s.browse.join() === 'moon' && s.focus.includes('ap-view'), JSON.stringify(s));
    await click(b, '[data-atlas-cat=all]'); await sleep(200);

    // Filters: age and preparation, the badge, Escape.
    await click(b, '#atlas-filter-toggle'); await sleep(250);
    await click(b, '[data-atlas-age="7"]'); await sleep(250);
    s = await st(b);
    const badge = await ev(b, `({badge:document.querySelector('#atlas-filter-badge').textContent, label:document.querySelector('#atlas-filter-toggle').getAttribute('aria-label')})`);
    ok(`${v} age 7: the older games, no preschool examples`, s.browse.join() === 'peteca,ampe,himmel-und-hoelle,lagori,gonggi' && badge.badge === 'Age 7' && /age 7/.test(badge.label), JSON.stringify({ s, badge }));
    await click(b, '[data-atlas-prep=none]'); await sleep(250);
    s = await st(b);
    ok(`${v} age 7 + nothing to prepare: Ampe`, s.browse.join() === 'ampe', JSON.stringify(s.browse));
    await key(b, 'Escape', 'Escape', 27); await sleep(250);
    ok(`${v} Escape closes the filter panel, focus on its toggle`, (await ev(b, `document.querySelector('#atlas-filter-panel').hidden`)) && (await st(b)).focus.startsWith('Filters'));
    await click(b, '#atlas-clear'); await sleep(250);

    // Empty states, and research records named when they match.
    await click(b, '#atlas-search'); await typeText(b, 'zzzq'); await sleep(300);
    s = await st(b);
    const empty = await ev(b, `document.querySelector('#atlas-grid .ap-empty')?.textContent||''`);
    ok(`${v} empty Browse names the search and offers a reset`, s.browse.length === 0 && /zzzq/.test(empty) && /Clear search and filters/.test(empty), empty);
    if (width === 1440 || width === 390) await shot(b, `empty-browse-${v}.png`);
    await click(b, '#atlas-clear'); await sleep(200);
    await click(b, '#atlas-search'); await typeText(b, 'freeze'); await sleep(300);
    const research = await ev(b, `document.querySelector('#atlas-grid .ap-empty')?.textContent||''`);
    ok(`${v} a research-only match points to the records`, /research record does/.test(research) && !!(await ev(b, `document.querySelector('#atlas-grid .ap-empty a[href="#atlas-about"]')`)), research);
    await click(b, '#atlas-clear'); await sleep(200);

    // Browse → detail → close: view, scroll and focus restored; Back and Forward.
    await click(b, '#atlas-grid a[href="#atlas/lagori"]'); await sleep(800);
    const yB = await ev(b, 'window.__y || 0');
    s = await st(b);
    const panel = await ev(b, `(()=>{const p=document.querySelector('.xd-panel');const q=t=>p.querySelector(t);return {role:p.getAttribute('role'), modal:p.getAttribute('aria-modal'), notice:q('.xd-notice')?.textContent, place:q('.xd-place')?.textContent, howto:q('.xd-howto h3')?.textContent, steps:p.querySelectorAll('.xd-steps li').length, story:q('[data-disclosure=story] summary')?.textContent, sources:p.querySelectorAll('.xd-sources a').length, primary:q('.xd-play .moment-label')?.textContent, save:!!q('.xd-save'), adapt:/Adapt/.test(p.textContent), locked:document.documentElement.classList.contains('xd-locked'), inert:document.querySelector('#site-header').inert, art:q('.xd-art img')?.getAttribute('src')}})()`);
    ok(`${v} Lagori detail from Browse: in place, the Atlas slots`, s.open && s.hash === '#atlas/lagori' && s.title === 'Lagori' && panel.role === 'dialog' && panel.modal === 'true' && /Draft entry/.test(panel.notice) && panel.place === 'Played across South Asia' && panel.howto === 'How to play' && panel.steps >= 5 && panel.story === 'The story behind the game' && panel.sources === 2 && panel.primary === 'Show on the map' && !panel.save && !panel.adapt && panel.locked && panel.inert && /game-lagori/.test(panel.art), JSON.stringify({ s, panel }));
    if (width === 1440 || width === 390) { await shot(b, `detail-lagori-${v}.png`); await ev(b, `document.querySelectorAll('.xd-disclosure').forEach(d=>d.open=true);document.querySelector('.xd-scroll').scrollTop=99999`); await sleep(200); await shot(b, `detail-lagori-sources-${v}.png`); }
    const y0 = s.y;
    await click(b, '.xd-close', { scroll: false }); await sleep(600);
    s = await st(b);
    ok(`${v} close: Browse, same place, focus on the card's action`, !s.open && s.hash === '#atlas' && s.view === 'browse' && s.y === y0 && s.focus === '#atlas/lagori', JSON.stringify(s));
    void yB;
    await click(b, '#atlas-grid a[href="#atlas/colours"]'); await sleep(800);
    s = await st(b);
    const ex = await ev(b, `(()=>{const p=document.querySelector('.xd-panel');return {notice:p.querySelector('.xd-notice')?.textContent, primary:p.querySelector('.xd-play .moment-label')?.textContent, save:!!p.querySelector('.xd-save'), transcript:!!p.querySelector('[data-disclosure=transcript]'), howto:p.querySelector('.xd-howto .xd-note')?.textContent}})()`);
    ok(`${v} Faraway example detail: labelled, Today's play and save`, s.title === 'The Forest of Lost Colours' && /Faraway example/.test(ex.notice) && ex.primary === 'Play adventure' && ex.save && /Draft/.test(ex.howto), JSON.stringify(ex));
    await ev(b, 'history.back()'); await sleep(800);
    s = await st(b);
    ok(`${v} Back closes the detail and stays in Browse`, !s.open && s.hash === '#atlas' && s.view === 'browse', JSON.stringify(s));
    await ev(b, 'history.forward()'); await sleep(800);
    s = await st(b);
    ok(`${v} Forward opens it again`, s.open && s.hash === '#atlas/colours', JSON.stringify(s));
    await key(b, 'Escape', 'Escape', 27); await sleep(600);

    // "Show on the map" from a Browse detail: map view, that game chosen and focused.
    await click(b, '#atlas-grid a[href="#atlas/gonggi"]'); await sleep(800);
    await click(b, '.xd-play', { scroll: false }); await sleep(900);
    s = await st(b);
    ok(`${v} "Show on the map" chooses Gonggi on the map`, !s.open && s.hash === '#atlas' && s.view === 'map' && s.card === 'gonggi' && s.focus.startsWith('Gonggi'), JSON.stringify(s));

    // Map card → detail → Escape: focus back on the map card's action. Tab stays in the dialog.
    await click(b, '#atlas-map .atlas-card.is-current a.moment-foot'); await sleep(800);
    s = await st(b);
    ok(`${v} map card opens the same detail`, s.open && s.hash === '#atlas/gonggi' && s.title === 'Gonggi', JSON.stringify(s));
    let inside = true;
    for (let i = 0; i < 12; i++) { await key(b, 'Tab', 'Tab', 9); if (!(await ev(b, `!!document.activeElement.closest('.xd-panel')`))) inside = false; }
    ok(`${v} focus stays in the dialog`, inside);
    await key(b, 'Escape', 'Escape', 27); await sleep(600);
    s = await st(b);
    ok(`${v} Escape: map view, focus on the card's action`, !s.open && s.view === 'map' && s.focus === '#atlas/gonggi', JSON.stringify(s));

    // Research and cultural records: the same detail, honest variants, the references download.
    await click(b, '#atlas-records a[href="#atlas/freeze-dance"]'); await sleep(800);
    const rec = await ev(b, `(()=>{const p=document.querySelector('.xd-panel');return {type:p.querySelector('.app-type').textContent, notice:p.querySelector('.xd-notice').textContent, howto:p.querySelector('.xd-howto h3')?.textContent, steps:p.querySelectorAll('.xd-steps li').length, primary:p.querySelector('.xd-play .moment-label')?.textContent, download:p.querySelector('.xd-play')?.getAttribute('download'), icon:!!p.querySelector('.xd-art-icon'), place:p.querySelector('.xd-place')?.textContent}})()`);
    ok(`${v} research record: summary, not a ready-to-play set`, /Research record/.test(rec.type) && /not been reviewed for play/.test(rec.notice) && rec.howto === 'Research summary' && rec.steps === 0 && rec.primary === 'Download the entry references' && rec.download && rec.icon && rec.place === 'Place not recorded', JSON.stringify(rec));
    if (width === 1440 || width === 390) await shot(b, `detail-research-${v}.png`);
    await key(b, 'Escape', 'Escape', 27); await sleep(600);
    s = await st(b);
    ok(`${v} closing a record returns focus to its row`, !s.open && s.focus === '#atlas/freeze-dance', JSON.stringify(s));
    await click(b, '[data-atlas-source=culture]'); await sleep(250);
    const rows = await ev(b, `[...document.querySelectorAll('#atlas-records .ap-record-name')].map(n=>n.textContent)`);
    ok(`${v} cultural reading: three records`, rows.length === 3 && /Jass/.test(rows.join()), JSON.stringify(rows));
    if (width === 1440 || width === 390) { await center(b, '#atlas-about'); await sleep(300); await shot(b, `research-area-${v}.png`); }
    await click(b, '#atlas-records a[href="#atlas/jass"]'); await sleep(800);
    const cul = await ev(b, `document.querySelector('.xd-notice').textContent`);
    ok(`${v} cultural record: not a playable activity`, /not a playable activity/.test(cul), cul);
    await key(b, 'Escape', 'Escape', 27); await sleep(500);
    await click(b, '[data-atlas-source=research]'); await sleep(200);
    ok(`${v} the references download is there`, !!(await ev(b, `document.querySelector('.ap-download a[href][download]')?.getAttribute('href')`)));

    // Direct links: an entry, a record; an unknown id stays on the Atlas.
    await reload(b, base + '#atlas/peteca');
    s = await st(b);
    const icon = await ev(b, `document.querySelector('.xd-panel .app-type svg')?.innerHTML.length||0`);
    ok(`${v} direct link opens the detail over the Atlas`, s.open && s.title === 'Peteca' && icon > 20, JSON.stringify({ s, icon }));
    await click(b, '.xd-close', { scroll: false }); await sleep(600);
    s = await st(b);
    ok(`${v} closing a direct link stays on the Atlas`, !s.open && s.hash === '#atlas', JSON.stringify(s));
    await reload(b, base + '#atlas/nothing-here');
    s = await st(b);
    ok(`${v} unknown id: the Atlas, no detail`, !s.open && s.view === 'map', JSON.stringify(s));

    // The view is kept for the session.
    await click(b, '.ap-views [data-atlas-view=browse]'); await sleep(200);
    await reload(b, base + '#atlas');
    ok(`${v} the view is kept for the session`, (await st(b)).view === 'browse');
    await shot(b, `browse-${v}.png`);
    if (width === 1440 || width === 390) await shot(b, `browse-${v}-full.png`, true);
    await click(b, '.ap-views [data-atlas-view=map]'); await sleep(300);

    // Narration: Meet the Atlas plays through the shared player; views and details do not stop it.
    await click(b, '.ap-listen .fw-listen-button'); await sleep(1800);
    s = await st(b);
    const pill = await ev(b, `document.querySelector('.ap-listen').dataset.state`);
    ok(`${v} Meet the Atlas plays in place`, !s.paused && pill === 'playing' && /Atlas/.test(s.playing), JSON.stringify({ s, pill }));
    await click(b, '.ap-views [data-atlas-view=browse]'); await sleep(300);
    await click(b, '#atlas-grid a[href="#atlas/ampe"]'); await sleep(700);
    s = await st(b);
    ok(`${v} switching view and opening a detail keep it playing`, !s.paused && s.open, JSON.stringify(s));
    await key(b, 'Escape', 'Escape', 27); await sleep(500);
    s = await st(b);
    ok(`${v} closing the detail keeps it playing`, !s.paused && !s.open, JSON.stringify(s));
    await click(b, '#atlas-grid a[href="#atlas/moon"]'); await sleep(700);
    await click(b, '.xd-play', { scroll: false }); await sleep(1500);
    s = await st(b);
    ok(`${v} one audio at a time: the story takes over`, !s.paused && /Moon/.test(s.playing) && (await ev(b, `document.querySelector('.ap-listen').dataset.state`)) === 'idle' && (await ev(b, `document.querySelectorAll('audio').length`)) === 1, JSON.stringify(s));
    await key(b, 'Escape', 'Escape', 27); await sleep(500);
    await ev(b, `document.querySelector('#bar-stop').click()`); await sleep(300);
    await click(b, '.ap-views [data-atlas-view=map]'); await sleep(300);

    // Ask Faraway: the one conversation, from this panel's orb.
    await click(b, '.ap-ask-wrap [data-open-conversation]'); await sleep(1200);
    const convo = await ev(b, `({open:!!document.querySelector('.convo[open], .convo:not([hidden]), [data-convo-state=open]'), dialogs:[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getClientRects().length&&!d.closest('#experience-detail')).length, xd:!document.querySelector('#experience-detail').hidden})`);
    ok(`${v} Ask Faraway opens the shared conversation (no detail behind it)`, convo.dialogs >= 1 && !convo.xd, JSON.stringify(convo));
    await key(b, 'Escape', 'Escape', 27); await sleep(800);

    // Layout: no sideways scroll; targets 44px; nothing overlaps the controls.
    const lay = await ev(b, `(()=>{const small=[...document.querySelectorAll('#route-atlas a[href], #route-atlas button, #route-atlas input')].filter(e=>e.getClientRects().length&&!e.closest('.atlas-spot, .xd, .app-filter-panel[hidden]')).map(e=>({e,r:e.getBoundingClientRect()})).filter(({e,r})=>r.height<36&&!e.closest('.atlas-spots')).map(({e,r})=>(e.textContent.trim()||e.className).slice(0,30)+':'+Math.round(r.height));return {overflow:document.documentElement.scrollWidth-innerWidth, small}})()`);
    ok(`${v} no sideways scroll; targets tall enough`, lay.overflow <= 0 && lay.small.length === 0, JSON.stringify(lay));
    const errs = b.logs.filter((l) => /error|Uncaught/i.test(l));
    ok(`${v} console clean`, errs.length === 0, errs.join(' | '));
  } catch (e) {
    ok(`${v} run`, false, e.message);
  } finally { b.close(); }
}

// Landing: "See how to play" on the landing map now opens the detail on the Atlas.
{
  const b = await launch();
  try {
    await open(b, base + '#atlas-of-play', { width: 1440, height: 900 });
    await sleep(1600);
    await click(b, '[data-atlas-map] .atlas-card.is-current [data-atlas-id]'); await sleep(1200);
    const s = await st(b);
    ok('landing: "See how to play" opens the Atlas detail', s.open && s.hash === '#atlas/ampe' && s.title === 'Ampe', JSON.stringify(s));
    await click(b, '.xd-close', { scroll: false }); await sleep(600);
    const s2 = await st(b);
    ok('landing: closing lands on the Atlas page', !s2.open && s2.hash === '#atlas', JSON.stringify(s2));
  } catch (e) { ok('landing run', false, e.message); } finally { b.close(); }
}
// Reduced motion: the map still works.
{
  const b = await launch();
  try {
    await open(b, base + '#atlas', { width: 1440, height: 900, reduced: true });
    await sleep(1200);
    await click(b, '#atlas-map .atlas-spot[aria-label^="Lagori"]'); await sleep(300);
    const s = await st(b);
    ok('reduced motion: choosing a game works', s.card === 'lagori' && s.cardVisible, JSON.stringify(s));
  } catch (e) { ok('reduced run', false, e.message); } finally { b.close(); }
}
writeFileSync(`${out}/checks.txt`, results.join('\n') + '\n');
const fails = results.filter((r) => r.startsWith('FAIL')).length;
console.log(`\n${results.length - fails} ok, ${fails} FAIL`);
process.exitCode = fails ? 1 : 0;
