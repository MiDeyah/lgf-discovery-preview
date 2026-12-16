// Refinement 14.1: cross-product regression audit. Fills the gaps of the per-page checks:
// routes and history, overflow at five widths, failed requests, accessible names, headings,
// touch targets, the narrated tour against its manifest, audio hand-off, conversation,
// blocked media and unavailable storage.
// node tests/product/audit.mjs <outDir> [base=http://127.0.0.1:8010/] [only=routes,tour,...]
import { launch, open, sleep, key } from '../lib/cdp.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2] || 'test-results/audit';
const base = process.argv[3] || 'http://127.0.0.1:8010/';
const only = (process.argv[4] || '').split(',').filter(Boolean);
const want = (k) => !only.length || only.includes(k);
mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, info = '') => { const l = `${pass ? 'ok  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`; console.log(l); results.push(l); };
const note = (l) => { console.log('    ' + l); results.push('    ' + l); };
async function shot(b, file, full = false) {
  const clip = full ? await b.evaluate('({x:0,y:0,width:innerWidth,height:Math.min(document.documentElement.scrollHeight,16000),scale:1})') : null;
  const r = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, ...(clip ? { clip } : {}) });
  writeFileSync(`${out}/${file}`, Buffer.from(r.data, 'base64'));
}
const nav = async (b, hash) => { await b.evaluate(`location.hash=${JSON.stringify(hash)}`); await sleep(700); };
const settle = (b) => b.evaluate(`Promise.all([...document.images].filter(i=>i.offsetParent&&i.loading!=='lazy').map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,3000)}))).then(()=>document.fonts.ready).then(()=>1)`);
function track(b) {
  const bad = [];
  const req = new Map();
  b.on((m) => {
    if (m.method === 'Network.requestWillBeSent') req.set(m.params.requestId, m.params.request.url);
    if (m.method === 'Network.responseReceived') {
      const { url, status, mimeType } = m.params.response;
      if (status >= 400) bad.push(`${status} ${url}`);
      if (/\.mp3(\?|$)/.test(url) && !/audio\/mpeg/.test(mimeType)) bad.push(`MIME ${mimeType} ${url}`);
      if (/\.pdf(\?|$)/.test(url) && !/pdf/.test(mimeType)) bad.push(`MIME ${mimeType} ${url}`);
    }
    if (m.method === 'Network.loadingFailed' && !m.params.canceled && !/ERR_ABORTED|BLOCKED_BY_CLIENT/.test(m.params.errorText)) bad.push(`FAILED ${m.params.errorText} ${req.get(m.params.requestId)}`);
  });
  return bad;
}

// Visible-DOM checks for the current page state.
const DOM_CHECKS = `(()=>{
  const vis=e=>{if(!e.isConnected)return false;const s=getComputedStyle(e);if(s.visibility==='hidden'||s.display==='none')return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&!e.closest('[hidden],[inert],[aria-hidden="true"]')};
  const name=e=>(e.getAttribute('aria-label')||(e.getAttribute('aria-labelledby')||'').split(' ').map(id=>document.getElementById(id)?.textContent||'').join(' ')||e.textContent||e.title||[...e.querySelectorAll('img[alt]')].map(i=>i.alt).join(' ')||e.value||'').trim();
  const controls=[...document.querySelectorAll('a[href],button,input,select,textarea,summary,[role=button],[tabindex]:not([tabindex="-1"])')].filter(vis);
  const unnamed=controls.filter(e=>!['INPUT','SELECT','TEXTAREA'].includes(e.tagName)&&!name(e)).map(e=>e.outerHTML.slice(0,90));
  const unlabelled=controls.filter(e=>['INPUT','SELECT','TEXTAREA'].includes(e.tagName)&&e.type!=='hidden'&&!e.getAttribute('aria-label')&&!e.labels?.length&&!e.getAttribute('aria-labelledby')).map(e=>e.outerHTML.slice(0,90));
  const imgs=[...document.images].filter(vis).filter(i=>!i.hasAttribute('alt')).map(i=>i.src.split('/').slice(-2).join('/'));
  const broken=[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&i.currentSrc&&vis(i)).map(i=>i.src.split('/').slice(-2).join('/'));
  const hs=[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(vis).map(h=>+h.tagName[1]);
  const skips=[];for(let i=1;i<hs.length;i++)if(hs[i]>hs[i-1]+1)skips.push(hs[i-1]+'→'+hs[i]);
  const ids={};document.querySelectorAll('[id]').forEach(e=>ids[e.id]=(ids[e.id]||0)+1);
  const dup=Object.entries(ids).filter(([,n])=>n>1).map(([k])=>k);
  // Targets under 24px with no 24px spacing clearance (WCAG 2.5.8), inline text links excluded.
  const small=controls.filter(e=>{const r=e.getBoundingClientRect();if(r.width>=24&&r.height>=24)return false;const p=e.parentElement;if(e.tagName==='A'&&p&&/^(P|LI|SPAN|SMALL|DD|EM|STRONG)$/.test(p.tagName)&&p.textContent.trim().length>e.textContent.trim().length+2)return false;return true}).map(e=>{const r=e.getBoundingClientRect();return (e.getAttribute('aria-label')||e.textContent.trim()||e.className).slice(0,30)+' '+Math.round(r.width)+'x'+Math.round(r.height)});
  const routes=[...document.querySelectorAll('.route')].filter(r=>!r.hidden).map(r=>r.id);
  const sw=document.documentElement.scrollWidth, iw=innerWidth;
  const wide=sw>iw?[...document.querySelectorAll('body *')].filter(e=>vis(e)&&e.getBoundingClientRect().right>iw+1&&getComputedStyle(e).position!=='fixed').slice(0,4).map(e=>(e.id||e.className||e.tagName).toString().slice(0,40)):[];
  return {unnamed,unlabelled,imgs,broken,skips,h1:hs.filter(h=>h===1).length,dup,small,routes,overflow:sw-iw,wide,title:document.title};
})()`;

