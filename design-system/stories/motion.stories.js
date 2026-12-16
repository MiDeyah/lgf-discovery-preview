import { experiences, fixturePlayer, fragment, html, play } from '../lib/harness.js';

export default { title: 'Motion', parameters: { world: 'paper', controls: { disable: true } } };

export const DurationsAndEasing = {
  parameters: { docs: { description: { story: 'Press Play. One curve for everything that arrives, `--ease-out`; leaving is quicker than arriving. With reduced motion the squares do not travel.' } } },
  render: () => {
    const rows = [['--dur-press', 'A press'], ['--dur-state', 'A colour, a border, a line under a word'], ['--dur-move', 'A disc, an arrow, a doorway lifting'], ['--dur-picture', 'A picture in its doorway']];
    const box = html(`<div><button class="btn" type="button">Play</button><table class="sb-table" style="margin-top:20px"><tbody>${rows.map(([n, use]) => `<tr><td style="width:220px"><code>${n}</code> ${getComputedStyle(document.documentElement).getPropertyValue(n)}<br>${use}</td><td><i data-dur="${n}" style="display:block;width:36px;height:36px;border-radius:10px;background:var(--action)"></i></td></tr>`).join('')}</tbody></table></div>`);
    box.querySelector('button').addEventListener('click', () => {
      if (window.FarawayLayer.reduced()) return;
      const style = getComputedStyle(document.documentElement);
      for (const i of box.querySelectorAll('[data-dur]')) i.animate([{ transform: 'none' }, { transform: 'translateX(240px)' }], { duration: parseFloat(style.getPropertyValue(i.dataset.dur)) * 1000, easing: style.getPropertyValue('--ease-out'), fill: 'forwards' });
    });
    return box;
  },
};
export const OrganicLine = {
  parameters: { docs: { description: { story: 'The crayon line under the header’s and footer’s links: drawn from the left on hover and focus, there at rest for the current place.' } } },
  render: () => { const nav = fragment('.nav-app'); nav.style.display = 'flex'; nav.querySelector('a').setAttribute('aria-current', 'page'); return nav; },
};
export const PlayingPicture = {
  parameters: { docs: { description: { story: 'While a card plays, its picture breathes (4s, 2.5%) and the sun line grows. The quiet stage has neither: there, nothing asks to be watched. Simulated state.' } } },
  render: () => {
    const list = html(`<ul class="sb-grid-2" style="width:min(100%,520px)">${experiences().card('moon')}</ul>`);
    play(list, fixturePlayer({ trackId: 'moon', state: 'playing', position: 141 }));
    return list;
  },
};
