import { ICONS } from '../icons';
import { entityLines, phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { HISTORY, MODERN, type Entity } from '../../core/entities';
import { store } from '../../core/store';
import type { Continent } from '../../data/types';
import { app, type Screen } from '../app';
import { entityInfo } from '../cards';
import { flagImg, iconButton, segmented, sheet } from '../components';
import { h, onTap } from '../dom';
import { ed } from '../../core/edition';

const ORDER: Continent[] = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'];

export function passportScreen(): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }
  let era: 'today' | 'history' = 'today';
  const body = h('div', { class: 'passport-body' });
  const total = h('div', { class: 'passport-total' });

  const open = (e: Entity) => {
    sfx.tap();
    const info = entityInfo(e, { stamped: !!player.stats.stamps[e.code], globe: true });
    sheet(info.el, { label: e.name, onClose: () => info.destroy() });
    void narrator.say([entityLines(e).intro]);
  };

  const render = () => {
    const list = era === 'today' ? MODERN : HISTORY;
    const have = list.filter((e) => player.stats.stamps[e.code]).length;
    total.replaceChildren(
      h('div', { class: 'passport-count' }, `${have}`, h('span', null, ` / ${list.length}`)),
      h('div', { class: 'progress-track big' }, h('div', { class: 'progress-fill', style: { width: `${(have / Math.max(1, list.length)) * 100}%` } })),
      h('div', { class: 'passport-help' }, 'Get a country right in any game to earn its stamp. Tap a flag to learn about it!'),
    );
    body.replaceChildren();
    for (const c of ORDER) {
      const items = list.filter((e) => e.continent === c).sort((a, b) => a.name.localeCompare(b.name));
      if (!items.length) continue;
      const got = items.filter((e) => player.stats.stamps[e.code]).length;
      const grid = h('div', { class: 'stamp-grid' });
      for (const e of items) {
        const stamped = !!player.stats.stamps[e.code];
        const tile = h(
          'button',
          { class: `stamp-tile ${stamped ? 'stamped' : ''}`, type: 'button', 'aria-label': `${e.name}${stamped ? ed(', stamped', ', answered correctly') : ''}` },
          e.flag ? flagImg(e.flag, '', 'stamp-flag') : h('span', { class: 'stamp-flag fb-noflag' }, '🏰'),
          h('span', { class: 'stamp-name' }, e.name),
          stamped ? h('span', { class: 'stamp-mark', 'aria-hidden': 'true' }, '✓') : null,
        );
        // Hundreds of flags in the Long ago list: load them as they scroll into view.
        tile.querySelector('img')?.setAttribute('loading', 'lazy');
        onTap(tile, () => open(e));
        grid.appendChild(tile);
      }
      body.appendChild(
        h('section', { class: 'passport-section' }, h('h2', null, `${c}`, h('span', { class: 'passport-sub' }, ` ${got}/${items.length}`)), grid),
      );
    }
  };
  render();

  const el = h(
    'div',
    null,
    h('header', { class: 'topbar' }, iconButton(ICONS.back, 'Back', () => app.back()), h('h1', { class: 'topbar-title' }, ed(`🛂 ${player.name}'s Passport`, 'Progress')), h('div', { class: 'spacer' })),
    h(
      'div',
      { class: 'scroll passport' },
      segmented<'today' | 'history'>(
        [
          { value: 'today', label: 'Today', icon: '🌍' },
          { value: 'history', label: 'Long ago', icon: '🏰' },
        ],
        era,
        (v) => {
          era = v;
          render();
        },
        { name: 'Countries from' },
      ),
      total,
      body,
    ),
  );
  return {
    el,
    captions: 'bottom',
    enter() {
      void narrator.say(phrase('passport'));
    },
  };
}
