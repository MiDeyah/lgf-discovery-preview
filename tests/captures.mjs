// Pictures of every core surface and major state, before and after a change. Reduced motion, a fixed
// playhead and seeded preferences make them repeatable.
//   node tests/captures.mjs <outDir> <base> [widths=1440,390,320,768,1920]
//   node tests/captures.mjs compare <beforeDir> <afterDir>     counts the pixels that differ, in Chrome
// The "before" is an older checkout served on another port: node design-system/tools/serve.mjs <dir> 8020
import { launch, open, sleep, key } from './lib/cdp.mjs';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
if (process.argv[2] === 'compare') { await compare(...process.argv.slice(3)); process.exit(); }
async function compare(before, after) {
  const b = await launch(); let same = 0; const differ = [];
  const data = (f) => `data:image/png;base64,${readFileSync(f).toString('base64')}`;
  for (const f of readdirSync(before).filter((x) => x.endsWith('.png'))) {
    if (!existsSync(`${after}/${f}`)) { differ.push(`${f}  missing`); continue; }
    if (readFileSync(`${before}/${f}`).equals(readFileSync(`${after}/${f}`))) { same++; continue; }
    const r = await b.evaluate(`(async()=>{const px=async(u)=>{const i=await createImageBitmap(await(await fetch(u)).blob());const c=new OffscreenCanvas(i.width,i.height),x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.height)};
      const [p,q]=[await px(${JSON.stringify(data(`${before}/${f}`))}),await px(${JSON.stringify(data(`${after}/${f}`))})];if(p.width!==q.width||p.height!==q.height)return 'size '+p.width+'x'+p.height+' to '+q.width+'x'+q.height;
      let n=0,y0=1e9,y1=0;for(let i=0;i<p.data.length;i+=4)if(Math.abs(p.data[i]-q.data[i])+Math.abs(p.data[i+1]-q.data[i+1])+Math.abs(p.data[i+2]-q.data[i+2])>24){n++;const y=i/4/p.width|0;y0=Math.min(y0,y);y1=Math.max(y1,y)}return n?n+' px, rows '+y0+' to '+y1:''})()`);
    r ? differ.push(`${f}  ${r}`) : same++;
  }
  b.close();
  console.log(`${same} the same, ${differ.length} differ`); differ.forEach((d) => console.log('  ' + d));
}
const [out, base, widths = '1440,390,320,768,1920'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const H = { 1920: 1080, 1440: 900, 768: 1024, 390: 844, 320: 640 };
for (const w of widths.split(',').map(Number)) {
  const b = await launch();
  const js = (s) => b.evaluate(s);
  const go = async (h) => { await js(`location.hash=${JSON.stringify(h)}`); await sleep(750); };
  const ready = async () => { await js(`Promise.all([...document.images].filter(i=>i.getClientRects().length).map(i=>i.complete?1:new Promise(r=>{i.loading='eager';i.onload=i.onerror=r;setTimeout(r,2500)}))).then(()=>Promise.all([...document.images].filter(i=>i.getClientRects().length).map(i=>i.decode().catch(()=>0)))).then(()=>document.fonts.ready).then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))).then(()=>1)`); await sleep(200); };
  const shot = async (name, full) => {
    await js('document.activeElement&&document.activeElement.blur()');
    await ready();
    const clip = full ? await js('({x:0,y:0,width:innerWidth,height:Math.min(document.documentElement.scrollHeight,15000),scale:1})') : null;
    const r = await b.send('Page.captureScreenshot', { format: 'png', ...(clip ? { captureBeyondViewport: true, clip } : {}) });
    writeFileSync(`${out}/${w}-${name}.png`, Buffer.from(r.data, 'base64'));
  };
  const walk = () => js(`(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}scrollTo(0,0)})()`);
  const click = (s) => js(`(()=>{const e=document.querySelector(${JSON.stringify(s)});if(!e)throw new Error('missing '+${JSON.stringify(s)});e.click()})()`);
  const opt = (re) => js(`[...document.querySelectorAll('.convo button')].find(x=>x.offsetParent&&${re}.test(x.textContent)).click()`);
  const at = async (t) => { await js(`(async()=>{const A=document.querySelector('#audio');A.pause();A.currentTime=${t};await new Promise(r=>setTimeout(r,500))})()`); };
  const core = [1440, 390, 320].includes(w);
  try {
    await open(b, base + '#home', { width: w, height: H[w], mobile: w < 800, reduced: true }); await sleep(1500);
    for (const r of ['home', 'today', 'atlas', 'world', 'my', 'create', 'train', 'characters', 'experience/market']) { await go('#' + r); await walk(); await sleep(200); await shot(r.replace('/', '-'), true); }
    if (core) {
      await go('#today');
      await click('#today-filter-toggle'); await sleep(300); await shot('today-filters');
      await click('#today-filter-panel [data-age="4"]'); await sleep(200); await key(b, 'Escape', 'Escape', 27); await sleep(200); await shot('today-age');
      await click('#menu'); await sleep(700); await shot('menu'); await key(b, 'Escape', 'Escape', 27); await sleep(500);
      for (const id of ['colours', 'market']) { await go('#today/' + id); await shot('detail-' + id); await js(`document.querySelectorAll('#experience-detail details').forEach(d=>d.open=true)`); await js(`document.querySelector('.xd-scroll').scrollTop=700`); await sleep(200); await shot(`detail-${id}-open`); await go('#today'); }
      await go('#today/colours'); await click('#experience-detail .xd-play'); await sleep(1500); await at(60); await shot('stage-paused');
      await js(`document.querySelector('.xd-scroll').scrollTop=2000`); await sleep(150); await shot('stage-foot');
      await click('.xs-minimise'); await sleep(700); await shot('player-today');
      await click('#nav-ask'); await sleep(900); await shot('convo-talk');
      await opt('/Train trip/'); await sleep(900); await shot('convo-result');
      await click('[data-convo="minimise"]'); await sleep(900); await shot('dock-player');
      await click('#bar-convo-end'); await sleep(500); await click('#bar-stop'); await sleep(400);
      await click('#nav-ask'); await sleep(800); await opt('/^Birthday$/'); await sleep(700); await opt('/pirate/i'); await sleep(700); await opt('/Start our pirate/i'); await sleep(1200); await shot('convo-create');
      await click('[data-convo="end"]'); await sleep(700);
      await go('#atlas'); await js(`[...document.querySelectorAll('.ap-view')].find(x=>/Browse/.test(x.textContent)).click()`); await sleep(400); await shot('atlas-browse', true);
      await js(`(()=>{const i=document.querySelector('.ap-search input');i.value='zzz';i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(400); await shot('atlas-empty', true);
      await js(`[...document.querySelectorAll('.ap-view')].find(x=>/Map/.test(x.textContent)).click()`); await sleep(400); await shot('atlas-map-empty', true);
      await js(`(()=>{const i=document.querySelector('.ap-search input');i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
      await go('#atlas/gonggi'); await js(`document.querySelectorAll('#experience-detail details').forEach(d=>d.open=true)`); await shot('detail-gonggi');
      await go('#world'); await click('.wp-open'); await sleep(600); await shot('world-chapter', true);
      await js(`localStorage.setItem('lgf-v3-preview',JSON.stringify({saved:['colours','moon'],age:4,intention:'Discover a Sunday game',rhythm:'Once a week'}));location.hash='#my';location.reload()`); await sleep(1800); await shot('my-full', true);
      await click('.my-settings'); await sleep(600); await shot('settings'); await js(`document.querySelector('.xd-sheet-body').scrollTop=2000`); await sleep(200); await click('[data-ms-reset]'); await sleep(250); await shot('settings-reset'); await key(b, 'Escape', 'Escape', 27); await sleep(500);
      await click('#route-my [data-my-intention]'); await sleep(600); await shot('intention'); await key(b, 'Escape', 'Escape', 27); await sleep(500);
      await click('.my-unsave'); await sleep(300); await shot('my-feedback', true);
      await go('#home'); await click('#meet-faraway'); await sleep(1500); await at(20); await js('scrollTo(0,0)'); await sleep(300); await shot('tour-paused');
    }
    console.log(w, 'done', b.logs.slice(0, 3).join(' | '));
  } catch (e) { console.log(w, 'ERROR', e.message); } finally { b.close(); }
}
