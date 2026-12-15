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

    function offerPlayback(id, label) {
      button(label, () => {
        const result = run('play_existing', { experienceId: id });
        if (result.ok) play(result.data.experienceId);
      }, true);
    }

    function offerTrain() {
      link('Open the fixed sample pack →', '#train', true);
      const result = run('download_pack', { packId: 'train-ready' });
      if (result.ok && trainPack) link('↓ Download the ready pack', trainPack, false, true);
    }

    function showJob(question, result) {
      const code = result.code;
      const message = {
        queued: 'The fictional job is pending. This demo creates no files and makes no provider calls.',
        cancelled: 'The fictional job was cancelled. The existing train pack is still available.',
        terminal: 'This fictional job has already ended.',
      }[code] || result.message;
      say(question, message);
      panel.replaceChildren();
      if (result.data?.jobId && result.data.status === 'pending') {
        const { jobId } = result.data;
        button('Check simulated status', () => showJob('Check status', run('get_job_status', { jobId })));
        button('Cancel simulation', () => showJob('Cancel', run('cancel_job', { jobId })));
      }
      if (trainPack) link('Open the existing train pack', '#train');
    }

    function previewPack(question) {
      const result = run('preview_adaptation', { experienceId: 'train', theme: 'animals', language: 'en' });
      if (!result.ok) {
        say(question, result.message);
        return;
      }
      const { id: draftId, revision, maximumCostUsdMicros } = result.data.draft;
      say(question, 'Preview an animal-themed pack. The simulated maximum is US$0.50. This example creates no files and makes no charge.');
      button('Confirm simulation', () => {
        const response = assistant.confirm({ draftId, revision, maximumCostUsdMicros, requestId: requestId() });
        const jobId = assistant.state().activeJobId;
        const status = response.code === 'queued' && jobId ? run('get_job_status', { jobId }) : response;
        showJob('Confirm simulation', status);
      }, true);
      link('Use the existing pack', '#train');
    }

    function ask(question) {
      pendingTurn++;
      assistant.interrupt();
      panel.replaceChildren();
      const text = question.toLowerCase();
      if (/prepare|adapt|custom pack/.test(text) && /train|pack|animal/.test(text)) {
        previewPack(question);
      } else if (/train|trip|travel|journey/.test(text) && find('travel').ok) {
        say(question, 'The ready-made train pack includes a quiet story, guided play, a song and seated paper activities.');
        offerTrain();
      } else if (/tamil|language|german|fruit|count/.test(text)) {
        const language = /tamil/.test(text) ? 'ta' : /german/.test(text) ? 'de' : 'en';
        const result = find('home', language);
        say(question, result.code === 'fallback'
          ? 'The recording is in English. A grown-up can use the home-language guide and speak their own words.'
          : 'Try the parent-led fruit market with the words your family already speaks.');
        offerPlayback('market', '▶ Start the fruit market');
        link('Read the home-language guide', '#experience/market');
      } else if (/dinosaur/.test(text)) {
        // Refinement 03: the home-page example. Nothing about dinosaurs exists, so say so and offer
        // what is ready; turning it into dinosaurs is a future, personalised step.
        const booklet = window.FARAWAY_MEDIA.files.trainBooklet;
        if (/quiet|call|half an hour|minutes/.test(text) && find('quiet').ok) {
          say(question, 'There is no dinosaur story yet. Here is a quiet while that is ready now: Mallow’s Missing Moon (6 minutes) with a grown-up nearby, then two seated paper activities from the travel booklet (about 3–8 minutes each).');
          offerPlayback('moon', '▶ Listen to Mallow');
          if (booklet) link('Open the booklet', booklet);
        } else {
          say(question, 'A dinosaur version would be a new, personalised session. That is a future step: this scripted preview creates nothing new. Mallow’s quiet story is ready today.');
          offerPlayback('moon', '▶ Listen to Mallow');
        }
      } else if (/quiet|dinner|sleep|bedtime|story/.test(text) && find('quiet').ok) {
        say(question, 'Mallow has a short listening story with a grown-up nearby. No special materials are needed.');
        offerPlayback('moon', '▶ Listen to Mallow');
      } else if (/party|birthday|treasure|celebration|colour|color|poster|song|character|print/.test(text)) {
        say(question, 'Browse the prepared song, character art and paper activities. Custom creation is a future step.');
        link('See the character collection', '#characters', true);
      } else {
        say(question, 'This scripted demonstration recognises a few fictional examples. You can still choose a prepared adventure.');
        link('See ready-to-play options', '#today', true);
      }
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      const question = input.value.trim();
      if (question) ask(question);
    });

    for (const prompt of document.querySelectorAll('[data-prompt]')) {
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
      say(fixture.transcript, result.ok
        ? 'Here is the prepared offline train pack.'
        : 'The scripted voice turn ended. You can continue by typing or choosing an example.');
      if (result.ok) offerTrain();
    });
  };
})();
