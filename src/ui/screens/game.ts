import { ICONS } from '../icons';
import { entityLines, factLine, phrase, type Say } from '../../audio/lines';
import { nextFact } from '../../core/facts';
import { music } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { narrator } from '../../audio/voice';
import { withThe, type Entity } from '../../core/entities';
import { finishGame, recordAnswer } from '../../core/progress';
import { QuizEngine, type Question } from '../../core/quiz';
import { store, type GamePrefs } from '../../core/store';
import { app, type Screen } from '../app';
import { button, confirmSheet, flagImg, iconButton } from '../components';
import { append, formatNumber, h, onTap, replay, wait } from '../dom';
import { centerOf, confetti, floatText, shake } from '../effects';
import { Globe } from '../globe';
import { Mascot } from '../mascot';
import { loadWorld, pointOf, shapeOf, worldIfLoaded, type WorldData } from '../world';

const CHOICE_COLORS = ['c0', 'c1', 'c2', 'c3'];

export function gameScreen(params: { prefs: GamePrefs }): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }
  const prefs = params.prefs;
  let world: WorldData | null = worldIfLoaded();
  const engine = new QuizEngine(prefs, {
    geo: { point: (e) => pointOf(world, e) },
    stats: player.stats.perEntity,
    lifelines: store.settings.lifelines,
  });
  const timeLimit = prefs.timer * 1000;
  let newStamps = 0;
  let locked = true;
  let destroyed = false;
  let globe: Globe | null = null;
  let mini: Globe | null = null;
  let current: Question | null = null;
  let readyAt = 0;
  let pausedAt = 0;
  let pausedTotal = 0;
  let timerRaf = 0;
  let lastTick = -1;
  let autoTimer = 0;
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
  const timerBar = h('div', { class: `timer-bar ${timeLimit ? '' : 'hidden'}` }, timerFill);
  const timerNum = h('div', { class: `timer-num ${timeLimit ? '' : 'hidden'}` });

  const globeSlot = h('div', { class: 'globe-slot' });
  const flagImgEl = flagImg('', 'Mystery flag', 'flag-big');
  const flagCard = h('div', { class: 'flag-card' }, flagImgEl, h('div', { class: 'flag-shine' }));
  const flagStage = h('div', { class: 'flag-stage hidden' }, flagCard);
  const finderName = h('div', { class: 'finder-name' });
  const finderAka = h('div', { class: 'finder-aka' });
  const finderStage = h('div', { class: 'finder-stage hidden' }, h('div', { class: 'finder-label' }, 'Find the flag of'), finderName, finderAka);
  const loadingEl = h('div', { class: 'loading' }, h('div', { class: 'spinner' }), 'Loading the map…');
  const miniSlot = h('div', { class: 'mini-globe hidden', 'aria-hidden': 'true' });
  const stage = h('div', { class: 'game-stage' }, globeSlot, flagStage, finderStage, loadingEl, miniSlot);

  const promptText = h('span', { class: 'prompt-text' });
  const hintText = h('div', { class: 'hint-text hidden' });
  const replayBtn = iconButton(ICONS.speaker, 'Hear the question again', () => speakPrompt(true), 'replay-btn');
  const prompt = h('div', { class: 'game-prompt' }, h('div', { class: 'game-mascot' }, mascot.el), promptText, replayBtn);

  const fiftyBtn = button('50:50', () => useFifty(), { class: 'lifeline', icon: '✂️', sound: 'none' });
  const hintBtn = button('Hint', () => useHint(), { class: 'lifeline', icon: '💡', sound: 'none' });
  const lifelines = h('div', { class: `lifelines ${store.settings.lifelines ? '' : 'hidden'}` }, fiftyBtn, hintBtn);

  const choices = h('div', { class: 'choices' });
  const feedback = h('div', { class: 'feedback', role: 'dialog', 'aria-live': 'assertive' });

  const quit = iconButton(ICONS.close, 'Quit game', () => {
    const wasLocked = locked;
    locked = true;
    pauseTimer();
    confirmSheet('Leave this game?', 'Your score for this game won\'t be saved.', 'Leave', () => {
      app.go('home', {}, { replace: true });
    });
    // If they cancel, resume.
    const observer = new MutationObserver(() => {
      if (document.querySelector('.sheet-backdrop')) return;
      observer.disconnect();
      if (destroyed) return;
      locked = wasLocked;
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
    h('div', { class: 'game-status' }, streakEl, h('div', { class: 'spacer' }), timerNum, livesEl),
    timerBar,
    stage,
    prompt,
    hintText,
    lifelines,
    choices,
    feedback,
  );

  // ---------------------------------------------------------------- helpers
  const updateHud = () => {
    const shown = engine.survival ? `${engine.correct} right` : `${Math.min(engine.asked, engine.total)} / ${engine.total}`;
    progressText.textContent = shown;
    progressFill.style.width = engine.survival ? `${Math.min(100, (engine.correct % 10) * 10)}%` : `${(engine.records.length / engine.total) * 100}%`;
    if (engine.survival) {
      livesEl.replaceChildren(
        ...Array.from({ length: 3 }, (_, i) => h('span', { class: `heart ${i < engine.lives ? '' : 'lost'}` }, i < engine.lives ? '❤️' : '🤍')),
      );
    }
    if (engine.streak >= 2) {
      streakEl.textContent = `🔥 ${engine.streak} in a row`;
      streakEl.classList.add('on');
    } else {
      streakEl.textContent = '';
      streakEl.classList.remove('on');
    }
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
      if (destroyed || locked || pausedAt) return;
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

  const questionPhrase = (q: Question): Say => {
    if (q.kind === 'finder') return entityLines(q.answer).find;
    if (q.kind === 'map') return phrase(q.answer.historical ? 'qMapOld' : 'qMap');
    return phrase(q.answer.historical ? 'qFlagOld' : 'qFlag');
  };

  const promptLabel = (q: Question): string => {
    if (q.kind === 'finder') return `Tap the flag of ${withThe(q.answer.name)}!`;
    if (q.kind === 'map') return q.answer.historical ? 'Which old country is glowing?' : 'Which country is glowing?';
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
  const showStage = (kind: 'map' | 'flag' | 'finder') => {
    globeSlot.classList.toggle('hidden', kind !== 'map');
    flagStage.classList.toggle('hidden', kind !== 'flag');
    finderStage.classList.toggle('hidden', kind !== 'finder');
    if (kind !== 'map') miniSlot.classList.add('hidden');
  };

  const renderChoices = (q: Question) => {
    choices.replaceChildren();
    choices.className = `choices n${q.choices.length} ${q.kind === 'finder' ? 'flags' : 'names'}`;
    q.choices.forEach((c, i) => {
      let b: HTMLButtonElement;
      if (q.kind === 'finder') {
        b = h('button', { class: `choice flag-choice ${CHOICE_COLORS[i]}`, type: 'button', 'aria-label': `Flag option ${i + 1}` }, flagImg(c.flag!, `Flag option ${i + 1}`)) as HTMLButtonElement;
      } else {
        const long = c.name.length > 16 ? 'long' : '';
        b = h(
          'button',
          { class: `choice ${CHOICE_COLORS[i]} ${long}`, type: 'button' },
          h('span', { class: 'choice-key', 'aria-hidden': 'true' }, String(i + 1)),
          h('span', { class: 'choice-name' }, c.name),
          c.historical && c.years ? h('span', { class: 'choice-sub' }, c.years) : null,
        ) as HTMLButtonElement;
      }
      b.dataset.code = c.code;
      b.disabled = true;
      b.style.animationDelay = `${i * 70}ms`;
      onTap(b, () => void choose(c, b));
      choices.appendChild(b);
    });
  };

  const nextQuestion = async () => {
    window.clearTimeout(autoTimer);
    narrator.stop();
    feedback.classList.remove('show');
    hintText.classList.add('hidden');
    hintText.textContent = '';
    const q = engine.next();
    if (!q) return endGame();
    current = q;
    lastPrompt = null;
    locked = true;
    readyAt = 0;
    pausedTotal = 0;
    pausedAt = 0;
    lastTick = -1;
    updateHud();
    promptText.textContent = promptLabel(q);
    renderChoices(q);
    timerFill.style.transform = 'scaleX(1)';
    timerBar.classList.remove('warn', 'danger');
    timerNum.textContent = timeLimit ? String(prefs.timer) : '';
    mascot.setMood('think');

    // Pre-pick and preload what Poppy might say.
    const lines = entityLines(q.answer);
    pendingPraise = streakPhrase(engine.streak + 1) ?? phrase('correct');
    pendingOops = phrase('wrong');
    const fact = nextFact(q.answer);
    pendingFact = factLine(q.answer, fact.index, fact.text);
    narrator.preload([pendingPraise, pendingOops, lines.correct, lines.answer, pendingFact]);

    const voice: Say[] = [];
    if (q.number === 1) voice.push(engine.survival ? phrase('survival') : phrase('go'));
    else if (!engine.survival && q.number === engine.total) voice.push(phrase('lastQuestion'));
    else if (!engine.survival && engine.total >= 20 && q.number === engine.total / 2 + 1) voice.push(phrase('halfway'));
    if (q.number === 1 || q.kind === 'finder') {
      lastPrompt = questionPhrase(q);
      voice.push(lastPrompt);
    }
    if (voice.length) void narrator.say(voice);

    if (q.kind === 'map') {
      showStage('map');
      const { shape, meta } = world ? shapeOf(world, q.answer) : { shape: null, meta: null };
      if (globe && meta) {
        globe.setHighlight(shape, meta, { color: '#ff3b6b' });
        const zoom = Globe.zoomFor(meta.r, prefs.level === 'hard' ? 'wide' : 'normal');
        // When zoomed in close, a little locator globe shows where on Earth we are.
        if (mini) {
          mini.setHighlight(null, meta, { color: '#ff3b6b' });
          mini.jumpTo(meta.p, 1);
          miniSlot.classList.toggle('hidden', zoom < 1.3);
        }
        sfx.whoosh();
        await Promise.race([globe.flyTo(meta.p, zoom, 1300), wait(1600)]);
      }
    } else if (q.kind === 'flag') {
      showStage('flag');
      flagImgEl.src = q.answer.flag!;
      replay(flagCard, 'flip-in');
      await wait(450);
    } else {
      showStage('finder');
      finderName.textContent = q.answer.name;
      finderAka.textContent = q.answer.historical ? q.answer.years ?? '' : q.answer.aka ?? '';
      replay(finderStage, 'pop-in');
      await wait(300);
    }
    if (destroyed || current !== q) return;
    choices.querySelectorAll<HTMLButtonElement>('.choice').forEach((b) => (b.disabled = false));
    locked = false;
    readyAt = performance.now();
    updateHud();
    runTimer();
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
    if (locked || !current) return;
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
    const s = store.settings;
    if (s.showFacts && s.readFacts && pendingFact) say.push(pendingFact);
    const headline = res.correct ? say[0].caption : res.timedOut ? "Time's up!" : say[0].caption;
    void narrator.say(say, { caption: '' });
    await wait(res.correct ? 650 : 900);
    if (destroyed) return;
    showFeedback(q, res.correct, res.timedOut, res.points, headline, choice, stamped);
  };

  const showFeedback = (
    q: Question,
    correct: boolean,
    timedOut: boolean,
    points: number,
    headline: string,
    picked: Entity | null,
    isNewStamp: boolean,
  ) => {
    const a = q.answer;
    const last = engine.isOver;
    const next = button(last ? 'See results' : 'Next', () => {
      if (last) void endGame();
      else void nextQuestion();
    }, { class: 'btn-primary btn-next', icon: last ? '🏁' : '➡️', sound: 'tap' });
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
        h('span', { class: 'fb-title' }, correct ? headline : timedOut ? "Time's up!" : headline),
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
      store.settings.showFacts ? h('div', { class: 'fb-fact' }, h('span', { 'aria-hidden': 'true' }, '💡 '), pendingFact?.caption ?? a.fact) : null,
      next,
    ]);
    requestAnimationFrame(() => feedback.classList.add('show'));
    if (isNewStamp) setTimeout(() => sfx.stamp(), 350);
    const auto = store.settings.autoNext;
    if (auto > 0) {
      next.classList.add('auto');
      next.style.setProperty('--auto', `${auto}s`);
      autoTimer = window.setTimeout(() => {
        if (destroyed || !feedback.classList.contains('show')) return;
        if (last) void endGame();
        else void nextQuestion();
      }, auto * 1000 + 600);
    }
  };

  let ended = false;
  const endGame = async () => {
    if (ended) return;
    ended = true;
    window.clearTimeout(autoTimer);
    narrator.stop();
    const summary = finishGame(player, engine, newStamps);
    app.go('results', { summary, records: engine.records, prefs }, { replace: true });
  };

  const useFifty = () => {
    if (locked) return;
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
    if (locked) return;
    const text = engine.useHint();
    if (!text) return;
    sfx.hint();
    hintText.textContent = `💡 ${text}`;
    hintText.classList.remove('hidden');
    replay(hintText, 'pop-in');
    void narrator.say(phrase('hint'), { caption: text });
    updateHud();
  };

  const onKey = (e: KeyboardEvent) => {
    if (document.querySelector('.sheet-backdrop')) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 4 && !locked) {
      const b = choices.querySelectorAll<HTMLButtonElement>('.choice')[n - 1];
      if (b && !b.disabled) {
        const c = current?.choices.find((x) => x.code === b.dataset.code) ?? null;
        void choose(c, b);
      }
    } else if ((e.key === 'Enter' || e.key === ' ') && feedback.classList.contains('show')) {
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
      void (async () => {
        try {
          world = await loadWorld();
        } catch {
          world = null;
        }
        if (destroyed) return;
        loadingEl.remove();
        if (world) {
          globe = new Globe(world, { palette: 'quiz', interactive: true });
          globe.jumpTo([0, 20], 1);
          globeSlot.appendChild(globe.el);
          mini = new Globe(world, { palette: 'explore', interactive: false, mini: true });
          miniSlot.appendChild(mini.el);
        }
        void nextQuestion();
      })();
    },
    leave() {
      destroyed = true;
      stopTimer();
      window.clearTimeout(autoTimer);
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
