/* Faraway design system — the Conversational Orb's state (Refinement 14.2; its own module since 12).
   One orb, five states, one door. The artwork is the page's .orb-art (two WebP layers); the look of
   each state is in conversation.css ("Orb states"). Contract: docs/conversational-orb.md.

   const orb = createFarawayOrb(box);   box: an element that holds an .orb-art
     orb.setState(name) -> name         unknown names fall back to 'ready'; every change clears the level
     orb.setLevel(0…1) -> level         listening and speaking only; NaN, Infinity, text -> 0; clamped
     orb.state, orb.level, orb.states

   The public preview only ever shows "ready": no microphone, no processing, no speech. A level is a
   real input or output level, supplied by a voice layer. Nothing here invents one. */
(() => {
  'use strict';
  const STATES = Object.freeze({
    ready: 'Waiting for a few words or a choice.',
    listening: 'Hearing a grown-up. Needs a real microphone; not used in this preview.',
    thinking: 'Working on a reply. Needs real processing; not used in this preview.',
    speaking: 'Saying a reply aloud. Needs real speech; not used in this preview.',
    paused: 'A voice turn held mid-way. Needs a real voice turn to hold; not used in this preview.',
  });
  // States in which --orb-level means something.
  const LEVEL_STATES = new Set(['listening', 'speaking']);

  window.createFarawayOrb = function createFarawayOrb(box) {
    // A level belongs to the turn that supplied it, so every change of state clears it.
    const setState = name => {
      const next = Object.hasOwn(STATES, name) ? name : 'ready';
      box.style.removeProperty('--orb-level');
      box.dataset.orbState = next;
      return next;
    };
    const setLevel = value => {
      if (!LEVEL_STATES.has(box.dataset.orbState)) return 0;
      const level = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
      box.style.setProperty('--orb-level', level.toFixed(3));
      return level;
    };
    setState('ready');
    return Object.freeze({
      setState,
      setLevel,
      states: STATES,
      get state() { return box.dataset.orbState; },
      get level() { return Number(box.style.getPropertyValue('--orb-level')) || 0; },
    });
  };
})();
