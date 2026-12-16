/* Faraway — the prepared experiences as the product shows them (Refinement 12; until then in app.js).
   The editorial layer of Today and the Experience Detail (Refinements 13.1, 13.1.1) over the real
   data: titles, art and why from data.js; lengths, transcripts and downloads from media-catalog.js;
   what the grown-up does and prepares, written here. Nothing in it is new content. The product
   (app.js) and the design system's stories read the same functions, so neither keeps its own copy.

   const experiences = createFarawayExperiences({data, media, href, isSaved});
     data, media   window.FARAWAY, window.FARAWAY_MEDIA
     href(path)    the published address of a file;  isSaved(id)  is it a favourite?
   experiences.byId            the experiences with their real length and chapters
   experiences.copy            card copy of the three prepared recordings: colours, moon, market
   experiences.detailCopy      their preparation, safety and extension
   experiences.model(id)       the Experience Detail's model (experience-detail.js documents it)
   experiences.card(id, ctx)   the Experience Card (ds/ui.js); ctx is the page its Details opens on
   experiences.chapterTeasers  one sentence for each of Our World's draft chapters
   experiences.travelPack()    the travel pack's card;  experiences.moonSample(href)  Our World's */
(() => {
  'use strict';
  const ui = window.FarawayUI;

  window.createFarawayExperiences = function createFarawayExperiences({data, media = {}, href = path => path, isSaved = () => false}) {
    const tracks = media.tracks || {};
    const files = media.files || {};
    const marketGuide = media.marketGuide || [];
    const E = Object.assign(Object.create(null), Object.fromEntries(data.experiences.map(e => {
      const track = tracks[e.id];
      return [e.id, {...e, duration: track?.duration ?? 0, chapters: track?.chapters ?? []}];
    })));
    const artMap={'atlas-peteca':'atlas/game-peteca','atlas-ampe':'atlas/game-ampe','atlas-lagori':'atlas/game-lagori','atlas-gonggi':'atlas/game-gonggi',compass:'star',book:'finch',key:'star',star:'star',forest:'leaf-grove',portal:'faraway-cover','wave-crossing':'studio-ocean','key-nook':'key-nook','treasure-hunt':'faraway-cover'};
        const art = n => `assets/${artMap[n]||(['faraway-cover','leaf-grove','studio-forest','finch','mallow','studio-ocean','studio-cosmic','key-nook','star','faraway-kit-concept','quick-play-photo'].includes(n)?n:'star')}.webp`;

    const copy = {
      colours: {icon: 'together', type: 'Play together', copy: 'Find colours, copy movements and bring a forest back to life.', action: 'Play', involve: 'Join in', note: 'A grown-up joins in. Find a clear, safe space first: no running or climbing.'},
      moon: {icon: 'listen', type: 'Quiet listening', copy: 'A gentle little mystery and a journey through the forest.', action: 'Listen', involve: 'Stay nearby', note: 'A grown-up stays nearby.'},
      market: {icon: 'language', type: 'Family language', copy: 'Name, count and imagine fruit in your family’s language.', action: 'Play', involve: 'Join in with your words', note: 'A grown-up joins in and says the words in your family’s language. No eating is needed.'},
    };

    // Preparation, safety and what may follow, per experience. Copy is the brief's editorial layer.
    const detailCopy = {
      colours: {
        prepare: 'A little room to move', primary: 'Play adventure',
        before: ['Find a clear, safe space and stay with your child. Use things already within reach or simply imagine them. No running or climbing.'],
        extend: 'Make a picture of your own colourful forest. No materials needed if you prefer to imagine it.',
        items: () => files.forestColouring ? [{title: 'Forest colouring page', text: 'An optional creative activity · PDF', href: href(files.forestColouring), download: true}] : [],
      },
      moon: {
        prepare: 'No preparation', primary: 'Listen to the story',
        before: ['Stay nearby while your child listens, eyes open or closed. Nothing is needed; paper and chunky crayons are optional for afterwards.'],
        extend: 'Draw a funny moon, or imagine another little story together.',
        items: () => files.moonArt ? [{title: 'Mallow’s paper moon', text: 'The picture from the story · Opens in a new tab', href: href(files.moonArt), external: true, icon: 'go'}] : [],
      },
      market: {
        prepare: 'No preparation', primary: 'Play adventure',
        before: ['You say the words: choose a fruit you know and name it in your family’s language. The recording itself is in English.',
          'Pictures or imagination are enough. No eating is needed; you handle any real food, cutting and allergies.'],
        extend: 'Repeat a favourite fruit word at snack time, or make it a little family language ritual.',
        items: () => [],
        guide: () => {
          const parts = marketGuide;
          return parts.length ? {summary: 'Home-language guide for grown-ups', intro: 'Use words you already speak at home. The language drafts are awaiting native review.', parts} : null;
        },
      },
    };

    const minutes = id => Math.round((tracks[id]?.duration || E[id]?.duration || 0) / 60);
    function model(id) {
      const e = E[id], c = copy[id] || {}, d = detailCopy[id] || {}, track = tracks[id];
      const minutes = Math.round((track?.duration || e.duration) / 60);
      const why = String(e.why || '').replace(/\s*\(R[^)]*\)/g, '').trim();
      const items = d.items?.() || [];
      const guide = d.guide?.() || null;
      return {
        id, trackId: id, kind: c.icon, title: e.title,
        description: c.copy || e.blurb,
        art: {src: href(track?.art || art(e.art))},
        type: c.icon ? {icon: ui.icon[c.icon], label: c.type} : null,
        meta: [`${minutes} min`, c.involve, d.prepare, 'Ages 3–5 (draft)'].filter(Boolean),
        before: d.before ? {heading: 'Before you begin', text: d.before} : null,
        related: d.extend || items.length || guide ? {heading: 'Make a little more of it.', text: d.extend, items, guide} : null,
        transcript: track && e.chapters.length ? {summary: 'Read the transcript', note: 'Pauses are optional. Follow at your own pace.', chapters: e.chapters} : null,
        about: why ? {summary: 'About this experience', text: [`What it supports: ${why}`], note: 'Draft notes for grown-ups, not yet reviewed. Ages 3 to 5 is draft guidance. There is no score and nothing to finish.'} : null,
        actions: {
          primary: {kind: 'play', trackId: id, label: d.primary || c.action || 'Play', time: `${minutes} min`, meta: c.involve, note: c.note},
          save: {saved: isSaved(id)},
          download: track ? {href: href(track.download || track.path), filename: `Faraway-${id}.mp3`} : null,
          restart: true,
        },
        status: track ? '' : 'Audio unavailable in this copy.',
      };
    }

    // The card plays in place; Details opens the preparation, the transcript and the stage.
    function card(id, ctx = 'today', {tools = ''} = {}) {
      const e = E[id], c = copy[id];
      return ui.experienceCard({
        kind: c.icon,
        art: {src: href(art(e.art)), width: 1280, height: 714},
        type: {icon: ui.icon[c.icon], label: c.type},
        title: e.title,
        copy: c.copy,
        action: {label: c.action, play: {trackId: id, time: `${minutes(id)} min`, involve: c.involve, note: c.note}},
        details: {href: `#${ctx}/${id}`},
        tools,
      });
    }
    const travelPack = () => ui.experienceCard({
      kind: 'travel',
      art: {src: href(art('faraway-cover')), width: 1280, height: 714},
      type: {icon: ui.icon.travel, label: 'Travel pack'},
      title: 'Little railway explorers',
      copy: 'Stories and activities to take along on your next journey.',
      action: {label: 'Explore the pack', href: '#train', meta: 'Prepare before travelling', name: 'Explore the pack: Little railway explorers. Prepare before travelling.'},
    });
    const moonSample = detailHref => ui.experienceCard({
      kind: 'listen',
      className: 'wp-story-card',
      beside: 'wp-story-body',
      art: {src: href(art(E.moon.art)), width: 1280, height: 714, lazy: true},
      type: {icon: ui.icon.listen, label: 'Preschool audio sample · Ages 3–5'},
      title: E.moon.title,
      copy: 'A gentle moon mystery to listen to together. A story of its own, not one of the six chapters below.',
      action: {label: 'Listen', play: {trackId: 'moon', time: `${minutes('moon')} min`, involve: 'Stay nearby', note: 'A preschool audio sample. A grown-up stays nearby.'}},
      details: {href: detailHref},
    });

    /* One sentence each, taken from the authored story text (data.js world.chapters[].story): no new
       events, no endings. Editorial layer, as the card copy above. */
    const chapterTeasers = {
      'LGF-CH01': 'Finch finds a little blue door on a piece of paper, and Mallow has an idea about what opens it.',
      'LGF-CH02': 'A postcard has slipped out of Finch’s satchel, and Mallow remembers three signs along the way.',
      'LGF-CH03': 'In Lantern Grove, Finch and Mallow want to mark the way with paper lanterns made of colours.',
      'LGF-CH04': 'Finch and Mallow are planning a pretend picnic on Echo Path, which loves gentle rhythms and stories.',
      'LGF-CH05': 'Mallow keeps a shelf for memories, not valuables, and Finch wants to label three discoveries.',
      'LGF-CH06': 'Finch spots another blue doorway in the corner of the map. There is no picture inside it yet.',
    };

    return Object.freeze({byId: E, art, chapterTeasers, copy, detailCopy, minutes, model, card, travelPack, moonSample});
  };
})();
