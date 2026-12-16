/* Faraway design system — play controls in place (Refinement 12; until then registerMoments and
   syncMoments in app.js). Every disc that plays a recording where it stands (a card's footer, a
   listen pill, the detail's action) is registered here and mirrors the one shared player: its word,
   its accessible name, its time, its progress line. It owns no audio and keeps no state of its own.

   const moments = createFarawayMoments({describe, read, toggle});
     describe(id) -> {available, name, duration}    the recording
     read(id) -> {state, position, duration}        idle | playing | paused | ended, from the player
     toggle(id, button)                             play, pause, resume or replay
   moments.register(buttons)   buttons with data-moment (ds/ui.js writes them); buttons that have left
                               the page are dropped, so lists can be redrawn freely
   moments.sync()              after every change of the player */
(() => {
  'use strict';
  const clock = s => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, '0')}`;
  const length = s => s < 90 ? `${Math.round(s)} sec` : `${Math.round(s / 60)} min`;
  const spoken = s => s < 90 ? `${Math.round(s)} seconds` : `${Math.round(s / 60)} minutes`;

  window.createFarawayMoments = function createFarawayMoments({describe, read, toggle}) {
    const entries = [];

    function register(buttons) {
      for (let i = entries.length - 1; i >= 0; i--) if (!entries[i].button.isConnected) entries.splice(i, 1);
      for (const button of buttons) {
        const id = button.dataset.moment;
        const {available, name, duration} = describe(id);
        const item = button.closest('.moment, [data-moment-item]') || button;
        const time = button.querySelector('.moment-time');
        // A card's footer and a listen pill show the length at rest and the elapsed time in use.
        const showsLength = button.classList.contains('moment-foot') || button.hasAttribute('data-length');
        if (!available) {
          button.disabled = true;
          time.textContent = 'Unavailable';
        }
        const meta = button.querySelector('.moment-meta')?.textContent || '';
        const note = button.dataset.note || '';
        entries.push({id, button, item, name, duration, time, idle: button.dataset.label, rest: showsLength ? length(duration) : '',
          about: [meta, note].filter(Boolean).join('. ').replace(/\.?$/, '.'),
          label: button.querySelector('.moment-label'), progress: item.querySelector('.moment-progress'), state: ''});
        // Focus stays on the button: it is the player, so play, pause and resume all happen here.
        button.addEventListener('click', () => toggle(id, button));
      }
      sync();
    }

    function sync() {
      for (const entry of entries) {
        const {id, button, item, name} = entry;
        if (button.disabled) continue;
        const {state, position = 0, duration = entry.duration} = read(id);
        const share = state === 'ended' ? 1 : duration ? Math.min(1, position / duration) : 0;
        entry.progress?.style.setProperty('--p', share.toFixed(4));
        entry.time.textContent = state === 'idle' || state === 'ended' ? entry.rest : clock(position);
        if (state === entry.state) continue;
        entry.state = state;
        item.dataset.state = state;
        const words = {
          idle: [entry.idle, `${entry.idle}: ${name}, ${spoken(entry.duration)}. Plays here. ${entry.about === '.' ? '' : entry.about}`.trim()],
          playing: ['Pause', `Pause ${name}`],
          paused: ['Resume', `Resume ${name}`],
          ended: [entry.idle, `${entry.idle} again: ${name}`],
        }[state];
        entry.label.textContent = words[0];
        button.setAttribute('aria-label', words[1]);
      }
    }

    return Object.freeze({register, sync});
  };
})();
