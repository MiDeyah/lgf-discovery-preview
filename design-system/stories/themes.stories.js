import { fragment, play, fixturePlayer, html, ui, experiences } from '../lib/harness.js';

export default { title: 'Themes', parameters: { controls: { disable: true } } };

export const PaperWorld = {
  parameters: { world: 'paper', docs: { description: { story: 'Discovery, preparation, collection, playback. Cobalt acts, the sun marks, cards are white paper on warm paper.' } } },
  render: () => {
    const box = html(`<div class="sb-stack"><h2 class="fw-headline ts-h2">Find your <em>next little adventure</em></h2><div class="sb-row"><button class="btn primary" type="button">Find something to enjoy</button><button aria-pressed="true" class="fw-chip" type="button">All experiences</button><button aria-pressed="false" class="fw-chip" type="button">Quiet moments</button><button class="fw-text-action" type="button">Details</button></div><ul class="sb-grid-2" style="width:min(100%,520px)">${experiences().card('moon')}</ul></div>`);
    play(box, fixturePlayer());
    return box;
  },
};
export const ConversationalWorld = {
  parameters: { world: 'conversation', docs: { description: { story: 'Talking with Faraway and making something together. The sun acts with ink words, text is white. An experience card lying here is paper again (data-world="paper").' } } },
  render: () => {
    const box = html(`<div class="sb-stack"><h2 class="ts-h2">Hello there.</h2><div class="sb-row"><button class="fw-cta" type="button"><span aria-hidden="true" class="fw-cta-disc"><svg viewBox="0 0 24 24"><path d="M12 3.5c.4 3.9 2.6 6.1 6.5 6.5-3.9.4-6.1 2.6-6.5 6.5-.4-3.9-2.6-6.1-6.5-6.5 3.9-.4 6.1-2.6 6.5-6.5Z"/></svg></span>Try a conversation</button><button class="convo-option" type="button">Quiet time</button><button class="convo-option is-primary" type="button">Explore our travel pack</button></div></div>`);
    box.append(html(`<ul data-world="paper" class="sb-grid-2" style="width:min(100%,520px)">${experiences().card('colours')}</ul>`));
    play(box, fixturePlayer());
    return box;
  },
};
export const TheTwoTogether = {
  parameters: { world: 'paper', docs: { description: { story: 'The one place they meet on an application page: the conversational entry, a cobalt band on paper. Markup from index.html.' } } },
  render: () => fragment('#route-today .app-ask'),
};
