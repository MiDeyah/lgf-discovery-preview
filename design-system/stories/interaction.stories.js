import { expect, userEvent, waitFor } from 'storybook/test';
import { html, mountDetail, onCleanUp, ownFrame, product } from '../lib/harness.js';

export default { title: 'Interaction patterns', parameters: { world: 'paper' } };

const ids = { 'The Forest of Lost Colours': 'colours', 'Mallow’s Missing Moon': 'moon', 'Finch at the Fruit Market': 'market' };
export const ExperienceDetailOverlay = {
  args: { experience: 'The Forest of Lost Colours', saved: false },
  argTypes: { experience: { control: 'select', options: Object.keys(ids) }, saved: { control: 'boolean' } },
  parameters: { ...ownFrame(760), docs: { ...ownFrame(760).docs, description: { story: 'The production module with the real content model. What to prepare stands above the fold and before Play. Play starts the fixture and turns the detail into the stage, as in the product. Escape, the close button and the backdrop leave it.' } } },
  render: ({ experience, saved }) => {
    const box = html('<div class="sb-stack"><button class="btn" type="button">Details</button></div>');
    const open = box.querySelector('button');
    const { open: show } = mountDetail({ id: ids[experience], saved: saved ? [ids[experience]] : [] });
    open.addEventListener('click', () => show(open));
    queueMicrotask(() => open.click());
    return box;
  },
  play: async ({ canvasElement, args }) => {
    const panel = document.querySelector('#experience-detail .xd-panel');
    await waitFor(() => expect(panel).toHaveAccessibleName(args.experience));
    await expect(panel.querySelector('.xd-before')).toBeVisible();
    await expect(canvasElement.closest('#storybook-root') ?? canvasElement).toHaveProperty('inert', true);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.querySelector('#experience-detail').hidden).toBe(true));
    await expect(document.activeElement).toHaveTextContent('Details');
    canvasElement.querySelector('button').click();
  },
};
export const ResearchRecord = {
  parameters: { ...ownFrame(760), controls: { disable: true }, docs: { ...ownFrame(760).docs, description: { story: 'The product page at an Atlas game: sources, review state and how to play, kept apart from released experiences.' } } },
  render: () => product('#atlas/gonggi', { height: 760 }),
};
export const PortalNavigation = {
  parameters: { flush: true, ...ownFrame(820), controls: { disable: true }, docs: { ...ownFrame(820).docs, description: { story: 'Integration: the real page with its menu opened. “What would you like to do?” and five equal answers. Tab stays in the bar and the menu, Escape returns to the menu button.' } } },
  render: () => product('#today', { height: 820, press: ['#menu'] }),
};
export const Filters = {
  parameters: { flush: true, ...ownFrame(820), controls: { disable: true }, docs: { ...ownFrame(820).docs, description: { story: 'Integration: Today with its filter panel open. Categories are always visible; the age sits behind Filters and shows as a badge once chosen.' } } },
  render: () => product('#today', { height: 820, press: ['#today-filter-toggle'] }),
};
export const SettingsSheet = {
  parameters: { flush: true, ...ownFrame(820), controls: { disable: true }, docs: { ...ownFrame(820).docs, description: { story: 'Integration: My Faraway’s Settings on the shared layer. Export is a file on this device, not a backup; reset asks first.' } } },
  render: () => product('#my', { height: 820, seed: { saved: ['moon'], age: 4, intention: 'Discover a Sunday game', rhythm: 'Once a week' }, press: ['.my-settings'] }),
};
export const FamilyIntention = {
  parameters: { flush: true, ...ownFrame(820), controls: { disable: true }, docs: { ...ownFrame(820).docs, description: { story: 'Integration: the intention editor. An idea to come back to, not a goal: no reminder, no streak, and it can be removed.' } } },
  render: () => product('#my', { height: 820, press: ['#route-my [data-my-intention]'] }),
};
export const MapMarkersAndCard = {
  parameters: { controls: { disable: true }, docs: { description: { story: 'The production map module (assets/atlas-map.js) with its five verified games. One radio group: Tab enters on the chosen game, the arrow keys move west and east. It never traps the page’s scroll.' } } },
  render: () => {
    const root = html('<div></div>');
    const { atlas } = window.FARAWAY;
    const games = atlas.map.games.map((id) => atlas.activities.find((a) => a.id === id)).filter((a) => a?.map);
    const map = window.FarawayAtlasMap.mount(root, { games, selected: atlas.map.selected, art: window.FarawayAtlasMap.art });
    onCleanUp(() => map?.destroy?.());
    return root;
  },
  play: async ({ canvasElement }) => {
    const chosen = () => canvasElement.querySelector('.atlas-spot[aria-checked=true]');
    const before = chosen().getAttribute('aria-label');
    chosen().focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(chosen().getAttribute('aria-label')).not.toBe(before));
  },
};
export const NothingMatches = {
  parameters: { controls: { disable: true }, docs: { description: { story: 'What a search without a result says, and the ways on. Copy from the Atlas.' } } },
  render: () => html('<div class="app-empty ap-empty" style="width:min(100%,560px)"><p class="ts-h4">Nothing matches yet.</p><p>No game or activity matches your search and filters.</p><div class="ap-empty-actions"><button class="fw-chip" type="button">Clear search and filters</button></div></div>'),
};