const VIEWPORTS = [
  { name: '1920', width: 1920, height: 1080 },
  { name: '1440', width: 1440, height: 900 },
  { name: '768', width: 768, height: 1024, mobile: true },
  { name: '390', width: 390, height: 844, mobile: true },
  { name: '320', width: 320, height: 640, mobile: true },
];
const ROUTES = ['#home', '#today', '#atlas', '#world', '#my', '#create', '#train', '#characters', '#experience/colours', '#today/moon', '#world/moon', '#my/colours'];

// ---------- 1. Routes × viewports ----------
if (want('routes')) for (const vp of VIEWPORTS) {
  const b = await launch();
  const bad = track(b);
  try {
    await open(b, base + '#home', vp);
    await b.evaluate(`localStorage.setItem('lgf-v3-preview', JSON.stringify({saved:['colours','moon'],age:null,intention:'',rhythm:'Whenever it feels right'}))`).catch(() => {});
    for (const r of ROUTES) {
      await nav(b, r); await settle(b); await sleep(200);
      const d = await b.evaluate(DOM_CHECKS);
      const tag = `${vp.name} ${r}`;
      ok(`${tag}: one route shown`, d.routes.length === 1, d.routes.join(','));
      ok(`${tag}: no sideways scroll`, d.overflow <= 0, d.overflow > 0 ? `${d.overflow}px ${d.wide.join(' | ')}` : '');
      ok(`${tag}: controls named`, !d.unnamed.length, d.unnamed.slice(0, 3).join(' | '));
      ok(`${tag}: fields labelled`, !d.unlabelled.length, d.unlabelled.slice(0, 3).join(' | '));
      ok(`${tag}: images have alt`, !d.imgs.length, d.imgs.slice(0, 4).join(' '));
      ok(`${tag}: no broken images`, !d.broken.length, d.broken.join(' '));
      if (vp.name === '1440') {
        const named = await b.evaluate(`(()=>{const p=document.querySelector('#experience-detail:not([hidden]) .xd-panel');return Boolean(p&&document.getElementById(p.getAttribute('aria-labelledby'))?.textContent.trim())})()`);
        ok(`${tag}: one h1, or an open dialog with its own heading over an inert page`, d.h1 === 1 || named, `${d.h1}`);
        ok(`${tag}: no skipped heading levels`, !d.skips.length, [...new Set(d.skips)].join(' '));
        ok(`${tag}: unique ids`, !d.dup.length, d.dup.join(' '));
      }
      if (vp.mobile) ok(`${tag}: targets ≥ 24px`, !d.small.length, d.small.slice(0, 6).join(' | '));
      if (['1440', '390'].includes(vp.name) && !r.includes('/')) await shot(b, `${vp.name}-${r.slice(1)}.png`);
    }
    if (vp.name === '1440' || vp.name === '390') { await nav(b, '#home'); await settle(b); await sleep(800); await shot(b, `${vp.name}-home-full.png`, true); }
    // Invalid routes: the landing page, nothing else.
    for (const r of ['#nonsense', '#experience/bogus', '#today/bogus', '#atlas/bogus', '#world/bogus', '#my/bogus']) {
      await nav(b, r);
      const d = await b.evaluate(`({routes:[...document.querySelectorAll('.route')].filter(r=>!r.hidden).map(r=>r.id),xd:!document.querySelector('#experience-detail').hidden,txt:document.querySelector('#experience-detail').textContent.trim().slice(0,40)})`);
      ok(`${vp.name} ${r}: one sensible route, no stray detail`, d.routes.length === 1 && !d.xd, `${d.routes} detail:${d.xd} ${d.txt}`);
    }
    ok(`${vp.name} no failed requests`, !bad.length, [...new Set(bad)].slice(0, 6).join(' | '));
    ok(`${vp.name} console clean`, !b.logs.length, b.logs.slice(0, 4).join(' | '));
  } finally { b.close(); }
}

