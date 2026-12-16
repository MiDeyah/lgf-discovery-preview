import { expect, userEvent, within } from 'storybook/test';
import { fragment, html, row, specimen, stack, ui } from '../lib/harness.js';

export default { title: 'Components', parameters: { controls: { disable: true } } };

const FILTER = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/><circle cx="9" cy="8" r="2.6" style="fill:var(--surface-page)"/><circle cx="15" cy="16" r="2.6" style="fill:var(--surface-page)"/></svg>';

export const Buttons = {
  parameters: { world: 'paper', docs: { description: { story: 'Paper World. One primary action per view; everything else is quieter. The conversational call to action has its own story.' } } },
  render: () => stack(
    specimen('.btn.primary — the one thing to do', row('<button class="btn primary" type="button">Find something to enjoy</button>', '<button class="btn primary" disabled type="button">Not available</button>')),
    specimen('.btn — its quieter neighbour on the older pages', row('<button class="btn" type="button">Open print booklet</button>')),
    specimen('.fw-chip--icon — a tool', row(`<button class="fw-chip fw-chip--icon" type="button">${FILTER}Filters</button>`)),
    specimen('.fw-chip--ink — after a question that says what goes', row('<button class="fw-chip fw-chip--ink" type="button">Reset everything</button>', '<button class="fw-chip" type="button">Cancel</button>')),
    specimen('.fw-text-action — words that do something; a line at rest where they stand alone', row('<button class="fw-text-action" type="button">Details</button>', '<button class="fw-text-action" style="--underline-rest:rgba(23,63,182,.35)" type="button">Clear search and filters</button>')),
    specimen('.fw-icon-button — 44px, always named', row('<button aria-label="Close" class="fw-icon-button" type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>')),
  ),
};
export const ConversationalCallToAction = {
  parameters: { world: 'conversation', docs: { description: { story: '`.fw-cta`. Conversational World only: “Just tell Faraway.”, the Ask Faraway panels, the closing. On paper its sun pill would compete with the cobalt action.' } } },
  render: () => stack(fragment('.talk-slot .fw-cta'), fragment('.closing-cta')),
};
export const ChoicePills = {
  parameters: { world: 'paper' },
  render: () => {
    const group = fragment('#today-filters');
    group.addEventListener('click', (event) => { const chosen = event.target.closest('.fw-chip'); if (chosen) for (const chip of group.querySelectorAll('.fw-chip')) chip.setAttribute('aria-pressed', String(chip === chosen)); });
    group.querySelectorAll('.fw-chip').forEach((chip, i) => chip.setAttribute('aria-pressed', String(i === 0)));
    return group;
  },
  play: async ({ canvasElement }) => {
    const quiet = within(canvasElement).getByRole('button', { name: 'Quiet moments' });
    await userEvent.click(quiet);
    await expect(quiet).toHaveAttribute('aria-pressed', 'true');
    await expect(canvasElement.querySelectorAll('[aria-pressed=true]')).toHaveLength(1);
  },
};
export const ChoicesWithOneAnswer = {
  parameters: { world: 'paper', docs: { description: { story: 'Family intention: native radios inside the pill, so the arrow keys and the form work as everywhere.' } } },
  render: () => html(`<fieldset class="mi-set"><legend class="ms-heading">Our rhythm</legend><div class="mi-options">${['Whenever it feels right', 'Every other day', 'Once a week', 'At bedtime'].map((v, i) => `<label class="mi-option fw-chip"><input${i ? '' : ' checked'} name="sb-rhythm" type="radio" value="${v}"/><span>${v}</span></label>`).join('')}</div></fieldset>`),
};
export const SegmentedControl = {
  parameters: { world: 'paper', docs: { description: { story: 'Map or Browse: two views of the same thing. In the workspace on phones the conversation has its own (`.convo-switch`).' } } },
  render: () => fragment('.ap-views'),
};
export const Fields = {
  parameters: { world: 'paper' },
  render: () => {
    const search = fragment('.ap-search'); search.style.width = '100%';
    const narrow = fragment('.ap-search');
    const phone = html('<div class="sb-narrow"></div>'); phone.append(narrow);
    const wide = html('<div style="width:min(100%,560px)"></div>'); wide.append(search);
    return stack(specimen('Search: labelled for assistive technology, the hint is only a hint', wide), specimen('Where the hint does not fit it ends on an ellipsis', phone));
  },
};
export const ConversationField = {
  parameters: { world: 'conversation', docs: { description: { story: 'The conversation’s one field. “Prepared examples only” stays next to it while the preview is scripted.' } } },
  render: () => html('<form class="convo-form" onsubmit="return false"><input aria-label="Tell Faraway in a few words" class="convo-input" maxlength="240" placeholder="Type a few words"/><button aria-label="Send" class="convo-send" type="submit"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 18.5v-13M6.5 11 12 5.5l5.5 5.5"/></svg></button></form>'),
};
export const StatusAndReview = {
  parameters: { world: 'paper', docs: { description: { story: 'A state of review is said in plain words next to what it is about, never by colour alone and never hidden.' } } },
  render: () => stack(
    specimen('A world in development (.wp-status, index.html)', fragment('.wp-status')),
    specimen('A research record (.xd-notice, in the detail)', '<p class="xd-notice"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M15.7 3.6a2.2 2.2 0 0 1 3.1 0l1.6 1.6a2.2 2.2 0 0 1 0 3.1L9.6 19.1l-5.1 1.4a.8.8 0 0 1-1-1l1.4-5.1Z"/></svg><span><strong>Sources checked · review open</strong> A reader who grew up with this game has not reviewed it yet.</span></p>'),
    specimen('Something was removed, with the way back (.my-feedback)', '<div class="my-feedback" role="status"><p class="my-feedback-text">Mallow’s Missing Moon removed from your favourites.</p><button class="my-undo fw-text-action" type="button">Undo</button></div>'),
    specimen('Nothing here (.app-empty)', '<div class="app-empty" style="width:min(100%,520px)"><p class="ts-h4">Nothing here yet.</p><p>There are no quiet moments in this preview. Try another kind, or tell Faraway what you have in mind.</p><button class="fw-chip" type="button">Show all experiences</button></div>'),
  ),
};
export const Disclosure = {
  parameters: { world: 'paper', docs: { description: { story: 'Native details and summary. What a grown-up must know before starting is never folded away.' } } },
  render: () => { const list = document.createElement('div'); list.className = 'faq'; list.style.width = 'min(100%, 46rem)'; const faq = fragment('.faq-list'); [...faq.children].slice(3).forEach((item) => item.remove()); list.append(faq); return list; },
  play: async ({ canvasElement }) => {
    const first = canvasElement.querySelector('summary');
    await userEvent.click(first);
    await expect(first.parentElement.open).toBe(true);
  },
};
export const ProgressAndSeek = {
  parameters: { world: 'paper', docs: { description: { story: 'Two native ranges with the same job. The player’s is drawn (`.layer-seek`), the stage’s uses the system control in cobalt (`.xs-seek`). Both say “1:24 of 5:38”. Kept apart on purpose until the playback review; see the consolidation report.' } } },
  render: () => stack(
    specimen('.layer-seek', '<div class="layer-seek" style="width:min(80vw,420px)"><input aria-label="Seek" aria-valuetext="1:24 of 5:38" max="1000" min="0" step="1" style="--p:24.8%" type="range" value="248"/></div>'),
    specimen('.xs-seek', '<div style="width:min(80vw,420px)"><input aria-label="Position in The Forest of Lost Colours" aria-valuetext="1:24 of 5:38" class="xs-seek" max="1000" min="0" type="range" value="248"/></div>'),
  ),
};
export const ActionDisc = {
  parameters: { world: 'paper', docs: { description: { story: '`FarawayUI.disc()`. The sign of every action; its size is `--disc`. Cobalt at rest, ink with a pause while it plays, an arrow where it leads on.' } } },
  render: () => row(
    specimen('rest', `<div class="moment" data-state="idle" style="--disc:44px">${ui.disc()}</div>`),
    specimen('playing', `<div class="moment" data-state="playing" style="--disc:44px">${ui.disc()}</div>`),
    specimen('onward', `<div class="moment" style="--disc:44px">${ui.disc({ go: true })}</div>`),
    specimen('--disc: 64px', `<div class="moment" data-state="idle" style="--disc:64px">${ui.disc()}</div>`),
  ),
};
