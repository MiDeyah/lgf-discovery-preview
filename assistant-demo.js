(() => {
  'use strict';

  window.mountFarawayAssistant = ({ play, pause }) => {
    const { createAssistant } = window.FARAWAY_ASSISTANT;
    const assistant = createAssistant();
    const form = document.querySelector('#ask-form');
    const input = document.querySelector('#ask');
    const chat = document.querySelector('#chat');
    const panel = document.querySelector('#ask-result');
    const trainPack = window.FARAWAY_MEDIA.files.trainPack;
    let nextId = 0;
    let pendingTurn = 0;
    const requestId = () => `website-${++nextId}`;
    const run = (name, args) => assistant.execute({ name, args, requestId: requestId() });
    const find = (context, language = 'en') =>
      run('find_experience', { ageBand: '3-5', context, minutes: 10, language });

    /* ---------- The scripted logic: one reply per turn, independent of any screen ----------
       A reply is { question, answer, sub?, actions, next?, fallback?, context?, session? }. An action is one of
       { label, primary?, play: experienceId }, { label, primary?, href, download? } or
       { label, primary?, run: () => reply }. `next` lists follow-up prompts the script knows;
       `fallback` marks a turn the script did not recognise. #create and the conversation layer
       (assets/conversation.js) both render these same replies.
       `session` (Refinement 03.3) is a result to reveal: { context, kind, label, items, before }.
       kind says what it holds: "collection" (prepared pieces of one pack, the only kind used today),
       later "single", "suggestions" or "creation". Each item is one experience with ONE action,
       built only from content that exists. Follow-up replies that share its `context` keep it on
       screen; any other reply puts it away. */

    const reply = (question, answer, actions = [], extra = {}) => ({ question, answer, actions, ...extra });
    const listen = (id, label) => ({ label, primary: true, play: id });

    function trainActions() {
      const actions = [{ label: 'Open the travel pack →', primary: true, href: '#train' }];
      const result = run('download_pack', { packId: 'train-ready' });
      if (result.ok && trainPack) actions.push({ label: '↓ Download the travel pack', href: trainPack, download: true });
      return actions;
    }

    // The railway explorers travel pack, as three real pieces: something to listen to, something
    // to play and something to make. Pages and timings come from media/w07/train-activities.json.
    function travelSession() {
      const { files, tracks } = window.FARAWAY_MEDIA;
      const booklet = files.trainBooklet;
      const minutes = Math.round((tracks.moon?.duration || 0) / 60);
      const items = [];
      if (tracks.moon?.path) items.push({ kind: 'listen', title: 'Mallow’s Missing Moon', purpose: 'A quiet story, eyes open or closed.',
        art: 'assets/studio-forest.webp', time: `${minutes} min`, meta: 'Seated, grown-up nearby', action: { label: 'Play the story', play: 'moon' } });
      if (booklet) {
        items.push({ kind: 'play', title: 'Animal window pairs', purpose: 'A matching game to play in your seat.',
          art: 'assets/moments/moment-journey.webp', time: '3–6 min', meta: 'Booklet, crayon optional', action: { label: 'Open page 3', href: `${booklet}#page=3`, newTab: true } });
        items.push({ kind: 'make', title: 'Draw an animal carriage', purpose: 'Draw a passenger for the carriage.',
          art: files.trainCover || 'assets/moments/moment-journey.webp', time: '4–8 min', meta: 'Booklet or plain paper', action: { label: 'Open page 4', href: `${booklet}#page=4`, newTab: true } });
      }
      const links = [];
      if (run('download_pack', { packId: 'train-ready' }).ok && trainPack) links.push({ label: '↓ Download the travel pack', href: trainPack, download: true });
      if (booklet) links.push({ label: 'Print the booklet ↗', href: booklet, newTab: true });
      return {
        context: 'travel',
        kind: 'collection',
        label: 'Your little adventure',
        items,
        before: {
          summary: 'Before you go',
          text: 'Seated play or pointing only. Grown-up nearby. Avoid loud playback, loose small pieces and blocking aisles. Stop whenever your child wants.',
          links,
        },
      };
    }

    function jobReply(question, result) {
      const code = result.code;
      const message = {
        queued: 'In the real Faraway, your animal pack would be on its way now. This preview stops here: nothing is made and nothing is charged.',
        cancelled: 'No problem, we’ve let that one go. The travel pack is still here whenever you need it.',
        terminal: 'That one has already finished. The travel pack is still ready for you.',
      }[code] || result.message;
      const actions = [];
      if (result.data?.jobId && result.data.status === 'pending') {
        const { jobId } = result.data;
        actions.push({ label: 'Is it ready yet?', run: () => jobReply('Is it ready yet?', run('get_job_status', { jobId })) });
        actions.push({ label: 'Never mind', run: () => jobReply('Never mind', run('cancel_job', { jobId })) });
      }
      if (trainPack) actions.push({ label: 'Open the travel pack', href: '#train' });
      return reply(question, message, actions, { context: 'travel' });
    }

    function packReply(question) {
      const result = run('preview_adaptation', { experienceId: 'train', theme: 'animals', language: 'en' });
      if (!result.ok) return reply(question, result.message, [], { context: 'travel' });
      const { id: draftId, revision, maximumCostUsdMicros } = result.data.draft;
      return reply(question, 'An animal pack made just for your journey comes later. I can show you how it would go: you’d see the most it could cost first, here up to US$0.50, and nothing is made or charged in this preview.', [
        { label: 'Show me how it would go', primary: true, run: () => {
          const response = assistant.confirm({ draftId, revision, maximumCostUsdMicros, requestId: requestId() });
          const jobId = assistant.state().activeJobId;
          const status = response.code === 'queued' && jobId ? run('get_job_status', { jobId }) : response;
          return jobReply('Show me how it would go', status);
        } },
        { label: 'Use the travel pack', href: '#train' },
      ], { context: 'travel' });
    }

    function respond(question) {
      pendingTurn++;
      assistant.interrupt();
      const text = question.toLowerCase();
      if (/prepare|adapt|custom pack/.test(text) && /train|pack|animal/.test(text)) {
        return packReply(question);
      }
      if (/train|trip|travel|journey/.test(text) && find('travel').ok) {
        return reply(question, 'I’ve got a little adventure for you.',
          [{ label: 'Explore our travel pack →', primary: true, href: '#train' }], {
            sub: 'Stories, discoveries and things to make along the way.',
            context: 'travel',
            session: travelSession(),
            next: [{ label: 'Make it about animals', prompt: 'Prepare a custom pack with animals' }],
          });
      }
      if (/tamil|language|german|fruit|count/.test(text)) {
        const language = /tamil/.test(text) ? 'ta' : /german/.test(text) ? 'de' : 'en';
        const result = find('home', language);
        return reply(question, result.code === 'fallback'
          ? 'The story is told in English. A little guide helps you add the words you speak at home.'
          : 'Visit Finch at the fruit market, and bring along the words your family already speaks.',
        [listen('market', '▶ Visit the fruit market'), { label: 'Read the home-language guide', href: '#experience/market' }]);
      }
      if (/dinosaur/.test(text)) {
        // Refinement 03: the home-page example. Nothing about dinosaurs exists, so say so and offer
        // what is ready; turning it into dinosaurs is a future, personalised step.
        const booklet = window.FARAWAY_MEDIA.files.trainBooklet;
        if (/quiet|call|half an hour|minutes/.test(text) && find('quiet').ok) {
          return reply(question, 'There’s no dinosaur story yet. Here’s a quiet while that’s ready now: Mallow’s Missing Moon (6 minutes) with you nearby, then two paper activities from the travel booklet to do in your seat (about 3–8 minutes each).',
            [listen('moon', '▶ Listen to Mallow'), ...(booklet ? [{ label: 'Open the booklet', href: booklet }] : [])]);
        }
        return reply(question, 'A dinosaur story made just for you comes later. This preview can’t make new stories yet. For now, Mallow has a quiet story ready.',
          [listen('moon', '▶ Listen to Mallow')]);
      }
      if (/quiet|dinner|sleep|bedtime|story/.test(text) && find('quiet').ok) {
        return reply(question, 'Mallow has a short story to listen to while you stay close by. Nothing to prepare.',
          [listen('moon', '▶ Listen to Mallow')]);
      }
      if (/party|birthday|treasure|celebration|colour|color|poster|song|character|print/.test(text)) {
        return reply(question, 'A party made just for your family comes later. For now, there’s a song, the characters and paper activities ready to enjoy.',
          [{ label: 'Meet the characters', primary: true, href: '#characters' }]);
      }
      return reply(question, 'I can’t help with that one yet. This preview only knows a few examples, so try one of these, or pick something that’s ready to play.',
        [{ label: 'Find something ready to play', primary: true, href: '#today' }], { fallback: true });
    }

    // Runs a reply's action. Returns { play: id } to hand over to the shared player, { reply } for
    // the next turn, or null when nothing should happen. Links are followed by the renderer.
    function act(action) {
      if (action.play) {
        const result = run('play_existing', { experienceId: action.play });
        return result.ok ? { play: result.data.experienceId } : null;
      }
      if (action.run) return { reply: action.run() };
      return null;
    }

    /* ---------- #create: the original page renderer ---------- */

    function say(question, answer) {
      chat.replaceChildren();
      for (const [text, className] of [[question, 'bubble user'], [answer, 'bubble']]) {
        const bubble = document.createElement('div');
        bubble.className = className;
        bubble.textContent = text;
        chat.append(bubble);
      }
    }

    function button(label, handler, primary = false) {
      const control = document.createElement('button');
      control.className = primary ? 'btn primary' : 'btn';
      control.type = 'button';
      control.textContent = label;
      control.addEventListener('click', handler);
      panel.append(control);
    }

    function link(label, href, primary = false, download = false, newTab = false) {
      const control = document.createElement('a');
      control.className = primary ? 'btn primary' : 'btn';
      control.href = href;
      control.textContent = label;
      if (download) control.download = '';
      if (newTab) Object.assign(control, { target: '_blank', rel: 'noopener' });
      panel.append(control);
    }

    function render(turn) {
      say(turn.question, turn.sub ? `${turn.answer} ${turn.sub}` : turn.answer);
      panel.replaceChildren();
      // #create shows a revealed session as its downloads only; the cards live in the conversation.
      for (const action of [...turn.actions, ...(turn.session?.before?.links || [])]) {
        if (action.href) link(action.label, action.href, action.primary, action.download, action.newTab);
        else button(action.label, () => {
          const outcome = act(action);
          if (outcome?.play) play(outcome.play);
          else if (outcome?.reply) render(outcome.reply);
        }, action.primary);
      }
    }

    function ask(question) {
      render(respond(question));
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      const question = input.value.trim();
      if (question) ask(question);
    });

    const prompts = [...document.querySelectorAll('[data-prompt]')];
    for (const prompt of prompts) {
      prompt.addEventListener('click', () => {
        input.value = prompt.dataset.prompt;
        ask(input.value);
      });
    }

    const fixtureButton = document.querySelector('#assistant-scripted-voice');
    fixtureButton.addEventListener('click', async () => {
      const turn = ++pendingTurn;
      const fixture = window.FARAWAY_ASSISTANT.fixtures.find(({ id }) => id === 'L05');
      pause();
      panel.replaceChildren();
      const result = await assistant.voice({ fixtureId: fixture.id, turnId: requestId() });
      if (turn !== pendingTurn) return;
      if (result.ok) render(reply(fixture.transcript, 'Here’s the travel pack, ready to take with you.', trainActions()));
      else say(fixture.transcript, 'That spoken example has finished. You can carry on by typing or choosing an example.');
    });

    // The same assistant, for any other presentation of it.
    return Object.freeze({
      respond,
      act,
      examples: prompts.map(prompt => ({ label: prompt.textContent.trim(), prompt: prompt.dataset.prompt })),
      interrupt() {
        pendingTurn++;
        assistant.interrupt();
      },
    });
  };
})();
