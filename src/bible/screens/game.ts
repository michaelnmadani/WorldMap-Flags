// Lands of Milk and Honey: a quiz game on the map.
import { sfx } from '../../audio/sfx';
import { narrator } from '../../audio/voice';
import { store } from '../../core/store';
import { app, type Screen } from '../../ui/app';
import { button, confirmSheet, iconButton, loadError } from '../../ui/components';
import { append, factText, formatNumber, h, onTap, replay, wait } from '../../ui/dom';
import { floatText, shake } from '../../ui/effects';
import { ICONS } from '../../ui/icons';
import { kmBetween } from '../geo';
import { stopsOf } from '../journeys';
import { BibleMap, MAP_COLORS, bibleMapIfLoaded, loadBibleMap, type MapMarker } from '../map';
import { PLACES, siteNote, spanFor, whereLine } from '../places';
import { finishBibleGame, recordBibleAnswer } from '../progress';
import { scriptureFor, verseText } from '../scripture';
import { BibleQuiz, lessonFor, type BChoice, type BQuestion, type Lesson } from '../quiz';
import type { BiblePrefs, Place } from '../types';
import { TEST_HOOKS, testSwitch } from '../../core/hooks';
import { needPlayer } from './common';
import { routeFrame, routeStops } from './route';

const LETTERS = ['A', 'B', 'C', 'D'];
const PIN_COLORS = ['#b5452f', '#2f6f9f', '#5f8a2f', '#8a4f9f'];
const WHOLE: [number, number][] = [
  [12, 30],
  [54, 38],
];

