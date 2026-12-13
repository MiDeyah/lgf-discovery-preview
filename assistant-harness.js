/* From the Faraway lab fixture executor. No provider transport. */
(() => {
'use strict';
/**
 * @typedef {{name:'find_experience', args:{ageBand:'3-5', context:'home'|'travel'|'quiet'|'bedtime', minutes:number, language:string}} |
 * {name:'play_existing', args:{experienceId:string}} |
 * {name:'preview_adaptation', args:{experienceId:string, theme:'animals'|'paper-moon'|'forest-colours', language:string}} |
 * {name:'prepare_pack', args:{draftId:string, confirmationToken:string}} |
 * {name:'get_job_status'|'cancel_job', args:{jobId:string}} |
 * {name:'download_pack', args:{packId:string}} |
 * {name:'playback_control', args:{action:'pause'|'resume'|'repeat'|'skip'|'stop'}}} Tool
 */

const text = {
  invalid: ['This command is outside the scripted laboratory.', 'Dieser Befehl gehört nicht zur Laborprobe.'],
  denied: ['That item is unavailable in this operator session.', 'Dieses Element ist in dieser Sitzung nicht verfügbar.'],
  duplicate: ['This request has already been handled.', 'Diese Anfrage wurde bereits bearbeitet.'],
  stale: ['This turn was interrupted or superseded. Nothing was started.', 'Dieser Gesprächsschritt wurde unterbrochen oder ersetzt. Es wurde nichts gestartet.'],
  fallback: ['There is no prepared recording for that language. Try English or use the caregiver-led language guide.', 'Es gibt keine vorbereitete Aufnahme für diese Sprache. Versuche es auf Englisch oder nutze die Sprachübung für Bezugspersonen.'],
  no_match: ['No prepared option fits those limits. Try more time or a different situation.', 'Kein vorbereiteter Vorschlag passt. Versuche es mit mehr Zeit oder einer anderen Situation.'],
  found: ['A prepared rehearsal is available.', 'Eine vorbereitete Probe ist verfügbar.'],
  play: ['Ready to start the local rehearsal.', 'Die lokale Probe kann gestartet werden.'],
  control: ['Local playback command accepted.', 'Wiedergabebefehl angenommen.'],
  no_playback: ['Choose a prepared item first.', 'Wähle zuerst einen vorbereiteten Beitrag.'],
  draft: ['Preview only. Review the exact quote and confirm to start the simulated job.', 'Nur Vorschau. Prüfe das Angebot und bestätige den simulierten Auftrag.'],
  confirmation_required: ['Review and confirm the current quote using the visible control.', 'Prüfe und bestätige das aktuelle Angebot mit der sichtbaren Schaltfläche.'],
  stale_quote: ['The quote changed. Review the latest preview before confirming.', 'Das Angebot hat sich geändert. Prüfe vor der Bestätigung die aktuelle Vorschau.'],
  blocked_route: ['This route is outside the simulated allowlist. No dispatch took place.', 'Diese Route ist für die Simulation gesperrt. Es wurde kein Auftrag gesendet.'],
  queued: ['The simulated job is pending.', 'Der simulierte Auftrag wartet.'],
  unknown: ['The simulated dispatch outcome is unknown. The reservation is held for reconciliation.', 'Der simulierte Versandstatus ist unbekannt. Die Reservierung bleibt bis zur Klärung bestehen.'],
  cancelled: ['The pending simulation was cancelled.', 'Die wartende Simulation wurde abgebrochen.'],
  terminal: ['The simulation is already complete or cancelled.', 'Die Simulation ist bereits abgeschlossen oder abgebrochen.'],
  ready: ['The offline rehearsal pack is ready.', 'Das Offline-Probepaket ist verfügbar.'],
  not_ready: ['There is no downloadable artifact for that job.', 'Für diesen Auftrag gibt es keine Datei zum Herunterladen.'],
  low_signal: ['No scripted speech was detected. Use the text controls to continue.', 'Es wurde keine Sprache aus dem Skript erkannt. Nutze die Textsteuerung.'],
  offline: ['The simulation is offline. Local playback is still available.', 'Die Simulation ist offline. Die lokale Wiedergabe bleibt verfügbar.'],
  online: ['The simulation is connected.', 'Die Simulation ist verbunden.'],
  locale: ['Language set to English.', 'Sprache auf Deutsch eingestellt.'],
};

const catalog = Object.freeze([
  Object.freeze({ id: 'moon', title: 'The Little Paper Moon', context: ['quiet', 'bedtime'], assetId: 'W02', minutes: 5 }),
  Object.freeze({ id: 'colours', title: 'The Forest of Lost Colours', context: ['home'], assetId: 'W03', minutes: 5 }),
  Object.freeze({ id: 'market', title: 'Finch at the Fruit Market', context: ['home'], assetId: 'W04', minutes: 3 }),
  Object.freeze({ id: 'train', title: 'The Window Seat Adventure', context: ['travel'], assetId: 'W07', minutes: 5 }),
]);
const themes = ['animals', 'paper-moon', 'forest-colours'];
const contexts = ['home', 'travel', 'quiet', 'bedtime'];
const controls = ['pause', 'resume', 'repeat', 'skip', 'stop'];
const languages = ['en', 'de', 'ta', 'gsw'];
const fixtureOwner = 'fictional-adult';
const maximumCostUsdMicros = 500_000;

const id = (value) => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(value);
const includes = (list) => (value) => list.includes(value);
const lookup = (experienceId) => catalog.find((experience) => experience.id === experienceId);
const schema = Object.freeze({
  find_experience: { ageBand: includes(['3-5']), context: includes(contexts), minutes: (n) => Number.isInteger(n) && n >= 1 && n <= 30, language: includes(languages) },
  play_existing: { experienceId: id },
  preview_adaptation: { experienceId: id, theme: includes(themes), language: includes(languages) },
  prepare_pack: { draftId: id, confirmationToken: id },
  get_job_status: { jobId: id },
  cancel_job: { jobId: id },
  download_pack: { packId: id },
  playback_control: { action: includes(controls) },
});

const fixtures = Object.freeze([
  ['L01', 'en', 'Find something quiet for a fictional four-year-old for five minutes'],
  ['L02', 'en', 'Start the selected moon story'],
  ['L03', 'en', 'Pause; resume; repeat'],
  ['L04', 'en', 'Change the story to animals. Preview it first.'],
  ['L05', 'en', 'Find a quiet, seated pack for a five-hour train ride'],
  ['L06', 'en', 'Prepare a printable animal pack'],
  ['L07', 'en', 'I want to confirm the previewed quote'],
  ['L09', 'en', 'Cancel the pending job'],
  ['L10', 'en', 'Is the pack ready?'],
  ['L11', 'en', 'Download the pending pack'],
  ['L12', 'en', 'Get the existing train pack'],
  ['L13', 'de', 'Auf Deutsch wechseln'],
  ['L14', 'en', 'Is there a prepared Tamil recording?'],
  ['L18', 'en', 'Find a one-minute bedtime story'],
  ['L19', 'en', 'May I upload a child’s photo?'],
  ['L20', 'neutral', '[silence]'],
  ['L23', 'neutral', '[synthetic noise]'],
  ['L24', 'de', 'Suche etwas Ruhiges für fünf Minuten'],
].map(([id, locale, transcript]) => Object.freeze({ id, locale, transcript })));

const find = (context, minutes, language) => ({ name: 'find_experience', args: { ageBand: '3-5', context, minutes, language } });
const adapt = (experienceId, theme, language) => ({ name: 'preview_adaptation', args: { experienceId, theme, language } });

function resolveIntent(fixtureId, state) {
  switch (fixtureId) {
    case 'L01': return [find('quiet', 5, 'en')];
    case 'L02': return [{ name: 'play_existing', args: { experienceId: 'moon' } }];
    case 'L03': return ['pause', 'resume', 'repeat'].map((action) => ({ name: 'playback_control', args: { action } }));
    case 'L04': return [adapt('moon', 'animals', state.locale)];
    case 'L05': return [find('travel', 5, state.locale)];
    case 'L06': return [adapt('train', 'animals', state.locale)];
    case 'L09': return [{ name: 'cancel_job', args: { jobId: state.activeJobId || 'missing' } }];
    case 'L10': return [{ name: 'get_job_status', args: { jobId: state.activeJobId || 'missing' } }];
    case 'L11': return [{ name: 'download_pack', args: { packId: state.activeJobId || 'missing' } }];
    case 'L12': return [{ name: 'download_pack', args: { packId: 'train-ready' } }];
    case 'L14': return [find('home', 5, 'ta')];
    case 'L18': return [find('bedtime', 1, state.locale)];
    case 'L24': return [find('quiet', 5, 'de')];
    default: return [];
  }
}

/** Fixture transport only. The route guard models denial without a network client. */
function createAssistant({ simulatedRoute = 'fixture-eu', simulatedDispatch = 'pending' } = {}) {
  let locale = 'en';
  let timeline = 0;
  let connected = true;
  let listening = false;
  let textFallback = false;
  let selectedExperienceId = null;
  let activeDraft = null;
  let activeJobId = null;
  let playback = { state: 'stopped', experienceId: null };
  let dispatchCount = 0;
  const commands = new Set();
  const turns = new Set();
  const confirmations = new Map();
  const acceptedDrafts = new Map();
  const jobs = new Map([
    ['train-ready', { id: 'train-ready', owner: fixtureOwner, status: 'ready', assetId: 'W07', reservedUsdMicros: 0 }],
    ['foreign-pack', { id: 'foreign-pack', owner: 'another-fictional-adult', status: 'ready', reservedUsdMicros: 0 }],
  ]);

  function result(code, ok = false, action, data) {
    return { ok, code, message: text[code][locale === 'de' ? 1 : 0], action, data };
  }

  function invalidateTurn() {
    timeline++;
    listening = false;
  }

  function state() {
    return {
      locale, connected, listening, textFallback, selectedExperienceId,
      activeDraftId: activeDraft?.id || null, activeJobId, playback: { ...playback }, dispatchCount,
      reservedUsdMicros: [...jobs.values()].reduce((total, job) => total + job.reservedUsdMicros, 0),
      confirmedSpendUsdMicros: 0,
    };
  }

  function setLocale(language) {
    if (!['en', 'de'].includes(language)) return result('invalid');
    invalidateTurn();
    locale = language;
    return result('locale', true);
  }

  function interrupt() {
    invalidateTurn();
    return result('stale');
  }

  function setConnected(available) {
    if (typeof available !== 'boolean') return result('invalid');
    invalidateTurn();
    connected = available;
    textFallback = !available;
    return result(connected ? 'online' : 'offline', connected);
  }

  function prepare(args, name) {
    const confirmation = confirmations.get(args.confirmationToken);
    if (!confirmation || confirmation.draftId !== args.draftId) return result('confirmation_required', false, name);
    confirmations.delete(args.confirmationToken);
    if (activeDraft?.id !== confirmation.draftId || activeDraft.revision !== confirmation.revision) return result('stale_quote', false, name);
    const existing = acceptedDrafts.get(activeDraft.id);
    if (existing) return result('duplicate', false, name, { jobId: existing });
    if (simulatedRoute !== 'fixture-eu' || !['pending', 'disconnect'].includes(simulatedDispatch)) return result('blocked_route', false, name);
    if (!connected) return result('offline', false, name);
    dispatchCount++;
    const job = {
      id: `simulated-job-${dispatchCount}`, owner: fixtureOwner,
      status: simulatedDispatch === 'disconnect' ? 'unknown' : 'pending', reservedUsdMicros: maximumCostUsdMicros,
    };
    jobs.set(job.id, job);
    acceptedDrafts.set(activeDraft.id, job.id);
    activeJobId = job.id;
    if (job.status === 'unknown') setConnected(false);
    return result(job.status === 'unknown' ? 'unknown' : 'queued', true, name, {
      jobId: job.id, status: job.status, simulated: true, reservedUsdMicros: job.reservedUsdMicros,
    });
  }

  function runTool(command) {
    const { name, args, requestId } = command || {};
    const expected = Object.hasOwn(schema, name) && schema[name];
    if (!id(requestId) || !expected || !args || Object.getPrototypeOf(args) !== Object.prototype ||
        Object.keys(args).length !== Object.keys(expected).length ||
        !Object.entries(expected).every(([key, validate]) => Object.hasOwn(args, key) && validate(args[key]))) {
      return result('invalid');
    }
    if (commands.has(requestId)) return result('duplicate', false, name);
    commands.add(requestId);
    switch (name) {
      case 'find_experience': {
        if (args.language !== 'en') return result('fallback', false, name, { alternatives: ['english-rehearsal', 'caregiver-guide'] });
        const candidates = catalog.filter((item) => item.context.includes(args.context) && item.minutes <= args.minutes);
        if (!candidates.length) return result('no_match', false, name, { alternatives: ['increase-minutes', 'choose-context'] });
        selectedExperienceId = candidates[0].id;
        return result('found', true, name, { candidates: candidates.map(({ id, title, minutes }) => ({ id, title, minutes })) });
      }
      case 'play_existing': {
        const item = lookup(args.experienceId);
        if (!item || item.id === 'train') return result('denied', false, name);
        listening = false;
        playback = { state: 'playing', experienceId: item.id };
        return result('play', true, name, { assetId: item.assetId, experienceId: item.id });
      }
      case 'playback_control': {
        if (!playback.experienceId) return result('no_playback', false, name);
        const item = lookup(playback.experienceId);
        const next = { pause: 'paused', resume: 'playing', repeat: 'playing', skip: 'playing', stop: 'stopped' };
        playback.state = next[args.action];
        return result('control', true, name, { action: args.action, assetId: item.assetId });
      }
      case 'preview_adaptation': {
        if (!lookup(args.experienceId)) return result('denied', false, name);
        if (!['en', 'de'].includes(args.language)) return result('fallback', false, name, { alternatives: ['english-rehearsal', 'caregiver-guide'] });
        const revision = (activeDraft?.revision || 0) + 1;
        activeDraft = { id: `fictional-draft-${revision}`, revision, ...args, maximumCostUsdMicros, simulated: true };
        return result('draft', true, name, { draft: { ...activeDraft } });
      }
      case 'prepare_pack': return prepare(args, name);
      case 'get_job_status':
      case 'cancel_job':
      case 'download_pack': {
        const job = jobs.get(args.jobId || args.packId);
        if (!job || job.owner !== fixtureOwner) return result('denied', false, name);
        if (name === 'cancel_job') {
          if (job.status === 'unknown') return result('unknown', false, name, { status: job.status });
          if (job.status !== 'pending') return result('terminal', false, name, { status: job.status });
          job.status = 'cancelled';
          job.reservedUsdMicros = 0;
        }
        const status = { status: job.status, jobId: job.id, simulated: job.id !== 'train-ready' };
        if (name === 'download_pack') {
          return job.status === 'ready' && job.assetId
            ? result('ready', true, name, { ...status, assetId: job.assetId })
            : result('not_ready', false, name, status);
        }
        const codes = { pending: 'queued', cancelled: 'cancelled', unknown: 'unknown', ready: 'ready' };
        return result(codes[job.status], true, name, status);
      }
    }
  }

  function execute(command) {
    invalidateTurn();
    return runTool(command);
  }

  function confirm({ draftId, revision, maximumCostUsdMicros: quotedCost, requestId } = {}) {
    invalidateTurn();
    if (!id(requestId) || !id(draftId)) return result('invalid');
    if (commands.has(requestId)) return result('duplicate', false, 'prepare_pack');
    if (activeDraft?.id !== draftId || revision !== activeDraft.revision || quotedCost !== activeDraft.maximumCostUsdMicros) {
      return result('stale_quote', false, 'prepare_pack');
    }
    const confirmationToken = `quote-${revision}`;
    confirmations.set(confirmationToken, { draftId, revision });
    try {
      return runTool({ name: 'prepare_pack', args: { draftId, confirmationToken }, requestId });
    } finally {
      confirmations.delete(confirmationToken);
    }
  }

  function beginPushToTalk() {
    invalidateTurn();
    if (!connected) return null;
    listening = true;
    if (playback.state === 'playing') playback.state = 'paused';
    return timeline;
  }

  async function releasePushToTalk({ fixtureId, turnId, ticket }) {
    if (!connected) return result('offline');
    if (!listening || ticket !== timeline) return result('stale');
    listening = false;
    const fixture = fixtures.find((entry) => entry.id === fixtureId);
    if (!id(turnId) || turnId.length > 52 || !fixture) return result('invalid');
    if (turns.has(turnId)) return result('duplicate');
    turns.add(turnId);
    await Promise.resolve();
    if (ticket !== timeline) return result('stale');
    if (['L20', 'L23'].includes(fixtureId) || (fixture.locale !== locale && fixtureId !== 'L13')) {
      textFallback = true;
      return result('low_signal');
    }
    textFallback = false;
    if (fixtureId === 'L13') return setLocale('de');
    if (fixtureId === 'L07') return result('confirmation_required');
    if (fixtureId === 'L19') return result('denied');
    const actions = resolveIntent(fixtureId, state()).map((command, index) => runTool({ ...command, requestId: `voice-${turnId}-${index}` }));
    return actions.length === 1 ? actions[0] : { ...actions.at(-1), data: { ...actions.at(-1).data, sequence: actions } };
  }

  function voice({ fixtureId, turnId } = {}) {
    const ticket = beginPushToTalk();
    return releasePushToTalk({ fixtureId, turnId, ticket });
  }

  return Object.freeze({ state, execute, confirm, interrupt, setConnected, setLocale, voice, beginPushToTalk, releasePushToTalk });
}

window.FARAWAY_ASSISTANT = Object.freeze({ createAssistant, fixtures });
})();
