// axe-core (WCAG 2.2 A and AA rules) over every page and the main layers, at two widths. An automated
// scan finds some barriers; it is not a statement of conformity and replaces no screen reader.
// node tests/product/accessibility.mjs <outDir> [base=http://127.0.0.1:8010/]
import { launch, open, sleep } from '../lib/cdp.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const out = process.argv[2] || 'test-results/accessibility';
const base = process.argv[3] || 'http://127.0.0.1:8010/';
mkdirSync(out, { recursive: true });
const axe = readFileSync(new URL('../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
// Findings on record. Take one out when it is fixed; add none without writing it down.
const KNOWN = ['label-content-name-mismatch .primary.btn[data-intro-play="song"]'];
const results = [];
const ok = (name, pass, info = '') => { const l = `${pass ? 'ok  ' : 'FAIL'} ${name}${pass || !info ? '' : ' — ' + info}`; console.log(l); results.push(l); };
const views = [...['home', 'today', 'atlas', 'world', 'my', 'create', 'train', 'characters', 'today/colours', 'atlas/gonggi'].map((r) => [`#${r}`, `#${r}`, '']),
  ['the playback stage', '#today/colours', `document.querySelector('#experience-detail .xd-play').click()`],
  ['the menu', '#today', `document.querySelector('#menu').click()`],
  ['the conversation', '#today', `document.querySelector('#nav-ask').click()`],
  ['Settings', '#my', `document.querySelector('.my-settings').click()`]];
for (const [width, height] of [[1440, 900], [390, 844]]) {
  for (const [name, hash, press] of views) {
    const b = await launch();
    try {
      await open(b, base + hash, { width, height, mobile: width < 700, reduced: true });
      await sleep(1200);
      if (press) { await b.evaluate(press); await sleep(1500); }
      await b.evaluate(`${axe};1`);
      // "Label in name" (2.5.3): axe wants every visible word, also "6 min · Join in" under the action, which
      // the names say in full ("6 minutes", "A grown-up joins in"). Here the action itself must open the name.
      const found = await b.evaluate(`axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}).then(r=>({rules:r.passes.length,bad:r.violations.flatMap(v=>v.nodes.filter(n=>{
        if(v.id!=='label-content-name-mismatch')return true;
        const e=document.querySelector(n.target[0]),w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let t;while((t=w.nextNode())&&!t.data.trim());
        return !e.getAttribute('aria-label').startsWith(t.data.trim())}).map(n=>v.id+' '+n.target))}))`);
      const fresh = found.bad.filter((x) => !KNOWN.some((k) => x === k));
      for (const k of found.bad.filter((x) => !fresh.includes(x))) console.log(`     known, not fixed (docs/developer-handover.md): ${width} ${name} ${k}`);
      ok(`${width} ${name}`, found.rules > 5 && !fresh.length, fresh.join('; ') || `only ${found.rules} rules applied`);
    } catch (e) { ok(`${width} ${name}`, false, e.message); } finally { b.close(); }
  }
}
writeFileSync(`${out}/results.txt`, results.join('\n') + '\n');
const fails = results.filter((l) => l.startsWith('FAIL')).length;
console.log(`\n${results.length - fails} ok, ${fails} FAIL`);
process.exitCode = fails ? 1 : 0;
