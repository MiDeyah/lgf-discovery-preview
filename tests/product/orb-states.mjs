// Refinement 14.2: the orb's five-state contract, driven through the developer fixture
// (tests/fixtures/orb.html), which uses the production conversation, CSS and artwork.
// Levels here are synthetic test samples. Writes a state matrix per width.
// node tests/product/orb-states.mjs <outDir> [base=http://127.0.0.1:8010/]
import { launch, open, sleep } from '../lib/cdp.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const out = process.argv[2] || 'test-results/orb-states';
const base = process.argv[3] || 'http://127.0.0.1:8010/';
mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, info = '') => { const l = `${pass ? 'ok  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`; console.log(l); results.push(l); };
const PROBE = `(()=>{const o=__fixture.orb,[orbit,petals]=o.querySelectorAll('img');const ps=a=>a.getAnimations().filter(x=>x.animationName).map(x=>x.playState).join('')||'none';
  return {state:__fixture.convo.orbState,level:__fixture.convo.orbLevel,scale:+(getComputedStyle(petals).scale==='none'?1:getComputedStyle(petals).scale),orbit:ps(orbit),petals:ps(petals),anims:orbit.getAnimations().length+petals.getAnimations().length,transform:getComputedStyle(petals).transform}})()`;
const EXPECT = {
  ready: { orbit: 'running', petals: 'running', scale: 1 },
  listening: { orbit: 'running', petals: 'paused', scale: 1.015 + 0.5 * 0.05 },
  thinking: { orbit: 'running', petals: 'running', scale: 0.965 },
  speaking: { orbit: 'running', petals: 'paused', scale: 1 + 0.5 * 0.08 },
  paused: { orbit: 'paused', petals: 'paused', scale: 1 },
};
const near = (a, b) => Math.abs(a - b) < 0.002;
for (const vp of [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844, mobile: true }, { name: '320', width: 320, height: 640, mobile: true }]) {
  for (const reduced of [false, true]) {
    const v = vp.name + (reduced ? '-reduced' : '');
    const b = await launch();
    try {
      await open(b, base + 'tests/fixtures/orb.html#nopanel', { ...vp, reduced });
      for (let i = 0; i < 50 && !(await b.evaluate('!!window.__fixture?.ready')); i++) await sleep(100);
      await sleep(800);
      const frames = [];
      for (const [layout, states] of [['talk', Object.keys(EXPECT)], ['result', ['ready', 'speaking']]]) {
        await b.evaluate(`__fixture.convo.element.dataset.layout='${layout}'`); await sleep(500);
        for (const s of states) {
          await b.evaluate(`__fixture.setState('${s}');__fixture.convo.setOrbLevel(0.5)`); await sleep(900);
          const p = await b.evaluate(PROBE);
          const e = reduced ? { orbit: 'none', petals: 'none', scale: 1 } : EXPECT[s];
          if (layout === 'talk') ok(`${v} ${s}: ${e.orbit}/${e.petals}, petals scale ${e.scale.toFixed(3)}`, p.state === s && p.orbit === e.orbit && p.petals === e.petals && near(p.scale, e.scale), JSON.stringify(p));
          const r = await b.evaluate(`(()=>{const q=__fixture.orb.getBoundingClientRect();const pad=q.width*.12;return {x:Math.max(0,q.left-pad),y:Math.max(0,q.top-pad),w:q.width+2*pad,h:q.height+2*pad}})()`);
          const shot = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
          const f = `${out}/${v}-${layout}-${s}.png`; writeFileSync(f, Buffer.from(shot.data, 'base64')); frames.push(f);
        }
      }
      if (!reduced) {
        // Level contract: clamped, finite, ignored outside listening/speaking, cleared on any state change.
        const c = await b.evaluate(`(()=>{const c=__fixture.convo;c.setOrbState('speaking');const r=[NaN,Infinity,'0.5',7,-3,0.25].map(x=>c.setOrbLevel(x));const kept=c.orbLevel;c.setOrbState('ready');const cleared=c.orbLevel;const ignored=c.setOrbLevel(0.9);const bogus=c.setOrbState('dancing');return {r,kept,cleared,ignored,after:c.orbLevel,bogus}})()`);
        ok(`${v} level: NaN, ∞, text → 0; 7 → 1; −3 → 0; kept 0.25`, JSON.stringify(c.r) === '[0,0,0,1,0,0.25]' && c.kept === 0.25, JSON.stringify(c));
        ok(`${v} level cleared on state change, ignored in ready; unknown state → ready`, c.cleared === 0 && c.ignored === 0 && c.after === 0 && c.bogus === 'ready', JSON.stringify(c));
        // Interruptible: thinking → ready half-way reverses from where it is, no jump.
        await b.evaluate(`__fixture.setState('ready')`); await sleep(800);
        await b.evaluate(`__fixture.setState('thinking')`); await sleep(120);
        const mid = (await b.evaluate(PROBE)).scale;
        await b.evaluate(`__fixture.setState('ready')`); await sleep(34);
        const back = (await b.evaluate(PROBE)).scale;
        ok(`${v} thinking → ready mid-way: reverses from where it is`, mid < 1 && mid > 0.965 && back <= 1 && back >= mid - 0.001, `mid ${mid} next ${back}`);
        // paused → ready: the breath continues from the held frame.
        await b.evaluate(`__fixture.setState('paused')`); await sleep(600);
        const held1 = (await b.evaluate(PROBE)).transform; await sleep(700);
        const held2 = (await b.evaluate(PROBE)).transform;
        await b.evaluate(`__fixture.setState('ready')`); await sleep(40);
        const resumed = (await b.evaluate(PROBE)).transform;
        const sc = (t) => (t === 'none' ? 1 : +t.match(/matrix\(([^,]+)/)[1]);
        ok(`${v} paused holds the frame, ready resumes from it`, held1 === held2 && Math.abs(sc(resumed) - sc(held2)) < 0.004, `${held2} → ${resumed}`);
        // Rapid changes: 120 state/level changes at frame rate, then ready: no stacked animations, no errors.
        await b.evaluate(`(async()=>{const c=__fixture.convo,n=Object.keys(c.orbStates);for(let i=0;i<120;i++){c.setOrbState(n[i%n.length]);c.setOrbLevel((i*37%100)/100);await new Promise(r=>requestAnimationFrame(r))}c.setOrbState('ready')})()`); await sleep(1200);
        const p = await b.evaluate(PROBE);
        ok(`${v} 120 rapid changes: back to ready, two ambient animations, scale 1`, p.state === 'ready' && p.anims === 2 && near(p.scale, 1) && p.orbit === 'running' && p.petals === 'running', JSON.stringify(p));
      }
      ok(`${v} fixture console clean`, !b.logs.length, b.logs.slice(0, 3).join(' | '));
      // One strip per width: talk ready, listening, thinking, speaking, paused, then result ready, speaking.
      const sz = vp.name === '1440' ? 220 : 160;
      const args = frames.flatMap((f) => ['-i', f]);
      const filter = frames.map((_, i) => `[${i}]scale=${sz}:${sz}[s${i}]`).join(';') + ';' + frames.map((_, i) => `[s${i}]`).join('') + `hstack=inputs=${frames.length}`;
      // Evidence only, for whoever has ffmpeg; no check depends on it.
      try { execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args, '-filter_complex', filter, `${out}/matrix-${v}.png`], { stdio: 'ignore' }); } catch {}
    } finally { b.close(); }
  }
}
writeFileSync(`${out}/results.txt`, results.join('\n') + '\n');
console.log(`\n${results.filter((l) => l.startsWith('ok')).length} ok, ${results.filter((l) => l.startsWith('FAIL')).length} FAIL`);
process.exitCode = results.some((r) => r.startsWith('FAIL')) ? 1 : 0;