export function gameScreen(params: { prefs: BiblePrefs }): Screen {
  const player = needPlayer();
  if (!player) return { el: h('div') };
  const prefs = params.prefs;
  const quiz = new BibleQuiz(prefs, { stats: player.stats.perEntity, lifelines: store.settings.lifelines });
  const timeLimit = prefs.timer * 1000;
  let map: BibleMap | null = null;
  let current: BQuestion | null = null;
  /** what the current question teaches, and where it is written */
  let lesson: Lesson | null = null;
  let locked = true;
  let quitOpen = false;
  let destroyed = false;
  let newPlaces = 0;
  let readyAt = 0;
  let pausedAt = 0;
  let pausedTotal = 0;
  let timerRaf = 0;
  let lastTick = -1;
  let countdownTimer = 0;
  let feedbackToken = 0;
  /** the answer was given on the focused button, so the focus moves on to Next */
  let answeredByFocus = false;
  const blocked = () => locked || quitOpen;

  // ---------------------------------------------------------------- DOM
  const progressFill = h('div', { class: 'progress-fill' });
  const progressText = h('span', { class: 'progress-text' });
  const scoreText = h('span', { class: 'score-text' }, '0');
  const streakEl = h('div', { class: 'streak', 'aria-live': 'polite' });
  const livesEl = h('div', { class: 'lives' });
  const timerFill = h('div', { class: 'timer-fill' });
  const timerBar = h('div', { class: `timer-bar ${timeLimit ? '' : 'hidden'}` }, timerFill);
  const timerNum = h('div', { class: `timer-num ${timeLimit ? '' : 'hidden'}`, role: 'timer', title: 'Time left' });
  const mapSlot = h('div', { class: 'bmap-slot' });
  const loadingEl = h('div', { class: 'loading' }, h('div', { class: 'spinner' }), 'Unrolling the map…');
  const stage = h('div', { class: 'game-stage bible-stage' }, mapSlot, loadingEl);
  const promptText = h('span', { class: 'prompt-text', 'aria-live': 'polite' });
  const prompt = h('div', { class: 'game-prompt' }, promptText);
  const hintText = h('div', { class: 'hint-text hidden', role: 'status' });
  const fiftyBtn = button('50:50', () => useFifty(), { class: 'lifeline', icon: '✂️', sound: 'none' });
  const hintBtn = button('Hint', () => useHint(), { class: 'lifeline', icon: '💡', sound: 'none' });
  const lifelines = h('div', { class: `lifelines ${store.settings.lifelines ? '' : 'hidden'}` }, fiftyBtn, hintBtn);
  const choices = h('div', { class: 'choices', role: 'group', 'aria-label': 'Choices', tabindex: '-1' });
  const scripture = h('p', { class: `scripture ${store.settings.showRefs ? '' : 'hidden'}`, role: 'group', 'aria-label': 'Scripture' });
  const feedback = h('div', { class: 'feedback', role: 'group', 'aria-label': 'Answer', 'aria-live': 'assertive' });

  const quit = iconButton(ICONS.close, 'Quit game', () => {
    if (quitOpen) return;
    quitOpen = true;
    pauseTimer();
    confirmSheet('Leave this game?', "Your score for this game won't be saved.", 'Leave', () => app.go('home', {}, { replace: true }));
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
    { class: 'game bible-game' },
    h(
      'header',
      { class: 'game-top' },
      quit,
      h('div', { class: 'progress' }, h('div', { class: 'progress-track' }, progressFill), progressText),
      h('div', { class: 'score' }, h('span', { 'aria-hidden': 'true' }, '⭐'), scoreText),
    ),
    h('div', { class: 'game-status' }, streakEl, h('div', { class: 'spacer' }), timerNum, livesEl),
    timerBar,
    stage,
    prompt,
    hintText,
    lifelines,
    choices,
    scripture,
    feedback,
  );

  // ---------------------------------------------------------------- HUD
  const updateHud = () => {
    progressText.textContent = quiz.survival ? `${quiz.correct} right` : `${Math.min(quiz.asked, quiz.total)} / ${quiz.total}`;
    progressFill.style.width = quiz.survival ? `${(quiz.correct % 10) * 10}%` : `${(quiz.records.length / quiz.total) * 100}%`;
    if (quiz.survival) {
      livesEl.replaceChildren(...Array.from({ length: 3 }, (_, i) => h('span', { class: `heart ${i < quiz.lives ? '' : 'lost'}`, 'aria-hidden': 'true' }, i < quiz.lives ? '❤️' : '🤍')));
      livesEl.setAttribute('role', 'img');
      livesEl.setAttribute('aria-label', `${quiz.lives} of 3 lives left`);
    }
    if (quiz.streak >= 2) {
      streakEl.replaceChildren(h('span', { class: 'streak-flame', 'aria-hidden': 'true' }, '🔥'), ` ${quiz.streak} in a row`);
      streakEl.classList.add('on');
    } else {
      streakEl.textContent = '';
      streakEl.classList.remove('on');
    }
    fiftyBtn.disabled = quiz.fiftyLeft <= 0 || quiz.usedFifty || locked;
    hintBtn.disabled = quiz.hintLeft <= 0 || quiz.usedHint || locked;
    fiftyBtn.dataset.count = String(quiz.fiftyLeft);
    hintBtn.dataset.count = String(quiz.hintLeft);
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
  };

  // ---------------------------------------------------------------- timer
  const elapsed = () => (readyAt ? performance.now() - readyAt - pausedTotal - (pausedAt ? performance.now() - pausedAt : 0) : 0);
  const stopTimer = () => {
    cancelAnimationFrame(timerRaf);
    timerRaf = 0;
  };
  const runTimer = () => {
    if (!timeLimit) return;
    stopTimer();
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
      }
      if (left <= 0) return void choose(null, null);
      timerRaf = requestAnimationFrame(loop);
    };
    timerRaf = requestAnimationFrame(loop);
  };
  const pauseTimer = () => {
    if (!pausedAt) pausedAt = performance.now();
    stopTimer();
  };
  const resumeTimer = () => {
    if (pausedAt) {
      pausedTotal += performance.now() - pausedAt;
      pausedAt = 0;
    }
    if (!locked && current) runTimer();
  };
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') pauseTimer();
    else if (!document.querySelector('.sheet-backdrop')) resumeTimer();
  };

  // ---------------------------------------------------------------- the map for each question
  /** A few well-known places named on the map to find one's way by: never one of the choices. */
  const anchors = (q: BQuestion, spanKm: number): MapMarker[] => {
    if (prefs.level === 'hard' || !q.place) return [];
    const taken = new Set(q.choices.map((c) => c.label));
    const around = q.place.ll;
    return PLACES.filter((p) => p.tier === 1 && !p.at && p.kind === 'city' && !taken.has(p.name) && p.id !== q.place!.id)
      .map((p) => ({ p, d: kmBetween(p.ll, around) }))
      .filter(({ d }) => d > spanKm * 0.18 && d < spanKm * 0.55)
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
      .map(({ p }) => ({ id: p.id, ll: p.ll, kind: p.kind, label: p.name, rank: 1 }));
  };

  const choiceMarkers = (q: BQuestion): MapMarker[] =>
    q.choices.filter((c) => c.ll).map((c) => ({ id: c.id, ll: c.ll!, kind: c.place?.kind ?? 'city', label: c.label, rank: 1 }));

  const showQuestionOnMap = async (q: BQuestion) => {
    if (!map) return;
    map.setPins([]);
    map.setHighlight(null);
    map.setRoute(null);
    map.setMarkers([]);
    const hide = q.choices.map((c) => c.label);
    map.setLabels(prefs.testament, hide);
    sfx.whoosh();
    if (q.kind === 'place' && q.place) {
      const p = q.place;
      const span = q.spanKm ?? spanFor(p);
      map.setMarkers(anchors(q, span));
      map.setHighlight({ ll: p.ll, shape: p.shape, radiusKm: p.radius, color: MAP_COLORS.target, pulse: true });
      await Promise.race([map.flyTo(p.ll, span, 1300), wait(1600)]);
    } else if (q.kind === 'finder') {
      map.setLabels(prefs.testament, q.place ? [q.place.name] : []);
      map.setPins(q.choices.map((c, i) => ({ id: c.id, ll: c.ll!, color: PIN_COLORS[i], letter: LETTERS[i] })));
      await Promise.race([map.flyToFrame(q.choices.map((c) => c.ll!), 1300, 56, 70), wait(1600)]);
    } else if (q.kind === 'story') {
      map.setLabels(prefs.testament, hide);
      map.setMarkers(choiceMarkers(q));
      await Promise.race([map.flyToFrame(q.choices.map((c) => c.ll!), 1300, 60, 120), wait(1600)]);
    } else if (q.kind === 'journey' && q.journey) {
      const stops = stopsOf(q.journey);
      if (q.form === 'who') {
        map.setLabels(prefs.testament);
        map.setRoute(routeStops(stops));
        await Promise.race([map.flyToFrame(routeFrame(stops), 1200, 40, 160), wait(1500)]);
        void map.routeTo(stops.length - 1, Math.min(5000, 900 + stops.length * 380));
      } else {
        const upTo = q.stop!;
        map.setRoute(routeStops(stops.slice(0, upTo + 1), true).map((s, i) => (i === upTo ? { ...s, label: undefined } : s)));
        map.setMarkers(choiceMarkers(q));
        const frame = [...stops.slice(Math.max(0, upTo - 3), upTo).map((s) => s.ll), ...q.choices.map((c) => c.ll!)];
        await Promise.race([map.flyToFrame(frame, 1200, 56, 120), wait(1500)]);
        void map.routeTo(upTo - 1, Math.min(2500, 400 + upTo * 250));
      }
    }
  };

  const showAnswerOnMap = (q: BQuestion, pickedId: string | null) => {
    if (!map) return;
    const right = q.choices.find((c) => c.id === q.answer)!;
    if (q.kind === 'finder') {
      map.setPins(q.choices.map((c, i) => ({ id: c.id, ll: c.ll!, color: PIN_COLORS[i], letter: LETTERS[i], label: c.label, state: c.id === q.answer ? 'right' : c.id === pickedId ? 'wrong' : 'dim' })));
      return;
    }
    if (q.kind === 'journey' && q.form === 'who') {
      void map.routeTo(stopsOf(q.journey!).length - 1, 0);
      return;
    }
    if (q.kind === 'journey' && q.form === 'next') {
      const stops = stopsOf(q.journey!);
      map.setRoute(routeStops(stops.slice(0, q.stop! + 1), true));
      void map.routeTo(q.stop! - 1, 0);
      void map.routeTo(q.stop!, 900);
      map.setMarkers(choiceMarkers(q).filter((m) => m.id !== q.answer));
      return;
    }
    const p = right.place;
    if (!p) return;
    map.setLabels(prefs.testament);
    if (q.kind === 'place') {
      map.setHighlightColor(MAP_COLORS.right);
      map.setHighlight({ ll: p.ll, shape: p.shape, radiusKm: p.radius, color: MAP_COLORS.right, pulse: false, label: p.name });
    } else {
      map.setMarkers(choiceMarkers(q).filter((m) => m.id !== q.answer));
      map.setHighlight({ ll: p.ll, shape: p.shape, radiusKm: p.radius, color: MAP_COLORS.right, pulse: false, label: p.name });
      void map.flyTo(p.ll, spanFor(p), 1000);
    }
  };

  // ---------------------------------------------------------------- questions
  const renderChoices = (q: BQuestion) => {
    choices.replaceChildren();
    const lettered = q.kind === 'finder';
    choices.className = `choices n${q.choices.length} names ${lettered ? 'lettered' : ''}`;
    q.choices.forEach((c, i) => {
      const label = lettered ? `Pin ${LETTERS[i]}` : c.label;
      const b = h(
        'button',
        { class: `choice c${i} ${label.length > 18 ? 'long' : ''}`, type: 'button' },
        h('span', { class: 'choice-key', 'aria-hidden': 'true' }, lettered ? LETTERS[i] : String(i + 1)),
        h('span', { class: 'choice-name' }, label),
        c.sub ? h('span', { class: 'choice-sub' }, c.sub) : null,
      ) as HTMLButtonElement;
      if (lettered) b.style.setProperty('--pin', PIN_COLORS[i]);
      b.dataset.id = c.id;
      if (TEST_HOOKS && testSwitch('__GH_PEEK__') === true && c.id === q.answer) b.dataset.right = '1';
      b.disabled = true;
      b.style.animationDelay = `${i * 70}ms`;
      onTap(b, () => void choose(c, b));
      choices.appendChild(b);
    });
  };

  /** The verse, with a gap where it names the answer. */
  const renderScripture = (q: BQuestion) => {
    if (!store.settings.showRefs || !lesson) return;
    scripture.replaceChildren();
    const { pieces, ref } = scriptureFor(q, lesson);
    const words = pieces.flatMap((t, i) => (i ? [h('span', { class: 'scripture-gap', role: 'img', 'aria-label': 'blank' }), factText(t)] : [factText(t)]));
    append(scripture, [h('span', { class: 'scripture-ref' }, ref ? factText(`${ref} (BSB)`) : 'Berean Standard Bible'), ' ', h('span', { class: 'scripture-text' }, ...words)]);
    scripture.scrollTop = 0;
    // A verse too long for its box can be scrolled with the keys as well.
    if (scripture.scrollHeight > scripture.clientHeight + 1) scripture.tabIndex = 0;
    else scripture.removeAttribute('tabindex');
  };

  const nextQuestion = async () => {
    stopCountdown();
    feedbackToken++;
    narrator.stop();
    // Someone playing with the keyboard stays with the game: from Next to the new choices.
    if (feedback.contains(document.activeElement)) choices.focus({ preventScroll: true });
    feedback.classList.remove('show');
    hintText.classList.add('hidden');
    hintText.textContent = '';
    const q = quiz.next();
    if (!q) return endGame();
    current = q;
    locked = true;
    readyAt = 0;
    pausedTotal = 0;
    pausedAt = 0;
    lastTick = -1;
    updateHud();
    promptText.replaceChildren(factText(q.prompt));
    replay(prompt, 'pop-in');
    renderChoices(q);
    lesson = lessonFor(q, prefs.testament, (player.stats.perEntity[q.key]?.s ?? 0) + 1, store.settings.showRefs);
    renderScripture(q);
    timerFill.style.transform = 'scaleX(1)';
    timerBar.classList.remove('warn', 'danger');
    timerNum.textContent = timeLimit ? String(prefs.timer) : '';
    if (store.settings.narrator === 'device') void narrator.say({ id: `b_q${q.number}`, text: q.prompt, caption: '' }, { caption: '' });
    await showQuestionOnMap(q);
    if (destroyed || current !== q) return;
    choices.querySelectorAll<HTMLButtonElement>('.choice').forEach((b) => (b.disabled = false));
    locked = false;
    readyAt = performance.now();
    pausedAt = quitOpen || document.hidden ? readyAt : 0;
    updateHud();
    runTimer();
  };

  const choose = async (choice: BChoice | null, btn: HTMLElement | null) => {
    if (blocked() || !current) return;
    // (Asked now: a button that is switched off, as they are next, loses the focus.)
    answeredByFocus = choices.contains(document.activeElement);
    locked = true;
    stopTimer();
    const q = current;
    const res = quiz.answer(choice?.id ?? null, elapsed(), timeLimit);
    const isNew = recordBibleAnswer(player, q, res.correct);
    if (isNew) newPlaces++;
    store.save();
    choices.querySelectorAll<HTMLButtonElement>('.choice').forEach((b) => {
      b.disabled = true;
      if (b.dataset.id === q.answer) b.classList.add('correct');
      else if (btn && b === btn) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    updateHud();
    showAnswerOnMap(q, choice?.id ?? null);
    if (res.correct) {
      sfx.correct();
      if (res.streak >= 3) sfx.streak(res.streak);
      if (btn) floatText(btn, `+${res.points}`);
      animateScore(quiz.score);
    } else {
      if (res.timedOut) sfx.timeUp();
      else sfx.wrong();
      if (btn) shake(btn);
      if (quiz.survival) {
        sfx.heart();
        replay(livesEl, 'shake');
      }
    }
    await wait(res.correct ? 650 : 900);
    if (destroyed) return;
    showFeedback(q, res.correct, res.timedOut, res.points, choice, isNew);
  };

  const showFeedback = (q: BQuestion, correct: boolean, timedOut: boolean, points: number, picked: BChoice | null, isNew: boolean) => {
    const last = quiz.isOver;
    const card = ++feedbackToken;
    const goOn = () => {
      if (card !== feedbackToken) return;
      feedbackToken++;
      stopCountdown();
      if (last) void endGame();
      else void nextQuestion();
    };
    const next = button(last ? 'See results' : 'Next', goOn, { class: 'btn-primary btn-next', icon: last ? '🏁' : '➡️', sound: 'tap' });
    const right = q.choices.find((c) => c.id === q.answer)!;
    const place: Place | undefined = q.kind === 'journey' && q.form === 'who' ? undefined : right.place;
    const teach = store.settings.showFacts ? lesson : null;
    const verse = store.settings.showRefs ? lesson : null;
    const note = place ? siteNote(place) : null;
    feedback.className = `feedback ${correct ? 'good' : 'bad'}`;
    feedback.replaceChildren();
    append(feedback, [
      h(
        'div',
        { class: 'fb-head' },
        h('span', { class: 'fb-title' }, correct ? 'Correct' : timedOut ? "Time's up" : 'Incorrect'),
        correct ? h('span', { class: 'fb-points' }, `+${points}`) : h('span', { class: 'fb-mark', 'aria-hidden': 'true' }, timedOut ? '⏰' : '✗'),
      ),
      h(
        'div',
        { class: 'fb-entity' },
        h(
          'div',
          { class: 'fb-names' },
          h('div', { class: 'fb-name' }, factText(right.full ?? right.label), isNew ? h('span', { class: 'fb-stamp' }, '📍 New place') : null),
          place ? h('div', { class: 'fb-sub' }, factText(`${whereLine(place)}${place.aka ? ` · also ${place.aka}` : ''}`)) : right.sub ? h('div', { class: 'fb-sub' }, factText(right.sub)) : null,
          // In the words that were on the button: a journey's full title can differ from them.
          !correct && picked ? h('div', { class: 'fb-picked' }, 'You picked ', factText(picked.label), '.') : null,
        ),
      ),
      teach ? h('div', { class: 'fb-fact' }, factText(teach.text), h('span', { class: 'fb-ref' }, factText(teach.ref))) : null,
      verse ? h('div', { class: 'fb-verse' }, factText(verseText(verse)), h('span', { class: 'scripture-ref' }, factText(`${verse.verse} (BSB)`))) : null,
      note && store.settings.showFacts ? h('div', { class: 'fb-note' }, note) : null,
      next,
    ]);
    requestAnimationFrame(() => {
      feedback.classList.add('show');
      if (answeredByFocus) next.focus({ preventScroll: true });
    });
    if (isNew) setTimeout(() => sfx.stamp(), 350);
    if (teach && store.settings.narrator === 'device' && store.settings.readFacts) void narrator.say({ id: `b_f${q.number}`, text: teach.text, caption: '' }, { caption: '' });
    const auto = store.settings.autoNext;
    if (auto > 0) {
      // Time to read what happened there before the countdown starts.
      const toRead = (teach?.text.length ?? 0) + (verse ? verseText(verse).length : 0);
      const readMs = toRead ? Math.min(40_000, 3000 + toRead * 70) : 1500;
      setTimeout(() => {
        if (!destroyed && card === feedbackToken) startCountdown(next, auto, goOn);
      }, readMs);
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
    countdownTaps = new AbortController();
    feedback.addEventListener('pointerdown', (e) => {
      if ((e.target as Element).closest('.btn-next') || !countdownTimer) return;
      stopCountdown();
      btn.classList.remove('counting');
      num.remove();
      bar.remove();
    }, { signal: countdownTaps.signal });
    countdownTimer = window.setInterval(() => {
      if (destroyed || !btn.isConnected) return stopCountdown();
      if (document.hidden || document.querySelector('.sheet-backdrop') || narrator.speaking) return;
      left--;
      if (left <= 0) {
        stopCountdown();
        done();
        return;
      }
      num.textContent = String(left);
      bar.style.transform = `scaleX(${(secs - left + 1) / secs})`;
      sfx.tick(false);
    }, 1000);
  };

  // ---------------------------------------------------------------- lifelines and the end
  const useFifty = () => {
    if (blocked()) return;
    const gone = quiz.useFifty();
    if (!gone.length) return;
    sfx.poof();
    for (const b of choices.querySelectorAll<HTMLButtonElement>('.choice')) {
      if (gone.includes(b.dataset.id!)) {
        b.classList.add('gone');
        b.disabled = true;
      }
    }
    if (map && current?.kind === 'finder') {
      map.setPins(current.choices.filter((c) => !gone.includes(c.id)).map((c) => ({ id: c.id, ll: c.ll!, color: PIN_COLORS[current!.choices.indexOf(c)], letter: LETTERS[current!.choices.indexOf(c)] })));
    } else if (map && (current?.kind === 'story' || current?.form === 'next')) {
      map.setMarkers(choiceMarkers(current).filter((m) => !gone.includes(m.id)));
    }
    updateHud();
  };
  const useHint = () => {
    if (blocked()) return;
    const text = quiz.useHint();
    if (!text) return;
    sfx.hint();
    hintText.replaceChildren(factText(text));
    hintText.classList.remove('hidden');
    replay(hintText, 'pop-in');
    updateHud();
  };

  let ended = false;
  const endGame = () => {
    if (ended) return;
    ended = true;
    stopCountdown();
    narrator.stop();
    const summary = finishBibleGame(player, quiz, newPlaces);
    app.go('results', { summary, records: quiz.records, prefs }, { replace: true });
  };

  const onKey = (e: KeyboardEvent) => {
    if (document.querySelector('.sheet-backdrop')) return;
    // A number on its own, pressed once: not Ctrl+2 for the browser's second tab, not a held key.
    const n = e.ctrlKey || e.metaKey || e.altKey || e.repeat || !store.settings.numberKeys ? NaN : Number(e.key);
    if (n >= 1 && n <= 4 && !blocked()) {
      const b = choices.querySelectorAll<HTMLButtonElement>('.choice')[n - 1];
      if (b && !b.disabled) void choose(current?.choices.find((c) => c.id === b.dataset.id) ?? null, b);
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
      const begin = async () => {
        try {
          const data = bibleMapIfLoaded() ?? (await loadBibleMap());
          if (destroyed) return;
          map = new BibleMap(data, { interactive: true });
          mapSlot.appendChild(map.el);
          map.showGround();
          map.jumpToFrame(WHOLE, 10);
        } catch {
          if (destroyed) return;
          const failed = loadError(() => {
            failed.replaceWith(loadingEl);
            void begin();
          });
          loadingEl.replaceWith(failed);
          return;
        }
        loadingEl.remove();
        if (!destroyed) void nextQuestion();
      };
      void begin();
    },
    leave() {
      destroyed = true;
      stopTimer();
      stopCountdown();
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('keydown', onKey);
      narrator.stop();
      setTimeout(() => map?.destroy(), 400);
    },
  };
}
