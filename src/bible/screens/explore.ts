// Footprints in the Scriptures: the whole map to wander, every place of the chosen testament on it.
import { sfx } from '../../audio/sfx';
import type { Screen } from '../../ui/app';
import { iconButton, loadError, toast } from '../../ui/components';
import { h } from '../../ui/dom';
import { ICONS } from '../../ui/icons';
import { award } from '../awards';
import { BibleMap, loadBibleMap, type MapMarker } from '../map';
import { PLACE_BY_ID, onMap, placesFor } from '../places';
import { exploredPlace } from '../progress';
import type { TestamentChoice } from '../types';
import { needPlayer, placeSheet, prefsOf, savePrefs, testamentSwitch, topbar } from './common';

/** Lesser-known places come onto the map as it is zoomed in, so the whole sheet is not a crowd. */
const MAX_SPAN = { 1: undefined, 2: 1500, 3: 650 } as const;

export function exploreScreen(): Screen {
  const player = needPlayer();
  if (!player) return { el: h('div') };
  let testament: TestamentChoice = prefsOf(player).testament;
  let map: BibleMap | null = null;
  let gone = false;
  const slot = h('div', { class: 'explore-map' });
  const hint = h('p', { class: 'explore-hint' }, 'Tap a place to read what happened there. Pinch to zoom in for more places.');

  const markers = (): MapMarker[] =>
    placesFor(testament)
      .filter(onMap)
      .map((p) => ({ id: p.id, ll: p.ll, kind: p.kind, label: p.name, rank: p.tier, maxSpan: MAX_SPAN[p.tier] }));

  const show = () => {
    if (!map) return;
    map.setLabels(testament);
    map.setMarkers(markers());
  };

  const open = (id: string) => {
    const p = PLACE_BY_ID.get(id);
    if (!p) return;
    sfx.tap();
    map?.setHighlight({ ll: p.ll, radiusKm: p.radius, shape: p.shape, pulse: true });
    placeSheet(p, testament, { collected: !!player.stats.stamps[p.id] });
    for (const a of exploredPlace(player, p.id)) {
      const aw = award(a);
      if (aw) setTimeout(() => toast(`⭐ New award: ${aw.name}`), 600);
    }
  };

  const zoom = h(
    'div',
    { class: 'explore-zoom' },
    iconButton(ICONS.plus, 'Zoom in', () => map?.zoomBy(1.8)),
    iconButton(ICONS.minus, 'Zoom out', () => map?.zoomBy(1 / 1.8)),
  );

  const el = h(
    'div',
    { class: 'bible-explore' },
    topbar('🗺 Explore'),
    h(
      'div',
      { class: 'explore-top' },
      testamentSwitch(testament, (t) => {
        testament = t;
        savePrefs(player, { testament: t, region: 'all' });
        show();
      }),
    ),
    h('div', { class: 'explore-stage' }, slot, zoom),
    hint,
  );

  return {
    el,
    captions: 'none',
    enter() {
      const load = (): void => void loadBibleMap().then((data) => {
        if (gone) return;
        slot.replaceChildren();
        map = new BibleMap(data, {
          interactive: true,
          onTap: (_ll, screen) => {
            const id = map?.hit(screen, 30);
            if (id) open(id);
          },
        });
        slot.appendChild(map.el);
        map.jumpTo([35.4, 31.9], 420);
        show();
      }).catch(() => slot.replaceChildren(loadError(load)));
      load();
    },
    leave() {
      gone = true;
      setTimeout(() => map?.destroy(), 350);
    },
  };
}
