/* Refinement 03.2 — an active conversation with Faraway.
   A reusable, full-viewport conversational layer. It is a presentation only: every reply comes
   from the assistant handed to it (the object mountFarawayAssistant returns, the same logic #create
   renders), and the page decides what "play" and "go there" mean. It keeps one conversation, which
   is open, minimised or closed. It records nothing, uses no microphone and simulates no listening.

   The orb has five states, defined here and in assets/conversation.css: ready, listening, thinking,
   speaking and paused (Refinement 14.2, docs/conversational-orb.md). Only "ready" matches what this
   preview really does, so it is the only one used. Replies are scripted and instant, so there is no
   thinking to show, and there is no voice. setOrbState and setOrbLevel are the boundary a real
   voice turn would use later; nothing in this preview calls them with anything but "ready".

   Refinement 03.3: when a reply carries a `session` (see assistant-demo.js), the room changes
   shape without leaving it. The orb shrinks and rises with the reply, and the session's
   experience cards appear in the space it frees. data-layout on the dialog is "talk" or "result";
   follow-ups that share the session's context keep it on screen, anything else puts it away.
   The cards reuse the #ready moment anatomy (doorway, title, line, one action footer) on paper.

   Refinement 03.4: a session of kind "creation" opens the creation canvas. The same room makes
   space: the conversation (orb, Faraway's line, replies, field) moves into the left third and a
   paper canvas unfolds from it into the other two thirds (data-layout="create"). The canvas only
   shows what the assistant's session describes: a working title the grown-up may rename, an
   existing illustration labelled as a stand-in, the planned parts and one disclosure. Shaping a
   part asks Faraway in this same conversation. "Back to ideas" returns to the Personal Session.
   On narrow screens a two-way switch moves between the conversation and the canvas. */
