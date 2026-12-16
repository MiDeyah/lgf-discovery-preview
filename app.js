(()=>{'use strict';const D=window.FARAWAY,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),img=name=>`assets/${name}.webp`,asset=name=>window.LGF_ASSETS?.[name]||name,href=name=>asset(name),tracks=window.FARAWAY_MEDIA?.tracks||{},E=Object.assign(Object.create(null),Object.fromEntries(D.experiences.map(e=>{
  const track=tracks[e.id];
  return [e.id, {...e, duration:track?.duration??0, chapters:track?.chapters??[]}];
}))),fmt=s=>`${Math.floor((s||0)/60)}:${String(Math.floor((s||0)%60)).padStart(2,'0')}`;const A=$('#audio');let playing=null,view='home',exp='colours',filter='all',mode='sample';const key='lgf-v3-preview';let data={saved:[],age:null,intention:'',rhythm:'Whenever it feels right'};let storeOK=true;const defaults=()=>({saved:[],age:null,intention:'',rhythm:'Whenever it feels right'});const intentions=['Share our home language','Discover a Sunday game','Make more things together','Listen to a bedtime story','Explore nature'],rhythms=['Whenever it feels right','Every other day','Once a week','At bedtime'];function validate(o){if(!o||typeof o!=='object'||!Array.isArray(o.saved))throw Error('invalid');return{saved:[...new Set(o.saved.filter(id=>E[id]))],age:[3,4,5].includes(o.age)?o.age:null,intention:intentions.includes(o.intention)?o.intention:'',rhythm:rhythms.includes(o.rhythm)?o.rhythm:rhythms[0]}}try{let raw=localStorage.getItem(key);if(raw)data=validate(JSON.parse(raw))}catch{storeOK=false}function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{storeOK=false}}const notice=()=>storeOK?'Saved on this browser.':'Kept for this session only; browser storage unavailable.';
const samples=[{id:'colours',name:'Colour explorers',category:'Discovery',age:'3–5',time:'5 min',materials:'None',art:'leaf-grove',description:'Find, point to or imagine colours while Finch tells a story.',rules:'Stay with your grown-up in a safe spot. Point to something green, then blue. Make a small hand movement like a tree or a wave. Invent a colour for an imaginary animal. The audio guides each step.',adaptation:'Point, imagine, or let the grown-up choose. Seated play works.',sourceLabel:'Sprint 01 original draft; see Harvard activity guidance (ages 3–5), not validated outcome.',play:'colours'},{id:'moon',name:'A story with round things',category:'Storytelling',age:'3–5',time:'5 min',materials:'None',art:'studio-forest',description:'Listen to a moon mystery and imagine round shapes.',rules:'Sit comfortably with a grown-up nearby. Listen to Mallow and Finch. Imagine a round stone, a paper moon, or a funny moon with a hat. Talk or listen quietly.',adaptation:'There is no need to answer or look at a screen.',sourceLabel:'Sprint 01 original draft; see Harvard brain-building through play guidance.',play:'moon'},{id:'market',name:'The little fruit market',category:'Language',age:'3–5',time:'3 min',materials:'None, optional fruit pictures',art:'finch',description:'Name and count imaginary fruit in the language your family shares.',rules:'Adult chooses a fruit word and says it in the home language. Count one and two imaginary fruits. Repeat the name with a simple rhythm. Finish with a familiar goodbye.',adaptation:'No correct answer or eating required. Adult handles food and allergies.',sourceLabel:'Sprint 01 original parent-led draft; ASHA multilingual guidance; native review pending.',play:'market'},{id:'window',name:'Window discoveries',category:'Discovery',age:'3–5',time:'3–8 min',materials:'None',art:'faraway-cover',description:'Find a colour or shape outside from your train seat.',rules:'Stay seated with an adult. Pick a colour, shape or familiar thing. Point or describe what passes the window. If nothing matches, imagine it. Switch turns or stop whenever you like.',adaptation:'No race, no leaning, no walking through carriages. Use imagined objects if window view is limited.',sourceLabel:'Original situational sample; travel/child-development review pending.',pack:true},{id:'train-draw',name:'An animal carriage',category:'Making',age:'3–5',time:'5–10 min',materials:'Paper, chunky crayons',art:'faraway-kit-concept',description:'Draw an imaginary passenger or colour a simple train.',rules:'Adult sets paper and safe crayons on a stable surface. Invite the child to draw an animal passenger, or colour a carriage. Tell a tiny story about where it is going. No scissors or small loose objects.',adaptation:'Adult can draw while the child chooses a colour. Stop if space or movement makes drawing unsuitable.',sourceLabel:'Original travel printable sample; safety and developmental review pending.',pack:true}];const artMap={'atlas-peteca':'atlas/game-peteca','atlas-ampe':'atlas/game-ampe','atlas-lagori':'atlas/game-lagori','atlas-gonggi':'atlas/game-gonggi',compass:'star',book:'finch',key:'star',star:'star',forest:'leaf-grove',portal:'faraway-cover','wave-crossing':'studio-ocean','key-nook':'key-nook','treasure-hunt':'faraway-cover'};function art(n){return img(artMap[n]||(['faraway-cover','leaf-grove','studio-forest','finch','mallow','studio-ocean','studio-cosmic','key-nook','star','faraway-kit-concept','quick-play-photo'].includes(n)?n:'star'))}

/* Refinement 07: the two character greetings on the landing page are passages of approved
   narration, not new recordings. A clip plays [from, to] seconds of its source file through the
   shared player; both ends sit inside the pause after a sentence (ffmpeg silencedetect, -35 dB). */
const greetings = {
  'hello-finch': {source: 'colours', clip: [2, 15.2], title: 'A hello from Finch'},
  'hello-mallow': {source: 'moon', clip: [2, 18.5], title: 'A hello from Mallow'},
};
for (const [id, greeting] of Object.entries(greetings)) {
  const source = tracks[greeting.source];
  if (source?.path) tracks[id] = {...greeting, path: source.path, duration: greeting.clip[1] - greeting.clip[0], locale: source.locale};
}

/* Refinement 10: "Meet Faraway" is the narrated tour (assets/tour-manifest.js, media/w10/tour.mp3).
   It plays through the same shared player as everything else; assets/tour.js follows its playhead. */
const TOUR = window.FARAWAY_TOUR;
if (TOUR?.path) tracks.tour = {title: TOUR.title, path: TOUR.path, duration: TOUR.duration, chapters: TOUR.chapters.map(chapter => ({start: chapter.start, speaker: 'Faraway', text: chapter.text, pause: 0}))};
let tour = null;
let detail = null, detailBack = false; // Refinement 13.1.1: the Experience Detail (Today)

function renderIntros() {
  const titles = {
    intro: 'What is Faraway?',
    atlas: 'Listen to the Atlas introduction',
    world: 'Listen to the world introduction',
    create: 'Listen to how creating works',
    my: 'Listen to the family space introduction',
  };
  const wave = Array.from({length: 24}, (_, i) => {
    const height = 5 + Math.abs(Math.sin(i * 1.9) * Math.cos(i * .4)) * 22;
    return `<i style="height:${height}px"></i>`;
  }).join('');

  for (const slot of $$('.audio-slot')) {
    const id = slot.dataset.intro;
    const track = tracks[id];
    const title = titles[id];
    const label = track
      ? `${fmt(track.duration)} · ${id === 'intro' ? 'Optional audio introduction' : 'Optional narration'}`
      : 'Audio unavailable in this copy';
    slot.innerHTML = `
      <div class="audiointro">
        <button data-intro-play="${id}" aria-label="Play ${esc(title)}"${track ? '' : ' disabled'}>▶</button>
        <div class="introcopy"><strong>${esc(title)}</strong><span class="small">${label}</span></div>
        <div class="wave" aria-hidden="true">${wave}</div>
      </div>`;
  }
}

