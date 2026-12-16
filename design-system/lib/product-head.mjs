// The product's own <head>: every stylesheet, in index.html's order, and the production modules the
// stories mount. Read from index.html at start and build, so Storybook can never drift from the page.
import { readFileSync } from 'node:fs';

const page = () => readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

// Modules that only define something. app.js, motion.js, physical.js and grid.js drive the whole page
// and run on load: they are exercised through the real page (product.html), never here.
const MODULES = ['media-catalog.js', 'data.js', 'assistant-harness.js', 'assistant-demo.js', 'assets/ds/layer.js', 'assets/ds/ui.js', 'assets/ds/moments.js', 'assets/ds/orb.js',
  'assets/experiences.js', 'assets/conversation.js', 'assets/tour-manifest.js', 'assets/experience-detail.js', 'assets/atlas-map.js'];

export function productHead() {
  const html = page();
  const styles = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*>/g)].map(([link]) => link);
  const scripts = [...html.matchAll(/<script(?: defer)? src="([^"]+)"/g)].map(([, src]) => src);
  for (const module of MODULES) if (!scripts.includes(module)) throw new Error(`index.html no longer loads ${module}`);
  if (!styles.length) throw new Error('index.html lists no stylesheets');
  return [...styles, ...scripts.filter((src) => MODULES.includes(src)).map((src) => `<script src="${src}"></script>`)].join('\n');
}