// ---------- 2. History, deep links, reload, anchors, keyboard entry ----------
if (want('history')) {
  const b = await launch();
  try {
    await open(b, base + '#home', VIEWPORTS[1]);
    const seq = ['#today', '#atlas', '#world', '#my'];
    for (const h of seq) await nav(b, h);
    const vis = () => b.evaluate(`[...document.querySelectorAll('.route')].filter(r=>!r.hidden).map(r=>r.id).join()`);
    await b.evaluate('history.back()'); await sleep(600); ok('Back: #my → #world', (await vis()) === 'route-world', await vis());
    await b.evaluate('history.back()'); await sleep(600); ok('Back: → #atlas', (await vis()) === 'route-atlas', await vis());
    await b.evaluate('history.forward()'); await sleep(600); ok('Forward: → #world', (await vis()) === 'route-world', await vis());
    for (const h of ['#atlas', '#world/moon', '#today/colours', '#my']) {
      await b.evaluate(`location.replace(${JSON.stringify(base + h)});location.reload()`); await sleep(1800);
      const d = await b.evaluate(`({r:[...document.querySelectorAll('.route')].filter(r=>!r.hidden).map(r=>r.id).join(),xd:!document.querySelector('#experience-detail').hidden,h:location.hash})`);
      ok(`reload on ${h} keeps the view`, d.r === `route-${h.slice(1).split('/')[0]}` && d.xd === h.includes('/'), JSON.stringify(d));
    }
    // Landing anchors: the section lands below the sticky header.
    await b.evaluate(`location.replace(${JSON.stringify(base + '#home')});location.reload()`); await sleep(2000);
    // Keyboard, on the fresh page: the first Tab reaches the skip link, which moves focus into main.
    await key(b, 'Tab', 'Tab', 9);
    const first = await b.evaluate(`document.activeElement.className+'|'+getComputedStyle(document.activeElement).outlineStyle+'|'+(document.activeElement.getBoundingClientRect().top>=0)`);
    ok('first Tab: visible skip link', /^skip\|/.test(first) && !/none/.test(first.split('|')[1]) && first.endsWith('true'), first);
    await key(b, 'Enter', 'Enter', 13); await sleep(300);
    ok('skip link moves focus to main', await b.evaluate(`document.activeElement.id==='main'`));
    for (const a of ['how-it-works', 'beyond', 'atlas-of-play', 'our-world']) {
      await b.evaluate(`document.querySelector('.nav-landing a[href="#${a}"]').click()`); await sleep(2200);
      const d = await b.evaluate(`(()=>{const h=document.querySelector('#site-header').getBoundingClientRect();const s=(document.querySelector('#${a} h2')||document.getElementById('${a}')).getBoundingClientRect();const cur=document.querySelector('.nav-landing a[aria-current]')?.getAttribute('href');return {top:Math.round(s.top),hb:Math.round(h.bottom),cur}})()`);
      ok(`anchor #${a}: heading below the header, in the first screen`, d.top >= d.hb - 2 && d.top <= 560, JSON.stringify(d));
      ok(`anchor #${a}: marked current`, d.cur === `#${a}`, d.cur);
    }
    // Footer links resolve to something on the page.
    const foot = await b.evaluate(`[...document.querySelectorAll('footer a[href^="#"]')].map(a=>a.getAttribute('href')).filter(h=>{const id=h.slice(1).split('/')[0];return !['home','today','atlas','world','my','create','train','characters','experience'].includes(id)&&!document.getElementById(id)})`);
    ok('footer anchors all resolve', !foot.length, foot.join(' '));
    ok('history console clean', !b.logs.length, b.logs.slice(0, 4).join(' | '));
  } finally { b.close(); }
}

// ---------- 3. Narrated tour against its manifest ----------
const SHIM_ = `(()=>{if(window.__shim)return;window.__shim=1;window.A=document.querySelector('#audio');
  Object.defineProperty(window,'playing',{configurable:true,get(){const s=A.getAttribute('src')||'';return !s?null:/tour\\.mp3/.test(s)?'tour':s.split('/').pop()}});
  window.tour={get following(){return document.querySelector('#bar-follow').getAttribute('aria-pressed')==='true'},
    get chapter(){const m=document.querySelector('#bar-time').textContent.match(/^(\\d+) of/);return m?m[1]-1:-1},
    get resumeAt(){return document.querySelector('#bar-tour-resume').hidden?null:1},
    jump(i){const s=document.querySelector('#bar-seek');s.value=Math.ceil((FARAWAY_TOUR.chapters[i].start+0.15)/FARAWAY_TOUR.duration*1000);s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}};})()`;

