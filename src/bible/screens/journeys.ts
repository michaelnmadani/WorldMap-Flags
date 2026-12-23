// Lands of Milk and Honey: the list of journeys.
import { app, type Screen } from '../../ui/app';
import { h } from '../../ui/dom';
import type { TestamentChoice } from '../types';
import { journeyRows, needPlayer, prefsOf, savePrefs, testamentSwitch, topbar } from './common';

export function journeysScreen(): Screen {
  const player = needPlayer();
  if (!player) return { el: h('div') };
  let testament: TestamentChoice = prefsOf(player).testament;
  const body = h('div', { class: 'journey-list' });

  const render = () => {
    const followed = player.stats.journeys ?? [];
    body.replaceChildren(...journeyRows(testament, (j) => followed.includes(j.id), (j) => app.go('journey', { id: j.id })));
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
