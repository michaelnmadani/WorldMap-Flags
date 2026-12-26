import { challengeLocked, freeClockLeft, useFreeClock } from '../../core/pass';
import { ICONS } from '../icons';
import { entityLines, factLine, neighbourLine, phrase, type Say } from '../../audio/lines';
import { nextFact } from '../../core/facts';
import { music } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { narrator } from '../../audio/voice';
import { voiceInput } from '../../audio/listen';
import { afterGame } from '../../community/api';
import { COLOUR_NAMES, matchVoice } from '../../core/voiceMatch';
import { entity, withThe, type Entity } from '../../core/entities';
import { neighboursOf } from '../../data/neighbours';
import { colourChart } from '../colourChart';
import { finishGame, recordAnswer } from '../../core/progress';
import { EARTH_KM, QuizEngine, roundDistance, type Question } from '../../core/quiz';
import { spins, store, type GamePrefs } from '../../core/store';
import { app, type Screen } from '../app';
import { button, confirmSheet, loadError, flagImg, iconButton, toast } from '../components';
import { append, factText, formatNumber, h, onTap, replay, wait } from '../dom';
import { balloons, centerOf, confetti, floatText, shake } from '../effects';
import { geoDistance, geoInterpolate } from 'd3-geo';
import { Globe } from '../globe';
import { Mascot } from '../mascot';
import { withArt } from '../art';
import { loadWorld, pointOf, shapeOf, worldIfLoaded, type WorldData } from '../world';
import { ed, grownUp, tx } from '../../core/edition';
import { TEST_HOOKS, testSwitch } from '../../core/hooks';

const CHOICE_COLORS = ['c0', 'c1', 'c2', 'c3'];
/** Poppy's "Balloon-tastic!" praise line. */
const BALLOON_TASTIC = 'p_correct_10';

const KM_TO_MILES = 0.621371;
const km = (n: number) => `${formatNumber(roundDistance(n))} km`;

/** Where the globe is looking before the first question. */
const START_VIEW: [number, number] = [0, 20];

/** 1:05 */
const clockText = (ms: number) => {
  const secs = Math.ceil(ms / 1000);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
};

