import tokens from '../tokens.json';
import { html, ui } from '../lib/harness.js';

export default { title: 'Foundations', parameters: { controls: { disable: true } } };

const read = (name, at = document.documentElement) => getComputedStyle(at).getPropertyValue(name).trim();
const swatch = (name, note = '') => `<div class="sb-swatch"><i style="background:var(${name})"></i><code>${name}</code><span>${ui.esc(read(name))}${note ? `<br>${ui.esc(note)}` : ''}</span></div>`;
const group = (title) => Object.entries(tokens.primitives).filter(([, t]) => t.group === title);

// WCAG contrast from the colours the browser resolved.
const rgb = (colour) => { const i = document.createElement('i'); i.style.color = colour; document.body.append(i); const v = getComputedStyle(i).color.match(/[\d.]+/g).map(Number); i.remove(); return v; };
const over = ([r, g, b, a = 1], [R, G, B]) => [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a)];
const light = (c) => { const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (text, ground) => { const g = rgb(ground); const [a, b] = [light(over(rgb(text), g)), light(g)].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); };

export const Colour = {
  render: () => `<h2 class="ts-h4">Paper and ink</h2><div class="sb-swatches">${group('Paper and ink').map(([n, t]) => swatch(n, t.note)).join('')}</div>
    <h2 class="ts-h4" style="margin-top:32px">The brand pair and its helpers</h2><div class="sb-swatches">${group('The brand pair and its helpers').map(([n, t]) => swatch(n, t.note)).join('')}</div>
    <h2 class="ts-h4" style="margin-top:32px">Quiet grounds</h2><div class="sb-swatches">${group('Quiet grounds').map(([n, t]) => swatch(n, t.note)).join('')}</div>`,
};

// The pairs the product uses. "Large" is 24px, or 18.66px bold, and up.
const PAIRS = [
  ['Body text on paper', '--ink', '--paper', 4.5], ['Quiet text on paper', '--muted', '--paper', 4.5], ['Quiet text on a card', '--muted', '--white', 4.5],
  ['Action words on paper', '--blue', '--paper', 4.5], ['Action words on a card', '--blue', '--white', 4.5], ['White on the cobalt action', '#fff', '--blue', 4.5], ['White on its hover', '#fff', '--blue-deep', 4.5],
  ['Ink on the sun action', '--ink', '--sun', 4.5], ['Ink on its hover', '--ink', '--sun-soft', 4.5], ['White on cobalt', '#fff', '--blue', 4.5], ['Quiet text on cobalt', 'rgba(255,255,255,.86)', '--blue', 4.5], ['Field hint on cobalt', 'rgba(255,255,255,.78)', '--blue', 4.5],
  ['Focus ring on paper', '--blue', '--paper', 3], ['Focus ring on cobalt', '#fff', '--blue', 3], ['Play disc on a card', '--blue', '--white', 3], ['Heart, drawn only', '--coral', '--white', 3],
];
const colour = (c) => (c.startsWith('--') ? read(c) : c);
export const Contrast = {
  render: () => `<p class="sb-note">Measured live from the production tokens. Normal text needs 4.5:1; large text, icons and focus rings 3:1.</p>
    <table class="sb-table"><thead><tr><th>Pair</th><th>Sample</th><th>Ratio</th><th>Needs</th></tr></thead><tbody>${PAIRS.map(([name, t, g, need]) => {
      const ratio = contrast(colour(t), colour(g));
      return `<tr data-ratio="${ratio.toFixed(2)}" data-need="${need}"><td>${name}</td><td><span style="display:inline-block;padding:4px 12px;border-radius:8px;color:${colour(t)};background:${colour(g)}">Let’s go Faraway</span></td><td>${ratio.toFixed(1)} : 1</td><td>${need} : 1 ${ratio >= need ? '· met' : '· <strong>not met</strong>'}</td></tr>`;
    }).join('')}</tbody></table>`,
};

const STEPS = [['ts-display', 'Display', 'The landing hero only'], ['ts-h1', 'H1', 'Older pages, the closing'], ['ts-h2', 'H2', 'Sections; the title of an application page'], ['ts-h3', 'H3', 'Details, the stage'], ['ts-h4', 'H4', 'Cards, notes'], ['ts-lede', 'Lede', 'The line under a title'], ['ts-body', 'Body', 'Reading copy'], ['ts-small', 'Small', 'Meta; nothing is smaller'], ['ts-label', 'Label', 'Eyebrow, kind of experience']];
export const Typography = {
  render: () => `<table class="sb-table"><tbody>${STEPS.map(([cls, name, use]) => `<tr><td style="width:190px"><strong>${name}</strong><br><code>.${cls}</code><br>${use}</td><td><span class="${cls}" style="display:block">${cls === 'ts-body' || cls === 'ts-lede' ? 'Stories, songs, games and little adventures for the moment you are in.' : 'Growing up is an adventure.'}</span></td></tr>`).join('')}</tbody></table>`,
};

