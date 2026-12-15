/* Motion layer
   GSAP 3.15.1 core + ScrollTrigger, served locally from assets/vendor/gsap (no third-party request).
   Concept: _review/motion/konzept.md (variant C).

   Motion in Faraway behaves like paper on a table: the world opens from the blue door, layers
   settle, a crayon draws the sun marker. Below the hero, every section arrives in the same calm
   order (eyebrow, headline by line, lead, content) once it is actually in view.

   - Content is visible by default. GSAP applies hidden states only once it has loaded; the head
     guard hides the hero alone and releases it after 2.5 s whatever happens.
   - The marker under a section headline's key phrase is drawn like the hero's, after its line.
   - Every reveal fires once and never reverses. Finished elements lose their inline styles.
   - Nothing already on screen is ever hidden; a reveal never plays where nobody can see it.
   - Any pointer or key input finishes what is still arriving: the visitor's intent wins.
   - Audio states (Meet pill, moments, audio layer) belong to app.js and are never animated here.
   - The hero art and the Beyond photos drift a few percent behind the page (scrubbed parallax).
   - prefers-reduced-motion: no travel, no clip, no parallax, no hidden sections; the hero gets one soft fade.
   - The section grammar finds its blocks itself: no markup changes needed for a new section. */
(() => {
  const root = document.documentElement;
  const release = () => root.classList.remove('m-pending', 'm-pending-soft');
  if (!window.gsap || !window.ScrollTrigger) { release(); return; }

  gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const home = $('#route-home');
  const hero = $('#hero');
  const small = () => matchMedia('(max-width: 720px)').matches;

  // The reveal grammar, in one place.
  const G = {
    rise: () => (small() ? 12 : 16),  // px of travel
    dur: 0.8,                         // s, text
    durVisual: 1.1,                   // s, lead images
    ease: 'power3.out',               // close to the page's own cubic-bezier(.16, 1, .3, 1)
    each: 0.08,                       // s between siblings
    cap: 0.32,                        // s, longest total stagger in a group
    mark: { after: 0.4, dur: 0.5, ease: 'power2.inOut' },   // the sun marker: s after its line starts, as in the hero
  };
  // Parallax amplitudes (see parallax()).
  const DRIFT = {
    hero: 7,        // % of the art's height, downwards as the hero scrolls out
    photo: 4,       // ± % of the Beyond photo's height while its frame crosses the viewport
    overscan: 1.1,  // photo scale inside its frame: 5% spare per edge, more than the ±4% it moves
  };

  const stagger = (n) => (n > 1 ? Math.min(G.each, G.cap / (n - 1)) : 0);
  // Controls only fade: buttons carry their own transform transitions, and a transform on
  // .moment-action would shrink its stretched hit area while it moves.
  const travel = (d) => (i, el) => (el.matches('a, button, .btn, .moment-action') ? 0 : d);
  // The hero cut: the outline of the blue arch in reference-hero-img.webp, widening to the whole sheet.
  // Measure again if the illustration changes.
  const ARCH_FROM = 'inset(3% 21% 0% 23% round 28% 28% 0% 0% / 42% 42% 0% 0%)';
  const ARCH_TO = 'inset(0% 0% 0% 0% round 0% 0% 0% 0% / 0% 0% 0% 0%)';
  const arriving = new Set();
  const finishAll = () => arriving.forEach((anim) => anim.isActive() && anim.progress(1));

  splitHeadline();

  gsap.matchMedia().add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' }, (ctx) => {
    if (ctx.conditions.reduce) { softHero(); return; }
    heroEntrance();
    parallax();
    const undoReveals = sectionReveals(ctx);
    return () => { undoReveals?.(); root.classList.remove('m-parallax'); };
  });

  // Hidden routes have no size; once one is shown again, trigger positions are stale.
  window.addEventListener('hashchange', () => requestAnimationFrame(() => ScrollTrigger.refresh()));

  /* ---------- Hero: the one authored moment ---------- */

  function splitHeadline() {
    const h1 = hero && $('h1', hero);
    if (!h1 || $('.m-line', h1)) return;
    const lines = [[]];
    [...h1.childNodes].forEach((node) => (node.nodeName === 'BR' ? lines.push([]) : lines.at(-1).push(node)));
    h1.replaceChildren(...lines.filter((l) => l.length).map((nodes) => {
      const line = document.createElement('span');
      line.className = 'm-line';
      line.append(...nodes);
      return line;
    }));
  }

  function heroEntrance() {
    const copy = hero && $('.hero-copy', hero);
    const art = hero && $('.hero-art', hero);
    const img = art && $('.hero-img', art);
    if (!copy || !img) return release();
    const h1 = $('h1', copy);
    const lines = $$('.m-line', h1);
    const em = $('em', h1);
    const after = [...copy.children].filter((el) => el !== h1);     // lede, benefit, Meet pill
    const pieces = $$('.bird, .hero-stamp, .hero-key', art);
    const d = G.rise();
    const touched = [h1, ...lines, em, ...after, img, ...pieces].filter(Boolean);

    const tl = gsap.timeline({
      paused: true,
      defaults: { ease: G.ease },
      onComplete: () => gsap.set(touched, { clearProps: 'opacity,transform,clipPath,--m-mark,--m-y,--m-r' }),
    });

    tl.set(h1, { opacity: 1 }, 0)
      // The world opens from the doorway: a hard-edged, arch-shaped cut widens to the whole sheet.
      .fromTo(img, { clipPath: ARCH_FROM, scale: 1.02 }, { clipPath: ARCH_TO, scale: 1, duration: 1.1 }, 0)
      .fromTo(img, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power1.out' }, 0)
      .fromTo(lines, { opacity: 0, y: d }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.1 }, 0.1)
      .fromTo(after, { opacity: 0, y: travel(d * 0.75) }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.08 }, 0.3)
      // Paper pieces are laid down one after another, each with its own small turn.
      .fromTo(pieces,
        { opacity: 0, '--m-y': '-12px', '--m-r': (i) => ['-7deg', '6deg', '-5deg'][i % 3] },
        { opacity: 1, '--m-y': '0px', '--m-r': '0deg', duration: 0.7, stagger: 0.1 }, 0.45);
    // The sun marker under "an adventure." is drawn like a crayon stroke.
    if (em) tl.fromTo(em, { '--m-mark': 0 }, { '--m-mark': 1, duration: 0.5, ease: 'power2.inOut' }, 0.55);

    release();
    arriving.add(tl);
    ['pointerdown', 'keydown'].forEach((type) => window.addEventListener(type, finishAll, { capture: true }));

    // Nothing plays where nobody sees it: another route, or a reload that restored the scroll.
    if (home?.hidden || window.scrollY > hero.offsetTop + hero.offsetHeight * 0.6) return tl.progress(1);
    const decoded = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
    Promise.race([decoded, new Promise((r) => setTimeout(r, 300))]).then(() => tl.play());
  }

  function softHero() {
    // Reduced motion: no travel, no clip. The hero arrives in one short fade; sections stay put.
    if (!hero) return release();
    gsap.fromTo([...hero.children], { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power1.out', onStart: release, clearProps: 'opacity' });
  }

  /* ---------- Parallax: the key pictures drift a little behind the page ----------
     Calm, scroll-linked and smoothed (scrub). Transforms only, on layers nobody else animates:
     the hero's art wrapper (the intro owns the picture and the paper pieces inside it) and each
     Beyond slide's .beyond-photo-inner (physical.js crossfades the slides; the Experience Card
     sits beside the photo, not in it, so it never moves). The slides share one grid cell, so all
     photo layers drift together off the first frame: a slide fading in is already in place.
     Outside its range nothing updates; reduced motion has no parallax at all. */

  function parallax() {
    const art = hero && $('.hero-art', hero);
    if (art) {
      gsap.fromTo(art, { yPercent: 0 }, {
        yPercent: DRIFT.hero, ease: 'none',
        scrollTrigger: { trigger: hero, start: () => Math.max(0, hero.offsetTop - headerH()), end: 'bottom top', scrub: 0.6 },
      });
    }
    const photos = $$('#beyond .beyond-photo-inner');
    const frame = photos[0]?.parentElement;
    if (frame) {
      gsap.set(photos, { scale: DRIFT.overscan, transformOrigin: '50% 50%' });
      gsap.fromTo(photos, { yPercent: -DRIFT.photo }, {
        yPercent: DRIFT.photo, ease: 'none',
        scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
      });
    }
    if (art || frame) root.classList.add('m-parallax');
  }

  /* ---------- Sections: one reveal grammar ----------
     Every landing section below the hero is a reveal group ([data-reveal-group]). Its blocks are
     marked [data-reveal="<kind>"] and arrive in one order: eyebrow, headline (line by line, then
     the marker under its key phrase, as in the hero), lead, then the content in reading order.
     Blocks on screen together arrive together; a block further down waits until it is itself in view.

     Trigger: a unit starts when its first block's top crosses REVEAL_LINE of the visible area
     below the sticky header (about 77% of the viewport), so the reader sees it happen.
     Blocks already on screen when the page settles are never hidden: no flash on a reload or
     a deep link. Hidden states exist only as GSAP inline styles, so a failed script hides nothing.

     A new landing section needs no extra code: any `#route-home > section` is picked up.
     Markup can pin kinds with data-reveal; otherwise they are read from the elements. */

  const GROUPS = '#route-home > section:not(#hero):not(.ribbon)';
  const REVEAL_LINE = 0.75;     // of the visible height below the header
  const IN_SIGHT = 24;          // px a block must show below the line to arrive with it
  const KIND = [
    ['eyebrow', '.eyebrow'],
    ['title', 'h2'],
    ['door', '.moment-list > li'],
    ['visual', 'img, picture, figure, video, .assistant-demo, .talk-orb'],
    ['action', '.actions, .btn, a.btn, button, .talk-cta'],
    ['item', 'article, details, h3, p, .media-grid, .talk-onward'],
  ];
  // Containers are opened up so their blocks reveal one by one.
  const OPEN = 'div, ul, .section-head, .split, .copy, .cast, .cardgrid, .talk-body, .talk-inner, .talk-slot';
  const units = [];
  // Keyboard focus never lands on something still invisible.
  document.addEventListener('focusin', (e) => units.forEach((u) => !u.played && u.items.some((el) => el.contains(e.target)) && play(u, true)));

  function sectionReveals(ctx) {
    if (!home) return;
    const build = () => ctx.add(() => $$(GROUPS).forEach(buildGroup));
    // Wait until the page has settled: Chrome restores a reload's scroll position one frame after
    // `load`, and a hidden route has no layout yet.
    const settled = () => requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!home.hidden) return build();
      const shown = () => { if (home.hidden) return; window.removeEventListener('hashchange', shown); requestAnimationFrame(build); };
      window.addEventListener('hashchange', shown);
    }));
    if (document.readyState === 'complete') settled(); else window.addEventListener('load', settled, { once: true });
    return () => { units.forEach((u) => u.titles.forEach(unsplit)); units.length = 0; };
  }

  function kindOf(el) {
    if (el.dataset.reveal) return el.dataset.reveal;
    const hit = KIND.find(([, sel]) => el.matches(sel));
    return hit ? hit[0] : null;
  }

  function collect(el, out = []) {
    [...el.children].forEach((c) => {
      if (c.matches('svg, script, template, [hidden]') && !c.dataset.reveal) return;   // edges, drawings
      // Stacked panels (a carousel's slides, the inactive ones inert) arrive as one picture:
      // revealing them one by one would show the hidden slides over the current one.
      if (!c.dataset.reveal && [...c.children].some((k) => k.hasAttribute('inert'))) return out.push([c, 'visual']);
      const kind = kindOf(c);
      if (kind && !(kind === 'item' && c.matches(OPEN) && !c.matches('.media-grid, .talk-onward'))) out.push([c, kind]);
      else if (c.matches(OPEN)) collect(c, out);
      else out.push([c, 'item']);
    });
    return out;
  }

  function buildGroup(section) {
    section.setAttribute('data-reveal-group', '');
    const blocks = collect(section);
    // The paragraphs right after the headline are its lead.
    let afterTitle = false;
    blocks.forEach((b) => {
      if (b[1] === 'title') afterTitle = true;
      else if (afterTitle && b[1] === 'item' && b[0].matches('p:not(.small)') && !b[0].dataset.reveal) b[1] = 'lead';
      else if (b[1] !== 'eyebrow') afterTitle = false;
      b[0].setAttribute('data-reveal', b[1]);
    });
    if (!blocks.length) return;

    // Group blocks into units, anchored on the eyebrow or headline. A block joins a unit only if
    // it is on screen when that unit starts; anything lower waits for its own turn.
    const reach = innerHeight - line() - IN_SIGHT;
    const box = (el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY }; };
    const placed = blocks.map(([el, kind]) => ({ el, kind, ...box(el) }));
    const anchor = placed.find((b) => b.kind === 'eyebrow' || b.kind === 'title') || placed[0];
    const head = { anchor, items: [] };
    const others = [];
    placed.forEach((b) => {
      if (b.bottom > anchor.top && b.top < anchor.top + reach) head.items.push(b);
      else {
        const cur = others.at(-1);
        if (cur && b.top < cur.anchor.top + reach && b.bottom > cur.anchor.top) cur.items.push(b);
        else others.push({ anchor: b, items: [b] });
      }
    });
    [head, ...others].filter((u) => u.items.length).sort((a, b) => a.anchor.top - b.anchor.top).forEach((u) => buildUnit(u, section));
  }

  function visible() {
    return innerHeight - headerH();
  }
  function headerH() {
    return parseFloat(getComputedStyle(root).getPropertyValue('--header-h')) || $('#site-header')?.offsetHeight || 0;
  }
  function line() {
    return Math.round(headerH() + visible() * REVEAL_LINE);
  }

  function buildUnit({ anchor, items }, section) {
    // Reading order: eyebrow, headline, lead, then everything else as it stands in the page.
    const rank = { eyebrow: 0, title: 1, lead: 2 };
    const order = items.map((b, i) => ({ ...b, i })).sort((a, b) => (rank[a.kind] ?? 3) - (rank[b.kind] ?? 3) || a.i - b.i);
    // Already on screen (or above it) once the page has settled: leave it exactly as it is.
    const onScreen = order.some((b) => { const r = b.el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > headerH(); });
    if (onScreen || order.every((b) => b.bottom <= scrollY)) return;

    const unit = { items: order.map((b) => b.el), blocks: order, titles: [], played: false, anim: null };
    const d = G.rise();
    order.forEach(({ el, kind }) => {
      if (kind === 'door') return gsap.set(doorParts(el), { opacity: 0, y: (i, p) => (p.matches('.moment-window') ? d * 1.25 : travel(d * 0.75)(i, p)) });
      if (kind === 'title') return gsap.set(el, { opacity: 0 });
      // Controls only fade (see travel); pictures travel a little further, like the hero's.
      const y = kind === 'action' ? 0 : kind === 'visual' ? d * 1.5 : travel(kind === 'eyebrow' || kind === 'lead' ? d * 0.75 : d)(0, el);
      gsap.set(el, { opacity: 0, y });
    });
    units.push(unit);
    ScrollTrigger.create({
      trigger: anchor.el,
      start: () => `clamp(top ${line()}px)`,
      once: true,
      onEnter: () => play(unit, anchor.el.getBoundingClientRect().bottom < headerH()),   // jumped past: no show offscreen
    });
    unit.items.forEach((el) => el.addEventListener('pointerdown', () => unit.anim?.isActive() && unit.anim.progress(1), { capture: true }));
  }

  function doorParts(li) {
    return [...li.children];
  }

  function play(unit, instantly) {
    if (unit.played) return;
    unit.played = true;
    const d = G.rise();
    const tl = gsap.timeline({ defaults: { ease: G.ease }, onComplete: () => settle(unit) });
    unit.anim = tl;
    arriving.add(tl);
    let at = 0;
    const content = unit.blocks.filter((b) => !(b.kind in { eyebrow: 1, title: 1, lead: 1 }));
    const every = stagger(content.length);
    unit.blocks.forEach(({ el, kind }) => {
      if (kind === 'eyebrow') { tl.to(el, { opacity: 1, y: 0, duration: 0.6 }, at); at += 0.08; return; }
      if (kind === 'title') {
        const lines = split(el);
        unit.titles.push(el);
        tl.set(el, { opacity: 1 }, at);
        lines.forEach((words, i) => tl.fromTo(words, { opacity: 0, y: d }, { opacity: 1, y: 0, duration: 0.7 }, at + i * 0.1));
        // The marker waits for the line its phrase ends on. It sits on the <em>, which the split leaves alone.
        $$('em', el).forEach((em) => {
          const i = lines.findLastIndex((words) => words.some((w) => em.contains(w)));
          tl.fromTo(em, { '--m-mark': 0 }, { '--m-mark': 1, duration: G.mark.dur, ease: G.mark.ease }, at + Math.max(i, 0) * 0.1 + G.mark.after);
        });
        at += (lines.length - 1) * 0.1 + 0.2;
        return;
      }
      if (kind === 'lead') { tl.to(el, { opacity: 1, y: 0, duration: 0.6 }, at); at += 0.08; return; }
      // Content: a short stagger after the text, in reading order.
      if (kind === 'door') {
        const win = $('.moment-window', el);
        const words = doorParts(el).filter((c) => c !== win);
        // A doorway already in use (audio started before it was revealed) just appears.
        if (el.dataset.state && el.dataset.state !== 'idle') tl.set(doorParts(el), { opacity: 1, y: 0 }, at);
        else {
          if (win) tl.to(win, { opacity: 1, y: 0, duration: G.dur + 0.1 }, at);
          tl.to(words, { opacity: 1, y: 0, duration: G.dur }, at + 0.12);
        }
      } else tl.to(el, { opacity: 1, y: 0, duration: kind === 'visual' ? G.durVisual : 0.6 }, at);
      at += every || 0.08;
    });
    if (instantly) tl.progress(1);
  }

  function settle(unit) {
    unit.titles.forEach((h) => {
      unsplit(h);
      $$('em', h).forEach((em) => gsap.set(em, { clearProps: '--m-mark' }));
    });
    unit.titles = [];
    const parts = unit.blocks.flatMap(({ el, kind }) => (kind === 'door' ? doorParts(el) : [el]));
    gsap.set(parts, { clearProps: 'opacity,transform,translate,rotate,scale' });
    arriving.delete(unit.anim);
  }

  // Headline lines, measured as laid out at the moment of reveal, and undone right after it,
  // so later reflows (resize, font swap) never meet stale line breaks.
  function split(h) {
    const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    const words = [];
    texts.forEach((t) => {
      const frag = document.createDocumentFragment();
      t.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) return frag.append(part);
        const w = document.createElement('span');
        w.className = 'm-w';
        w.textContent = part;
        words.push(w);
        frag.append(w);
      });
      t.replaceWith(frag);
    });
    const lines = [];
    let top = null;
    words.forEach((w) => {
      const y = Math.round(w.getBoundingClientRect().top);
      if (top === null || Math.abs(y - top) > 4) { lines.push([]); top = y; }
      lines.at(-1).push(w);
    });
    return lines;
  }

  function unsplit(h) {
    $$('.m-w', h).forEach((w) => w.replaceWith(w.textContent));
    h.normalize();
  }
})();
