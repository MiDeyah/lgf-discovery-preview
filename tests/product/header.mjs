// Header: landing vs product. node tests/product/header.mjs <outDir> [base=http://127.0.0.1:8010/]
import { launch, open, sleep } from '../lib/cdp.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2] || 'test-results/header';
const base = process.argv[3] || 'http://127.0.0.1:8010/';
mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, info = '') => { console.log(pass ? 'ok  ' : 'FAIL', name, pass ? '' : info); results.push([pass, name]); };
const ev = (b, js) => b.evaluate(js);
const go = async (b, hash) => { await ev(b, `location.hash=${JSON.stringify(hash)}`); await sleep(700); };
const head = (b) => ev(b, `(()=>{const n=document.querySelector('.site-nav'),q=s=>document.querySelector(s),R=e=>e&&e.getClientRects().length?e.getBoundingClientRect():null,t=R(q('.nav-toggle')),l=R(q('.nav-app'));return {app:document.documentElement.classList.contains('app-mode'), h:Math.round(q('#site-header').getBoundingClientRect().height), landing:!q('.nav-landing').hidden, toggle:t?Math.round(t.left)+'/'+Math.round(t.width):null, toggleText:[...q('.nav-toggle').querySelectorAll('.nav-toggle-label > span')].filter(x=>getComputedStyle(x).visibility==='visible').map(x=>x.textContent).join(), toggleHref:q('.nav-toggle').getAttribute('href'), toggleName:q('.nav-toggle').getAttribute('aria-label')||'', oldBack:!!q('.brand-back-text,.brand-back-icon'), linksShown:!!l, centre:l?Math.round((l.left+l.right)/2-innerWidth/2):null, label:q('#site-header .brand').getAttribute('aria-label'), current:[...document.querySelectorAll('.nav-app a[aria-current]')].map(a=>a.textContent+':'+a.getAttribute('aria-current')).join(), over:n.scrollWidth>n.clientWidth || q('#site-header').scrollWidth>innerWidth}})()`);

