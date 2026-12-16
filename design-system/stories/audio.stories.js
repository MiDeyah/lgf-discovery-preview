import { expect, userEvent, waitFor } from 'storybook/test';
import { fixturePlayer, fragment, html, mountDetail, onCleanUp, ownFrame, product, row, specimen, stack } from '../lib/harness.js';

export default { title: 'Audio & Voice' };

/* ---------- The persistent player ---------- */
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const BAR = {
  'A story plays': { title: 'Mallow’s Missing Moon', at: 84, of: 345, playing: true, open: true },
  'A story is paused': { title: 'Mallow’s Missing Moon', at: 84, of: 345, open: true },
  Finished: { title: 'Mallow’s Missing Moon', at: 345, of: 345, open: true, note: ' · Finished' },
  'The tour follows along': { title: 'A world of play', at: 56, of: 92, playing: true, time: '5 of 7 · 0:56 / 1:32', follow: true },
  'A hello, the tour waits': { title: 'A hello from Finch', at: 4, of: 13, playing: true, tour: true },
  'Audio unavailable': { title: 'The Forest of Lost Colours', at: 0, of: 338, time: 'Audio unavailable in this copy.', open: true },
  'A conversation waits beside it': { title: 'Mallow’s Missing Moon', at: 84, of: 345, playing: true, open: true, dock: true },
  'Only a conversation waits': { dock: true, none: true },
};
export const PersistentPlayer = {
  args: { state: 'A story plays' },
  argTypes: { state: { control: 'select', options: Object.keys(BAR), description: 'Simulated: set on the production markup' } },
  parameters: { world: 'paper', ...ownFrame(260), docs: { ...ownFrame(260).docs, description: { story: 'Production markup (index.html) and CSS with a fixture state; app.js drives it in the product. One player for the whole site, and the place where a minimised conversation waits. The real thing with real sound: “Real player and coordination”.' } } },
  render: ({ state }) => {
    const s = BAR[state];
    const bar = fragment('#playbar');
    const $ = (selector) => bar.querySelector(selector);
    $('.layer-inner').hidden = Boolean(s.none);
    $('#bar-convo').hidden = !s.dock;
    $('#bar-ask').hidden = Boolean(s.dock);
    if (!s.none) {
      $('#bar-title').textContent = s.title;
      $('#bar-toggle').dataset.state = s.playing ? 'playing' : 'paused';
      $('#bar-toggle').setAttribute('aria-label', s.playing ? 'Pause audio' : s.note ? 'Replay audio' : 'Play audio');
      $('#bar-time').textContent = s.time ?? `${clock(s.at)} / ${clock(s.of)}${s.note ?? ''}`;
      $('#bar-seek').value = String(Math.round((s.at / s.of) * 1000));
      $('#bar-seek').style.setProperty('--p', `${(s.at / s.of) * 100}%`);
      $('#bar-seek').setAttribute('aria-valuetext', `${clock(s.at)} of ${clock(s.of)}`);
      $('#bar-open').hidden = !s.open;
      $('#bar-open-title').hidden = !s.open;
      $('#bar-open-title').firstElementChild.textContent = s.title;
      $('#bar-tour-resume').hidden = !s.tour;
      $('#bar-follow').hidden = !s.follow;
      $('#bar-follow').setAttribute('aria-pressed', String(Boolean(s.follow)));
      if (s.follow) $('#bar-ticks').innerHTML = window.FARAWAY_TOUR.chapters.slice(1).map((c) => `<i style="--at:${c.start / window.FARAWAY_TOUR.duration}"></i>`).join('');
      $('#bar-ticks').hidden = !s.follow;
    }
    const box = html('<div style="min-height:200px"></div>');
    box.append(bar);
    return box;
  },
};
export const RealPlayerAndCoordination = {
  parameters: { world: 'paper', flush: true, controls: { disable: true }, ...ownFrame(820), docs: { ...ownFrame(820).docs, description: { story: 'Integration, real audio, nothing plays until you press it. Try: Meet Faraway, then a little moment (the tour waits, “Resume tour”), then Ask Faraway (the sound pauses), then minimise. One source plays at a time.' } } },
  render: () => product('#home', { height: 820 }),
};
export const NarratedDiscovery = {
  parameters: { world: 'paper', flush: true, controls: { disable: true }, ...ownFrame(820), docs: { ...ownFrame(820).docs, description: { story: 'Integration: the real page. Press Meet Faraway. Seven chapters from `assets/tour-manifest.js`; the page follows until you scroll; Follow along brings it back. Nothing starts by itself.' } } },
  render: () => product('#home', { height: 820 }),
};

