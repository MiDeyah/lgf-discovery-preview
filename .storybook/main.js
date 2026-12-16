// Storybook over the production UI (docs/design-system.md). HTML renderer: the product is static
// HTML, CSS and classic scripts, and the stories use those files as they are.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import remarkGfm from 'remark-gfm';
import { productHead } from '../design-system/lib/product-head.mjs';
import { identity } from '../design-system/tools/release.mjs';

const root = new URL('..', import.meta.url).pathname;
// The real page, for the route-level stories. It is product.html here because Storybook owns
// index.html; everything it loads keeps its relative path.
const PAGE = ['app.js', 'data.js', 'media-catalog.js', 'assistant-demo.js', 'assistant-harness.js'];

/** @type {import('@storybook/html-vite').StorybookConfig} */
export default {
  stories: ['../design-system/docs/*.mdx', '../design-system/stories/*.stories.js'],
  addons: [{ name: '@storybook/addon-docs', options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } } }, '@storybook/addon-a11y'],
  framework: { name: '@storybook/html-vite', options: {} },
  storySorts: [{
    order: ['Start here', ['Introduction', 'Architecture', 'Choosing a pattern', 'Status'], 'Foundations', ['Colour', 'Typography', 'Layout and shape', 'Marks and icons', 'Focus', 'Token reference'], 'Themes', ['Two worlds'], 'Components', 'Composite components', 'Interaction patterns', 'Audio & Voice', 'Motion', 'Page templates', 'Art direction', 'Brand voice', 'Experience principles'],
  }],
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  features: { sidebarOnboardingChecklist: false },
  staticDirs: [{ from: '../assets', to: '/assets' }, { from: '../media', to: '/media' }],
  // Not for search engines, as the preview itself (index.html).
  previewHead: (head) => `<meta content="noindex,nofollow" name="robots">\n<link href="assets/icons/emblem-32.png" rel="icon" type="image/png">\n${productHead()}\n${head ?? ''}`,
  managerHead: (head) => `${head ?? ''}\n<meta content="noindex,nofollow" name="robots">\n<link href="assets/icons/emblem-32.png" rel="icon" type="image/png">`,
  viteFinal: (config, { configType, outputDir }) => ({
    ...config,
    server: { ...config.server, fs: { ...config.server?.fs, allow: [root] }, watch: { ...config.server?.watch, ignored: ['**/storybook-static/**', '**/_review/**', '**/.claude/**'] } },
    plugins: [...(config.plugins ?? []), {
      name: 'faraway-product-page',
      // The page's markup for the stories' fragment(). A module of its own: /index.html is Storybook's.
      // And which version and commit this Storybook shows, for Start here.
      resolveId: (id) => (['virtual:faraway-page', 'virtual:faraway-release'].includes(id) ? id.replace('virtual:', '\0') : undefined),
      load(id) {
        if (id === '\0faraway-release') return `export default ${JSON.stringify(identity())};`;
        if (id !== '\0faraway-page') return;
        this.addWatchFile(join(root, 'index.html'));
        return `export default ${JSON.stringify(readFileSync(join(root, 'index.html'), 'utf8'))};`;
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const path = req.url.split('?')[0].slice(1);
          const file = path === 'product.html' ? 'index.html' : PAGE.includes(path) ? path : null;
          if (!file) return next();
          res.setHeader('Content-Type', file.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(readFileSync(join(root, file)));
        });
      },
      closeBundle() {
        if (configType !== 'PRODUCTION' || !outputDir) return;
        copyFileSync(join(root, 'index.html'), join(outputDir, 'product.html'));
        for (const file of PAGE) copyFileSync(join(root, file), join(outputDir, file));
        writeFileSync(join(outputDir, 'faraway-release.json'), `${JSON.stringify(identity(), null, 2)}\n`);
      },
    }],
  }),
};