if (want('tour')) for (const vp of [VIEWPORTS[1], VIEWPORTS[3]]) {
  const b = await launch();
  const bad = track(b);
  const v = vp.name;
  try {
    await open(b, base + '#home', vp); await settle(b); await sleep(1500);
    await b.evaluate(SHIM_);
    const man = await b.evaluate('window.FARAWAY_TOUR.chapters.map(c=>({id:c.id,label:c.label,section:c.section,focus:c.focus||null,start:c.start}))');
    await b.evaluate(`document.querySelector('#meet-faraway').click()`); await sleep(2500);
    const st = await b.evaluate(`({playing,paused:A.paused,t:A.currentTime,bar:!document.querySelector('#playbar').hidden,follow:tour.following,title:document.querySelector('#bar-title').textContent})`);
    ok(`${v} Meet Faraway plays in the shared player, following`, st.playing === 'tour' && !st.paused && st.t > 0.3 && st.bar && st.follow, JSON.stringify(st));
    for (let i = 0; i < man.length; i++) {
      await b.evaluate(`tour.jump(${i})`); await sleep(2600);
      const d = await b.evaluate(`(()=>{const c=window.FARAWAY_TOUR.chapters[${i}];const hb=document.querySelector('#site-header').getBoundingClientRect().bottom;const pb=document.querySelector('#playbar').getBoundingClientRect().top;const s=document.getElementById(c.section).getBoundingClientRect();const f=c.focus?document.querySelector(c.focus)?.getBoundingClientRect():null;return {title:document.querySelector('#bar-title').textContent,time:document.querySelector('#bar-time').textContent,chapter:tour.chapter,t:+A.currentTime.toFixed(2),secTop:Math.round(s.top),secBottom:Math.round(s.bottom),hb:Math.round(hb),pb:Math.round(pb),f:f?{top:Math.round(f.top),bottom:Math.round(f.bottom)}:null}})()`);
      const c = man[i];
      const inView = d.f ? d.f.top >= d.hb - 4 && d.f.bottom <= d.pb + 4 : d.secTop <= d.hb + 40 && d.secBottom > d.hb + 100;
      ok(`${v} chapter ${i + 1} "${c.label}": title, time and playhead`, d.title === c.label && d.chapter === i && d.t >= c.start && d.t < c.start + 4 && d.time.startsWith(`${i + 1} of 7`), JSON.stringify({ title: d.title, time: d.time, t: d.t }));
      ok(`${v} chapter ${i + 1} → #${c.section}${c.focus ? ' (focus ' + c.focus + ')' : ''} in view`, inView, JSON.stringify({ sec: [d.secTop, d.secBottom], f: d.f, hb: d.hb, pb: d.pb }));
      if (v === '1440' || i === 0 || i === 4) await shot(b, `${v}-tour-${i + 1}-${c.id}.png`);
    }
    // Natural playback across a chapter boundary moves the page while following.
    await b.evaluate(`window.scrollTo({top:0,behavior:'instant'});tour.jump(0)`); await sleep(600);
    await b.evaluate(`A.currentTime=12.6`); await sleep(3200);
    const nat = await b.evaluate(`({c:tour.chapter,top:Math.round(document.getElementById('ready').getBoundingClientRect().top),hb:Math.round(document.querySelector('#site-header').getBoundingClientRect().bottom)})`);
    ok(`${v} playing into chapter 2 brings "Little moments" into view`, nat.c === 1 && Math.abs(nat.top - nat.hb) < 400, JSON.stringify(nat));
    // Manual browsing lets go; it does not fight the visitor.
    await b.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 200, y: 300, deltaX: 0, deltaY: 400 }); await sleep(500);
    ok(`${v} a wheel turn stops following`, !(await b.evaluate('tour.following')));
    const y0 = await b.evaluate('scrollY');
    await b.evaluate(`A.currentTime=${man[2].start - 0.6}`); await sleep(2200);
    const y1 = await b.evaluate('scrollY');
    ok(`${v} not following: the next chapter leaves the page alone`, Math.abs(y1 - y0) < 4 && (await b.evaluate('tour.chapter')) === 2, `${y0}→${y1}`);
    await b.evaluate(`document.querySelector('#bar-follow').click()`); await sleep(2200);
    const back = await b.evaluate(`({f:tour.following,pressed:document.querySelector('#bar-follow').getAttribute('aria-pressed'),top:Math.round(document.getElementById('how-it-works').getBoundingClientRect().top)})`);
    ok(`${v} Follow along on again: back to the current chapter`, back.f && back.pressed === 'true' && Math.abs(back.top) < 300, JSON.stringify(back));
    // Pause / resume with the player's own button.
    await b.evaluate(`document.querySelector('#bar-toggle').click()`); await sleep(500);
    const p1 = await b.evaluate(`({paused:A.paused,label:document.querySelector('#bar-toggle').getAttribute('aria-label'),t:A.currentTime})`);
    await sleep(800);
    const p2 = await b.evaluate('A.currentTime');
    ok(`${v} pause holds the playhead`, p1.paused && /play|resume/i.test(p1.label) && Math.abs(p2 - p1.t) < 0.01, JSON.stringify(p1));
    await b.evaluate(`document.querySelector('#bar-toggle').click()`); await sleep(900);
    ok(`${v} resume plays on`, await b.evaluate('!A.paused&&A.currentTime>' + (p1.t + 0.2)));
    // Seek slider: a keyboard step moves the playhead and the chapter readout.
    await b.evaluate(`(()=>{const s=document.querySelector('#bar-seek');s.value=Math.round(${man[5].start + 1}/window.FARAWAY_TOUR.duration*1000);s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(1500);
    const sk = await b.evaluate(`({c:tour.chapter,t:A.currentTime,title:document.querySelector('#bar-title').textContent})`);
    ok(`${v} scrubbing to chapter 6 updates player and chapter`, sk.c === 5 && sk.title === man[5].label && sk.t > man[5].start, JSON.stringify(sk));
    // Another sound during the tour (a story, a character's hello): one at a time, and the way back.
    for (const other of ['moon', 'hello-finch']) {
      await b.evaluate(`window.scrollTo({top:0,behavior:'instant'})`);
      const at = await b.evaluate('tour.chapter');
      await b.evaluate(`document.querySelector('#route-home [data-moment="${other}"]').click()`);
      await sleep(1800);
      const o = await b.evaluate(`({playing,paused:A.paused,resume:!document.querySelector('#bar-tour-resume').hidden,follow:!document.querySelector('#bar-follow').hidden,audios:[...document.querySelectorAll('audio,video')].filter(x=>!x.paused).length,title:document.querySelector('#bar-title').textContent})`);
      ok(`${v} ${other} takes the player, the tour waits with Resume tour`, o.playing && o.playing !== 'tour' && !o.paused && o.resume && !o.follow && o.audios === 1, JSON.stringify(o));
      await b.evaluate(`document.querySelector('#bar-tour-resume').click()`); await sleep(1500);
      const r = await b.evaluate(`({playing,paused:A.paused,t:A.currentTime,c:tour.chapter})`);
      ok(`${v} Resume tour after ${other}: same chapter, playing`, r.playing === 'tour' && !r.paused && r.c === at, JSON.stringify(r) + ' was ' + at);
    }
    // A conversation during the tour.
    await b.evaluate(`document.querySelector('#nav-ask').click()`); await sleep(1200);
    const cv = await b.evaluate(`({tourPaused:A.paused,dialog:!!document.querySelector('.convo[aria-modal="true"]:not([hidden]),[role=dialog][aria-modal=true]:not([hidden])'),audios:[...document.querySelectorAll('audio,video')].filter(x=>!x.paused).length})`);
    ok(`${v} Ask Faraway during the tour: no second sound`, cv.audios <= 1, JSON.stringify(cv));
    note(`${v} tour while conversation open: ${JSON.stringify(cv)}`);
    await key(b, 'Escape', 'Escape', 27); await sleep(800);
    const afterConvo = await b.evaluate(`({playing,paused:A.paused,bar:!document.querySelector('#playbar').hidden,resume:!document.querySelector('#bar-tour-resume').hidden,convo:!document.querySelector('#bar-convo').hidden})`);
    note(`${v} after Escape from the conversation: ${JSON.stringify(afterConvo)}`);
    // Completion.
    await b.evaluate(`playing==='tour'||document.querySelector('#bar-tour-resume:not([hidden])')?.click()`); await sleep(800);
    await b.evaluate(`A.play();A.currentTime=A.duration-1.2`); await sleep(2600);
    const end = await b.evaluate(`({ended:A.ended,time:document.querySelector('#bar-time').textContent,meet:document.querySelector('#meet-faraway').getAttribute('aria-label'),c:tour.chapter})`);
    ok(`${v} the tour finishes cleanly`, end.ended && /Finished/.test(end.time), JSON.stringify(end));
    // Close ends the tour.
    await b.evaluate(`document.querySelector('#bar-stop').click()`); await sleep(600);
    const cl = await b.evaluate(`({bar:document.querySelector('#playbar').hidden,playing,resume:tour.resumeAt})`);
    ok(`${v} Close player ends the tour (a docked conversation may stay)`, !cl.playing && cl.resume === null && (cl.bar || !(await b.evaluate(`!!document.querySelector('.layer-inner').offsetParent`))), JSON.stringify(cl));
    // Player clearance on the phone: it does not cover the last footer line.
    if (vp.mobile) {
      await b.evaluate(`document.querySelector('#meet-faraway').click()`); await sleep(1200);
      await b.evaluate(`document.querySelector('#bar-toggle').click();window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})`); await sleep(800);
      const cover = await b.evaluate(`(()=>{const bar=document.querySelector('#playbar').getBoundingClientRect();const last=[...document.querySelectorAll('footer a, footer p')].filter(e=>e.offsetParent).pop().getBoundingClientRect();return {barTop:Math.round(bar.top),lastBottom:Math.round(last.bottom),h:innerHeight}})()`);
      ok(`${v} player leaves the footer readable at the end of the page`, cover.lastBottom <= cover.barTop + 1, JSON.stringify(cover));
      await shot(b, `${v}-player-footer.png`);
    }
    ok(`${v} tour: no failed requests`, !bad.length, [...new Set(bad)].slice(0, 5).join(' | '));
    ok(`${v} tour console clean`, !b.logs.length, b.logs.slice(0, 4).join(' | '));
  } finally { b.close(); }
}

// ---------- 4. Conversation: open, minimise, resume, end; no microphone ----------
if (want('convo')) for (const vp of [VIEWPORTS[1], VIEWPORTS[3]]) {
  const b = await launch();
  const v = vp.name;
  try {
    await b.send('Page.enable');
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__mic=0;if(navigator.mediaDevices){navigator.mediaDevices.getUserMedia=()=>{window.__mic++;return Promise.reject(new Error('blocked'))}}` });
    await open(b, base + '#today', vp); await sleep(1200);
    await b.evaluate(`document.querySelector('#nav-ask').click()`); await sleep(1200);
    const o = await b.evaluate(`(()=>{const d=document.querySelector('.convo[role=dialog]:not([hidden])');const a=document.activeElement;return {dialog:d?.className||null,modal:d?.getAttribute('aria-modal'),named:d?.getAttribute('aria-label')||d?.getAttribute('aria-labelledby'),focusIn:d?d.contains(a):false,focus:a.className||a.tagName,disclosure:/scripted|preview/i.test(d?.textContent||'')}})()`);
    ok(`${v} Ask Faraway opens a named modal with focus inside`, o.dialog && o.focusIn && o.named, JSON.stringify(o));
    ok(`${v} scripted-preview disclosure present`, o.disclosure);
    await shot(b, `${v}-conversation.png`);
    // Tab stays inside.
    let escaped = false;
    for (let i = 0; i < 25; i++) { await key(b, 'Tab', 'Tab', 9); if (!(await b.evaluate(`!!document.activeElement.closest('.convo,[role=dialog]')`))) { escaped = await b.evaluate('document.activeElement.outerHTML.slice(0,80)'); break; } }
    ok(`${v} Tab stays in the conversation`, !escaped, escaped || '');
    // Send a prompt option if there is one.
    const opt = await b.evaluate(`(()=>{const e=[...document.querySelectorAll('.convo-options button, .convo-cards button, .convo-switch-option')].find(x=>x.offsetParent);if(!e)return null;e.click();return e.textContent.trim().slice(0,40)})()`);
    await sleep(2500);
    note(`${v} first reply option clicked: ${opt}`);
    const before = await b.evaluate(`document.querySelector('.convo').textContent.replace(/\\s+/g,' ')`);
    await b.evaluate(`document.querySelector('[data-convo="minimise"]').click()`); await sleep(900);
    const m = await b.evaluate(`({dock:!document.querySelector('#bar-convo').hidden,bar:!document.querySelector('#playbar').hidden,focus:document.activeElement.id||document.activeElement.className})`);
    ok(`${v} Minimise docks the conversation in the player layer`, m.dock && m.bar, JSON.stringify(m));
    await b.evaluate(`document.querySelector('#bar-convo-resume').click()`); await sleep(900);
    const r = await b.evaluate(`({open:!!document.querySelector('[data-convo="end"]')?.offsetParent,log:document.querySelector('.convo').textContent.replace(/\\s+/g,' ')===${JSON.stringify(before)}&&/You said/.test(document.querySelector('.convo').textContent)})`);
    ok(`${v} Resume reopens with the history`, r.open && r.log, JSON.stringify(r));
    await b.evaluate(`document.querySelector('[data-convo="end"]').click()`); await sleep(900);
    const e = await b.evaluate(`({open:!!document.querySelector('[data-convo="end"]')?.offsetParent,dock:!document.querySelector('#bar-convo').hidden,focus:document.activeElement.id||document.activeElement.className})`);
    ok(`${v} End closes it, no dock left, focus back`, !e.open && !e.dock && /nav-ask/.test(e.focus), JSON.stringify(e));
    ok(`${v} no microphone request`, (await b.evaluate('window.__mic')) === 0);
    ok(`${v} conversation console clean`, !b.logs.length, b.logs.slice(0, 4).join(' | '));
  } finally { b.close(); }
}

