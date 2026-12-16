import { ICONS } from '../icons';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { questionPool } from '../../core/entities';
import { store, type Era, type GamePrefs, type Length, type Level, type Mode, type Region, type TimerSetting } from '../../core/store';
import { app, type Screen } from '../app';
import { button, iconButton, segmented, toggle } from '../components';
import { h } from '../dom';
import { MODES } from './home';
import { eraLocked, freePrefs, levelLocked } from '../../core/pass';
import { showPass } from './pass';

/**
 * Game options, all on one screen. With `pin` it sets up Pin Drop, which has one kind of
 * question and is played worldwide.
 */
export function setupScreen(params: { mode: Mode; pin?: boolean }): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }
  const modeInfo = MODES.find((m) => m.mode === params.mode) ?? MODES[0];
  // Without the Explorer Pass, a Hard or long-ago choice from before falls back to what is free.
  const prefs: GamePrefs = freePrefs({ ...player.prefs, mode: params.mode });
  delete prefs.advanced;
  delete prefs.minutes;
  const pin = !!params.pin;
  if (pin) {
    prefs.advanced = 'pin';
    prefs.region = 'world';
    prefs.mode = 'map';
  }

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
      { value: 'hard', label: 'Hard', icon: '🦅', sub: 'Tricky!', locked: levelLocked('hard') },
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
  const count = h('p', { class: 'setup-note' });

  const era = segmented<Era>(
    [
      { value: 'today', label: 'Today', icon: '🌍' },
      { value: 'history', label: 'Long ago', icon: '🏰', locked: eraLocked('history') },
      { value: 'both', label: 'Both', icon: '✨', locked: eraLocked('both') },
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
      { value: 'Oceania', label: 'Oceania', icon: '🐨' },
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
    spin.classList.toggle('hidden', pin || !(prefs.level === 'hard' && (prefs.mode === 'map' || prefs.mode === 'mix')));
    if (pin) {
      // The same countries as an everyday game at this level.
      const n = questionPool({ era: prefs.era, level: prefs.level, region: 'world', kinds: ['map'] }).length;
      const what = { today: 'countries', history: 'places from long ago', both: 'countries, old and new' }[prefs.era];
      count.textContent = `${n} ${what} in this game. Distances go to the middle of the country.`;
    }
  };
  refresh();

  const go = button("Let's fly!", () => {
    // Pin Drop leaves the everyday game and "Where?" choices alone.
    const keep: GamePrefs = { ...prefs, region: pin ? player.prefs.region : prefs.region, mode: pin ? player.prefs.mode : prefs.mode };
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
      h('h1', { class: 'topbar-title' }, h('span', { 'aria-hidden': 'true' }, pin ? '📍' : modeInfo.icon), ` ${pin ? 'Pin Drop' : modeInfo.title}`),
      h('div', { class: 'spacer' }),
    ),
    h(
      'div',
      { class: 'scroll setup' },
      pin ? count : null,
      section('How hard?', level),
      spin,
      // Ready to go with the choices from last time; the rest can be changed below.
      h('div', { class: 'setup-go' }, go),
      section('Countries from…', era),
      pin ? null : section('Where?', region),
      section('How long?', length),
      section('Timer', timer),
    ),
  );

  return {
    el,
    captions: 'bottom',
    enter() {
      void narrator.say(phrase(pin ? 'pin' : 'setup'), { caption: '' });
    },
  };
}
