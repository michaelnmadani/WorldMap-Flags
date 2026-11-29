import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { store, type Era, type GamePrefs, type Length, type Level, type Mode, type Region, type TimerSetting } from '../../core/store';
import { app, type Screen } from '../app';
import { button, iconButton, segmented } from '../components';
import { h } from '../dom';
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

  const section = (title: string, control: HTMLElement) =>
    h('section', { class: 'setup-section' }, h('h2', { class: 'setup-h' }, title), control);

  const level = segmented<Level>(
    [
      { value: 'easy', label: 'Easy', icon: '🐣', sub: 'Famous places' },
      { value: 'medium', label: 'Medium', icon: '🦊', sub: 'More places' },
      { value: 'hard', label: 'Hard', icon: '🦅', sub: 'Tricky!' },
    ],
    prefs.level,
    (v) => (prefs.level = v),
    { class: 'seg-cards', name: 'Level' },
  );

  const era = segmented<Era>(
    [
      { value: 'today', label: 'Today', icon: '🌍' },
      { value: 'history', label: 'Long ago', icon: '🏰' },
      { value: 'both', label: 'Both', icon: '✨' },
    ],
    prefs.era,
    (v) => (prefs.era = v),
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
    (v) => (prefs.region = v),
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
    (v) => (prefs.length = v),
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
    (v) => (prefs.timer = v),
    { name: 'Timer' },
  );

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
      iconButton('⬅️', 'Back', () => app.back()),
      h('h1', { class: 'topbar-title' }, h('span', { 'aria-hidden': 'true' }, modeInfo.icon), ` ${modeInfo.title}`),
      h('div', { class: 'spacer' }),
    ),
    h(
      'div',
      { class: 'scroll setup' },
      section('How hard?', level),
      section('Countries from…', era),
      section('Where?', region),
      section('How long?', length),
      section('Timer', timer),
      h('div', { class: 'setup-go' }, go),
    ),
  );

  return {
    el,
    captions: 'bottom',
    enter() {
      void narrator.say(phrase('setup'));
    },
  };
}
