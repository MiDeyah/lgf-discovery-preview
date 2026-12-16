# Refinement 15 — developer handover

State of 16 December 2026: what was prepared, what was tested, what is open. To use the system, start with [design-system.md](design-system.md); to take it into another application, with [design-system-adoption.md](design-system-adoption.md).

## Revision and release

| | |
|---|---|
| Start | `ae463b6` on `faraway/refinement-02`; on the fork and live on GitHub Pages. One small uncommitted change (`noindex` for Storybook) |
| Remotes | fork `MiDeyah/lgf-discovery-preview` at `ae463b6`; `vimo33/lgf-discovery-preview` has this branch at `0d2aaae`, before the design system. Its `main` is another live site and was not touched |
| Release | **1.0.0**, tag `design-system-v1.0.0` on the fork, on a commit that holds this report. Published with the repository owner's yes on 16 December 2026. `npm run release:check` says whether a checkout is the release |
| Identity | `design-system/release.json` (version, tag, files). Commit and date live in the Git tag, so they cannot disagree with it |
| Storybook | online at https://mideyah.github.io/faraway-storybook/, built from the tag. Its first page and `faraway-release.json` there name the commit; if they name another one, a later build has been published |

## What was added

| | Files |
|---|---|
| Release | `design-system/release.json`, `CHANGELOG.md`, `tools/release.mjs`: identity, readiness check, pinned copy with checksums, its verification, Storybook packaging |
| Agents | `AGENTS.md` (the rules), `CLAUDE.md` (imports them), `design-system/adoption/` (text and checklist to copy) |
| Integration | `docs/design-system-adoption.md`, `design-system/examples/host/` |
| Tests | `tests/`: ten product suites that only existed on one computer, an accessibility scan, the host example, a runner; optional WebKit run and picture comparison |
| CI | `.github/workflows/design-system.yml`: builds and checks on every push to a `faraway/` branch, on pull requests and on release tags. Read access, no deployment |
| Story | *Page templates / A new screen*, the worked example. Version and commit on Storybook's first page |
| Product | `assets/ds/foundation.css`: the rules on bare elements, `.wrap` and `[hidden]`, and the button `.btn` in `ds/components.css`, moved out of `base.css` unchanged, because no other application could use the parts without them. The stage leaves the picture's frame out when an experience has no picture (none in the preview). Comments that pointed at private files were corrected. Nothing else in the product changed |

**Same look.** 120 pictures of pages and states at five widths, before and after: 115 identical, 5 differ by 1 to 11 pixels, which is how far Chrome's drawing varies from run to run.

## Tests

Run on 16 December 2026 in a fresh clone holding exactly the files of this change, after `npm ci`, with no other local files. Node 22.20, headless Google Chrome on macOS.

| What | Command | Result |
|---|---|---|
| Tokens | `npm run tokens:check` | JSON matches: 85 primitives, 18 semantics in two worlds |
| Storybook build | `npm run build-storybook` | built, 78 MB |
| Storybook | `npm run test:storybook` | **750 ok, 0 FAIL**: 73 stories at two widths, nine guides |
| The same build under `/faraway-storybook/`, its address online | `at=… npm run test:storybook` | 750 ok, 0 FAIL; a story opened by its direct address loads |
| Product | `npm run test:product` | **1,787 ok, 0 FAIL** in 12 suites |
| Safari's engine (Playwright WebKit, not Safari) | `npm run test:webkit` | 30 ok, 0 FAIL |
| Pinned copy | `npm run release:copy`, `verify` | 74 files; an edited file is found |
| React 19, StrictMode, Vite | by hand, outside the repository | mounts once, opens, plays, unmounts clean, mounts again |

| Suite | Checks | Suite | Checks |
|---|---|---|---|
| Today | 64 | Orb on every surface | 115 |
| Experience Detail | 84 | Playback stage | 140 |
| Header | 123 | Cross-product audit | 620 |
| Menu | 124 | Accessibility (axe) | 28 |
| Atlas | 243 | Host example | 44 |
| My Faraway | 151 | Orb states | 51 |

After that run only this report, the adoption guide, one table row in a Storybook guide and the check that should have caught it were changed; Storybook was built and checked again (750 ok).

**On GitHub** (Ubuntu 24.04, Chrome) the same checks pass: Storybook 750 ok, product 1,787 ok. The first run there failed in two suites and at Storybook's start. Both causes lay in the checks: Chrome needs longer than ten seconds for its first start on such a machine, and a machine without a mouse reports `hover: none`, so the menu's hover state never showed. Both are corrected; the second cause was reproduced here first.