/* ---------- The orb ---------- */
const orbArt = () => fragment('#how-it-works .orb-art');
function orb({ width = '220px', state = 'ready', level = 0 } = {}) {
  const box = html(`<div aria-hidden="true" style="width:${width};aspect-ratio:1"></div>`);
  box.append(orbArt());
  const control = window.createFarawayOrb(box);
  control.setState(state);
  control.setLevel(level);
  return { box, control };
}
const STATES = ['ready', 'listening', 'thinking', 'speaking', 'paused'];
export const ConversationalOrb = {
  args: { state: 'ready', level: 0 },
  argTypes: {
    state: { control: 'inline-radio', options: STATES, description: 'SIMULATED. The public preview is always “ready”.' },
    level: { control: { type: 'range', min: 0, max: 1, step: 0.01 }, description: 'SIMULATED input or output level; only listening and speaking use it' },
  },
  parameters: { world: 'conversation', docs: { description: { story: '`createFarawayOrb(box)` (ds/orb.js), the same module and artwork the conversation uses. States and levels here are simulated: the preview has no microphone, no processing and no speech. Contract: docs/conversational-orb.md.' } } },
  render: ({ state, level }) => { const { box } = orb({ state, level }); return stack(html('<p class="sb-note"><strong>Simulated.</strong> The product only ever shows “ready”.</p>'), box); },
};
export const OrbStates = {
  parameters: { world: 'conversation', controls: { disable: true }, docs: { description: { story: 'All five, levels simulated at 0.5.' } } },
  render: () => row(...STATES.map((state) => { const { box } = orb({ width: '150px', state, level: 0.5 }); box.dataset.name = state; return specimen(`${state} · simulated`, box); })),
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector('[data-name=speaking]');
    const control = window.createFarawayOrb(box);
    await expect(control.state).toBe('ready');
    control.setState('speaking');
    await expect([NaN, Infinity, '0.5', 7, -3, 0.25].map((v) => control.setLevel(v))).toEqual([0, 0, 0, 1, 0, 0.25]);
    control.setState('thinking');
    await expect(control.level).toBe(0);
    await expect(control.setState('dancing')).toBe('ready');
    control.setState('speaking'); control.setLevel(0.5);
  },
};
export const OrbSizes = {
  parameters: { world: 'conversation', controls: { disable: true }, docs: { description: { story: 'Landing, conversation, panel, result and workspace, and the still flower in the dock. Off screen, behind a layer or in a background tab the ambient motion rests; with reduced motion there is none.' } } },
  render: () => row(...[['landing, up to 340px', '300px'], ['conversation, up to 248px', '220px'], ['panel, 72 to 104px', '96px'], ['result and workspace, 64 to 88px', '80px']].map(([name, width]) => specimen(name, orb({ width }).box)), specimen('dock, still', fragment('#bar-convo-orb'))),
};

