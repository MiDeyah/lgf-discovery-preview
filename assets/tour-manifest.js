/* Refinement 10 — Narrated Discovery 2.0: the chapter manifest of the "Meet Faraway" tour.

   One continuous recording (media/w10/tour.mp3). Every time below is in seconds of that file and was
   measured from it, never planned:
   - chapter.start: 0.25 s after the previous chapter's last word (ffmpeg silencedetect, -45 dB,
     0.45 s), so the page moves during the pause and the next chapter's first words meet its section;
   - chapter.speech: first and last word of the chapter (same measurement);
   - cue.at: the word the cue belongs to (ElevenLabs alignment of the take, + 0.6 s lead-in).
   Re-measure after any new take: see _review/narrated/components.md ("Updating the tour").

   section: a stable landing-page id. focus (optional): the part the narration names, which the
   page keeps fully in view where the section is taller than the screen. Nothing here depends on
   pixels or a viewport.
   cues: scoped visual cues, run by assets/tour.js through its own small handler table:
     kind 'accent' — a short emphasis that plays only when the narration reaches it while following;
     kind 'state'  — a selection (a slide, a game) that also holds after a seek inside the chapter. */
window.FARAWAY_TOUR = {
  id: 'tour',
  title: 'Meet Faraway',
  description: 'An audio-guided tour of Faraway.',
  path: 'media/w10/tour.mp3',
  duration: 92.21,
  status: 'Prototype narration for founder review',
  voice: {provider: 'ElevenLabs', name: 'Anne Marie – Warm & Engaging Narrator', id: 'auaFJTTQOO9J6Fpt05qJ', model: 'eleven_v4'},
  // Loudness of media/w10/tour.mp3 in 64 equal slices (RMS, square-root compressed, 0.2–1), for the hero pill.
  envelope: [.81,.85,.94,.94,.91,.87,.92,.87,.98,.58,.91,.87,.95,.96,.78,1,.93,.90,.75,.86,.69,.94,.79,.88,.92,.80,.86,.89,.75,.81,.98,.65,.95,.92,.86,.91,.75,.29,.84,.84,.90,.88,.92,.92,.93,.67,.85,.88,.96,.92,.81,.99,.90,.46,.91,.83,.82,.97,.99,.90,.87,.76,.91,.20],
  chapters: [
    {
      id: 'welcome', label: 'Welcome', section: 'hero', start: 0, speech: [0.66, 13.53],
      text: "Hello, I'm Faraway. Growing up is an adventure, and some of its best moments happen when we're together. I'm here to help you find little things to share with your children, without spending your whole day getting ready.",
    },
    {
      id: 'moments', label: 'Little moments', section: 'ready', focus: '#ready .moment-title', start: 13.78, speech: [15.02, 28.44],
      text: "Maybe you're making dinner, looking for something to do on a rainy afternoon, or planning a long journey. You'll find stories, songs, games and little adventures for moments just like these. Pick one that fits your day.",
      cues: [
        {at: 15.76, kind: 'accent', run: 'moment', target: 'quiet', hold: 1.8},     // "making dinner"
        {at: 18.28, kind: 'accent', run: 'moment', target: 'together', hold: 1.8},  // "rainy afternoon"
        {at: 20.36, kind: 'accent', run: 'moment', target: 'going', hold: 1.8},     // "a long journey"
      ],
    },
    {
      id: 'ideas', label: 'Your own ideas', section: 'how-it-works', focus: '#how-it-works .talk-slot', start: 28.69, speech: [30.04, 41.34],
      text: "And if you have something different in mind, tell me about it. Try a short conversation, and see how we could find an idea that fits your family, change something you like, or imagine something new together.",
      cues: [
        {at: 30.04, kind: 'accent', run: 'orb', hold: 2.6},                         // "And if you have something different in mind"
        {at: 33.24, kind: 'accent', run: 'invite', hold: 2.6},                      // "Try a short conversation"
      ],
    },
    {
      id: 'beyond', label: 'Beyond the screen', section: 'beyond', focus: '#beyond .beyond-slide.is-current .beyond-card', start: 41.59, speech: [42.87, 53.32],
      text: "The best part happens away from the screen. A story can become a treasure hunt, a few printed cards can become a game, and a little idea can become something you make together.",
      cues: [
        {at: 41.59, kind: 'state', run: 'slide', target: 0},                        // Woodland Treasure Hunt
        {at: 47.88, kind: 'state', run: 'slide', target: 1},                        // "a few printed cards": Animal Window Pairs
      ],
    },
    {
      id: 'atlas', label: 'A world of play', section: 'atlas-of-play', focus: '[data-atlas-map] .atlas-stage', start: 53.57, speech: [54.81, 65.44],
      text: "Children play in wonderfully different ways around the world. In the Atlas of Play, you can discover games and playful traditions, and bring a little of that curiosity into your own home.",
      cues: [
        {at: 53.57, kind: 'state', run: 'game', target: 'ampe'},                    // the map's verified default
        {at: 58.52, kind: 'accent', run: 'marker', hold: 2},                        // "In the Atlas of Play"
      ],
    },
    {
      id: 'friends', label: 'Familiar friends', section: 'our-world', focus: '.world-hello[data-character="finch"]', start: 65.69, speech: [66.92, 76.99],
      text: "And here are Finch and Mallow, two little friends from our world. Get to know them through stories and adventures. Come back to your favourites whenever you like. There's no schedule to keep.",
      cues: [
        {at: 67.80, kind: 'accent', run: 'friend', target: 'finch', hold: 1.8},     // "Finch"
        {at: 68.36, kind: 'accent', run: 'friend', target: 'mallow', hold: 1.8},    // "Mallow"
      ],
    },
    {
      id: 'next', label: 'Your next adventure', section: 'closing', start: 77.24, speech: [78.49, 90.43],
      text: "A small moment or a big occasion, it's up to you. Find something ready to enjoy, or tell me what you're imagining. Less preparation, more time together. Let's go Faraway.",
    },
  ],
};
