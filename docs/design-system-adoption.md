# Using the Faraway Design System in another application

For whoever brings Faraway's parts into a product with its own framework, router, data and player, and for their coding agents. It was written without access to such an application. Steps that depend on one are marked **proposed**: check them in your code.

What has been tried: the host in `design-system/examples/host/` (its own router and player, mount and unmount, 44 checks in `npm run test:product`), and the same adapter once inside React 19 in StrictMode, bundled by Vite, with a server render. Next.js was not tried.

## 1. Pin a version

A release is a Git tag, `design-system-v1.0.0`. The version in `design-system/release.json` says which release a checkout belongs to.

```bash
git clone https://github.com/MiDeyah/lgf-discovery-preview.git faraway-source
```
```bash
cd faraway-source && git checkout design-system-v1.0.0 && npm ci && npm run release:check
```

`release:check` prints the version and commit and says whether the checkout is the release. GitHub shows the same commit beside the tag.

Then copy what a host needs, unchanged, into your application:

```bash
npm run release:copy -- /path/to/your-app/vendor/faraway-design-system
```

You get about 1.5 MB: the files in the table below in their original folders, and `MANIFEST.json` with version, commit and a checksum for each file. No recordings, no page scripts, no illustrations but the orb, the logo and the emblem. Commit the folder. Its texts sometimes name pictures, tests or pages that stayed in the source; look those up there, at the same version. Anyone can check later that nobody edited it:

```bash
node vendor/faraway-design-system/design-system/tools/release.mjs verify
```

**Why a copy?** It needs no registry, no submodule and no shared repository, works with any framework, and an agent can read it. A package is the better way once two products use the system; that is a decision for the founders.

**First-time setup for agents.** Copy `design-system/adoption/agents-snippet.md` into your `AGENTS.md`, put your real paths in, add the import line to `CLAUDE.md` if you use Claude Code, and put `ui-change-checklist.md` into your pull request template. Until you do, agents in your repository know nothing of this.

**Updating.** Read `design-system/CHANGELOG.md` from your version to the new one. Remove the folder, copy the new version, run `verify`, follow the migration notes, run your checks, commit it as one change. To go back, revert that commit.

## 2. What to take, and how

| Files | Treat as | Notes |
| --- | --- | --- |
| `assets/ds/tokens.css`, `design-system/tokens.json` | **adopt** | Both worlds. Custom properties on `:root` with short names (`--ink`, `--line`). If yours collide, generate prefixed names from the JSON and keep the two levels |
| `assets/fonts/` | **adopt** | Fraunces and Inter, SIL Open Font License; keep the two licence files with them |
| `assets/ds/foundation.css` | **adopt** | Rules on bare elements the parts rely on, the content column `.wrap`, `[hidden]`, reduced motion |
| `assets/ds/components.css`, `assets/type-system.css` | **adopt** | Buttons, chips, text actions, icon buttons, discs, listen pill; the `.ts-*` styles |
| `assets/ds/layer.js`, `ui.js`, `moments.js`, `orb.js` | **adopt** | One global each; see section 4 |
| `assets/experience-detail.js` | **adapt** | Your model and hooks; detail, stage and the sheet |
| `assets/conversation.js` | **adapt** | Your assistant, within limits: section 5 |
| `assets/atlas-map.js` | **adapt** | Your games. It loads its map pictures from `assets/atlas/`, relative to the page; they are not in the copy |
| `assets/ready.css`, `app.css`, `conversation.css`, `atlas-map.css`, `atlas-page.css` | **adapt** | The styles of cards, detail, stage and conversation, together with page composition you do not need. Load them as they are; do not cut rules out |
| `assets/talk/`, logo, `assets/icons/` | **artwork** | For Faraway only |
| `assets/experiences.js` | **reference** | The preview's three experiences and their words. Shows how data becomes a card and a model |
| `design-system/stories/`, `docs/`, `index.html` | **reference** | What each part is for and how it behaves. `index.html` is there to be read: the markup of header, menu, player and pages, and of every story that uses `fragment('…')` |
| `app.js`, `data.js`, `media-catalog.js`, `assistant-demo.js`, `assistant-harness.js`, `motion.js`, `tour.js`, `base.css`, `media/` | **leave** | The preview's routes, storage, scripted answers, landing page and recordings |