/* ---------- The conversation ---------- */
function conversation() {
  // The scripted assistant reads its prepared examples from the Create page's markup.
  const create = fragment('#route-create');
  create.style.display = 'none';
  document.body.append(create);
  const assistant = window.mountFarawayAssistant({ play() {}, pause() {} });
  const room = window.createFarawayConversation({ assistant, orb: orbArt(), homeFallback: () => null, onNavigate() {} });
  onCleanUp(() => { room.destroy(); create.remove(); });
  return room;
}
const pick = async (room, ...labels) => {
  for (const label of labels) {
    const button = await waitFor(() => { const b = [...room.element.querySelectorAll('.convo-options button, .convo-session button')].find((x) => x.getClientRects().length && label.test(x.textContent)); if (!b) throw new Error(`no ${label}`); return b; });
    await userEvent.click(button);
  }
};
const convo = (description, labels = []) => ({
  parameters: { world: 'paper', controls: { disable: true }, ...ownFrame(760), docs: { ...ownFrame(760).docs, description: { story: description } } },
  render: () => {
    const room = conversation();
    const box = html('<div style="min-height:300px"><button class="btn" type="button">Open the conversation</button></div>');
    box.querySelector('button').addEventListener('click', (event) => room.open({ opener: event.currentTarget, origin: event.currentTarget }));
    box.room = room;
    queueMicrotask(() => room.open({ opener: box.querySelector('button') }));
    return box;
  },
  play: async ({ canvasElement }) => {
    const { room } = [...canvasElement.querySelectorAll('div')].find((d) => d.room) ?? {};
    await waitFor(() => expect(room.state).toBe('open'));
    await expect(room.element).toHaveAccessibleName('Conversation with Faraway');
    await expect(room.element).toHaveTextContent(/Scripted preview/);
    await pick(room, ...labels);
    await expect(room.orbState).toBe('ready');
  },
});
export const Conversation = convo('The production module with the product’s scripted assistant. It says what it is: a scripted preview, no live voice, nothing typed leaves the page. Escape minimises.');
export const PersonalSession = convo('After “Train trip”: the orb steps back and the prepared cards lie on the cobalt as paper.', [/^Train trip$/]);
export const CreativeWorkspace = convo('After the birthday and pirate examples: a draft takes shape beside the conversation. Every part says what is not made yet; nothing is generated or saved.', [/^Birthday$/, /pirate/i, /Start our pirate/i]);

/* ---------- Experience playback ---------- */
const stage = (id) => ({
  args: { state: 'playing', position: 84 },
  argTypes: {
    state: { control: 'select', options: ['loading', 'playing', 'paused', 'ended', 'blocked', 'error'], description: 'Simulated: the fixture player’s state' },
    position: { control: { type: 'range', min: 0, max: 330 }, description: 'Simulated seconds' },
  },
  parameters: { world: 'paper', ...ownFrame(820) },
  render: ({ state, position }) => {
    const box = html('<div style="min-height:200px"><button class="btn" type="button">Open adventure</button></div>');
    const { open } = mountDetail({ id, mode: 'stage', player: fixturePlayer({ trackId: id, state, position }) });
    const button = box.querySelector('button');
    button.addEventListener('click', () => open(button));
    queueMicrotask(() => open(button));
    return box;
  },
});
export const PlaybackStagePlayTogether = {
  ...stage('colours'),
  parameters: { world: 'paper', ...ownFrame(820), docs: { ...ownFrame(820).docs, description: { story: 'The Forest of Lost Colours on the quiet stage (experience-detail.js, mode “stage”), production module and data over a fixture player. Start the adventure, put the device down: no visualiser, nothing next. Minimise keeps playing, Stop stops.' } } },
  play: async ({ args }) => {
    const panel = document.querySelector('#experience-detail .xd-panel');
    await waitFor(() => expect(panel.dataset.playback).toBe(args.state));
    if (args.state !== 'playing') return;
    const button = panel.querySelector('.xs-play');
    await expect(button).toHaveAccessibleName('Pause The Forest of Lost Colours');
    await userEvent.click(button);
    await expect(panel.dataset.playback).toBe('paused');
    await expect(panel.querySelector('.xs-stop')).toHaveAccessibleName('Stop playback');
    await userEvent.click(button);
  },
};
export const PlaybackStageQuietListening = { ...stage('moon'), args: { state: 'paused', position: 141 }, parameters: { world: 'paper', ...ownFrame(820), docs: { ...ownFrame(820).docs, description: { story: 'Mallow’s Missing Moon: the contrasting quiet variant. A grown-up stays nearby; the transcript is there, folded.' } } } };
export const PlaybackFinished = { ...stage('moon'), args: { state: 'ended', position: 345 } };
export const PlaybackUnavailable = { ...stage('colours'), args: { state: 'error', position: 0 } };
export const PlaybackBlocked = { ...stage('colours'), args: { state: 'blocked', position: 0 } };
