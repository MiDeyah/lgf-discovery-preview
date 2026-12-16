// What the stories need around the production parts: real data, real markup, a fixture player, and a
// clean slate. Nothing here draws a component; a story that shows one calls the production renderer,
// mounts the production module or cuts the markup out of index.html.
import page from 'virtual:faraway-page'; // index.html, see .storybook/main.js

const { FarawayUI, FARAWAY, FARAWAY_MEDIA } = window;
let parsed = null;
const undo = [];

/** Run when the story goes (or before the next one starts). */
export const onCleanUp = (fn) => undo.push(fn);
export function cleanUp() {
  while (undo.length) undo.pop()();
  for (const flag of ['xd-locked', 'xd-stage', 'convo-locked', 'menu-locked']) document.documentElement.classList.remove(flag);
  for (const element of document.body.children) element.inert = false;
}

/** The real page's markup for one part, with the listen pills filled in as the page does. */
export function fragment(selector) {
  parsed ??= new DOMParser().parseFromString(page, 'text/html');
  const found = parsed.querySelector(selector);
  if (!found) throw new Error(`index.html has no ${selector}`);
  const copy = document.importNode(found, true);
  copy.hidden = false;
  FarawayUI.mount(copy);
  return copy;
}

/** The prepared experiences, exactly as the product builds them. */
export const experiences = (saved = []) => window.createFarawayExperiences({ data: FARAWAY, media: FARAWAY_MEDIA, isSaved: (id) => saved.includes(id) });

/** Recordings by id, with the two character hellos the page cuts from the stories (app.js greetings). */
export const recording = (id) => {
  const cut = { 'hello-finch': ['A hello from Finch', 13], 'hello-mallow': ['A hello from Mallow', 17] }[id];
  const track = FARAWAY_MEDIA.tracks[id];
  return cut ? { available: true, name: cut[0], duration: cut[1] } : { available: Boolean(track?.path), name: track?.title ?? '', duration: track?.duration ?? 0 };
};

/**
 * A SIMULATED player: no audio, no clock. It holds one track in one state so every state can be
 * looked at and tested; pressing the real controls moves it as the product's player would.
 * Real sound is in the route-level stories (the product page itself).
 */
export function fixturePlayer({ trackId = null, state = 'idle', position = 0 } = {}) {
  const now = { trackId: state === 'idle' ? null : trackId, state, position };
  const listeners = new Set();
  const set = (next) => { Object.assign(now, next); listeners.forEach((fn) => fn()); };
  return {
    now,
    set,
    onChange: (fn) => listeners.add(fn),
    read: (id) => {
      const { duration } = recording(id);
      if (now.trackId !== id) return { state: 'idle', position: 0, duration };
      return { state: now.state, position: now.state === 'ended' ? duration : now.position, duration };
    },
    toggle(id) {
      if (now.trackId !== id) return set({ trackId: id, state: 'playing', position: 0 });
      return set(now.state === 'playing' ? { state: 'paused' } : { state: 'playing', position: now.state === 'ended' ? 0 : now.position });
    },
    stop: () => set({ trackId: null, state: 'idle', position: 0 }),
  };
}

/** Registers every play control in root with the production module (ds/moments.js) over a fixture. */
export function play(root, player) {
  const moments = window.createFarawayMoments({ describe: recording, read: (id) => { const r = player.read(id); return { ...r, state: ['idle', 'playing', 'ended'].includes(r.state) ? r.state : 'paused' }; }, toggle: (id) => player.toggle(id) });
  player.onChange(moments.sync);
  // After the story is on the page: the module drops buttons that are not connected.
  queueMicrotask(() => moments.register(root.querySelectorAll('[data-moment]')));
  return moments;
}

/** An empty layer element, a child of <body> as in the product, gone with the story. */
export function layer(id, className) {
  const element = document.createElement('div');
  element.id = id;
  element.className = className;
  element.hidden = true;
  document.body.append(element);
  onCleanUp(() => element.remove());
  return element;
}

