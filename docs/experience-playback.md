# Experience playback — the quiet stage (Refinement 14.3)

**Discover → Understand → Experience → Revisit.** Today, the Atlas, Our World and My Faraway cover finding an experience. The Experience Detail (13.1.1) covers understanding and preparing for it. This refinement covers the time while a prepared audio experience is playing: a calm, full-screen view that helps the family begin, then gets out of the way. You can pause it, put the device down, minimise it and come back to it.

> Since Refinement 12 `cancelScripted`, the page lock and the Tab trap are shared by every layer: `assets/ds/layer.js` (`cancelOwned`, `pageLock`, `trapTab`). `experienceModel` is `experiences.model()` in `assets/experiences.js`. The stage has its stories under Audio & Voice.

Baseline: `faraway/refinement-02` at `3c0042d` plus the uncommitted 14.2 orb changes (verified: their regression suite passes, see `docs/conversational-orb.md`).

## What it is, and how it reuses what exists

The stage is **a second mode of the existing Experience Detail layer**, not a new layer, route, player or audio element.

- **Same layer and lock:** `#experience-detail` with its shell. The page behind stays inert and does not scroll, Tab is trapped, Escape and Back close it, and focus returns to where you were. The stage switches with `detail.setMode('stage')` or opens with `detail.open(model, {mode: 'stage'})`.
- **Same content model:** `experienceModel(id)` in `app.js` supplies the title, type, picture, the grown-up's line (the card's note), Before you begin, the language guide and the timed transcript.
- **Same audio:** the one `<audio id="audio">`, driven only through the existing `toggleAudio`, `start`, `stopAudio` and seek paths. The stage reads its state from the extended `playhead()` hook on every `updateAudio()`, the same call that keeps the card, the detail footer and the persistent player in step. So all four always show the same state.
- **No second state machine:** the stage's state is derived each time from the audio element: `idle | loading | playing | paused | ended | blocked | error`. `loading` lasts until the element really has data, so no Pause control is shown before sound starts. `blocked` means the browser refused to play without a gesture. `error` means the file is unavailable.

### Which entries use it

Only the three prepared audio experiences: **The Forest of Lost Colours** (Play together), **Mallow's Missing Moon** (Quiet listening) and **Finch at the Fruit Market** (Family language). That is wherever their detail is reached: Today, Our World (`#world/moon`), My Faraway (`#my/<id>`), the Atlas examples, and the inline experience page. Everything else keeps its flow:

| Entry | Behaviour |
|---|---|
| Detail's **Play adventure / Listen to the story** | Before you begin is visible before you press it. On a real start the detail becomes the stage (same history entry). |
| Card's direct Play (Today, My Faraway, Atlas Browse) | Unchanged: plays in place, light. The card already names what it takes. |
| Persistent player's **Open adventure** | For these three it now reopens the stage where it is (position and paused state kept, nothing restarts). Other tracks are unchanged. |
| Meet Faraway, character hellos, page introductions, Our World story card | Unchanged, lightweight in-place playback. |
| Travel pack, printables, Our World chapters, Atlas records | Unchanged. No audio is invented for them. |

### Leaving

- **Minimise** (top right, labelled with its word, named "Minimise player, keep playing"): back to browsing, playback goes on. A stage on a detail route goes back the way the detail does: Today comes back with its filter, scroll position and focus on the card's Details. A stage opened from the player closes in place.
- **Stop** (in the tools, named "Stop playback"): the shared player's own stop, then back to browsing. It is never an ✕ icon, so closing and stopping can't be confused.
- **Escape and Back** behave like Minimise and never stop playback.
- **Ended:** Replay, Save and Back to browsing. No Stop, no "next", no autoplay, no completion score.

## Visual treatment

**Paper World**, not cobalt. Cobalt is where you talk with Faraway (14.2). The stage is a story or game in the room, so it sits on the same warm paper as the pages, and the experience's own picture sets the mood. The orb does not appear.