function renderSong() {
  const slot = $('[data-song-slot]');
  if (!slot) return;
  const song = tracks.song;
  if (!song) {
    slot.innerHTML = '<p class="small">Song unavailable in this copy.</p>';
    return;
  }
  slot.innerHTML = `
    <p class="small">${esc(song.title)} · ${fmt(song.duration)}</p>
    <div class="actions">
      <button class="btn primary" data-intro-play="song" aria-label="Play ${esc(song.title)}">▶ Play song</button>
      <a class="btn" download="Faraway-A-World-of-Colours.mp3" href="${esc(href(song.download || song.path))}">↓ Song</a>
    </div>`;
}
let lastHash=null,routed=false;function route(force=false){if(lastHash===location.hash&&!force)return;lastHash=location.hash;const firstRoute=!routed;routed=true;let hash=location.hash.slice(1)||'home';if(hash==='main'){return}let [v,id]=hash.split('/');const known=['home','today','experience','create','train','atlas','world','characters','my'].includes(v);const homeAnchor=!known?document.getElementById(hash)?.closest('#route-home')&&document.getElementById(hash):null;if(!known||v==='experience'&&!E[id])v='home';const prevView=view;/* Refinement 13.1.1: #today/<id> is Today with an experience's detail open over it. */const todayStep=v==='today'&&prevView==='today';/* 13.3.1: #world/moon is Our World with the moon story's detail open over it. */const worldStep=v==='world'&&prevView==='world';/* 13.2: #atlas/<id> is the Atlas with an entry's detail open over it. */const atlasStep=v==='atlas'&&prevView==='atlas';/* 13.4: #my/<id> is My Faraway with a favourite's detail open over it. */const myStep=v==='my'&&prevView==='my';/* Today's place, read before the routes swap (a shorter page would clamp it). */if(prevView==='today'&&v!=='today')todayScroll=window.scrollY;if(prevView==='world'&&v!=='world')worldScroll=window.scrollY;if(prevView==='atlas'&&v!=='atlas')atlasScroll=window.scrollY;if(prevView==='my'&&v!=='my')myScroll=window.scrollY;view=v;$$('.route').forEach(r=>r.hidden=r.id!==`route-${v}`);$$('#navlinks a').forEach(a=>a.getAttribute('href')===`#${homeAnchor?hash:v}`?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));/* Refinement 13.1: the landing page keeps its anchors; every product route shows the product. An experience or the travel pack belongs to Today. */$('.nav-landing').hidden=v!=='home';$('.nav-app').hidden=v==='home';/* Header: the product has its own bar (app.css); its logo says where it leads. */document.documentElement.classList.toggle('app-mode',v!=='home');/* One toggle at one spot: into the app from the landing page, back to the introduction from the app. */{const t=$('.nav-toggle');t.setAttribute('href',v==='home'?'#today':'#home');v==='home'?t.removeAttribute('aria-label'):t.setAttribute('aria-label','About Faraway, back to the introduction')}const parent=productParent(v,prevView);$$('.nav-app a').forEach(a=>{const to=a.getAttribute('href').slice(1),cur=to===v?'page':to===parent?'true':null;cur?a.setAttribute('aria-current',cur):a.removeAttribute('aria-current')});if(v!=='today')setFilterPanel(false);if(v!=='atlas')setAtlasFilter(false);closeMenu();if(v==='experience'){exp=id;renderExperience()}if(v==='today'&&!todayStep)renderToday();if(v!=='today'&&v!=='world'&&v!=='atlas'&&v!=='my')detail?.close({restoreFocus:false,instant:true});if(v!=='my')mySheet?.close({restoreFocus:false,instant:true});if(v==='atlas'&&!atlasStep)renderAtlas();if(v==='my'&&!myStep)renderMy();if(homeAnchor){/* Two frames later: the motion layer refreshes ScrollTrigger on hashchange, and a refresh restores the old scroll position, cancelling a scroll already under way. */lockAnchorSpy(hash);requestAnimationFrame(()=>requestAnimationFrame(()=>homeAnchor.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'})))}else if(!firstRoute&&v==='home'&&prevView==='home'&&window.scrollY>0){/* The logo on the landing page: back to its top, the same calm way as the anchors. */lockAnchorSpy(null);requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:0,behavior:reducedMotion()?'instant':'smooth'})))}else if(todayStep||worldStep||atlasStep||myStep){/* Opening or closing a detail: the page stays where it is. */}else if(v==='today'&&(prevView==='experience'||prevView==='train')){/* Back from an experience or the pack: the same place, the same card. */const y=todayScroll,back=todayReturn&&[...$$('#today-list a[href]')].find(a=>a.getAttribute('href')===todayReturn);/* Two frames, as for the anchors: the motion layer's refresh on hashchange would undo it. */requestAnimationFrame(()=>requestAnimationFrame(()=>{window.scrollTo({top:y,behavior:'instant'});back?.focus({preventScroll:true})}))}else if(v==='world'&&(prevView==='experience'||prevView==='train')){/* Refinement 13.3: back from the moon story or the travel pack, the same place in Our World. */const y=worldScroll;requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:y,behavior:'instant'})))}else if(v==='atlas'&&(prevView==='experience'||prevView==='train')){/* 13.2: back from the travel pack, the same place in the Atlas. */const y=atlasScroll;requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:y,behavior:'instant'})))}else if(v==='my'&&(prevView==='experience'||prevView==='train')){/* 13.4: back from an experience, the same place in My Faraway. */const y=myScroll;requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:y,behavior:'instant'})))}else window.scrollTo({top:0,behavior:'instant'});updateAnchorSpy();document.title=(v==='home'?"Let's Go Faraway":v==='experience'?E[exp].title:v==='my'?'My Faraway':v==='train'?'Travel adventure':v==='world'?'Our World':v==='atlas'?'Atlas of Play':v[0].toUpperCase()+v.slice(1))+" — Faraway V3";if(v==='today')syncTodayDetail(id,todayStep);if(v==='world')syncWorldDetail(id,worldStep);if(v==='atlas')syncAtlasDetail(id,atlasStep);if(v==='my')syncMyDetail(id,myStep)}
/* An experience or the travel pack belongs to the product area it was opened from (Today, Our World,
   My Faraway, the Atlas), else to Today. The choice is kept in that history entry's state, so Back and
   Forward show the same parent; the page's back link follows it. */
const productAreas={today:['All experiences','Today'],atlas:['Atlas of Play','Atlas of Play'],world:['Our World','Our World'],my:['My Faraway','My Faraway']};
function productParent(v,prevView){
  if(v!=='experience'&&v!=='train')return null;
  const state=history.state||{};
  let from=productAreas[state.from]?state.from:null;
  if(!from){
    from=productAreas[prevView]?prevView:'today';
    history.replaceState({...state,from},'',location.href);
  }
  const back=$(`#route-${v} .back`);
  if(back){back.href='#'+from;back.textContent='← '+productAreas[from][v==='experience'?0:1]}
  return from;
}
function go(v){if(location.hash==='#'+v)route(true);else{location.hash=v;route()}}window.addEventListener('hashchange',()=>route());

const audioDestination = {intro: 'home', tour: 'home', song: 'characters', atlas: 'atlas', world: 'world', create: 'create', my: 'my'};
let pendingSeek = null;
let audioError = '';
let requestVersion = 0;
let scrubbing = false;
let scrubTime = 0;
let syncMeet = () => {};
let syncMoments = () => {};
let lastPlayer = null;
let conversationDocked = false;
// Clip-aware playhead (see greetings): positions and lengths are in clip time, file time stays in A.
let clipDone = false;
const clipSpan = () => tracks[playing]?.clip || null;
const finished = () => A.ended || clipDone;
const clipTime = () => Math.max(0, (pendingSeek?.id === playing ? pendingSeek.time : A.currentTime) - (clipSpan()?.[0] ?? 0));
const trackLength = () => clipSpan() ? clipSpan()[1] - clipSpan()[0] : Number.isFinite(A.duration) ? A.duration : tracks[playing]?.duration ?? 0;

function clearAudioError() {
  audioError = '';
}

function showAudioError(message) {
  audioError = message;
  updateAudio();
}

function applyPendingSeek() {
  if (pendingSeek?.id !== playing || A.readyState < HTMLMediaElement.HAVE_METADATA) return;
  const {time} = pendingSeek;
  pendingSeek = null;
  A.currentTime = time;
}

function start(id, autoplay = true, seekTo = null) {
  const track = tracks[id];
  if (!track?.path) return;
  const version = ++requestVersion;
  const retrying = playing === id && (A.error || audioError);
  clearAudioError();
  const fresh = playing !== id || retrying;
  if (fresh) {
    A.pause();
    pendingSeek = null;
    playing = id;
    A.preload = seekTo !== null ? 'metadata' : 'none';
    const file = href(track.path);
    const url = new URL(file, document.baseURI);
    if (retrying && ['http:', 'https:'].includes(url.protocol)) {
      url.searchParams.set('audio-retry', String(version));
      A.src = url.href;
    } else {
      A.src = file;
    }
    A.load();
    $('#bar-title').textContent = id === 'intro' || id === 'tour' ? 'Meet Faraway' : track.title;
  }
  // A clip starts at its own beginning, also as a replay; a seek inside it is given in clip time.
  if (track.clip) {
    const [from, to] = track.clip;
    if (seekTo !== null) seekTo = from + Math.min(Math.max(0, seekTo), to - from);
    else if (fresh || clipDone) seekTo = from;
  }
  clipDone = false;
  if (seekTo !== null || A.ended) {
    pendingSeek = {id, time: seekTo ?? 0};
    A.preload = 'metadata';
    if (A.networkState === HTMLMediaElement.NETWORK_IDLE && A.readyState < HTMLMediaElement.HAVE_METADATA) {
      A.load();
    }
    applyPendingSeek();
  }
  unmountAudio();
  if (autoplay) {
    A.play().catch(error => {
      if (error.name !== 'AbortError' && version === requestVersion) {
        showAudioError(A.error ? 'Audio unavailable in this copy.' : 'Press play to try again.');
      }
    });
  }
  updateAudio();
}

function unmountAudio() {
  if (A.parentElement !== document.body) document.body.appendChild(A);
  A.controls = false;
  A.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none';
}

function updateAudio() {
  const duration = trackLength();
  const toggled = !A.paused && !finished() && !A.error && !audioError;
  const action = finished() ? 'Replay' : toggled ? 'Pause' : 'Play';
  const icon = toggled ? 'Ⅱ' : '▶';
  $('#bar-toggle').dataset.state = toggled ? 'playing' : 'paused';
  $('#bar-toggle').setAttribute('aria-label', `${action} audio`);
  const position = scrubbing ? scrubTime : clipTime();
  const share = duration ? Math.min(1, position / duration) : 0;
  const seek = $('#bar-seek');
  if (!scrubbing) seek.value = String(Math.round(share * 1000));
  seek.style.setProperty('--p', `${share * 100}%`);
  seek.setAttribute('aria-valuetext', `${fmt(position)} of ${fmt(Math.round(duration))}`);
  seek.disabled = !playing || !duration;
  $('#bar-time').textContent = audioError || (playing ? `${fmt(position)} / ${fmt(Math.round(duration))}${finished() ? ' · Finished' : ''}` : '');
  $('#bar-open').hidden = !(playing && E[playing]);
  // Narrow screens: the title itself opens the adventure, so the action row keeps one line.
  const openTitle = $('#bar-open-title');
  openTitle.hidden = $('#bar-open').hidden;
  if (!openTitle.hidden) {
    const title = $('#bar-title').textContent;
    openTitle.firstElementChild.textContent = title;
    openTitle.setAttribute('aria-label', `Open the adventure: ${title}`);
  }
  syncLayer();
  syncMeet();
  syncMoments();
  tour?.sync();

  detail?.sync();
  for (const button of $$('[data-intro-play]')) {
    const id = button.dataset.introPlay;
    const selected = playing === id;
    const label = selected ? action : 'Play';
    const symbol = selected ? icon : '▶';
    button.textContent = id === 'song' ? `${symbol} ${label} song` : symbol;
    if (tracks[id]) button.setAttribute('aria-label', `${label} ${tracks[id].title}`);
  }
}

// Refinement 13.1.1: the experience page is the shared Experience Detail, inline (direct links).
function renderExperience() {
  detail.render(experienceModel(exp), {mount: $('#experience-page')});
}

// 14.3: 'playing' and 'waiting' too, so the stage can tell loading from playing.
for (const event of ['timeupdate', 'seeked', 'play', 'pause', 'ended', 'playing', 'waiting']) {
  A.addEventListener(event, updateAudio);
}
// A clip ends at its own end: the shared player pauses there and reports it finished.
// A host without range requests cannot seek before the start is buffered; catch up once it is.
A.addEventListener('timeupdate', () => {
  const span = clipSpan();
  if (!span || clipDone || A.paused || pendingSeek?.id === playing) return;
  if (A.currentTime < span[0] - .25) {
    if (A.seekable.length && A.seekable.end(A.seekable.length - 1) > span[0]) A.currentTime = span[0];
    return;
  }
  if (A.currentTime < span[1]) return;
  clipDone = true;
  A.pause();
});
A.addEventListener('loadedmetadata', () => {
  applyPendingSeek();
  updateAudio();
});
A.addEventListener('error', () => {
  if (playing && A.error) showAudioError('Audio unavailable in this copy.');
});
function toggleAudio(id) {
  if (playing === id && !A.paused && !finished() && !A.error && !audioError) {
    ++requestVersion;
    A.pause();
  } else {
    start(id);
  }
}
$('#bar-toggle').onclick = () => {
  // Replaying the finished tour starts it again, following along, like Meet Faraway does.
  if (playing === 'tour' && finished() && tour) tour.begin();
  else if (playing) toggleAudio(playing);
};
function stopAudio() {
  ++requestVersion;
  pendingSeek = null;
  clearAudioError();
  clipDone = false;
  playing = null;
  A.pause();
  A.removeAttribute('src');
  A.load();
  unmountAudio();
  updateAudio();
}
$('#bar-stop').onclick = () => {
  const was = playing;
  stopAudio();
  // The close button is gone with the layer; hand focus back to the player on the page that started it.
  const origin = lastPlayer?.isConnected && lastPlayer.getClientRects().length && lastPlayer.dataset.moment === was ? lastPlayer
    : view !== 'home' ? null
    : was === 'intro' || was === 'tour' ? $('#meet-faraway')
    : lastPlayer?.dataset.moment === was ? lastPlayer
    : document.querySelector(`#route-home [data-moment="${was}"]`);
  const target = origin || $('#main');
  target?.focus({preventScroll: true});
};
$('#bar-open').onclick = $('#bar-open-title').onclick = event => {
  if (!playing) return;
  // 14.3: a prepared experience comes back as its quiet stage, where it is, as it is.
  if (todayCopy[playing] && detail) { openStage(playing, event.currentTarget); return; }
  // On Today the adventure opens in place, as its card's Details does; elsewhere its page.
  if (view === 'today' && todayCopy[playing]) location.hash = 'today/' + playing;
  else if (view === 'atlas' && todayCopy[playing]) location.hash = 'atlas/' + playing;
  else go(E[playing] ? 'experience/' + playing : audioDestination[playing]);
};
/* ---------- Refinement 13.1: Today ----------
   The app variant of the Experience Card (.moment.convo-card.app-card): the experience's own
   illustration, a type line with its icon, title, one line, and the action footer of #ready (disc,
   action, length and what the grown-up does). The footer is the card's one big action: it plays in
   place through the shared player (registerMoments below); Details opens the experience page.
   Copy is the editorial layer of Refinement 13.1; lengths come from the media, what the grown-up
   does from the experience data (adult). */
const todayIcons = {
  listen: '<path d="M12 4a8 8 0 0 0-8 8v5.4A2.6 2.6 0 0 0 6.6 20H8a1 1 0 0 0 1-1v-5a1 1 0 0 0-1-1H6.1v-1a5.9 5.9 0 0 1 11.8 0v1H16a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h1.4a2.6 2.6 0 0 0 2.6-2.6V12a8 8 0 0 0-8-8Z"/>',
  together: '<circle cx="8.2" cy="7.6" r="3.1"/><circle cx="16.6" cy="9" r="2.5"/><path d="M2.6 19.6c0-3.4 2.5-6.1 5.6-6.1s5.6 2.7 5.6 6.1Z"/><path d="M15 19.6c0-2-.6-3.8-1.7-5.1.9-.6 2-1 3.3-1 2.6 0 4.8 2.7 4.8 6.1Z"/>',
  language: '<path d="M5.2 4.5h13.6a2.7 2.7 0 0 1 2.7 2.7v7.6a2.7 2.7 0 0 1-2.7 2.7h-7.1L7.2 21v-3.5h-2a2.7 2.7 0 0 1-2.7-2.7V7.2a2.7 2.7 0 0 1 2.7-2.7Z"/>',
  travel: '<path fill-rule="evenodd" d="M7.2 3.5h9.6A3.7 3.7 0 0 1 20.5 7.2v7.6a3.1 3.1 0 0 1-1.9 2.9l1.8 2.8h-2.5l-1.5-2.4H7.6l-1.5 2.4H3.6l1.8-2.8a3.1 3.1 0 0 1-1.9-2.9V7.2a3.7 3.7 0 0 1 3.7-3.7Zm-.9 3.9v4.4h11.4V7.4Zm1.8 7.1a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm7.8 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z"/>',
};
const todayCopy = {
  colours: {icon: 'together', type: 'Play together', copy: 'Find colours, copy movements and bring a forest back to life.', action: 'Play', involve: 'Join in', note: 'A grown-up joins in. Find a clear, safe space first: no running or climbing.'},
  moon: {icon: 'listen', type: 'Quiet listening', copy: 'A gentle little mystery and a journey through the forest.', action: 'Listen', involve: 'Stay nearby', note: 'A grown-up stays nearby.'},
  market: {icon: 'language', type: 'Family language', copy: 'Name, count and imagine fruit in your family’s language.', action: 'Play', involve: 'Join in with your words', note: 'A grown-up joins in and says the words in your family’s language. No eating is needed.'},
};
const todayCategories = {all: 'All experiences', quiet: 'Quiet moments', together: 'Play together', language: 'Family language', travel: 'On the go'};
const todayMap = {all: ['colours', 'moon', 'market', 'train'], quiet: ['moon'], together: ['colours', 'market'], language: ['market'], travel: ['train']};
const discIcons = '<svg class="i-play" viewBox="0 0 24 24"><path d="M8.5 6.2v11.6a.8.8 0 0 0 1.2.7l9.3-5.8a.8.8 0 0 0 0-1.4L9.7 5.5a.8.8 0 0 0-1.2.7Z"/></svg><svg class="i-pause" viewBox="0 0 24 24"><rect height="13" rx="1.2" width="3.6" x="7" y="5.5"/><rect height="13" rx="1.2" width="3.6" x="13.4" y="5.5"/></svg>';
const typeLine = (icon, text) => `<p class="app-type ts-label"><svg aria-hidden="true" viewBox="0 0 24 24">${todayIcons[icon]}</svg>${esc(text)}</p>`;
function experienceCard(e, ctx = 'today') {
  const c = todayCopy[e.id], length = Math.round((tracks[e.id]?.duration || e.duration) / 60);
  return `<li class="moment convo-card app-card" data-kind="${esc(c.icon)}" data-state="idle">
<div aria-hidden="true" class="moment-window"><img alt="" class="moment-art" decoding="async" height="714" src="${href(art(e.art))}" width="1280"/><span class="moment-progress"></span></div>
${typeLine(c.icon, c.type)}
<h3 class="moment-title">${esc(e.title)}</h3>
<p class="moment-copy">${esc(c.copy)}</p>
<div class="app-foot"><button class="moment-foot" data-label="${esc(c.action)}" data-moment="${esc(e.id)}" data-note="${esc(c.note)}" type="button"><span aria-hidden="true" class="moment-disc">${discIcons}</span><span class="moment-foot-text"><span class="moment-label">${esc(c.action)}</span><span class="app-foot-meta ts-small"><span class="moment-time">${length} min</span><span aria-hidden="true"> · </span>${esc(c.involve)}</span></span></button><a aria-label="Details: ${esc(e.title)}" class="app-details" href="#${ctx}/${esc(e.id)}">Details</a>${ctx === 'my' ? `<button aria-label="Remove from favourites: ${esc(e.title)}" class="my-unsave" data-unsave="${esc(e.id)}" type="button">${myHeart}</button>` : ''}</div>
</li>`;
}
const trainCard = () => `<li class="moment convo-card app-card" data-kind="travel">
<div aria-hidden="true" class="moment-window"><img alt="" class="moment-art" decoding="async" height="714" src="${href(img('faraway-cover'))}" width="1280"/></div>
${typeLine('travel', 'Travel pack')}
<h3 class="moment-title">Little railway explorers</h3>
<p class="moment-copy">Stories and activities to take along on your next journey.</p>
<div class="app-foot"><a aria-label="Explore the pack: Little railway explorers. Prepare before travelling." class="moment-foot" href="#train"><span aria-hidden="true" class="moment-disc"><svg class="i-go" viewBox="0 0 24 24"><path d="M5 12h12.5M12.5 6.5 18 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2"/></svg></span><span class="moment-foot-text"><span class="moment-label">Explore the pack</span><span class="app-foot-meta ts-small">Prepare before travelling</span></span></a></div>
</li>`;
let todayScroll = 0, todayReturn = null;
function renderToday() {
  const ids = (todayMap[filter] || todayMap.all).filter(id => id === 'train' || E[id]);
  const list = $('#today-list');
  list.innerHTML = ids.length ? ids.map(id => id === 'train' ? trainCard() : experienceCard(E[id])).join('')
    : `<li class="app-empty"><p class="ts-h4">Nothing here yet.</p><p>There are no ${esc(todayCategories[filter].toLowerCase())} in this preview. Try another kind, or tell Faraway what you have in mind.</p><button class="app-pill" data-context="all" type="button">Show all experiences</button></li>`;
  registerMoments($$('#today-list [data-moment]'));
  $$('#today-filters [data-context]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.context === filter)));
  const count = ids.length === 1 ? '1 experience' : `${ids.length} experiences`;
  $('#today-count').textContent = filter === 'all' ? count : `${count} for ${todayCategories[filter]}`;
  renderAge();
}
// The age is kept (My Faraway's preferences) and shown; the library itself is the same for ages 3 to 5.
function renderAge() {
  $$('#today-filter-panel .age').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.age === data.age)));
  $('#today-filter-panel [data-age-any]').setAttribute('aria-pressed', String(!data.age));
  $('#age-note').textContent = data.age ? `Age ${data.age}: the same experiences, with simple ways for you to adapt them as you play.` : 'Every experience here is made for ages 3 to 5.';
  const badge = $('#today-filter-badge');
  badge.hidden = !data.age;
  badge.textContent = data.age ? `Age ${data.age}` : '';
  $('#today-filter-toggle').setAttribute('aria-label', data.age ? `Filters, age ${data.age} selected` : 'Filters');
}
const filterToggle = $('#today-filter-toggle'), filterPanel = $('#today-filter-panel');
function setFilterPanel(open, returnFocus = false) {
  filterPanel.hidden = !open;
  filterToggle.setAttribute('aria-expanded', String(open));
  if (open) filterPanel.querySelector('[aria-pressed=true]')?.focus();
  else if (returnFocus) filterToggle.focus();
}
filterToggle.addEventListener('click', () => setFilterPanel(filterPanel.hidden));
filterPanel.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); setFilterPanel(false, true); } });
filterToggle.addEventListener('keydown', event => { if (event.key === 'Escape' && !filterPanel.hidden) { event.stopPropagation(); setFilterPanel(false); } });
document.addEventListener('pointerdown', event => { if (!filterPanel.hidden && !event.target.closest('.app-filter')) setFilterPanel(false); });
filterPanel.addEventListener('focusout', event => { if (event.relatedTarget && !event.relatedTarget.closest('.app-filter')) setFilterPanel(false); });
$('#today-filter-panel [data-age-any]').addEventListener('click', () => { data.age = null; save(); renderAge(); });
// Leaving Today for an experience or the pack remembers where the visitor was; coming back restores it.
$('#today-list').addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (link) todayReturn = link.getAttribute('href');
});
/* ---------- Refinement 13.1.1: the Experience Detail on Today ----------
   One content model per experience (assets/experience-detail.js documents its shape), built from
   the real data: lengths from the media, involvement, materials and safety from the experience
   data, the related printables and guides that exist, the timed parts of the recording. Copy is the
   brief's editorial layer; nothing here is new content. */
