/* Refinement 03.2 — an active conversation with Faraway.
   A reusable, full-viewport conversational layer. It is a presentation only: every reply comes
   from the assistant handed to it (the object mountFarawayAssistant returns, the same logic #create
   renders), and the page decides what "play" and "go there" mean. It keeps one conversation, which
   is open, minimised or closed. It records nothing, uses no microphone and simulates no listening.

   The orb has four states, defined here and in assets/conversation.css: ready, listening, thinking
   and speaking. Only "ready" matches what this preview really does, so it is the only one used.
   Replies are scripted and instant, so there is no thinking to show, and there is no voice. */
(() => {
  'use strict';

  const ORB_STATES = Object.freeze({
    ready: 'Waiting for a few words or a choice.',
    listening: 'Hearing a grown-up. Needs a real microphone; not used in this preview.',
    thinking: 'Working on a reply. Needs real processing; not used in this preview.',
    speaking: 'Saying a reply aloud. Needs real speech; not used in this preview.',
  });
  const EASE_OUT = 'cubic-bezier(.16, 1, .3, 1)';
  const EASE_IN = 'cubic-bezier(.55, 0, .7, .2)';
  const GREETING = { line: 'Hello there.', sub: 'Tell me a little about your day.' };
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const plain = label => label.replace(/^[▶↓]\s*/, '').replace(/\s*→$/, '');
  const icon = path => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;

  let uid = 0;

  window.createFarawayConversation = ({
    assistant,            // { respond(text), act(action), examples, interrupt() }
    orb,                  // an <svg> to show as the orb (cloned), optional
    dockTarget = () => null, // the element a minimised conversation shrinks into
    onPlay = () => {},    // hand an experience id to the page's shared player
    onNavigate = href => { location.hash = href; },
    onChange = () => {},  // (state, { opener }) after every change: 'open' | 'minimised' | 'closed'
  }) => {
    const id = `convo-${++uid}`;
    let state = 'closed';
    let current = null;   // the reply on screen; null shows the greeting
    let earlier = [];     // replies before it, oldest first
    let opener = null;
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
          <button class="convo-control" data-convo="minimise" type="button" aria-label="Minimise conversation">${icon('M6.5 9.5 12 15l5.5-5.5')}<span>Minimise</span></button>
          <button class="convo-control" data-convo="end" type="button" aria-label="End conversation">${icon('M6.5 6.5l11 11M17.5 6.5l-11 11')}<span>End</span></button>
        </div>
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
    if (orb) orbBox.append(orb.cloneNode(true));

    const setOrbState = name => {
      // The one door to the orb's state, so nothing can claim a state the preview does not have.
      orbBox.dataset.orbState = name in ORB_STATES ? name : 'ready';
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
      sub.hidden = Boolean(reply);
      sub.textContent = reply ? '' : GREETING.sub;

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

    function settle(reply, viaOption) {
      if (current) earlier.push(current);
      current = reply;
      paint();
      if (viaOption) {
        // The choice just pressed is gone; the reply is where focus belongs, and focus reads it.
        line.focus({ preventScroll: true });
        root.scrollTop = 0;
      } else {
        status.textContent = '';
        requestAnimationFrame(() => { status.textContent = `Faraway: ${reply.answer}`; });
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

    /* ---------- Motion: the orb opens into the room and folds back into the bar ---------- */

    const centre = rect => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, r: Math.max(rect.width, rect.height) / 2 });
    const visible = rect => rect && rect.width > 0 && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth;
    const content = () => root.querySelectorAll('.convo-bar, .convo-now, .convo-options, .convo-history, .convo-foot');

    function stopMotion() {
      for (const animation of root.getAnimations({ subtree: true })) animation.cancel();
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
      const motion = { duration: 680, easing: EASE_OUT };
      orbBox.animate([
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

    function shrink(to) {
      stopMotion();
      root.style.pointerEvents = 'none';
      const done = () => {
        root.hidden = true;
        root.style.pointerEvents = '';
        stopMotion();
      };
      if (reducedMotion() || !visible(to)) {
        return root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reducedMotion() ? 120 : 220, fill: 'forwards' })
          .finished.catch(() => {}).then(done);
      }
      const end = centre(to);
      const target = centre(orbBox.getBoundingClientRect());
      const reach = Math.hypot(Math.max(end.x, innerWidth - end.x), Math.max(end.y, innerHeight - end.y));
      const motion = { duration: 460, easing: EASE_IN, fill: 'forwards' };
      content().forEach(element => element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }));
      orbBox.animate([
        { transform: 'none' },
        { transform: `translate(${end.x - target.x}px, ${end.y - target.y}px) scale(${end.r / target.r})` },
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
        paint();
      }
      if (!resuming || !opener?.isConnected) opener = from;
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
      return shrink(dockTarget()?.getBoundingClientRect());
    }

    // End it: forget the conversation and leave nothing behind.
    function end() {
      if (state === 'closed') return Promise.resolve();
      const wasOpen = state === 'open';
      state = 'closed';
      assistant.interrupt();
      current = null;
      earlier = [];
      if (wasOpen) unlock();
      onChange(state, { opener });
      return wasOpen ? shrink(null) : Promise.resolve();
    }

    return Object.freeze({
      open,
      minimise,
      end,
      get state() { return state; },
      get orbState() { return orbBox.dataset.orbState; },
      orbStates: ORB_STATES,
      element: root,
    });
  };
})();
