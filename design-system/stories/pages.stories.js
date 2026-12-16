import { expect, userEvent } from 'storybook/test';
import { experiences, fixturePlayer, html, ownFrame, play, product } from '../lib/harness.js';

// The real page in a frame (product.html is index.html, served beside Storybook): never a copy.
const WIDTHS = { 'Full width': '100%', 'Desktop 1440': 1440, 'Tablet 768': 768, 'Phone 390': 390, 'Narrow phone 320': 320 };
export default {
  title: 'Page templates',
  args: { width: 'Full width' },
  argTypes: { width: { control: 'select', options: Object.keys(WIDTHS), description: 'The frame’s width; the page responds as in a browser' } },
  parameters: { world: 'paper', flush: true, a11y: { test: 'off' }, ...ownFrame(900) },
};
const page = (hash, story, options = {}) => ({
  parameters: { docs: { ...ownFrame(900).docs, description: { story } } },
  render: ({ width }) => product(hash, { width: WIDTHS[width], height: 900, ...options }),
});

export const PublicLandingPage = page('#home', 'Introduces Faraway: hero, little moments, conversation, beyond the screen, Atlas, Our World, questions, closing. Section order and the full-screen hero are approved. The header carries the page’s anchors.');
export const Today = page('#today', 'The application shell: product header, compact title, one conversational entry, filters, two columns of cards. Every application page starts from this.');
export const AtlasMap = page('#atlas', 'Atlas of Play, map view. Only games with a supported place are on the map; the rest are in Browse and say so.');
export const AtlasBrowse = page('#atlas', 'The same data as cards. Search, kinds and filters hold between the two views.', { press: ['.ap-view:not([aria-pressed=true])'] });
export const OurWorldStoryTrail = page('#world', 'A picture book: the doorway, the friends, the six draft chapters in reading order. The preschool recording is labelled as a story of its own.');
export const MyFarawayEmpty = page('#my', 'A family’s own shelf before anything is on it. Favourites live in this browser only, and the page says so.');
export const MyFarawayCollection = page('#my', 'With two favourites and an intention. This story’s data is its own and is removed with it.', { seed: { saved: ['colours', 'moon'], age: 4, intention: 'Discover a Sunday game', rhythm: 'Once a week' } });
export const ConversationOverThePage = page('#today', 'The one conversation, opened from an application page. From here: a personal session (Train trip) and the creative workspace (Birthday, then the pirate adventure).', { press: ['#nav-ask'] });

// The worked example of docs/design-system.md ("A new screen, from start to end"). Not a page of the product.
export const ANewScreen = {
  name: 'A new screen (worked example)',
  argTypes: { width: { table: { disable: true } } },
  parameters: { docs: { ...ownFrame(760).docs, description: { story: 'An example, not a page of the product: two real experiences under a new heading, built from the type styles, the card grid and `experiences.card()`. The steps are in `docs/design-system.md`. The player is simulated.' } } },
  render: () => {
    const screen = html(`<main class="app-route"><section class="wrap app-intro">
      <p class="eyebrow ts-label">Example</p>
      <h1>A quiet <em>quarter of an hour.</em></h1>
      <p class="ts-lede">Two things to do side by side, without much to prepare.</p>
    </section>
    <section class="wrap app-discover" aria-labelledby="ready-now"><h2 class="ts-h3" id="ready-now">Ready now</h2><ul class="app-grid">${['moon', 'market'].map((id) => experiences().card(id)).join('')}</ul></section></main>`);
    play(screen, fixturePlayer());
    return screen;
  },
  play: async ({ canvasElement }) => {
    const [first, second] = canvasElement.querySelectorAll('.moment-foot');
    await userEvent.click(first);
    await expect(first).toHaveAccessibleName(/^Pause /);
    await userEvent.click(second);
    await expect(first.closest('.app-card').dataset.state).toBe('idle'); // one player: the second took over
    await expect(second).toHaveAccessibleName(/^Pause /);
    await userEvent.click(second);
  },
};