const todayDetailCopy = {
  colours: {
    prepare: 'A little room to move', primary: 'Play adventure',
    before: ['Find a clear, safe space and stay with your child. Use things already within reach or simply imagine them. No running or climbing.'],
    extend: 'Make a picture of your own colourful forest. No materials needed if you prefer to imagine it.',
    items: () => preparedFiles.forestColouring ? [{title: 'Forest colouring page', text: 'An optional creative activity · PDF', href: href(preparedFiles.forestColouring), download: true}] : [],
  },
  moon: {
    prepare: 'No preparation', primary: 'Listen to the story',
    before: ['Stay nearby while your child listens, eyes open or closed. Nothing is needed; paper and chunky crayons are optional for afterwards.'],
    extend: 'Draw a funny moon, or imagine another little story together.',
    items: () => preparedFiles.moonArt ? [{title: 'Mallow’s paper moon', text: 'The picture from the story · Opens in a new tab', href: href(preparedFiles.moonArt), external: true, icon: 'go'}] : [],
  },
  market: {
    prepare: 'No preparation', primary: 'Play adventure',
    before: ['You say the words: choose a fruit you know and name it in your family’s language. The recording itself is in English.',
      'Pictures or imagination are enough. No eating is needed; you handle any real food, cutting and allergies.'],
    extend: 'Repeat a favourite fruit word at snack time, or make it a little family language ritual.',
    items: () => [],
    guide: () => {
      const parts = window.FARAWAY_MEDIA?.marketGuide || [];
      return parts.length ? {summary: 'Home-language guide for grown-ups', intro: 'Use words you already speak at home. The language drafts are awaiting native review.', parts} : null;
    },
  },
};
function experienceModel(id) {
  const e = E[id], c = todayCopy[id] || {}, d = todayDetailCopy[id] || {}, track = tracks[id];
  const minutes = Math.round((track?.duration || e.duration) / 60);
  const why = String(e.why || '').replace(/\s*\(R[^)]*\)/g, '').trim();
  const items = d.items?.() || [];
  const guide = d.guide?.() || null;
  return {
    id, trackId: id, kind: c.icon, title: e.title,
    description: c.copy || e.blurb,
    art: {src: href(track?.art || art(e.art))},
    type: c.icon ? {icon: todayIcons[c.icon], label: c.type} : null,
    meta: [`${minutes} min`, c.involve, d.prepare, 'Ages 3–5 (draft)'].filter(Boolean),
    before: d.before ? {heading: 'Before you begin', text: d.before} : null,
    related: d.extend || items.length || guide ? {heading: 'Make a little more of it.', text: d.extend, items, guide} : null,
    transcript: track && e.chapters.length ? {summary: 'Read the transcript', note: 'Pauses are optional. Follow at your own pace.', chapters: e.chapters} : null,
    about: why ? {summary: 'About this experience', text: [`What it supports: ${why}`], note: 'Draft notes for grown-ups, not yet reviewed. Ages 3 to 5 is draft guidance. There is no score and nothing to finish.'} : null,
    actions: {
      primary: {kind: 'play', trackId: id, label: d.primary || c.action || 'Play', time: `${minutes} min`, meta: c.involve, note: c.note},
      save: {saved: data.saved.includes(id)},
      download: track ? {href: href(track.download || track.path), filename: `Faraway-${id}.mp3`} : null,
      restart: true,
    },
    status: track ? '' : 'Audio unavailable in this copy.',
  };
}
// Opening from Today (Details, the player's "Open adventure") adds a step to history, so Back closes
// the detail and stays on Today; a detail reached any other way closes in place.
function syncTodayDetail(id, fromToday) {
  if (!detail) return;
  if (id && E[id] && todayCopy[id]) {
    const link = $(`#today-list a[href="#today/${id}"]`);
    if (!detail.isOpen) detailBack = fromToday;
    setFilterPanel(false);
    detail.open(experienceModel(id), {opener: link || $('#today-title'), origin: link?.closest('.app-card')});
    document.title = `${E[id].title} — Faraway V3`;
  } else if (detail.isOpen) detail.close();
}
function closeTodayDetail() {
  if (detailBack) history.back();
  else {
    history.replaceState(null, '', view === 'world' ? '#world' : view === 'atlas' ? '#atlas' : view === 'my' ? '#my' : '#today');
    route();
  }
  detailBack = false;
}

/* ---------- Refinement 13.2: Atlas of Play ----------
   One discovery dataset, two views. The entries are the five games checked against sources (data.js
   atlas.activities with a map place) and the five Faraway preschool examples (samples above); the
   research records and cultural reading stay in "About the Atlas". Map: the landing's illustrated
   map (assets/atlas-map.js) mounted again with an app card body and filter(). Browse: the Today
   Experience Card (.app-card) with an Atlas footer. Both open the shared Experience Detail at
   #atlas/<id>, which also serves the research records. Search, kind, age and preparation are one
   state for both views; the view is kept for the session. Nothing here changes a status. */
const atlasGameIds = (D.atlas.map?.games || []).filter(id => D.atlas.activities.some(a => a.id === id && a.map));
const atlasCats = {all: 'All', move: 'Move', imagine: 'Imagine', make: 'Make', together: 'Play together'};
const atlasCatNames = {move: 'moving', imagine: 'imagining', make: 'making', together: 'playing together'};
/* How the quick kinds map onto the data (documented in _review/app/components.md): Move = category
   Movement; Imagine = Storytelling; Make = Making; Play together = a game that needs two or more
   players (groupMin), or an example Today already files under Play together. Gonggi (Skill, one or
   more players) and Window discoveries (Discovery) fit none: they are under All only. */
