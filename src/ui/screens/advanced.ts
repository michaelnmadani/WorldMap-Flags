// Advanced modes: extra challenges for explorers who know the everyday games well.
import { ICONS } from '../icons';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { MODERN, inRegion } from '../../core/entities';
import { CONTINENT_GAMES, store, type Region } from '../../core/store';
import { app, type Screen } from '../app';
import { iconButton } from '../components';
import { formatNumber, h, onTap } from '../dom';
import { CONTINENT_ICON } from './setup';

const CONTINENT_COLOR: Partial<Record<Region, string>> = { Europe: '#4c6ef5', Africa: '#f08c00', Asia: '#e64980' };

export function advancedScreen(): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }

  const continents = h('div', { class: 'continent-grid' });
  for (const c of CONTINENT_GAMES) {
    const countries = MODERN.filter((e) => inRegion(e, c)).length;
    const best = Math.max(
      0,
      ...store.data.scores.filter((s) => s.playerId === player.id && s.advanced === 'continent' && s.region === c).map((s) => s.score),
    );
    const tile = h(
      'button',
      { class: 'mode-tile continent-tile', type: 'button', style: { '--tile': CONTINENT_COLOR[c] ?? '#33c6b8' } as Partial<CSSStyleDeclaration> },
      h('span', { class: 'mode-icon', 'aria-hidden': 'true' }, CONTINENT_ICON[c] ?? '🧭'),
      h('span', { class: 'mode-title' }, c),
      h('span', { class: 'mode-sub' }, best > 0 ? `⭐ Best ${formatNumber(best)}` : `${countries} countries`),
    );
    onTap(tile, () => {
      sfx.pop();
      // Start from the kind of game played last; it can be changed on the next screen.
      app.go('setup', { mode: player.prefs.mode, continent: c });
    });
    continents.appendChild(tile);
  }

  const pinBest = Math.max(0, ...store.data.scores.filter((s) => s.playerId === player.id && s.advanced === 'pin').map((s) => s.score));
  const pinTile = h(
    'button',
    { class: 'mode-tile pin-tile', type: 'button', style: { '--tile': '#12b886' } as Partial<CSSStyleDeclaration> },
    h('span', { class: 'mode-icon', 'aria-hidden': 'true' }, '📍'),
    h(
      'span',
      { class: 'pin-tile-text' },
      h('span', { class: 'mode-title' }, 'Play Pin Drop'),
      h('span', { class: 'mode-sub' }, pinBest > 0 ? `⭐ Best ${formatNumber(pinBest)}` : 'Which country is it?'),
    ),
  );
  onTap(pinTile, () => {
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
      h('h1', { class: 'topbar-title' }, h('span', { 'aria-hidden': 'true' }, '🎓'), ' Advanced modes'),
      h('div', { class: 'spacer' }),
    ),
    h(
      'div',
      { class: 'scroll advanced' },
      h(
        'section',
        { class: 'card advanced-card' },
        h('h2', { class: 'advanced-h' }, h('span', { 'aria-hidden': 'true' }, '🧭'), ' One Continent'),
        h('p', { class: 'advanced-p' }, 'Every country on one continent, even the tiny ones. Where shall we go?'),
        continents,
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