- The picture keeps its native 16:9 in the doorway silhouette used by every Faraway card (on phones 16:10, so it stays legible). It shrinks before anything else on short screens.
- Type line, Fraunces title, and the grown-up's line in muted text: "A grown-up joins in. Find a clear, safe space first: no running or climbing." for the forest, "A grown-up stays nearby." for the moon.
- One white player: the play/pause disc with its word (Play adventure → Pause → Resume → Replay), a native range for the position, and elapsed and total time from the media.
- Tools: Start again, Save, Stop, all using the detail's existing `.xd-tool` style.
- Folded below: Before you begin, the home-language guide (market) and the transcript. Its timed parts still jump the shared playhead. Nothing auto-scrolls or opens by itself.
- No visualiser, no breathing picture (the detail's playing breath is not used here), no idle loop. A 220 ms fade on the mode change is the only motion, and none under reduced motion.

![The Forest of Lost Colours playing at 1440 px](experience-playback/1440-forest-playing.jpg)

![At 390 px: paused, minimised back on Today, ended, Mallow's Missing Moon (quiet listening), blocked playback](experience-playback/390-states.jpg)

![Missing audio: the honest message and a way back](experience-playback/1440-missing-audio.jpg)

## Changes outside the stage, and why

- **`experience-detail.js` layer shell and the My Faraway sheet now cancel only their own scripted animations.** Before, they cancelled every animation in the layer, including CSS ones. That is the same bug class that froze the orb in 14.2, and the brief asked for it. (`cancelScripted`.)
- **The focus trap skips the content of closed disclosures.** In Chrome, their content still has boxes, so Tab could slip out of a layer whose last item was a closed disclosure. The stage is the first such layer. This also hardens the detail.
- **`open()` syncs once after opening.** A layer opened over a paused track showed its idle label, because a paused track sends no events.
- **`app.js` updates the player on `playing` and `waiting` events too**, so `loading` ends exactly when sound starts.

## Deviations from the brief

- **Cards keep their direct in-place Play** instead of opening the stage. Opening the stage from a card would either hide Before you begin, which the detail shows before you start, or add a step. The brief preferred preserving safe direct-play paths. A card that is playing reaches the stage through the persistent player's Open adventure.
- **No separate URL for the stage.** It shares the detail's history entry (or none, when opened from the player). Reloading a detail URL therefore never autoplays, and Back always means "leave".
- **The persistent bar is covered by the stage**, not hidden. The stage is opaque and above it, so there is never a duplicate visible control. The bar returns untouched on Minimise, including a docked conversation.

## Tests

Headless Chrome via the existing CDP harness (now in `tests/`), against `http://localhost:8010/` (Range-capable server, so seeking is real).

`check-stage.mjs` (new): **140 ok, 0 FAIL**. It runs at 1440 × 900, 390 × 844 touch, 320 × 640 touch, 1280 × 640 (short) and 390 reduced motion. It checks:

- preparation visible before playback; real start from the detail (trusted click), stage content (type, title, picture, line, real length 5:38 / 5:45)
- focus, lock, no sideways scroll, named controls, targets ≥ 44 px, player on the first screen
- pause holds the playhead, with the persistent bar in agreement
- seek while paused stays paused; resume; Start again
- Minimise returns to Today with filter, scroll, focus and playback kept
- the Ask panel's orb keeps its CSS animations
- reopening from the player keeps the position, and a paused track stays paused; Escape
- ended: Replay, Back to browsing, no Stop, no autoplay; Replay from the start
- Tab stays inside; Stop
- the moon variant; Back on the stage
- card Play stays in place; reloading a detail URL does not play; console

Coordination and other flows (1440): tour → experience with Resume tour still offered; a character hello plays lightly with no stage; a docked conversation survives a stage; the travel pack and Our World Details are unchanged; Listen → stage from Our World; Save on the stage reaches favourites. Blocked autoplay (Chrome's real policy, untrusted click): "Press play to try again.", then a real press plays. Missing file: "Audio unavailable in this copy.", Try again and Back to browsing.

Existing suites after the change:

- Today `check` 64 (first reported as 128, each line was printed twice), `check-header` 123, `check-menu` 124, `check-atlas` 243, `check-my` 151, 14.2 `check-orb` 115 and `check-orb-states` 51: **all 0 FAIL**.
- `check-audit`: 597 ok. The same 23 triaged flags as after 14.1 and 14.2, nothing new.
- `check-detail`: 84 ok, 0 FAIL, after adapting two expectations to the new contract. The detail's Play now leads to the stage, so the script minimises the stage, not the detail's ✕. The inline page's Play now opens the stage over the page. Every detail-footer check (Pause/Resume, transcript jumps, Start again, Save, downloads) still runs, on the detail reopened through Details while the track plays. The first, unadapted run aborted at exactly that step (38 ok, then a script error), as expected.

**Not tested:** Safari/WebKit, Firefox, real phones, screen readers, background playback with the screen locked (a platform matter; nothing here tries to keep audio alive or wake the screen). I did not listen to the recordings; I checked playback through the media element's state and position.

## For Refinement 12 (Design System & Storybook)

- **Experience Stage** = `createExperienceDetail` in mode `stage`. Inputs: the experience model (`title`, `type`, `art`, `actions.primary.{label, note, time}`, `actions.save`, `before`, `related.guide`, `transcript`) and `playhead() → {state, position, duration, error, active}`. Hooks: `onToggle`, `onSeek`, `onRestart`, `onSave`, `onStop`, `onClose('minimise')`. Stories: one per state (idle, loading, playing, paused, ended, blocked, error) × the two variants (play together, quiet listening), at phone and desktop widths, normal and reduced motion. A fixture like 14.2's (`tests/fixtures/orb.html`) could drive it with a fake `playhead`.
- **Tokens used:** `--paper`, `--white`, `--ink`, `--blue`, `--muted`, `--sand`, `--sun` (focus underline), `--hairline`; the `.moment-window` doorway; `.app-type`; `.ts-h3`; `.xd-tool`; `.xd-disclosure`; `.xd-part`.
- **Backlog:**
  1. Share the play/pause disc between the card footer, the detail footer, the stage and the persistent bar. There are four similar implementations.
  2. The stage's range uses the native control with `accent-color`, while the persistent bar's seek is custom-styled. Align them.
  3. A `#…/play` route is deliberately absent. Revisit only if sharing a playing state ever matters.
  4. The shared layer shell (detail, sheet, stage) and the conversation still have separate focus traps. One modal primitive would remove that.

## Files changed

- `assets/experience-detail.js`: stage mode (`stageHTML`, `syncStage`, `setMode`, `mode`); `cancelScripted`; the focus trap skips closed disclosure content; sync after open.
- `assets/app.css`: the stage's styles (Refinement 14.3 block).
- `app.js`: `openStage`, `stageFromPlay`, the `stageInPlace` flag; the extended `playhead()` hook with `onToggle` and `onStop`; Open adventure reopens the stage; `playing`/`waiting` events.
- `docs/experience-playback.md` and `docs/experience-playback/` (this report, three small images).
- Test tooling (in the repository since Refinement 15): `tests/product/stage.mjs`. Evidence in `.claude/review/refinement-14-3/`.