/**
 * The product itself, in a frame: the real page, modules, data and audio. Nothing plays until it is
 * pressed. `seed` is this story's own preferences; `press` opens a state through the real controls.
 */
export function product(hash, { width = '100%', height = 900, seed = null, press = [] } = {}) {
  const KEY = 'lgf-v3-preview';
  const keep = () => (seed ? localStorage.setItem(KEY, JSON.stringify(seed)) : localStorage.removeItem(KEY));
  keep();
  const box = document.createElement('div');
  box.className = 'sb-frame-box';
  const frame = document.createElement('iframe');
  frame.className = 'sb-frame';
  frame.title = `Faraway, the product page at ${hash}`;
  frame.style.width = typeof width === 'number' ? `${width}px` : width;
  frame.style.height = `${height}px`;
  frame.src = `product.html${hash}`;
  frame.addEventListener('load', async () => {
    for (const selector of press) {
      await new Promise((done) => setTimeout(done, 500));
      frame.contentDocument?.querySelector(selector)?.click();
    }
    frame.dataset.ready = '';
  });
  box.append(frame);
  onCleanUp(() => localStorage.removeItem(KEY));
  return box;
}

export const html = (markup) => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.childElementCount === 1 ? t.content.firstElementChild : Object.assign(document.createElement('div'), { innerHTML: markup }); };
export const specimen = (name, content) => { const s = document.createElement('div'); s.className = 'sb-specimen'; const box = document.createElement('div'); box.style.maxWidth = '100%'; box.append(typeof content === 'string' ? html(content) : content); s.append(html(`<span class="sb-name">${name}</span>`), box); return s; };
export const stack = (...items) => { const s = document.createElement('div'); s.className = 'sb-stack'; s.append(...items); return s; };
export const row = (...items) => { const s = document.createElement('div'); s.className = 'sb-row'; s.append(...items.map((i) => (typeof i === 'string' ? html(i) : i))); return s; };
/** The production detail (experience-detail.js) over a fixture player; saved lives only here. */
export function mountDetail({ id = 'colours', mode = 'detail', player = fixturePlayer(), saved = [], error = '' } = {}) {
  const favourites = new Set(saved);
  const x = experiences([...favourites]);
  let detail = null;
  const model = () => ({ ...x.model(id), actions: { ...x.model(id).actions, save: { saved: favourites.has(id) } } });
  detail = window.createExperienceDetail({
    layer: layer('experience-detail', 'xd'),
    hooks: {
      onRender: (container) => {
        play(container, player);
        container.querySelector('.xd-play[data-moment]')?.addEventListener('click', () => player.now.state === 'playing' && detail.setMode('stage'));
      },
      onClose: () => detail.close(),
      onToggle: (m) => player.toggle(m.trackId),
      onStop: () => { player.stop(); detail.close(); },
      onRestart: (m) => player.set({ trackId: m.trackId, state: 'playing', position: 0 }),
      onSeek: (m, seconds) => player.set({ trackId: m.trackId, position: seconds }),
      onSave: (m) => { favourites.has(m.id) ? favourites.delete(m.id) : favourites.add(m.id); return favourites.has(m.id); },
      playhead: (m) => { const r = player.read(m.trackId); return { ...r, active: !['idle', 'ended'].includes(r.state), error: r.state === 'error' ? 'Audio unavailable in this copy.' : r.state === 'blocked' ? 'Press play to try again.' : error }; },
    },
  });
  player.onChange(() => detail.sync());
  onCleanUp(() => detail.close({ restoreFocus: false, instant: true }));
  return { detail, player, open: (opener) => detail.open(model(), { mode, opener, origin: opener }) };
}

/** A full-screen part needs its own frame on a docs page. */
export const ownFrame = (height = 700) => ({ docs: { story: { inline: false, height: `${height}px` } } });
export { FarawayUI as ui };
