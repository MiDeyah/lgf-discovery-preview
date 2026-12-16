import { fragment, html, row, specimen, stack } from '../lib/harness.js';

export default { title: 'Art direction', parameters: { world: 'paper', controls: { disable: true } } };
const img = (src, alt, style = '') => `<img alt="${alt}" src="${src}" style="${style}"/>`;

export const EmblemAndWordmark = {
  parameters: { docs: { description: { story: 'The doorway with its sun, and the two-line wordmark. Use the artwork as it is: no redraw, no recolour, nothing over it. The emblem alone is for small squares (the browser tab).' } } },
  render: () => stack(
    specimen('assets/logo-lets-go-faraway.webp — header 54px, footer 60px', img('assets/logo-lets-go-faraway.webp', 'Let’s Go Faraway', 'height:60px;width:auto')),
    specimen('assets/brand-emblem-original.webp — the source of the tab icons', img('assets/brand-emblem-original.webp', 'The Faraway emblem: a cobalt doorway with a sun', 'height:120px;width:auto')),
    specimen('assets/icons — 192, 32', row(img('assets/icons/emblem-192.png', 'Emblem, 192px', 'width:96px'), img('assets/icons/emblem-32.png', 'Emblem, 32px', 'width:32px'))),
  ),
};
export const PortalSilhouette = {
  parameters: { docs: { description: { story: 'Every picture stands in a doorway. `--radius-doorway` makes a round arch on any width; the artwork keeps its own ratio and is anchored so faces and hands stay in view.' } } },
  render: () => row(
    specimen('Moment, 1 : 1.02 (4:5 art)', html(`<div class="moment-window" style="width:200px">${img('assets/moments/moment-dinner.webp', '').replace('<img', '<img class="moment-art"')}</div>`)),
    specimen('Card, 16 : 6.5 (16:9 art)', html(`<div class="moment-window" style="width:min(320px,80vw);aspect-ratio:16/6.5">${img('assets/leaf-grove.webp', '').replace('<img', '<img class="moment-art"')}</div>`)),
    specimen('Stage, 16 : 9', html(`<div class="xs-art moment-window" style="width:min(320px,80vw)">${img('assets/studio-forest.webp', '').replace('<img', '<img class="moment-art"')}</div>`)),
    specimen('Chapter, 4 : 5', html(`<div class="wp-door" style="width:180px"><img alt="" class="wp-door-art" src="assets/world-page/chapter-1-480.webp"/></div>`)),
  ),
};
export const FinchAndMallow = {
  parameters: { docs: { description: { story: 'Finch: a cobalt paper bird, golden breast, coral scarf. Mallow: a lavender paper moth, cream markings, golden antennae. Existing art only.' } } },
  render: () => row(...[['Finch', 'assets/finch.webp', 'var(--sun)'], ['Mallow', 'assets/mallow.webp', 'var(--blue)']].map(([name, src, ground]) => specimen(name, html(`<div style="display:grid;place-items:center;width:220px;height:260px;border-radius:50% 50% 24px 24px/40% 40% 24px 24px;background:${ground}">${img(src, name, 'width:80%')}</div>`)))),
};
export const PaperCutIllustration = {
  parameters: { docs: { description: { story: 'Cut paper with its grain in the artwork itself, layered depth, few large shapes. The page adds no texture of its own.' } } },
  render: () => html(`<div class="sb-grid-2">${['leaf-grove', 'studio-forest', 'studio-ocean', 'faraway-cover'].map((n) => `<figure style="margin:0">${img(`assets/${n}.webp`, '', 'border-radius:14px')}<figcaption class="sb-note" style="margin:6px 0 0"><code>assets/${n}.webp</code></figcaption></figure>`).join('')}</div>`),
};
export const PhysicalPhotography = {
  parameters: { docs: { description: { story: 'Things a family can hold are photographed, in warm daylight on a real table. Only what a family can download today is shown.' } } },
  render: () => { const p = fragment('.beyond-photo'); p.style.maxWidth = '900px'; return p; },
};
