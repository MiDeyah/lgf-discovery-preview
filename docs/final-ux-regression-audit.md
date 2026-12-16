# Refinement 14.1 — Final UI/UX and regression audit

Audit date: 16 December 2026. Scope: the Faraway Discovery Preview as published on the fork preview, before the voice/playback decisions and the Design System & Storybook consolidation. This was an audit with contained fixes, not a redesign.

## 1. Baseline

| | |
|---|---|
| Branch | `faraway/refinement-02` |
| Baseline commit | `0d2aaae` (Header: one height, one landing/product toggle, centred product links), working tree clean |
| Remotes | `mideyah/faraway/refinement-02` and `origin/faraway/refinement-02` both at `0d2aaae`; `origin/main` (published V3.1) untouched |
| Deployment | GitHub Pages on `MiDeyah/lgf-discovery-preview`, source branch `faraway/refinement-02`, path `/`. Latest build: `0d2aaae`, status *built* (GitHub API) |
| Live = tested revision? | **Yes.** The live preview serves the same commit as the local baseline. Running the same checks against both gave the same results. |
| Local serving | `.claude/launch.json` → `faraway-range` (`_review/narrated/tools/range-server.mjs`, port 8010, HTTP Range, so audio seeking works) |
| Test tooling | The existing CDP scripts in `_review/app/tools/` (git-excluded; headless Chrome, no dependencies). Added `check-audit.mjs` (cross-product gaps) and `shot-full.mjs` (reduced-motion full-page captures) next to them. No new framework. |

### Browsers and environments actually tested