**Two things went wrong on the way.** The stage suite hung once, before anything in the product had changed, when three suites ran at the same time; the cause was not found. Three complete runs since then passed. A browser that stops answering is now reported after 60 seconds instead of blocking the run. The menu's focus check, which had failed once in Refinement 12, now waits for the animation to finish; what it checks is the same.

**Not tested:** real iPhone or Android, Safari itself, Firefox, screen readers, larger text only, sound by ear, sound with a locked screen or in the background, Windows, any part of the private application.

### A trial with a coding agent

A fresh agent got a small application with its own data and player, the pinned copy, the text from `design-system/adoption/agents-snippet.md` and the example request in it. It had no other knowledge of Faraway. It built a Paper World screen from the production card, detail and stage over the application's player, left the pinned copy unedited, gave the entry without a recording no Play, kept the draft's status visible, and named what does not exist: shell, persistent player, generation, saving.

It also listed where the documents had made it guess. From that list: the primary button was missing from the copy; the snippet spoke of an adapter nobody had made yet; the worked example lacked `.app-route` and a heading level; the example host could not handle an entry without a recording or an application without favourites; some limits were not written down (Save's fixed words, no `notice` on the stage, no words for a failure on a card, a persistent player to build). All of this is corrected in this version. One trial shows that the path works, not that every agent will follow it.

### Corrections to earlier reports

- **Today has 64 checks, not 128.** The old script printed every result twice and the lines were counted. All 64 passed then and pass now. The totals in the reports of 14.1 to 14.3 and 12 are 64 too high.
- **The earlier accessibility scans left out the WCAG 2.1 A rules.** The complete set found one thing, A1 below.

## Artwork and recordings

`asset-manifest.json` records the founders' release of 50 files for the public demonstration. Their checksums match. **126 further files in `assets/` and `media/` are not on it** (21 MB). Six are fonts and their licences, one is GSAP's licence. The others are:

- the narrated tour in `media/w10/`; its own note says "Prototype narration for founder review. Not an approved brand voice."
- the three PDFs to print in `media/printables/`
- the pictures of the Atlas, Our World, menu, moments, physical outputs, My Faraway and closing, the orb, the logo, the emblem, and older illustrations

All of them are already public, in the product preview and in Storybook. Nothing new was published for this handover. The pinned copy for hosts contains none of them except fonts, orb, logo and emblem. The repository has no licence file, so nobody outside may reuse anything; that is a decision too.

## Open points

| | What | Priority | Suggested owner |
|---|---|---|---|
| R1 | The branch and the tag are on the fork only. Bring them to `vimo33/lgf-discovery-preview`, or work from the fork | next | both founders |
| R2 | Approve or replace the 126 files above, or at least the tour and the printables, and add them to the manifest | before families see it | both founders |
| R3 | Privacy notice, terms, contact, legal entity; a licence or an explicit "all rights reserved" | before families see it | both founders |
| R4 | `media/w08/door.mp3` speaks of a kit, `my-faraway.mp3` of chapters and notes, that do not exist | before families see it | both founders |
| R5 | Real iPhone and Android: sound with a locked screen, safe areas (`viewport-fit`), touch. Safari, Firefox, VoiceOver, larger text | before families see it | development |
| D1 | Live assistant: the conversation module has no waiting, failing or cancelling, and fixed words saying it is scripted | with the voice decision | both, then development |
| D2 | One border for the conversation's controls; one warm white; one seek control; when the older pages go | next minor version | design |
| D3 | Who reviews what ([governance](design-system.md#versions-and-governance) is a proposal) | soon | both founders |
| D4 | A package instead of a copy, once two products use the system | later | both founders |
| D5 | The stage does not show an experience's review state (`notice`). No preview experience with one reaches the stage today; a host's may | next minor version | design |
| A1 | Characters, an older page: the button shows "Play song", its spoken name is "Play A world of colours · sung candidate". Voice control cannot find it by its label | low | development |
| A2 | Discs, cards and pills: the spoken name starts with the visible action but says "6 minutes" where the screen says "6 min · Join in". Meant as help; a strict reading of WCAG 2.5.3 may object | low | design |
| T1 | The checks depend on real timing and can fail on a busy machine. Watch a few more runs on GitHub before a failure there blocks anything | soon | development |