export function gameScreen(params: { prefs: GamePrefs }): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }
  // The Explorer Pass: Pin Drop, Flag Colours and Neighbours need it; Beat the Clock has one
  // free round a day; everyday games fall back to today's countries (for example after a refund).
  if (challengeLocked(params.prefs.advanced) || (params.prefs.advanced === 'clock' && !freeClockLeft(player))) {
    queueMicrotask(() => app.go('pass', {}, { replace: true }));
    return { el: h('div') };
  }
  if (params.prefs.advanced === 'clock') useFreeClock(player);
  const prefs = params.prefs;
  let world: WorldData | null = worldIfLoaded();
  const engine = new QuizEngine(prefs, {
    geo: { point: (e) => pointOf(world, e), radius: (e) => (world ? shapeOf(world, e).meta?.r : undefined) },
    stats: player.stats.perEntity,
    lifelines: store.settings.lifelines,
  });
  const timeLimit = prefs.timer * 1000;
  const spinning = spins(prefs);
  // Beat the Clock: one clock for the whole run, and no answer cards in between.
  const clock = engine.clock;
  const runMs = (prefs.minutes ?? 1) * 60_000;
  let runStart = 0;
  let runPausedAt = 0;
  let runPausedTotal = 0;
  let runRaf = 0;
  let runTick = -1;
  let runOver = false;
  let newStamps = 0;
  let locked = true;
  /** the "Leave this game?" sheet is open */
  let quitOpen = false;
  const blocked = () => locked || quitOpen;
  let destroyed = false;
  let globe: Globe | null = null;
  let mini: Globe | null = null;
  let current: Question | null = null;
  let readyAt = 0;
  let pausedAt = 0;
  let pausedTotal = 0;
  let timerRaf = 0;
  let lastTick = -1;
  let countdownTimer = 0;
  let feedbackToken = 0;
  /** the answer was given on the focused button, so the focus moves on to Next */
  let answeredByFocus = false;
  const voiceOn = store.settings.voiceAnswers && voiceInput.supported;
  let nameTimer = 0;
  let pendingPraise: Say | null = null;
  let pendingOops: Say | null = null;
  let pendingFact: Say | null = null;
  const mascot = new Mascot('sm');

  // ---------------------------------------------------------------- DOM
  const progressFill = h('div', { class: 'progress-fill' });
  const progressText = h('span', { class: 'progress-text' });
  const scoreText = h('span', { class: 'score-text' }, '0');
  const streakEl = h('div', { class: 'streak', 'aria-live': 'polite' });
  const livesEl = h('div', { class: 'lives' });
  const timerFill = h('div', { class: 'timer-fill' });
  const timerBar = h('div', { class: `timer-bar ${timeLimit || clock ? '' : 'hidden'}` }, timerFill);
  const timerNum = h('div', { class: `timer-num ${timeLimit || clock ? '' : 'hidden'} ${clock ? 'clock' : ''}`, role: 'timer', title: 'Time left' }, clock ? clockText(runMs) : '');
  const micEl = h('div', { class: `mic ${voiceOn ? '' : 'hidden'}`, 'aria-live': 'polite' }, h('span', { class: 'mic-dot', 'aria-hidden': 'true' }, '🎤'), h('span', { class: 'mic-text' }, 'Say a colour'));

  const globeSlot = h('div', { class: 'globe-slot' });
  const flagImgEl = flagImg('', tx('Mystery flag'), 'flag-big');
  const flagCard = h('div', { class: 'flag-card' }, flagImgEl, h('div', { class: 'flag-shine' }));
  const flagStage = h('div', { class: 'flag-stage hidden' }, h('div', { class: 'flag-hoist' }, flagCard));
  const finderName = h('div', { class: 'finder-name' });
  const finderAka = h('div', { class: 'finder-aka' });
  const finderStage = h('div', { class: 'finder-stage hidden' }, h('div', { class: 'finder-label' }, 'Find the flag of'), finderName, finderAka);
  // Flag Colours: the flag as a pie chart of its colours.
  const coloursStage = h('div', { class: 'colours-stage hidden' });
  const loadingEl = h('div', { class: 'loading' }, h('div', { class: 'spinner' }), 'Loading the map…');
  const miniSlot = h('div', { class: 'mini-globe hidden', 'aria-hidden': 'true' });
  // Pin Drop: how far the mystery country is from the pin.
  const pinKm = h('b', { class: 'pin-km' });
  const pinMiles = h('span', { class: 'pin-miles' });
  const pinChip = h('div', { class: 'pin-chip hidden' }, h('span', { 'aria-hidden': 'true' }, '📍'), pinKm, pinMiles);
  // Beat the Clock: "3, 2, 1, Go!" before the run and "Time's up!" at the end.
  const clockBanner = h('div', { class: 'clock-banner hidden', 'aria-live': 'assertive' });
  // The little locator sits in the globe's own box, so that its size can follow that box's.
  globeSlot.appendChild(miniSlot);
  const stage = h('div', { class: 'game-stage' }, globeSlot, flagStage, finderStage, coloursStage, loadingEl, pinChip, clockBanner);

  const promptText = h('span', { class: 'prompt-text', 'aria-live': 'polite' });
  const hintText = h('div', { class: 'hint-text hidden', role: 'status' });
  const replayBtn = iconButton(ICONS.speaker, 'Hear the question again', () => speakPrompt(true), 'replay-btn');
  const prompt = h('div', { class: 'game-prompt' }, h('div', { class: 'game-mascot' }, mascot.el), promptText, replayBtn);

  const fiftyBtn = button('50:50', () => useFifty(), { class: 'lifeline', icon: '✂️', sound: 'none' });
  const hintBtn = button('Hint', () => useHint(), { class: 'lifeline', icon: '💡', sound: 'none' });
  const lifelines = h('div', { class: `lifelines ${store.settings.lifelines && !clock ? '' : 'hidden'}` }, fiftyBtn, hintBtn);

  const choices = h('div', { class: 'choices', role: 'group', 'aria-label': 'Choices', tabindex: '-1' });
  const feedback = h('div', { class: 'feedback', role: 'group', 'aria-label': 'Answer', 'aria-live': 'assertive' });

  const quit = iconButton(ICONS.close, 'Quit game', () => {
    if (quitOpen) return;
    quitOpen = true;
    pauseTimer();
    confirmSheet('Leave this game?', 'Your score for this game won\'t be saved.', 'Leave', () => {
      app.go('home', {}, { replace: true });
    });
    // If they cancel, resume.
    const observer = new MutationObserver(() => {
      if (document.querySelector('.sheet-backdrop')) return;
      observer.disconnect();
      if (destroyed) return;
      quitOpen = false;
      resumeTimer();
    });
    observer.observe(document.getElementById('app')!, { childList: true });
  }, 'quit-btn');

  const el = h(
    'div',
    { class: 'game' },
    h(
      'header',
      { class: 'game-top' },
      quit,
      h('div', { class: 'progress' }, h('div', { class: 'progress-track' }, progressFill), progressText),
      h('div', { class: 'score' }, h('span', { 'aria-hidden': 'true' }, '⭐'), scoreText),
    ),
    h('div', { class: 'game-status' }, streakEl, h('div', { class: 'spacer' }), micEl, timerNum, livesEl),
    timerBar,
    stage,
    prompt,
    hintText,
    lifelines,
    choices,
    feedback,
  );

  // ---------------------------------------------------------------- helpers
  let lastStreak = 0;
  const updateHud = () => {
    const counting = engine.survival || clock;
    progressText.textContent = counting ? `${engine.correct} right` : `${Math.min(engine.asked, engine.total)} / ${engine.total}`;
    progressFill.style.width = counting ? `${Math.min(100, (engine.correct % 10) * 10)}%` : `${(engine.records.length / engine.total) * 100}%`;
    if (engine.survival) {
      livesEl.replaceChildren(
        ...Array.from({ length: 3 }, (_, i) => h('span', { class: `heart ${i < engine.lives ? '' : 'lost'}`, 'aria-hidden': 'true' }, i < engine.lives ? '❤️' : '🤍')),
      );
      livesEl.setAttribute('role', 'img');
      livesEl.setAttribute('aria-label', `${engine.lives} of 3 lives left`);
    }
    if (engine.streak >= 2) {
      streakEl.replaceChildren(h('span', { class: 'streak-flame', 'aria-hidden': 'true' }, '🔥'), ` ${engine.streak} in a row`);
      streakEl.classList.add('on');
      // The flame flickers from 3 in a row; each new answer bumps the pill, a milestone makes it glow.
      streakEl.classList.toggle('hot', engine.streak >= 3);
      if (engine.streak > lastStreak) replay(streakEl, engine.streak % 5 === 0 ? 'streak-burst' : 'pop');
    } else {
      streakEl.textContent = '';
      streakEl.classList.remove('on', 'hot');
    }
    lastStreak = engine.streak;
    fiftyBtn.disabled = engine.fiftyLeft <= 0 || engine.usedFifty || locked;
    hintBtn.disabled = engine.hintLeft <= 0 || engine.usedHint || locked;
    fiftyBtn.dataset.count = String(engine.fiftyLeft);
    hintBtn.dataset.count = String(engine.hintLeft);
  };

  let shownScore = 0;
  const animateScore = (to: number) => {
    const from = shownScore;
    shownScore = to;
    const start = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 600);
      scoreText.textContent = formatNumber(from + (to - from) * k);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    replay(scoreText.parentElement!, 'pop');
  };

  const elapsed = () => (readyAt ? performance.now() - readyAt - pausedTotal : 0);

  const stopTimer = () => {
    cancelAnimationFrame(timerRaf);
    timerRaf = 0;
  };

  const runTimer = () => {
    if (!timeLimit) return;
    const loop = () => {
      if (destroyed || blocked() || pausedAt) return;
      const left = Math.max(0, timeLimit - elapsed());
      const k = left / timeLimit;
      timerFill.style.transform = `scaleX(${k})`;
      timerBar.classList.toggle('warn', k < 0.5 && k >= 0.25);
      timerBar.classList.toggle('danger', k < 0.25);
      const secs = Math.ceil(left / 1000);
      timerNum.textContent = String(secs);
      if (secs !== lastTick && secs <= 3 && secs > 0) {
        lastTick = secs;
        sfx.tick(true);
        replay(timerNum, 'pop');
      }
      if (left <= 0) {
        void choose(null, null);
        return;
      }
      timerRaf = requestAnimationFrame(loop);
    };
    timerRaf = requestAnimationFrame(loop);
  };

  // ---------------------------------------------------------------- Beat the Clock
  const runLeft = () => {
    if (!runStart) return runMs;
    const now = performance.now();
    return Math.max(0, runMs - (now - runStart - runPausedTotal - (runPausedAt ? now - runPausedAt : 0)));
  };

  const runClock = () => {
    cancelAnimationFrame(runRaf);
    const loop = () => {
      if (destroyed || runOver || runPausedAt) return;
      const left = runLeft();
      timerFill.style.transform = `scaleX(${left / runMs})`;
      timerBar.classList.toggle('warn', left < 20_000 && left >= 10_000);
      timerBar.classList.toggle('danger', left < 10_000);
      // The last ten seconds: the clock beats like a heart.
      timerNum.classList.toggle('danger', left < 10_000);
      timerNum.textContent = clockText(left);
      const secs = Math.ceil(left / 1000);
      if (secs !== runTick && secs <= 5 && secs > 0) {
        runTick = secs;
        sfx.tick(true);
        replay(timerNum, 'pop');
      }
      if (left <= 0) return void timeIsUp();
      runRaf = requestAnimationFrame(loop);
    };
    runRaf = requestAnimationFrame(loop);
  };

  const banner = (text: string, cls = '') => {
    clockBanner.replaceChildren(...withArt(text));
    clockBanner.className = `clock-banner ${cls}`;
    // Each number zooms in from big; "Time's up!" drops in.
    replay(clockBanner, cls === 'end' ? 'pop-in' : 'count-in');
  };

  /** "3, 2, 1, Go!", then the clock starts. */
  const countIn = async () => {
    void narrator.say(phrase('clock'));
    for (const n of ['3', '2', '1']) {
      banner(n);
      sfx.tick(false);
      await wait(800);
      if (destroyed) return;
    }
    banner('Go!', 'go');
    sfx.whoosh();
    // A sheet opened during the count-in (or the app went away) holds the clock until it closes.
    runStart = performance.now();
    if (quitOpen || document.hidden) runPausedAt = runStart;
    else runClock();
    window.setTimeout(() => {
      if (!runOver) clockBanner.classList.add('hidden');
    }, 500);
  };

  const timeIsUp = async () => {
    if (runOver || destroyed) return;
    runOver = true;
    locked = true;
    cancelAnimationFrame(runRaf);
    narrator.stop();
    choices.querySelectorAll<HTMLButtonElement>('.choice').forEach((b) => (b.disabled = true));
    timerNum.textContent = '0:00';
    timerFill.style.transform = 'scaleX(0)';
    sfx.timeUp();
    mascot.setMood('cheer');
    banner("⏰ Time's up!", 'end');
    shake(stage);
    await wait(1600);
    if (!destroyed) void endGame();
  };

  const pauseTimer = () => {
    if (!pausedAt) pausedAt = performance.now();
    stopTimer();
    if (clock && runStart && !runPausedAt && !runOver) {
      runPausedAt = performance.now();
      cancelAnimationFrame(runRaf);
    }
  };
  const resumeTimer = () => {
    if (pausedAt) {
      pausedTotal += performance.now() - pausedAt;
      pausedAt = 0;
    }
    if (clock && runPausedAt && !runOver) {
      runPausedTotal += performance.now() - runPausedAt;
      runPausedAt = 0;
      runClock();
    }
    if (!locked && current) runTimer();
  };

  const onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      pauseTimer();
      if (voiceOn) voiceInput.stop();
    } else {
      if (!document.querySelector('.sheet-backdrop')) resumeTimer();
      startListening();
    }
  };

  const questionPhrase = (q: Question): Say => {
    if (q.kind === 'finder') return entityLines(q.answer).find;
    if (q.kind === 'map') return phrase(q.answer.historical ? 'qMapOld' : 'qMap');
    if (q.kind === 'pin') return phrase('qPin');
    if (q.kind === 'colours') return phrase('qColours');
    if (q.kind === 'neighbour' && q.about) return neighbourLine(q.about);
    return phrase(q.answer.historical ? 'qFlagOld' : 'qFlag');
  };

  const promptLabel = (q: Question): string => {
    if (q.kind === 'finder') return `Tap the flag of ${withThe(q.answer.name)}!`;
    if (q.kind === 'map') return q.answer.historical ? 'Which old country is glowing?' : 'Which country is glowing?';
    if (q.kind === 'pin' && q.pin) return `Which ${q.answer.historical ? ed('old ', 'historical ') : ''}country is ${km(q.pin.km)} from the pin?`;
    if (q.kind === 'colours') return 'Whose flag has these colours?';
    if (q.kind === 'neighbour' && q.about) return `Which country is a neighbour of ${withThe(q.about.name)}?`;
    return q.answer.historical ? 'Whose old flag is this?' : 'Whose flag is this?';
  };

  let lastPrompt: Say | null = null;
  const speakPrompt = (force = false) => {
    if (!current) return;
    const p = lastPrompt ?? questionPhrase(current);
    lastPrompt = p;
    if (force) void narrator.say(p);
  };

  // ---------------------------------------------------------------- question flow
  /** `onGlobe`: a Flag Finder question whose country is shown on the globe, under its name. */
  const showStage = (kind: 'map' | 'flag' | 'finder' | 'colours', onGlobe = false) => {
    globeSlot.classList.toggle('hidden', kind !== 'map' && !onGlobe);
    finderStage.classList.toggle('on-globe', onGlobe);
    flagStage.classList.toggle('hidden', kind !== 'flag');
    finderStage.classList.toggle('hidden', kind !== 'finder');
    coloursStage.classList.toggle('hidden', kind !== 'colours');
    if (kind !== 'map') miniSlot.classList.add('hidden');
  };

  const renderChoices = (q: Question) => {
    choices.replaceChildren();
    choices.className = `choices n${q.choices.length} ${q.kind === 'finder' ? 'flags' : 'names'}`;
    q.choices.forEach((c, i) => {
      let b: HTMLButtonElement;
      if (q.kind === 'finder') {
        b = h(
          'button',
          { class: `choice flag-choice ${CHOICE_COLORS[i]}`, type: 'button', 'aria-label': voiceOn ? `${COLOUR_NAMES[i]}: flag option ${i + 1}` : `Flag option ${i + 1}` },
          flagImg(c.flag!, `Flag option ${i + 1}`),
          voiceOn ? h('span', { class: 'choice-say', 'aria-hidden': 'true' }, COLOUR_NAMES[i]) : null,
        ) as HTMLButtonElement;
      } else {
        const long = c.name.length > 16 ? 'long' : '';
        b = h(
          'button',
          { class: `choice ${CHOICE_COLORS[i]} ${long}`, type: 'button' },
          voiceOn
            ? h('span', { class: 'choice-say', 'aria-hidden': 'true' }, COLOUR_NAMES[i])
            : h('span', { class: 'choice-key', 'aria-hidden': 'true' }, String(i + 1)),
          h('span', { class: 'choice-name' }, c.name),
          c.historical && c.years ? h('span', { class: 'choice-sub' }, c.years) : null,
        ) as HTMLButtonElement;
      }
      b.dataset.code = c.code;
      // Browser tests may ask which answer is right (`__GH_PEEK__`), so a game they play is sure to score.
      if (TEST_HOOKS && testSwitch('__GH_PEEK__') === true && c.code === q.answer.code) b.dataset.right = '1';
      b.disabled = true;
      b.style.animationDelay = `${i * 70}ms`;
      onTap(b, () => void choose(c, b));
      choices.appendChild(b);
    });
  };

  const nextQuestion = async () => {
    stopCountdown();
    feedbackToken++;
    window.clearTimeout(nameTimer);
    narrator.stop();
    // Forget anything already heard, so an old "blue" can't answer the new question.
    if (voiceOn) voiceInput.reset();
    showMic('Say a colour');
    // Someone playing with the keyboard stays with the game: from Next to the new choices.
    if (feedback.contains(document.activeElement)) choices.focus({ preventScroll: true });
    feedback.classList.remove('show');
    hintText.classList.add('hidden');
    hintText.textContent = '';
    if (runOver) return;
    const q = engine.next();
    if (!q) return clock ? timeIsUp() : endGame();
    current = q;
    lastPrompt = null;
    locked = true;
    readyAt = 0;
    pausedTotal = 0;
    pausedAt = 0;
    lastTick = -1;
    updateHud();
    promptText.textContent = tx(promptLabel(q));
    renderChoices(q);
    if (!clock) {
      timerFill.style.transform = 'scaleX(1)';
      timerBar.classList.remove('warn', 'danger');
      timerNum.textContent = timeLimit ? String(prefs.timer) : '';
    }
    mascot.setMood('think');

    // Pre-pick and preload what Poppy might say. Beat the Clock is played without her.
    const lines = entityLines(q.answer);
    pendingPraise = streakPhrase(engine.streak + 1) ?? phrase('correct');
    pendingOops = phrase('wrong');
    const fact = nextFact(q.answer);
    pendingFact = fact.text ? factLine(q.answer, fact.index, fact.text) : null;
    if (!clock) narrator.preload([...(grownUp() ? [] : [pendingPraise, pendingOops, lines.correct, lines.answer]), ...(pendingFact ? [pendingFact] : []), ...(q.about ? [neighbourLine(q.about)] : [])]);

    // Beat the Clock is played in silence: every second counts.
    const voice: Say[] = [];
    if (!clock) {
      if (q.number === 1) voice.push(engine.survival ? phrase('survival') : spinning ? phrase('spin') : phrase('go'));
      else if (!engine.survival && q.number === engine.total) voice.push(phrase('lastQuestion'));
      else if (!engine.survival && engine.total >= 20 && q.number === engine.total / 2 + 1) voice.push(phrase('halfway'));
      // Questions that name a country are always read out.
      if (q.number === 1 || q.kind === 'finder' || q.kind === 'neighbour') {
        lastPrompt = questionPhrase(q);
        voice.push(lastPrompt);
      }
    }
    if (voice.length) void narrator.say(voice);

    pinChip.classList.toggle('hidden', q.kind !== 'pin');
    globe?.setSecond(null);
    if (q.kind === 'colours') {
      showStage('colours');
      coloursStage.replaceChildren(colourChart(q.answer.code));
      replay(coloursStage, 'pop-in');
      await wait(450);
    } else if (q.kind === 'neighbour' && q.about) {
      showStage('map');
      const { shape, meta } = world ? shapeOf(world, q.about) : { shape: null, meta: null };
      if (globe && meta) {
        globe.setPin(null);
        mini?.setPin(null);
        globe.setHighlight(shape, meta, { color: '#ff3b6b' });
        // Wide enough to see the countries around it.
        const zoom = Globe.zoomFor(meta.r, 'wide');
        if (mini) {
          mini.setHighlight(null, meta, { color: '#ff3b6b' });
          mini.jumpTo(meta.p, 1);
          miniSlot.classList.toggle('hidden', zoom < 1.3);
        }
        sfx.whoosh();
        globeSlot.dataset.roll = '0';
        await Promise.race([globe.flyTo(meta.p, zoom, 1300, 0), wait(1600)]);
      }
    } else if (q.kind === 'pin' && q.pin) {
      showStage('map');
      pinKm.textContent = km(q.pin.km);
      pinMiles.textContent = `${formatNumber(roundDistance(q.pin.km * KM_TO_MILES))} miles`;
      if (globe) {
        // The pin in the middle, with a ring that far away all round: one choice sits on it.
        const arc = q.pin.km / EARTH_KM;
        // Never so close that only empty sea is left around a pin near small islands.
        const zoom = Math.max(1, Math.min(3, 0.62 / Math.sin(arc)));
        globe.setHighlight(null, null);
        // The pin drops in as the globe arrives, then its ring spreads out.
        globe.setPin(q.pin.point, { ringDeg: (arc * 180) / Math.PI, delay: 900 });
        if (mini) {
          mini.setHighlight(null, null);
          mini.setPin(q.pin.point, { delay: 900 });
          mini.jumpTo(q.pin.point, 1);
          miniSlot.classList.toggle('hidden', zoom < 1.3);
        }
        sfx.whoosh();
        await Promise.race([globe.flyTo(q.pin.point, zoom, 1300, 0), wait(1600)]);
      }
    } else if (q.kind === 'map') {
      showStage('map');
      const { shape, meta } = world ? shapeOf(world, q.answer) : { shape: null, meta: null };
      if (globe && meta) {
        globe.setPin(null);
        mini?.setPin(null);
        globe.setHighlight(shape, meta, { color: '#ff3b6b' });
        const zoom = Globe.zoomFor(meta.r, prefs.level === 'hard' ? 'wide' : 'normal');
        // When zoomed in close, a little locator globe shows where on Earth we are.
        if (mini) {
          mini.setHighlight(null, meta, { color: '#ff3b6b' });
          mini.jumpTo(meta.p, 1);
          miniSlot.classList.toggle('hidden', zoom < 1.3);
        }
        sfx.whoosh();
        // "Rotate the map": every map arrives turned a different way, never nearly upright.
        const roll = spinning ? 60 + Math.random() * 240 : 0;
        globeSlot.dataset.roll = String(Math.round(roll));
        await Promise.race([globe.flyTo(meta.p, zoom, clock ? 450 : 1300, roll), wait(clock ? 600 : 1600)]);
      }
    } else if (q.kind === 'flag') {
      showStage('flag');
      flagImgEl.src = q.answer.flag!;
      replay(flagCard, 'flip-in');
      await wait(clock ? 150 : 450);
    } else {
      const { shape, meta } = world ? shapeOf(world, q.answer) : { shape: null, meta: null };
      const onGlobe = !!(globe && meta);
      showStage('finder', onGlobe);
      finderName.textContent = q.answer.name;
      finderAka.textContent = q.answer.historical ? q.answer.years ?? '' : q.answer.aka ?? '';
      replay(finderStage, 'pop-in');
      if (globe && meta) {
        // The question gives the country's name, so the globe can show where it is meanwhile.
        globe.setPin(null);
        globe.setHighlight(shape, meta, { color: '#ff3b6b' });
        globeSlot.dataset.roll = '0';
        void globe.flyTo(meta.p, Globe.zoomFor(meta.r, 'wide'), clock ? 450 : 1100, 0);
      }
      await wait(300);
    }
    if (destroyed || current !== q || runOver) return;
    choices.querySelectorAll<HTMLButtonElement>('.choice').forEach((b) => (b.disabled = false));
    locked = false;
    readyAt = performance.now();
    // The clock starts now: time spent away or in the "Leave?" sheet while the question flew in doesn't count.
    pausedTotal = 0;
    pausedAt = quitOpen || document.hidden ? readyAt : 0;
    updateHud();
    runTimer();
  };

  /** "France has 8 neighbours: Andorra, Belgium, ..." */
  const neighbourList = (about: Entity): string => {
    const names = neighboursOf(about.code)
      .map((c) => entity(c)?.name)
      .filter((n): n is string => !!n)
      .sort((a, b) => a.localeCompare(b));
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    const name = withThe(about.name);
    return `${name.charAt(0).toUpperCase()}${name.slice(1)} has ${names.length === 1 ? 'one neighbour' : `${names.length} neighbours`}: ${list}.`;
  };

  const streakPhrase = (streak: number): Say | null => {
    if (streak === 3) return phrase('streak3');
    if (streak === 5) return phrase('streak5');
    if (streak === 10) return phrase('streak10');
    if (streak === 15) return phrase('streak15');
    if (streak === 20) return phrase('streak20');
    return null;
  };

  const choose = async (choice: Entity | null, btn: HTMLElement | null) => {
    if (blocked() || !current) return;
    // (Asked now: a button that is switched off, as they are next, loses the focus.)
    answeredByFocus = choices.contains(document.activeElement);
    locked = true;
    stopTimer();
    const q = current;
    const timeMs = elapsed();
    const res = engine.answer(choice, timeMs, timeLimit);
    const stamped = recordAnswer(player, q.answer, q.kind, res.correct);
    if (stamped) newStamps++;
    store.save();
    const buttons = [...choices.querySelectorAll<HTMLButtonElement>('.choice')];
    buttons.forEach((b) => {
      b.disabled = true;
      if (b.dataset.code === q.answer.code) b.classList.add('correct');
      else if (btn && b === btn) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    updateHud();
    // The answer is shown the right way up, so the place can be learnt as it looks on a map.
    if (q.kind === 'map' && globe?.roll) {
      void globe.turnTo(0);
      globeSlot.dataset.roll = '0';
    }
    if (q.kind === 'colours') {
      // Now the flag itself.
      showStage('flag');
      flagImgEl.src = q.answer.flag!;
      replay(flagCard, 'flip-in');
    }
    if (q.kind === 'neighbour' && q.about && globe && world) {
      // The country stays lit and its neighbour lights up next to it, with both in view.
      const about = shapeOf(world, q.about);
      const next = shapeOf(world, q.answer);
      if (about.meta && next.meta) {
        globe.setSecond(about.shape, '#ff3b6b');
        globe.setHighlight(next.shape, next.meta, { color: '#22c55e' });
        const half = geoDistance(about.meta.p, next.meta.p) / 2;
        const zoom = Math.max(1, Math.min(4, 0.3 / Math.sin(Math.min(1.2, half + Math.max(about.meta.r, next.meta.r)))));
        // Looking a little south of them, so both sit in the top half, clear of the answer card.
        const mid = geoInterpolate(about.meta.p, next.meta.p)(0.5);
        const seen = (Math.asin(Math.min(1, 1 / zoom)) * 180) / Math.PI;
        void globe.flyTo([mid[0], Math.max(-80, mid[1] - Math.min(30, seen * 0.4))], zoom, 900, 0);
        miniSlot.classList.toggle('hidden', zoom < 1.3);
      }
    }
    if (q.kind === 'pin' && q.pin && globe && world) {
      // Show where it was: the country lights up, with a line from the pin to its middle.
      const { shape, meta } = shapeOf(world, q.answer);
      if (meta) {
        globe.setHighlight(shape, meta, { color: '#22c55e', marker: true });
        globe.setPin(q.pin.point, { ringDeg: (q.pin.km / EARTH_KM) * (180 / Math.PI), lineTo: meta.p });
        // Both ends in the top half of the globe, clear of the answer card.
        const half = q.pin.km / EARTH_KM / 2;
        const zoom = Math.max(1, Math.min(5, 0.5 / Math.sin(half + meta.r)));
        void globe.flyTo(geoInterpolate(q.pin.point, meta.p)(0.5), zoom, 900, 0);
      }
    }
    if (clock) {
      // Beat the Clock: a quick sound and straight on. A wrong answer shows the right one for a moment.
      if (res.correct) {
        sfx.correct();
        if (res.streak >= 3) sfx.streak(res.streak);
        if (btn) floatText(btn, `+${res.points}`);
        animateScore(engine.score);
        mascot.setMood('cheer');
      } else {
        sfx.wrong();
        if (btn) shake(btn);
        mascot.setMood('oops');
      }
      globe?.setHighlightColor('#22c55e');
      mini?.setHighlightColor('#22c55e');
      await wait(res.correct ? 300 : 900);
      if (destroyed || runOver) return;
      void nextQuestion();
      return;
    }
    const lines = entityLines(q.answer);
    const say: Say[] = [];
    if (res.correct) {
      sfx.correct();
      if (res.streak >= 3) sfx.streak(res.streak);
      const at = btn ? centerOf(btn) : [innerWidth / 2, innerHeight / 2];
      confetti.burst(at[0], at[1], { count: res.streak >= 5 ? 70 : 40 });
      if (btn) floatText(btn, `+${res.points}`);
      animateScore(engine.score);
      mascot.setMood('cheer');
      globe?.setHighlightColor('#22c55e');
      mini?.setHighlightColor('#22c55e');
      say.push(pendingPraise ?? phrase('correct'), lines.correct);
      if (!grownUp() && say[0].id === BALLOON_TASTIC) {
        // Poppy's signature cheer gets a party of its own.
        sfx.party();
        balloons();
      }
    } else {
      if (res.timedOut) sfx.timeUp();
      else sfx.wrong();
      if (btn) shake(btn);
      shake(stage);
      mascot.setMood('oops');
      globe?.setHighlightColor('#22c55e');
      mini?.setHighlightColor('#22c55e');
      if (engine.survival) {
        sfx.heart();
        replay(livesEl, 'shake');
        livesEl.children[engine.lives]?.classList.add('break');
      }
      say.push(res.timedOut ? phrase('timeUp') : pendingOops ?? phrase('wrong'), lines.answer);
      if (engine.survival && engine.lives === 1) say.push(phrase('lastLife'));
      if (engine.survival && engine.lives === 0) say.push(phrase('outOfHearts'));
    }
    // The grown-up edition answers with a sound, not a voice: nothing is said about the answer.
    // (A fact is still read when the narrator and facts have both been switched on.)
    if (grownUp()) say.length = 0;
    const s = store.settings;
    if (s.showFacts && s.readFacts && pendingFact) say.push(pendingFact);
    // The grown-up edition says how it went plainly, instead of Poppy's praise.
    const headline = grownUp() ? (res.correct ? 'Correct' : res.timedOut ? "Time's up" : 'Incorrect') : res.correct ? say[0].caption : res.timedOut ? "Time's up!" : say[0].caption;
    const spoken = narrator.say(say, { caption: '' });
    // When the fact is only shown, not read aloud, leave time to read it.
    const factRead = s.showFacts && s.readFacts && s.narrator !== 'off';
    const readMs = s.showFacts && !factRead && pendingFact ? Math.min(9000, 1500 + pendingFact.caption.length * 50) : 0;
    await wait(res.correct ? 650 : 900);
    if (destroyed) return;
    showFeedback(q, res.correct, res.timedOut, res.points, headline, choice, stamped, spoken.then(() => wait(readMs)));
  };

  const showFeedback = (
    q: Question,
    correct: boolean,
    timedOut: boolean,
    points: number,
    headline: string,
    picked: Entity | null,
    isNewStamp: boolean,
    finishedTalking: Promise<void>,
  ) => {
    const a = q.answer;
    const last = engine.isOver;
    // Each answer card can move the game on exactly once, however Next is triggered
    // (a tap, the countdown and a spoken "next" can all arrive in the same moment).
    const card = ++feedbackToken;
    const goOn = () => {
      if (card !== feedbackToken) return;
      feedbackToken++;
      stopCountdown();
      if (last) void endGame();
      else void nextQuestion();
    };
    const next = button(last ? 'See results' : 'Next', goOn, { class: 'btn-primary btn-next', icon: last ? '🏁' : '➡️', sound: 'tap' });
    const sub = a.historical ? `${a.years} · Capital: ${a.capital}` : `Capital: ${a.capital} · ${a.continent}`;
    const face = new Mascot('sm');
    face.setMood(correct ? 'cheer' : 'oops');
    feedback.className = `feedback ${correct ? 'good' : 'bad'}`;
    feedback.replaceChildren();
    append(feedback, [
      h(
        'div',
        { class: 'fb-head' },
        h('div', { class: 'fb-poppy' }, face.el),
        h('span', { class: 'fb-title' }, headline),
        correct
          ? h('span', { class: 'fb-points' }, `+${points}`)
          : h('span', { class: 'fb-mark', 'aria-hidden': 'true' }, timedOut ? '⏰' : '✗'),
      ),
      h(
        'div',
        { class: 'fb-entity' },
        a.flag ? flagImg(a.flag, `Flag of ${a.name}`, 'fb-flag') : h('div', { class: 'fb-flag fb-noflag' }, '🏰'),
        h(
          'div',
          { class: 'fb-names' },
          h('div', { class: 'fb-name' }, a.name, isNewStamp ? h('span', { class: 'fb-stamp' }, '🛂 New stamp!') : null),
          h('div', { class: 'fb-sub' }, sub),
          a.historical && a.today ? h('div', { class: 'fb-sub' }, `Today: ${a.today}`) : null,
          !correct && picked ? h('div', { class: 'fb-picked' }, `You picked ${withThe(picked.name)}.`) : null,
        ),
      ),
      q.about ? h('div', { class: 'fb-neighbours' }, h('span', { 'aria-hidden': 'true' }, '🏘️ '), neighbourList(q.about)) : null,
      store.settings.showFacts && (pendingFact || a.fact) ? h('div', { class: 'fb-fact' }, h('span', { 'aria-hidden': 'true' }, '💡 '), factText(pendingFact?.caption ?? a.fact)) : null,
      next,
    ]);
    requestAnimationFrame(() => {
      feedback.classList.add('show');
      if (answeredByFocus) next.focus({ preventScroll: true });
    });
    if (isNewStamp) setTimeout(() => sfx.stamp(), 350);
    showMic(voiceOn ? 'Say “next”' : '');
    const auto = store.settings.autoNext;
    if (auto > 0) {
      // Count down only once Poppy has finished the fun fact.
      void finishedTalking.then(() => {
        if (destroyed || card !== feedbackToken) return;
        startCountdown(next, auto, goOn);
      });
    }
  };

  // ---------------------------------------------------------------- countdown to the next question
  let countdownTaps: AbortController | null = null;
  const stopCountdown = () => {
    window.clearInterval(countdownTimer);
    countdownTimer = 0;
    countdownTaps?.abort();
    countdownTaps = null;
  };

  const startCountdown = (btn: HTMLButtonElement, secs: number, done: () => void) => {
    stopCountdown();
    let left = secs;
    const num = h('span', { class: 'next-count', 'aria-hidden': 'true' }, String(left));
    const bar = h('span', { class: 'next-bar', 'aria-hidden': 'true' });
    btn.append(num, bar);
    btn.classList.add('counting');
    requestAnimationFrame(() => (bar.style.transform = `scaleX(${1 / secs})`));
    const pause = () => {
      if (!countdownTimer) return;
      stopCountdown();
      btn.classList.remove('counting');
      num.remove();
      bar.remove();
    };
    // Tapping the card (to keep reading) stops the countdown; Next still works.
    countdownTaps = new AbortController();
    feedback.addEventListener('pointerdown', (e) => {
      if (!(e.target as Element).closest('.btn-next')) pause();
    }, { signal: countdownTaps.signal });
    countdownTimer = window.setInterval(() => {
      if (destroyed || !btn.isConnected) return stopCountdown();
      // Wait while the app is in the background, a sheet is open or Poppy is still talking.
      if (document.hidden || document.querySelector('.sheet-backdrop') || narrator.speaking) return;
      left--;
      if (left <= 0) {
        stopCountdown();
        done();
        return;
      }
      num.textContent = String(left);
      replay(num, 'pop');
      bar.style.transform = `scaleX(${(secs - left + 1) / secs})`;
      sfx.tick(false);
    }, 1000);
  };

  // ---------------------------------------------------------------- voice answers
  let micReset = 0;
  const showMic = (text: string, heard = false) => {
    if (!voiceOn) return;
    window.clearTimeout(micReset);
    micEl.querySelector('.mic-text')!.textContent = text;
    micEl.classList.toggle('heard', heard);
    if (heard) replay(micEl, 'pop');
  };

  const pickByVoice = (index: number, label: string) => {
    const b = choices.querySelectorAll<HTMLButtonElement>('.choice')[index];
    if (!b || b.disabled || blocked() || !current) return;
    showMic(`“${label}”`, true);
    b.classList.add('pressed');
    void choose(current.choices[index], b);
  };

  const onHeard = (text: string, final: boolean) => {
    if (destroyed || document.hidden || document.querySelector('.sheet-backdrop')) return;
    if (feedback.classList.contains('show')) {
      // Poppy's own fun fact might contain the word "next" or "go", and the microphone hears her a
      // moment late: wait until she has been quiet for a second.
      if (narrator.speaking || performance.now() - quietSince < 1000) return;
      if (matchVoice(text, { phase: 'feedback', names: [], count: 0, allowNames: false })) {
        voiceInput.reset();
        feedback.querySelector<HTMLButtonElement>('.btn-next')?.click();
      }
      return;
    }
    if (blocked() || !current) return;
    const q = current;
    const names = q.kind === 'finder' ? [] : q.choices.map((c) => [c.name, ...(c.aka ? c.aka.split(/,|\/| or /) : [])]);
    const cmd = matchVoice(text, { phase: 'question', names, count: q.choices.length, allowNames: !narrator.speaking });
    if (!cmd) return;
    window.clearTimeout(nameTimer);
    if (cmd.type === 'choice') {
      const label = cmd.by === 'name' ? q.choices[cmd.index].name : cmd.by === 'colour' ? COLOUR_NAMES[cmd.index] : String(cmd.index + 1);
      if (cmd.by === 'name' && !final) {
        // A name can still be growing ("Niger..." -> "Nigeria"): act once it stops changing.
        nameTimer = window.setTimeout(() => {
          if (current === q) pickByVoice(cmd.index, label);
        }, 700);
      } else {
        pickByVoice(cmd.index, label);
      }
    } else if (cmd.type === 'hint') {
      if (!hintBtn.disabled) useHint();
    } else if (cmd.type === 'fifty') {
      if (!fiftyBtn.disabled) useFifty();
    } else if (cmd.type === 'repeat') {
      speakPrompt(true);
    }
  };

  let quietSince = 0;
  const offTalk = narrator.onTalk((on) => {
    if (on || !voiceOn) return;
    quietSince = performance.now();
    // Throw away whatever was heard of Poppy's fun fact.
    if (feedback.classList.contains('show')) voiceInput.reset();
  });

  const startListening = () => {
    if (!voiceOn || destroyed) return;
    void voiceInput.start(onHeard, (state) => {
      micEl.classList.toggle('on', state === 'listening');
      if (state === 'denied') {
        showMic('Mic is off');
        toast('I can\'t hear you. Ask a grown-up to allow the microphone.');
      } else if (state === 'unsupported') {
        showMic('No mic here');
      }
    });
  };

  let ended = false;
  const endGame = async () => {
    if (ended) return;
    ended = true;
    stopCountdown();
    narrator.stop();
    const summary = finishGame(player, engine, newStamps);
    void afterGame(player, summary.entry).then((sent) => {
      if (sent) toast('🌐 Score sent to the world board!');
    });
    app.go('results', { summary, records: engine.records, prefs }, { replace: true });
  };

  const useFifty = () => {
    if (blocked()) return;
    const gone = engine.useFifty();
    if (!gone.length) return;
    sfx.poof();
    void narrator.say(phrase('fifty'));
    for (const b of choices.querySelectorAll<HTMLButtonElement>('.choice')) {
      if (gone.includes(b.dataset.code!)) {
        b.classList.add('gone');
        b.disabled = true;
      }
    }
    updateHud();
  };

  const useHint = () => {
    if (blocked()) return;
    const text = engine.useHint();
    if (!text) return;
    sfx.hint();
    hintText.textContent = grownUp() ? tx(text) : `💡 ${text}`;
    hintText.classList.remove('hidden');
    replay(hintText, 'pop-in');
    void narrator.say(phrase('hint'), { caption: text });
    updateHud();
  };

  const onKey = (e: KeyboardEvent) => {
    if (document.querySelector('.sheet-backdrop')) return;
    // A number on its own, pressed once: not Ctrl+2 for the browser's second tab, not a held key.
    const n = e.ctrlKey || e.metaKey || e.altKey || e.repeat || !store.settings.numberKeys ? NaN : Number(e.key);
    if (n >= 1 && n <= 4 && !blocked()) {
      const b = choices.querySelectorAll<HTMLButtonElement>('.choice')[n - 1];
      if (b && !b.disabled) {
        const c = current?.choices.find((x) => x.code === b.dataset.code) ?? null;
        void choose(c, b);
      }
    } else if ((e.key === 'Enter' || e.key === ' ') && feedback.classList.contains('show')) {
      // Another button that has the focus (Quit, say) keeps its own key.
      const on = (document.activeElement as HTMLElement | null)?.closest('button');
      if (on && !feedback.contains(on) && !choices.contains(on)) return;
      e.preventDefault();
      feedback.querySelector<HTMLButtonElement>('.btn-next')?.click();
    }
  };

  return {
    el,
    captions: 'none',
    enter() {
      document.addEventListener('visibilitychange', onVisibility);
      document.addEventListener('keydown', onKey);
      if (store.settings.music) music.setTrack('game');
      // A question about the map makes no sense without one. (Flags and colours can be played all the same.)
      const needsMap = prefs.mode === 'map' || prefs.mode === 'mix';
      const begin = async () => {
        try {
          world = await loadWorld();
        } catch {
          world = null;
        }
        if (destroyed) return;
        if (!world && needsMap) {
          const failed = loadError(() => {
            failed.replaceWith(loadingEl);
            void begin();
          });
          loadingEl.replaceWith(failed);
          return;
        }
        loadingEl.remove();
        if (world) {
          globe = new Globe(world, { palette: 'quiz', interactive: true });
          globe.jumpTo(START_VIEW, 1);
          globeSlot.appendChild(globe.el);
          mini = new Globe(world, { palette: 'explore', interactive: false, mini: true });
          miniSlot.appendChild(mini.el);
        }
        startListening();
        if (clock) await countIn();
        if (destroyed) return;
        void nextQuestion();
      };
      void begin();
    },
    leave() {
      destroyed = true;
      stopTimer();
      cancelAnimationFrame(runRaf);
      stopCountdown();
      window.clearTimeout(nameTimer);
      offTalk();
      if (voiceOn) voiceInput.stop();
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('keydown', onKey);
      narrator.stop();
      if (store.settings.music) music.setTrack('menu');
      setTimeout(() => {
        globe?.destroy();
        mini?.destroy();
      }, 400);
    },
  };
}

export function continentEmoji(c: string): string {
  switch (c) {
    case 'Africa':
      return '🌍';
    case 'Europe':
      return '🌍';
    case 'Asia':
      return '🌏';
    case 'Oceania':
      return '🌏';
    default:
      return '🌎';
  }
}
