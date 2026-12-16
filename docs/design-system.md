# Faraway Design System

The shared language of Faraway's screens: tokens, parts, patterns and the rules around them. It was drawn from the Discovery Preview as it stands (baseline `df32f6a`, 16 December 2026) and from nothing else. The product and Storybook load the same files. Storybook is where you look at the system and try it; the system itself is in `assets/ds/`.

Version and contents: [release.json](../design-system/release.json), [changelog](../design-system/CHANGELOG.md). How it came about: [design-system-consolidation.md](design-system-consolidation.md). Rules for coding agents: [AGENTS.md](../AGENTS.md).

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
| `assets/ds/foundation.css` | rules on bare elements, the content column `.wrap`, `[hidden]`, reduced motion | second |
| `assets/base.css` | parts of the older pages (was the `<style>` in `index.html`) | third |
| `assets/ds/components.css` | `.fw-chip`, `.fw-text-action`, `.fw-icon-button`, `.btn`, `.fw-cta`, the action disc, `.fw-listen` | fourth |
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

### A new screen, from start to end

The example is the story *Page templates / A new screen*. It uses two experiences that exist and is not a page of the product.

1. **Job and world.** A parent has fifteen quiet minutes and wants something ready. Finding and playing: Paper World, the default, so no `data-world`.
2. **Parts.** *Choosing a pattern* says: a story or game to play is an Experience Card, then the detail, then the stage. An application page is `.app-route` (it gives the eyebrow its doorway), its heading `.app-intro`, the grid `.app-grid`. Cards are `h3`, so the list gets an `h2`; `experienceCard({level})` changes that. Nothing new is needed.
3. **Compose.**
```html
<main class="app-route">
  <section class="wrap app-intro">
    <p class="eyebrow ts-label">Example</p>
    <h1>A quiet <em>quarter of an hour.</em></h1>
    <p class="ts-lede">Two things to do side by side, without much to prepare.</p>
  </section>
  <section class="wrap app-discover" aria-labelledby="ready-now">
    <h2 class="ts-h3" id="ready-now">Ready now</h2>
    <ul class="app-grid" id="list"></ul>
  </section>
</main>
```
4. **Bind the data.** The cards come from the real catalogue, so length, the grown-up's part and the safety note are right.
```js
const experiences = createFarawayExperiences({data: FARAWAY, media: FARAWAY_MEDIA, isSaved});
list.innerHTML = ['moon', 'market'].map(id => experiences.card(id)).join('');
```
5. **Keep ownership.** The controls mirror the one player and own nothing.
```js
const moments = createFarawayMoments({describe, read, toggle}); // the product has one already
moments.register(list.querySelectorAll('[data-moment]'));       // after drawing
moments.sync();                                                  // after every change of the player
```
6. **Look and try.** 320, 390, 768 and 1440 px; Tab from the first link to the last; reduced motion; the second card takes the sound from the first.
7. **Story and checks.** The story draws the same markup with the same calls, and its `play` function presses both cards. Then `npm run build-storybook`, `npm run test:storybook`, `npm run test:product`.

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

`npm run test:product` drives the product itself, suite by suite, and an example host around the same parts. What each suite covers, how to run one, and what no machine here can check: [tests/README.md](../tests/README.md).

## Versions and governance

**What counts.** The production files (`assets/ds/`, the modules and sheets named in `design-system/release.json`) are the system. `tokens.json` is generated from them, Storybook shows them, the documents explain them. If two disagree, the production file is right and the other is a bug. No earlier design system has a say.

**Releases.** The version stands once, in `design-system/release.json`, with the tag's name and the list of files that belong to it. The release itself is the Git tag `design-system-vX.Y.Z`; a tag is never moved. `package.json` has no version on purpose: it only holds tools.

| Change | Version | For example |
| --- | --- | --- |
| A fix nobody has to react to | patch, 1.0.1 | a focus ring that was cut off |
| Something new beside what exists | minor, 1.1.0 | a new part, a new optional field, a new token |
| Something a host must change for | major, 2.0.0 | a token, class, field or callback renamed or removed; a state that means something else |

A major version needs a migration recipe in the [changelog](../design-system/CHANGELOG.md): old, new, how to find every use. Where possible, announce the end one minor version earlier and keep the old name working until then.

**Where does a need go?**

| You need | Do |
| --- | --- |
| what a part already does | reuse it |
| the same part, a little different, for a reason that will come up again | a variant (`--modifier`, an optional field) in the shared part |
| the same new thing in a second place | a new shared part |
| one composition on one page | keep it in that page's sheet. Not everything has to be shared |

A fault in a part is repaired in the part, once, not on the page where it was seen. A shared change is complete with production code, story, documentation, tests and a line in the changelog.

**Who looks at it (a proposal, not yet agreed between the founders).** Both founders look at changes to the brand, to an interaction pattern or to an experience principle. Everything else goes through the checks and an ordinary code review.

**Decisions.** A deliberate exception gets two or three sentences where the next person will look: the module's header, the sheet, or "Exceptions kept on purpose" in the [consolidation report](design-system-consolidation.md). What, why, until when. The open questions listed there are questions, not permission to redesign.

### Make a release

1. Raise `version` and `tag` in `design-system/release.json`, write the changelog entry, commit.
2. Run `npm ci`, the checks above and `npm run release:check` in a fresh clone. It prints the tag command when everything is ready.
3. With the owner's yes: tag, push the branch and the tag, publish Storybook.

### Publish Storybook

Storybook is online at https://mideyah.github.io/faraway-storybook/, from a repository of its own (`MiDeyah/faraway-storybook`) that holds only the generated build. This keeps it away from the product's address, routes and audio, which GitHub Pages serves from this repository. It was chosen over a `/storybook/` folder here, which would have put 78 MB of generated files into the product's history.

The address always shows **the build published last**. Its first page names version and commit, as does `faraway-release.json` beside it. A fixed version is the Git tag, built locally.

```bash
npm ci && npm run build-storybook && npm run test:storybook && npm run release:storybook
```

`release:storybook` refuses a build that does not belong to the committed state. Then replace everything in a clone of `faraway-storybook` with the content of `storybook-static/`, commit and push. This step publishes: it needs the owner's yes each time. Afterwards:

```bash
at=https://mideyah.github.io/faraway-storybook/ npm run test:storybook
```

The site is public. `noindex` asks search engines to stay away; it protects nothing. It carries the same pictures and recordings as the public preview, among them material whose approval is not on record ([developer-handover.md](developer-handover.md), "Artwork and recordings").

If it is offline: `npm run storybook`, or `npm run build-storybook && npm run serve-storybook` for the static build.

## In another application

[design-system-adoption.md](design-system-adoption.md): how to pin a version, what to take, the adapter with its tested example, the order, and the limits. For Vikas, start there.
