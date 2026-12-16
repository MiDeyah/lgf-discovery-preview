# Let’s Go Faraway V3.1

The [Faraway website](https://vimo33.github.io/lgf-discovery-preview/) is a static demonstration for grown-ups. It includes the approved artwork, nine audio tracks, transcripts, an offline train pack, and a scripted assistant. The assistant sends no requests and uses no microphone. Preferences stay in browser storage.

The public [asset manifest](asset-manifest.json) records the approved W01–W09 assets and their checksums. GitHub Pages serves the root of the main branch. The original publishing settings remain in place.

## Design system

The shared tokens and components are in `assets/ds/`; [docs/design-system.md](docs/design-system.md) explains them. `npm ci` and `npm run storybook` open the component documentation on http://localhost:6006. The site itself needs no build and no packages.
