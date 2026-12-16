import '../design-system/lib/stories.css';
import { cleanUp } from '../design-system/lib/harness.js';

/** @type {import('@storybook/html-vite').Preview} */
export default {
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true, sort: 'requiredFirst' },
    a11y: { test: 'todo' },
    viewport: {
      options: {
        w320: { name: 'Narrow phone 320', styles: { width: '320px', height: '640px' }, type: 'mobile' },
        w390: { name: 'Phone 390', styles: { width: '390px', height: '844px' }, type: 'mobile' },
        w768: { name: 'Tablet 768', styles: { width: '768px', height: '1024px' }, type: 'tablet' },
        w1440: { name: 'Desktop 1440', styles: { width: '1440px', height: '900px' }, type: 'desktop' },
      },
    },
    backgrounds: { disabled: true },
  },
  globalTypes: {
    world: {
      description: 'The production themes (ds/tokens.css, data-world)',
      toolbar: { title: 'World', icon: 'globe', dynamicTitle: true, items: [{ value: 'paper', title: 'Paper World' }, { value: 'conversation', title: 'Conversational World' }] },
    },
  },
  initialGlobals: { world: 'paper' },
  // Every story starts from nothing and leaves nothing: layers, audio, storage, inert page parts.
  beforeEach: () => { cleanUp(); return cleanUp; },
  decorators: [(story, { parameters, globals }) => {
    const ground = document.createElement('div');
    ground.className = `sb-world${parameters.flush ? ' sb-world--flush' : ''}`;
    // A part that belongs to one world says so (parameters.world); the switch then has no effect.
    ground.dataset.world = parameters.world ?? globals.world;
    const content = story();
    if (typeof content === 'string') ground.innerHTML = content; else ground.append(content);
    return ground;
  }],
};
