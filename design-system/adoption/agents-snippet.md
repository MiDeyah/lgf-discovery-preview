<!-- Copy from the line below into the AGENTS.md at the root of the consuming application. Replace
     every vendor/faraway-design-system with the real folder in that checkout, and the adapter's path
     with yours. The adapter does not come with the copy: make it first, from
     design-system/examples/host/faraway.js (docs/design-system-adoption.md, section 4). Claude Code reads CLAUDE.md: add the line @AGENTS.md there, and
     @vendor/faraway-design-system/AGENTS.md below it. Other agents do not follow such imports; for them
     the sentence "Read … first" is the instruction. -->

## User interface: Faraway Design System

This application uses a pinned copy of the Faraway Design System in `vendor/faraway-design-system/`. Its version and commit are in `MANIFEST.json` there.

**Before any UI work, read `vendor/faraway-design-system/AGENTS.md`, Part 1, and follow it.** (Part 2 is about the source repository and does not apply here.) In short:

- Reuse before building: look in `docs/design-system.md` and `design-system/stories/` of the pinned copy for the part, then use it through our adapter in `src/faraway/`.
- Semantic tokens and `.ts-*` type styles only; no hard-coded colour, radius, font or duration when a token exists. Our older screens are no reference for new ones.
- One audio player, ours. One layer at a time, through the design system's. No faked voice, listening or thinking.
- If something needed does not exist, say so. Do not imitate it, and do not add accounts, sync, live voice or generation under a UI task.
- **Never edit the pinned copy.** Check with `node vendor/faraway-design-system/design-system/tools/release.mjs verify`. Changes to shared parts are made in the source repository and arrive with a new version.

### Example of a request

> Build a screen for personalised family adventures using Faraway Design System v1.0. Consult the pinned source and relevant stories first. Reuse the Application Shell, appropriate Experience Cards, shared actions, theme tokens and overlay contracts. Use the host's real data and player. If a required capability is not implemented, identify it rather than faking it. Document any genuinely missing component and add its story and tests if approved.

A good answer names the world (Paper) and the parts it found (`.app-intro`, `.app-grid`, `FarawayUI.experienceCard`, the Experience Detail through the adapter), reads the data from this application, and says plainly what is missing. With version 1.0.0 that is at least this: there is no importable application shell (header, menu and persistent player are markup in the pinned `index.html`, to read and to look at in Storybook under *Page templates*, and need an implementation of our own), and nothing generates an adventure.
