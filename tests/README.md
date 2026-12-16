# Checks of the product

They open the real pages in a headless Chrome and press the real controls. No test framework and no packages except axe-core (for the accessibility scan).

**You need** Node 22.12 or newer, Google Chrome or Chromium, and `npm ci`. If Chrome is somewhere unusual: `CHROME=/path/to/chrome`.

```bash
npm run test:product
```

The runner serves this checkout itself, with byte ranges (seeking in audio needs them). One suite, several at once, or a deployed copy:

```bash
only=today,stage npm run test:product
```
```bash
jobs=3 npm run test:product
```
```bash
at=https://mideyah.github.io/lgf-discovery-preview/ only=audit npm run test:product
```

| Suite | Covers |
| --- | --- |
| `today` | Today: cards, filters, playing in place, empty states |
| `detail` | Experience Detail: routes, focus, transcript, saving, downloads |
| `stage` | playback stage: play, pause, seek, minimise, stop, end, blocked and missing audio, one sound at a time |
| `header`, `menu` | both headers; the full-screen menu by mouse, touch and keyboard |
| `atlas` | map and browse on one set of data, search, filters, review states, the map's keyboard |
| `my-faraway` | favourites, undo, Settings, export, import, reset, unavailable storage |
| `orb-states` | the orb's five states and level, on a fixture with simulated values (`fixtures/orb.html`) |
| `orb` | the orb on each surface, pausing out of sight, no microphone, no request to the outside |
| `audit` | across the product: twelve routes at five widths, history, deep links, names, headings, targets, the tour's seven chapters, Follow along, conversation minimise and resume, links and downloads |
| `accessibility` | axe-core, WCAG 2.2 A and AA rules, pages and layers at 1440 and 390 px |
| `host-example` | the parts in another application: own router and player, mount and unmount |

`expected.json` holds the number of checks per suite. A different number fails the run, so a suite cannot quietly stop checking something. Change a number only together with the checks.

Logs and pictures go to `test-results/`, which is not in Git. They are evidence for you, not files to commit.

**Storybook** has its own: `npm run build-storybook && npm run test:storybook`.

**Safari's engine** (optional, downloads a browser, adds nothing to the project):

```bash
npm install --no-save playwright && npx playwright install webkit && npm run test:webkit
```

**Before and after pictures**, 120 of them at five widths: `tests/captures.mjs`, its first lines say how. Differences of a few pixels at the edges of letters and curves come from Chrome, not from a change.

**Timing.** The checks wait for real animation and real audio. On a busy machine one can fail for that reason alone. Run the suite again on its own before you believe it, and before you dismiss it.

**What none of this shows.** Real iPhones and Android phones, Safari itself, Firefox, screen readers, larger text only, how a recording sounds, sound with a locked screen, and whether a family enjoys any of it.