Directly reusable: tokens, type, components, the four `ds/` modules, the card. Needs a thin adapter: detail, stage, conversation, map. Needs your own implementation after the pattern: header, menu, persistent player, filters, Settings, storage; they are part of the preview's page, and Storybook shows them there ("Page templates", "Interaction patterns"). A later product decision: live voice, generation, accounts, sync, durable projects.

## 3. Styles

`design-system/examples/host/faraway.css` is the tested list, in the order the product uses. It puts the sheets into a cascade layer:

```css
@layer reset, faraway;
@import url("../vendor/faraway-design-system/assets/fonts/fonts.css");
@import url("../vendor/faraway-design-system/assets/ds/tokens.css") layer(faraway);
/* …the rest, see the example */
```

- **Your unlayered styles win** over the design system, whatever their specificity. That is useful for placing a part, and a trap for resets: an unlayered `button { background: none }` blanks our buttons. Put your reset into a layer named before `faraway`. (**Proposed** for Tailwind: its `base` layer before `faraway`, its `utilities` after it.)
- The sheets style `body`, `h1` to `h4`, `p` and `button`. In a product that has older screens, load them only where the new ones are, for example in that route's layout.
- Set `data-world` on a surface. Without it the page is Paper World.

## 4. The adapter

Copy `design-system/examples/host/faraway.js` into your application, for example as `src/faraway/faraway.js`, and correct its import paths. It is yours to change. About 100 lines connect the production parts with six things you own:

| You give | Shape | Used for |
| --- | --- | --- |
| `root` | an empty element | the cards |
| `catalogue` | the detail's model per experience (header of `experience-detail.js`) plus `card` words | cards, detail |
| `player` | `read(id)` → `{state, position, duration, message}`, `toggle`, `seek`, `restart`, `stop`, `pause`, `onChange(fn)` → off | every play control |
| `router` | `current()`, `href(id)`, `show(id)`, `leave()`, `onChange(fn)` → off | what is open |
| `favourites` | optional: `has(id)`, `toggle(id)` | the heart; storage is yours |
| `assistant`, `orb` | optional | the conversation |

It returns `unmount()`.

**Loading.** The modules are classic scripts that set one global each and read `window` when they load. So: in the browser only, once, in this order: `layer`, `ui`, `moments`, `orb`, `experience-detail`, `conversation`. `loadFaraway()` does this with `import()`. Never import them in server code. If your catalogue uses `FarawayUI.icon`, await `loadFaraway()` before you build it.

**Player.** `createFarawayMoments` takes `describe(id)` → `{available, name, duration}`, `read(id)` → `{state, position, duration}` with `idle | playing | paused | ended`, and `toggle(id, button)`. Call `register(buttons)` after drawing and `sync()` after every change, time updates included. The detail reads `playhead(model)` → `{active, state, position, duration, error}`, where state also knows `loading`, `blocked` and `error`. Report a blocked or missing recording; the stage has words for both. Cards and pills have none: they offer Play again.

**A persistent player is yours to build.** After Minimise the sound goes on, so something on the page must show the name, pause, *stop* and lead back to the stage (`detail.open(model, {mode: 'stage'})`). In the preview that is the bar at the bottom. The example has none, which is fine for a test and not for a product.

**Layers.** An open layer makes every other child of `<body>` inert. Its element must therefore be a direct child of `<body>`, beside your application's root, never inside it. The adapter does that. Show your own dialogs only while no Faraway layer is open.

**Router.** Opening a detail is a navigation: `show(id)` changes your route, your router tells the adapter, the adapter opens the layer. Back then closes it. The preview's `#today/moon` addresses stay in the preview. The conversation listens for `hashchange` only; with another router call `minimise()` when the route changes, as the adapter does.