export const LayoutAndShape = {
  render: () => `<p class="sb-note">The content column is <code>.wrap</code>: ${read('--grid-max')} at most, with ${read('--grid-margin')} margins at this width (48 / 32 / 18px). Resize the canvas to see the tokens change.</p>
    <table class="sb-table"><tbody>${group('Layout: the content column (.wrap) and the bars that share its edges').map(([n, t]) => `<tr><td><code>${n}</code></td><td>${read(n)}</td><td>${t.below ? Object.entries(t.below).map(([w, v]) => `${v} up to ${w}`).join(', ') : 'at every width'}</td></tr>`).join('')}</tbody></table>
    <h2 class="ts-h4" style="margin:28px 0 14px">Radii</h2><div class="sb-swatches">${group('Shape').map(([n, t]) => `<div class="sb-swatch"><i style="background:var(--sand);height:96px;border-radius:var(${n})"></i><code>${n}</code><span>${ui.esc(t.value)}${t.note ? `<br>${ui.esc(t.note)}` : ''}</span></div>`).join('')}</div>
    <h2 class="ts-h4" style="margin:28px 0 14px">Shadows</h2><div class="sb-swatches" style="gap:36px">${group('Depth').map(([n]) => `<div class="sb-swatch"><i style="background:var(--white);border:0;height:84px;box-shadow:var(${n})"></i><code>${n}</code></div>`).join('')}</div>`,
};

export const MarksAndIcons = {
  render: () => `<div class="sb-stack"><div><h2 class="fw-headline ts-h2">Start the adventure. <em>Put the device down.</em></h2><p class="sb-note" style="margin-top:14px">The sun marker: one brush stroke under the phrase that carries a headline. <code>&lt;em&gt;</code> inside a section heading, an <code>h1</code> or <code>.fw-headline</code>. It is decoration: the words work without it.</p></div>
    <div><p class="eyebrow fw-eyebrow ts-label">Our World</p><p class="sb-note">The eyebrow’s cut-paper doorway (<code>--eyebrow-door</code>): cobalt with a sun on paper, sun with paper light on cobalt.</p></div>
    <div class="sb-row">${Object.entries(ui.icon).map(([name, path]) => `<span class="sb-specimen" style="justify-items:center"><svg aria-hidden="true" viewBox="0 0 24 24" width="32" height="32" style="fill:var(--action)">${path}</svg><code style="font-size:12px">${name}</code></span>`).join('')}</div>
    <p class="sb-note">The shared icons (<code>FarawayUI.icon</code>), on a 24px grid. Filled shapes name a kind of experience; line icons (2 to 2.2px, round ends) belong to tools. An icon never stands alone without a name.</p></div>`,
};

export const Focus = {
  render: () => {
    const box = html('<div class="sb-row"><button class="btn primary" type="button">Primary</button><button class="fw-chip" type="button">Choice</button><button class="fw-text-action" type="button">Text action</button></div>');
    const note = html('<p class="sb-note">Tab through the row. The ring is 3px in <code>--focus-ring</code>: cobalt on paper, white on cobalt. Switch the world in the toolbar.</p>');
    const all = document.createElement('div'); all.append(note, box); return all;
  },
};

export const TokenReference = {
  render: () => `<p class="sb-note">From <code>design-system/tokens.json</code>, generated from <code>assets/ds/tokens.css</code> (<code>npm run tokens</code>).</p>
    <h2 class="ts-h4">Semantics, per world</h2><table class="sb-table"><thead><tr><th>Token</th><th>Paper World</th><th>Conversational World</th></tr></thead><tbody>${Object.entries(tokens.worlds.paper).map(([n, t]) => `<tr><td><code>${n}</code></td><td>${ui.esc(t.value)}</td><td>${ui.esc(tokens.worlds.conversation[n].value)}</td></tr>`).join('')}</tbody></table>
    <h2 class="ts-h4" style="margin-top:32px">Primitives</h2><table class="sb-table"><thead><tr><th>Token</th><th>Value</th><th>Note</th></tr></thead><tbody>${Object.entries(tokens.primitives).map(([n, t]) => `<tr><td><code>${n}</code></td><td style="overflow-wrap:anywhere">${ui.esc(t.value.startsWith('url(') ? 'drawn mark (SVG)' : t.value)}${t.below ? `<br>${Object.entries(t.below).map(([w, v]) => `≤ ${w}: ${ui.esc(v)}`).join('<br>')}` : ''}</td><td>${ui.esc(t.note ?? '')}</td></tr>`).join('')}</tbody></table>`,
};