// ---------- 5. Resilience: blocked media, unavailable storage, reduced motion ----------
if (want('resilience')) {
  {
    const b = await launch();
    try {
      await b.send('Network.enable');
      await b.send('Network.setBlockedURLs', { urls: ['*tour.mp3*', '*colours.mp3*'] });
      await open(b, base + '#home', VIEWPORTS[1]); await sleep(1500);
      await b.evaluate(`document.querySelector('#meet-faraway').click()`); await sleep(2500);
      const d = await b.evaluate(`({err:typeof audioError!=='undefined'?audioError:'',time:document.querySelector('#bar-time').textContent,status:document.querySelector('#bar-tour-status').textContent,meet:document.querySelector('#meet-faraway').getAttribute('aria-label'),bar:!document.querySelector('#playbar').hidden})`);
      ok('missing tour audio: said plainly, nothing breaks', d.err || /unavailable|could not|can.t/i.test(d.time + d.status + d.meet), JSON.stringify(d));
      await shot(b, '1440-tour-missing-audio.png');
      ok('missing audio: no exceptions', !b.logs.some((l) => l.startsWith('EXCEPTION')), b.logs.filter((l) => l.startsWith('EXCEPTION')).join(' | '));
    } finally { b.close(); }
  }
  {
    const b = await launch();
    try {
      await b.send('Page.enable');
      await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const t=()=>{throw new DOMException('denied','SecurityError')};Object.defineProperty(window,'localStorage',{get:t,configurable:true});})()` });
      await open(b, base + '#my', VIEWPORTS[1]); await sleep(1500);
      for (const h of ['#home', '#today', '#atlas', '#world', '#my']) { await nav(b, h); }
      const d = await b.evaluate(`({route:[...document.querySelectorAll('.route')].filter(r=>!r.hidden).map(r=>r.id).join(),text:document.querySelector('#my-storage')?.textContent||''})`);
      ok('storage unavailable: every page still renders without exceptions', !b.logs.some((l) => l.startsWith('EXCEPTION')), b.logs.slice(0, 3).join(' | '));
      ok('storage unavailable: My Faraway says so', /unavailable/.test(d.text), d.text);
      // Try to save a favourite.
      await nav(b, '#today/colours'); await sleep(600);
      const s = await b.evaluate(`(()=>{const btn=[...document.querySelectorAll('#experience-detail button')].find(x=>/save/i.test(x.textContent));if(!btn)return 'no save button';btn.click();return btn.textContent.trim()})()`);
      await sleep(500);
      note(`storage unavailable: Save → ${s}; after: ${await b.evaluate(`[...document.querySelectorAll('#experience-detail button')].find(x=>/save/i.test(x.textContent))?.textContent.trim()`)}`);
      ok('storage unavailable: saving does not throw', !b.logs.some((l) => l.startsWith('EXCEPTION')), b.logs.slice(0, 3).join(' | '));
      await shot(b, '1440-storage-unavailable-detail.png');
    } finally { b.close(); }
  }
  {
    const b = await launch();
    try {
      await open(b, base + '#home', { ...VIEWPORTS[3], reduced: true }); await sleep(2800);
      const d = await b.evaluate(`({pending:document.documentElement.className,h1:getComputedStyle(document.querySelector('#hero-title')).opacity})`);
      ok('reduced motion: hero visible, no motion guard left', !/m-pending/.test(d.pending) && +d.h1 > 0.9, JSON.stringify(d));
      for (const h of ['#today', '#atlas', '#world', '#my', '#home']) await nav(b, h);
      ok('reduced motion: console clean', !b.logs.length, b.logs.slice(0, 3).join(' | '));
    } finally { b.close(); }
  }
}


// ---------- 6. Our World ----------
if (want('world')) for (const vp of [VIEWPORTS[1], VIEWPORTS[3], VIEWPORTS[4]]) {
  const b = await launch();
  const v = vp.name;
  try {
    await open(b, base + '#world', vp); await settle(b); await sleep(1200);
    const order = await b.evaluate(`[...document.querySelectorAll('.wp-chapter')].map(li=>li.innerText.match(/Chapter (\\d)/)?.[1]).join('')`);
    ok(`${v} six chapters in 1–6 DOM order`, order === '123456', order);
    const vorder = await b.evaluate(`(()=>{const r=[...document.querySelectorAll('.wp-open')].map((e,i)=>({i,t:Math.round(e.getBoundingClientRect().top+scrollY),l:Math.round(e.getBoundingClientRect().left)}));return r})()`);
    note(`${v} chapter positions: ${vorder.map((r) => `${r.i + 1}@${r.t},${r.l}`).join(' ')}`);
    // Keyboard order.
    await b.evaluate(`document.querySelector('.wp-open').focus()`);
    const seen = ['1'];
    for (let i = 0; i < 5; i++) { await key(b, 'Tab', 'Tab', 9); seen.push(await b.evaluate(`document.activeElement.closest('.wp-chapter')?.innerText.match(/Chapter (\\d)/)?.[1]||document.activeElement.className`)); }
    ok(`${v} Tab walks the chapters 1→6`, seen.join('') === '123456', seen.join(','));
    // Each chapter opens its reading detail, labelled, and closes back to its button.
    for (let i = 0; i < 6; i++) {
      const r = await b.evaluate(`(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const btn=document.querySelectorAll('.wp-open')[${i}];btn.click();await w(700);const d=document.querySelector('#world-detail');const t=d.innerText;const res={shown:!d.hidden,num:/Chapter ${i + 1}\\b/.test(t),exp:btn.getAttribute('aria-expanded'),status:/not approved for play/.test(t)&&/held until/.test(t),focus:document.activeElement===d};d.querySelector('[data-close="world-detail"]').click();await w(600);res.closed=d.hidden;res.back=document.activeElement===btn;return res})()`);
      ok(`${v} chapter ${i + 1}: opens labelled, status kept, closes to its button`, r.shown && r.num && r.exp === 'true' && r.status && r.focus && r.closed && r.back, JSON.stringify(r));
    }
    // Travel pack not woven into the six chapters.
    ok(`${v} travel pack not part of the chapters`, !(await b.evaluate(`/train|travel|railway/i.test(document.querySelector('.wp-chapters').innerText)`)));
    // Audio: introduction, Finch, Mallow, the story sample.
    for (const m of ['world', 'hello-finch', 'hello-mallow']) {
      await b.evaluate(`document.querySelector('#route-world [data-moment="${m}"]').click()`); await sleep(1600);
      const a = await b.evaluate(`(()=>{const A=document.querySelector('#audio');const item=document.querySelector('#route-world [data-moment="${m}"]').closest('[data-moment-item]');return {src:(A.getAttribute('src')||'').split('/').pop(),paused:A.paused,t:+A.currentTime.toFixed(1),state:item?.dataset.state,title:document.querySelector('#bar-title').textContent}})()`);
      ok(`${v} ${m}: plays, its control shows it`, a.src && !a.paused && a.t > 0.2 && /play/.test(a.state || ''), JSON.stringify(a));
    }
    const story = await b.evaluate(`(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const btn=[...document.querySelectorAll('#world-story button')].find(x=>/Listen/.test(x.textContent));btn.click();await w(1600);const A=document.querySelector('#audio');return {src:(A.getAttribute('src')||'').split('/').pop(),paused:A.paused,title:document.querySelector('#bar-title').textContent}})()`);
    ok(`${v} Mallow's story sample plays moon.mp3`, story.src === 'moon.mp3' && !story.paused, JSON.stringify(story));
    await b.evaluate(`document.querySelector('#bar-stop').click()`); await sleep(400);
    if (v !== '1440') { await shot(b, `${v}-world-full.png`, true); }
    ok(`${v} Our World console clean`, !b.logs.length, b.logs.slice(0, 3).join(' | '));
  } finally { b.close(); }
}

