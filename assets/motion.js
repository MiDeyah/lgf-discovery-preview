/* Motion layer · BauBau
   GSAP 3.15.1 core + ScrollTrigger, served locally from assets/vendor/gsap (no third-party request).
   Concept: _review/motion/konzept.md (variant C).

   Motion in Faraway behaves like paper on a table: the world opens from the blue door, layers
   settle, a crayon draws the sun marker. Below the hero, each section gets at most one quiet gesture.

   - Content is visible by default. GSAP applies hidden states only once it has loaded; the head
     guard hides the hero alone and releases it after 2.5 s whatever happens.
   - Every reveal fires once and never reverses. Finished elements lose their inline styles.
   - Any pointer or key input finishes what is still arriving: the visitor's intent wins.
   - Audio states (Meet pill, moments, audio layer) belong to app.js and are never animated here.
   - prefers-reduced-motion: no travel, no clip, no hidden sections; the hero gets one soft fade. */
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
    start: 'top 85%',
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
    sectionReveals();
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

  /* ---------- Sections: at most one gesture each ---------- */

  function sectionReveals() {
    if (!home) return;
    // The doorways, else the lead visual of a split, else the heading. The band of steps, the FAQ
    // and the closing stay still, and so does copy beside a picture. Created in page order.
    $$(':scope > section', home).forEach((section) => {
      if (section === hero || section.matches('.faq, .closing, .ribbon')) return;
      const doors = $('.moment-list', section);
      const split = $('.split', section);
      const lead = split && [...split.children].find((c) => c.matches('img, .assistant-demo'));
      const head = $('.section-head', section);
      if (doors) reveal(doors, buildDoorways(doors));
      else if (lead) reveal(lead, buildVisual(lead));
      else if (head) reveal(head, buildText(head));
    });
  }

  function reveal(el, anim) {
    arriving.add(anim);
    // Input inside a block that is still arriving finishes it.
    el.addEventListener('pointerdown', () => anim.isActive() && anim.progress(1), { capture: true });
  }

  function trigger(el) {
    return { trigger: el, start: G.start, once: true };
  }

  function buildText(el) {
    // A plain wrapper (eyebrow + heading) is opened up so its lines stagger too.
    const kids = [...el.children].flatMap((c) => (c.tagName === 'DIV' && !c.className ? [...c.children] : [c]));
    return gsap.fromTo(kids, { opacity: 0, y: travel(G.rise()) }, {
      opacity: 1, y: 0, duration: G.dur, ease: G.ease, stagger: stagger(kids.length),
      scrollTrigger: trigger(el), onComplete: () => gsap.set(kids, { clearProps: 'opacity,transform' }),
    });
  }

  function buildVisual(el) {
    return gsap.fromTo(el, { opacity: 0, y: G.rise() * 1.5 }, {
      opacity: 1, y: 0, duration: G.durVisual, ease: G.ease,
      scrollTrigger: trigger(el), onComplete: () => gsap.set(el, { clearProps: 'opacity,transform' }),
    });
  }

  function buildDoorways(list) {
    const d = G.rise();
    const items = [...list.children];
    const every = stagger(items.length);
    const tl = gsap.timeline({ scrollTrigger: trigger(list), defaults: { ease: G.ease } });
    items.forEach((item, i) => {
      // A doorway already in use (audio started before it was revealed) just stays.
      if (item.dataset.state && item.dataset.state !== 'idle') return;
      const win = $('.moment-window', item);
      const words = [...item.children].filter((c) => c !== win);
      if (win) tl.fromTo(win, { opacity: 0, y: d * 1.25 }, { opacity: 1, y: 0, duration: G.dur + 0.1 }, i * every);
      tl.fromTo(words, { opacity: 0, y: travel(d * 0.75) }, { opacity: 1, y: 0, duration: G.dur }, i * every + 0.12);
    });
    tl.eventCallback('onComplete', () => gsap.set($$('.moment > *', list), { clearProps: 'opacity,transform' }));
    return tl;
  }
})();
