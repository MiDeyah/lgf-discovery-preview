/* Faraway design system — shared markup (Refinement 12). Small renderers for the parts several
   surfaces build: they return HTML strings, hold no state and attach no listeners. Playback state is
   put on the result by ds/moments.js; clicks belong to the host.

   FarawayUI.esc(value)                  text, safe in HTML
   FarawayUI.icon                        inner SVG of the shared icons (24 × 24)
   FarawayUI.disc({go})                  the action disc: play and pause, or the onward arrow
   FarawayUI.typeLine({icon, label})     "♪ Quiet listening": the line above a card's title
   FarawayUI.actionFoot({...})           disc, action and what it takes: one button or link
   FarawayUI.listenPill({...})           a short recording, played where it stands
   FarawayUI.experienceCard({...})       the Experience Card with its footer
   FarawayUI.chapterDoorway({...})       a story chapter: picture, number, title, one sentence
   FarawayUI.mount(root)                 fills every [data-fw-listen] placeholder in root
   Styles: ds/components.css (pill, disc), ready.css and app.css (card). Stories: design-system/. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const icon = Object.freeze({
    play: '<path d="M8.5 6.2v11.6a.8.8 0 0 0 1.2.7l9.3-5.8a.8.8 0 0 0 0-1.4L9.7 5.5a.8.8 0 0 0-1.2.7Z"/>',
    pause: '<rect height="13" rx="1.2" width="3.6" x="7" y="5.5"/><rect height="13" rx="1.2" width="3.6" x="13.4" y="5.5"/>',
    go: '<path d="M5 12h12.5M12.5 6.5 18 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2"/>',
    heart: '<path d="M12 20.2s-7.8-4.6-7.8-10.1A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 7.8 2.7c0 5.5-7.8 10.1-7.8 10.1Z"/>',
    // What kind of experience it is.
    listen: '<path d="M12 4a8 8 0 0 0-8 8v5.4A2.6 2.6 0 0 0 6.6 20H8a1 1 0 0 0 1-1v-5a1 1 0 0 0-1-1H6.1v-1a5.9 5.9 0 0 1 11.8 0v1H16a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h1.4a2.6 2.6 0 0 0 2.6-2.6V12a8 8 0 0 0-8-8Z"/>',
    together: '<circle cx="8.2" cy="7.6" r="3.1"/><circle cx="16.6" cy="9" r="2.5"/><path d="M2.6 19.6c0-3.4 2.5-6.1 5.6-6.1s5.6 2.7 5.6 6.1Z"/><path d="M15 19.6c0-2-.6-3.8-1.7-5.1.9-.6 2-1 3.3-1 2.6 0 4.8 2.7 4.8 6.1Z"/>',
    language: '<path d="M5.2 4.5h13.6a2.7 2.7 0 0 1 2.7 2.7v7.6a2.7 2.7 0 0 1-2.7 2.7h-7.1L7.2 21v-3.5h-2a2.7 2.7 0 0 1-2.7-2.7V7.2a2.7 2.7 0 0 1 2.7-2.7Z"/>',
    travel: '<path fill-rule="evenodd" d="M7.2 3.5h9.6A3.7 3.7 0 0 1 20.5 7.2v7.6a3.1 3.1 0 0 1-1.9 2.9l1.8 2.8h-2.5l-1.5-2.4H7.6l-1.5 2.4H3.6l1.8-2.8a3.1 3.1 0 0 1-1.9-2.9V7.2a3.7 3.7 0 0 1 3.7-3.7Zm-.9 3.9v4.4h11.4V7.4Zm1.8 7.1a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm7.8 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z"/>',
  });
  const svg = (name, cls) => `<svg class="${cls}" viewBox="0 0 24 24">${icon[name]}</svg>`;

  const discIcons = ({go = false} = {}) => go ? svg('go', 'i-go') : svg('play', 'i-play') + svg('pause', 'i-pause');
  const disc = options => `<span aria-hidden="true" class="moment-disc">${discIcons(options)}</span>`;

  // type.icon is inner SVG; the shared kinds are in `icon` (listen, together, language, travel).
  const typeLine = ({icon: drawing, label}) => `<p class="app-type ts-label"><svg aria-hidden="true" viewBox="0 0 24 24">${drawing}</svg>${esc(label)}</p>`;

  /* One action: play (a button the shared player drives) or a link.
       {label, play: {trackId, time, involve, note}}   "Listen", "6 min · Stay nearby"
       {label, href, meta, name}                       "Explore the pack", "Prepare before travelling" */
  function actionFoot({label, play = null, href = '', meta = '', name = ''}) {
    const words = sub => `<span class="moment-foot-text"><span class="moment-label">${esc(label)}</span><span class="app-foot-meta ts-small">${sub}</span></span>`;
    if (play) {
      return `<button class="moment-foot" data-label="${esc(label)}" data-moment="${esc(play.trackId)}" data-note="${esc(play.note || '')}" type="button">${disc()}${words(`<span class="moment-time">${esc(play.time)}</span><span aria-hidden="true"> · </span>${esc(play.involve)}`)}</button>`;
    }
    return `<a${name ? ` aria-label="${esc(name)}"` : ''} class="moment-foot" href="${esc(href)}">${disc({go: true})}${words(esc(meta))}</a>`;
  }

  /* The Experience Card.
       kind        data-kind: listen, together, language, travel, game, example
       className   further classes; attrs: further attributes, as an object
       art         {src, lazy, width, height} or {icon: inner SVG} for an entry without a picture
       type, title, place, placeName, copy, facts, level
       action      see actionFoot;  details {href}  "Details", beside a play action
       tools       HTML after Details (My Faraway's heart)
       beside      wraps the words in an element with this class (Our World's card lies on its side) */
  function experienceCard({kind, className = '', attrs = {}, art = {}, type, title, level = 3, place = '', placeName = '', copy, facts = null, action, details = null, tools = '', beside = ''}) {
    const extra = Object.entries(attrs).map(([key, value]) => ` ${key}="${esc(value)}"`).join('');
    const picture = art.src
      ? `<div aria-hidden="true" class="moment-window"><img alt="" class="moment-art" decoding="async"${art.height ? ` height="${art.height}"` : ''}${art.lazy ? ' loading="lazy"' : ''} src="${esc(art.src)}"${art.width ? ` width="${art.width}"` : ''}/>${action.play ? '<span class="moment-progress"></span>' : ''}</div>`
      : `<div aria-hidden="true" class="moment-window ap-card-icon"><svg viewBox="0 0 24 24">${art.icon || ''}</svg></div>`;
    const words = `${typeLine(type)}
<h${level} class="moment-title">${esc(title)}</h${level}>
${place ? `<p class="ap-place ts-small">${placeName ? `<span class="convo-vh">${esc(placeName)}</span>` : ''}${esc(place)}</p>\n` : ''}<p class="moment-copy">${esc(copy)}</p>
${facts ? `<ul class="atlas-facts ts-small" aria-label="At a glance">${facts.map(fact => `<li>${esc(fact)}</li>`).join('')}</ul>\n` : ''}<div class="app-foot">${actionFoot(action)}${details ? `<a aria-label="Details: ${esc(title)}" class="app-details fw-text-action" href="${esc(details.href)}">Details</a>` : ''}${tools}</div>`;
    return `<li class="moment convo-card app-card${className ? ` ${className}` : ''}"${extra} data-kind="${esc(kind)}"${action.play ? ' data-state="idle"' : ''}>
${picture}
${beside ? `<div class="${esc(beside)}">\n${words}\n</div>` : words}
</li>`;
  }

  /* A chapter's doorway in Our World's trail. Its title is the one button (aria-controls names the
     place the text opens in); the number stands on a sun stone. */
  function chapterDoorway({id, number, title, teaser = '', controls = 'world-detail', art = `assets/world-page/chapter-${number}`}) {
    return `<li class="wp-chapter">
<div aria-hidden="true" class="wp-door-wrap"><div class="wp-door"><img alt="" class="wp-door-art" decoding="async" height="1253" loading="lazy" sizes="(max-width: 720px) 120px, (max-width: 1080px) 46vw, 30vw" src="${esc(art)}-480.webp" srcset="${esc(art)}-480.webp 480w, ${esc(art)}-800.webp 800w" width="800"/></div><span class="wp-no">${number}</span></div>
<h3 class="wp-chapter-title"><button aria-controls="${esc(controls)}" aria-describedby="wp-teaser-${number}" aria-expanded="false" class="wp-open" data-world-id="${esc(id)}" type="button"><span class="convo-vh">Chapter ${number}: </span><span class="wp-open-label">${esc(title)}</span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h12.5M12.5 6.5 18 12l-5.5 5.5"/></svg></button></h3>
${teaser ? `<p class="wp-teaser" id="wp-teaser-${number}">${esc(teaser)}</p>` : ''}
</li>`;
  }

  /* The listen pill: a short recording (an introduction, a hello) in one line. The idle label stays
     underneath, invisible, so the pill keeps its width while the word is Pause or Resume. */
  function listenPill({trackId, label, note = ''}) {
    return `<button class="fw-listen-button" data-label="${esc(label)}" data-length="" data-moment="${esc(trackId)}" data-note="${esc(note)}" type="button">${disc()}<span class="fw-listen-text"><span class="moment-label">${esc(label)}</span><span aria-hidden="true" class="fw-listen-size">${esc(label)}</span></span><span aria-hidden="true" class="moment-time ts-small"></span><span aria-hidden="true" class="moment-progress"></span></button>`;
  }
  function mount(root = document) {
    for (const place of root.querySelectorAll('[data-fw-listen]')) {
      if (place.firstElementChild) continue;
      const {fwListen: trackId, label, note} = place.dataset;
      place.dataset.momentItem = '';
      place.dataset.state = 'idle';
      place.innerHTML = listenPill({trackId, label, note});
    }
  }

  window.FarawayUI = Object.freeze({esc, icon, disc, discIcons, typeLine, actionFoot, experienceCard, chapterDoorway, listenPill, mount});
})();
