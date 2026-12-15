/* Refinement 10 — Narrated Discovery 2.0: the tour controller.

     const tour = createFarawayTour({ manifest, audio, position, isActive, isPaused, isFinished,
                                      isHome, play, seek, pause });
     tour.sync();          // after every change of the shared player (app.js updateAudio)
     tour.begin();         // the visitor starts the tour (Meet Faraway): follow along is on
     tour.renderTranscript(container);

   It owns no audio. The shared <audio> element and its controller in app.js stay the one player;
   the playhead is the only clock. The active chapter and every cue are derived from position() on
   each player event (timeupdate, seeked, play, pause, ended), never from a timer of their own, so
   buffering, pausing and seeking cannot make the page drift from the voice.

   Two separate states:
   - playback (the shared player): playing, paused, finished, replaced by another sound, stopped;
   - follow: whether the page moves with the narration. On when the visitor starts the tour; off
     for good as soon as they scroll, use an anchor, pick a game, turn a slide or tab through the
     page. "Follow along" in the player turns it back on and brings the current chapter into view.

   Cues run through the small handler table below, which only uses the components' own APIs
   (FarawayBeyond.goTo, the landing Atlas instance's select) or a data attribute the stylesheet
   answers. Nothing is created, removed or restructured in the sections. */
(() => {
  'use strict';

  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = (s) => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, '0')}`;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  window.createFarawayTour = function createFarawayTour({ manifest, audio, position, isActive, isPaused, isFinished, isHome, hasSound, play, seek, pause, errorText = () => '' }) {
    const chapters = manifest.chapters;
    const $ = (s) => document.querySelector(s);
    const ui = {
      title: $('#bar-title'),
      time: $('#bar-time'),
      follow: $('#bar-follow'),
      resume: $('#bar-tour-resume'),
      ticks: $('#bar-ticks'),
      status: $('#bar-tour-status'),
      layer: $('#playbar'),
      header: $('#site-header'),
    };

    let active = false;        // the shared player holds the tour
    let follow = false;
    let index = -1;            // the chapter on screen in the player
    let last = null;           // playhead at the previous sync
    let seeking = false;
    let resumeAt = null;       // where the tour stopped when another sound took the player
    let resumeFollow = false;  // and whether the page was following then
    let scripting = false;     // a cue is selecting something: its events are not the visitor's
    let glide = 0;             // the running scroll's frame
    let accents = [];          // [element, attribute, timer]
    let width = innerWidth;

    const chapterAt = (t) => Math.max(0, chapters.findLastIndex((c) => t + 0.002 >= c.start));

    /* ---------- Cue handlers: the only things the tour does to the sections ---------- */
    function accent(el, seconds) {
      if (!el) return;
      el.setAttribute('data-tour-cue', '');
      const timer = setTimeout(() => el.removeAttribute('data-tour-cue'), seconds * 1000);
      accents.push([el, timer]);
    }
    function clearAccents() {
      for (const [el, timer] of accents) { clearTimeout(timer); el.removeAttribute('data-tour-cue'); }
      accents = [];
    }
    const handlers = {
      moment: (cue) => accent($(`#ready .moment[data-kind="${cue.target}"]`), cue.hold),
      orb: (cue) => accent($('#how-it-works .talk-orb'), cue.hold),
      invite: (cue) => accent($('#how-it-works .talk-cta'), cue.hold),
      marker: (cue) => accent($('[data-atlas-map] .atlas-spot[aria-checked="true"]'), cue.hold),
      friend: (cue) => accent($(`.world-hello[data-character="${cue.target}"]`), cue.hold),
      slide: (cue) => { scripting = true; try { window.FarawayBeyond?.goTo(cue.target); } finally { scripting = false; } },
      game: (cue) => { scripting = true; try { window.FarawayAtlasMap?.landing?.select(cue.target); } finally { scripting = false; } },
    };
    function run(cue) {
      try { handlers[cue.run]?.(cue); } catch { /* a missing component never stops the narration */ }
    }
    // After a seek: the selections the chapter would show at this moment (accents are not replayed).
    function applyStates(i, t) {
      const latest = new Map();
      for (const cue of chapters[i].cues || []) if (cue.kind === 'state' && cue.at <= t + 0.002) latest.set(cue.run, cue);
      latest.forEach(run);
    }

    /* ---------- Moving the page ---------- */
    function target(section, focus) {
      const el = document.getElementById(section);
      if (!el || !isHome() || !el.getClientRects().length) return null;   // missing or hidden: stay
      if (section === 'hero') return 0;
      const top = ui.header?.getBoundingClientRect().height || 0;
      const bottom = ui.layer && !ui.layer.hidden ? ui.layer.offsetHeight : 0;
      const room = innerHeight - top - bottom;
      const box = el.getBoundingClientRect();
      // A section that fits sits in the middle of the free space; a taller one starts under the header,
      // its own top padding trimmed to 32px so more of what the narration names is in view.
      const pad = parseFloat(getComputedStyle(el).paddingTop) || 0;
      let y = box.top + scrollY - top + (box.height < room
        ? -(room - box.height) / 2
        : Math.min(Math.max(0, pad - 32), box.height - room));
      // The part the narration names stays whole: lower the view until its bottom clears the player,
      // but never so far that its own top slips under the header.
      const part = focus && el.querySelector(focus) || (focus && document.querySelector(focus));
      if (part?.getClientRects().length) {
        const r = part.getBoundingClientRect();
        y = Math.max(y, r.bottom + scrollY - (innerHeight - bottom - 64));
        y = Math.min(y, r.top + scrollY - top - 16);
        // Never slice the section's heading under the header: show it whole if the part still
        // clears the player, otherwise let it go entirely.
        const h = el.querySelector('h2')?.getBoundingClientRect();
        if (h) {
          const [ht, hb] = [h.top + scrollY, h.bottom + scrollY];
          if (y + top > ht - 8 && y + top < hb) {
            const whole = ht - top - 16;
            y = r.bottom + scrollY - whole <= innerHeight - bottom - 8 ? whole : Math.min(hb + 12 - top, r.top + scrollY - top - 16);
          }
        }
      }
      return Math.max(0, Math.min(Math.round(y), document.documentElement.scrollHeight - innerHeight));
    }
    function stopGlide() {
      if (glide) cancelAnimationFrame(glide);
      glide = 0;
    }
    function moveTo(chapter) {
      stopGlide();
      const y = target(chapter.section, chapter.focus);
      if (y === null) return;
      const from = scrollY;
      const distance = y - from;
      if (Math.abs(distance) < 2) return;
      if (reduced()) { scrollTo({ top: y, behavior: 'instant' }); return; }
      // One calm glide, longer for a longer way, cancelled by anything the visitor does.
      const duration = Math.min(1400, 650 + Math.abs(distance) * 0.25);
      const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / duration);
        scrollTo({ top: from + distance * ease(p), behavior: 'instant' });
        glide = p < 1 ? requestAnimationFrame(step) : 0;
      };
      glide = requestAnimationFrame(step);
    }
    function settle() { stopGlide(); clearAccents(); }

    /* ---------- Follow along ---------- */
    function setFollow(on, { say } = {}) {
      follow = on;
      if (!on) settle();
      ui.follow?.setAttribute('aria-pressed', String(on));
      if (say && ui.status) ui.status.textContent = say;
    }
    // The visitor explores on their own: the page stops moving, the voice goes on.
    function letGo() {
      if (!active || !follow) return;
      setFollow(false, { say: 'Follow along is off. The narration keeps playing.' });
    }
    ui.follow?.addEventListener('click', () => {
      if (follow) { setFollow(false); return; }
      setFollow(true);
      if (ui.status) ui.status.textContent = '';
      // Explicit re-entry at the current chapter. Selections the visitor made stay as they are.
      if (active && index >= 0) moveTo(chapters[index]);
    });

    const inBar = (node) => node instanceof Node && ui.layer?.contains(node);
    addEventListener('wheel', (e) => { if (!inBar(e.target)) letGo(); }, { passive: true });
    addEventListener('touchmove', (e) => { if (!inBar(e.target)) letGo(); }, { passive: true });
    // A press on the page's own scrollbar.
    addEventListener('pointerdown', (e) => { if (e.target === document.documentElement) letGo(); });
    addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || inBar(e.target)) return;
      const el = e.target instanceof Element ? e.target : null;
      const field = el?.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="radio"], [role="slider"], [data-carousel]');
      const control = el?.closest('button, a[href], summary');
      const scrollKeys = ['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'];
      if (e.key === 'Tab' || (scrollKeys.includes(e.key) && !field) || (e.key === ' ' && !field && !control)) letGo();
    });
    // Anchors (header, footer, any in-page link) and the components' own choices.
    document.addEventListener('click', (e) => {
      const link = e.target instanceof Element && e.target.closest('a[href^="#"]');
      if (link && !inBar(link)) letGo();
    });
    document.addEventListener('atlas:select', () => { if (!scripting) letGo(); });
    document.addEventListener('beyond:change', () => { if (!scripting) letGo(); });

    // Another product page: the tour waits (paused, position kept) and the page stops following.
    addEventListener('hashchange', () => {
      if (!active || isHome()) return;
      if (!isPaused()) pause();
      setFollow(false);
    });
    // A new width moves the sections; the chapter is brought back into view once.
    let resizeTimer = 0;
    addEventListener('resize', () => {
      if (innerWidth === width) return;    // a phone's address bar, not a new layout
      width = innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (active && follow && !isPaused() && index >= 0) moveTo(chapters[index]);
      }, 300);
    });
    audio.addEventListener('seeking', () => { if (active) seeking = true; });

    /* ---------- The player's view of the tour ---------- */
    function renderTicks() {
      if (!ui.ticks || ui.ticks.childElementCount) return;
      ui.ticks.innerHTML = chapters.slice(1).map((c) => `<i style="--at:${(c.start / manifest.duration).toFixed(4)}"></i>`).join('');
    }
    function showChapter(t) {
      const c = chapters[index];
      if (!c) return;
      if (ui.title) ui.title.textContent = c.label;
      const length = Number.isFinite(audio.duration) ? audio.duration : manifest.duration;
      if (ui.time && !errorText()) {
        // Short enough for one line beside the chapter name at every width.
        ui.time.textContent = `${index + 1} of ${chapters.length} · ${isFinished() ? 'Finished' : `${fmt(t)} / ${fmt(Math.round(length))}`}`;
      }
      for (const item of document.querySelectorAll('.tour-chapter')) {
        const on = Number(item.dataset.chapter) === index;
        if (on) item.setAttribute('aria-current', 'step'); else item.removeAttribute('aria-current');
      }
    }
    function scrollTranscript() {
      const list = document.querySelector('#bar-transcript:not([hidden]) .layer-transcript-body');
      const item = list?.querySelector(`.tour-chapter[data-chapter="${index}"]`);
      if (!item) return;
      const top = item.offsetTop - list.offsetTop - 12;
      list.scrollTo({ top, behavior: reduced() ? 'instant' : 'smooth' });
    }

    function renderTranscript(container) {
      container.innerHTML = `<ol class="tour-chapters">${chapters.map((c, i) => `
        <li class="tour-chapter" data-chapter="${i}">
          <button class="tour-jump" type="button" data-tour-chapter="${i}" aria-label="Go to chapter ${i + 1}, ${esc(c.label)}, at ${fmt(c.start)}">
            <span class="tour-num" aria-hidden="true">${i + 1}</span><span class="tour-name">${esc(c.label)}</span><span class="tour-at" aria-hidden="true">${fmt(c.start)}</span>
          </button>
          <p>${esc(c.text)}</p>
        </li>`).join('')}</ol>`;
      container.querySelectorAll('[data-tour-chapter]').forEach((button) => button.addEventListener('click', () => jump(Number(button.dataset.tourChapter))));
      showChapter(position());
    }

    // A chapter the visitor asks for: the playhead goes there and so does the page (an explicit
    // request, so it moves even with follow along off). Selections change only while following.
    function jump(i) {
      const c = chapters[i];
      if (!c || !active) return;
      settle();
      index = i;
      last = c.start;
      seeking = false;
      seek(c.start);
      if (follow) applyStates(i, c.start);
      moveTo(c);
      showChapter(c.start);
    }

    /* ---------- The one entry point from the shared player ---------- */
    function sync() {
      const now = isActive();
      if (!now) {
        if (active) {
          // Another sound took the player (a story, a greeting): remember where the tour was.
          // Closing the player (nothing playing) ends the tour instead.
          const elsewhere = hasSound() && !isFinished();
          resumeAt = elsewhere && last !== null && last < manifest.duration - 1 ? last : null;
          resumeFollow = follow;
          settle();
          active = false;
          index = -1;
          last = null;
          setFollow(false);
          if (ui.status) ui.status.textContent = '';
        }
        if (!hasSound()) resumeAt = null;   // the player was closed: the tour is over
        if (ui.follow) ui.follow.hidden = true;
        if (ui.ticks) ui.ticks.hidden = true;
        if (ui.resume) ui.resume.hidden = resumeAt === null;
        return;
      }
      if (!active) {
        active = true;
        resumeAt = null;
        index = -1;
        last = null;
        renderTicks();
      }
      if (ui.follow) ui.follow.hidden = false;
      if (ui.ticks) ui.ticks.hidden = false;
      if (ui.resume) ui.resume.hidden = true;

      const t = position();
      const halted = isPaused() || isFinished();
      const jumped = last === null || seeking || t < last - 0.05 || t - last > 1.25;
      const i = chapterAt(t);
      if (halted) settle();                 // pausing freezes the tour: nothing moves or lights up

      if (i !== index) {
        index = i;
        if (follow) {
          clearAccents();
          if (jumped) applyStates(i, t);
          moveTo(chapters[i]);
        }
        scrollTranscript();
      }
      if (follow && !halted && !jumped) {
        for (const cue of chapters[i].cues || []) if (cue.at > last && cue.at <= t + 0.002) run(cue);
      }
      seeking = audio.seeking;
      last = t;
      showChapter(t);
    }

    function begin() {
      setFollow(true);
      if (ui.status) ui.status.textContent = '';
      const at = resumeAt;
      resumeAt = null;
      play(at);
    }
    // Back to the tour after a story or a greeting: where it stopped, following as it was.
    ui.resume?.addEventListener('click', () => {
      const at = resumeAt;
      resumeAt = null;
      setFollow(resumeFollow);
      play(at);
    });

    return {
      sync,
      begin,
      renderTranscript,
      get resumeAt() { return resumeAt; },
      get following() { return follow; },
      get chapter() { return index; },
      setFollow: (on) => setFollow(on),
      jump,
    };
  };
})();
