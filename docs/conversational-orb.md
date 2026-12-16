# Conversational orb — state contract (Refinement 14.2)

The orb is Faraway's world in one object, not a face or a character. This refinement keeps the approved paper-cut artwork exactly as it was. It makes the orb behave consistently on every surface, fixes the one place where it did not move at all, and states a small, testable contract that a real voice turn can use later. The public preview stays honest: it is always `ready`. Nothing listens, thinks, speaks or records.

> Since Refinement 12 the states and the level live in their own module, `assets/ds/orb.js` (`createFarawayOrb`), used by the conversation and by Storybook (Audio & Voice). The contract below is unchanged; `ORB_STATES`, `setOrbState` and `setOrbLevel` in this report are its earlier place in `conversation.js`.

Baseline: `faraway/refinement-02` at `3c0042d` (after the 14.1 audit), clean working tree. Read together with `docs/final-ux-regression-audit.md`.

## What was already right (kept, verified)

- One central definition, `ORB_STATES` in `assets/conversation.js`, and one door to the state, `setOrbState`. Only `ready` is used by the preview.
- The two-layer WebP artwork (`assets/talk/orb-orbit-*`, `orb-petals-*`): one `.orb-art` pattern on the landing page, Today and the Atlas. The conversation clones the landing page's `.orb-art`, so it is the same object.
- Slow ambient motion: the orbit turns once in 120 s and the flower breathes on 9 s. There is no motion under reduced motion. The landing orb rests when scrolled away.
- The conversation's open/close is a FLIP of `.convo-orb` itself, and the orb's size steps for the result and workspace layouts are unchanged.
- The orb is decorative: `aria-hidden`, no tabindex. The real controls ("Try a conversation", "Ask Faraway", "Resume conversation") stay the accessible way in.

## What changed

| Gap found | Change | File |
|---|---|---|
| **The conversation's own orb never moved.** `stopMotion()` cancelled every animation in the room, including the orb's CSS animations, and a cancelled CSS animation stays gone. `ready` was frozen in the full-screen conversation on every open. | `stopMotion()` cancels only the room's own scripted animations. | `assets/conversation.js` |
| The Today and Atlas panel orbs kept animating off screen, behind the open conversation, behind the menu and in a background tab. | One observer marks any orb surface (`.talk-world`, `.app-ask`) `.is-offscreen`. CSS pauses orbs off screen, behind the open conversation (`html.convo-locked`), behind the menu (`html.menu-locked`) and when the tab is hidden (`html.is-backgrounded`, from `visibilitychange`). | `app.js`, `assets/conversation.css` |
| No `paused` state. State changes removed the breathing animation, so the flower jumped. There was no guarded way to set `--orb-level`. | Five states. They pause or keep the ambient animations and move the flower with the separate CSS `scale` property, so nothing jumps. `setOrbLevel` clamps the level, and any state change clears it. Both functions are exposed for future use. | `assets/conversation.js`, `assets/conversation.css` |
| The docked row showed a separate yellow drawing of the old orb, so a minimising conversation shrank into a different shape. | The docked row shows the orb's own petal layer (same file, already cached), small and still. | `index.html`, `assets/conversation.css` |

No new assets, dependencies, requests or visitor-facing controls. The scripted content, entry points, flows and approved artwork are unchanged.

## The state contract

| State | What it looks like | Used when |
|---|---|---|
| `ready` | The flower breathes (9 s), the orbit drifts (120 s). | The scripted preview, always. Every passive surface. |
| `listening` | The flower holds its shape, a touch brighter, and opens slightly with the level (`scale` 1.015 + level × 0.05). The orbit drifts on. | Future: confirmed microphone capture only. |
| `thinking` | The flower gathers in a little (`scale` 0.965) and keeps breathing. The orbit drifts on. No spinner. | Future: a real processing event only. |
| `speaking` | The flower holds, brighter, and swells and settles with the level (`scale` 1 + level × 0.08) around a fixed centre. | Future: confirmed Faraway speech playback only. |
| `paused` | Everything holds the frame it is in. No pulse. `ready` resumes from that frame, without a jump. | Future: an explicit hold of an active voice turn. Not a minimised or hidden view. |

