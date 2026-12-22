// Footprints in the Scriptures: the list of journeys.
import { sfx } from '../../audio/sfx';
import { app, type Screen } from '../../ui/app';
import { h, onTap } from '../../ui/dom';
import { picture } from '../../ui/picture';
import { GROUP_NAME, GROUP_ORDER, GROUP_TESTAMENT, journeysFor } from '../journeys';
import type { TestamentChoice } from '../types';
import { needPlayer, prefsOf, savePrefs, testamentSwitch, topbar } from './common';

export function journeysScreen(): Screen {
  const player = needPlayer();
  if (!player) return { el: h('div') };
  let testament: TestamentChoice = prefsOf(player).testament;
  const body = h('div', { class: 'journey-list' });

  const render = () => {
    const followed = player.stats.journeys ?? [];
    const list = journeysFor(testament);
    body.replaceChildren();
    for (const g of GROUP_ORDER) {
      if (testament !== 'both' && GROUP_TESTAMENT[g] !== testament) continue;
      const here = list.filter((j) => j.group === g);
      if (!here.length) continue;
      body.appendChild(h('h2', { class: 'journey-group' }, GROUP_NAME[g]));
      for (const j of here) {
        const row = h(
          'button',
          { class: `journey-row ${followed.includes(j.id) ? 'done' : ''}`, type: 'button' },
          picture(`journeys/${j.id}`, 'journey-row-map'),
          h('span', { class: 'journey-row-text' }, h('b', null, j.title), h('span', null, `${j.who} · ${j.stops.length} stops · ${j.ref}`)),
          h('span', { class: 'journey-row-mark', 'aria-hidden': 'true' }, followed.includes(j.id) ? '✓' : '›'),
        );
        onTap(row, () => {
          sfx.tap();
          app.go('journey', { id: j.id });
        });
        body.appendChild(row);
      }
    }
  };
  render();
  const el = h(
    'div',
    null,
    topbar('🚶 Journeys'),
    h(
      'div',
      { class: 'scroll journeys' },
      testamentSwitch(testament, (t) => {
        testament = t;
        savePrefs(player, { testament: t, region: 'all' });
        render();
      }),
      body,
    ),
  );
  return { el, captions: 'none', enter: render };
}
