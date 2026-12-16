# Faraway design system

The shared language of Faraway's screens: tokens, parts, patterns and the rules around them. It was drawn from the Discovery Preview as it stands (baseline `df32f6a`, 16 December 2026) and from nothing else. The product and Storybook load the same files. Storybook is where you look at the system and try it; the system itself is in `assets/ds/`.

How it came about, what moved and what was tested: [design-system-consolidation.md](design-system-consolidation.md).

## Open it

```bash
npm ci
```
```bash
npm run storybook
```

Storybook is then on http://localhost:6006. Node 22.12 or newer, npm 10 or newer; versions are pinned in `package-lock.json`.

| Command | Does |
| --- | --- |
| `npm run build-storybook` | static build in `storybook-static/` (ignored by git) |
| `npm run serve-storybook` | serves that build on port 6007, with byte ranges for audio |
| `npm run test:storybook` | opens every story of the build in Chrome (see Testing) |
| `npm run tokens` / `npm run tokens:check` | writes or checks `design-system/tokens.json` |

The product needs none of this. It is still static files served from the repository root; `package.json`, `.storybook/` and `design-system/` are development only.

## Architecture

| File | Holds | Loaded |
| --- | --- | --- |
| `assets/ds/tokens.css` | every shared value, in two levels, for two worlds | first |
| `assets/base.css` | reset, `.wrap`, `.btn`, parts of the older pages (was the `<style>` in `index.html`) | second |
| `assets/ds/components.css` | `.fw-chip`, `.fw-text-action`, `.fw-icon-button`, `.fw-cta`, the action disc, `.fw-listen` | third |
| `assets/type-system.css` and the page sheets | type styles; composition of each page | after, in `index.html`'s order |
| `assets/ds/layer.js` | `FarawayLayer`: page lock, Tab trap, `cancelOwned`, `reduced` | before every module that opens a layer |
| `assets/ds/ui.js` | `FarawayUI`: markup of shared parts, icons, `esc` | |
| `assets/ds/moments.js` | `createFarawayMoments`: play controls mirroring one player | |
| `assets/ds/orb.js` | `createFarawayOrb`: five states and a level | |
| `assets/experiences.js` | `createFarawayExperiences`: copy, preparation and cards over the real data | |
| `assets/experience-detail.js`, `conversation.js`, `atlas-map.js`, `tour.js` | the larger patterns, each with its own lifecycle | |
| `app.js` | routes, the one audio element, storage: the product's orchestration | last |

Classic scripts that define one global each; no build, no framework, no runtime dependency. Page sheets come after the components, so a page may place or size a part at equal specificity. It should not redraw it.

## Tokens

`tokens.css` is the only place a shared value is declared. `design-system/tokens.json` is generated from it for other tools and for a future host; `npm run tokens:check` fails when the two differ.

**Primitives** say what a value is: `--ink`, `--blue`, `--step-h2`, `--radius-card`, `--ease-out`.
**Semantics** say what it is for, and change with the world: `--surface-page`, `--surface-card`, `--text`, `--text-muted`, `--action`, `--action-hover`, `--action-busy`, `--on-action`, `--border-hairline`, `--border-control`, `--focus-ring`, `--underline`, `--eyebrow-door` and a few surfaces.

New parts use semantics. A primitive is right only where a colour stays the same in both worlds.

| World | Set by | For |
| --- | --- | --- |
| Paper World | the default; `data-world="paper"` | discovery, preparation, collection, playback |
| Conversational World | `data-world="conversation"` | conversation, making something together |

In the product: `.talk-world`, `.closing`, both Ask panels and the conversation are `conversation`; experience cards and the workspace sheet lying on the cobalt are `paper` again. No dark mode and no third theme.

Not tokenised on purpose: shadows and radii used once, the map's blues, the ground under the photographs, per-section spacing. They are composition, not vocabulary.

**Fonts.** Fraunces Variable (display) and Inter Variable (text), self-hosted in `assets/fonts/` and loaded by `fonts.css`. Fallbacks are Georgia and the system sans. The shipped Fraunces subset has `opsz` and `wght` only.

## Parts

"Story" names the place in Storybook. All are in the product unless the status says otherwise.

| Part | Use it through | Variants and states | Rules |
| --- | --- | --- | --- |
| Choice pill | `.fw-chip` | `aria-pressed`, `--icon`, `--ink` (cannot be undone), `[hidden]` | 44px; native radios inside it for one answer of several |
| Text action | `.fw-text-action` | `--underline-rest` for a line at rest | the sun draws the line on hover |
| Icon button | `.fw-icon-button` | | always an accessible name |
| Conversational call to action | `.fw-cta` + `.fw-cta-disc` | | conversation only |
| Primary and secondary button | `.btn.primary`, `.btn` | disabled | one primary per view; `.btn` alone belongs to the older pages |
| Action disc | `FarawayUI.disc({go})` | rest, playing, onward; `--disc` | the state sits on the part around it |
| Listen pill | `FarawayUI.listenPill()` or `<div class="fw-listen" data-fw-listen="id" data-label data-note>` and `FarawayUI.mount()` | idle, playing, paused, ended, unavailable | short recordings only; the label wraps, the length does not |
| Action footer | `FarawayUI.actionFoot()` | plays / leads on | one button or link over the whole card |
| Experience Card | `experiences.card(id, page)`, `travelPack()`, `moonSample()`, or `FarawayUI.experienceCard({...})` | play or link, picture or icon, place, facts, on its side | says what it takes; Details beside it |
| Chapter doorway | `FarawayUI.chapterDoorway()` | open, focus | an authored draft: say so before the trail |
| Play controls | `createFarawayMoments({describe, read, toggle})` | | `register` after drawing, `sync` after every change |
| Experience Detail and stage | `createExperienceDetail({layer, hooks})` | `detail`, `stage` | [experience-playback.md](experience-playback.md) |
| Settings sheet | `createFarawaySheet({layer, onDismiss})` | swappable views | one layer, never two dialogs |
| Conversation | `createFarawayConversation({assistant, orb, …})` | talk, result, create; open, minimised, closed | `destroy()` for hosts that unmount |
| Orb | `createFarawayOrb(box)` | ready, listening, thinking, speaking, paused | [conversational-orb.md](conversational-orb.md); only *ready* is live |
| Atlas map | `FarawayAtlasMap.mount(root, {games, selected, art})` | own card body | only places we can support |
| Moment, portal entry, friend, physical card, FAQ, ask panel | markup in `index.html` | | stories cut them out of the page |

