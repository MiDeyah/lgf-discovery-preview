import { expect, userEvent } from 'storybook/test';
import { experiences, fixturePlayer, fragment, html, ownFrame, play, recording, row, specimen, stack, ui } from '../lib/harness.js';

export default { title: 'Composite components' };

const PILLS = { my: ['Meet your family space', 'A short narrated introduction to My Faraway'], atlas: ['Meet the Atlas', 'A short narrated introduction to the Atlas of Play'], world: ['Listen to the introduction', 'A short narrated welcome to the world'], 'hello-finch': ['Say hello to Finch', 'A short passage from the story The Forest of Lost Colours.'], 'hello-mallow': ['Say hello to Mallow', "A short passage from the story Mallow's Missing Moon."] };
const pill = (id) => html(`<div class="fw-listen" data-moment-item="" data-state="idle">${ui.listenPill({ trackId: id, label: PILLS[id][0], note: PILLS[id][1] })}</div>`);

export const ListenPill = {
  args: { recording: 'my', state: 'idle', position: 12 },
  argTypes: {
    recording: { control: 'select', options: Object.keys(PILLS), description: 'A real short recording' },
    state: { control: 'inline-radio', options: ['idle', 'playing', 'paused', 'ended'], description: 'Simulated: the fixture player’s state' },
    position: { control: { type: 'range', min: 0, max: 29 }, description: 'Simulated seconds' },
  },
  parameters: { world: 'paper', docs: { description: { story: '`FarawayUI.listenPill()`, styled by `.fw-listen`, its state by `ds/moments.js`. For an introduction or a hello, never for a full experience. Pressing it here moves a fixture, not sound.' } } },
  render: ({ recording: id, state, position }) => { const box = pill(id); play(box, fixturePlayer({ trackId: id, state, position })); return box; },
  play: async ({ canvasElement, args }) => {
    if (args.state !== 'idle') return;
    await document.fonts.ready; // widths are compared below
    const button = canvasElement.querySelector('.fw-listen-button');
    await expect(button).toHaveAccessibleName(/^Meet your family space: My Faraway, 29 seconds\. Plays here\./);
    const width = button.offsetWidth;
    await userEvent.click(button);
    await expect(button).toHaveAccessibleName('Pause My Faraway');
    await expect(button.offsetWidth).toBe(width);
    await userEvent.click(button);
    await expect(button.querySelector('.moment-label')).toHaveTextContent('Resume');
  },
};
export const ListenPillInNarrowColumn = {
  parameters: { world: 'paper', controls: { disable: true }, docs: { description: { story: 'At 320px the label wraps and the length stays whole on one line. This is the defect 14.1 found on one page; there is one pill now.' } } },
  render: () => { const boxes = Object.keys(PILLS).map((id) => { const n = html('<div class="sb-narrow"></div>'); n.append(pill(id)); return n; }); const box = stack(...boxes); play(box, fixturePlayer({ trackId: 'world', state: 'playing', position: 9 })); return box; },
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const button of canvasElement.querySelectorAll('.fw-listen-button')) {
      await expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
      const time = button.querySelector('.moment-time');
      await expect(time.getBoundingClientRect().right).toBeLessThanOrEqual(button.getBoundingClientRect().right);
      await expect(time.offsetHeight).toBeLessThan(30);
    }
  },
};