const atlasKindsOf = (a, isGame) => {
  const kinds = new Set();
  if (a.category === 'Movement') kinds.add('move');
  if (a.category === 'Storytelling') kinds.add('imagine');
  if (a.category === 'Making') kinds.add('make');
  if (isGame ? a.groupMin >= 2 : todayMap.together.includes(a.id)) kinds.add('together');
  return kinds;
};
const atlasRecordIcon = '<path d="M6.6 3h7.6l4.9 4.9v12.3a.8.8 0 0 1-.8.8H6.6a.8.8 0 0 1-.8-.8V3.8a.8.8 0 0 1 .8-.8Zm7 1.4v3.5c0 .4.3.7.7.7h3.5ZM8.8 12.2a.8.8 0 0 0 0 1.6h6.4a.8.8 0 0 0 0-1.6Zm0 3.4a.8.8 0 0 0 0 1.6h4.4a.8.8 0 0 0 0-1.6Z"/>';
// The pack's drawing activity has no picture of its own (the kit concept sheet is not of it): a quiet
// drawing icon in the sand doorway instead.
const atlasDrawIcon = '<path d="M15.7 3.6a2.2 2.2 0 0 1 3.1 0l1.6 1.6a2.2 2.2 0 0 1 0 3.1L9.6 19.1l-5.1 1.4a.8.8 0 0 1-1-1l1.4-5.1Z"/>';
const atlasNoArt = {'train-draw': atlasDrawIcon};
const atlasExampleType = {window: ['travel', 'From the travel pack'], 'train-draw': ['travel', 'From the travel pack']};
const atlasStatus = {
  game: ['Sources checked · review open', 'Draft entry.', 'Checked against the sources below. A reader who grew up with this game has not reviewed it yet.'],
  example: ['Draft · review pending', 'Faraway example.', 'Written by the Faraway team for ages 3 to 5, not a traditional game from one place. Caregiver and safety review is still pending.'],
  research: ['Private reference · not reviewed for play', 'Research record.', 'A private reference from the research sample. It has not been reviewed for play and is not a released activity.'],
  culture: ['Cultural reference · not a playable activity', 'Cultural reference.', 'A record of a play tradition, not a playable activity. It does not become a game without source and rights review.'],
};
const atlasAge = text => { const m = String(text || '').match(/(\d+)\s*(?:–|-)\s*(\d+)|(\d+)\+/); return m ? (m[3] ? [+m[3], Infinity] : [+m[1], +m[2]]) : null; };
const minutesOf = id => Math.round((tracks[id]?.duration || E[id]?.duration || 0) / 60);
let atlasEntries = null;
function atlasData() {
  if (atlasEntries) return atlasEntries;
  const icons = window.FarawayAtlasMap?.icons || {};
  const games = atlasGameIds.map(id => D.atlas.activities.find(a => a.id === id)).map(a => ({
    id: a.id, kind: 'game', geo: true, record: a, name: a.name, icon: icons[a.map.icon] || '', type: a.map.type,
    place: a.map.place, copy: a.description, facts: a.map.facts, art: `assets/atlas/game-${a.map.art}.webp`, artAlt: a.map.alt,
    age: atlasAge(a.age) || [a.ageMin, a.ageMax ?? Infinity], prep: a.materials === 'None', kinds: atlasKindsOf(a, true),
    search: [a.name, a.de, a.description, a.category, a.reportedPlaces, a.map.place, a.map.type, a.materials].join(' '),
  }));
  const examples = samples.map(s => {
    const c = todayCopy[s.id], e = E[s.id], [icon, type] = c ? [c.icon, c.type] : atlasExampleType[s.id] || ['travel', 'Activity'];
    const prep = e ? todayDetailCopy[s.id]?.prepare === 'No preparation' : s.materials === 'None';
    return {
      id: s.id, kind: 'example', geo: false, record: s, name: e?.title || s.name, icon: todayIcons[icon], type,
      place: 'Faraway example, not on the map', copy: c?.copy || s.description,
      facts: [`Ages ${s.age}`, e ? `${minutesOf(s.id)} min` : s.time, prep ? 'Nothing to prepare' : (todayDetailCopy[s.id]?.prepare || s.materials)],
      art: atlasNoArt[s.id] ? '' : href(art(e?.art || s.art)), artIcon: atlasNoArt[s.id] || '', artAlt: '', age: atlasAge(s.age), prep, kinds: atlasKindsOf(s, false),
      search: [e?.title, s.name, s.description, c?.copy, s.category, type, s.materials, 'Faraway example'].join(' '),
    };
  });
  atlasEntries = [...games, ...examples];
  return atlasEntries;
}
const atlas = {view: sessionStorage.getItem('lgf-atlas-view') === 'browse' ? 'browse' : 'map', q: '', cat: 'all', age: null, prep: false, source: 'research'};
let atlasMap = null, atlasScroll = 0, atlasShow = null;
const atlasFold = text => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function atlasMatches(entry) {
  const q = atlasFold(atlas.q.trim());
  if (q && !q.split(/\s+/).every(word => atlasFold(entry.search + ' ' + [...entry.kinds].map(k => atlasCats[k]).join(' ')).includes(word))) return false;
  if (atlas.cat !== 'all' && !entry.kinds.has(atlas.cat)) return false;
  if (atlas.age && !(entry.age && entry.age[0] <= atlas.age && atlas.age <= entry.age[1])) return false;
  if (atlas.prep && !entry.prep) return false;
  return true;
}
const atlasFiltered = () => Boolean(atlas.q.trim() || atlas.cat !== 'all' || atlas.age || atlas.prep);
const atlasRecords = () => atlas.source === 'culture' ? D.atlas.culturalReading : D.atlas.activities;
const atlasRecordMatches = () => {
  const q = atlasFold(atlas.q.trim());
  if (!q) return [];
  return [...D.atlas.activities, ...D.atlas.culturalReading].filter(r => !atlasGameIds.includes(r.id) && q.split(/\s+/).every(w => atlasFold([r.name, r.de, r.description, r.category, r.region, r.reportedPlaces].join(' ')).includes(w)));
};
const goIcon = '<svg class="i-go" viewBox="0 0 24 24"><path d="M5 12h12.5M12.5 6.5 18 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2"/></svg>';
const atlasAction = entry => entry.kind === 'game' ? 'Explore this game' : 'Explore this activity';
// The map card (inside the map's own article, assets/atlas-map.js): the landing card's anatomy, its
// status at the point of action, and a link to the detail in place of "See how to play".
function atlasMapCard(g) {
  const e = atlasData().find(x => x.id === g.id), m = g.map;
  return `<div class="moment-window"><img class="moment-art" src="${esc(e.art)}" alt="${esc(m.alt)}" width="800" height="447" loading="lazy" decoding="async"></div>
      <p class="beyond-type atlas-type ts-label"><svg aria-hidden="true" viewBox="0 0 24 24">${e.icon}</svg>${esc(m.type)}</p>
      <h3 class="moment-title ts-h4">${esc(m.label)}</h3>
      <p class="atlas-place ts-small">${esc(m.place)}</p>
      <p class="moment-copy">${esc(m.intro)}</p>
      <ul class="atlas-facts ts-small">${m.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      <a class="moment-foot" href="#atlas/${esc(g.id)}" aria-label="${esc(`Explore this game: ${m.label}. ${atlasStatus.game[0]}.`)}"><span aria-hidden="true" class="moment-disc">${goIcon}</span><span class="moment-foot-text"><span class="moment-label">Explore this game</span><span class="ap-foot-meta ts-small">${esc(atlasStatus.game[0])}</span></span></a>`;
}
function atlasCard(e) {
  return `<li class="moment convo-card app-card ap-card" data-entry="${esc(e.id)}" data-kind="${e.kind}">
<div aria-hidden="true" class="moment-window${e.art ? '' : ' ap-card-icon'}">${e.art ? `<img alt="" class="moment-art" decoding="async" loading="lazy" src="${esc(e.art)}"/>` : `<svg viewBox="0 0 24 24">${e.artIcon}</svg>`}</div>
<p class="app-type ts-label"><svg aria-hidden="true" viewBox="0 0 24 24">${e.icon}</svg>${esc(e.type)}</p>
<h3 class="moment-title">${esc(e.name)}</h3>
<p class="ap-place ts-small">${e.geo ? '' : '<span class="convo-vh">Where: </span>'}${esc(e.place)}</p>
<p class="moment-copy">${esc(e.copy)}</p>
<ul class="atlas-facts ts-small" aria-label="At a glance">${e.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
<div class="app-foot"><a aria-label="${esc(`${atlasAction(e)}: ${e.name}. ${atlasStatus[e.kind][0]}.`)}" class="moment-foot" href="#atlas/${esc(e.id)}"><span aria-hidden="true" class="moment-disc">${goIcon}</span><span class="moment-foot-text"><span class="moment-label">${esc(atlasAction(e))}</span><span class="app-foot-meta ts-small">${esc(atlasStatus[e.kind][0])}</span></span></a></div>
</li>`;
}
function mountAtlasMap() {
  if (atlasMap || !window.FarawayAtlasMap) return;
  const games = atlasData().filter(e => e.geo).map(e => e.record);
  atlasMap = window.FarawayAtlasMap.mount($('#atlas-map'), {
    games, selected: D.atlas.map.selected, art: window.FarawayAtlasMap.art,
    cardBody: atlasMapCard, cardClass: 'ap-map-card', label: 'Choose a game on the map',
  });
}
const plural = (n, one, many) => `${n || 'No'} ${n === 1 ? one : many}`;
function renderAtlas() {
  // A direct link can arrive before the map's script has run (it loads after this one).
  if (!window.FarawayAtlasMap) { document.addEventListener('DOMContentLoaded', () => { if (view === 'atlas') { renderAtlas(); syncAtlasDetail(location.hash.split('/')[1], false); } }, {once: true}); return; }
  mountAtlasMap();
  const all = atlasData(), hits = all.filter(atlasMatches), onMap = hits.filter(e => e.geo), off = hits.filter(e => !e.geo);
  const filtered = atlasFiltered(), records = atlasRecordMatches();
  // Controls show the state.
  $('#atlas-search').value !== atlas.q && ($('#atlas-search').value = atlas.q);
  $$('[data-atlas-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.atlasView === atlas.view)));
  $$('[data-atlas-cat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.atlasCat === atlas.cat)));
  $$('[data-atlas-age]').forEach(b => b.setAttribute('aria-pressed', String((+b.dataset.atlasAge || null) === atlas.age)));
  $$('[data-atlas-prep]').forEach(b => b.setAttribute('aria-pressed', String(Boolean(b.dataset.atlasPrep) === atlas.prep)));
  const badge = [atlas.age && `Age ${atlas.age}`, atlas.prep && 'No prep'].filter(Boolean);
  $('#atlas-filter-badge').hidden = !badge.length;
  $('#atlas-filter-badge').textContent = badge.length > 1 ? String(badge.length) : badge[0] || '';
  $('#atlas-filter-toggle').setAttribute('aria-label', badge.length ? `Filters, ${[atlas.age && `age ${atlas.age}`, atlas.prep && 'nothing to prepare'].filter(Boolean).join(' and ')} selected` : 'Filters');
  $('#atlas-map-pane').hidden = atlas.view !== 'map';
  $('#atlas-browse-pane').hidden = atlas.view !== 'browse';
  // The count says what is shown in this view.
  const what = atlas.cat === 'all' ? '' : ` for ${atlasCats[atlas.cat]}`;
  $('#atlas-count').textContent = atlas.view === 'map'
    ? (filtered ? `${plural(onMap.length, 'game', 'games')} of ${all.filter(e => e.geo).length} on the map${what}` : `${plural(onMap.length, 'game', 'games')} on the map`)
    : (filtered ? `${hits.length} of ${plural(all.length, 'game and activity', 'games and activities')}${what}` : plural(all.length, 'game and activity', 'games and activities'));
  $('#atlas-clear').hidden = !filtered;
  // Map: only the games that match; the choice stays when it still matches.
  atlasMap?.filter(new Set(onMap.map(e => e.id)));
  const empty = $('#atlas-map-empty');
  empty.hidden = onMap.length > 0;
  if (!onMap.length) empty.innerHTML = `<div class="app-empty ap-empty"><p class="ts-h4">No game on the map matches.</p><p>${off.length ? `${plural(off.length, 'Faraway example matches', 'Faraway examples match')} in Browse.` : records.length ? `${plural(records.length, 'research record matches', 'research records match')} under About the Atlas.` : 'Try another word, or clear the search and filters.'}</p><div class="ap-empty-actions">${off.length ? '<button class="app-pill" data-atlas-view="browse" type="button">Show in Browse</button>' : ''}<button class="app-pill" data-atlas-reset="" type="button">Clear search and filters</button></div></div>`;
  const offmap = $('#atlas-offmap');
  offmap.hidden = !off.length || !onMap.length;
  if (off.length) offmap.innerHTML = `<span>${plural(off.length, 'more idea has', 'more ideas have')} no place on the map: ${off.length === 1 ? 'a Faraway example' : 'Faraway examples'} for ages 3 to 5.</span> <button class="ap-link" data-atlas-view="browse" type="button">See ${off.length === 1 ? 'it' : 'them'} in Browse</button>`;
  // Browse: every matching entry, games first.
  $('#atlas-grid').innerHTML = hits.length ? hits.map(atlasCard).join('')
    : `<li class="app-empty ap-empty"><p class="ts-h4">Nothing matches yet.</p><p>${records.length ? `No game or activity matches, but ${plural(records.length, 'research record does', 'research records do')}. Research records are not ready to play.` : `No game or activity matches${atlas.q.trim() ? ` “${esc(atlas.q.trim())}”` : ''}${atlas.cat !== 'all' ? ` for ${esc(atlasCatNames[atlas.cat])}` : ''}${atlas.age ? ` at age ${atlas.age}` : ''}${atlas.prep ? ' with nothing to prepare' : ''}. Try another word or kind.`}</p><div class="ap-empty-actions">${records.length ? '<a class="app-pill" href="#atlas-about">See the research records</a>' : ''}<button class="app-pill" data-atlas-reset="" type="button">Clear search and filters</button></div></li>`;
  renderAtlasRecords();
}
function renderAtlasRecords() {
  const list = atlasRecords(), culture = atlas.source === 'culture';
  $$('[data-atlas-source]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.atlasSource === atlas.source)));
  $('#atlas-source-note').textContent = culture
    ? `${plural(list.length, 'recovered cultural reading record', 'recovered cultural reading records')}. Records of traditions, not activities to play.`
    : `${plural(list.length, 'recovered research record', 'recovered research records')}. No publication or play approval is implied.`;
  $('#atlas-records').innerHTML = list.map(r => {
    const kind = culture ? 'culture' : r.map ? 'game' : 'research';
    const where = r.region || (r.reportedPlaces && r.reportedPlaces !== 'Location not recorded' ? r.reportedPlaces : 'Place not recorded');
    return `<li class="ap-record"><div class="ap-record-text"><h4 class="ap-record-name">${esc(r.name)}${r.de && r.de !== r.name ? ` <span lang="de">· ${esc(r.de)}</span>` : ''}</h4><p class="ts-small">${esc(r.category)} · ${esc(where)}</p><p class="ap-record-status ts-small">${esc(atlasStatus[kind][0])}</p></div><a aria-label="${esc(`View record: ${r.name}`)}" class="ap-record-open" href="#atlas/${esc(r.id)}">View record<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h12.5M12.5 6.5 18 12l-5.5 5.5"/></svg></a></li>`;
  }).join('');
}
const atlasSteps = text => String(text || '').split(/(?<=[.!?”])\s+(?=[A-Z“])/).map(s => s.trim()).filter(Boolean);
/* The detail's content, from the same records as the cards. A game: its draft rules as steps, the
   story and sources folded; an example: Today's detail of the same experience (or the pack's
   activity) with its draft rules; a record: a research summary, never a ready-to-play set. */
function atlasModel(id) {
  const entry = atlasData().find(e => e.id === id);
  const research = !entry && D.atlas.activities.find(a => a.id === id);
  const culture = !entry && !research && D.atlas.culturalReading.find(a => a.id === id);
  const refs = preparedFiles.atlasReferences ? {kind: 'link', href: href(preparedFiles.atlasReferences), download: 'Faraway-Atlas-entry-references.md', label: 'Download the entry references', meta: 'Where the Atlas records come from · Markdown'} : null;
  if (entry?.kind === 'game') {
    const a = entry.record, note = String(a.note || '');
    const cut = note.indexOf('Checked against');
    const story = (cut > 0 ? note.slice(0, cut) : note).trim();
    const checked = cut > 0 ? note.slice(cut).trim() : '';
    return {
      id, kind: 'atlas-game', title: a.name, description: a.description, place: a.map.place,
      art: {src: entry.art}, type: {icon: entry.icon, label: a.map.type},
      notice: {label: atlasStatus.game[1], text: atlasStatus.game[2]},
      meta: [...a.map.facts.slice(0, 2), a.time || (a.timeMin ? `${a.timeMin}–${a.timeMax} min` : ''), a.setting ? (/outdoors/.test(a.setting) && /indoors/.test(a.setting) ? 'Outdoors or indoors' : /outdoors/.test(a.setting) ? 'Outdoors' : 'Indoors') : ''].filter(Boolean),
      before: {heading: 'Before you begin', text: [a.materials === 'None' ? 'Nothing to prepare.' : `You need: ${a.materials.charAt(0).toLowerCase() + a.materials.slice(1)}.`, a.adaptation]},
      howto: {heading: 'How to play', note: 'Draft rules, written from the sources below.', steps: atlasSteps(a.rules)},
      story: story ? {summary: 'The story behind the game', text: [story]} : null,
      sources: a.sources?.length ? {summary: 'Sources & references', text: [checked], items: a.sources} : null,
      actions: {primary: {kind: 'link', href: '#atlas', action: `show:${id}`, label: 'Show on the map', meta: a.map.place}},
    };
  }
  if (entry?.kind === 'example') {
    const s = entry.record;
    const base = E[id] && todayCopy[id] ? experienceModel(id) : {
      id, kind: 'travel', title: s.name, description: s.description, art: entry.art ? {src: entry.art} : {icon: entry.artIcon}, type: {icon: entry.icon, label: entry.type},
      meta: [`Ages ${s.age} (draft)`, s.time, s.materials],
      before: {heading: 'Before you begin', text: [s.adaptation]},
      actions: {primary: {kind: 'link', href: '#train', label: 'See the travel pack', meta: 'Prepare before travelling'}},
    };
    return {...base,
      notice: {label: atlasStatus.example[1], text: atlasStatus.example[2]},
      howto: {heading: 'How to play', note: 'Draft. The steps may change after review.', steps: atlasSteps(s.rules)},
      sources: {summary: 'Sources & references', text: [String(s.sourceLabel).replace(/^Sprint 01 original/, 'Original').replace(/^Original situational/, 'Original situational')]}};
  }
  if (research) {
    const age = research.age || (research.ageMin ? `${research.ageMin}–${research.ageMax}` : '');
    const players = research.groupMin ? (research.groupMax ? `${research.groupMin}–${research.groupMax} players` : `${research.groupMin} or more players`) : '';
    const time = research.time || (research.timeMin ? `${research.timeMin}–${research.timeMax} min` : '');
    return {
      id, kind: 'atlas-research', title: research.name, description: research.description,
      place: research.reportedPlaces === 'Location not recorded' ? 'Place not recorded' : research.reportedPlaces,
      art: {icon: atlasRecordIcon}, type: {icon: atlasRecordIcon, label: `Research record · ${research.category}`},
      notice: {label: atlasStatus.research[1], text: atlasStatus.research[2]},
      meta: [age && `Ages ${age} (as recorded)`, players, time].filter(Boolean),
      howto: {heading: 'Research summary', note: 'As recorded in the research sample. Not a reviewed set of instructions.', text: [research.rules, research.adaptation && `Recorded adaptation: ${research.adaptation}`].filter(Boolean)},
      sources: {summary: 'Sources & references', text: [`Source as recorded: ${research.sourceLabel}.`, research.note].filter(Boolean)},
      actions: {primary: refs},
    };
  }
  if (culture) return {
    id, kind: 'atlas-culture', title: culture.name, description: culture.description, place: culture.region,
    art: {icon: atlasRecordIcon}, type: {icon: atlasRecordIcon, label: `Cultural reading · ${culture.category}`},
    notice: {label: atlasStatus.culture[1], text: atlasStatus.culture[2]},
    sources: {summary: 'Sources & references', text: [`Source as recorded: ${culture.source}.`]},
    actions: {primary: refs},
  };
  return null;
}
// Opening from the page (a card, the map card, a record) adds a step to history, so Back closes the
// detail; a detail reached any other way closes to #atlas. The opener is the link that was used.
function syncAtlasDetail(id, fromAtlas) {
  // Before the map's script has run, renderAtlas() calls this again once it has.
  if (!detail || !window.FarawayAtlasMap) return;
  const model = id && atlasModel(id);
  if (model) {
    const scope = atlas.view === 'map' ? '#atlas-map-pane' : '#atlas-browse-pane';
    const link = $(`${scope} a[href="#atlas/${id}"]`) || $(`#atlas-records a[href="#atlas/${id}"]`);
    const opener = link?.offsetParent ? link : $('#ap-title');
    if (!detail.isOpen) detailBack = fromAtlas;
    setAtlasFilter(false);
    detail.open(model, {opener, origin: link?.offsetParent ? link.closest('.moment, .ap-record') : null});
    document.title = `${model.title} — Faraway V3`;
  } else if (detail.isOpen) {
    const show = atlasShow;
    atlasShow = null;
    detail.close({restoreFocus: !show});
    if (show) {
      // "Show on the map": the map view, that game chosen and focused, any filter that hid it cleared.
      atlas.view = 'map';
      sessionStorage.setItem('lgf-atlas-view', 'map');
      if (!atlasMatches(atlasData().find(e => e.id === show))) Object.assign(atlas, {q: '', cat: 'all', age: null, prep: false});
      renderAtlas();
      atlasMap?.select(show);
      requestAnimationFrame(() => { $('#atlas-map').scrollIntoView({block: 'center', behavior: 'instant'}); atlasMap?.focus(); });
    }
  }
}
function showAtlas(id) { go('atlas/' + id); }
const atlasFilterToggle = $('#atlas-filter-toggle'), atlasFilterPanel = $('#atlas-filter-panel');
function setAtlasFilter(open, returnFocus = false) {
  atlasFilterPanel.hidden = !open;
  atlasFilterToggle.setAttribute('aria-expanded', String(open));
  if (open) atlasFilterPanel.querySelector('[aria-pressed=true]')?.focus();
  else if (returnFocus) atlasFilterToggle.focus();
}
atlasFilterToggle.addEventListener('click', () => setAtlasFilter(atlasFilterPanel.hidden));
atlasFilterPanel.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); setAtlasFilter(false, true); } });
atlasFilterToggle.addEventListener('keydown', event => { if (event.key === 'Escape' && !atlasFilterPanel.hidden) { event.stopPropagation(); setAtlasFilter(false); } });
document.addEventListener('pointerdown', event => { if (!atlasFilterPanel.hidden && !event.target.closest('.ap-filter')) setAtlasFilter(false); });
atlasFilterPanel.addEventListener('focusout', event => { if (event.relatedTarget && !event.relatedTarget.closest('.ap-filter')) setAtlasFilter(false); });
$('#atlas-search').addEventListener('input', event => { atlas.q = event.target.value; renderAtlas(); });
$('#atlas-search').addEventListener('keydown', event => { if (event.key === 'Escape' && event.target.value) { event.stopPropagation(); atlas.q = ''; renderAtlas(); } });
$('#route-atlas').addEventListener('click', event => {
  const b = event.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.atlasView) {
    const moveFocus = !b.closest('.ap-views');
    atlas.view = d.atlasView;
    sessionStorage.setItem('lgf-atlas-view', atlas.view);
    renderAtlas();
    // From a note or an empty state, focus goes to the switch that now shows the view.
    if (moveFocus) $(`.ap-views [data-atlas-view=${atlas.view}]`).focus();
  } else if (d.atlasCat) { atlas.cat = d.atlasCat; renderAtlas(); }
  else if ('atlasAge' in d) { atlas.age = +d.atlasAge || null; renderAtlas(); }
  else if ('atlasPrep' in d) { atlas.prep = Boolean(d.atlasPrep); renderAtlas(); }
  else if ('atlasReset' in d || b.id === 'atlas-clear') {
    Object.assign(atlas, {q: '', cat: 'all', age: null, prep: false});
    renderAtlas();
    $('#atlas-search').focus();
  } else if (d.atlasSource) { atlas.source = d.atlasSource; renderAtlasRecords(); }
});
/* ---------- Refinement 13.3 / 13.3.1: Our World ----------
   The six chapters as doorways in reading order (Story Chapter): the chapter's own illustration in
   a tall doorway, its number on a sun stone at the door's foot, the title with an arrow, one teaser.
   The title is the one button; its hit area covers the whole chapter, so doorway, title and teaser
   answer together. It opens the existing chapter detail. 1-2-3 / 4-5-6 on wide screens, two
   columns on tablets, one on phones; DOM, tab and visual order are the same. The dotted path
   (drawTrail) only joins neighbours in a row (phones: straight down), so it never suggests another
   order. The moon story is the app variant of the Experience Card, marked as a preschool sample;
   Details opens the shared Experience Detail over Our World (#world/moon). */