**Leaving.** `unmount()` closes the layer without animation, gives the page back, removes layer, conversation and listeners. What plays goes on: the player is yours.

**Text.** The renderers escape the values they are given, except inner SVG for icons. Never pass user input as an icon.

**Pictures.** 1280 × 714, the subject in the middle. A card and a detail can do with an icon (`art: {icon}`); the stage then begins with the title.

**No recording?** Give the model a link or no primary action at all. The card then leads to the detail. Never show Play for something that cannot play.

**Draft and review states.** On a card they stand at the action, where the preview's Atlas has them: `meta` and `name` of a link, `involve` and `note` of a play action; further facts go into `facts`. In the detail use `notice`. The stage does not show `notice`: repeat the state in `actions.primary.note`.

**Small print of the renderers.** `before.text` is a list of paragraphs, not of things to fetch. The length on a disc comes from `describe().duration` (under 90 seconds in seconds, then in minutes), not from the `time` you pass, so pass the same. Saving says "saved on this browser. Find it in My Faraway.": leave `favourites` out if that is not true in your product.

### In React

Tried as described above, not in your application:

```jsx
'use client';
import { useEffect, useRef } from 'react';
import { mountFaraway } from './faraway.js';

// Pass objects that keep their identity (module scope, a store, useMemo). A new one mounts again.
export function Adventures({ catalogue, player, router, favourites }) {
  const root = useRef(null);
  useEffect(() => {
    const gone = new AbortController();
    let unmount = () => {};
    mountFaraway({ root: root.current, catalogue, player, router, favourites, signal: gone.signal })
      .then((off) => { gone.signal.aborted ? off() : (unmount = off); });
    return () => { gone.abort(); unmount(); };
  }, [catalogue, player, router, favourites]);
  return <div ref={root} />;
}
```

React renders nothing inside the `div`. The server sends it empty, so say something useful around it (heading, loading text). Do not name this file `Faraway.jsx` beside `faraway.js`: on macOS the two can be taken for one. For Next.js (**proposed**): import the CSS in the route's layout, wrap `useRouter` and `usePathname` in the `router` object, keep the player in a provider above the routes.

**If you rebuild a part in your framework** instead, keep its class names, accessible names, states and tokens, and compare it with its story. From then on it is your copy: fixes made here do not reach it by themselves. Write down which version it follows.

## 5. The conversation's limits today

- `assistant.respond(text)` must return the reply at once. There is no waiting, no error and no cancelling in the module, because the preview's answers are scripted.
- "Scripted preview, no live voice" and "Prepared examples only. Nothing you type leaves this page." are fixed words in it. They are untrue the moment you send text to a server.

So a live assistant is not an adapter job. It needs a version of the module with a waiting state, failures, cancelling and its own disclosure, and a founders' decision on voice, consent and data. Until then use it with scripted answers or leave it out.

## 6. An order that works

Each step is useful alone, is one change, and is undone by reverting it.

| Step | Do | Check |
| --- | --- | --- |
| 1 | Pin the copy, load fonts, tokens, foundation and type on one new route | Headings in Fraunces, `--action` is `#173fb6`; older routes look the same as before |
| 2 | Chips, text actions, buttons, a listen pill | Tab through them; 44 px; the pill plays through your player |
| 3 | Experience Cards with real data | Play, pause, another card: one sound; 320 px without sideways scrolling |
| 4 | Detail and stage | Link, Back, Escape, reload on the detail's address; focus returns; Minimise plays on, Stop stops; leave the route while it is open |
| 5 | Conversation and map, if wanted | Section 5 first; minimise on navigation; no microphone request |

At each step run your own tests, use `ui-change-checklist.md`, and look at the real thing on a phone.

## 7. Not proven

Your framework's server rendering and caching, your content security policy (fonts and inline styles on elements), other dialog libraries on the same page, sound with a locked screen or in the background, Safari and Android on real devices, screen readers. Artwork and recordings beyond this copy need their own release.
