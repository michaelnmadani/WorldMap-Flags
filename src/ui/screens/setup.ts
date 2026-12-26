import { ICONS } from '../icons';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { questionPool } from '../../core/entities';
import { QuizEngine } from '../../core/quiz';
import { CHALLENGE_MODE, store, type Challenge, type Era, type GamePrefs, type Length, type Level, type Mode, type Region, type TimerSetting } from '../../core/store';
import { app, type Screen } from '../app';
import { button, iconButton, segmented, toggle } from '../components';
import { h } from '../dom';
import { ed, grownUp } from '../../core/edition';
import { MODES } from './home';
import { showPass } from './pass';

const CHALLENGE_INFO: Record<Challenge, { icon: string; title: string; say: 'pin' | 'colours' | 'neighbours' }> = {
  pin: { icon: '📍', title: 'Pin Drop', say: 'pin' },
  colours: { icon: '🎨', title: 'Flag Colours', say: 'colours' },
  neighbours: { icon: '🏘️', title: 'Neighbours', say: 'neighbours' },
};

/**
 * Game options, all on one screen. With `challenge` it sets up one of the challenges, which
 * each have one kind of question: Pin Drop is played worldwide; Flag Colours and Neighbours
 * are about today's countries.
 */
export function setupScreen(params: { mode: Mode; challenge?: Challenge }): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }
  const modeInfo = MODES.find((m) => m.mode === params.mode) ?? MODES[0];
  // Without the Explorer Pass, a long-ago choice from before falls back to today's countries.
  const prefs: GamePrefs = { ...player.prefs, mode: params.mode };
  delete prefs.advanced;
  delete prefs.minutes;
  const challenge = params.challenge ?? null;
  const pin = challenge === 'pin';
  const todayOnly = challenge === 'colours' || challenge === 'neighbours';
  if (challenge) {
    prefs.advanced = challenge;
    prefs.mode = CHALLENGE_MODE[challenge];
    delete prefs.spin;
  }
  if (pin) prefs.region = 'world';
  if (todayOnly) prefs.era = 'today';
  // Oceania's countries are islands: only one of them has a neighbour.
  if (challenge === 'neighbours' && prefs.region === 'Oceania') prefs.region = 'world';

  let refresh = () => {};
  const section = (title: string, control: HTMLElement) =>
    h('section', { class: 'setup-section' }, h('h2', { class: 'setup-h' }, title), control);
  const pick = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    refresh();
  };

  const level = segmented<Level>(
    [
      { value: 'easy', label: 'Easy', icon: '🐣', sub: 'Famous places' },
      { value: 'medium', label: 'Medium', icon: '🦊', sub: 'More places' },
      { value: 'hard', label: 'Hard', icon: '🦅', sub: 'Tricky!' },
    ],
    prefs.level,
    pick((v) => (prefs.level = v)),
    { class: 'seg-cards', name: 'Level', onLocked: showPass },
  );

  // Only the Hard level can turn its maps, and only games that show a map.
  const spin = h(
    'div',
    { class: 'setup-toggle hidden' },
    toggle('Rotate the map', !!prefs.spin, pick((v: boolean) => (prefs.spin = v)), 'Every map is turned around. North is not at the top!'),
  );
  // The grown-up edition plays without facts unless they are asked for, so the switch is here too.
  const facts = grownUp()
    ? h('div', { class: 'setup-toggle setup-facts' }, toggle('Show fun facts', store.settings.showFacts, (v) => store.updateSettings({ showFacts: v }), 'A short fact about the country'))
    : null;
  const count = h('p', { class: 'setup-note' });

  const era = segmented<Era>(
    [
      { value: 'today', label: 'Today', icon: '🌍' },
      { value: 'history', label: 'Long ago', icon: '🏰' },
      { value: 'both', label: 'Both', icon: '✨' },
    ],
    prefs.era,
    pick((v) => (prefs.era = v)),
    { name: 'Countries from', onLocked: showPass },
  );

  const region = segmented<Region>(
    [
      { value: 'world', label: 'World', icon: '🌐' },
      { value: 'Africa', label: 'Africa', icon: '🦁' },
      { value: 'Americas', label: 'Americas', icon: '🗽' },
      { value: 'Asia', label: 'Asia', icon: '🐼' },
      { value: 'Europe', label: 'Europe', icon: '🏰' },
      ...(challenge === 'neighbours' ? [] : [{ value: 'Oceania' as Region, label: 'Oceania', icon: '🐨' }]),
    ],
    prefs.region,
    pick((v) => (prefs.region = v)),
    { class: 'seg-wrap', name: 'Region' },
  );

  const length = segmented<Length>(
    [
      { value: 10, label: '10', sub: 'questions' },
      { value: 20, label: '20', sub: 'questions' },
      { value: 30, label: '30', sub: 'questions' },
      { value: 'survival', label: '❤️❤️❤️', sub: 'Survival' },
    ],
    prefs.length,
    pick((v) => (prefs.length = v)),
    { name: 'Game length' },
  );

  const timer = segmented<TimerSetting>(
    [
      { value: 0, label: 'Off', icon: '🐢' },
      { value: 20, label: '20s', icon: '⏳' },
      { value: 12, label: '12s', icon: '⏱️' },
      { value: 7, label: '7s', icon: '⚡' },
    ],
    prefs.timer,
    pick((v) => (prefs.timer = v)),
    { name: 'Timer' },
  );

  refresh = () => {
    spin.classList.toggle('hidden', !!challenge || !(prefs.level === 'hard' && (prefs.mode === 'map' || prefs.mode === 'mix')));
    if (todayOnly) {
      const n = new QuizEngine(prefs, { geo: { point: () => undefined } }).pool.length;
      count.textContent = challenge === 'colours' ? `${n} flags of today's countries in this game.` : `${n} countries with a neighbour in this game. Neighbours share a border on land.`;
    }
    if (pin) {
      // The same countries as an everyday game at this level.
      const n = questionPool({ era: prefs.era, level: prefs.level, region: 'world', kinds: ['map'] }).length;
      const what = ed(
        { today: 'countries', history: 'places from long ago', both: 'countries, old and new,' },
        { today: 'countries', history: 'historical countries', both: 'countries, current and historical,' },
      )[prefs.era];
      count.textContent = `${n} ${what} in this game. Distances go to the middle of the country.`;
    }
  };
  refresh();

  const go = button("Let's fly!", () => {
    // A challenge leaves the everyday game, "Where?" and "Countries from" choices alone.
    const keep: GamePrefs = challenge ? { ...prefs, region: player.prefs.region, mode: player.prefs.mode, era: todayOnly ? player.prefs.era : prefs.era, spin: player.prefs.spin } : { ...prefs };
    delete keep.advanced;
    player.prefs = keep;
    store.save();
    app.go('game', { prefs: { ...prefs } }, { replace: true });
  }, { class: 'btn-primary btn-big btn-go', icon: '🎈', sound: 'pop' });

  const el = h(
    'div',
    null,
    h(
      'header',
      { class: 'topbar' },
      iconButton(ICONS.back, 'Back', () => app.back()),
      h('h1', { class: 'topbar-title' }, h('span', { 'aria-hidden': 'true' }, challenge ? CHALLENGE_INFO[challenge].icon : modeInfo.icon), ` ${challenge ? CHALLENGE_INFO[challenge].title : modeInfo.title}`),
      h('div', { class: 'spacer' }),
    ),
    h(
      'div',
      { class: 'scroll setup' },
      challenge ? count : null,
      section('How hard?', level),
      spin,
      // Ready to go with the choices from last time; the rest can be changed below.
      h('div', { class: 'setup-go' }, go),
      todayOnly ? null : section('Countries from…', era),
      pin ? null : section('Where?', region),
      section('How long?', length),
      section('Timer', timer),
      facts,
    ),
  );

  return {
    el,
    captions: 'bottom',
    enter() {
      void narrator.say(phrase(challenge ? CHALLENGE_INFO[challenge].say : 'setup'), { caption: '' });
    },
  };
}
