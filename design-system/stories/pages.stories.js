import { ownFrame, product } from '../lib/harness.js';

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
