# Instructions for coding agents

Two parts. **Part 1** holds wherever a Faraway interface is built, also in an application that carries a pinned copy of the design system. **Part 2** is about this repository only.

Paths are relative to the folder this file lies in: the repository, or the pinned copy, which keeps the same folders. `DS/` below means that folder.

## Part 1 · Building a Faraway interface

**Authority.** The Faraway Design System, at the version this copy carries (`DS/design-system/release.json`), decides how new product UI looks and behaves: first its production files, then its documents, then its stories. Do not use an earlier design system or brand specification. Do not derive tokens or styles from the older screens of the application you work in.

### Before you write UI

1. Name the job of the person using the screen, and the world: **Paper** (finding, preparing, collecting, playing) or **Conversational** (talking, making something together).
2. Look for the part: the table in `DS/docs/design-system.md` ("Parts"), then `DS/design-system/docs/choosing.mdx`, then the story in `DS/design-system/stories/`. Read the header comment of the module you will use; it is the contract.
3. Use the part, or the host's adapter around it. In another application that adapter follows `DS/docs/design-system-adoption.md`. Never rebuild a part's look or behaviour from a screenshot.
4. Say what is missing. If the job needs something that does not exist (live voice, generation, accounts, sync), name it and stop there. Do not fake it.

### Styles

- Use semantic tokens (`--surface-card`, `--text-muted`, `--action`, `--border-control`, `--focus-ring`) and the type styles (`.ts-*`). If a token exists for a colour, radius, font, size or duration, do not write the value.
- Set the world with `data-world="paper"` or `data-world="conversation"` on the surface. Do not recolour a part.
- A page may place and size a part. It does not redraw it. No new theme, framework or page-specific override without a need you can name.
- Editorial layouts differ on purpose. Share something when a second place needs it for the same reason, not before.

### Behaviour that must hold

- **One player.** Everything that plays goes through the host's single audio owner. Parts read its state (`createFarawayMoments`, the detail's `playhead`). No second `<audio>`, no autoplay, nothing plays next.
- **Preparation before Play.** A card names length and the grown-up's part; the detail shows preparation and safety in the open, above Play.
- **Minimise keeps playing, Stop stops.** Escape and Back never stop the sound.
- **One layer at a time**, through `FarawayLayer`: page inert, Tab inside, focus back to what opened it. No second dialog on top, no other dialog library beside it.
- **Cancel only your own motion** (`FarawayLayer.cancelOwned`). Everything works with reduced motion.
- **The orb is honest.** It shows `ready` unless a real voice layer reports something else. Never invent a level, a listening or a thinking state.

### Accessibility

Real headings, buttons and links. An accessible name that begins with the visible action. Visible focus, full keyboard use, 44 px targets, text contrast of 4.5:1, no sideways scrolling at 320 px. Never drop a status, limit or draft note to make a screen look cleaner.

### What we stand for

- Parents first, audio first, real life first. **Start the adventure. Put the device down.** No streaks, scores, countdowns, reminders or taps that only keep someone on the screen.
- Find, then adapt, then create. What is ready can be reached without a conversation.
- British English. Warm not sentimental, playful not childish, simple not simplistic, concrete not promotional, inviting not demanding. Words for actions: `DS/design-system/docs/voice.mdx`.

### Say what is true

- Scripted is not live AI. A draft is not an approved experience. An inspiration is not a checked origin. Storage in the browser is not an archive.
- Show review states in words, beside what they are about. Show a state you do not know as it is written.
- A UI task does not introduce accounts, sync, live voice, generation, payments or new data collection.

### Finish

- A new or changed shared part comes with its story, its test and its line in the documentation, in the same change. It belongs in the design system's source, not in a pinned copy.
- Run the checks that apply and report real results. Name every check you could not run, every assumption about behaviour and every design decision that needs a founder.
- Use `DS/design-system/adoption/ui-change-checklist.md`.

## Part 2 · Working in this repository

The Faraway Discovery Preview: static HTML, CSS and classic scripts, no build, no runtime packages. Storybook and the tests are development only.

| | |
| --- | --- |
| See the product | `npm run preview`, then http://127.0.0.1:8010 |
| See the parts | `npm run storybook`, then http://localhost:6006 |
| Where things are | `docs/design-system.md` |
| After changing a token | `npm run tokens` |
| Before you say it is done | `npm run tokens:check`, `npm run build-storybook`, `npm run test:storybook`, `npm run test:product` |

- Routes, media ids, the storage key `lgf-v3-preview` and its export format are public. Do not change them in passing.
- Do not change the recordings, their transcripts or `assets/tour-manifest.js` unless the task is about them.
- If a check fails, fix the cause. Do not loosen the check, and do not lower a number in `tests/expected.json` to get past it.
- Both Storybook and the product are public pages. Nothing private goes into the repository: no names of families, no keys, no internal papers.
- Do not push, tag, deploy or change repository or Pages settings without the owner's yes for that step. `origin` and its `main` serve another founder's live site.
