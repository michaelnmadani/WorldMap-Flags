// Footprints in the Scriptures: the awards.
import { sfx } from '../../audio/sfx';
import { medalOf } from '../../core/achievements';
import type { Screen } from '../../ui/app';
import { awardIcon } from '../../ui/art';
import { habitRow, toast } from '../../ui/components';
import { h, onTap } from '../../ui/dom';
import { AWARDS } from '../awards';
import { needPlayer, topbar } from './common';

export function awardsScreen(): Screen {
  const player = needPlayer();
  if (!player) return { el: h('div') };
  const got = AWARDS.filter((a) => player.stickers[a.id]).length;
  const grid = h('div', { class: 'sticker-grid' });
  for (const a of AWARDS) {
    const when = player.stickers[a.id];
    const tile = h(
      'button',
      { class: `sticker ${when ? 'earned' : 'locked'} medal-${medalOf(a.id)}`, type: 'button' },
      h('span', { class: 'sticker-emoji', 'aria-hidden': 'true' }, awardIcon(a.emoji)),
      h('span', { class: 'sticker-name' }, a.name),
      h('span', { class: 'sticker-desc' }, a.desc),
    );
    onTap(tile, () => {
      sfx.tap();
      toast(when ? `${a.name}: earned ${new Date(when).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : `${a.desc} to earn this award.`);
    });
    grid.appendChild(tile);
  }
  const el = h('div', null, topbar('⭐ Awards'), h('div', { class: 'scroll stickers' }, habitRow(player.stats), h('div', { class: 'sticker-count' }, `${got} of ${AWARDS.length} awards earned`), grid));
  return { el, captions: 'none' };
}