const worldArt = n => `assets/world-page/chapter-${n}`;
/* One sentence each, taken from the authored story text (data.js world.chapters[].story): no new
   events, no endings. Editorial layer, as todayCopy is for Today. */
const worldTeasers = {
  'LGF-CH01': 'Finch finds a little blue door on a piece of paper, and Mallow has an idea about what opens it.',
  'LGF-CH02': 'A postcard has slipped out of Finch’s satchel, and Mallow remembers three signs along the way.',
  'LGF-CH03': 'In Lantern Grove, Finch and Mallow want to mark the way with paper lanterns made of colours.',
  'LGF-CH04': 'Finch and Mallow are planning a pretend picnic on Echo Path, which loves gentle rhythms and stories.',
  'LGF-CH05': 'Mallow keeps a shelf for memories, not valuables, and Finch wants to label three discoveries.',
  'LGF-CH06': 'Finch spots another blue doorway in the corner of the map. There is no picture inside it yet.',
};
function worldStoryCard() {
  const e = E.moon;
  if (!e) return '';
  const length = Math.round((tracks.moon?.duration || e.duration) / 60);
  return `<li class="moment convo-card app-card wp-story-card" data-kind="listen" data-state="idle">
<div aria-hidden="true" class="moment-window"><img alt="" class="moment-art" decoding="async" height="714" loading="lazy" src="${href(art(e.art))}" width="1280"/><span class="moment-progress"></span></div>
<div class="wp-story-body">
${typeLine('listen', 'Preschool audio sample · Ages 3–5')}
<h3 class="moment-title">${esc(e.title)}</h3>
<p class="moment-copy">A gentle moon mystery to listen to together. A story of its own, not one of the six chapters below.</p>
<div class="app-foot"><button class="moment-foot" data-label="Listen" data-moment="moon" data-note="A preschool audio sample. A grown-up stays nearby." type="button"><span aria-hidden="true" class="moment-disc">${discIcons}</span><span class="moment-foot-text"><span class="moment-label">Listen</span><span class="app-foot-meta ts-small"><span class="moment-time">${length} min</span><span aria-hidden="true"> · </span>Stay nearby</span></span></button><a aria-label="Details: ${esc(e.title)}" class="app-details" href="${detail ? '#world/moon' : '#experience/moon'}">Details</a></div>
</div>
</li>`;
}
function renderWorld() {
  $('#world-chapters').innerHTML = D.world.chapters.map(c => `<li class="wp-chapter">
<div aria-hidden="true" class="wp-door-wrap"><div class="wp-door"><img alt="" class="wp-door-art" decoding="async" height="1253" loading="lazy" sizes="(max-width: 720px) 120px, (max-width: 1080px) 46vw, 30vw" src="${worldArt(c.number)}-480.webp" srcset="${worldArt(c.number)}-480.webp 480w, ${worldArt(c.number)}-800.webp 800w" width="800"/></div><span class="wp-no">${c.number}</span></div>
<h3 class="wp-chapter-title"><button aria-controls="world-detail" aria-describedby="wp-teaser-${c.number}" aria-expanded="false" class="wp-open" data-world-id="${esc(c.id)}" type="button"><span class="convo-vh">Chapter ${c.number}: </span><span class="wp-open-label">${esc(c.title)}</span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h12.5M12.5 6.5 18 12l-5.5 5.5"/></svg></button></h3>
${worldTeasers[c.id] ? `<p class="wp-teaser" id="wp-teaser-${c.number}">${esc(worldTeasers[c.id])}</p>` : ''}
</li>`).join('');
  $('#world-story').innerHTML = worldStoryCard();
  registerMoments($$('#route-world [data-moment]'));
  new ResizeObserver(drawTrail).observe($('.wp-trail'));
}
/* The path between neighbouring doors of a row, through their sun stones and hidden behind the
   doors themselves: a short dotted wave in each gap. Rows are not joined; one column runs down. */
