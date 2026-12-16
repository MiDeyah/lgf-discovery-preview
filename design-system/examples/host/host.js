// A stand-in for a host application, small enough to read in one go: its own router (history, no
// hash), its own single player, its own data and storage. Everything here is invented for the example;
// the recordings are two test tones made in memory.
import { mountFaraway } from './faraway.js';

const $ = (s) => document.querySelector(s);
const listeners = () => { const all = new Set(); return { on: (fn) => { all.add(fn); return () => all.delete(fn); }, tell: () => all.forEach((fn) => fn()), get size() { return all.size; } }; };

// ---- Router
const routes = listeners();
const router = {
  current: () => new URLSearchParams(location.search).get('adventure'),
  href: (id) => `?adventure=${encodeURIComponent(id)}`,
  show(id) { history.pushState({ inside: true }, '', router.href(id)); routes.tell(); },
  // Back when we came from the list; a deep link has no list behind it, so it is replaced.
  leave() { if (history.state?.inside) history.back(); else { history.replaceState(null, '', location.pathname); routes.tell(); } },
  onChange: routes.on,
};
addEventListener('popstate', routes.tell);

// ---- The one player
function tone(seconds, hertz) {
  const rate = 8000, n = seconds * rate, b = new DataView(new ArrayBuffer(44 + n));
  const text = (at, s) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); b.setUint32(4, 36 + n, true); text(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, rate, true); b.setUint32(28, rate, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); text(36, 'data'); b.setUint32(40, n, true);
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128 + 12 * Math.sin(i / rate * hertz * 2 * Math.PI));
  return URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }));
}
const tracks = { paper: { seconds: 40, src: tone(40, 220) }, shadows: { seconds: 30, src: tone(30, 294) } };
const audio = new Audio();
const plays = listeners();
let track = null, trouble = '';
const start = (id, at = 0) => { if (track !== id) { track = id; audio.src = tracks[id].src; } trouble = ''; audio.currentTime = at; audio.play().catch((e) => { if (e.name === 'AbortError') return; trouble = e.name === 'NotAllowedError' ? 'blocked' : 'error'; plays.tell(); }); };
const player = {
  read(id) {
    const duration = tracks[id]?.seconds ?? 0;
    if (track !== id) return { state: 'idle', position: 0, duration };
    const state = trouble || (audio.ended ? 'ended' : audio.paused ? 'paused' : audio.readyState < 3 ? 'loading' : 'playing');
    return { state, position: audio.currentTime, duration, message: { blocked: 'Press play to try again.', error: 'Audio unavailable.' }[trouble] };
  },
  toggle(id) { const { state, position } = player.read(id); state === 'playing' || state === 'loading' ? audio.pause() : start(id, state === 'paused' ? position : 0); },
  seek(id, seconds) { if (track === id && audio.paused && !audio.ended) audio.currentTime = seconds; else start(id, seconds); }, // paused stays paused
  restart: (id) => start(id, 0),
  pause: () => audio.pause(),
  stop() { audio.pause(); track = null; plays.tell(); },
  onChange: plays.on,
};
for (const type of ['play', 'playing', 'pause', 'timeupdate', 'seeked', 'ended', 'waiting']) audio.addEventListener(type, plays.tell);

// ---- Data and storage, in the shapes the parts ask for
const { icon } = await import('../../../assets/ds/ui.js').then(() => window.FarawayUI);
// A picture every experience needs (the stage is built around it). Drawn here so nothing is borrowed.
const picture = (shape) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 714"><path fill="#f3e7cd" d="M0 0h1280v714H0z"/><path fill="#173fb6" d="M0 500c220-70 420 60 640 0s420-60 640 0v214H0z"/>${shape}</svg>`)}`;
const adventure = (id, title, kind, label, copy, prepare, shape) => ({
  id, title, kind, description: copy,
  art: { src: picture(shape), width: 1280, height: 714 }, type: { icon: icon[kind], label },
  meta: [`${tracks[id].seconds} sec`, 'Example only'],
  before: { heading: 'Before you begin', text: [prepare] },
  actions: { primary: { kind: 'play', trackId: id, label: 'Play', time: `${tracks[id].seconds} sec`, meta: 'A test tone', note: 'An example recording.' }, download: null, restart: true },
  card: { copy, action: 'Play', time: `${tracks[id].seconds} sec`, involve: 'Join in', note: 'An example recording.' },
});
const catalogue = [
  adventure('paper', 'A paper boat for the bath', 'together', 'Make together', 'Fold one boat each, then see how long they float.', 'You need two sheets of paper and a bath with a grown-up beside it.', '<path fill="#fffcf5" d="m390 400 250-230 250 230h130L900 540H380L260 400z"/>'),
  adventure('shadows', 'Shadows on the wall', 'listen', 'Quiet listening', 'Turn the lamp to the wall and let your hands tell the story.', 'You need a lamp and a wall with room on it.', '<circle cx="640" cy="300" r="150" fill="#f7c43b"/>'),
];
// An idea without a recording: nothing to play, and it says so.
catalogue.push({
  id: 'letter', title: 'A letter to the moon', kind: 'language', description: 'Write to the moon and decide where it should be read.',
  art: { src: picture('<path fill="#fffcf5" d="M400 230h480v260H400z"/><path fill="none" stroke="#173fb6" stroke-width="10" d="m400 230 240 150 240-150"/>'), width: 1280, height: 714 }, type: { icon: icon.language, label: 'An idea' },
  meta: ['Example only'], notice: { label: 'Only an idea so far', text: 'There is no recording and nobody has tried it yet.' },
  before: { heading: 'Before you begin', text: ['You need paper and a pencil.'] }, actions: { primary: null },
  card: { copy: 'Write to the moon and decide where it should be read.', action: 'See the idea', involve: 'No recording yet' },
});
const kept = new Set();
const favourites = { has: (id) => kept.has(id), toggle: (id) => { kept.has(id) ? kept.delete(id) : kept.add(id); return kept.has(id); } };

// ---- A scripted assistant: it answers at once and says what it is
const assistant = {
  examples: [{ label: 'Something for a rainy evening', prompt: 'Something for a rainy evening' }],
  respond: (question) => ({ question, answer: 'Shadows on the wall could fit this evening.', sub: 'A scripted answer, written for this example.', actions: [{ label: 'Play it', primary: true, play: 'shadows' }] }),
  act: (action) => (action.play ? { play: action.play } : null),
  interrupt() {}, forget() {},
};

// ---- Mount and unmount, as a framework would
let unmount = null;
async function mount() { unmount ??= await mountFaraway({ root: $('#faraway'), catalogue, player, router, favourites, assistant, orb: $('#orb .orb-art') }); $('#ask').disabled = false; }
function leave() { unmount?.(); unmount = null; $('#ask').disabled = true; }
$('#toggle').addEventListener('click', async () => { unmount ? leave() : await mount(); $('#toggle').textContent = unmount ? 'Unmount' : 'Mount'; });
$('#ask').addEventListener('click', (event) => unmount?.conversation.open({ opener: event.currentTarget }));
await mount();
window.example = { mount, leave, player, router, audio, catalogue, get parts() { return unmount; }, get listeners() { return { routes: routes.size, plays: plays.size }; } }; // for tests/product/host-example.mjs