const widths = [[1920, 1080], [1440, 900], [1280, 800], [1100, 800], [1024, 768], [390, 844]];
for (const [w, h] of widths) {
  const b = await launch();
  try {
    await open(b, base + '#home', { width: w, height: h, mobile: w < 600 });
    await ev(b, 'document.fonts.ready.then(()=>1)'); await sleep(900);
    let s = await head(b);
    const enterWanted = w >= 1280 || (w > 720 && w <= 1100);
    ok(`${w} landing: anchors as before, product mode off, no old back cue`, !s.app && s.landing && !s.oldBack && s.label === "Let's Go Faraway home" && !s.over, JSON.stringify(s));
    ok(`${w} landing: toggle "Open Faraway" → #today ${enterWanted ? 'shown' : 'hidden'}`, !!s.toggle === enterWanted && s.toggleText === 'Open Faraway' && s.toggleHref === '#today' && !s.toggleName, JSON.stringify(s));
    const landing = s;
    if (w >= 1101) {
      await ev(b, `document.querySelector('#beyond').scrollIntoView({block:'start',behavior:'instant'})`); await sleep(1200);
      const spy = await ev(b, `document.querySelector('.nav-landing [aria-current]')?.textContent||''`);
      ok(`${w} landing scroll spy`, spy === 'Beyond the screen', spy);
      await ev(b, 'scrollTo({top:0,behavior:"instant"})'); await sleep(400);
    }
    const r = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: 100, scale: 1 } });
    writeFileSync(`${out}/${w}-landing.png`, Buffer.from(r.data, 'base64'));
    if (s.toggle) {
      await ev(b, `document.querySelector('.nav-toggle').click()`); await sleep(700);
      ok(`${w} Open Faraway leads to Today`, (await ev(b, 'location.hash')) === '#today');
    } else await go(b, 'today');
    for (const [hash, cur] of [['today', 'Today:page'], ['atlas', 'Atlas of Play:page'], ['world', 'Our World:page'], ['my', 'My Faraway:page'], ['create', ''], ['characters', ''], ['train', 'Today:true'], ['experience/colours', 'Today:true']]) {
      await go(b, hash);
      s = await head(b);
      // One height, one toggle at the landing's spot, links centred where the bar allows (≥1440: within 6px).
      ok(`${w} #${hash}: product header, same height and toggle spot`, s.app && !s.landing && s.h === landing.h && s.toggle === landing.toggle && (!s.toggle || (s.toggleText === 'About Faraway' && s.toggleHref === '#home' && s.toggleName.startsWith('About Faraway'))) && s.linksShown === (w > 1100) && (!s.linksShown || w < 1440 || Math.abs(s.centre) <= 6) && s.current === cur && !s.over && s.label === "Let's Go Faraway home", JSON.stringify(s));
      if (hash === 'today' || hash === 'world') {
        const r2 = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: 90, scale: 1 } });
        writeFileSync(`${out}/${w}-product-${hash}.png`, Buffer.from(r2.data, 'base64'));
      }
    }
    // Our World's Details (13.3.1): the shared detail over Our World at #world/moon; the header stays on Our World.
    await go(b, 'world');
    await ev(b, `document.querySelector('#world-story a[href="#world/moon"]').click()`); await sleep(900);
    s = await head(b);
    const overlay = await ev(b, `({open:!document.querySelector('#experience-detail').hidden, hash:location.hash})`);
    ok(`${w} Our World Details: overlay at #world/moon, Our World current`, overlay.open && overlay.hash === '#world/moon' && s.current === 'Our World:page', JSON.stringify({ s, overlay }));
    await ev(b, 'history.back()'); await sleep(800);
    s = await head(b);
    ok(`${w} Back closes it on Our World`, (await ev(b, `document.querySelector('#experience-detail').hidden`)) && (await ev(b, 'location.hash')) === '#world' && s.current === 'Our World:page', JSON.stringify(s));
    // The experience page reached from Our World (a direct step) keeps Our World as its parent, on Back/Forward too.
    await go(b, 'experience/moon');
    s = await head(b);
    const back = await ev(b, `(()=>{const a=document.querySelector('#route-experience .back');return a.getAttribute('href')+' '+a.textContent})()`);
    ok(`${w} experience page from Our World: Our World stays current`, s.current === 'Our World:true' && back === '#world ← Our World', JSON.stringify({ s, back }));
    await ev(b, 'history.back()'); await sleep(700);
    await ev(b, 'history.forward()'); await sleep(700);
    s = await head(b);
    ok(`${w} Back then Forward: same parent`, s.current === 'Our World:true', JSON.stringify(s));
    await go(b, 'my'); await go(b, 'train');
    s = await head(b);
    ok(`${w} pack from My Faraway`, s.current === 'My Faraway:true' && (await ev(b, `document.querySelector('#route-train .back').textContent`)) === '← My Faraway', JSON.stringify(s));
    await go(b, 'today'); await go(b, 'train');
    s = await head(b);
    ok(`${w} pack from Today`, s.current === 'Today:true' && (await ev(b, `document.querySelector('#route-train .back').getAttribute('href')`)) === '#today', JSON.stringify(s));
    // The toggle goes back to the introduction where it shows.
    if (landing.toggle) {
      await ev(b, `document.querySelector('.nav-toggle').click()`); await sleep(900);
      ok(`${w} About Faraway returns to the landing page`, (await ev(b, 'location.hash')) === '#home' && !(await head(b)).app);
      await go(b, 'today');
    }
    // The logo goes back to the landing page, which looks as before.
    await ev(b, `document.querySelector('#site-header .brand').click()`); await sleep(900);
    s = await head(b);
    ok(`${w} logo returns to the landing page`, (await ev(b, 'location.hash')) === '#home' && !s.app && s.landing && s.label === "Let's Go Faraway home", JSON.stringify(s));
    ok(`${w} console clean`, b.logs.length === 0, b.logs.join(' | '));
  } catch (e) { ok(`${w} run`, false, e.message); } finally { b.close(); }
}
// A direct link with no history: Today.
{
  const b = await launch();
  await open(b, base + '#experience/moon', { width: 1440, height: 900 }); await sleep(900);
  const s = await head(b);
  ok('direct #experience/moon: Today', s.current === 'Today:true', JSON.stringify(s));
  // Closing door: the right file for its size.
  await ev(b, `location.hash='home'`); await sleep(500);
  await ev(b, `(()=>{const i=document.querySelector('.closing-art');i.loading='eager';i.scrollIntoView({block:'center',behavior:'instant'})})()`); await sleep(2500);
  const img = await ev(b, `(()=>{const i=document.querySelector('.closing-art');return {src:i.currentSrc.split('/').pop(), shown:Math.round(i.getBoundingClientRect().width)}})()`);
  // 1x screen, about 346px shown: the 480px file (named -960 for the old cut), not the old 2752w pick.
  ok('closing door loads the 480px file at 1x', img.src === 'closing-portal-960.webp', JSON.stringify(img));
  b.close();
}
console.log(`${results.filter(r => r[0]).length} ok, ${results.filter(r => !r[0]).length} FAIL`);
process.exitCode = results.some((r) => !r[0]) ? 1 : 0;
