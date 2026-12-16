# Changelog · Faraway Design System

Versions follow the rules in `docs/design-system.md`, "Versions and governance". Each entry belongs to the Git tag of the same version.

## 1.0.0 · 16 December 2026

The first release. It describes the Discovery Preview as it stands and replaces nothing but the copies inside it. It is a version of the design system, not of the product, and not a continuation of any earlier design system.

**In it**

- Tokens in two levels for two worlds, Paper and Conversational: 85 primitives, 18 semantics per world; `tokens.json` is generated.
- Foundation, type styles, and the shared parts: choice pill, text action, icon button, conversational call to action, action disc, listen pill.
- Renderers: action footer, Experience Card, chapter doorway.
- Modules: layers, play controls, orb states; Experience Detail with the playback stage and the Settings sheet; conversation with session and workspace preview; Atlas map.
- 73 stories and nine guides over the production files; rules for coding agents; an adoption guide with a tested host.

The exact list of files is in `release.json`.

**Contracts that count as public from here on**

Token names. Class names starting with `fw-` and `ts-`. The globals `FarawayLayer`, `FarawayUI`, `createFarawayMoments`, `createFarawayOrb`, `createExperienceDetail`, `createFarawaySheet`, `createFarawayConversation`, `FarawayAtlasMap` with the inputs, callbacks and return values in their header comments. The player's states. One audio owner, one layer, Minimise and Stop, the orb's honesty. Other class names (`.moment`, `.app-card`, `.xd-*`, `.convo-*`) are needed to style the renderers' output but may change in a minor version.

**What a host must bring**

A browser with ES2022, `inert`, `:has()`, cascade layers and Web Animations. An audio player, a router, storage and data of its own. No package is needed at run time.

**Kept on purpose**

Two seek controls, three further discs, the conversation's own borders and two nearly equal warm whites; the older pages with `.btn`. Reasons: `docs/design-system-consolidation.md`.

**Known limits**

- Cards, detail and stage are styled in sheets that also hold page composition. Load them whole.
- The conversation expects answers at once and says in fixed words that it is scripted: no live assistant without a new version of it.
- Header, menu, persistent player, filters and Settings content are part of the preview's page, not parts to import.
- Not checked on real iPhones or Android phones, in Firefox or with screen readers. Safe areas are not handled (`viewport-fit`).

**Coming from the preview before Refinement 12**

`.world-hello-button` is `.fw-listen`, `.app-pill` is `.fw-chip`, `.talk-cta` is `.fw-cta`, `--hairline` is `--border-hairline`, `--layer-surface` is `--surface-layer`, `--sans` and `--serif` are `--font-text` and `--font-display`. The full table: `docs/design-system-consolidation.md`.