- **Headless Google Chrome** (stable, via the DevTools protocol): every scripted check, including emulated touch on phone widths, reduced motion, blocked media, unavailable storage and blocked autoplay.
- **The Claude desktop app's built-in Chromium pane**: manual checks of the conversation, the anchor scroll, Close player with a docked conversation, and the fix at 320 px.
- **Live deployment** (https://mideyah.github.io/lgf-discovery-preview/): history, tour, Our World and link checks.

**Not tested:** Safari/WebKit, Firefox, real iOS or Android devices, screen readers (VoiceOver, NVDA), browser text-only zoom, and listening to the audio. Headless Chrome is muted, so I checked synchronisation from the playhead, the chapter read-out and section positions, not by listening. Touch was emulated, not done on a device.

### Viewports

1920 × 1080, 1440 × 900, 768 × 1024 (touch), 390 × 844 (touch), 320 × 640 (touch). Additional widths came from the existing scripts: 1280 × 640 and 1024. Reduced motion was tested at 1440 and 390. Zoom: 200 % and 400 % reflow are approximated by the 768 and 320 CSS px runs.

## 2. Test matrix

Totals: **853 baseline checks passed with no failures** in the existing scripts. (Correction, Refinement 15: 789. The Today script printed its 64 checks twice. All suites are now in `tests/`.) On the final run, `check-audit.mjs` passed 620 checks locally and 122 against the live site. I triaged every flag by hand. One was a defect (P2-1, fixed). The first runs also had flags caused by faults in my new script's selectors, which I corrected in the script. The 23 flags left in the final run are all accounted for: 7 favicon (P3-1), 3 heading skips (P3-2), 9 back-link sizes (P3-3), 1 tour-chapter-5 offset (P3-4), and 3 "no h1" on overlay routes, where the dialog carries its own h2 (not a defect).

| Area | Result | Evidence |
|---|---|---|
| **A. Landing page and navigation** | **Pass** | |
| Sections, headlines, CTAs, illustrations, no overflow | Pass | No sideways scroll on any of 12 routes at all 5 widths. No broken images. All controls named. Reduced-motion full-page captures at 320/390/1440 (`full/`). |
| Anchor nav vs app nav, active state, sticky-header offset | Pass | Four anchors land with their heading below the header and are marked current. `#how-it-works` uses an intentional negative scroll margin (full-viewport talk section); its heading lands at 192 px. |
| Logo/home, five portal links, footer links | Pass | `check-header` (123), `check-menu` (124). Footer anchors all resolve. |
| Portal menu from landing and app pages: keyboard, Escape, focus and scroll restoration, hover without layout shift | Pass | `check-menu` (hover lift with layout still, reduced-motion variant). Extra run from `#atlas`, `#my` and `#home` at 1440 and 390: focus on the question, Tab stays in the header and menu, Escape returns focus to the menu button and the exact scroll position, page locked while open. |
| Back/Forward, deep links, reloads, invalid routes | Pass | Back/Forward across four routes. Reload on `#atlas`, `#world/moon`, `#today/colours` and `#my` keeps the view and the overlay. `#nonsense`, `#experience/bogus` and `#today\|atlas\|world\|my/bogus` all show one sensible route with no stray detail. |
| **B. Narrated Discovery and shared audio** | **Pass** (one P3) | |
| Seven chapters against audio and section targets | Pass at 390; 1440 Pass with P3-4 | Each chapter reached by scrubbing: player title = manifest label, "n of 7" read-out, playhead in the chapter, section/focus in view between header and player. Screenshots of all 7 chapters at 1440 (`audit-t/`). |
| Pause/resume, scrubbing, chapter jumps, completion, close | Pass | Pause holds the playhead. Resume plays on. Scrubbing into chapter 6 updates the player. The final second ends with "Finished". Close ends the tour; a docked conversation stays, as designed. |
| Follow along off/on | Pass | A wheel turn stops following. The next chapter then leaves the page alone. Follow along again returns to the current chapter. Natural playback from 12.6 s brings "Little moments" into view. |
| Another story, character hello, conversation during the tour | Pass | Mallow's story and Finch's hello each take the player. One audio at a time. The tour waits with **Resume tour**, which returns to the same chapter. Ask Faraway pauses the tour; no second sound. |
| Persistent player on phones, safe-area | Pass (device not tested) | At 390 the player leaves the last footer line readable. See P3-5 for the safe area. |
| Missing media, blocked playback | Pass | With `tour.mp3` blocked: "Audio unavailable in this copy.", no exceptions. Blocked autoplay: "Press play to try again.", then a real press plays. |
| Recording, script, timing | Unchanged | No change to `media/w10/*`, `assets/tour-manifest.js` or `assets/tour.js`. |
| **C. Today and Experience Detail Overlay** | **Pass** | `check` (128), `check-detail` (84): categories, age filter, clearing, empty states, durations/preparation, Details for all three experiences (title, artwork, before you begin), transcript seeking, save/unsave, downloads, Escape/Back/Forward, focus trap and return, filter and scroll kept, direct `#today/<id>`, no stacked layers with the conversation. Travel pack: `#train` page, booklet and offline ZIP resolve (200), "Adult design review only." kept. |
| **D. Atlas of Play** | **Pass** | `check-atlas` (243): Map/Browse on one dataset, search, categories, age, clear, marker keyboard (arrow keys), card/marker overlap, empty results, research/cultural records labelled as not playable, references download, detail variants, direct links and unknown ids, Meet the Atlas audio. Extra: wheel (1440) and touch-drag (390) over both maps scroll the page. The map does not trap scrolling. |
| **E. Our World** | **Pass** | New checks at 1440/390/320: chapters in 1–6 DOM, visual and Tab order. Each chapter opens its reading detail, keeps "not gameplay-approved … held until … review" and closes back to its button. The introduction, Finch and Mallow hellos and Mallow's story sample play. The preschool sample (Ages 3–5) is labelled "A story of its own, not one of the six chapters". The travel pack is not mentioned in the chapters. |
| **F. My Faraway and local data** | **Pass** after fix | `check-my` (151): empty/populated favourites, remove with Undo, age, intention and rhythm, Settings sheet, export, valid and invalid import, reset with confirm/cancel, privacy copy. Unavailable storage (localStorage throwing): every page renders and "Browser storage is unavailable…" is shown. Saving does not throw. **P2-1 fixed** (320 px). |
| **G. Conversation and Creative Workspace** | **Pass** | At 1440 and 390: Ask Faraway opens a labelled `role=dialog aria-modal` with focus inside, "Scripted preview, no live voice" and "Prepared examples only. Nothing you type leaves this page." Tab stays inside. Minimise docks it in the player layer; Resume restores the same session; End closes it and returns focus to Ask Faraway. **`getUserMedia` was never called.** Under the detail overlay it stays minimised (`check-detail`). |
| **Accessibility** | Pass with P3s | Accessible names, labelled fields, image alt, unique ids, skip link (first Tab, moves focus to `main`), modal focus containment, scroll locking/restoration, reduced motion. One h1 per page; dialogs carry their own h2. Bundled Impeccable detector: no contrast findings. See P3-2/P3-3. |
| **Editorial** | Pass | British English sweep across every route and the three detail overlays: no American spellings. Prototype and release-status disclosures are next to the actions they qualify. Nothing claims live AI, safety approval, availability or pricing beyond the existing approved copy. |
| **Console, requests, MIME** | Pass with P3-1 | No exceptions or console errors on any route. The only failed request is `/favicon.ico`. All 26 same-site links and downloads return 200. Locally, MP3s are `audio/mpeg` and PDFs are `application/pdf`. GitHub Pages sends `audio/mp3`, which plays. |

## 3. Findings

No P0 or P1 findings.

### P2-1 — My Faraway: the "Meet your family space" pill cut off its length at 320 px · **Fixed**

- **Route / viewport:** `#my`, 320 × 640. 360 px and wider were not affected.
- **Steps:** open My Faraway on a 320 px-wide screen.
- **Expected:** the listen pill shows its label and "29 sec" inside the pill, as on Our World.
- **Actual:** the label could not wrap, so the content was 39 px wider than the pill and "sec" was cut off.
- **Cause:** Our World's copy of the shared `world-hello` pill lets its label wrap (`world-page.css`). My Faraway's copy did not.
- **Fix:** `assets/my-page.css`: the same three rules as Our World (label wraps, text column can shrink, the length stays on one line).
- **Retest:** at 320, overflow 39 → 0 px and the length sits inside the pill (two-line pill, 63 px). 390, 768 and 1440 are unchanged (same width and height). `check-my` and the full route sweep were re-run (§4).

![Before and after at 320 px](final-ux-regression-audit/my-listen-320-before-after.png)

### P3 — recorded for review, not changed

| # | Finding | Where | Why not fixed now |
|---|---|---|---|
| P3-1 | `/favicon.ico` 404 on every load. The page declares no icon, so the browser asks the domain root (also 404 on Pages). | All routes, local and live | Needs a brand decision about the icon. No user-facing breakage. |
| P3-2 | Skipped heading levels on the older V3.1 pages: `#create` h1→h3, `#train` h1→h3 and h2→h4, `#characters` h1→h3. | Legacy routes; `#train` is reached from Today's travel pack | The headings are styled by tag, so changing levels means restyling three legacy pages. Best as part of the design-system pass. (Already an open item.) |
| P3-3 | "← Home" / "← Today" back links are 22 px tall on those pages. | Legacy routes, phones | They pass WCAG 2.5.8 through the spacing exception. Not urgent. |
| P3-4 | Tour chapter 5 at 1440 × 900: the map's rounded top edge sits 8 px under the header, and the Ampe card's "See how to play" sits under the player. | Narrated tour, landing | Cosmetic. The map named in the narration is in view. Touching scroll targeting belongs with the orb/playback decisions. |
| P3-5 | No `viewport-fit=cover`, so the existing `env(safe-area-inset-*)` paddings resolve to 0 on iOS. | Player, detail sheet, menu | Not verifiable without an iPhone. Verify on a device before changing the viewport meta. |
| P3-6 | Our World chapter detail prints the raw data status: "authored design exemplar; not gameplay-approved. …", which starts in lower case and is internal wording. | `#world` chapter detail | Accurate and from approved V3.1 data. Rewording is an editorial decision. |
| P3-7 | After the tour audio fails, Meet Faraway's label becomes "Resume Meet Faraway" and the pill shows 0:00. | Landing, missing-media case | Only in a broken copy. The player already says it plainly. |
| P3-8 | Atlas search placeholder is truncated at 320 px ("Find a game, place or ti…"). | `#atlas`, 320 | The field and its label are intact. Shortening the placeholder is a copy choice. |
| P3-9 | "Story world in development · Ages 5–8" runs into "Explore the story drafts." with no break at narrow widths. | `#world`, 320/390 | Reads fine visually (bold label). Copy or punctuation choice. |
| P3-10 | One-word last lines: `#my-storage` at 390 and one Atlas record line. | `#my`, `#atlas` | Typographic polish (`text-wrap: pretty`). |

Detector notes that are **not** findings: italic serif headline highlights and the cream paper background. Both are protected design decisions (type variant B, Paper World).

### Carried over from earlier refinements (not re-decided here)

- The landing/product toggle pill is hidden at 1101–1279 px and on phones (no room). The menu's "Visit My Faraway" text runs to four lines at some widths.
- Recordings promise more than exists: Our World `door.mp3` (unreleased kit), My Faraway `my-faraway.mp3` (chapters/notes/journal). This needs a content decision.
- Atlas games cannot be favourited. There is no "Adapt with Faraway" path in the scripted conversation.
- Release blockers: no privacy notice, terms, contact or legal entity.

## 4. Changes and retest

**Changed files (committed scope):**

- `assets/my-page.css`: P2-1 fix (5 lines including the comment).
- `docs/final-ux-regression-audit.md` and `docs/final-ux-regression-audit/` (this report, four small screenshots).

There were no changes to content, approved copy, data formats, audio assets, the tour manifest, deployment configuration or external services. Nothing was pushed or deployed.

**Test tooling (git-excluded, `_review/app/tools/`):** `check-audit.mjs` and `shot-full.mjs` were added. The existing scripts are unchanged.

**Commands run (base `http://localhost:8010/`, output in `.claude/review/refinement-14-1/`):**

```
node _review/app/tools/check.mjs          <out> http://localhost:8010/   # 128 ok, 0 FAIL
node _review/app/tools/check-detail.mjs   <out> http://localhost:8010/   #  84 ok, 0 FAIL
node _review/app/tools/check-header.mjs   <out> http://localhost:8010/   # 123 ok, 0 FAIL
node _review/app/tools/check-menu.mjs     <out> http://localhost:8010/   # 124 ok, 0 FAIL
node _review/app/tools/check-atlas.mjs    <out> http://localhost:8010/   # 243 ok, 0 FAIL
node _review/app/tools/check-my.mjs       <out> http://localhost:8010/   # 151 ok, 0 FAIL
node _review/app/tools/check-audit.mjs    <out> http://localhost:8010/   # see §2
node _review/app/tools/check-audit.mjs    <out> https://mideyah.github.io/lgf-discovery-preview/ history,tour,links,world   # 122 ok; 3 flagged = P3-4, favicon, audio/mp3
impeccable detect --json --viewport {1440x900,390x844} http://localhost:8010/#{home,today,atlas,world,my}
```

**Retest after the fix:** `check-my.mjs` 151 ok, 0 FAIL. `check-audit.mjs` full run (all 12 routes × 5 widths, history, tour, conversation, resilience, Our World, links): 620 ok. The only remaining flags are the 23 triaged items above, identical to the pre-fix run, so the change introduced no regressions. `#my` at 320 now passes "no sideways scroll", and the pill is checked in place (overflow 0, length inside the pill). Captures: `.claude/review/refinement-14-1/fix-my-listen/` and `retest/`.

The project has no build step, linter or package test suite. The CDP scripts above are its test suite.

**Key screens** (full sets, including all seven tour chapters, every route at 1440/390 and full pages at 320/390/1440, are in the local evidence folder `.claude/review/refinement-14-1/`, which is not committed):

| Today, 1440 | Our World, 390 | Tour chapter 5, 1440 (P3-4) |
|---|---|---|
| ![](final-ux-regression-audit/1440-today.jpg) | ![](final-ux-regression-audit/390-world.jpg) | ![](final-ux-regression-audit/1440-tour-5-atlas.jpg) |

## 5. Limitations and deferred decisions

- Chromium only. Safari is the most important gap, because it is the likeliest parent browser on a phone and the one with different audio and safe-area behaviour.
- Audio was verified by playhead and state, not by ear. The tour's word-level cue timing was not re-measured (only chapter boundaries were checked), and no timing defect showed.
- No screen-reader pass. Names, roles, live regions and focus order were checked from the DOM only. The WCAG 2.2 AA results here are indicative, not a compliance claim.
- Final orb motion, immersive playback mode, the Creative Workspace, live voice and content decisions remain out of scope, as briefed.

### Design-system candidates and duplicate patterns

1. **The listen pill (`.world-hello`)** is overridden separately per page (`.wp` in `world-page.css`, `.ap` in `atlas-page.css`, `.my` in `my-page.css`), and P2-1 came from exactly that drift. Make it one component with a "page intro" variant.
2. **Per-page scroll and return state** in `route()` (`todayScroll`, `worldScroll`, `atlasScroll`, `myScroll` and the matching `*Step` and detail-sync branches): one route-state helper would remove four near-identical branches.
3. **Legacy V3.1 pages** (`#create`, `#train`, `#characters`) still use the older `.pagehero` / `.split` / tag-styled headings, beside the newer app patterns. Migrate or retire them in the consolidation (this also fixes P3-2/P3-3).
4. **22 stylesheets per page**, layered by refinement (`refinement.css`, `ready.css`, `navigation.css`, …), plus a separate type system. Tokens exist but overrides accumulate per refinement. This is the main consolidation target.
5. **Overlay family**: the Experience Detail (`.xd`), the My Faraway sheet (`.xd--sheet`), the conversation and the portal menu are four modal surfaces with their own focus and scroll-lock code. They behave consistently (tested), but are candidates for one shared modal primitive.
6. **Test tooling** lives in git-excluded `_review/`. Bring the CDP checks into the repo (or Storybook interaction tests) during consolidation so they survive.

## 6. Readiness

The preview behaves as one coherent application. All four app areas, the landing page, the narrated tour, the shared player, the detail overlay and the conversation pass their journeys at every tested width, with no P0/P1 defects, no console errors and identical behaviour on the live deployment. **Ready for the orb/playback decisions.** For the Storybook consolidation, the codebase is ready to be inventoried: the patterns are stable and tested, and the duplicates above are the place to start. A Safari/iOS pass on a real device should come before any public release.
