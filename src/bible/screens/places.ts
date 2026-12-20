// Footprints in the Scriptures: every place, and which ones the player has collected.
import { sfx } from '../../audio/sfx';
import type { Screen } from '../../ui/app';
import { h, onTap } from '../../ui/dom';
import { placeCounts } from '../awards';
import { REGIONS, placesFor } from '../places';
import type { TestamentChoice } from '../types';
import { needPlayer, placeSheet, prefsOf, savePrefs, testamentSwitch, topbar } from './common';

export function placesScreen(): Screen {
  const player = needPlayer();
  if (!player) return { el: h('div') };
  let testament: TestamentChoice = prefsOf(player).testament;
  const body = h('div', { class: 'places-list' });
  const countEl = h('div', { class: 'sticker-count' });

  const render = () => {
    const all = placesFor(testament);
    const got = all.filter((p) => player.stats.stamps[p.id]).length;
    const n = placeCounts(player);
    countEl.textContent = `${got} of ${all.length} places collected${testament === 'both' ? '' : ` · ${n.all} in all`}`;
    body.replaceChildren();
    body.append(
      ...REGIONS.flatMap((r) => {
        const here = all.filter((p) => p.region === r.id).sort((a, b) => a.name.localeCompare(b.name));
        if (!here.length) return [];
        const have = here.filter((p) => player.stats.stamps[p.id]).length;
        return [h(
          'section',
          { class: 'places-region' },
          h('h2', null, r.name, h('span', { class: 'places-n' }, ` ${have}/${here.length}`)),
          h('p', { class: 'places-blurb' }, r.blurb),
          h(
            'div',
            { class: 'place-chips' },
            ...here.map((p) => {
              const on = !!player.stats.stamps[p.id];
              const b = h('button', { class: `place-chip ${on ? 'on' : ''}`, type: 'button' }, on ? '✓ ' : '', p.name);
              onTap(b, () => {
                sfx.tap();
                placeSheet(p, testament, { collected: on });
              });
              return b;
            }),
          ),
        )];
      }),
    );
  };
  render();
  const el = h(
    'div',
    null,
    topbar('📍 Places'),
    h(
      'div',
      { class: 'scroll places' },
      testamentSwitch(testament, (t) => {
        testament = t;
        savePrefs(player, { testament: t, region: 'all' });
        render();
      }),
      countEl,
      h('p', { class: 'setup-note' }, 'Answer a question about a place correctly to collect it. Tap any place to read about it.'),
      body,
    ),
  );
  return { el, captions: 'none' };
}