Timing follows the existing language: state changes in 0.6 s on the room's own easing `cubic-bezier(.16, 1, .3, 1)`; level response in 0.18 s ease-out. Transitions reverse from wherever they are when interrupted. The FLIP open/close moves `.convo-orb`; the states move the images inside it, so the two never compete.

**Reduced motion:** no ambient motion, no level response and no shape change in any state. The media query is live, so a change of system setting applies without a reload. `listening` and `speaking` keep only their slightly brighter filter, which is not motion. A future voice UI must say its state in words (see below), never by motion or colour alone.

### Interface (`createFarawayConversation(...)` returns these)

```js
conversation.orbStates        // { ready, listening, thinking, speaking, paused } with what each needs
conversation.orbState         // the current state name
conversation.setOrbState(name)  // unknown names fall back to 'ready'; every change clears the level; returns the state set
conversation.orbLevel         // the current level, 0 when none
conversation.setOrbLevel(v)   // listening/speaking only; NaN, Infinity, non-numbers → 0; clamped to 0–1; returns the level applied
```

`end()` also resets the orb to `ready`. Under the hood the state is `data-orb-state` on `.convo-orb` and the level is `--orb-level` on the same element. CSS state rules match any `[data-orb-state]` container, so another orb could adopt the contract by carrying the attribute.

### Integration boundary for real voice later