Each module's header comment is its reference: inputs, callbacks, what it owns.

### A new screen

```html
<section class="wrap app-intro">
  <p class="eyebrow ts-label">Today</p>
  <h1>What shall we <em>do today?</em></h1>
  <p class="ts-lede">Find something that fits your family's moment.</p>
</section>
<ul class="app-grid" id="list"></ul>
```
```js
const experiences = createFarawayExperiences({data: FARAWAY, media: FARAWAY_MEDIA, isSaved});
list.innerHTML = ['colours', 'moon'].map(id => experiences.card(id, 'today')).join('');
moments.register(list.querySelectorAll('[data-moment]'));
```

## Contracts not to break

1. **One audio source.** Everything that plays goes through the host's one player. A part reads state, it never holds audio.
2. **Preparation before Play.** A card names what it takes; the detail shows it in the open above its Play.
3. **Minimise keeps playing, Stop stops.** Escape and Back never stop. Nothing plays next, nothing plays on loading or navigating.
4. **One layer at a time.** A layer locks the page through `FarawayLayer.pageLock`, traps Tab, gives focus back to what opened it.
5. **Cancel only your own motion.** `FarawayLayer.cancelOwned(root)`, never every animation inside an element.
6. **The orb is honest.** Only a real voice layer may set anything but *ready*, and a level is a real one.
7. **Drafts stay drafts.** Review states are shown in words beside what they are about. An unknown state is shown as it is written.
8. **Routes, media ids, storage key (`lgf-v3-preview`) and export format** are public.

## Change it

1. Look for the part first. Share when a second page needs the same thing for the same reason.
2. A new shared value goes into `tokens.css`, with its purpose in a comment; run `npm run tokens`.
3. Shared CSS into `ds/components.css`, shared markup into `ds/ui.js`, behaviour into a module with an explicit owner.
4. Write the story from the production part: call its renderer, mount its module, or cut its markup with `fragment('…')` from `index.html`. Anything set by hand is labelled *simulated*.
5. Add a `play` test for behaviour. Run `npm run build-storybook`, then `npm run test:storybook`, then the product checks.

Stories live in `design-system/stories/`, guides in `design-system/docs/`, the helpers around them in `design-system/lib/harness.js`. `.sb-*` classes are story context only.

## Testing

`npm run test:storybook` serves the static build and opens each story at 1280 and 390px in a real Chrome (`CHROME=` to point at one, `only=` to filter, `at=http://localhost:6006/` for a running `npm run storybook`). It checks that the story renders and its interactions pass, that nothing is logged as an error, that no file is missing, that no sound starts and no microphone is asked for, that nothing leaves the computer, and that nothing is cut off sideways. Docs pages must render with their tables. Finally it walks through the heavy stories three times and expects no listener, layer or lock left behind.

The product's own checks are described in the consolidation report.

## For Vikas: taking this into another application

**Take as it is.** `tokens.css` (or `tokens.json`), the fonts, the artwork, the type styles, the accessible semantics and names, the contracts above, `layer.js`, `orb.js`. They know nothing about the preview.

**Take with your own data.** `ui.js`, `moments.js`, `experience-detail.js`, `conversation.js`, `atlas-map.js`. They take data and callbacks. `describe/read/toggle` and the detail's `playhead()` are the seams to your player; `assistant` is the seam to your conversation.

**Leave here.** `app.js` (hash routes, one page, localStorage), `assistant-demo.js` (the scripted examples), `motion.js` and `tour.js` as they are (tied to the landing page), `.btn` and the older pages.

**Where you will want an adapter.**

- *A component framework.* The renderers return HTML strings. Either wrap a module in one component that mounts and destroys it, or rebuild the markup with the same classes and names and keep the stories as the reference. Start with the pill and the card.
- *Names.* Tokens are short (`--ink`). If your app has its own, prefix them when you generate from `tokens.json`.
- *Global listeners.* The conversation listens for `hashchange` to step aside on navigation: replace it with your router's event and call `destroy()` on unmount.
- *Scoping.* `base.css` styles bare elements. Take `tokens.css` and `components.css`, and only the rules of `base.css` you need.

**Order that works.** Tokens and fonts, then the pill, chip and text action, then the card with your player behind `moments.js`, then the detail with its stage, and the conversation last. Each is useful on its own.

Not included and not implied: live voice, generation, accounts, sync, durable projects, media release. Sound with a locked screen or in the background must be checked on real phones in your host.
