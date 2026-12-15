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
       A reply is { question, answer, actions, next?, fallback? }. An action is one of
       { label, primary?, play: experienceId }, { label, primary?, href, download? } or
       { label, primary?, run: () => reply }. `next` lists follow-up prompts the script knows;
       `fallback` marks a turn the script did not recognise. #create and the conversation layer
       (assets/conversation.js) both render these same replies. */

    const reply = (question, answer, actions = [], extra = {}) => ({ question, answer, actions, ...extra });
    const listen = (id, label) => ({ label, primary: true, play: id });

    function trainActions() {
      const actions = [{ label: 'Open the fixed sample pack →', primary: true, href: '#train' }];
      const result = run('download_pack', { packId: 'train-ready' });
      if (result.ok && trainPack) actions.push({ label: '↓ Download the ready pack', href: trainPack, download: true });
      return actions;
    }

    function jobReply(question, result) {
      const code = result.code;
      const message = {
        queued: 'The fictional job is pending. This demo creates no files and makes no provider calls.',
        cancelled: 'The fictional job was cancelled. The existing train pack is still available.',
        terminal: 'This fictional job has already ended.',
      }[code] || result.message;
      const actions = [];
      if (result.data?.jobId && result.data.status === 'pending') {
        const { jobId } = result.data;
        actions.push({ label: 'Check simulated status', run: () => jobReply('Check status', run('get_job_status', { jobId })) });
        actions.push({ label: 'Cancel simulation', run: () => jobReply('Cancel', run('cancel_job', { jobId })) });
      }
      if (trainPack) actions.push({ label: 'Open the existing train pack', href: '#train' });
      return reply(question, message, actions);
    }

    function packReply(question) {
      const result = run('preview_adaptation', { experienceId: 'train', theme: 'animals', language: 'en' });
      if (!result.ok) return reply(question, result.message);
      const { id: draftId, revision, maximumCostUsdMicros } = result.data.draft;
      return reply(question, 'Preview an animal-themed pack. The simulated maximum is US$0.50. This example creates no files and makes no charge.', [
        { label: 'Confirm simulation', primary: true, run: () => {
          const response = assistant.confirm({ draftId, revision, maximumCostUsdMicros, requestId: requestId() });
          const jobId = assistant.state().activeJobId;
          const status = response.code === 'queued' && jobId ? run('get_job_status', { jobId }) : response;
          return jobReply('Confirm simulation', status);
        } },
        { label: 'Use the existing pack', href: '#train' },
      ]);
    }

    function respond(question) {
      pendingTurn++;
      assistant.interrupt();
      const text = question.toLowerCase();
      if (/prepare|adapt|custom pack/.test(text) && /train|pack|animal/.test(text)) {
        return packReply(question);
      }
      if (/train|trip|travel|journey/.test(text) && find('travel').ok) {
        return reply(question, 'The ready-made train pack includes a quiet story, guided play, a song and seated paper activities.',
          trainActions(), { next: [{ label: 'Make it about animals', prompt: 'Prepare a custom pack with animals' }] });
      }
      if (/tamil|language|german|fruit|count/.test(text)) {
        const language = /tamil/.test(text) ? 'ta' : /german/.test(text) ? 'de' : 'en';
        const result = find('home', language);
        return reply(question, result.code === 'fallback'
          ? 'The recording is in English. A grown-up can use the home-language guide and speak their own words.'
          : 'Try the parent-led fruit market with the words your family already speaks.',
        [listen('market', '▶ Start the fruit market'), { label: 'Read the home-language guide', href: '#experience/market' }]);
      }
      if (/dinosaur/.test(text)) {
        // Refinement 03: the home-page example. Nothing about dinosaurs exists, so say so and offer
        // what is ready; turning it into dinosaurs is a future, personalised step.
        const booklet = window.FARAWAY_MEDIA.files.trainBooklet;
        if (/quiet|call|half an hour|minutes/.test(text) && find('quiet').ok) {
          return reply(question, 'There is no dinosaur story yet. Here is a quiet while that is ready now: Mallow’s Missing Moon (6 minutes) with a grown-up nearby, then two seated paper activities from the travel booklet (about 3–8 minutes each).',
            [listen('moon', '▶ Listen to Mallow'), ...(booklet ? [{ label: 'Open the booklet', href: booklet }] : [])]);
        }
        return reply(question, 'A dinosaur version would be a new, personalised session. That is a future step: this scripted preview creates nothing new. Mallow’s quiet story is ready today.',
          [listen('moon', '▶ Listen to Mallow')]);
      }
      if (/quiet|dinner|sleep|bedtime|story/.test(text) && find('quiet').ok) {
        return reply(question, 'Mallow has a short listening story with a grown-up nearby. No special materials are needed.',
          [listen('moon', '▶ Listen to Mallow')]);
      }
      if (/party|birthday|treasure|celebration|colour|color|poster|song|character|print/.test(text)) {
        return reply(question, 'Browse the prepared song, character art and paper activities. Custom creation is a future step.',
          [{ label: 'See the character collection', primary: true, href: '#characters' }]);
      }
      return reply(question, 'This scripted demonstration recognises a few fictional examples. You can still choose a prepared adventure.',
        [{ label: 'See ready-to-play options', primary: true, href: '#today' }], { fallback: true });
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

    function link(label, href, primary = false, download = false) {
      const control = document.createElement('a');
      control.className = primary ? 'btn primary' : 'btn';
      control.href = href;
      control.textContent = label;
      if (download) control.download = '';
      panel.append(control);
    }

    function render(turn) {
      say(turn.question, turn.answer);
      panel.replaceChildren();
      for (const action of turn.actions) {
        if (action.href) link(action.label, action.href, action.primary, action.download);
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
      if (result.ok) render(reply(fixture.transcript, 'Here is the prepared offline train pack.', trainActions()));
      else say(fixture.transcript, 'The scripted voice turn ended. You can continue by typing or choosing an example.');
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