const CARDS = { 'The Forest of Lost Colours': (x) => x.card('colours'), 'Mallow’s Missing Moon': (x) => x.card('moon'), 'Finch at the Fruit Market': (x) => x.card('market'), 'Travel pack': (x) => x.travelPack() };
export const ExperienceCard = {
  args: { experience: 'The Forest of Lost Colours', state: 'idle' },
  argTypes: { experience: { control: 'select', options: Object.keys(CARDS) }, state: { control: 'inline-radio', options: ['idle', 'playing', 'paused', 'ended'], description: 'Simulated' } },
  parameters: { world: 'paper', docs: { description: { story: '`FarawayUI.experienceCard()`, filled by `experiences.card(id)` from the real data. The footer is one action over the whole card and says what it takes; Details leads to the preparation. A travel pack leads on instead of playing.' } } },
  render: ({ experience, state }) => {
    const list = html(`<ul class="sb-grid-2" style="width:min(100%,560px)">${CARDS[experience](experiences())}</ul>`);
    const id = { 'The Forest of Lost Colours': 'colours', 'Mallow’s Missing Moon': 'moon', 'Finch at the Fruit Market': 'market' }[experience];
    play(list, fixturePlayer(id ? { trackId: id, state, position: 84 } : {}));
    list.addEventListener('click', (event) => event.target.closest('a') && event.preventDefault());
    return list;
  },
  play: async ({ canvasElement, args }) => {
    if (args.experience !== 'The Forest of Lost Colours' || args.state !== 'idle') return;
    const foot = canvasElement.querySelector('.moment-foot');
    await expect(foot).toHaveAccessibleName(/clear, safe space/);
    await userEvent.click(foot);
    await expect(canvasElement.querySelector('.app-card')).toHaveAttribute('data-state', 'playing');
    await expect(foot).toHaveAccessibleName('Pause The Forest of Lost Colours');
  },
};
export const CardsSideBySide = {
  parameters: { world: 'paper', controls: { disable: true } },
  render: () => { const x = experiences(['moon']); const list = html(`<ul class="app-grid" style="margin:0">${x.card('colours')}${x.card('moon')}${x.card('market')}${x.travelPack()}</ul>`); play(list, fixturePlayer({ trackId: 'moon', state: 'paused', position: 141 })); return list; },
};
export const CardWithLongText = {
  parameters: { world: 'paper', controls: { disable: true }, docs: { description: { story: 'A long title and line wrap; the footer stays at the bottom. The words here are a layout test, not content.' } } },
  render: () => html(`<ul class="sb-grid-2" style="width:min(100%,360px)">${ui.experienceCard({ kind: 'listen', art: { src: 'assets/studio-forest.webp', width: 1280, height: 714 }, type: { icon: ui.icon.listen, label: 'Quiet listening with a rather long kind of experience' }, title: 'A deliberately long working title that needs three lines on a phone', copy: 'A line that goes on longer than the two sentences a card should have, to show that nothing is cut off and the footer stays where it is.', action: { label: 'Listen', play: { trackId: 'moon', time: '6 min', involve: 'Stay nearby the whole time' } }, details: { href: '#' } })}</ul>`),
};
export const MoonStoryOnItsSide = {
  parameters: { world: 'paper', controls: { disable: true }, docs: { description: { story: 'The same card in Our World, beside its words. It says what it is: a preschool sample, not one of the six chapters.' } } },
  render: () => { const list = html(`<ul class="wp-story" style="margin:0">${experiences().moonSample('#world/moon')}</ul>`); play(list, fixturePlayer()); return list; },
};
export const ActionFooter = {
  parameters: { world: 'paper', controls: { disable: true }, docs: { description: { story: '`FarawayUI.actionFoot()`. One button or link with a word, what it takes and, when it leads somewhere, an arrow.' } } },
  render: () => {
    const foot = (o) => `<div class="moment app-card" data-state="idle" style="display:block;height:auto;box-shadow:none;background:none;width:320px"><div class="app-foot">${ui.actionFoot(o)}</div></div>`;
    const box = stack(specimen('plays', foot({ label: 'Listen', play: { trackId: 'moon', time: '6 min', involve: 'Stay nearby', note: 'A grown-up stays nearby.' } })), specimen('leads on', foot({ label: 'Explore the pack', href: '#train', meta: 'Prepare before travelling' })));
    play(box, fixturePlayer());
    return box;
  },
};
export const MomentDoorway = {
  parameters: { world: 'paper', controls: { disable: true }, docs: { description: { story: 'The landing page’s “little moments”: a situation, then one action. Markup from index.html.' } } },
  render: () => { const list = fragment('#ready .moment-list'); play(list, fixturePlayer()); return list; },
};
export const PortalNavigationItem = {
  parameters: { world: 'paper', controls: { disable: true }, docs: { description: { story: 'One of the menu’s five answers: doorway, title with its arrow, one line. Hover or focus lifts the doorway and draws the sun line.' } } },
  render: () => { const ways = fragment('.ways'); [...ways.children].slice(1).forEach((way) => way.remove()); ways.style.cssText = 'grid-template-columns:minmax(0,1fr)'; const box = html('<div class="menu-panel open" style="position:relative;inset:auto;width:min(100%,260px);overflow:visible"></div>'); box.append(ways); return box; },
};
export const CharacterIntroduction = {
  parameters: { world: 'paper', controls: { disable: true }, docs: { description: { story: 'Finch and Mallow step out of a doorway in their own colour. One line each and a hello cut from their approved recordings. No traits are invented here.' } } },
  render: () => { const cast = fragment('.wp-cast'); cast.style.margin = '0'; const box = html('<div class="wp" style="padding:0"></div>'); box.append(cast); play(box, fixturePlayer()); return box; },
};
export const ChapterDoorway = {
  parameters: { world: 'paper', controls: { disable: true }, docs: { description: { story: '`FarawayUI.chapterDoorway()`. An authored draft to read, not a released experience: the page says so before the trail (Status and review) and again in the open chapter.' } } },
  render: () => {
    const x = experiences();
    return html(`<div class="wp" style="padding:0"><ol class="wp-trail-list">${window.FARAWAY.world.chapters.slice(0, 3).map((c) => ui.chapterDoorway({ id: c.id, number: c.number, title: c.title, teaser: x.chapterTeasers[c.id] })).join('')}</ol></div>`);
  },
};
export const PhysicalOutputCard = {
  parameters: { world: 'paper', controls: { disable: true }, docs: { description: { story: 'Something to print and use away from the screen: a photograph of the real thing, what is inside, what to do before. Markup from index.html.' } } },
  render: () => { const slide = fragment('.beyond-slide'); slide.classList.add('is-current'); slide.removeAttribute('inert'); slide.removeAttribute('aria-hidden'); const box = html('<div class="beyond" style="margin:0;padding:24px;background:#efe4d1"></div>'); box.append(slide); return box; },
};
export const AskFarawayPanel = {
  parameters: { world: 'paper', controls: { disable: true }, docs: { description: { story: 'The conversational entry on an application page. It opens the one shared conversation.' } } },
  render: () => fragment('#route-today .app-ask'),
};
