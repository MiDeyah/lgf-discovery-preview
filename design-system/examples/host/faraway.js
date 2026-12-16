// The thin layer between a host application and the Faraway design system. Copy it into the host and
// adjust it there; the files it loads stay in the pinned copy and are never edited.
// It draws nothing itself: cards, detail, stage and conversation are the production modules.
//
//   const unmount = await mountFaraway({root, catalogue, player, router, favourites, assistant, orb});
//     root         an empty element the host gives us
//     catalogue    [model]: the Experience Detail's model (assets/experience-detail.js) plus `card`,
//                  the words for its Experience Card (assets/ds/ui.js). Without a recording its primary
//                  action is a link, and so is the card: it leads to the detail. Icons come from
//                  window.FarawayUI.icon: `await loadFaraway()` before you build the catalogue
//     player       the host's ONE player: read(id) -> {state, position, duration, message},
//                  toggle(id), seek(id, seconds), restart(id), stop(), pause(), onChange(fn) -> off
//                  state: idle | loading | playing | paused | ended | blocked | error
//     router       current() -> id or null, href(id), show(id), leave(), onChange(fn) -> off
//     favourites   optional: has(id), toggle(id) -> is it one now?  Without it there is no Save
//     assistant    optional: respond(text) and act(action) answer at once, examples, interrupt(), forget()
//     orb          the .orb-art element of the host's page, for the conversation
//   unmount()      gives back the page, every listener and every layer. The player is the host's: what
//                  plays goes on.

let ready = null;
/** Browser only, once, in this order: each file is a classic script that sets one global. */
export function loadFaraway() {
  ready ??= (async () => {
    await import('../../../assets/ds/layer.js');
    await import('../../../assets/ds/ui.js');
    await import('../../../assets/ds/moments.js');
    await import('../../../assets/ds/orb.js');
    await import('../../../assets/experience-detail.js');
    await import('../../../assets/conversation.js');
  })();
  return ready;
}

export async function mountFaraway({ root, catalogue, player, router, favourites = null, assistant = null, orb = null, signal = null }) {
  await loadFaraway();
  if (signal?.aborted) return () => {}; // the host left while the files were loading
  const { FarawayUI, createFarawayMoments, createExperienceDetail, createFarawayConversation } = window;
  const byId = Object.fromEntries(catalogue.map((m) => [m.id, m]));
  const off = [];

  // ---- Play controls: every disc mirrors the host's player
  const moments = createFarawayMoments({
    describe: (id) => ({ available: Boolean(byId[id]), name: byId[id]?.title ?? '', duration: player.read(id).duration }),
    // Discs know four states. After a failure they offer Play again; the words for it are the stage's
    // and your persistent player's (player.read().message).
    read: (id) => { const r = player.read(id); return { ...r, state: { loading: 'playing', blocked: 'idle', error: 'idle' }[r.state] ?? r.state }; },
    toggle: (id) => player.toggle(id),
  });

  // ---- Cards
  const plays = (m) => m.actions.primary?.kind === 'play';
  root.innerHTML = `<ul class="app-grid">${catalogue.map((m) => FarawayUI.experienceCard({
    kind: m.kind, art: m.art, type: m.type, title: m.title, copy: m.card.copy, facts: m.card.facts ?? null,
    action: plays(m)
      ? { label: m.card.action, play: { trackId: m.id, time: m.card.time, involve: m.card.involve, note: m.card.note } }
      : { label: m.card.action, href: router.href(m.id), meta: m.card.involve, name: `${m.card.action}: ${m.title}. ${m.card.involve}.` },
    details: plays(m) ? { href: router.href(m.id) } : null,
  })).join('')}</ul>`;
  const onLink = (event) => {
    const link = event.target.closest('a.app-details, a.moment-foot');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    event.preventDefault();
    opener = link;
    router.show(catalogue.find((m) => router.href(m.id) === link.getAttribute('href')).id);
  };
  let opener = null;
  root.addEventListener('click', onLink);
  off.push(() => root.removeEventListener('click', onLink));
  moments.register(root.querySelectorAll('[data-moment]'));

  // ---- Detail and stage: one layer. It must be a child of <body>: an open layer makes the body's
  //      other children inert, the host's application root among them.
  const layer = Object.assign(document.createElement('div'), { id: 'experience-detail', className: 'xd', hidden: true });
  document.body.append(layer);
  const model = (id) => ({ ...byId[id], trackId: id, actions: { ...byId[id].actions, save: favourites ? { saved: favourites.has(id) } : null } });
  const detail = createExperienceDetail({
    layer,
    hooks: {
      onRender(container, m) {
        const play = container.querySelector('.xd-play[data-moment]');
        let resting = false;
        play?.addEventListener('click', () => { resting = ['idle', 'ended'].includes(player.read(m.id).state); }, { capture: true });
        moments.register(container.querySelectorAll('[data-moment]')); // its click reaches the player first
        play?.addEventListener('click', () => { if (resting) detail.setMode('stage'); });
      },
      onClose: () => router.leave(), // also "minimise": what plays goes on
      onToggle: (m) => player.toggle(m.id),
      onStop: () => { player.stop(); router.leave(); },
      onRestart: (m) => player.restart(m.id),
      onSeek: (m, seconds) => player.seek(m.id, seconds),
      onSave: (m) => favourites?.toggle(m.id),
      playhead: (m) => { const r = player.read(m.id); return { ...r, active: !['idle', 'ended'].includes(r.state), error: r.message ?? '' }; },
    },
  });

  // ---- Conversation (optional): the host's assistant, the host's words, the same player
  let conversation = null;
  if (assistant) {
    conversation = createFarawayConversation({
      assistant, orb,
      homeFallback: () => null,
      onPlay: (id) => player.toggle(id),
      onNavigate: (href) => { location.assign(href); },
      onChange: (state) => { if (state === 'open') player.pause(); }, // one voice at a time
    });
    document.body.append(conversation.element);
  }

  // ---- The host's router decides what is open. (The conversation only knows `hashchange`.)
  const follow = () => {
    const id = router.current();
    conversation?.minimise();
    if (id && byId[id]) {
      // It grows out of its card, and focus goes back to the link.
      if (!detail.isOpen || detail.model.id !== id) detail.open(model(id), { opener: opener ?? document.activeElement, origin: opener?.closest('.app-card') ?? null });
    } else if (detail.isOpen) detail.close();
    opener = null;
  };
  off.push(router.onChange(follow));
  off.push(player.onChange(() => { moments.sync(); detail.sync(); }));
  if (router.current()) follow();

  let mounted = true;
  const unmount = () => {
    if (!mounted) return;
    mounted = false;
    while (off.length) off.pop()();
    detail.close({ restoreFocus: false, instant: true });
    layer.remove();
    document.documentElement.classList.remove('xd-stage'); // when it was still closing
    conversation?.destroy();
    root.replaceChildren();
  };
  return Object.assign(unmount, { conversation, detail });
}
