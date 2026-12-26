// Lands of Milk and Honey: the whole map to wander, every place of the chosen testament on it.
import { sfx } from '../../audio/sfx';
import { app, type Screen } from '../../ui/app';
import { button, iconButton, loadError, sheet, toast } from '../../ui/components';
import { h } from '../../ui/dom';
import { ICONS } from '../../ui/icons';
import { store } from '../../core/store';
import { award } from '../awards';
import { JOURNEY_BY_ID, stopsOf } from '../journeys';
import { BibleMap, loadBibleMap, type MapMarker } from '../map';
import { PLACE_BY_ID, onMap, placesFor } from '../places';
import { exploredPlace } from '../progress';
import type { Journey, TestamentChoice } from '../types';
import { journeyRows, needPlayer, placeSheet, prefsOf, savePrefs, testamentSwitch, topbar } from './common';
import { routeFrame, routeStops } from './route';

/** Lesser-known places come onto the map as it is zoomed in, so the whole sheet is not a crowd. */
const MAX_SPAN = { 1: undefined, 2: 1500, 3: 650 } as const;

/** The journey drawn on the map, kept while the app is open: it is still there after following it stop by stop. */
let shownId = '';

export function exploreScreen(): Screen {
  const player = needPlayer();
  if (!player) return { el: h('div') };
  let testament: TestamentChoice = prefsOf(player).testament;
  let map: BibleMap | null = null;
  let gone = false;
  const slot = h('div', { class: 'explore-map' });
  // In the words of what is in the hand: a mouse clicks and has no fingers to pinch with.
  const mouse = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hint = h('p', { class: 'explore-hint' }, mouse ? 'Click a place to read what happened there. Zoom in for more places.' : 'Tap a place to read what happened there. Pinch to zoom in for more places.');

  let journey: Journey | undefined = JOURNEY_BY_ID.get(shownId);
  if (journey && testament !== 'both' && journey.t !== testament) journey = undefined;
  const journeyBar = h('div', { class: 'explore-journey' });

  const markers = (): MapMarker[] => {
    // The stops of the journey on show are always there, named before anything else.
    const stops = new Map<string, MapMarker>();
    for (const s of journey ? stopsOf(journey) : []) stops.set(s.name, { id: s.place?.id ?? '', ll: s.ll, kind: s.place?.kind ?? 'city', label: s.name, rank: 0 });
    return [
      ...stops.values(),
      ...placesFor(testament)
        .filter((p) => onMap(p) && !stops.has(p.name))
        .map((p) => ({ id: p.id, ll: p.ll, kind: p.kind, label: p.name, rank: p.tier, maxSpan: MAX_SPAN[p.tier] })),
    ];
  };

  const show = () => {
    if (!map) return;
    map.setLabels(testament);
    map.setMarkers(markers());
  };

  /** Mountains, valleys, deserts and rivers, or the plain sheet. */
  const showGround = () => {
    groundButton.setAttribute('aria-pressed', String(store.settings.showGround));
    map?.showGround();
  };
  const groundButton = iconButton(ICONS.mountain, 'Mountains, valleys and deserts', () => {
    store.updateSettings({ showGround: !store.settings.showGround });
    showGround();
  }, 'explore-ground');

  /** Draws the chosen journey, or takes it off again. */
  const showJourney = (ms = 1200) => {
    shownId = journey?.id ?? '';
    if (!map) return;
    const stops = journey ? stopsOf(journey) : [];
    map.setHighlight(null);
    // The line first: the names on the map keep clear of it.
    map.setRoute(routeStops(stops));
    show();
    if (!journey) return;
    void map.flyToFrame(routeFrame(stops), ms, 52, 120);
    void map.routeTo(stops.length - 1, Math.min(5000, 900 + stops.length * 380));
  };

  const pickJourney = () => {
    let close = () => {};
    const list = h(
      'div',
      { class: 'journey-list' },
      ...journeyRows(testament, (j) => j === journey, (j) => {
        journey = j;
        close();
        renderBar();
        showJourney();
      }),
    );
    close = sheet(list, { title: 'Show a journey', class: 'journey-sheet' });
  };

  const renderBar = () => {
    const pick = button(journey ? journey.title : 'Show a journey', pickJourney, { class: 'btn-small btn-ghost explore-pick', icon: '🚶', sound: 'tap' });
    const j = journey;
    if (!j) return journeyBar.replaceChildren(pick);
    pick.setAttribute('aria-label', `${j.title}. Choose another journey`);
    journeyBar.replaceChildren(
      pick,
      button('Follow', () => app.go('journey', { id: j.id }), { class: 'btn-small btn-ghost', sound: 'tap' }),
      iconButton(ICONS.close, 'Take the journey off the map', () => {
        journey = undefined;
        renderBar();
        showJourney();
        journeyBar.querySelector('button')?.focus({ preventScroll: true });
      }),
    );
  };
  renderBar();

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
    groundButton,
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
        if (journey && t !== 'both' && journey.t !== t) {
          journey = undefined;
          renderBar();
          showJourney();
        } else show();
      }),
      journeyBar,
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
          keys: true,
          onTap: (_ll, screen) => {
            const id = map?.hit(screen, 30);
            if (id) open(id);
          },
        });
        slot.appendChild(map.el);
        map.jumpTo([35.4, 31.9], 420);
        showGround();
        showJourney(0);
      }).catch(() => slot.replaceChildren(loadError(load)));
      load();
    },
    leave() {
      gone = true;
      setTimeout(() => map?.destroy(), 350);
    },
  };
}
