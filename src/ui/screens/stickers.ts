import { ICONS } from '../icons';
import { phrase } from '../../audio/lines';
import { narrator } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { medalOf, STICKERS } from '../../core/achievements';
import { store } from '../../core/store';
import { app, type Screen } from '../app';
import { habitRow, iconButton, toast } from '../components';
import { h, onTap } from '../dom';
import { awardIcon } from '../art';
import { ed } from '../../core/edition';

export function stickersScreen(): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }
  const got = STICKERS.filter((s) => player.stickers[s.id]).length;
  const grid = h('div', { class: 'sticker-grid' });
  for (const s of STICKERS) {
    const when = player.stickers[s.id];
    const tile = h(
      'button',
      { class: `sticker ${when ? 'earned' : 'locked'} medal-${medalOf(s.id)}`, type: 'button', style: { '--st': s.color } as Partial<CSSStyleDeclaration> },
      h('span', { class: 'sticker-emoji', 'aria-hidden': 'true' }, awardIcon(s.emoji)),
      h('span', { class: 'sticker-name' }, s.name),
      h('span', { class: 'sticker-desc' }, s.desc),
    );
    onTap(tile, () => {
      if (when) {
        sfx.sticker();
        tile.classList.remove('wiggle');
        void tile.offsetWidth;
        tile.classList.add('wiggle');
        toast(`${awardIcon(s.emoji)} ${s.name}: earned ${new Date(when).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`);
      } else {
        sfx.tap();
        toast(`🔒 ${s.desc} to earn this sticker!`);
      }
    });
    grid.appendChild(tile);
  }
  const el = h(
    'div',
    null,
    h('header', { class: 'topbar' }, iconButton(ICONS.back, 'Back', () => app.back()), h('h1', { class: 'topbar-title' }, '⭐ Sticker Book'), h('div', { class: 'spacer' })),
    h(
      'div',
      { class: 'scroll stickers' },
      habitRow(player.stats),
      h('div', { class: 'sticker-count' }, `${got} of ${STICKERS.length} ${ed('stickers collected', 'awards earned')}`),
      grid,
    ),
  );
  return {
    el,
    captions: 'bottom',
    enter() {
      void narrator.say(phrase('stickers'));
    },
  };
}
