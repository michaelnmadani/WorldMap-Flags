// Challenges: extra games for explorers who know the everyday ones well.
import { ICONS } from '../icons';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { challengesOpen } from '../../core/platform';
import { CLOCK_MINUTES, clockPrefs, store, type ClockMinutes, type ClockMode } from '../../core/store';
import { app, type Screen } from '../app';
import { iconButton, segmented, toast } from '../components';
import { formatNumber, h, onTap, replay } from '../dom';

const CLOCK_COLOR: Record<ClockMinutes, string> = { 1: '#f08c00', 3: '#e64980', 5: '#7048e8' };

export function advancedScreen(): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }

  // On the website Challenges are shown, but locked: they come with the app.
  const open = challengesOpen();
  const locked = (tile: HTMLElement) => {
    replay(tile, 'shake');
    sfx.back();
    toast('Challenges are in the Globe Hopper app for iPhone and Android.', 3500);
  };

  // ---------------------------------------------------------------- Beat the Clock
  let clockMode: ClockMode = player.prefs.mode === 'flag' ? 'flag' : 'map';
  const clockTiles = h('div', { class: 'clock-grid' });
  const renderClock = () => {
    clockTiles.replaceChildren();
    for (const minutes of CLOCK_MINUTES) {
      const best = Math.max(
        0,
        ...store.data.scores
          .filter((s) => s.playerId === player.id && s.advanced === 'clock' && s.mode === clockMode && s.minutes === minutes)
          .map((s) => s.score),
      );
      const tile = h(
        'button',
        { class: `mode-tile clock-tile ${open ? '' : 'locked'}`, type: 'button', style: { '--tile': CLOCK_COLOR[minutes] } as Partial<CSSStyleDeclaration> },
        h('span', { class: 'mode-icon', 'aria-hidden': 'true' }, '⏱️'),
        h('span', { class: 'mode-title' }, `${minutes} min`),
        h('span', { class: 'mode-sub' }, !open ? '🔒 In the app' : best > 0 ? `⭐ Best ${formatNumber(best)}` : minutes === 1 ? 'Quick!' : minutes === 3 ? 'Keep going!' : 'Marathon!'),
      );
      onTap(tile, () => {
        if (!open) return locked(tile);
        sfx.pop();
        app.go('game', { prefs: clockPrefs(clockMode, minutes) });
      });
      clockTiles.appendChild(tile);
    }
  };
  const clockGame = segmented<ClockMode>(
    [
      { value: 'map', label: 'Countries', icon: '🌍' },
      { value: 'flag', label: 'Flags', icon: '🚩' },
    ],
    clockMode,
    (v) => {
      clockMode = v;
      renderClock();
    },
    { name: 'Beat the Clock game' },
  );
  renderClock();

  // ---------------------------------------------------------------- Pin Drop
  const pinBest = Math.max(0, ...store.data.scores.filter((s) => s.playerId === player.id && s.advanced === 'pin').map((s) => s.score));
  const pinTile = h(
    'button',
    { class: `mode-tile pin-tile ${open ? '' : 'locked'}`, type: 'button', style: { '--tile': '#12b886' } as Partial<CSSStyleDeclaration> },
    h('span', { class: 'mode-icon', 'aria-hidden': 'true' }, '📍'),
    h(
      'span',
      { class: 'pin-tile-text' },
      h('span', { class: 'mode-title' }, 'Play Pin Drop'),
      h('span', { class: 'mode-sub' }, !open ? '🔒 In the app' : pinBest > 0 ? `⭐ Best ${formatNumber(pinBest)}` : 'Which country is it?'),
    ),
  );
  onTap(pinTile, () => {
    if (!open) return locked(pinTile);
    sfx.pop();
    app.go('setup', { mode: player.prefs.mode, pin: true });
  });

  const el = h(
    'div',
    null,
    h(
      'header',
      { class: 'topbar' },
      iconButton(ICONS.back, 'Back', () => app.back()),
      h('h1', { class: 'topbar-title' }, h('span', { 'aria-hidden': 'true' }, '🎯'), ' Challenges'),
      h('div', { class: 'spacer' }),
    ),
    h(
      'div',
      { class: 'scroll advanced' },
      open
        ? null
        : h(
            'section',
            { class: 'card advanced-card app-only' },
            h('span', { class: 'advanced-tip-icon', 'aria-hidden': 'true' }, '📱'),
            h(
              'div',
              null,
              h('h2', { class: 'advanced-h' }, 'In the app'),
              h('p', { class: 'advanced-p' }, 'Challenges come with the Globe Hopper app for iPhone and Android. Every everyday game here on the website is free.'),
            ),
          ),
      h(
        'section',
        { class: 'card advanced-card clock-card' },
        h('h2', { class: 'advanced-h' }, h('span', { 'aria-hidden': 'true' }, '⏱️'), ' Beat the Clock'),
        h('p', { class: 'advanced-p' }, 'Hard level, no fun facts, no stopping. How many can you get right before time runs out?'),
        clockGame,
        clockTiles,
      ),
      h(
        'section',
        { class: 'card advanced-card' },
        h('h2', { class: 'advanced-h' }, h('span', { 'aria-hidden': 'true' }, '📍'), ' Pin Drop'),
        h('p', { class: 'advanced-p' }, 'Poppy drops a pin somewhere in the world and tells you how far away the mystery country is.'),
        pinTile,
      ),
      h(
        'section',
        { class: 'card advanced-card advanced-tip' },
        h('span', { class: 'advanced-tip-icon', 'aria-hidden': 'true' }, '🔄'),
        h(
          'div',
          null,
          h('h2', { class: 'advanced-h' }, 'Rotate the map'),
          h('p', { class: 'advanced-p' }, 'Pick the Hard level in any map game, then switch on "Rotate the map". North is not at the top any more!'),
        ),
      ),
    ),
  );

  return {
    el,
    captions: 'bottom',
    enter() {
      void narrator.say(phrase('advanced'), { caption: '' });
    },
  };
}
