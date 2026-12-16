# Refinement 12 — design-system consolidation

What was moved into the new design system, what stayed, and what was tested. The system itself: [design-system.md](design-system.md).

## Revisions

| | |
|---|---|
| Start | `df32f6a` on `faraway/refinement-02`, working tree clean. 14.1 to 14.3 were already committed and pushed to the fork; GitHub Pages served `df32f6a`. `origin` stood at `0d2aaae`. |
| End | the same branch, **not committed and not pushed** |
| Design authority | the current preview only: its code, its rendered pages, the reports of 14.1 to 14.3. No earlier design system, brand file or founder document was read. |

## What changed in the product

Tracked product files: 394 lines added, 1,093 removed, plus nine new shared files. HTML, CSS and scripts together go from 227 to 234 kB compressed (data and the vendored GSAP included): the new modules and their reference comments cost about 7 kB. Three more stylesheets and five more small scripts are requested. No new runtime dependency.

| Before | Now | Use sites moved |
| --- | --- | --- |
| two `:root` blocks in `index.html` that disagreed on `--line` and `--white`, plus tokens in `type-system`, `refinement`, `grid`, `navigation` | `ds/tokens.css` | all |
| 20 kB of `<style>` in `index.html` | `base.css`, rules unchanged | all |
| `#12339a` ten times, `#fbd157` seven, the control border seven, the note tint three, 37 cobalt focus rings | `--action-hover`, `--border-control`, `--surface-note`, `--focus-ring` | every page sheet |
| the eyebrow doorway drawing three times | `--doorway-paper`, `--doorway-cobalt`, one rule | landing, application pages |
| `.world-hello-button`, drawn for the landing picture and undone again on three pages; seven copies of its markup | `.fw-listen`, `FarawayUI.listenPill` | landing ×2, Atlas, Our World ×3, My Faraway |
| `.app-pill`, `.app-filter-toggle`, `.xd-tool`, `.mi-option`, `.nav-toggle`, `.ms-danger` | `.fw-chip` with two modifiers | filters, details, stage, Settings, intention, header, empty states |
| `.app-details`, `.my-undo`, `.my-text-button`, `.my-manage`, `.ap-clear`, `.ap-link`, `.ap-record-open`, `.canvas-textbutton` | `.fw-text-action` | cards, My Faraway, Atlas, workspace |
| `.xd-close`, `.layer-close`, `.my-unsave` | `.fw-icon-button` | details, sheet, player, dock, cards |
| `.talk-cta` | `.fw-cta` | landing, both Ask panels, closing |
| disc, label, time and progress rules in three sheets | one set in `ds/components.css` | cards, pills, details, carousel, map |
| four card templates and the card footer in `app.js` | `FarawayUI.experienceCard`, `actionFoot`, `experiences.js` | Today, My Faraway, Atlas Browse, Our World, travel pack |
| the chapter template in `app.js` | `FarawayUI.chapterDoorway` | Our World |
| `registerMoments` / `syncMoments` in `app.js` | `ds/moments.js` | every play control |
| page lock and Tab trap written three times (menu, conversation, details), `cancelScripted` and `stopMotion` | `ds/layer.js` | menu, conversation, details, stage, sheet |
| the orb's states inside the conversation | `ds/orb.js` | conversation |

`createFarawayConversation` gained `destroy()` so a host can unmount it. Routes, deep links, media ids, the storage key and format, import and export, and the tour's recording, text and timings are unchanged.

### Values that disagreed

| Found | Decision |
| --- | --- |
| `--line` `#cec7bc` / `#cfc9be`, `--white` `#fffcf5` / `#fff` | the second of each: it is what the browser showed |
| `--sans` and `--font-text` | `--font-text`; they rendered the same face |
| the ink button's side padding on phones | unchanged at 18px |
| focus ring of one Atlas link, transition lists of three controls | the shared ones; 59 of 72 rest, hover and focus states were identical in every measured property, the other 13 differ only in this |

## Exceptions kept on purpose

