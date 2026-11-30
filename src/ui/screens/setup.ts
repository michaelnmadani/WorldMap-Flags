import { ICONS } from '../icons';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { store, type Era, type GamePrefs, type Length, type Level, type Mode, type Region, type TimerSetting } from '../../core/store';
import { app, type Screen } from '../app';
import { button, iconButton, segmented } from '../components';
import { h, onTap } from '../dom';
import { sfx } from '../../audio/sfx';
import { MODES } from './home';

export function setupScreen(params: { mode: Mode }): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }
  const modeInfo = MODES.find((m) => m.mode === params.mode) ?? MODES[0];
  const prefs: GamePrefs = { ...player.prefs, mode: params.mode };
  // Flag-only modes can't use "history" maps etc. — everything works, the pool adapts.

  let refresh = () => {};
  const section = (title: string, control: HTMLElement) =>
    h('section', { class: 'setup-section' }, h('h2', { class: 'setup-h' }, title), control);

  const level = segmented<Level>(
    [
      { value: 'easy', label: 'Easy', icon: '🐣', sub: 'Famous places' },
      { value: 'medium', label: 'Medium', icon: '🦊', sub: 'More places' },
      { value: 'hard', label: 'Hard', icon: '🦅', sub: 'Tricky!' },
    ],
    prefs.level,
    (v) => {
      prefs.level = v;
      refresh();
    },
    { class: 'seg-cards', name: 'Level' },
  );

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
    section('Where?', region),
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
    summary.textContent = `${eraLabel} · ${where} · ${len} · ${time}`;
  };
  refresh();

  const go = button("Let's fly!", () => {
    player.prefs = { ...prefs };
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
      h('h1', { class: 'topbar-title' }, h('span', { 'aria-hidden': 'true' }, modeInfo.icon), ` ${modeInfo.title}`),
      h('div', { class: 'spacer' }),
    ),
    h(
      'div',
      { class: 'scroll setup' },
      section('How hard?', level),
      moreBtn,
      more,
      h('div', { class: 'setup-go' }, go),
    ),
  );

  return {
    el,
    captions: 'bottom',
    enter() {
      void narrator.say(phrase('setup'), { caption: '' });
    },
  };
}
