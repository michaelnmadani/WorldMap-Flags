// Challenges: extra games for explorers who know the everyday ones well.
import { ICONS } from '../icons';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { freeClockLeft, hasPass } from '../../core/pass';
import { showPass } from './pass';
import { CLOCK_MINUTES, clockPrefs, store, type Challenge, type ClockMinutes, type ClockMode } from '../../core/store';
import { app, type Screen } from '../app';
import { button, iconButton, segmented } from '../components';
import { formatNumber, h, onTap, replay } from '../dom';

const CLOCK_COLOR: Record<ClockMinutes, string> = { 1: '#e67700', 3: '#e64980', 5: '#7048e8' };

export function advancedScreen(): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }

  // Without the Explorer Pass: one free Beat the Clock round a day; the other challenges are in the pass.
  const pass = hasPass();
  const locked = (tile: HTMLElement) => {
    replay(tile, 'shake');
    sfx.back();
    showPass();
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
      const open = freeClockLeft(player);
      const sub = !open
        ? '🔒 Free again tomorrow'
        : !pass
          ? '🎁 Free round today'
          : best > 0
            ? `⭐ Best ${formatNumber(best)}`
            : minutes === 1
              ? 'Quick!'
              : minutes === 3
                ? 'Keep going!'
                : 'Marathon!';
      const tile = h(
        'button',
        { class: `mode-tile clock-tile ${open ? '' : 'locked'}`, type: 'button', style: { '--tile': CLOCK_COLOR[minutes] } as Partial<CSSStyleDeclaration> },
        h('span', { class: 'mode-icon', 'aria-hidden': 'true' }, '⏱️'),
        h('span', { class: 'mode-title' }, `${minutes} min`),
        h('span', { class: 'mode-sub' }, sub),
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

  // ---------------------------------------------------------------- Pin Drop, Flag Colours, Neighbours
  const challengeCard = (c: Challenge, color: string, icon: string, title: string, about: string, invite: string) => {
    const best = Math.max(0, ...store.data.scores.filter((s) => s.playerId === player.id && s.advanced === c).map((s) => s.score));
    const tile = h(
      'button',
      { class: `mode-tile pin-tile ${c}-tile ${pass ? '' : 'locked'}`, type: 'button', style: { '--tile': color } as Partial<CSSStyleDeclaration> },
      h('span', { class: 'mode-icon', 'aria-hidden': 'true' }, icon),
      h(
        'span',
        { class: 'pin-tile-text' },
        h('span', { class: 'mode-title' }, `Play ${title}`),
        h('span', { class: 'mode-sub' }, !pass ? '🔒 Explorer Pass' : best > 0 ? `⭐ Best ${formatNumber(best)}` : invite),
      ),
    );
    onTap(tile, () => {
      if (!pass) return locked(tile);
      sfx.pop();
      app.go('setup', { mode: player.prefs.mode, challenge: c });
    });
    return h('section', { class: 'card advanced-card' }, h('h2', { class: 'advanced-h' }, h('span', { 'aria-hidden': 'true' }, icon), ` ${title}`), h('p', { class: 'advanced-p' }, about), tile);
  };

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
      pass
        ? null
        : h(
            'section',
            { class: 'card advanced-card advanced-tip pass-card' },
            h('span', { class: 'advanced-tip-icon', 'aria-hidden': 'true' }, '⭐'),
            h(
              'div',
              null,
              h('h2', { class: 'advanced-h' }, 'Explorer Pass'),
              h('p', { class: 'advanced-p' }, 'Play Beat the Clock free once a day. The Explorer Pass opens every round, Pin Drop, Flag Colours, Neighbours and countries from long ago.'),
              button('See the Explorer Pass', showPass, { class: 'btn-primary btn-small', sound: 'select' }),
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
      challengeCard('pin', '#0ca678', '📍', 'Pin Drop', 'Poppy drops a pin somewhere in the world and tells you how far away the mystery country is.', 'Which country is it?'),
      challengeCard('colours', '#d6336c', '🎨', 'Flag Colours', 'No flag, only its colours! See how much of each colour a flag has, then work out whose flag it is.', 'Whose flag is it?'),
      challengeCard('neighbours', '#7048e8', '🏘️', 'Neighbours', 'Poppy lights up a country. Which of the choices is right next door, sharing a border?', 'Who lives next door?'),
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