- **Conversation controls** (`.convo-control`, `.convo-option`, the field, the switch): larger type and their own white borders at .38, .45 and .5. They may become one border. That is a visible change, so it needs a review.
- **Two warm whites**, `--paper-bright` and `--paper-light`, two steps apart. Candidates for one value.
- **Two seek controls** (player and stage) and **three more discs** (`.meet-disc`, `.layer-play`, `.xs-disc`). Same job, different size and states. They belong with the playback review.
- **The landing's and the map's card bodies** (moments, carousel, `atlas-map.js`, the conversation's cards) use the shared disc and labels but keep their own markup.
- **`.btn` and the older pages** (Create, Travel pack, Characters), with unused rules in `base.css`. Retire them with the pages; `#train` is still reached from Today.
- **Static landing sections** stay in `index.html`. They are used once. Stories cut them from there.
- **One-off shadows, radii and grounds** are composition and stay with their section.

## The 14.1 backlog

| Finding | Result |
| --- | --- |
| Listen pill overridden on several pages | **Fixed.** One pill; its 320px behaviour is a story with a test |
| Missing favicon (P3-1) | **Fixed.** `assets/icons/`, resized from the existing emblem (`brand-emblem-original.webp`); nothing redrawn |
| Heading levels on Create, Travel pack, Characters (P3-2) | **Fixed** in the markup; pixel-identical |
| Small back links (P3-3) | **Fixed.** 44px target at the same place |
| Tour chapter 5 under the header (P3-4) | **Fixed.** The tour measured a section while it was still sliding in and stopped 24px too far. It now measures where the part will rest. At 1440 × 900 the map stands 11px below the header and clear of the player; at 1280 × 800 it also fits. All seven chapters pass at 1440 and 390 |
| Safe area, `viewport-fit` (P3-5) | **Deferred.** With `cover`, landscape phones would also need side insets in the header and page margins. Needs a real iPhone |
| Our World's raw status (P3-6) | **Fixed.** "This chapter is a written draft, not approved for play." and the open reviews in plain words. The data keeps its terms; an unknown state is shown as written |
| Label running into the sentence (P3-9) | **Fixed.** Own line on phones, a pause for screen readers |
| Atlas search hint at 320px (P3-8) | **Fixed.** It ends on an ellipsis; label and copy unchanged |
| Meet Faraway says Resume after a failure (P3-7) | **Fixed.** "The audio is unavailable. Try again."; the pill rests. A second press plays once the file is there |
| Single words on a last line (P3-10) | **Fixed** with `text-wrap: pretty` |

![Our World's status at 320px, before and after](design-system/status-label-320-before-after.png)

## Tests

### Product

The existing suites, on a frozen copy of `df32f6a` and on the result. Headless Chrome; 1920, 1440, 1024, 768, 390 and 320px, normal and reduced motion.

| Suite | Before | After |
| --- | --- | --- |
| Today | 64 ok ² | 64 ok ² |
| Header | 123 ok | 123 ok |
| Menu | 124 ok | 124 ok ¹ |
| Atlas | 243 ok | 243 ok |
| My Faraway | 151 ok | 151 ok |
| Experience Detail | 84 ok | 84 ok |
| Orb states | 51 ok | 51 ok |
| Orb surfaces and lifecycle | 115 ok | 115 ok |
| Playback stage | 140 ok | 140 ok |
| Cross-product audit | 597 ok, 23 flags | **620 ok, 0 flags** |

¹ The last full run reported one miss here (123 ok): at 1920px a focused menu entry had not lifted yet when it was measured, while other browsers were running on the same machine. Two reruns on the same files on a quieter machine gave 124 ok each, as did the run before it. Read as timing in the check; worth an eye if it returns.

² Corrected in Refinement 15: first reported as 128, because the script printed each result twice.

Two test expectations changed, with reasons. The audit's "one h1" accepts a page that is inert behind an open dialog with its own heading (three flags that were never defects). Its chapter check looks for "not approved for play", the new wording. One selector and the orb fixture follow the renamed pill and the new modules.

**Pictures.** 120 captures of pages and states at five widths, before and after. 104 are pixel-identical. The 16 that differ show only the corrections above: the status wording, the search hint, two last lines.

**WebKit** (Playwright's build of Safari's engine, not Safari itself): 30 of 30 checks at 1440 and 390, covering eight pages, detail, stage with sound running, conversation, dock and menu. **axe** found no violations on eight pages and an open detail, before or after. (Corrected in Refinement 15: this scan left out the WCAG 2.1 A rules; the complete set finds one fault on the Characters page, see [developer-handover.md](developer-handover.md).) That is an automated scan, not a statement of conformity.

### Storybook

72 stories at 1280 and 390px and nine guides: **740 ok, 0 FAIL**. A deliberately failing story was used to make sure the runner notices a failed interaction, an error while drawing, a missing file and sound that starts by itself; it did not at first, and was corrected. All 72 stories also load without an error in WebKit. The same run passes against the development server (`at=http://localhost:6006/ npm run test:storybook`); that caught a start-up fault the static build did not have.

![Composite components in Storybook](design-system/composite-components.jpg)

### Repeat them

```bash
npm run build-storybook && npm run test:storybook
```

The product suites were private review tools at the time. Since Refinement 15 they are in the repository: `npm run test:product`, [tests/README.md](../tests/README.md).

### Not tested

Safari and iOS on real devices, Firefox, VoiceOver or NVDA, text-only zoom, sound by ear, sound with a locked screen. Touch was emulated.

## Storybook: what is real

| Kind | Stories |
| --- | --- |
| Production renderer or module with real data, over a simulated player | pill, cards, footer, chapters, detail, stage, orb, conversation, map |
| Production markup cut from `index.html` | moments, portal entry, friends, physical card, ask panel, FAQ, fields, persistent player (its states set by hand) |
| The real page in a frame | page templates, menu, filters, Settings, intention, tour, coordination of sounds |
| Written out in the story | short specimens of the button classes and three notices, with production classes |

Every simulated state says so. The build weighs 78 MB, nearly all of it the product's media, and is not in git. About 120 packages are installed for development; React is among them for Storybook's own interface, no story uses it.

If this branch is pushed, GitHub Pages also serves `design-system/`, `.storybook/` and `package.json` as plain source files, as it does `docs/` today. They hold nothing private.

## Open questions

1. One border for the conversation's controls, and one warm white instead of two?
2. One drawn seek control for the player and the stage?
3. When do Create, Travel pack and Characters move to the application's parts? Most of `base.css` goes with them.
4. ~~Should the product suites move into the repository?~~ Done in Refinement 15.
5. ~~Where may a Storybook be published?~~ https://mideyah.github.io/faraway-storybook/, since 16 December 2026.
6. Safe areas on a real iPhone, and a Safari and VoiceOver pass before any release.

## Readiness for Refinement 15

The parts a new screen needs are shared, documented and used by the product. The seams a host needs (player, assistant, router, storage) are named in `design-system.md`. What remains tied to the preview is `app.js`, the landing page's motion and the tour; that is by design and said there.