- **Who may call it:** only the conversation's own voice layer, for its own turn. The tour, stories, character hellos and the shared player must never call `setOrbState` or `setOrbLevel`. They do not today, and the checks below confirm a tour playing does not change the conversation's state.
- **Level source:** a real microphone or speech-output envelope (for example an analyser's RMS), smoothed in the voice layer (suggested: fast attack, about 200 ms release) and sent at most once per frame. CSS adds 0.18 s of smoothing on top. No random, timer or fake waveform in production.
- **Lifecycle:** minimising, hiding or backgrounding pause the motion but are not a voice-turn `paused`. A voice layer decides that itself. When the conversation is minimised, the orb is not rendered, so it does no work.
- **Announcements:** when real states arrive, give them a text status (for example a polite live region near the conversation controls). Do not add one to the preview, where it would be untrue.

## Surfaces

| Surface | Orb | Behaviour |
|---|---|---|
| Landing "Just tell Faraway." | full art, up to 340 px | `ready`, rests off screen and behind the open conversation or menu. Narrated-tour accent (brightness only) unchanged. |
| Today and Atlas "Ask Faraway" panels | full art, 72–104 px | as above (new: off screen, behind conversation or menu, background tab) |
| Conversation: talk / result / workspace | full art, up to 248 / 88 / 80 px | `ready`, moving again. Same FLIP open/close. Clear of canvas, replies and field (checked). On narrow screens the workspace shows the canvas instead of the orb, as before. |
| Docked row in the audio layer | petal layer, still, 42 px (34 px on phones) in the cobalt disc | deliberately still: a waiting conversation is not listening or working. Text unchanged ("Paused. Pick up where you left off."). |

![State matrix at 1440 px: ready, listening, thinking, speaking, paused, then result size ready and speaking (levels simulated at 0.5)](conversational-orb/state-matrix-1440.jpg)

![Docked row at 390 px, before and after](conversational-orb/docked-390-before-after.png)

## Developer fixture (not part of the site)

`tests/fixtures/orb.html` is for the checks; the site never links to it. Serve the project with `npm run preview` and open:

```
http://127.0.0.1:8010/tests/fixtures/orb.html
http://127.0.0.1:8010/tests/fixtures/orb.html#state=speaking&level=0.6&layout=result&nopanel
```

It builds the real conversation from `assets/conversation.js` with a silent stand-in assistant. It reads the page's own `<style>` and stylesheets from `index.html` and clones the real orb artwork. So it shows the production orb, not a mock. Its panel, labelled "Developer only. Every level here is simulated.", sets any state, drags a level, runs a clearly synthetic envelope, sends invalid levels and fires 60 rapid changes. Use DevTools' rendering panel to emulate reduced motion.

## Tests

Headless Chrome via the existing CDP harness (now in `tests/`), against `http://localhost:8010/`. Viewports 1440 × 900, 390 × 844 (touch) and 320 × 640 (touch), each with normal and reduced motion (no reduced-motion run at 320 in `check-orb.mjs`).

| Check | Result |
|---|---|
| `check-orb-states.mjs` (new): each of the five states in isolation (play state of both layers, flower scale), level clamping, clearing and ignoring, unknown state, thinking→ready interrupted half-way, paused→ready from the held frame, 120 changes at frame rate, console | **51 ok, 0 FAIL** |
| `check-orb.mjs` (new): landing, Today and Atlas orbs on and off screen; conversation open from Today (its orb moving, panel behind it resting); typed reply and Train-trip result stay `ready` with no level; workspace stays `ready` and the orb is clear of canvas, replies and field; 5 minimise/resume cycles (same history, one artwork, no stacked animations, docked row claims nothing); menu open/closed; background tab; tour played then conversation still `ready`; no microphone, no off-site requests, console | **115 ok, 0 FAIL** (before the change: 94 ok, 21 FAIL) |
| Existing regression suite, re-run after the change | Today `check` 64 (first reported as 128, each line was printed twice), `check-detail` 84, `check-header` 123, `check-menu` 124, `check-atlas` 243, `check-my` 151: **all 0 FAIL**. `check-audit` (12 routes × 5 widths, history, tour, conversation, resilience, Our World, links): 597 ok. The same 23 triaged flags as after 14.1 (favicon, legacy heading levels and back links, tour chapter 5 offset, overlay h1) and nothing new. |

**Not tested:** Safari/WebKit, Firefox, real devices, screen readers. Motion was checked by animation state and computed values, not by recording frame timing on a device.

## Open questions for Refinement 12 (Design System & Storybook) and voice

1. **One orb component.** Inputs: `state`, `level`, `size` (hero, panel, room-talk, room-result, room-create, dock) and `still` (the dock). Today the sizes live in three stylesheets (`conversation.css`, `app.css`, the room layouts). The fixture is the natural first Storybook story.
2. **The lifecycle helper** (`.is-offscreen` observer, the `html` state classes) is generic and could serve the hero illustration and the Meet Faraway waveform, which have their own off-screen pauses.
3. **`experience-detail.js` uses the same cancel-everything pattern** (`layer.getAnimations({subtree: true})` → `cancel()`) that froze the orb. Nothing in the overlay is visibly affected today, but any future CSS animation inside it would stop the same way. Fix it in the consolidation.
4. **The menu's "Create something" picture still shows the old orb.** Changing that needs a new illustration, which was out of scope here.
5. **The state visuals for listening, thinking and speaking** are proposals within the locked artwork. Tune the scale ranges with real level data once a voice provider exists, and decide the accessible wording for each state then.
6. **`paused`:** confirm with the voice design whether a held turn is a distinct visual state or simply `ready` with the transcript showing where it stopped.

## Files changed

- `assets/conversation.js`: `stopMotion()` leaves CSS animations alone; `paused` state; guarded `setOrbState`/`setOrbLevel`, exposed with `orbLevel`; reset on `end()`; comments.
- `assets/conversation.css`: lifecycle pausing on all orbs; five-state rules on any `[data-orb-state]` container; docked artwork sizes.
- `app.js`: one observer for all orb surfaces; `is-backgrounded` from `visibilitychange`.
- `index.html`: the docked row shows the petal artwork instead of the old SVG.
- `docs/conversational-orb.md` and `docs/conversational-orb/` (this report, three small images).
- Test tooling (in the repository since Refinement 15): `tests/fixtures/orb.html`, `tests/product/orb.mjs`, `tests/product/orb-states.mjs`. Evidence in `.claude/review/refinement-14-2/`.
