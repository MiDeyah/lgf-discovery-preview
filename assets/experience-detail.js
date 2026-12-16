/* Refinement 13.1.1 — the Experience Detail: one shared component for "what is it, what do I need,
   how do I start it". It renders a content model (below) either as a modal layer over the page
   (the card opens into it) or inline on a page (the direct-link fallback). It owns no audio and no
   data: the host passes the model and a few hooks, and keeps playback in the shared player.

   const detail = createExperienceDetail({layer, hooks});
     layer   the empty layer element (#experience-detail), a child of <body>.
     hooks   onRender(container, model)  after every render: register the primary action with the
                                         shared player (app.js registerMoments) and bind links.
             onClose(reason)             the layer wants to close (close button, Escape, backdrop);
                                         the host decides how (a route change, history.back()).
             onSave(model) -> boolean    toggle the favourite; returns the new saved state.
             onRestart(model)            play the track again from the start.
             onSeek(model, seconds)      move the shared playhead (the transcript's parts).
             playhead(model) -> {active, position, error}   for sync().
   detail.open(model, {opener, origin})  modal: lock the page, grow from `origin` (the card).
   detail.close({restoreFocus = true, instant = false})
   detail.render(model, {mount, level = 1}) inline: the same content in `mount`, h1 title.
   detail.sync()                         playback-dependent parts (current part, restart, status).
   detail.isOpen, detail.model, detail.mode

   Refinement 14.3 — the quiet stage: the same layer in a second mode, for listening or playing
   along. detail.open(model, {mode: 'stage'}) or detail.setMode('stage'|'detail') on the open layer.
   No new audio, layer or route: the host's shared player stays the only source of truth, read
   through playhead() and driven through the hooks below. Docs: docs/experience-playback.md.
             onToggle(model)             play, pause, resume or replay the model's track.
             onStop(model)               stop playback (the shared player's own stop) and leave.
             onClose('minimise')         back to browsing; playback goes on.
             playhead(model) also gives {state: idle|loading|playing|paused|ended|blocked|error, duration}.

   Model (every part but id, title and actions is optional; omit a part and its section is gone):
     {id, trackId, kind, title, description,
      art: {src, position}, type: {icon: '<svg inner>', label},
      meta: ['6 min', 'Join in', ...],
      before: {heading, text: [paragraphs]},                       preparation and safety
      related: {heading, text, items: [{title, text, href, download, external, icon}],
                guide: {summary, intro, parts: [{title, text}]}},  materials, printables, guides
      transcript: {summary, note, chapters: [{start, speaker, text, pause}]},
      about: {summary, text: [paragraphs], note},                  background for grown-ups
     Atlas slots (Refinement 13.2), used by Atlas of Play entries only:
      art: {icon: '<svg inner>'}                                   a quiet category picture when no art exists
      place: 'Played in Ghana'                                     regional or cultural association
      notice: {label, text}                                        status disclosure (draft, research only)
      howto: {heading, note, steps: [..]} | {heading, note, text: [paragraphs]}
      story: {summary, text: [paragraphs]}                         folded: the story behind the game
      sources: {summary, text: [paragraphs], items: [{title, publisher, url}], note}   folded
      actions: {primary: {kind: 'play', trackId, label, meta, note} | {kind: 'link', href, label, meta, download, action},
                save: {saved} | null, download: {href, filename} | null, restart: true|false},
      status: 'Audio unavailable in this copy.'}                   shown instead of the action */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fmt = s => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, '0')}`;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.16, 1, .3, 1)';
  const FOCUSABLE = 'a[href], button:not([disabled]), summary, input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const icon = {
    close: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
    play: '<svg class="i-play" viewBox="0 0 24 24"><path d="M8.5 6.2v11.6a.8.8 0 0 0 1.2.7l9.3-5.8a.8.8 0 0 0 0-1.4L9.7 5.5a.8.8 0 0 0-1.2.7Z"/></svg><svg class="i-pause" viewBox="0 0 24 24"><rect height="13" rx="1.2" width="3.6" x="7" y="5.5"/><rect height="13" rx="1.2" width="3.6" x="13.4" y="5.5"/></svg>',
    save: '<svg class="i-go" viewBox="0 0 24 24"><path d="M12 4.5v10.5M7.5 10.5 12 15l4.5-4.5M6 19.5h12" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2"/></svg>',
    go: '<svg class="i-go" viewBox="0 0 24 24"><path d="M5 12h12.5M12.5 6.5 18 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2"/></svg>',
    heart: '<svg aria-hidden="true" class="xd-heart" viewBox="0 0 24 24"><path d="M12 20.2s-7.8-4.6-7.8-10.1A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 7.8 2.7c0 5.5-7.8 10.1-7.8 10.1Z"/></svg>',
    download: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 19.5h14"/></svg>',
    restart: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5.5 12a6.5 6.5 0 1 0 2-4.7M5 4.5v3.6h3.6"/></svg>',
    file: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7.5 3.5h6.8l4.2 4.2v12.1a.7.7 0 0 1-.7.7H7.5a.7.7 0 0 1-.7-.7V4.2a.7.7 0 0 1 .7-.7Zm6.3.9v3.7h3.7"/></svg>',
    chevron: '<svg aria-hidden="true" class="xd-chevron" viewBox="0 0 24 24"><path d="m7 9.5 5 5 5-5"/></svg>',
    down: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6.5 9.5 12 15l5.5-5.5"/></svg>',
    stop: '<svg aria-hidden="true" viewBox="0 0 24 24"><rect height="11" rx="2" width="11" x="6.5" y="6.5"/></svg>',
    replay: '<svg class="i-replay" viewBox="0 0 24 24"><path d="M5.5 12a6.5 6.5 0 1 0 2-4.7M5 4.5v3.6h3.6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2"/></svg>',
  };
  // The layer's own scripted motion only. CSS animations and transitions inside it (a breathing
  // picture, a hover) are not ours to cancel: a cancelled CSS animation stays gone (14.2 finding).
  const cancelScripted = root => {
    for (const a of root.getAnimations({subtree: true})) if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel();
  };
  let uid = 0;

  function contentHTML(model, level) {
    const h = n => `h${Math.min(6, level + n)}`;
    const id = `xd-${++uid}`;
    const parts = [];
    parts.push(`<div class="xd-art moment-window${model.art?.icon && !model.art.src ? ' xd-art--icon' : ''}" aria-hidden="true">${model.art?.src ? `<img alt="" class="moment-art" decoding="async" src="${esc(model.art.src)}"${model.art.position ? ` style="object-position:${esc(model.art.position)}"` : ''}/>` : model.art?.icon ? `<svg class="xd-art-icon" viewBox="0 0 24 24">${model.art.icon}</svg>` : ''}<span class="moment-progress"></span></div>`);
    parts.push('<div class="xd-body">');
    if (model.type) parts.push(`<p class="app-type ts-label"><svg aria-hidden="true" viewBox="0 0 24 24">${model.type.icon || ''}</svg>${esc(model.type.label)}</p>`);
    parts.push(`<${h(0)} class="xd-title ts-h3" id="${id}-title">${esc(model.title)}</${h(0)}>`);
    if (model.description) parts.push(`<p class="xd-lede ts-lede">${esc(model.description)}</p>`);
    if (model.place) parts.push(`<p class="xd-place"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2.8a7 7 0 0 0-7 7c0 4.9 5.2 10 6.3 11a1 1 0 0 0 1.4 0c1.1-1 6.3-6.1 6.3-11a7 7 0 0 0-7-7Zm0 4.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2Z"/></svg><span>${esc(model.place)}</span></p>`);
    if (model.notice) parts.push(`<p class="xd-notice"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M15.7 3.6a2.2 2.2 0 0 1 3.1 0l1.6 1.6a2.2 2.2 0 0 1 0 3.1L9.6 19.1l-5.1 1.4a.8.8 0 0 1-1-1l1.4-5.1Z"/></svg><span><strong>${esc(model.notice.label)}</strong> ${esc(model.notice.text || '')}</span></p>`);
    if (model.meta?.length) parts.push(`<ul class="xd-meta" aria-label="At a glance">${model.meta.map(m => `<li>${esc(m)}</li>`).join('')}</ul>`);
    if (model.before) parts.push(`<section class="xd-before" aria-labelledby="${id}-before"><${h(1)} class="ts-h4" id="${id}-before">${esc(model.before.heading)}</${h(1)}>${model.before.text.map(t => `<p>${esc(t)}</p>`).join('')}</section>`);
    if (model.howto) {
      const t = model.howto;
      parts.push(`<section class="xd-howto" aria-labelledby="${id}-howto"><${h(1)} class="ts-h4" id="${id}-howto">${esc(t.heading)}</${h(1)}>${t.note ? `<p class="xd-note ts-small">${esc(t.note)}</p>` : ''}${t.steps?.length ? `<ol class="xd-steps">${t.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>` : ''}${(t.text || []).map(p => `<p>${esc(p)}</p>`).join('')}</section>`);
    }
    if (model.story || model.sources) {
      parts.push('<div class="xd-more xd-provenance">');
      if (model.story) parts.push(disclosure(`${id}-story`, model.story.summary, model.story.text.map(t => `<p>${esc(t)}</p>`).join(''), 'story'));
      if (model.sources) {
        const r = model.sources;
        parts.push(disclosure(`${id}-sources`, r.summary, `${(r.text || []).map(t => `<p>${esc(t)}</p>`).join('')}${r.items?.length ? `<ul class="xd-sources">${r.items.map(item => `<li><a href="${esc(item.url)}" rel="noopener" target="_blank">${esc(item.title)}<span class="convo-vh"> (opens in a new tab)</span></a>${item.publisher ? `<span class="xd-item-sub ts-small">${esc(item.publisher)}</span>` : ''}</li>`).join('')}</ul>` : ''}${r.note ? `<p class="xd-note ts-small">${esc(r.note)}</p>` : ''}`, 'sources'));
      }
      parts.push('</div>');
    }
    if (model.related) {
      const r = model.related;
      parts.push(`<section class="xd-related" aria-labelledby="${id}-related"><${h(1)} class="ts-h4" id="${id}-related">${esc(r.heading)}</${h(1)}>${r.text ? `<p>${esc(r.text)}</p>` : ''}`);
      if (r.items?.length) parts.push(`<ul class="xd-items">${r.items.map(item => `<li><a class="xd-item" href="${esc(item.href)}"${item.download ? ` download="${esc(item.download === true ? '' : item.download)}"` : ''}${item.external ? ' rel="noopener" target="_blank"' : ''}><span aria-hidden="true" class="xd-item-icon">${item.icon === 'go' ? icon.go : icon.file}</span><span class="xd-item-text"><span class="xd-item-title">${esc(item.title)}</span><span class="xd-item-sub ts-small">${esc(item.text)}</span></span></a></li>`).join('')}</ul>`);
      if (r.guide) parts.push(disclosure(`${id}-guide`, r.guide.summary, `${r.guide.intro ? `<p>${esc(r.guide.intro)}</p>` : ''}${r.guide.parts.map(p => `<${h(2)} class="xd-part-title">${esc(p.title)}</${h(2)}><p>${esc(p.text)}</p>`).join('')}`));
      parts.push('</section>');
    }
    if (model.transcript?.chapters?.length || model.about) {
      parts.push('<div class="xd-more">');
      if (model.transcript?.chapters?.length) {
        const t = model.transcript;
        parts.push(transcriptHTML(id, t));
      }
      if (model.about) parts.push(disclosure(`${id}-about`, model.about.summary, `${model.about.text.map(t => `<p>${esc(t)}</p>`).join('')}${model.about.note ? `<p class="xd-note ts-small">${esc(model.about.note)}</p>` : ''}`));
      parts.push('</div>');
    }
    parts.push('</div>');
    return {id, body: parts.join(''), foot: footHTML(model)};
  }

  function transcriptHTML(id, t) {
    return disclosure(`${id}-transcript`, t.summary || 'Read the transcript', `${t.note ? `<p class="xd-note ts-small">${esc(t.note)}</p>` : ''}<ol class="xd-parts">${t.chapters.map((c, i) => `<li class="xd-part" data-part="${i}"><button class="xd-seek ts-small" data-xd-seek="${i}" type="button" aria-label="Go to part ${i + 1} at ${fmt(c.start)}">${fmt(c.start)}</button><div><p class="xd-speaker ts-label">${esc(c.speaker)}</p><p>${esc(c.text)}</p>${c.pause ? `<p class="xd-pause ts-small">Optional pause: ${esc(c.pause)} s</p>` : ''}</div></li>`).join('')}</ol>`, 'transcript');
  }

  /* ---------- Refinement 14.3: the quiet stage ----------
     What is needed while it plays, and nothing more: the experience's own picture in its doorway,
     its kind, title and the grown-up's line, one player (play/pause, time, position), Start again,
     Save, Stop, and, folded away, what to know before starting, the language guide and the
     transcript. No visualiser, no autoplaying next, nothing that asks to be watched. */
  function stageHTML(model) {
    const id = `xd-${++uid}`;
    const p = model.actions?.primary || {};
    const a = model.actions || {};
    const parts = [];
    parts.push('<div class="xs">');
    parts.push(`<div class="xs-bar">${model.type ? `<p class="app-type ts-label"><svg aria-hidden="true" viewBox="0 0 24 24">${model.type.icon || ''}</svg>${esc(model.type.label)}</p>` : '<span></span>'}<button aria-label="Minimise player, keep playing" class="xd-tool xs-minimise" data-xs="minimise" type="button">${icon.down}<span class="xd-tool-label">Minimise</span></button></div>`);
    parts.push('<div class="xs-main">');
    parts.push(`<div aria-hidden="true" class="xs-art moment-window">${model.art?.src ? `<img alt="" class="moment-art" decoding="async" src="${esc(model.art.src)}"/>` : ''}</div>`);
    parts.push(`<h2 class="xs-title ts-h3" id="${id}-title">${esc(model.title)}</h2>`);
    if (p.note) parts.push(`<p class="xs-guide">${esc(p.note)}</p>`);
    parts.push(`<div class="xs-player"><button class="xs-play" data-xs="toggle" type="button"><span aria-hidden="true" class="xs-disc">${icon.play}${icon.replay}</span><span aria-hidden="true" class="xs-play-label">${esc(p.label || 'Play')}</span></button><div class="xs-track"><input aria-label="Position in ${esc(model.title)}" class="xs-seek" data-xs="seek" max="1000" min="0" step="1" type="range" value="0"/><p aria-hidden="true" class="xs-time ts-small"><span data-xs-elapsed="">0:00</span><span data-xs-total="">${esc(p.time || '')}</span></p></div></div>`);
    parts.push('<p aria-live="polite" class="xs-status xd-status" role="status"></p>');
    const tools = [];
    if (a.restart) tools.push(`<button class="xd-tool xd-restart" data-xd-restart="" hidden type="button">${icon.restart}<span class="xd-tool-label">Start again</span></button>`);
    if (a.save) tools.push(`<button aria-pressed="${a.save.saved ? 'true' : 'false'}" class="xd-tool xd-save" data-xd-save="" type="button">${icon.heart}<span class="xd-tool-label">${a.save.saved ? 'Saved' : 'Save'}</span></button>`);
    tools.push(`<button class="xd-tool xs-back" data-xs="minimise" hidden type="button">${icon.go.replace('class="i-go"', 'aria-hidden="true"')}<span class="xd-tool-label">Back to browsing</span></button>`);
    tools.push(`<button aria-label="Stop playback" class="xd-tool xs-stop" data-xs="stop" type="button">${icon.stop}<span class="xd-tool-label">Stop</span></button>`);
    parts.push(`<div class="xs-tools">${tools.join('')}</div>`);
    const more = [];
    if (model.before) more.push(disclosure(`${id}-before`, model.before.heading, model.before.text.map(t => `<p>${esc(t)}</p>`).join('')));
    if (model.related?.guide) {
      const g = model.related.guide;
      more.push(disclosure(`${id}-guide`, g.summary, `${g.intro ? `<p>${esc(g.intro)}</p>` : ''}${g.parts.map(part => `<h3 class="xd-part-title">${esc(part.title)}</h3><p>${esc(part.text)}</p>`).join('')}`));
    }
    if (model.transcript?.chapters?.length) more.push(transcriptHTML(id, model.transcript));
    if (more.length) parts.push(`<div class="xd-more xs-more">${more.join('')}</div>`);
    parts.push('</div></div>');
    return {id, body: parts.join('')};
  }

  function disclosure(id, summary, body, kind = '') {
    return `<details class="xd-disclosure"${kind ? ` data-disclosure="${kind}"` : ''}><summary id="${id}"><span>${esc(summary)}</span>${icon.chevron}</summary><div class="xd-disclosure-body">${body}</div></details>`;
  }

  function footHTML(model) {
    const a = model.actions || {};
    const p = a.primary;
    let primary = '';
    if (model.status) primary = `<p class="xd-unavailable">${esc(model.status)}</p>`;
    else if (p?.kind === 'play') primary = `<button class="moment-foot xd-play" data-label="${esc(p.label)}" data-moment="${esc(p.trackId)}" data-note="${esc(p.note || '')}" type="button"><span aria-hidden="true" class="moment-disc">${icon.play}</span><span class="moment-foot-text"><span class="moment-label">${esc(p.label)}</span><span class="xd-play-meta ts-small"><span class="moment-time">${esc(p.time || '')}</span>${p.meta ? `<span aria-hidden="true"> · </span>${esc(p.meta)}` : ''}</span></span></button>`;
    else if (p?.kind === 'link') primary = `<a class="moment-foot xd-play" href="${esc(p.href)}"${p.download ? ` download="${esc(p.download === true ? '' : p.download)}"` : ''}${p.action ? ` data-xd-action="${esc(p.action)}"` : ''}><span aria-hidden="true" class="moment-disc">${p.download ? icon.save : icon.go}</span><span class="moment-foot-text"><span class="moment-label">${esc(p.label)}</span>${p.meta ? `<span class="xd-play-meta ts-small">${esc(p.meta)}</span>` : ''}</span></a>`;
    const tools = [];
    if (a.restart && p?.kind === 'play' && !model.status) tools.push(`<button class="xd-tool xd-restart" data-xd-restart="" hidden type="button">${icon.restart}<span class="xd-tool-label">Start again</span></button>`);
    if (a.save) tools.push(`<button aria-pressed="${a.save.saved ? 'true' : 'false'}" class="xd-tool xd-save" data-xd-save="" type="button">${icon.heart}<span class="xd-tool-label">${a.save.saved ? 'Saved' : 'Save'}</span></button>`);
    if (a.download && !model.status) tools.push(`<a class="xd-tool xd-download" download="${esc(a.download.filename || '')}" href="${esc(a.download.href)}">${icon.download}<span class="xd-tool-label">Download audio</span></a>`);
    return `${primary}${tools.length ? `<div class="xd-tools">${tools.join('')}</div>` : ''}<p aria-live="polite" class="convo-vh xd-status" role="status"></p>`;
  }

  /* ---------- The layer shell: lock, inert, focus trap, motion (Refinement 13.4: shared) ----------
     One modal layer at a time over the page: the rest of <body> is inert, html.xd-locked stops the
     page scrolling, Tab stays in the panel, and the panel grows from where it was opened. The
     Experience Detail and the My Faraway sheet (createFarawaySheet) both use it. */
  function layerShell(layer, panel) {
    let silenced = [];
    let scrollTop = 0;
    function lock() {
      scrollTop = window.scrollY;
      document.documentElement.classList.add('xd-locked');
      silenced = [...document.body.children].filter(element => element !== layer && !element.inert);
      for (const element of silenced) element.inert = true;
    }
    function unlock() {
      for (const element of silenced) element.inert = false;
      silenced = [];
      document.documentElement.classList.remove('xd-locked');
      if (Math.abs(window.scrollY - scrollTop) > 1) window.scrollTo({top: scrollTop, behavior: 'instant'});
    }
    const shown = element => element?.isConnected && element.getClientRects().length && (() => {
      const r = element.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    })();
    function motion(opening, origin) {
      cancelScripted(layer);
      const backdrop = layer.querySelector('.xd-backdrop');
      if (reduced()) {
        const fade = opening ? [{opacity: 0}, {opacity: 1}] : [{opacity: 1}, {opacity: 0}];
        backdrop.animate(fade, {duration: 120, fill: 'forwards'});
        return panel.animate(fade, {duration: 120, fill: 'forwards'}).finished.catch(() => {});
      }
      const to = panel.getBoundingClientRect();
      const from = shown(origin) ? origin.getBoundingClientRect() : null;
      // The card opens into the detail: from its place and width, the panel's own shape.
      const start = from
        ? `translate(${from.left + from.width / 2 - (to.left + to.width / 2)}px, ${from.top + Math.min(from.height, to.height) / 2 - (to.top + to.height / 2)}px) scale(${Math.max(.4, Math.min(1, from.width / to.width))})`
        : 'translateY(16px) scale(.98)';
      const frames = [{transform: start, opacity: from ? .4 : 0}, {transform: 'none', opacity: 1}];
      backdrop.animate([{opacity: 0}, {opacity: 1}], {duration: opening ? 320 : 220, easing: 'ease', direction: opening ? 'normal' : 'reverse', fill: 'forwards'});
      return panel.animate(frames, {duration: opening ? 380 : 240, easing: opening ? EASE : 'cubic-bezier(.4, 0, .9, .5)', direction: opening ? 'normal' : 'reverse', fill: 'forwards'}).finished.catch(() => {});
    }
    // Tab and Shift+Tab stay inside the panel.
    function trap(event) {
      // A closed disclosure's content still has boxes in Chrome; only its summary can take focus (14.3).
      const folded = element => { const d = element.closest('details'); return d && !d.open && !element.closest('summary'); };
      const stops = [...panel.querySelectorAll(FOCUSABLE)].filter(element => element.getClientRects().length && !element.closest('[hidden]') && !folded(element));
      if (!stops.length) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    return {lock, unlock, motion, trap};
  }

  window.createExperienceDetail = function createExperienceDetail({layer, hooks = {}}) {
    let model = null;
    let state = 'closed';
    let opener = null;
    let origin = null;
    let inline = null; // {container, model} of the page rendering
    let mode = 'detail'; // 14.3: 'stage' is the quiet playback view on the same layer

    layer.innerHTML = `<div class="xd-backdrop" data-xd-close=""></div><div aria-modal="true" class="xd-panel" data-moment-item="" data-state="idle" role="dialog" tabindex="-1"><button aria-label="Close details" class="xd-close" data-xd-close="" type="button">${icon.close}</button><div class="xd-scroll"></div><div class="xd-foot"></div></div>`;
    const panel = layer.querySelector('.xd-panel');
    const scroller = layer.querySelector('.xd-scroll');
    const foot = layer.querySelector('.xd-foot');

    // The stage covers the page and the shared player's bar (it has its own controls).
    function setStage(on) {
      if (on) { layer.dataset.mode = 'stage'; panel.dataset.mode = 'stage'; }
      else { delete layer.dataset.mode; delete panel.dataset.mode; }
      document.documentElement.classList.toggle('xd-stage', on);
    }

    function fill(container, body, footer, m) {
      const staged = container === panel && mode === 'stage';
      const html = staged ? stageHTML(m) : contentHTML(m, container === panel ? 2 : 1);
      body.innerHTML = html.body;
      footer.innerHTML = staged ? '' : html.foot;
      if (container === panel) { panel.setAttribute('aria-labelledby', `${html.id}-title`); setStage(staged); }
      delete container.dataset.playback;
      container.dataset.kind = m.kind || '';
      container.dataset.state = 'idle';
      bind(container, m);
      hooks.onRender?.(container, m);
      sync();
    }

    function bind(container, m) {
      container.querySelectorAll('[data-xd-seek]').forEach(button => button.addEventListener('click', () => {
        const chapter = m.transcript.chapters[+button.dataset.xdSeek];
        if (chapter) hooks.onSeek?.(m, chapter.start);
      }));
      container.querySelector('[data-xd-restart]')?.addEventListener('click', () => hooks.onRestart?.(m));
      // The stage's own controls (14.3).
      container.querySelectorAll('[data-xs=minimise]').forEach(button => button.addEventListener('click', () => hooks.onClose?.('minimise')));
      container.querySelector('[data-xs=stop]')?.addEventListener('click', () => hooks.onStop?.(m));
      container.querySelector('[data-xs=toggle]')?.addEventListener('click', event => {
        if (event.currentTarget.getAttribute('aria-disabled') === 'true') return;
        hooks.onToggle?.(m);
      });
      const seek = container.querySelector('[data-xs=seek]');
      if (seek) {
        // While the position is dragged, the readout follows the thumb; the playhead moves on release.
        seek.addEventListener('input', () => {
          seek.dataset.dragging = '';
          const total = +container.dataset.duration || 0;
          container.querySelector('[data-xs-elapsed]').textContent = fmt(seek.value / 1000 * total);
        });
        seek.addEventListener('change', () => {
          delete seek.dataset.dragging;
          const total = +container.dataset.duration || 0;
          if (total) hooks.onSeek?.(m, seek.value / 1000 * total);
        });
      }
      const save = container.querySelector('[data-xd-save]');
      save?.addEventListener('click', () => {
        const saved = Boolean(hooks.onSave?.(m));
        save.setAttribute('aria-pressed', String(saved));
        save.querySelector('.xd-tool-label').textContent = saved ? 'Saved' : 'Save';
        const status = container.querySelector('.xd-status');
        if (status) status.textContent = saved ? `${m.title} saved on this browser. Find it in My Faraway.` : `${m.title} removed from your saved adventures.`;
      });
    }

    // Playback-dependent parts: the part being heard, Start again, an audio error.
    function syncOne(container, m) {
      if (!container || !m) return;
      const head = hooks.playhead?.(m) || {};
      const chapters = m.transcript?.chapters || [];
      const index = head.active ? chapters.findLastIndex(c => head.position + .002 >= c.start) : -1;
      container.querySelectorAll('.xd-part').forEach(part => {
        if (+part.dataset.part === index) part.setAttribute('aria-current', 'true');
        else part.removeAttribute('aria-current');
      });
      const restart = container.querySelector('.xd-restart');
      if (restart) restart.hidden = !head.active;
      if (container.dataset.mode === 'stage') { syncStage(container, m, head); return; }
      const status = container.querySelector('.xd-status');
      if (status && head.error && status.textContent !== head.error) status.textContent = head.error;
    }
    // The stage mirrors the shared player exactly: what it shows is what the audio element reports.
    const WORDS = {idle: null, loading: 'Loading', playing: 'Pause', paused: 'Resume', ended: 'Replay', blocked: 'Play', error: 'Try again'};
    const SAY = {
      ended: 'Finished. Replay it, or go back to browsing.',
      blocked: 'Press play to try again.',
      error: 'Audio unavailable in this copy.',
    };
    function syncStage(container, m, head) {
      const s = head.state || 'idle';
      const total = head.duration || 0;
      const position = s === 'ended' ? total : Math.min(head.position || 0, total || Infinity);
      container.dataset.duration = String(total);
      const was = container.dataset.playback;
      container.dataset.playback = s;
      const play = container.querySelector('[data-xs=toggle]');
      const word = WORDS[s] || m.actions?.primary?.label || 'Play';
      play.querySelector('.xs-play-label').textContent = s === 'loading' ? 'Loading…' : word;
      play.setAttribute('aria-label', `${word} ${m.title}`);
      if (s === 'loading') play.setAttribute('aria-disabled', 'true'); else play.removeAttribute('aria-disabled');
      const seek = container.querySelector('[data-xs=seek]');
      seek.disabled = !total || s === 'idle' || s === 'error';
      if (!('dragging' in seek.dataset)) {
        seek.value = String(total ? Math.round(Math.min(1, position / total) * 1000) : 0);
        container.querySelector('[data-xs-elapsed]').textContent = fmt(position);
      }
      seek.style.setProperty('--p', `${total ? Math.min(100, position / total * 100) : 0}%`);
      seek.setAttribute('aria-valuetext', `${fmt(position)} of ${fmt(Math.round(total))}`);
      if (total) container.querySelector('[data-xs-total]').textContent = fmt(Math.round(total));
      const over = s === 'ended' || s === 'error';
      container.querySelector('.xs-back').hidden = !over;
      container.querySelector('.xs-stop').hidden = s === 'ended' || s === 'idle';
      // Spoken once per change of state, never per second.
      if (s !== was) {
        const status = container.querySelector('.xs-status');
        status.textContent = s === 'error' || s === 'blocked' ? (head.error || SAY[s]) : SAY[s] || '';
      }
    }
    function sync() {
      if (state !== 'closed') syncOne(panel, model);
      if (inline?.container.isConnected) syncOne(inline.container, inline.model);
    }

    /* ---------- The layer: lock, focus, motion (the shared shell above) ---------- */
    const layerUI = layerShell(layer, panel);
    const lock = layerUI.lock;
    const unlock = layerUI.unlock;
    const motion = opening => layerUI.motion(opening, origin);

    function open(next, options = {}) {
      const again = state === 'open';
      const switching = again && options.mode && options.mode !== mode;
      mode = options.mode || (again ? mode : 'detail');
      model = next;
      if (!again) {
        opener = options.opener || document.activeElement;
        origin = options.origin || opener;
      }
      fill(panel, scroller, foot, model);
      if (again) { scroller.scrollTop = 0; if (switching) arrive(); return Promise.resolve(); }
      state = 'open';
      layer.hidden = false;
      // Every detail starts at its picture (a hidden scroller can keep an old offset).
      scroller.scrollTop = 0;
      lock();
      sync(); // the first render ran while closed: show the real playback state now (a paused track gets no events)
      if (mode === 'stage') panel.querySelector('[data-xs=toggle]')?.focus({preventScroll: true});
      else panel.focus({preventScroll: true});
      return motion(true).then(() => cancelScripted(layer));
    }

    // 14.3: the open layer changes mode in place (the detail's Play becomes the stage).
    function setMode(next) {
      if (state !== 'open' || next === mode || !model) return;
      mode = next;
      fill(panel, scroller, foot, model);
      scroller.scrollTop = 0;
      arrive();
    }
    // Focus lands on the stage's player (Space pauses), or on the detail panel; a short fade, never
    // in the way of the controls or the sound.
    function arrive() {
      if (mode === 'stage') panel.querySelector('[data-xs=toggle]')?.focus({preventScroll: true});
      else panel.focus({preventScroll: true});
      if (!reduced()) scroller.animate([{opacity: 0}, {opacity: 1}], {duration: 220, easing: 'ease-out'});
    }

    function close({restoreFocus = true, instant = false} = {}) {
      if (state !== 'open') return Promise.resolve();
      state = 'closing';
      const back = restoreFocus && opener?.isConnected && opener.getClientRects().length ? opener : null;
      unlock();
      const done = () => {
        if (state !== 'closing') return;
        state = 'closed';
        layer.hidden = true;
        cancelScripted(layer);
        scroller.innerHTML = '';
        foot.innerHTML = '';
        model = null;
        mode = 'detail';
        setStage(false);
      };
      if (back) back.focus({preventScroll: true});
      if (instant) { done(); return Promise.resolve(); }
      return motion(false).then(done);
    }

    layer.addEventListener('click', event => {
      if (event.target.closest('[data-xd-close]') && state === 'open') hooks.onClose?.('dismiss');
    });
    layer.addEventListener('keydown', event => {
      if (state !== 'open') return;
      if (event.key === 'Escape') {
        event.preventDefault();
        // Escape leaves, as from the menu and the conversation.
        hooks.onClose?.('escape');
        return;
      }
      if (event.key === 'Tab') layerUI.trap(event);
    });

    /* ---------- Inline: the same content on a page ---------- */
    function render(next, {mount}) {
      mount.innerHTML = '<article class="xd-panel xd-panel--page" data-moment-item="" data-state="idle"><div class="xd-scroll"></div><div class="xd-foot"></div></article>';
      const container = mount.firstElementChild;
      inline = {container, model: next};
      fill(container, container.querySelector('.xd-scroll'), container.querySelector('.xd-foot'), next);
      return container;
    }

    return Object.freeze({
      open,
      close,
      render,
      sync,
      setMode,
      get isOpen() { return state === 'open'; },
      get model() { return model; },
      get mode() { return state === 'open' ? mode : null; },
      element: layer,
    });
  };
  /* Refinement 13.4 — a small sheet on the same layer shell, for content that is not an experience
     (My Faraway's Settings and the intention editor). One layer, several views: show() swaps the view
     inside the open panel, so two dialogs never stack.
     const sheet = createFarawaySheet({layer, onDismiss});
       layer      an empty element, a child of <body> (class "xd xd--sheet").
       onDismiss  (reason) close button, backdrop or Escape; default: sheet.close().
     sheet.open(view, {opener, origin})   view = {title, body: html, foot: html, close: label, focus, bind(panel, id)}
                                          the title is set in a fixed head beside Close (h2, focus target);
                                          __ID__ in body/foot becomes a unique id prefix
     sheet.show(view)                     replace the open view (focus moves to its title, or `focus`)
     sheet.close({restoreFocus = true, focus: element, instant = false})
     sheet.isOpen, sheet.panel */
  window.createFarawaySheet = function createFarawaySheet({layer, onDismiss}) {
    let state = 'closed';
    let opener = null;
    let origin = null;
    let uid = 0;
    layer.innerHTML = `<div class="xd-backdrop" data-xd-close=""></div><div aria-modal="true" class="xd-panel xd-sheet" role="dialog" tabindex="-1"><button aria-label="Close" class="xd-close" data-xd-close="" type="button">${icon.close}</button><div class="xd-sheet-head"></div><div class="xd-scroll xd-sheet-body"></div><div class="xd-foot xd-sheet-foot" hidden></div></div>`;
    const panel = layer.querySelector('.xd-panel');
    const head = layer.querySelector('.xd-sheet-head');
    const body = layer.querySelector('.xd-sheet-body');
    const foot = layer.querySelector('.xd-sheet-foot');
    const ui = layerShell(layer, panel);

    function fill(view) {
      const id = `xs-${++uid}`;
      head.innerHTML = `<h2 class="ts-h3 xd-sheet-title" id="${id}-title" tabindex="-1">${esc(view.title)}</h2>`;
      body.innerHTML = view.body.replace(/__ID__/g, id);
      foot.innerHTML = (view.foot || '').replace(/__ID__/g, id);
      foot.hidden = !view.foot;
      panel.setAttribute('aria-labelledby', `${id}-title`);
      panel.querySelector('.xd-close').setAttribute('aria-label', view.close || 'Close');
      body.scrollTop = 0;
      view.bind?.(panel, id);
      return id;
    }
    function focusView(view, id) {
      const target = typeof view.focus === 'string' ? panel.querySelector(view.focus) : view.focus;
      (target || panel.querySelector(`#${id}-title`) || panel).focus({preventScroll: true});
    }
    function open(view, options = {}) {
      if (state === 'open') return show(view);
      opener = options.opener || document.activeElement;
      origin = options.origin || opener;
      const id = fill(view);
      state = 'open';
      layer.hidden = false;
      ui.lock();
      focusView(view, id);
      return ui.motion(true, origin).then(() => cancelScripted(layer));
    }
    function show(view) {
      const id = fill(view);
      focusView(view, id);
      return Promise.resolve();
    }
    function close({restoreFocus = true, focus = null, instant = false} = {}) {
      if (state !== 'open') return Promise.resolve();
      state = 'closing';
      ui.unlock();
      const target = focus?.isConnected ? focus : opener;
      const back = restoreFocus && target?.isConnected && target.getClientRects().length ? target : null;
      const done = () => {
        if (state !== 'closing') return;
        state = 'closed';
        layer.hidden = true;
        cancelScripted(layer);
        head.innerHTML = '';
        body.innerHTML = '';
        foot.innerHTML = '';
      };
      if (back) back.focus({preventScroll: true});
      if (instant) { done(); return Promise.resolve(); }
      return ui.motion(false, origin).then(done);
    }
    const dismiss = reason => (onDismiss ? onDismiss(reason) : close());
    layer.addEventListener('click', event => {
      if (event.target.closest('[data-xd-close]') && state === 'open') dismiss('dismiss');
    });
    layer.addEventListener('keydown', event => {
      if (state !== 'open') return;
      if (event.key === 'Escape') {
        event.preventDefault();
        dismiss('escape');
        return;
      }
      if (event.key === 'Tab') ui.trap(event);
    });
    return Object.freeze({
      open,
      show,
      close,
      get isOpen() { return state === 'open'; },
      panel,
      element: layer,
    });
  };
})();