function drawTrail() {
  const trail = $('.wp-trail'), path = $('.wp-path path');
  if (!trail || !trail.offsetWidth) return;
  const box = trail.getBoundingClientRect();
  const pts = $$('#world-chapters .wp-no').map(n => { const r = n.getBoundingClientRect(); return {x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top}; });
  if (pts.length < 2) return;
  const one = pts.every(p => Math.abs(p.x - pts[0].x) < 4);
  const f = n => Math.round(n * 10) / 10;
  let d = '';
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (one) d += `${d ? '' : `M${f(a.x)} ${f(a.y)}`} L${f(b.x)} ${f(b.y)}`;
    else if (Math.abs(a.y - b.y) < 4) {
      const dx = b.x - a.x;
      d += ` M${f(a.x)} ${f(a.y)} C${f(a.x + dx / 3)} ${f(a.y - 7)} ${f(a.x + dx * 2 / 3)} ${f(b.y + 7)} ${f(b.x)} ${f(b.y)}`;
    }
  }
  path.setAttribute('d', d.trim());
}
let worldReturn = null, worldScroll = 0;
function showWorld(id, from) {
  const c = D.world.chapters.find(x => x.id === id);
  if (!c) return;
  worldReturn = from || null;
  $$('#world-chapters [data-world-id]').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.worldId === id)));
  const d = $('#world-detail');
  d.innerHTML = `<div class="eyebrow">Chapter ${c.number} · adult rehearsal</div><h3>${esc(c.title)}</h3><p>${esc(c.story)}</p><p><i>${esc(c.opening)}</i></p>${c.activities.map(a => `<details class="transcript"><summary>${esc(a.name)} · ${a.minutes} min</summary><p><b>Materials:</b> ${esc(a.materials.join(', '))}</p><p><b>Setup:</b> ${esc(a.setup)}</p><ol>${a.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol><p><b>Adaptation:</b> ${esc(a.adaptation)}</p><p><b>Safety:</b> ${esc(a.safety)}</p><p class="small">${esc(a.age)} · ${esc(a.status)}</p></details>`).join('')}<p class="note">${esc(D.world.status)}. ${esc(D.world.rights)} The planned printable kit (maps, story pages, symbols and host guides) is held until art, rights, print and supervised-play review are complete.</p><button class="btn" data-close="world-detail">Close chapter</button>`;
  d.hidden = false;
  d.focus({preventScroll: true});
  d.scrollIntoView({block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth'});
}
/* Refinement 13.3.1: the moon story's Details opens the shared Experience Detail over Our World, as
   Today's cards do (#world/moon). Opened from the page, Back closes it; reached directly, it closes
   to #world. Only the moon story, the one Experience on this page. */
function syncWorldDetail(id, fromWorld) {
  if (!detail) return;
  if (id === 'moon' && E.moon) {
    const link = $('#world-story a[href="#world/moon"]');
    if (!detail.isOpen) detailBack = fromWorld;
    detail.open(experienceModel('moon'), {opener: link || $('#wp-title'), origin: link?.closest('.app-card')});
    document.title = `${E.moon.title} — Faraway V3`;
  } else if (detail.isOpen) detail.close();
}
const preparedFiles = window.FARAWAY_MEDIA?.files || {};

function bindPreparedFiles(root = document) {
  for (const link of root.querySelectorAll('[data-media-file]')) {
    const path = preparedFiles[link.dataset.mediaFile];
    if (path) {
      link.href = href(path);
    } else {
      link.removeAttribute('href');
      link.hidden = true;
    }
  }
}

function renderTrain() {
  const rows = [E.moon, E.colours, E.market].filter(({ id }) => tracks[id]);
  const song = tracks.song;
  const fullDuration = rows.reduce((total, track) => total + track.duration, song?.duration || 0);
  const scenes = rows.map(({ id, art: artwork, title, duration }) => `
    <div class="session-item">
      <img src="${href(art(artwork))}" alt="">
      <div><h4>${esc(title)}</h4><span class="small">${fmt(duration)} · prepared audio</span></div>
      <button class="btn" data-play="${id}">▶ Play</button>
    </div>`);
  if (song) scenes.push(`
    <div class="session-item">
      <img src="${href(img('leaf-grove'))}" alt="">
      <div><h4>${esc(song.title)}</h4><span class="small">${fmt(song.duration)} · song</span></div>
      <button class="btn" data-intro-play="song">▶ Play song</button>
    </div>`);
  const activities = ['Window discoveries · seated spotting', 'An animal carriage · draw or colour', 'Match and count · paper activity'];
  $('#train-list').innerHTML = scenes.join('') + activities.map(title => `
    <div class="session-item">
      <img src="${href(img('star'))}" alt="">
      <div><h4>${esc(title)}</h4><span class="small">3–10 min · grown-up nearby · paper or imagination</span></div>
      <a class="btn" data-media-file="trainBooklet" target="_blank" rel="noopener">Open booklet</a>
    </div>`).join('');
  $('#train-summary').textContent = preparedFiles.trainPack
    ? `${rows.length} prepared recordings${song ? ' and one song' : ''} · ${fmt(fullDuration)} of audio. A grown-up chooses when to play.`
    : 'The offline ZIP is unavailable in this copy.';
}
/* ---------- Refinement 13.4: My Faraway, the family's personal collection ----------
   The data is unchanged: `data` in localStorage key 'lgf-v3-preview' ({saved, age, intention, rhythm}),
   validate(), defaults(), save(), notice(), the export file faraway-preview-preferences.json, the 20 kB
   import limit and reset = defaults(). This layer only shows it: the favourites as Today's Experience
   Cards (Details → #my/<id>, the shared Experience Detail), an intention panel, and one Settings sheet
   (createFarawaySheet, the detail's layer shell) that also holds the intention editor as a second view. */
let myScroll = 0, myRendered = [], myUndo = null;
const myHeart = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20.2s-7.8-4.6-7.8-10.1A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 7.8 2.7c0 5.5-7.8 10.1-7.8 10.1Z"/></svg>';
const myIds = () => data.saved.filter(id => E[id] && todayCopy[id]);
function renderMy() {
  myUndo = null;
  $('#my-feedback').hidden = true;
  renderMyCollection();
  renderMyIntention();
  renderMyStorage();
}
function renderMyCollection() {
  const ids = myIds();
  myRendered = [...data.saved];
  $('#my-list').innerHTML = ids.map(id => experienceCard(E[id], 'my')).join('');
  $('#my-list').hidden = !ids.length;
  $('#my-empty').hidden = Boolean(ids.length);
  $('.my-collection').classList.toggle('is-empty', !ids.length);
  // A saved id the catalogue no longer has is never shown or invented; it is only counted.
  const missing = data.saved.length - ids.length;
  $('#my-count').textContent = ids.length ? `${ids.length === 1 ? '1 saved' : `${ids.length} saved`}${missing ? ` · ${missing === 1 ? '1 is' : `${missing} are`} no longer in this preview` : ''}` : '';
  registerMoments($$('#my-list [data-moment]'));
}
// Remove a favourite: the collection, the detail's Save button and the Atlas detail all read data.saved.
function myRemove(id) {
  const index = data.saved.indexOf(id);
  if (index < 0) return;
  data.saved = data.saved.filter(x => x !== id);
  save();
  myFeedback(id, index);
}
function myFeedback(id, index) {
  renderMyCollection();
  myUndo = {id, index};
  $('#my-feedback-text').textContent = `${E[id].title} removed from your favourites.`;
  $('#my-feedback').hidden = false;
  $('#my-undo').focus({preventScroll: true});
}
$('#my-undo').addEventListener('click', () => {
  if (!myUndo) return;
  const {id, index} = myUndo;
  if (!data.saved.includes(id)) data.saved.splice(Math.min(index, data.saved.length), 0, id);
  save();
  myUndo = null;
  renderMyCollection();
  $('#my-feedback').hidden = true;
  $('#my-announce').textContent = `${E[id].title} is back in your favourites.`;
  $(`#my-list [data-unsave="${id}"]`)?.focus();
});
$('#my-list').addEventListener('click', event => {
  const button = event.target.closest('[data-unsave]');
  if (button) myRemove(button.dataset.unsave);
});

function renderMyIntention() {
  const panel = $('#my-intention');
  const chosen = intentions.includes(data.intention);
  panel.dataset.state = chosen ? 'chosen' : 'unset';
  panel.innerHTML = `<img alt="" aria-hidden="true" class="my-intention-art" decoding="async" height="478" loading="lazy" src="${href('assets/menu/edge-leaves-left.webp')}" width="248"/>
<div class="my-intention-text">${chosen
    ? `<p class="my-intention-label ts-label">Our family intention</p><h2 class="ts-h3" id="my-intention-title">${esc(data.intention)}.</h2><p class="my-intention-rhythm">${esc(data.rhythm)}.</p>`
    : '<h2 class="ts-h3" id="my-intention-title">Something to explore together.</h2><p>A little idea for your family to come back to. Whenever it feels right.</p>'}</div>
<div class="my-intention-actions">${chosen
    ? '<button aria-haspopup="dialog" class="app-pill" data-my-intention="" type="button">Change intention</button><button class="my-text-button" data-my-clear="" type="button">Remove</button>'
    : '<button aria-haspopup="dialog" class="app-pill" data-my-intention="" type="button">Choose an intention</button>'}</div>`;
}
$('#my-intention').addEventListener('click', event => {
  if (event.target.closest('[data-my-intention]')) openMySheet('intention', event.target.closest('button'));
  else if (event.target.closest('[data-my-clear]')) {
    // The existing clear logic, unchanged.
    data.intention = ''; data.rhythm = rhythms[0]; save();
    renderMyIntention();
    $('#my-announce').textContent = 'Intention removed.';
    $('#my-intention [data-my-intention]').focus();
  }
});
// Said only as far as the storage really works.
function renderMyStorage() {
  $('#my-storage').textContent = storeOK ? 'Your favourites and preferences are saved in this browser.' : 'Browser storage is unavailable, so your favourites and preferences last only until this page is reloaded.';
}

/* ---------- The Settings sheet: settings view and intention view, one layer ---------- */
const mySheet = window.createFarawaySheet ? window.createFarawaySheet({layer: $('#my-sheet'), onDismiss: () => closeMySheet()}) : null;
let mySheetFrom = null; // 'settings' when the intention editor was opened from Settings
function closeMySheet(focus = null) {
  mySheetFrom = null;
  mySheet?.close({focus});
}
function openMySheet(viewName, opener) {
  if (!mySheet) return;
  if (detail?.isOpen) return;
  mySheetFrom = null;
  mySheet.open(viewName === 'intention' ? intentionView() : settingsView(), {opener});
}
const myAgeNote = () => data.age ? `Age ${data.age}. Today shows the same experiences, with simple ways to adapt them as you play.` : 'No age set. Every experience here is made for ages 3 to 5.';
function settingsView({status = '', focus = null} = {}) {
  const chosen = intentions.includes(data.intention);
  return {
    title: 'Settings',
    focus,
    body: `<div class="ms">
<section aria-labelledby="__ID__-family" class="ms-group"><h3 class="ms-heading" id="__ID__-family">Family preferences</h3>
<p class="ms-label" id="__ID__-age">Child’s age</p>
<div aria-labelledby="__ID__-age" class="app-pills" role="group"><button aria-pressed="${!data.age}" class="app-pill" data-ms-age="" type="button">Any age</button>${[3, 4, 5].map(a => `<button aria-pressed="${data.age === a}" class="app-pill" data-ms-age="${a}" type="button">${a}</button>`).join('')}</div>
<p class="ms-note ts-small" id="__ID__-age-note">${myAgeNote()}</p></section>
<section aria-labelledby="__ID__-intention" class="ms-group"><h3 class="ms-heading" id="__ID__-intention">Family intention</h3>
<div class="ms-row"><p>${chosen ? `${esc(data.intention)} · ${esc(data.rhythm)}` : 'None chosen yet.'}</p><button class="app-pill" data-ms-intention="" type="button">${chosen ? 'Change intention' : 'Choose an intention'}</button></div></section>
<section aria-labelledby="__ID__-privacy" class="ms-group"><h3 class="ms-heading" id="__ID__-privacy">Privacy and local storage</h3>
${storeOK
    ? '<p>Faraway keeps your favourites, your child’s age and your family intention in this browser’s local storage, on this device only. Nothing is sent to a server, and there is no account or child profile.</p>'
    : '<p>Browser storage is unavailable here, so your favourites, age and intention last only until this page is reloaded. Nothing is sent to a server, and there is no account or child profile.</p>'}
<p>No photos, recordings or notes are kept. Clearing your browser data removes your preferences, and another browser or device won’t have them. Your choice of map or list in the Atlas is remembered for this visit only.</p></section>
<section aria-labelledby="__ID__-file" class="ms-group"><h3 class="ms-heading" id="__ID__-file">Your preferences file</h3>
<p>Export saves a copy as a small JSON file (faraway-preview-preferences.json). It isn’t an automatic backup or cloud copy: export again after changes. Import reads a file exported from Faraway and replaces your current favourites, age and intention.</p>
<div class="ms-actions"><button class="app-pill" data-ms-export="" type="button">Export preferences</button><input accept="application/json" class="ms-file-input" id="__ID__-import" type="file"/><label class="app-pill ms-file" for="__ID__-import">Import preferences</label></div></section>
<section aria-labelledby="__ID__-reset" class="ms-group"><h3 class="ms-heading" id="__ID__-reset">Reset preview data</h3>
<p>Removes your favourites, age and intention from this browser.</p>
<div class="ms-actions" data-ms-reset-start=""><button class="app-pill" data-ms-reset="" type="button">Reset preview data</button></div>
<div class="ms-confirm" data-ms-confirm="" hidden="" role="group" aria-labelledby="__ID__-confirm"><p id="__ID__-confirm"><strong>Reset everything on this browser?</strong> Your favourites, age and intention will be removed. This can’t be undone; export first to keep a copy.</p><div class="ms-actions"><button class="ms-danger" data-ms-reset-yes="" type="button">Reset preview data</button><button class="app-pill" data-ms-reset-no="" type="button">Cancel</button></div></div></section>
<p aria-live="polite" class="ms-status" role="status">${esc(status)}</p>
</div>`,
    bind: (panel, id) => {
      const say = text => { panel.querySelector('.ms-status').textContent = text; };
      panel.querySelectorAll('[data-ms-age]').forEach(b => b.addEventListener('click', () => {
        const age = b.dataset.msAge ? +b.dataset.msAge : null;
        // Today's filter rule: choosing the set age again leaves it unset.
        data.age = age && data.age !== age ? age : null;
        save();
        renderAge();
        panel.querySelectorAll('[data-ms-age]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.msAge ? +x.dataset.msAge === data.age : !data.age)));
        panel.querySelector(`#${id}-age-note`).textContent = myAgeNote();
        say(storeOK ? (data.age ? `Age ${data.age} saved on this browser.` : 'Age cleared.') : notice());
      }));
      panel.querySelector('[data-ms-intention]').addEventListener('click', () => {
        mySheetFrom = 'settings';
        mySheet.show(intentionView());
      });
      panel.querySelector('[data-ms-export]').addEventListener('click', () => {
        const u = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'}));
        const a = document.createElement('a');
        a.href = u; a.download = 'faraway-preview-preferences.json'; a.click();
        setTimeout(() => URL.revokeObjectURL(u), 1000);
        say('Exported faraway-preview-preferences.json. Keep it somewhere safe.');
      });
      panel.querySelector('.ms-file-input').addEventListener('change', async ev => {
        // The existing import: at most 20 kB, validate() keeps only known ids and values.
        try {
          const f = ev.target.files[0];
          if (!f || f.size > 20000) throw Error();
          data = validate(JSON.parse(await f.text()));
          save();
          renderMy();
          renderAge();
          mySheet.show(settingsView({status: 'Imported. ' + notice(), focus: '.ms-file-input'}));
        } catch {
          say('Could not import. Choose a valid Faraway preview JSON.');
        }
        ev.target.value = '';
      });
      const confirmBox = panel.querySelector('[data-ms-confirm]'), start = panel.querySelector('[data-ms-reset-start]');
      panel.querySelector('[data-ms-reset]').addEventListener('click', () => {
        start.hidden = true; confirmBox.hidden = false;
        panel.querySelector('[data-ms-reset-no]').focus();
      });
      panel.querySelector('[data-ms-reset-no]').addEventListener('click', () => {
        confirmBox.hidden = true; start.hidden = false;
        panel.querySelector('[data-ms-reset]').focus();
        say('Nothing was reset.');
      });
      panel.querySelector('[data-ms-reset-yes]').addEventListener('click', () => {
        data = defaults();
        save();
        renderMy();
        renderAge();
        mySheet.show(settingsView({status: 'Preview data reset.', focus: '[data-ms-reset]'}));
      });
    },
  };
}
function intentionView() {
  const fromSettings = mySheetFrom === 'settings';
  const radio = (name, value, checked) => `<label class="mi-option"><input${checked ? ' checked=""' : ''} name="${name}" type="radio" value="${esc(value)}"/><span>${esc(value)}</span></label>`;
  return {
    title: 'Our family intention',
    close: 'Close without saving',
    body: `<form class="ms mi" id="__ID__-form" novalidate="">
<p class="ms-lede">A little idea to come back to, not a goal to keep. There is no schedule.</p>
<fieldset class="mi-set" aria-describedby="__ID__-error"><legend class="ms-heading">What would you like to explore together?</legend><div class="mi-options">${intentions.map(v => radio('intention', v, data.intention === v)).join('')}</div>
<p class="mi-error" hidden="" id="__ID__-error">Choose an intention to keep.</p></fieldset>
<fieldset class="mi-set"><legend class="ms-heading">Our rhythm</legend><div class="mi-options">${rhythms.map(v => radio('rhythm', v, data.rhythm === v)).join('')}</div></fieldset>
</form>`,
    foot: `<button class="btn primary mi-keep" form="__ID__-form" type="submit">Keep this intention</button><button class="app-pill" data-mi-cancel="" type="button">Cancel</button>`,
    bind: (panel, id) => {
      const form = panel.querySelector('form'), error = panel.querySelector(`#${id}-error`);
      form.addEventListener('change', () => { error.hidden = true; });
      form.addEventListener('submit', event => {
        event.preventDefault();
        const intention = form.elements.intention.value, rhythm = form.elements.rhythm.value;
        if (!intentions.includes(intention)) {
          error.hidden = false;
          form.querySelector('input[name=intention]').focus();
          return;
        }
        data.intention = intention;
        data.rhythm = rhythms.includes(rhythm) ? rhythm : rhythms[0];
        save();
        renderMyIntention();
        if (fromSettings) {
          mySheetFrom = null;
          mySheet.show(settingsView({status: storeOK ? 'Intention kept.' : notice(), focus: '[data-ms-intention]'}));
        } else {
          closeMySheet($('#my-intention [data-my-intention]'));
          $('#my-announce').textContent = storeOK ? 'Intention kept.' : notice();
        }
      });
      // Cancel never saves: back to Settings, or close.
      panel.querySelector('[data-mi-cancel]').addEventListener('click', () => {
        if (fromSettings) { mySheetFrom = null; mySheet.show(settingsView({focus: '[data-ms-intention]'})); }
        else closeMySheet();
      });
    },
  };
}
$$('[data-my-settings]').forEach(button => button.addEventListener('click', () => openMySheet('settings', button)));

/* #my/<id>: My Faraway with a favourite's Experience Detail over it (the #today/<id> pattern). Coming
   back, a favourite removed in the detail leaves the collection, with the same feedback and Undo. */
function syncMyDetail(id, fromMy) {
  if (!detail) return;
  if (id && E[id] && todayCopy[id]) {
    mySheet?.close({restoreFocus: false, instant: true});
    const link = $(`#my-list a[href="#my/${id}"]`);
    if (!detail.isOpen) detailBack = fromMy;
    detail.open(experienceModel(id), {opener: link || $('#my-title'), origin: link?.closest('.app-card')});
    document.title = `${E[id].title} — Faraway V3`;
    return;
  }
  const was = detail.isOpen ? detail.model?.id : null;
  if (detail.isOpen) detail.close();
  if (myRendered.join() !== data.saved.join()) {
    const gone = was && myRendered.includes(was) && !data.saved.includes(was);
    if (gone) myFeedback(was, myRendered.indexOf(was));
    else {
      renderMyCollection();
      if (was) $(`#my-list a[href="#my/${was}"]`)?.focus({preventScroll: true});
    }
  }
}
$('#menu').onclick=()=>$('#navlinks').classList.contains('open')?closeMenu(true):openMenu();document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset;if(d.play){go('experience/'+d.play);start(d.play)}else if(d.introPlay)toggleAudio(d.introPlay);else if(d.age){data.age=data.age===+d.age?null:+d.age;save();renderAge()}else if(d.context){filter=d.context;renderToday()}else if(d.atlasId)showAtlas(d.atlasId);else if(d.worldId)showWorld(d.worldId,b);else if(d.close){document.getElementById(d.close).hidden=true;/* Refinement 13.3: back to the chapter that opened it. */if(d.close==="world-detail"){$$('#world-chapters [data-world-id]').forEach(x=>x.setAttribute('aria-expanded','false'));if(worldReturn?.isConnected)worldReturn.focus()}}});

/* ---------- Refinement 01: header menu, hero cover, narrated discovery layer ---------- */
function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* Refinement 04.1: the menu is a full-viewport contents page under the bar. While it is open the
   page behind keeps its place but takes no input (inert, no scroll), Tab stays in the bar and the
   menu, and Escape or the close action brings focus back to the menu button. */
let menuInert = [];
const menuIsOpen = () => $('#navlinks').classList.contains('open');

function openMenu() {
  const menu = $('#navlinks');
  finishMenuHandover();
  menu.scrollTop = 0;
  menu.classList.add('open');
  $('#site-header').classList.add('menu-open');
  document.documentElement.classList.add('menu-locked');
  menuInert = [...document.body.children].filter(element => element.id !== 'site-header' && !element.inert);
  for (const element of menuInert) element.inert = true;
  $('#menu').setAttribute('aria-expanded', 'true');
  $('#menu').setAttribute('aria-label', 'Close menu');
  requestAnimationFrame(() => { $('#menu-title').focus({preventScroll: true}); sizeMenuEdge(); });
}

/* Refinement 04.6: the menu's edge pieces never touch a word, a doorway or a control. The foliage
   rises from the lower corners as far as the composition leaves room (8px of air), and is left out
   when the menu scrolls (short screens) or the room is too small; a piece beside the question is
   left out when it would leave the screen. Runs on open and on resize. */
function sizeMenuEdge() {
  const panel = $('#navlinks');
  if (!panel.classList.contains('open') || !matchMedia('(min-width: 901px)').matches) return;
  const p = panel.getBoundingClientRect();
  // Where things will rest: the opening still has them a few pixels low while this runs.
  const lift = element => new DOMMatrixReadOnly(getComputedStyle(element).transform === 'none' ? undefined : getComputedStyle(element).transform).m42;
  const settled = (element, moving = element) => { const r = element.getBoundingClientRect(), dy = lift(moving); return {left: r.left, right: r.right, top: r.top - dy, bottom: r.bottom - dy}; };
  const head = $('.menu-head');
  const blocks = [settled($('.menu-title'), head), ...$$('.way').map(way => settled(way))];
  const clear = (x0, y0, x1, y1) => blocks.every(r => r.right + 8 <= x0 || r.left - 8 >= x1 || r.bottom + 8 <= y0 || r.top - 8 >= y1);
  const scrolls = panel.scrollHeight > panel.clientHeight + 1;
  for (const leaf of $$('.edge-leaves')) {
    const ratio = +leaf.getAttribute('width') / +leaf.getAttribute('height');
    const left = leaf.classList.contains('edge-leaves-left');
    const fits = h => { const w = h * ratio, x0 = left ? p.left : p.right - w; return clear(x0, p.bottom - h, x0 + w, p.bottom); };
    let h = Math.min(p.height * .34, 300);
    while (h >= 140 && !fits(h)) h -= 6;
    leaf.hidden = scrolls || h < 140;
    if (!leaf.hidden) leaf.style.height = `${Math.round(h)}px`;
  }
  for (const piece of $$('.menu-edge-head img')) {
    piece.hidden = false;
    const r = settled(piece, head);
    piece.hidden = r.left < p.left + 12 || r.right > p.right - 12 || !clear(r.left, r.top, r.right, r.bottom);
  }
}
window.addEventListener('resize', () => requestAnimationFrame(sizeMenuEdge));

// handover: the conversation is about to grow over the menu, so the menu stays visible beneath it
// (taking no input) until finishMenuHandover() removes it. Never two layers to use at once.
function closeMenu(returnFocus = false, {handover = false} = {}) {
  const menu = $('#navlinks');
  if (!menu?.classList.contains('open')) return;
  menu.classList.remove('open');
  if (handover) menu.classList.add('leaving');
  else $('#site-header').classList.remove('menu-open');
  for (const element of menuInert) element.inert = false;
  menuInert = [];
  document.documentElement.classList.remove('menu-locked');
  $('#menu').setAttribute('aria-expanded', 'false');
  $('#menu').setAttribute('aria-label', 'Open menu');
  if (returnFocus) $('#menu').focus();
}

function finishMenuHandover() {
  const menu = $('#navlinks');
  if (!menu.classList.contains('leaving')) return;
  menu.style.transition = 'none';
  menu.classList.remove('leaving');
  $('#site-header').classList.remove('menu-open');
  void menu.offsetHeight;
  menu.style.transition = '';
}

// Tab and Shift+Tab stay inside the bar and the open menu.
$('#site-header').addEventListener('keydown', event => {
  if (event.key !== 'Tab' || !menuIsOpen()) return;
  const stops = [...$('#site-header').querySelectorAll('a[href], button:not([disabled])')]
    .filter(element => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden');
  if (!stops.length) return;
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

// Ask Faraway (the bar) and Create (the menu): the one conversation, resumed if it is minimised.
// From the open menu, the menu hands over: the cobalt room grows from where it was asked for.
function talkToFaraway(trigger) {
  const fromMenu = menuIsOpen();
  if (!conversation) {
    closeMenu();
    return askFaraway();
  }
  const way = trigger.closest('.way');
  const origin = way?.querySelector('.way-window') || trigger;
  closeMenu(false, {handover: fromMenu});
  conversation.open({opener: fromMenu ? $('#menu') : trigger, origin}).then(finishMenuHandover);
}

// One bottom layer: the track that is playing, the minimised conversation, or both.
function syncLayer() {
  const open = Boolean(playing) || conversationDocked;
  const layer = $('#playbar');
  if (layer.hidden === open) layer.hidden = !open;
  const track = layer.querySelector('.layer-inner');
  if (track.hidden === Boolean(playing)) track.hidden = !playing;
  $('#bar-convo').hidden = !conversationDocked;
  // While a conversation waits in the layer, it is the way back to Faraway: no second "Ask".
  $('#bar-ask').hidden = conversationDocked;
  document.body.classList.toggle('has-player', open);
}

$('#site-header').addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && link.getAttribute('href') === location.hash) {
    event.preventDefault();
    route(true);
  }
});
$('#site-header').addEventListener('focusout', event => {
  if (event.relatedTarget && !$('#site-header').contains(event.relatedTarget)) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (menuIsOpen()) closeMenu(true);
});

/* Refinement 10: the shared player's tour controller (assets/tour.js). It owns no audio: it reads
   the playhead, moves the page while the visitor follows along and runs the manifest's cues. */
if (tracks.tour && window.createFarawayTour) {
  tour = window.createFarawayTour({
    manifest: TOUR,
    audio: A,
    position: clipTime,
    isActive: () => playing === 'tour',
    isPaused: () => A.paused || Boolean(A.error) || Boolean(audioError),
    isFinished: finished,
    isHome: () => view === 'home',
    hasSound: () => Boolean(playing),
    errorText: () => audioError,
    play: at => start('tour', true, at ?? null),
    seek: at => start('tour', !A.paused && !finished(), at),
    pause: () => { ++requestVersion; A.pause(); },
  });
}

const meet = $('#meet-faraway');
if (meet) {
  const intro = tracks.tour;
  const spokenLength = seconds => seconds < 60 ? `${seconds} seconds` : `${Math.floor(seconds / 60)} minute${seconds >= 120 ? 's' : ''} ${seconds % 60} seconds`;
  const seconds = Math.round(intro?.duration || 0);
  if (intro?.path && tour) {
    $('#meet-duration').textContent = fmt(seconds);
  } else {
    meet.disabled = true;
    $('#meet-duration').textContent = 'Unavailable';
  }
  // Loudness of the tour recording in 64 equal slices (assets/tour-manifest.js).
  const INTRO_ENVELOPE = TOUR?.envelope?.length ? TOUR.envelope : Array(64).fill(.6);
  const BARS = 22;
  const levels = Array.from({length: BARS}, (_, bar) => {
    const from = bar * INTRO_ENVELOPE.length / BARS;
    const to = (bar + 1) * INTRO_ENVELOPE.length / BARS;
    let sum = 0;
    for (let i = Math.floor(from); i < Math.ceil(to); i++) {
      sum += INTRO_ENVELOPE[i] * (Math.min(to, i + 1) - Math.max(from, i));
    }
    return sum / (to - from);
  });
  const low = Math.min(...levels);
  const high = Math.max(...levels);
  const wave = $('#meet-wave');
  wave.innerHTML = levels
    .map((level, i) => `<i style="--i:${i};--h:${(.2 + .8 * (level - low) / Math.max(.001, high - low)).toFixed(2)}"></i>`)
    .join('');
  const bars = [...wave.children];
  const elapsed = $('#meet-elapsed');
  const labels = {
    idle: `Meet Faraway: an audio-guided tour of Faraway, ${spokenLength(seconds)}. The page follows the narration; you can turn that off in the player.`,
    resume: 'Meet Faraway: resume the audio-guided tour where it stopped.',
    playing: 'Pause Meet Faraway',
    paused: 'Resume Meet Faraway',
    ended: 'Replay Meet Faraway',
  };
  let state = 'idle';
  let head = -1;
  let shownSecond = -1;
  let frame = 0;
  let enterTimer = 0;

  const meetState = () => {
    if (playing !== 'tour') return 'idle';
    if (A.ended) return 'ended';
    return !A.paused && !A.error && !audioError ? 'playing' : 'paused';
  };
  const position = () => scrubbing ? scrubTime : pendingSeek?.id === 'tour' ? pendingSeek.time : A.currentTime;
  const hero = $('#hero');

  function paint() {
    const duration = playing === 'tour' && Number.isFinite(A.duration) ? A.duration : intro?.duration ?? 0;
    const time = state === 'idle' ? 0 : position();
    const share = state === 'ended' ? 1 : duration ? Math.min(1, time / duration) : 0;
    // At the end every bar is played and no bar is under the playhead.
    const next = share >= 1 ? BARS : Math.min(BARS - 1, Math.floor(share * BARS));
    if (next !== head) {
      head = next;
      bars.forEach((bar, i) => {
        bar.classList.toggle('is-played', i < head);
        bar.classList.toggle('is-head', i === head);
      });
    }
    const second = Math.floor(state === 'ended' ? duration : time);
    if (second !== shownSecond) {
      shownSecond = second;
      elapsed.textContent = fmt(second);
    }
  }

  function loop() {
    frame = 0;
    paint();
    // The loop runs only while the voice plays and the pill is on screen; timeupdate keeps it honest otherwise.
    if (state === 'playing' && !hero?.classList.contains('is-offscreen')) frame = requestAnimationFrame(loop);
  }

  syncMeet = () => {
    const next = meetState();
    if (next !== state) {
      if (state === 'idle' && next !== 'idle' && !reducedMotion()) {
        clearTimeout(enterTimer);
        meet.dataset.enter = '';
        enterTimer = setTimeout(() => delete meet.dataset.enter, 420 + BARS * 14 + 40);
      }
      if (next === 'idle') {
        clearTimeout(enterTimer);
        delete meet.dataset.enter;
      }
      state = next;
      meet.dataset.state = state;
    }
    if (intro?.path && tour) meet.setAttribute('aria-label', labels[state === 'idle' && tour.resumeAt !== null ? 'resume' : state]);
    paint();
    if (state === 'playing' && !frame) frame = requestAnimationFrame(loop);
  };

  // Focus stays on the pill: it is the player, so play, pause, resume and replay all happen here.
  // Starting (or replaying) the tour turns follow along on; pause and resume keep the visitor's choice.
  meet.addEventListener('click', () => {
    if (!tour) return;
    if (playing === 'tour' && !finished()) toggleAudio('tour');
    else tour.begin();
  });
  syncMeet();

}

const seekInput = $('#bar-seek');
const trackDuration = trackLength;
seekInput.addEventListener('input', () => {
  if (!playing) return;
  scrubbing = true;
  scrubTime = seekInput.value / 1000 * trackDuration();
  updateAudio();
});
seekInput.addEventListener('change', () => {
  if (!playing) {
    scrubbing = false;
    return;
  }
  const time = seekInput.value / 1000 * trackDuration();
  scrubbing = false;
  start(playing, !A.paused, time);
});

// The one way into the scripted assistant, shared by the audio layer, the #ready bridge and the
// birthday moment. With a prompt it runs the assistant's own prepared example for that prompt
// (the same as tapping its example on #create); without one it opens open-ended.
const chatGreeting = $('#chat')?.innerHTML ?? '';
let askedWithContext = false;
function askFaraway(prompt) {
  if (playing && !A.paused) {
    ++requestVersion;
    A.pause();
  }
  go('create');
  const input = $('#ask');
  if (prompt) {
    const example = $$('#route-create [data-prompt]').find(button => button.dataset.prompt === prompt);
    if (example && !example.disabled) example.click();
    else if (input && !input.disabled) {
      // No ready-made example button: ask through the same form a visitor types into.
      input.value = prompt;
      $('#ask-form')?.requestSubmit();
    }
    askedWithContext = true;
  } else if (askedWithContext) {
    // Leave no earlier example behind: the general entry starts from the greeting.
    $('#chat').innerHTML = chatGreeting;
    $('#ask-result').replaceChildren();
    if (input) input.value = '';
    askedWithContext = false;
  }
  if (input && !input.disabled) requestAnimationFrame(() => input.focus());
}
// During the tour, Ask Faraway opens the one shared conversation over the page (the tour waits,
// paused where it was); elsewhere it keeps its way into #create.
$('#bar-ask').addEventListener('click', event => {
  if (playing === 'tour' && conversation) talkToFaraway(event.currentTarget);
  else askFaraway();
});
$$('[data-ask-faraway]').forEach(button => button.addEventListener('click', () => askFaraway(button.dataset.askPrompt)));

new IntersectionObserver(([entry]) => {
  $('#site-header').classList.toggle('is-scrolled', !entry.isIntersecting);
}).observe($('#scroll-sentinel'));

/* Refinement 04.4: the header's anchors explain the landing page. The link whose section owns the
   reading line (a third of the way down the space under the header) carries
   aria-current="location"; "page" stays with the product routes in the menu. Nothing is current
   over the hero and the ready moments, between the four sections, or on a product route. While an
   anchor's own scroll is under way, its link holds, so the links it passes do not flicker. */
var anchorSpy, anchorLock = null, anchorLockTimer = 0, anchorFrame = 0;
function lockAnchorSpy(hash) {
  anchorLock = hash ? '#' + hash : '';
  clearTimeout(anchorLockTimer);
  const release = () => { anchorLock = null; clearTimeout(anchorLockTimer); window.removeEventListener('scrollend', release); updateAnchorSpy(); };
  window.addEventListener('scrollend', release, {once: true});
  anchorLockTimer = setTimeout(release, 1600);
  updateAnchorSpy();
}
function updateAnchorSpy() {
  anchorFrame = 0;
  anchorSpy = anchorSpy || $$('.nav-landing a[href^="#"]').map(link => [link, document.getElementById(link.getAttribute('href').slice(1))]).filter(([, section]) => section);
  let current = '';
  if (view === 'home') {
    if (anchorLock !== null) current = anchorLock;
    else {
      const top = $('#site-header').getBoundingClientRect().bottom;
      const line = top + (window.innerHeight - top) / 3;
      /* Where two sections overlap (Beyond starts over the end of the blue talk field), the later one is being read. */
      const hit = anchorSpy.filter(([, section]) => { const r = section.getBoundingClientRect(); return r.top <= line && r.bottom > line; }).pop();
      if (hit) current = hit[0].getAttribute('href');
    }
  }
  anchorSpy.forEach(([link]) => link.getAttribute('href') === current ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current'));
}
const queueAnchorSpy = () => { if (!anchorFrame) anchorFrame = requestAnimationFrame(updateAnchorSpy); };
window.addEventListener('scroll', queueAnchorSpy, {passive: true});
window.addEventListener('resize', queueAnchorSpy);
/* A second click on the anchor (or the logo) already in the address bar scrolls there again; the footer's links too. */
$$('.nav-primary a[href^="#"], .site-nav .brand, .site-footer a[href^="#"]').forEach(link => link.addEventListener('click', event => {
  if (link.getAttribute('href') !== (location.hash || '#home')) return;
  event.preventDefault();
  route(true);
}));

const heroSection = $('#hero');
if (heroSection) {
  new IntersectionObserver(([entry]) => {
    heroSection.classList.toggle('is-offscreen', !entry.isIntersecting);
    syncMeet();
  }).observe(heroSection);
}

// "Just tell Faraway." and the Ask Faraway panels on Today and the Atlas: the orb's slow motion runs
// only while its surface is on screen (conversation.css). 14.2: the panels too, and no orb moves
// while the tab is in the background.
const orbSurfaces = new IntersectionObserver(entries => {
  for (const entry of entries) entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
});
$$('#how-it-works.talk-world, .app-ask').forEach(surface => orbSurfaces.observe(surface));
const backgrounded = () => document.documentElement.classList.toggle('is-backgrounded', document.visibilityState === 'hidden');
document.addEventListener('visibilitychange', backgrounded);
backgrounded();

new ResizeObserver(([entry]) => {
  const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.target.offsetHeight;
  document.documentElement.style.setProperty('--player-h', `${Math.ceil(height)}px`);
}).observe($('#playbar'));

/* ---------- Refinement 02.1 / 03: in-place players on the home page ---------- */
// The #ready moments and the Personal Session in "Just tell Faraway." play in place through the same
// <audio> element as the intro, so starting one always stops the other; each player mirrors the
// shared layer's state. Two buttons may share a track (the moon story); both show its state.
// Refinement 13.1: players register here, so Today's cards (rebuilt on every filter) join the
// landing page's; a player that has left the page is dropped.
const momentEntries = [];
const momentLength = seconds => seconds < 90 ? `${Math.round(seconds)} sec` : `${Math.round(seconds / 60)} min`;
const momentSpoken = seconds => seconds < 90 ? `${Math.round(seconds)} seconds` : `${Math.round(seconds / 60)} minutes`;
function registerMoments(buttons) {
  for (let i = momentEntries.length - 1; i >= 0; i--) if (!momentEntries[i].button.isConnected) momentEntries.splice(i, 1);
  for (const button of buttons) {
    const id = button.dataset.moment;
    const track = tracks[id];
    const item = button.closest('.moment, [data-moment-item]') || button;
    const name = E[id]?.title || track?.title || '';
    const duration = track?.duration || 0;
    const time = button.querySelector('.moment-time');
    // A #ready footer shows the length at rest and the elapsed time while in use; the session
    // button in "Just tell Faraway." shows time only while in use (its length is in its own list).
    const showsLength = button.classList.contains('moment-foot') || button.hasAttribute('data-length');
    if (!track?.path) {
      button.disabled = true;
      time.textContent = 'Unavailable';
    }
    const meta = button.querySelector('.moment-meta')?.textContent || '';
    const note = button.dataset.note || '';
    momentEntries.push({id, button, item, name, duration, time, idle: button.dataset.label, rest: showsLength ? momentLength(duration) : '',
      about: [meta, note].filter(Boolean).join('. ').replace(/\.?$/, '.'),
      label: button.querySelector('.moment-label'), progress: item.querySelector('.moment-progress'), state: ''});
    // Focus stays on the button: it is the player, so play, pause and resume all happen here.
    button.addEventListener('click', () => {
      lastPlayer = button;
      toggleAudio(id);
    });
  }
  syncMoments();
}
syncMoments = () => {
  for (const entry of momentEntries) {
    const {id, button, item, name} = entry;
    if (button.disabled) continue;
    const selected = playing === id;
    const state = !selected ? 'idle'
      : finished() ? 'ended'
      : !A.paused && !A.error && !audioError ? 'playing' : 'paused';
    const duration = selected ? trackLength() : entry.duration;
    const position = !selected ? 0 : scrubbing ? scrubTime : clipTime();
    const share = state === 'ended' ? 1 : duration ? Math.min(1, position / duration) : 0;
    entry.progress?.style.setProperty('--p', share.toFixed(4));
    entry.time.textContent = state === 'idle' || state === 'ended' ? entry.rest : fmt(position);
    if (state === entry.state) continue;
    entry.state = state;
    item.dataset.state = state;
    const words = {
      idle: [entry.idle, `${entry.idle}: ${name}, ${momentSpoken(entry.duration)}. Plays here. ${entry.about === '.' ? '' : entry.about}`.trim()],
      playing: ['Pause', `Pause ${name}`],
      paused: ['Resume', `Resume ${name}`],
      ended: [entry.idle, `${entry.idle} again: ${name}`],
    }[state];
    entry.label.textContent = words[0];
    button.setAttribute('aria-label', words[1]);
  }
};
registerMoments($$('#route-home [data-moment]'));

if (window.createExperienceDetail) detail = window.createExperienceDetail({
  layer: $('#experience-detail'),
  hooks: {
    onRender: container => {
      registerMoments([...container.querySelectorAll('[data-moment]')]);
      stageFromPlay(container);
      // 13.2: "Show on the map" closes the detail and chooses that game on the Atlas's map.
      container.querySelector('[data-xd-action^="show:"]')?.addEventListener('click', event => {
        event.preventDefault();
        atlasShow = event.currentTarget.dataset.xdAction.slice(5);
        closeTodayDetail();
      });
    },
    onClose: reason => {
      // A stage opened in place (from the player or a page) closes in place; one on a detail route
      // goes back the way it came, like the detail itself.
      if (stageInPlace) { stageInPlace = false; detail.close(); }
      else closeTodayDetail();
    },
    onToggle: m => { lastPlayer = null; toggleAudio(m.trackId); },
    onStop: m => {
      if (playing === m.trackId) stopAudio();
      detail.isOpen && (stageInPlace ? (stageInPlace = false, detail.close()) : closeTodayDetail());
    },
    onSave: m => {
      data.saved = data.saved.includes(m.id) ? data.saved.filter(id => id !== m.id) : [...data.saved, m.id];
      save();
      return data.saved.includes(m.id);
    },
    onRestart: m => start(m.trackId, true, 0),
    onSeek: (m, seconds) => start(m.trackId, false, seconds),
    playhead: m => {
      const mine = playing === m.trackId;
      // 14.3: the stage's state, read from the one audio element: loading until it really plays.
      const state = !mine ? 'idle' : audioError ? (A.error ? 'error' : 'blocked') : finished() ? 'ended'
        : A.paused ? 'paused' : A.readyState < HTMLMediaElement.HAVE_FUTURE_DATA || A.seeking ? 'loading' : 'playing';
      return {active: mine && !finished(), position: mine ? clipTime() : 0, duration: mine ? trackLength() : tracks[m.trackId]?.duration || 0,
        error: mine ? audioError : '', state};
    },
  },
});
/* ---------- Refinement 14.3: the quiet stage ----------
   One playback view for the prepared experiences (Today's colours, moon and market), on the same
   Experience Detail layer: assets/experience-detail.js, mode 'stage'. The detail's Play, once it
   really starts the track, turns the detail into the stage; the player's "Open adventure" brings the
   stage back where it is. Cards and quick listens keep playing in place. Nothing here plays by itself. */
let stageInPlace = false;
// A route change closes an in-place stage (route() closes the layer); the next layer is the route's own.
window.addEventListener('hashchange', () => { stageInPlace = false; });
function openStage(id, opener) {
  if (!detail || !todayCopy[id]) return;
  if (detail.isOpen && detail.model?.trackId === id) { detail.setMode('stage'); return; }
  stageInPlace = true;
  detail.open(experienceModel(id), {mode: 'stage', opener, origin: opener});
}
function stageFromPlay(container) {
  const button = container.querySelector('.xd-play[data-moment]');
  const id = button?.dataset.moment;
  if (!id || !todayCopy[id]) return;
  let idle = false;
  // Capture runs before the shared player's own click (registerMoments): was it idle before?
  button.addEventListener('click', () => { idle = playing !== id || finished(); }, {capture: true});
  button.addEventListener('click', () => {
    if (!idle || playing !== id) return;
    if (container === detail.element.querySelector('.xd-panel')) detail.setMode('stage');
    else openStage(id, button);
  });
}
renderIntros();renderSong();renderWorld();renderTrain();registerMoments($$('#route-atlas [data-moment], #route-my .my-listen [data-moment]'));
bindPreparedFiles();
let conversation = null;
if (window.FARAWAY_ASSISTANT && window.FARAWAY_MEDIA) {
  const assistant = window.mountFarawayAssistant({
    play: id => { go('experience/' + id); start(id); },
    pause: () => A.pause(),
  });
  /* Refinement 03.2: the same assistant in an active conversation. "Try a conversation" opens it
     over the page (which keeps its place); minimised, it waits in #playbar; a story it offers plays
     here through the shared player. Other entry points still open #create. */
  if (window.createFarawayConversation) {
    conversation = window.createFarawayConversation({
      assistant,
      orb: $('#how-it-works .orb-art'),
      dockTarget: () => {
        // Land on the bar where it will rest, not where its entrance animation starts.
        $('#playbar').getAnimations().forEach(animation => animation.finish());
        return $('#bar-convo-orb');
      },
      onPlay: id => {
        lastPlayer = null;
        start(id);
      },
      onChange: (state, {opener}) => {
        // The conversation is in front: whatever was playing waits, so only one thing speaks.
        if (state === 'open') {
          if (playing && !A.paused) {
            ++requestVersion;
            A.pause();
          }
                }
        conversationDocked = state === 'minimised';
        syncLayer();
        // Ask Faraway brings a minimised conversation back; say so to assistive technology.
        $('#nav-ask').setAttribute('aria-label', conversationDocked ? 'Ask Faraway, continue your conversation' : 'Ask Faraway');
        if (state === 'minimised') $('#bar-convo-resume').focus({preventScroll: true});
        if (state === 'closed') {
          const back = opener?.isConnected && opener.getClientRects().length ? opener : $('#main');
          back.focus({preventScroll: true});
        }
      },
    });
    $('#bar-convo-resume').addEventListener('click', () => conversation.open({origin: $('#bar-convo-orb')}));
    $('#bar-convo-end').addEventListener('click', () => conversation.end());
  }
} else {
  $$('#ask-form input, #ask-form button, [data-prompt], #assistant-scripted-voice').forEach(el => el.disabled = true);
  $('#ask-result').textContent = 'The scripted assistant is unavailable in this copy.';
}
$$('[data-nav-ask]').forEach(button => button.addEventListener('click', () => talkToFaraway(button)));
$$('[data-open-conversation]').forEach(button => {
  const orb = button.closest('.talk-world, .app-ask')?.querySelector('.talk-orb, .app-ask-orb');
  const openFrom = () => {
    if (!conversation) return askFaraway();
    // Same origin, same one conversation (a minimised one comes back as it was); focus returns to
    // the button, the keyboard's way in, when the conversation closes.
    conversation.open({opener: button, origin: orb});
  };
  button.addEventListener('click', openFrom);
  // The orb itself, for mouse and touch only (aria-hidden, no tabindex: see conversation.css).
  orb?.addEventListener('click', openFrom);
});
$$('img[src]').forEach(el => el.setAttribute('src', href(el.getAttribute('src'))));
route();
})();
