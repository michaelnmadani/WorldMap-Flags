import { ICONS } from '../icons';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { questionPool } from '../../core/entities';
import { store, type Era, type GamePrefs, type Length, type Level, type Mode, type Region, type TimerSetting } from '../../core/store';
import { app, type Screen } from '../app';
import { button, iconButton, segmented, toggle } from '../components';
import { h, onTap } from '../dom';
import { sfx } from '../../audio/sfx';
import { MODES } from './home';

export const CONTINENT_ICON: Partial<Record<Region, string>> = { Europe: '🏰', Africa: '🦁', Asia: '🐼' };

/**
 * Game options. With `continent` this sets up the "One Continent" advanced mode:
 * every country there, and the kind of game is picked here instead of on Home.
 * With `pin` it sets up Pin Drop, which has one kind of question and is played worldwide.
 */
export function setupScreen(params: { mode: Mode; continent?: Region; pin?: boolean }): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }
  const continent = params.continent;
  const modeInfo = MODES.find((m) => m.mode === params.mode) ?? MODES[0];
  const prefs: GamePrefs = { ...player.prefs, mode: params.mode };
  delete prefs.advanced;
  const pin = !!params.pin && !continent;
  if (continent) {
    prefs.advanced = 'continent';
    prefs.region = continent;
  } else if (pin) {
    prefs.advanced = 'pin';
    prefs.region = 'world';
    prefs.mode = 'map';
  }
  // Flag-only modes can't use "history" maps etc. — everything works, the pool adapts.

  let refresh = () => {};
  const section = (title: string, control: HTMLElement) =>
    h('section', { class: 'setup-section' }, h('h2', { class: 'setup-h' }, title), control);

  const level = segmented<Level>(
    [
      // In One Continent every country is in the game, so the level only changes the answers.
      { value: 'easy', label: 'Easy', icon: '🐣', sub: continent ? '3 choices' : 'Famous places' },
      { value: 'medium', label: 'Medium', icon: '🦊', sub: continent ? '4 choices' : 'More places' },
      { value: 'hard', label: 'Hard', icon: '🦅', sub: 'Tricky!' },
    ],
    prefs.level,
    (v) => {
      prefs.level = v;
      refresh();
    },
    { class: 'seg-cards', name: 'Level' },
  );

  const game = segmented<Mode>(
    MODES.map((m) => ({ value: m.mode, label: { map: 'Map', flag: 'Flag', finder: 'Finder', mix: 'Mix' }[m.mode], icon: m.icon })),
    prefs.mode,
    (v) => {
      prefs.mode = v;
      refresh();
    },
    { name: 'Game' },
  );

  // Only the Hard level can turn its maps, and only games that show a map.
  const spin = h(
    'div',
    { class: 'setup-toggle hidden' },
    toggle('Rotate the map', !!prefs.spin, (v) => {
      prefs.spin = v;
      refresh();
    }, 'Every map is turned around. North is not at the top!'),
  );
  const count = h('p', { class: 'setup-note' });

  const era = segmented<Era>(
    [
      { value: 'today', label: 'Today', icon: '🌍' },
      { value: 'history', label: 'Long ago', icon: '🏰' },
      { value: 'both', label: 'Both', icon: '✨' },
    ],
    prefs.era,
    (v) => {
      prefs.era = v;
      refresh();
    },
    { name: 'Countries from' },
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
    (v) => {
      prefs.region = v;
      refresh();
    },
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
    (v) => {
      prefs.length = v;
      refresh();
    },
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
    (v) => {
      prefs.timer = v;
      refresh();
    },
    { name: 'Timer' },
  );

  const more = h(
    'div',
    { class: 'setup-more hidden' },
    section('Countries from…', era),
    continent || pin ? null : section('Where?', region),
    section('How long?', length),
    section('Timer', timer),
  );
  const summary = h('span', { class: 'more-summary' });
  const moreBtn = h(
    'button',
    { class: 'more-btn', type: 'button', 'aria-expanded': 'false' },
    h('span', { class: 'more-text' }, h('span', { class: 'more-title' }, 'More options'), summary),
    h('span', { class: 'more-chevron', 'aria-hidden': 'true', html: ICONS.chevron }),
  );
  onTap(moreBtn, () => {
    sfx.select();
    const open = more.classList.toggle('hidden') === false;
    moreBtn.classList.toggle('open', open);
    moreBtn.setAttribute('aria-expanded', String(open));
  });
  refresh = () => {
    const eraLabel = { today: 'Today', history: 'Long ago', both: 'Today + long ago' }[prefs.era];
    const where = prefs.region === 'world' ? 'World' : prefs.region;
    const len = prefs.length === 'survival' ? 'Survival' : `${prefs.length} questions`;
    const time = prefs.timer ? `${prefs.timer}s timer` : 'No timer';
    summary.textContent = [eraLabel, continent || pin ? '' : where, len, time].filter(Boolean).join(' · ');
    spin.classList.toggle('hidden', pin || !(prefs.level === 'hard' && (prefs.mode === 'map' || prefs.mode === 'mix')));
    if (pin) {
      // The same countries as an everyday game at this level.
      const n = questionPool({ era: prefs.era, level: prefs.level, region: 'world', kinds: ['map'] }).length;
      const what = { today: 'countries', history: 'places from long ago', both: 'countries, old and new' }[prefs.era];
      count.textContent = `${n} ${what} in this game. Distances go to the middle of the country.`;
    }
    if (continent) {
      const kinds: ('map' | 'flag')[] = prefs.mode === 'map' ? ['map'] : prefs.mode === 'mix' ? ['map', 'flag'] : ['flag'];
      const n = questionPool({ era: prefs.era, level: prefs.level, region: continent, kinds, all: true }).length;
      const what = { today: 'countries', history: 'places from long ago', both: 'countries, old and new' }[prefs.era];
      count.textContent = `All ${n} ${what} in ${continent}, even the tiny ones!`;
    }
  };
  refresh();

  const go = button("Let's fly!", () => {
    // One Continent leaves the everyday "Where?" choice alone.
    const keep: GamePrefs = { ...prefs, region: continent || pin ? player.prefs.region : prefs.region, mode: pin ? player.prefs.mode : prefs.mode };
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
      h(
        'h1',
        { class: 'topbar-title' },
        h('span', { 'aria-hidden': 'true' }, pin ? '📍' : continent ? CONTINENT_ICON[continent] ?? '🧭' : modeInfo.icon),
        ` ${pin ? 'Pin Drop' : continent ?? modeInfo.title}`,
      ),
      h('div', { class: 'spacer' }),
    ),
    h(
      'div',
      { class: 'scroll setup' },
      continent || pin ? count : null,
      continent ? section('Which game?', game) : null,
      section('How hard?', level),
      spin,
      moreBtn,
      more,
      h('div', { class: 'setup-go' }, go),
    ),
  );

  return {
    el,
    captions: 'bottom',
    enter() {
      void narrator.say(phrase(pin ? 'pin' : continent ? 'continent' : 'setup'), { caption: '' });
    },
  };
}
