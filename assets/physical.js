/* Refinement 05 / 05.1 — "Beyond the screen.": three experiences (photograph, Experience Card and
   download as one slide), turned like the pages of a picture book. No autoplay. Previous/next, the dots, a horizontal swipe on touch, and the arrow
   keys while the carousel holds focus. Only the current photo is exposed to assistive tech; the
   others are inert and aria-hidden. The crossfade lives in physical.css (instant under reduced
   motion). Without this script the first experience simply stays and the controls stay hidden.
   Self-contained: no GSAP, no ScrollTrigger (the section's reveal belongs to assets/motion.js). */
(() => {
  const root = document.querySelector('[data-carousel]');
  if (!root) return;
  const slides = [...root.querySelectorAll('.beyond-slide')];
  const controls = root.querySelector('.beyond-controls');
  const dots = [...root.querySelectorAll('.beyond-dots button')];
  if (slides.length < 2 || !controls) return;
  let current = 0;

  function show(index) {
    const before = current;
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const on = i === current;
      slide.classList.toggle('is-current', on);
      slide.toggleAttribute('inert', !on);
      if (on) slide.removeAttribute('aria-hidden'); else slide.setAttribute('aria-hidden', 'true');
    });
    dots.forEach((dot, i) => (i === current ? dot.setAttribute('aria-current', 'true') : dot.removeAttribute('aria-current')));
    // Refinement 10: the narrated tour tells its own turns from the visitor's (it sets a flag around goTo).
    if (current !== before) root.dispatchEvent(new CustomEvent('beyond:change', { bubbles: true, detail: { index: current } }));
  }

  controls.hidden = false;
  root.tabIndex = 0;   // focusable, so the arrow keys work without reaching for a control
  root.querySelector('.beyond-prev').addEventListener('click', () => show(current - 1));
  root.querySelector('.beyond-next').addEventListener('click', () => show(current + 1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => show(i)));
  // A small API for the narrated tour (assets/tour.js): show one experience, read which is shown.
  window.FarawayBeyond = { goTo: (index) => show(index), get current() { return current; } };

  root.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
  });

  // Swipe: a clearly horizontal touch or pen drag of 40px or more turns the page.
  const stage = root.querySelector('.beyond-stage');
  let start = null;
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') start = { x: e.clientX, y: e.clientY }; });
  stage.addEventListener('pointercancel', () => { start = null; });
  stage.addEventListener('pointerup', (e) => {
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
  });
})();
