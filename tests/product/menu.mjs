// Refinement 04.6: fullscreen menu checks and captures. node tests/product/menu.mjs <outDir> [base=http://127.0.0.1:8010/]
import { launch, open, sleep, key } from '../lib/cdp.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2] || 'test-results/menu';
const base = process.argv[3] || 'http://127.0.0.1:8010/';
mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, info = '') => { console.log(pass ? 'ok  ' : 'FAIL', name, pass ? '' : info); results.push(pass); };
const ev = (b, js) => b.evaluate(js);
const shot = async (b, file) => { const r = await b.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${out}/${file}`, Buffer.from(r.data, 'base64')); };
const mouse = async (b, sel, type = 'mouseMoved') => {
  const p = await ev(b, `(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  await b.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
};
const click = async (b, sel) => { await ev(b, `(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e.closest('.nav'))e.scrollIntoView({block:'center',behavior:'instant'})})()`); await sleep(150); await mouse(b, sel, 'mouseMoved'); await mouse(b, sel, 'mousePressed'); await mouse(b, sel, 'mouseReleased'); };
const openMenu = async (b) => { await click(b, '#menu'); await sleep(1100); };
const isOpen = (b) => ev(b, `document.querySelector('#navlinks').classList.contains('open')`);

const views = [['1920', 1920, 1080], ['1440', 1440, 900], ['1280x640', 1280, 640], ['1024', 1024, 768], ['390', 390, 844, true]];
for (const [name, w, h, mobile] of views) {
  for (const reduced of [false, true]) {
    if (reduced && !['1440', '390'].includes(name)) continue;
    const v = name + (reduced ? '-reduced' : '');
    const b = await launch();
    try {
      await open(b, base + '#today', { width: w, height: h, mobile, reduced });
      await ev(b, 'document.fonts.ready.then(()=>1)'); await sleep(900);
      await openMenu(b);
      const s = await ev(b, `(()=>{const ways=[...document.querySelectorAll('.way')];const em=document.querySelector('.menu-title em');return {
        focus:document.activeElement.id, title:document.querySelector('.menu-title').textContent, stroke:getComputedStyle(em,'::after').content!=='none', centred:getComputedStyle(document.querySelector('.menu-title')).textAlign,
        names:ways.map(x=>x.querySelector('.way-name').textContent.trim()), dest:ways.map(x=>x.querySelector('.way-go').getAttribute('href')||'conversation'),
        arrows:ways.map(x=>{const a=x.querySelector('.way-arrow'),cs=getComputedStyle(a);return cs.display!=='none'&&a.getBoundingClientRect().width>8}).every(Boolean),
        nested:document.querySelectorAll('.way a a, .way button a, .way a button').length, my:document.querySelector('#way-my-copy').textContent,
        letsgo:ways.some(x=>getComputedStyle(x.querySelector('.way-copy'),'::after').content.includes('go')),
        over:document.querySelector('#navlinks').scrollWidth>document.querySelector('#navlinks').clientWidth}})()`);
      ok(`${v} opens, focus on the question`, s.focus === 'menu-title' && s.title === 'What would you like to do?' && s.stroke && s.centred === 'center', JSON.stringify(s));
      ok(`${v} five entries in order, one target each`, s.names.join('|') === 'Enjoy something now|Explore our world|Discover the Atlas of Play|Create something|Visit My Faraway' && s.dest.join() === '#today,#world,#atlas,conversation,#my' && s.nested === 0, JSON.stringify(s.names));
      ok(`${v} an arrow on every entry, no "Let's go"`, s.arrows && !s.letsgo);
      ok(`${v} My Faraway copy`, s.my === "Return to your family's favourite experiences and revisit the things you enjoy together.");
      ok(`${v} no sideways scroll`, !s.over);
      // Decoration: never over a word, a doorway or a control; none on tablets and phones.
      const deco = await ev(b, `(()=>{const vis=[...document.querySelectorAll('.menu-edge img')].filter(i=>i.getClientRects().length&&getComputedStyle(i.closest('.menu-edge')).display!=='none');const solid=[...document.querySelectorAll('.menu-title, .way-window, .way-title, .way-copy, #site-header a, #site-header button')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect());const hit=vis.filter(i=>{const r=i.getBoundingClientRect();return solid.some(s=>!(r.right<=s.left||r.left>=s.right||r.bottom<=s.top||r.top>=s.bottom))}).map(i=>i.className);return {shown:vis.map(i=>i.className.split(' ').pop()),hit,aria:[...document.querySelectorAll('.menu-edge')].every(e=>e.getAttribute('aria-hidden')==='true'),pointer:vis.every(i=>getComputedStyle(i).pointerEvents==='none')}})()`);
      ok(`${v} decoration clear of text and controls, hidden from AT`, deco.hit.length === 0 && deco.aria && deco.pointer && (w > 900 || deco.shown.length === 0), JSON.stringify(deco));
      if (!reduced) await shot(b, `${v}-menu.png`);
      if (name === '390') { await ev(b, `document.querySelector('#navlinks').scrollTop=1e5`); await sleep(300); await shot(b, `390-menu-end.png`); await ev(b, `document.querySelector('#navlinks').scrollTop=0`); }
      // Hover: the doorway lifts, the stroke draws, the arrow nudges; neighbours stay.
      if (!mobile) {
        const before = await ev(b, `[...document.querySelectorAll('.way')].map(x=>Math.round(x.querySelector('.way-title').getBoundingClientRect().top))`);
        await mouse(b, '.way[data-way=atlas] .way-copy'); await sleep(700);
        const hv = await ev(b, `(()=>{const m=w=>new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.way[data-way='+w+'] .way-window')).transform==='none'?undefined:getComputedStyle(document.querySelector('.way[data-way='+w+'] .way-window')).transform);return {lift:m('atlas').m42, scale:new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.way[data-way=atlas] .way-art')).transform==='none'?undefined:getComputedStyle(document.querySelector('.way[data-way=atlas] .way-art')).transform).a, stroke:getComputedStyle(document.querySelector('.way[data-way=atlas] .way-text')).backgroundSize, neighbour:m('world').m42, titles:[...document.querySelectorAll('.way')].map(x=>Math.round(x.querySelector('.way-title').getBoundingClientRect().top))}})()`);
        const moved = reduced ? hv.lift === 0 && hv.scale === 1 : Math.abs(hv.lift + 5) < .6 && hv.scale > 1.02 && hv.scale <= 1.031;
        ok(`${v} hover: ${reduced ? 'no motion, stroke shows' : 'lift 5px, scale 1.03, stroke'}; layout still`, moved && hv.stroke.startsWith('100%') && hv.neighbour === 0 && hv.titles.join() === before.join(), JSON.stringify(hv));
        if (!reduced && name === '1440') await shot(b, '1440-menu-hover.png');
        await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: h - 5 }); await sleep(500);
      }
      // Keyboard: focus ring on the whole entry; Tab stays in bar + menu.
      await key(b, 'Tab', 'Tab', 9);
      let path = [];
      for (let i = 0; i < 12; i++) { await key(b, 'Tab', 'Tab', 9); path.push(await ev(b, `(document.activeElement.closest('#site-header')?'in':'out')+':'+(document.activeElement.className.baseVal??document.activeElement.className).split(' ')[0]`)); }
      ok(`${v} Tab stays in the bar and the menu`, path.every(p => p.startsWith('in')), path.join(' '));
      for (let i = 0; i < 16 && !(await ev(b, `document.activeElement===document.querySelector('.way[data-way=world] .way-go')`)); i++) await key(b, 'Tab', 'Tab', 9);
      await sleep(600);
      // Measured at rest: on a busy machine the lift could still be running (Refinement 12 report, note 1).
      await ev(b, `Promise.all(document.querySelector('.way[data-way=world] .way-window').getAnimations().map(a=>a.finished)).then(()=>1)`);
      const fv = await ev(b, `(()=>{const way=document.querySelector('.way[data-way=world]');return {ring:getComputedStyle(way,'::before').outlineStyle, lift:new DOMMatrixReadOnly(getComputedStyle(way.querySelector('.way-window')).transform==='none'?undefined:getComputedStyle(way.querySelector('.way-window')).transform).m42}})()`);
      ok(`${v} keyboard focus: ring${reduced ? '' : ' and lift'}`, fv.ring === 'solid' && (reduced || mobile ? true : Math.abs(fv.lift + 5) < .6), JSON.stringify(fv));
      if (!reduced && name === '1440') await shot(b, '1440-menu-focus.png');
      // Escape closes, focus returns to the menu button.
      await key(b, 'Escape', 'Escape', 27); await sleep(500);
      ok(`${v} Escape closes, focus back on the menu button`, !(await isOpen(b)) && (await ev(b, 'document.activeElement.id')) === 'menu');
      // The close control.
      await openMenu(b); await click(b, '#menu'); await sleep(500);
      ok(`${v} the close control closes`, !(await isOpen(b)) && (await ev(b, `document.querySelector('#menu').getAttribute('aria-expanded')`)) === 'false');
      // Every destination.
      for (const [way, hash] of [['today', '#today'], ['world', '#world'], ['atlas', '#atlas'], ['my', '#my']]) {
        await openMenu(b); await click(b, `.way[data-way=${way}] .way-title`); await sleep(900);
        ok(`${v} ${way} → ${hash}`, (await ev(b, 'location.hash')) === hash && !(await isOpen(b)) && (await ev(b, `document.querySelector('.nav-app a[href="${hash}"]')?.getAttribute('aria-current')||''`)) === 'page');
      }
      // Create something: the one conversation, from the open menu.
      await openMenu(b); await click(b, '.way[data-way=create] .way-title'); await sleep(1600);
      ok(`${v} Create something opens the conversation`, (await ev(b, `!!document.querySelector('.convo:not([hidden])')`)) && !(await isOpen(b)));
      await key(b, 'Escape', 'Escape', 27); await sleep(1300);
      await ev(b, `document.querySelector('#bar-convo-end')?.click()`); await sleep(800);
      // Ask Faraway from the open menu: the same conversation, the menu hands over.
      await openMenu(b); await click(b, '#nav-ask'); await sleep(1600);
      ok(`${v} Ask Faraway opens the conversation`, (await ev(b, `!!document.querySelector('.convo:not([hidden])')`)) && !(await isOpen(b)));
      await key(b, 'Escape', 'Escape', 27); await sleep(1300);
      await ev(b, `document.querySelector('#bar-convo-end')?.click()`); await sleep(600);
      ok(`${v} console clean`, b.logs.length === 0, b.logs.join(' | '));
    } catch (e) { ok(`${v} run`, false, e.message); } finally { b.close(); }
  }
}
console.log(`${results.filter(Boolean).length} ok, ${results.filter(r => !r).length} FAIL`);
process.exitCode = results.some((r) => !r) ? 1 : 0;