(() => {
  'use strict';

  const ORB_STATES = Object.freeze({
    ready: 'Waiting for a few words or a choice.',
    listening: 'Hearing a grown-up. Needs a real microphone; not used in this preview.',
    thinking: 'Working on a reply. Needs real processing; not used in this preview.',
    speaking: 'Saying a reply aloud. Needs real speech; not used in this preview.',
    paused: 'A voice turn held mid-way. Needs a real voice turn to hold; not used in this preview.',
  });
  // States in which --orb-level (the real input or output level) means something.
  const LEVEL_STATES = new Set(['listening', 'speaking']);
  const EASE_OUT = 'cubic-bezier(.16, 1, .3, 1)';
  // EASE_OUT played backwards in time (the control points mirrored), for closing the room.
  const EASE_BACK = 'cubic-bezier(.7, 0, .84, 0)';
  const OPEN_MS = 680;
  const CLOSE_MS = 560;   // the opening path in reverse, a little quicker: leaving should not wait
  const GREETING = { line: 'Hello there.', sub: 'Tell me a little about your day.' };
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const plain = label => label.replace(/^[▶↓]\s*/, '').replace(/\s*→$/, '');
  const icon = path => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;

  let uid = 0;

  window.createFarawayConversation = ({
    assistant,            // { respond(text), act(action), examples, interrupt(), forget()? }
    orb,                  // the page's .orb-art to show as the orb (cloned), optional
    homeFallback = () => document.querySelector('#nav-ask'), // where the room closes into when its origin is gone
    onPlay = () => {},    // hand an experience id to the page's shared player
    onNavigate = href => { location.hash = href; },
    onChange = () => {},  // (state, { opener }) after every change: 'open' | 'minimised' | 'closed'
  }) => {
    const id = `convo-${++uid}`;
    let state = 'closed';
    let current = null;   // the reply on screen; null shows the greeting
    let earlier = [];     // replies before it, oldest first
    let opener = null;
    let home = null;      // the element the conversation first grew out of; closing returns there
    let scrollTop = 0;
    let silenced = [];

    const root = document.createElement('div');
    root.className = 'convo';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', `${id}-title`);
    root.innerHTML = `
      <div class="wrap convo-bar">
        <p class="convo-flag ts-small"><span>Scripted preview<span class="convo-flag-more">, no live voice</span></span></p>
        <div class="convo-controls">
          <button class="convo-control" data-convo="back" type="button" hidden>${icon('M19 12H5.5M11 6.5 5.5 12l5.5 5.5')}<span></span></button>
          <button class="convo-control" data-convo="minimise" type="button" aria-label="Minimise conversation">${icon('M6.5 9.5 12 15l5.5-5.5')}<span>Minimise</span></button>
          <button class="convo-control" data-convo="end" type="button" aria-label="End conversation">${icon('M6.5 6.5l11 11M17.5 6.5l-11 11')}<span>End</span></button>
        </div>
      </div>
      <div aria-label="Show" class="wrap convo-switch" role="group" hidden>
        <button aria-pressed="true" class="convo-switch-option" data-view="talk" type="button">Conversation</button>
        <button aria-pressed="false" class="convo-switch-option" data-view="canvas" type="button">Our adventure</button>
      </div>
      <div class="wrap convo-stage">
        <h2 class="convo-vh" id="${id}-title">Conversation with Faraway</h2>
        <div aria-hidden="true" class="convo-orb" data-orb-state="ready"></div>
        <div class="convo-now">
          <p class="convo-you ts-small" hidden><span class="convo-vh">You said: </span><span class="convo-you-text"></span></p>
          <p class="convo-line" tabindex="-1"></p>
          <p class="convo-sub ts-lede" hidden></p>
        </div>
        <div aria-label="Replies" class="convo-options" role="group" hidden></div>
        <section aria-labelledby="${id}-session" class="convo-session" hidden>
          <h3 class="convo-vh" id="${id}-session"></h3>
          <ul class="convo-cards"></ul>
        </section>
        <details class="convo-before" hidden>
          <summary class="ts-small"></summary>
          <div class="convo-before-body ts-small"><p class="convo-before-text"></p><p class="convo-before-links"></p></div>
        </details>
        <details class="convo-history" hidden>
          <summary class="ts-small">Show earlier</summary>
          <ol class="convo-log"></ol>
        </details>
      </div>
      <div class="wrap convo-foot">
        <form class="convo-form">
          <label class="convo-vh" for="${id}-input">Tell Faraway in a few words</label>
          <input autocomplete="off" class="convo-input ts-body" enterkeyhint="send" id="${id}-input" maxlength="240" placeholder="Type a few words" type="text"/>
          <button aria-label="Send" class="convo-send" type="submit">${icon('M12 18.5v-13M6.5 11 12 5.5l5.5 5.5')}</button>
        </form>
        <p class="convo-hint ts-small">Prepared examples only. Nothing you type leaves this page.</p>
      </div>
      <section aria-labelledby="${id}-canvas-title" class="convo-canvas" hidden>
        <div class="canvas-sheet">
          <header class="canvas-head">
            <div class="canvas-title-row">
              <h3 class="canvas-title ts-h2" id="${id}-canvas-title" tabindex="-1"></h3>
              <form class="canvas-rename-form" hidden>
                <label class="convo-vh" for="${id}-canvas-name">Name of the adventure</label>
                <input autocomplete="off" class="canvas-rename-input ts-h3" id="${id}-canvas-name" maxlength="60" type="text"/>
                <button class="canvas-textbutton" type="submit">Done</button>
              </form>
              <button class="canvas-textbutton canvas-rename" type="button">${icon('M4.5 19.5h4l10-10a2.1 2.1 0 0 0-3-3l-10 10v3Zm9-11.5 3 3')}<span>Rename</span></button>
            </div>
            <p class="canvas-from"></p>
          </header>
          <div class="canvas-body">
            <figure class="canvas-figure">
              <img alt="" class="canvas-art" decoding="async"/>
              <figcaption class="canvas-note ts-small"></figcaption>
            </figure>
            <ul class="canvas-parts"></ul>
          </div>
          <p class="canvas-disclosure ts-small"></p>
        </div>
      </section>
      <p aria-live="polite" class="convo-vh convo-status"></p>`;
    document.body.append(root);

    const $ = selector => root.querySelector(selector);
    const orbBox = $('.convo-orb');
    const you = $('.convo-you');
    const line = $('.convo-line');
    const sub = $('.convo-sub');
    const options = $('.convo-options');
    const history = $('.convo-history');
    const log = $('.convo-log');
    const input = $('.convo-input');
    const status = $('.convo-status');
    const now = $('.convo-now');
    const sessionBox = $('.convo-session');
    const cards = $('.convo-cards');
    const before = $('.convo-before');
    const stage = $('.convo-stage');
    const canvas = $('.convo-canvas');
    const canvasTitle = $('.canvas-title');
    const renameForm = $('.canvas-rename-form');
    const renameInput = $('.canvas-rename-input');
    const renameButton = $('.canvas-rename');
    const parts = $('.canvas-parts');
    const switcher = $('.convo-switch');
    const backButton = root.querySelector('[data-convo="back"]');
    let shown = null;     // the session on screen, kept across follow-ups in its context
    root.dataset.layout = 'talk';
    if (orb) orbBox.append(orb.cloneNode(true));

    // The one door to the orb's state, so nothing can claim a state the preview does not have.
    // Every change clears the level: a level belongs to the turn that supplied it.
    const setOrbState = name => {
      const next = Object.hasOwn(ORB_STATES, name) ? name : 'ready';
      orbBox.style.removeProperty('--orb-level');
      orbBox.dataset.orbState = next;
      return next;
    };
    // A real microphone or speech level, 0 to 1. Anything else (NaN, Infinity, a string) is 0;
    // outside listening and speaking it is ignored. Never invented: no timer or random source.
    const setOrbLevel = value => {
      if (!LEVEL_STATES.has(orbBox.dataset.orbState)) return 0;
      const level = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
      orbBox.style.setProperty('--orb-level', level.toFixed(3));
      return level;
    };
    setOrbState('ready');

    /* ---------- What is on screen ---------- */

    function option(label, { primary = false, href = '', download = false, onSelect = null } = {}) {
      const control = document.createElement(href ? 'a' : 'button');
      control.className = primary ? 'convo-option is-primary' : 'convo-option';
      control.textContent = plain(label);
      if (!href) {
        control.type = 'button';
        control.addEventListener('click', onSelect);
      } else {
        control.href = href;
        if (download) control.download = '';
        else if (href.startsWith('#')) {
          // A place on this site: step out of the way first, then go there.
          control.addEventListener('click', event => {
            event.preventDefault();
            minimise().then(() => onNavigate(href));
          });
        } else {
          control.target = '_blank';
          control.rel = 'noopener';
        }
      }
      options.append(control);
    }

    function paint() {
      const reply = current;
      you.hidden = !reply;
      $('.convo-you-text').textContent = reply ? `“${reply.question}”` : '';
      line.className = `convo-line ${!reply ? 'ts-h2' : reply.answer.length > 110 ? 'ts-h4' : 'ts-h3'}`;
      line.textContent = reply ? reply.answer : GREETING.line;
      sub.textContent = reply ? reply.sub || '' : GREETING.sub;
      sub.hidden = !sub.textContent;

      options.replaceChildren();
      for (const action of reply?.actions || []) {
        option(action.label, { ...action, onSelect: () => perform(action) });
      }
      for (const next of reply?.next || []) option(next.label, { onSelect: () => ask(next.prompt, true) });
      if (!reply || reply.fallback) {
        for (const example of assistant.examples) option(example.label, { onSelect: () => ask(example.prompt, true) });
      }
      options.hidden = !options.children.length;

      history.hidden = !earlier.length;
      $('.convo-history summary').textContent = `Show earlier (${earlier.length})`;
      log.replaceChildren(...earlier.map(turn => {
        const item = document.createElement('li');
        item.className = 'ts-small';
        for (const [who, text] of [['You', turn.question], ['Faraway', turn.answer]]) {
          const row = document.createElement('p');
          const name = document.createElement('strong');
          name.textContent = `${who} `;
          row.append(name, text);
          item.append(row);
        }
        return item;
      }));
    }

    /* ---------- A revealed session: experience cards ---------- */

    const PLAY = 'M8.5 6.2v11.6a.8.8 0 0 0 1.2.7l9.3-5.8a.8.8 0 0 0 0-1.4L9.7 5.5a.8.8 0 0 0-1.2.7Z';
    const PAGE = 'M7.5 3.5h6.8l4.2 4.2v12.1a.7.7 0 0 1-.7.7H7.5a.7.7 0 0 1-.7-.7V4.2a.7.7 0 0 1 .7-.7Zm6.3.9v3.7h3.7';

    function card(item) {
      const { action } = item;
      const element = document.createElement('li');
      element.className = 'moment convo-card';
      element.dataset.kind = item.kind;
      element.innerHTML = `
        <div aria-hidden="true" class="moment-window"><img alt="" class="moment-art" decoding="async"/></div>
        <h4 class="moment-title ts-h4"></h4>
        <p class="moment-copy"></p>`;
      element.querySelector('img').src = item.art;
      element.querySelector('.moment-title').textContent = item.title;
      element.querySelector('.moment-copy').textContent = item.purpose;
      const foot = document.createElement(action.href ? 'a' : 'button');
      foot.className = 'moment-foot';
      foot.innerHTML = `<span aria-hidden="true" class="moment-disc"><svg ${action.play ? 'class="i-play" ' : ''}viewBox="0 0 24 24"><path d="${action.play ? PLAY : PAGE}"/></svg></span>
        <span class="moment-foot-text"><span class="moment-label"></span><span class="moment-meta ts-small"></span></span>
        <span aria-hidden="true" class="moment-time ts-small"></span>`;
      foot.querySelector('.moment-label').textContent = action.label;
      foot.querySelector('.moment-meta').textContent = item.meta;
      foot.querySelector('.moment-time').textContent = item.time;
      const where = action.play ? ' Plays here while the conversation waits.' : action.newTab ? ' Opens in a new tab.' : '';
      foot.setAttribute('aria-label', `${action.label}: ${item.title}, ${item.time.replace('min', 'minutes')}. ${item.meta}.${where}`);
      if (action.href) {
        foot.href = action.href;
        if (action.download) foot.download = '';
        if (action.newTab) Object.assign(foot, { target: '_blank', rel: 'noopener' });
        if (action.href.startsWith('#')) foot.addEventListener('click', event => {
          event.preventDefault();
          minimise().then(() => onNavigate(action.href));
        });
      } else {
        foot.type = 'button';
        foot.addEventListener('click', () => perform(action));
      }
      element.append(foot);
      return element;
    }

    // Put a session on screen (or take it away). Returns the new cards, for their entrance.
    function present(session) {
      const creating = session?.kind === 'creation';
      const patch = creating && shown?.kind === 'creation' && shown.context === session.context;
      shown = session;
      sessionBox.hidden = !session || creating;
      before.hidden = !session?.before || creating;
      canvas.hidden = !creating;
      switcher.hidden = !creating;
      backButton.hidden = !(creating && session.back);
      if (creating) {
        paintCanvas(session, patch);
        return [];
      }
      if (!session) {
        cards.replaceChildren();
        return [];
      }
      $(`#${id}-session`).textContent = session.label || 'Ideas for you';
      cards.dataset.kind = session.kind || 'collection';
      cards.replaceChildren(...session.items.map(card));
      if (session.before) {
        before.open = false;
        before.querySelector('summary').textContent = session.before.summary;
        before.querySelector('.convo-before-text').textContent = session.before.text;
        const links = before.querySelector('.convo-before-links');
        links.replaceChildren(...session.before.links.map(link => {
          const anchor = document.createElement('a');
          anchor.className = 'convo-textlink';
          anchor.href = link.href;
          anchor.textContent = plain(link.label);
          if (link.download) anchor.download = '';
          if (link.newTab) Object.assign(anchor, { target: '_blank', rel: 'noopener' });
          return anchor;
        }));
      }
      return [...cards.children];
    }

    /* ---------- Refinement 03.4: the creation canvas ---------- */

    const PART_ICONS = {
      story: 'M12 6.5C10 5.1 7.4 4.7 4.5 5v12.5c2.9-.3 5.5.1 7.5 1.5 2-1.4 4.6-1.8 7.5-1.5V5c-2.9-.3-5.5.1-7.5 1.5Zm0 0V19',
      hunt: 'M4.5 6.5 9.5 4.5l5 2 5-2v13l-5 2-5-2-5 2v-13Zm5-2v13m5-11v13',
      song: 'M9.5 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm0 0V6l10-2.5v11.5m0 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
    };

    function canvasPart(part) {
      const element = document.createElement('li');
      element.className = 'canvas-part';
      element.dataset.kind = part.kind;
      element.dataset.state = part.state;
      element.innerHTML = `
        <span aria-hidden="true" class="canvas-part-mark">${icon(PART_ICONS[part.kind] || PART_ICONS.story)}</span>
        <div class="canvas-part-text">
          <h4 class="canvas-part-title ts-h4"></h4>
          <p class="canvas-part-copy"></p>
          <p class="canvas-part-status ts-small"><span></span></p>
        </div>`;
      element.querySelector('.canvas-part-title').textContent = part.title;
      element.querySelector('.canvas-part-copy').textContent = part.purpose;
      element.querySelector('.canvas-part-status span').textContent = part.status;
      const text = element.querySelector('.canvas-part-text');
      if (part.link) {
        const link = document.createElement('a');
        link.className = 'canvas-part-link';
        link.href = part.link.href;
        Object.assign(link, { target: '_blank', rel: 'noopener' });
        link.textContent = `${part.link.label} ↗`;
        link.setAttribute('aria-label', `${part.link.label}, opens in a new tab`);
        element.querySelector('.canvas-part-status').append(' ', link);
      }
      if (part.shape) {
        const shape = document.createElement('button');
        shape.className = 'canvas-textbutton canvas-shape';
        shape.type = 'button';
        shape.textContent = part.shape.label;
        shape.addEventListener('click', () => {
          setView('talk');
          ask(part.shape.prompt, true);
        });
        text.append(shape);
      }
      return element;
    }

    // Paint the canvas from the session. A follow-up in the same context patches it in place and
    // marks the parts whose words changed, so the grown-up can see what the conversation did.
    function paintCanvas(session, patch) {
      closeRename(false);
      canvasTitle.textContent = session.label;
      $('.canvas-from').textContent = session.from || '';
      const art = $('.canvas-art');
      if (art.getAttribute('src') !== session.art.src) art.src = session.art.src;
      $('.canvas-note').textContent = session.art.note;
      $('.canvas-disclosure').textContent = session.disclosure || '';
      const was = patch ? new Map([...parts.children].map(item => [item.dataset.kind, item.querySelector('.canvas-part-copy').textContent])) : null;
      parts.replaceChildren(...session.parts.map(canvasPart));
      if (was) {
        for (const item of parts.children) {
          if (was.has(item.dataset.kind) && was.get(item.dataset.kind) !== item.querySelector('.canvas-part-copy').textContent) item.classList.add('is-fresh');
        }
        glow();
      }
      const back = session.back;
      if (back) {
        backButton.querySelector('span').textContent = back.label;
        backButton.setAttribute('aria-label', back.label);
      }
    }

    // A changed part warms for a moment, once it can be seen.
    function glow() {
      if (!canvas.getClientRects().length) return;
      for (const item of parts.querySelectorAll('.is-fresh')) {
        item.classList.remove('is-fresh');
        if (reducedMotion() || root.hidden) continue;
        item.animate([{ backgroundColor: 'rgba(247, 196, 59, .42)' }, { backgroundColor: 'rgba(247, 196, 59, 0)' }],
          { duration: 1800, delay: 200, easing: 'cubic-bezier(.33, 1, .68, 1)', fill: 'backwards' });
      }
    }

    // The canvas unfolds out of the conversation, like a sheet of paper opened beside it.
    function unfold() {
      if (reducedMotion() || root.hidden || !canvas.getClientRects().length) return;
      const radius = getComputedStyle($('.canvas-sheet')).borderTopLeftRadius;
      $('.canvas-sheet').animate([
        { clipPath: `inset(0 100% 0 0 round ${radius})`, opacity: .7 },
        { clipPath: `inset(0 0 0 0 round ${radius})`, opacity: 1 },
      ], { duration: 820, delay: 140, easing: EASE_OUT, fill: 'backwards' });
      canvas.querySelectorAll('.canvas-head, .canvas-figure, .canvas-part, .canvas-disclosure').forEach((element, index) => element.animate(
        [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
        { duration: 520, delay: 440 + index * 80, easing: EASE_OUT, fill: 'backwards' }));
    }

    // Narrow screens show one side at a time; the switch moves between them. Wide screens show both.
    function setView(view) {
      root.dataset.view = view;
      for (const option of switcher.querySelectorAll('[data-view]')) option.setAttribute('aria-pressed', String(option.dataset.view === view));
      if (view === 'canvas') glow();
    }
    setView('talk');
    switcher.addEventListener('click', event => {
      const option = event.target.closest('[data-view]');
      if (!option || option.dataset.view === root.dataset.view) return;
      setView(option.dataset.view);
      if (option.dataset.view === 'canvas' && !reducedMotion()) {
        $('.canvas-sheet').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: EASE_OUT });
      }
    });

    // Renaming is the one direct edit: it changes the working title here and nowhere else.
    function openRename() {
      renameInput.value = canvasTitle.textContent;
      canvasTitle.hidden = true;
      renameButton.hidden = true;
      renameForm.hidden = false;
      renameInput.focus();
      renameInput.select();
    }
    function closeRename(keep, refocus = false) {
      if (renameForm.hidden) return;
      const title = renameInput.value.replace(/\s+/g, ' ').trim();
      if (keep && title && title !== canvasTitle.textContent) {
        canvasTitle.textContent = title;
        shown?.rename?.(title);
        if (shown) shown.label = title;
        status.textContent = '';
        requestAnimationFrame(() => { status.textContent = `Renamed to ${title}.`; });
      }
      renameForm.hidden = true;
      canvasTitle.hidden = false;
      renameButton.hidden = false;
      if (refocus) renameButton.focus();
    }
    renameButton.addEventListener('click', openRename);
    renameForm.addEventListener('submit', event => {
      event.preventDefault();
      closeRename(true, true);
    });
    renameInput.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      closeRename(false, true);
    });
    renameInput.addEventListener('blur', () => setTimeout(() => {
      if (!renameForm.contains(document.activeElement)) closeRename(true);
    }));

    // The room changes shape: the orb and the reply glide from where they were (FLIP).
    function relayout(layout, from) {
      const was = root.dataset.layout;
      root.dataset.layout = layout;
      if (was === layout || root.hidden || reducedMotion() || !from) return;
      [orbBox, now].forEach((element, index) => {
        const a = from[index];
        const b = element.getBoundingClientRect();
        if (!a.width || !b.width) return;
        const dx = a.left + a.width / 2 - (b.left + b.width / 2);
        const dy = a.top + a.height / 2 - (b.top + b.height / 2);
        const scale = index === 0 ? a.width / b.width : 1;
        element.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: 'none' }],
          { duration: 720, easing: EASE_OUT });
      });
    }

    function reveal(items) {
      if (reducedMotion() || root.hidden) return;
      items.forEach((item, index) => item.animate(
        [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }],
        { duration: 560, delay: 300 + index * 90, easing: EASE_OUT, fill: 'backwards' }));
    }

    function settle(reply, viaOption) {
      if (current) earlier.push(current);
      current = reply;
      const next = reply.session || (shown && reply.context && reply.context === shown.context ? shown : null);
      const layout = next ? (next.kind === 'creation' ? 'create' : 'result') : 'talk';
      const entering = layout === 'create' && root.dataset.layout !== 'create';
      root.scrollTop = 0;
      stage.scrollTop = 0;
      const from = [orbBox.getBoundingClientRect(), now.getBoundingClientRect()];
      paint();
      const fresh = next !== shown ? present(next) : [];
      // Entering, the canvas is what changed, so a narrow screen shows it first; every later
      // reply is read in the conversation.
      setView(entering ? 'canvas' : 'talk');
      relayout(layout, from);
      reveal(fresh);
      if (entering) {
        canvas.scrollTop = 0;
        unfold();
      }
      const opened = entering ? ` ${canvasTitle.textContent} is open ${matchMedia('(min-width: 900px)').matches ? 'beside the conversation' : 'on the canvas'}.` : '';
      if (viaOption) {
        // The choice just pressed is gone; the reply is where focus belongs, and focus reads it.
        // On a narrow screen showing the canvas, focus starts at its title instead.
        (line.getClientRects().length ? line : canvasTitle).focus({ preventScroll: true });
        if (opened) {
          status.textContent = '';
          requestAnimationFrame(() => { status.textContent = opened.trim(); });
        }
      } else {
        const said = [reply.answer, reply.sub, fresh.length ? `${fresh.length} ideas below.` : '', opened].filter(Boolean).join(' ');
        status.textContent = '';
        requestAnimationFrame(() => { status.textContent = `Faraway: ${said}`; });
      }
    }

    function ask(text, viaOption = false) {
      const question = text.trim();
      if (question) settle(assistant.respond(question), viaOption);
    }

    function perform(action) {
      const outcome = assistant.act(action);
      if (outcome?.reply) settle(outcome.reply, true);
      else if (outcome?.play) minimise().then(() => onPlay(outcome.play));
    }

    $('.convo-form').addEventListener('submit', event => {
      event.preventDefault();
      const text = input.value;
      input.value = '';
      ask(text);
    });
    root.querySelector('[data-convo="minimise"]').addEventListener('click', () => minimise());
    root.querySelector('[data-convo="end"]').addEventListener('click', () => end());
    backButton.addEventListener('click', () => {
      if (shown?.back) perform(shown.back);
    });

    /* ---------- Modal behaviour ---------- */

    function lock() {
      scrollTop = window.scrollY;
      document.documentElement.classList.add('convo-locked');
      silenced = [...document.body.children].filter(element => element !== root && !element.inert);
      for (const element of silenced) element.inert = true;
    }

    function unlock() {
      for (const element of silenced) element.inert = false;
      silenced = [];
      document.documentElement.classList.remove('convo-locked');
      if (Math.abs(window.scrollY - scrollTop) > 1) window.scrollTo({ top: scrollTop, behavior: 'instant' });
    }

    root.addEventListener('keydown', event => {
      if (state !== 'open') return;
      if (event.key === 'Escape') {
        event.preventDefault();
        minimise();
        return;
      }
      if (event.key !== 'Tab') return;
      const stops = [...root.querySelectorAll(FOCUSABLE)].filter(element => element.getClientRects().length);
      if (!stops.length) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (event.shiftKey && (document.activeElement === first || !root.contains(document.activeElement) || document.activeElement === line)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    // Leaving for another part of the site (the back button, a link) never strands the dialog.
    window.addEventListener('hashchange', () => {
      if (state === 'open') minimise();
    });

    /* ---------- Motion: the orb opens into the room, and closing plays it backwards ----------
       Minimise, End and Escape all return to where the conversation first came from (the page
       orb for "Try a conversation"), measured after the page's scroll is restored. A resume from
       the bar keeps that origin, so closing never heads for the bar. If the origin is not on
       screen (the menu has closed, another page), the header's Ask Faraway button; else a fade. */

    const centre = rect => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, r: Math.max(rect.width, rect.height) / 2 });
    const visible = rect => rect && rect.width > 0 && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth;
    const content = () => root.querySelectorAll('.convo-bar, .convo-switch, .convo-now, .convo-options, .convo-session, .convo-before, .convo-history, .convo-foot, .convo-canvas');

    // Only the room's own scripted motion. The orb's ambient CSS animations are not ours to cancel:
    // a cancelled CSS animation stays gone until its style changes, which froze the orb (14.2).
    function stopMotion() {
      for (const animation of root.getAnimations({ subtree: true })) {
        if (!(animation instanceof CSSAnimation) && !(animation instanceof CSSTransition)) animation.cancel();
      }
    }

    function grow(from) {
      stopMotion();
      root.style.pointerEvents = '';
      if (reducedMotion()) {
        return root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }).finished.catch(() => {});
      }
      const start = visible(from) ? centre(from) : { x: innerWidth / 2, y: innerHeight / 2, r: 0 };
      const reach = Math.hypot(Math.max(start.x, innerWidth - start.x), Math.max(start.y, innerHeight - start.y));
      const target = centre(orbBox.getBoundingClientRect());
      const motion = { duration: OPEN_MS, easing: EASE_OUT };
      // The orb travels only when it is laid out (the narrow workspace can show the canvas instead).
      if (target.r > 0) orbBox.animate([
        { transform: `translate(${start.x - target.x}px, ${start.y - target.y}px) scale(${Math.max(start.r, 1) / target.r})` },
        { transform: 'none' },
      ], motion);
      content().forEach((element, index) => element.animate(
        [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
        { duration: 460, delay: 260 + index * 40, easing: EASE_OUT, fill: 'backwards' }));
      return root.animate([
        { clipPath: `circle(${start.r}px at ${start.x}px ${start.y}px)` },
        { clipPath: `circle(${reach}px at ${start.x}px ${start.y}px)` },
      ], motion).finished.catch(() => {});
    }

    function shownRect(element) {
      if (!element?.isConnected) return null;
      if (element.checkVisibility && !element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return null;
      const rect = element.getBoundingClientRect();
      return visible(rect) ? rect : null;
    }

    function homeRect() {
      return shownRect(home) || shownRect(homeFallback());
    }

    function shrink(to) {
      stopMotion();
      root.style.pointerEvents = 'none';
      const done = () => {
        // Resumed before the fold finished: the cancelled fold must not hide the open room.
        if (state === 'open') return;
        root.hidden = true;
        root.style.pointerEvents = '';
        stopMotion();
      };
      if (reducedMotion() || !visible(to)) {
        return root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reducedMotion() ? 120 : 220, fill: 'forwards' })
          .finished.catch(() => {}).then(done);
      }
      // grow() in reverse: the content leaves last-in first-out, then the circle closes on the
      // origin while the orb travels back into it, on the opening's easing run backwards.
      const end = centre(to);
      const target = centre(orbBox.getBoundingClientRect());
      const reach = Math.hypot(Math.max(end.x, innerWidth - end.x), Math.max(end.y, innerHeight - end.y));
      const motion = { duration: CLOSE_MS, easing: EASE_BACK, fill: 'forwards' };
      [...content()].reverse().forEach((element, index) => element.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px)' }],
        { duration: 240, delay: index * 20, easing: 'cubic-bezier(.55, 0, 1, .45)', fill: 'forwards' }));
      if (target.r > 0) orbBox.animate([
        { transform: 'none' },
        { transform: `translate(${end.x - target.x}px, ${end.y - target.y}px) scale(${Math.max(end.r, 1) / target.r})` },
      ], motion);
      return root.animate([
        { clipPath: `circle(${reach}px at ${end.x}px ${end.y}px)` },
        { clipPath: `circle(${end.r}px at ${end.x}px ${end.y}px)` },
      ], motion).finished.catch(() => {}).then(done);
    }

    /* ---------- The three states ---------- */

    // Open a new conversation, or bring back the minimised one exactly as it was.
    function open({ opener: from = document.activeElement, origin = null } = {}) {
      if (state === 'open') return Promise.resolve();
      const resuming = state === 'minimised';
      if (!resuming) {
        current = null;
        earlier = [];
        history.open = false;
        input.value = '';
        present(null);
        root.dataset.layout = 'talk';
        setView('talk');
        paint();
      }
      if (!resuming || !opener?.isConnected) opener = from;
      // Where this conversation came from. A resume (from the bar) keeps the first origin.
      if (!resuming || !home?.isConnected) home = origin || from;
      const fromRect = origin?.getBoundingClientRect() || opener?.getBoundingClientRect?.();
      state = 'open';
      lock();
      root.hidden = false;
      onChange(state, { opener });
      line.focus({ preventScroll: true });
      return grow(fromRect);
    }

    // Step aside: the conversation and its context stay; nothing listens or plays in the meantime.
    function minimise() {
      if (state !== 'open') return Promise.resolve();
      state = 'minimised';
      assistant.interrupt();
      unlock();
      onChange(state, { opener });
      return shrink(homeRect());
    }

    // End it: forget the conversation and leave nothing behind.
    function end() {
      if (state === 'closed') return Promise.resolve();
      const wasOpen = state === 'open';
      state = 'closed';
      assistant.interrupt();
      assistant.forget?.();
      current = null;
      earlier = [];
      shown = null;
      setOrbState('ready');
      if (wasOpen) unlock();
      onChange(state, { opener });
      const back = wasOpen ? homeRect() : null;
      home = null;
      return wasOpen ? shrink(back) : Promise.resolve();
    }

    return Object.freeze({
      open,
      minimise,
      end,
      get state() { return state; },
      get orbState() { return orbBox.dataset.orbState; },
      get orbLevel() { return Number(orbBox.style.getPropertyValue('--orb-level')) || 0; },
      orbStates: ORB_STATES,
      // For a future real voice turn and the developer fixture only (docs/conversational-orb.md).
      setOrbState,
      setOrbLevel,
      element: root,
    });
  };
})();