// ---------- 7. Every link and download resolves ----------
if (want('links')) {
  const b = await launch();
  try {
    await open(b, base + '#home', VIEWPORTS[1]); await sleep(1200);
    const urls = new Set();
    for (const h of ['#home', '#today', '#atlas', '#world', '#my', '#create', '#train', '#characters', '#experience/colours', '#experience/moon', '#experience/market', '#today/colours', '#today/moon']) {
      await nav(b, h);
      (await b.evaluate(`[...document.querySelectorAll('a[href]')].map(a=>a.href).filter(u=>u.startsWith(location.origin)&&!new URL(u).hash)`)).forEach((u) => urls.add(u));
    }
    const res = await b.evaluate(`Promise.all(${JSON.stringify([...urls])}.map(u=>fetch(u,{method:'HEAD'}).then(r=>({u,s:r.status,t:r.headers.get('content-type')})).catch(e=>({u,s:0}))))`);
    const bad = res.filter((r) => r.s !== 200);
    ok(`all ${res.length} same-site links and downloads resolve`, !bad.length, bad.map((r) => `${r.s} ${r.u}`).join(' | '));
    note(res.map((r) => `${r.s} ${r.t} ${r.u.replace(base, '')}`).join('\n    '));
  } finally { b.close(); }
}

writeFileSync(`${out}/results.txt`, results.join('\n') + '\n');
const fails = results.filter((l) => l.startsWith('FAIL')).length;
console.log(`\n${results.filter((l) => l.startsWith('ok')).length} ok, ${fails} FAIL`);
process.exitCode = fails ? 1 : 0;
