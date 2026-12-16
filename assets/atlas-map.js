/* Refinement 06 — Atlas of Play: the illustrated world map.
   A self-contained component: data in, root element in, selection event out.

     const atlas = FarawayAtlasMap.mount(root, { games, selected, art });
     root.addEventListener('atlas:select', (e) => e.detail.id);
     atlas.select('gonggi');

   The picture and the interactive layer share ONE coordinate system: a game carries its real
   longitude and latitude (data.js, atlas.activities[].map), project() turns them into normalised
   sheet coordinates (0 to 1), and the painted map was registered to the same projection. CSS places
   the hotspots from --x/--y. On phones the sheet shows a closer window of the same map; its offset
   and scale are four CSS variables (assets/atlas-map.css), so nothing is measured or looked up here.

   Keyboard: the hotspots are one radio group. Tab enters on the chosen game, the arrow keys move
   west and east (they wrap), Home and End jump to the ends, and the choice follows the focus. The
   next Tab lands on the card's action. A change is announced once, politely.
   No GSAP, no autoplay, no zoom. The section's reveal belongs to assets/motion.js. */
(() => {
  // Gall stereographic, central window 169.5° W to 190.5° E, on the 2912 × 1536 sheet.
  const project = (lon, lat) => ({
    x: 0.52457 + 0.0024361 * lon,
    y: 0.6022 - 0.63885 * Math.tan((lat * Math.PI) / 360),
  });

  const ICONS = {
    together: '<circle cx="7" cy="8" r="3.2"/><circle cx="17" cy="8" r="3.2"/><path d="M1.8 19c.3-3.6 2.2-5.8 5.2-5.8s4.9 2.2 5 5.2c.1-3 2-5.2 5-5.2s4.9 2.2 5.2 5.800Z"/>',
    rhythm: '<path d="M9.2 4.8 19 3v11.600a3 3 0 1 1-2-2.800V7.600l-5.8 1.100v8a3 3 0 1 1-2-2.800Z"/>',
    hop: '<path d="M9 2.500h6v5.200H9zM5.6 9.200h5.600v5.200H5.600zM12.8 9.200h5.600v5.200h-5.600zM9 15.900h6v5.200H9z"/>',
    stack: '<path d="M9 4.200h6.200l.8 3.600H8.200zM6.6 9.200h11l.7 4H5.700zM3.9 14.700h16.300l.8 4.800H3z"/>',
    toss: '<circle cx="12" cy="5" r="2.7"/><circle cx="5" cy="17.5" r="2.7"/><circle cx="12" cy="17.5" r="2.7"/><circle cx="19" cy="17.5" r="2.7"/><circle cx="12" cy="11.3" r=".9"/>',
  };
  const ARROW = '<svg viewBox="0 0 24 24"><path d="M5 12h12.500M12.5 6.5 18 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2"/></svg>';
  // The marker's sun patch: one brushed, uneven round, drawn by hand rather than a circle.
  const SUN = '<svg class="atlas-sun" viewBox="0 0 100 100"><path d="M52 3C71 1 89 13 95 32c5 17 1 37-11 50C71 96 50 100 32 94 14 88 3 71 3 52 3 33 12 17 28 9c7-4 15-5 24-6Z"/></svg>';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let count = 0;

  // The landing card's contents. An instance may bring its own (mount option cardBody), for the
  // Atlas of Play page (Refinement 13.2); the article around it, and how it changes, stay the same.
  function landingBody(g) {
    const m = g.map;
    return `<div class="moment-window"><img class="moment-art" src="assets/atlas/game-${esc(m.art)}.webp" alt="${esc(m.alt)}" width="800" height="447" loading="lazy" decoding="async"></div>
      <p class="beyond-type atlas-type ts-label"><svg aria-hidden="true" viewBox="0 0 24 24">${ICONS[m.icon] || ''}</svg>${esc(m.type)}</p>
      <h3 class="moment-title ts-h4">${esc(m.label)}</h3>
      <p class="atlas-place ts-small">${esc(m.place)}</p>
      <p class="moment-copy">${esc(m.intro)}</p>
      <ul class="atlas-facts ts-small">${m.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      <button class="moment-foot" type="button" data-atlas-id="${esc(g.id)}" data-atlas-mode="research" aria-label="See how to play ${esc(m.label)}">
        <span aria-hidden="true" class="moment-disc">${ARROW}</span>
        <span class="moment-foot-text"><span class="moment-label">See how to play</span></span>
      </button>`;
  }
  function card(g, on, body, extra) {
    return `<article class="moment convo-card atlas-card${extra ? ` ${extra}` : ''}${on ? ' is-current' : ''}" data-game="${esc(g.id)}"${on ? '' : ' inert aria-hidden="true"'}>
      ${body(g)}
    </article>`;
  }

  /* Options beyond the landing's: cardBody(g) and cardClass for the card, label for the map's
     radio group. The returned filter(ids) shows only the games in ids (null: all); a choice that no
     longer matches moves to the first one shown, west to east; with none shown, the card leaves. */
  function mount(root, { games, selected, art, cardBody = landingBody, cardClass = '', label = 'Choose a game on the world map' }) {
    if (!root || !games?.length) return null;
    const uid = `atlas-${++count}`;
    // West to east: the order of the arrow keys and of the list of names.
    const list = [...games].sort((a, b) => a.map.lon - b.map.lon);
    let current = Math.max(0, list.findIndex((g) => g.id === selected));
    const name = (g) => `${g.map.label}. ${g.map.place}`;
    const radio = (g, i, cls, inner, style = '') =>
      `<button type="button" role="radio" class="${cls}" data-i="${i}" aria-checked="${i === current}" tabindex="${i === current ? 0 : -1}" aria-label="${esc(name(g))}"${style}>${inner}</button>`;

    root.classList.add('atlas-map');
    root.innerHTML = `
      <div class="atlas-stage">
        <div class="atlas-shade" aria-hidden="true"></div>
        <div class="atlas-sheet">
          <picture>
            <source media="(max-width: 720px)" type="image/webp" sizes="calc(100vw - 36px)" srcset="${art.phone.map(([w, u]) => `${u} ${w}w`).join(', ')}">
            <img class="atlas-art" alt="${esc(art.alt)}" width="2912" height="1536" loading="lazy" decoding="async" sizes="(min-width: 1472px) 1376px, (min-width: 1201px) calc(100vw - 96px), calc(100vw - 64px)" src="${art.wide[0][1]}" srcset="${art.wide.map(([w, u]) => `${u} ${w}w`).join(', ')}">
          </picture>
          <svg class="atlas-trail" aria-hidden="true" focusable="false"><defs><mask id="${uid}-m" maskUnits="userSpaceOnUse" x="0" y="0" width="4000" height="3000"><path pathLength="1"/></mask></defs><path mask="url(#${uid}-m)"/></svg>
        </div>
        <div class="atlas-spots" role="radiogroup" aria-label="${esc(label)}">
          ${list.map((g, i) => {
            const p = project(g.map.lon, g.map.lat);
            return radio(g, i, 'atlas-spot', `<span class="atlas-token" aria-hidden="true">${SUN}<img src="assets/atlas/token-${esc(g.map.art)}.webp" alt="" width="288" height="288" loading="lazy" decoding="async"></span><span class="atlas-name ts-label" aria-hidden="true">${esc(g.map.label)}</span>`, ` style="--x:${p.x.toFixed(4)};--y:${p.y.toFixed(4)};--n:${i}"`);
          }).join('')}
        </div>
      </div>
      <div class="atlas-index" role="radiogroup" aria-label="Choose a game by name">
        ${list.map((g, i) => radio(g, i, 'atlas-index-name', esc(g.map.label))).join('')}
      </div>
      <div class="atlas-cards">${list.map((g, i) => card(g, i === current, cardBody, cardClass)).join('')}</div>
      <p class="convo-vh" role="status" aria-live="polite"></p>`;

    const groups = [...root.querySelectorAll('[role=radiogroup]')];
    const cards = [...root.querySelectorAll('.atlas-card')];
    const status = root.querySelector('[role=status]');
    const stage = root.querySelector('.atlas-stage');
    const trail = root.querySelector('.atlas-trail');
    const [reveal, dots] = [trail.querySelector('mask path'), trail.lastElementChild];

    /* The dotted path from the card to the chosen place. Drawn from the two real boxes, so it fits
       every width; where the card sits below the map there is no path (CSS hides it). */
    let shown = list.map(() => true);
    function draw(animate) {
      if (getComputedStyle(trail).display === 'none' || !shown[current]) return;
      const s = stage.getBoundingClientRect();
      const c = cards[current].getBoundingClientRect();
      const t = groups[0].children[current].querySelector('.atlas-token').getBoundingClientRect();
      const scale = s.width / stage.offsetWidth || 1;
      const [W, H] = [stage.offsetWidth, stage.offsetHeight];
      const x0 = (c.right - s.left) / scale + 10;
      const top = (c.top - s.top) / scale;
      const b = { x: (t.left + t.width / 2 - s.left) / scale, y: (t.top + t.height / 2 - s.top) / scale };
      const dx = b.x - x0;
      const at = (...n) => n.map((v) => v.toFixed(1)).join(' ');
      // A little voyage. Near places: a bow over the Atlantic. Far in the east: south past both
      // capes and up through the Indian Ocean, so the path never runs through another token.
      const d = b.x > W * 0.62
        ? `M${at(x0, H * 0.955)}C${at(x0 + dx * 0.62, H * 1.01, b.x - W * 0.035, H * 0.86, b.x, b.y)}`
        : `M${at(x0, top + 52)}C${at(x0 + dx * 0.3, top - H * 0.035, b.x - dx * 0.34, Math.min(top, b.y) - H * 0.02, b.x, b.y)}`;
      dots.setAttribute('d', d);
      reveal.setAttribute('d', d);
      reveal.getAnimations?.().forEach((x) => x.cancel());
      if (animate && !calm()) reveal.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 900, easing: 'cubic-bezier(.33, 1, .68, 1)' });
    }

    function select(i, { focus, quiet } = {}) {
      const next = (i + list.length) % list.length;
      if (next !== current) {
        const before = current;
        current = next;
        groups.forEach((g) => [...g.children].forEach((b, n) => {
          b.setAttribute('aria-checked', String(n === current));
          b.tabIndex = n === current ? 0 : -1;
        }));
        cards.forEach((c, n) => {
          const on = n === current;
          c.classList.toggle('is-current', on);
          c.classList.toggle('is-leaving', n === before);
          c.toggleAttribute('inert', !on);
          if (on) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true');
        });
        root.classList.add('is-explored');      // the discovery cue has done its work
        draw(true);
        if (!quiet) status.textContent = name(list[current]);
        root.dispatchEvent(new CustomEvent('atlas:select', { bubbles: true, detail: { id: list[current].id } }));
      }
      if (focus) focus.children[current].focus({ preventScroll: true });
    }

    groups.forEach((group) => {
      group.addEventListener('click', (e) => {
        const b = e.target.closest('[role=radio]');
        if (b) select(Number(b.dataset.i));
      });
      group.addEventListener('keydown', (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: 1, End: -1 }[e.key];
        if (step === undefined) return;
        e.preventDefault();
        // The next game that is shown; Home and End start from the ends.
        let to = e.key === 'Home' ? -1 : e.key === 'End' ? list.length : current;
        for (let n = 0; n < list.length; n++) {
          to = (to + step + list.length) % list.length;
          if (shown[to]) break;
        }
        select(to, { focus: group });
      });
    });

    function filter(ids) {
      shown = list.map((g) => !ids || ids.has(g.id));
      groups.forEach((group) => [...group.children].forEach((b, n) => { b.hidden = !shown[n]; }));
      const none = !shown.some(Boolean);
      root.classList.toggle('is-empty', none);
      if (!none && !shown[current]) select(shown.indexOf(true), { quiet: true });
      draw(false);
      return none ? null : list[current].id;
    }

    new ResizeObserver(() => draw(false)).observe(stage);
    draw(false);
    return {
      select: (id) => select(list.findIndex((g) => g.id === id), { quiet: true }),
      filter,
      get selected() { return shown[current] ? list[current].id : null; },
      // The chosen game's place on the map, to give it focus (the Atlas page's "Show on the map").
      focus: () => groups.find((g) => g.offsetParent)?.children[current]?.focus({ preventScroll: true }),
    };
  }

  // The painted sheet, shared by every instance.
  const ART = {
    alt: 'An illustrated paper-cut world map with mountains, forests, deserts and wide seas.',
    wide: [960, 1376, 1920, 2752].map((w) => [w, `assets/atlas/map-${w}.webp`]),
    phone: [720, 1080].map((w) => [w, `assets/atlas/map-phone-${w}.webp`]),
  };
  window.FarawayAtlasMap = { mount, project, icons: ICONS, art: ART };

  // The landing page section.
  const root = document.querySelector('[data-atlas-map]');
  const atlas = window.FARAWAY?.atlas;
  if (root && atlas?.map) {
    // The landing instance, so the narrated tour (assets/tour.js) can select a game through select().
    window.FarawayAtlasMap.landing = mount(root, {
      games: atlas.map.games.map((id) => atlas.activities.find((a) => a.id === id)).filter(Boolean),
      selected: atlas.map.selected,
      art: ART,
    });
  }
})();
