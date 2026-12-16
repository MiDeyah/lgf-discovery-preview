# Let’s Go Faraway V3.1

The [Faraway website](https://vimo33.github.io/lgf-discovery-preview/) is a static demonstration for grown-ups. It includes the approved artwork, nine audio tracks, transcripts, an offline train pack, and a scripted assistant. The assistant sends no requests and uses no microphone. Preferences stay in browser storage.

The public [asset manifest](asset-manifest.json) records the approved W01–W09 assets and their checksums. GitHub Pages serves the root of the main branch. The original publishing settings remain in place.

## For developers

The site needs no build and no packages. Look at it with `npm run preview` (Node 22.12 or newer), then http://127.0.0.1:8010.

**Faraway Design System, version 1.0.0**

| You want to | Go to |
| --- | --- |
| see the parts and try them | [Storybook](https://mideyah.github.io/faraway-storybook/), or `npm ci` and `npm run storybook` |
| understand how it is built, add a screen, change a part | [docs/design-system.md](docs/design-system.md) |
| find the source of a part | `assets/ds/`, and the list in [design-system/release.json](design-system/release.json) |
| use it in another application | [docs/design-system-adoption.md](docs/design-system-adoption.md) |
| let a coding agent work with it | [AGENTS.md](AGENTS.md) |
| know which version this is | `npm run release`, [changelog](design-system/CHANGELOG.md) |
| run the checks | [tests/README.md](tests/README.md) |
| know the limits and open points | [docs/developer-handover.md](docs/developer-handover.md) |
| know why it is like this | [docs/founder-handover.md](docs/founder-handover.md) |
