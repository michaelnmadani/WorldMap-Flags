// Lands of Milk and Honey: one journey, followed stop by stop on the map.
import { sfx } from '../../audio/sfx';
import { narrator } from '../../audio/voice';
import { store } from '../../core/store';
import { app, type Screen } from '../../ui/app';
import { button, loadError, toast } from '../../ui/components';
import { append, factText, h, replay } from '../../ui/dom';
import { award } from '../awards';
import { kmBetween } from '../geo';
import { GROUP_NAME, JOURNEY_BY_ID, stopsOf } from '../journeys';
import { BibleMap, loadBibleMap } from '../map';
import { siteNote } from '../places';
import { followedJourney } from '../progress';
import { needPlayer, topbar } from './common';
import { routeFrame, routeStops } from './route';

export function journeyScreen(params: { id: string }): Screen {
  const player = needPlayer();
  const j = JOURNEY_BY_ID.get(params.id);
  if (!player || !j) {
    if (player) queueMicrotask(() => app.go('journeys', {}, { replace: true }));
    return { el: h('div') };
  }
  const stops = stopsOf(j);
  let map: BibleMap | null = null;
  let gone = false;
  /** -1: the overview of the whole journey; then each stop in turn. */
  let at = -1;
  /** The route on the map names its stops (stop by stop), or not (the overview). */
  let labelled = false;
  const slot = h('div', { class: 'journey-map' });
  const card = h('div', { class: 'journey-card', role: 'group', 'aria-label': 'This stop', tabindex: '0', 'aria-live': 'polite' });
  const prev = button('Previous', () => go(at - 1), { class: 'btn-secondary', icon: '‹', sound: 'tap' });
  const next = button('Begin', () => go(at + 1), { class: 'btn-primary', icon: '›', sound: 'tap' });

  const say = (text: string) => {
    if (store.settings.narrator === 'device') void narrator.say({ id: `b_j${at}`, text, caption: '' }, { caption: '' });
  };

  const render = () => {
    card.replaceChildren();
    if (at < 0) {
      append(card, [
        h('div', { class: 'journey-kicker' }, `${GROUP_NAME[j.group]} · ${j.t === 'ot' ? 'Old Testament' : 'New Testament'}`),
        h('h2', null, j.title),
        h('p', { class: 'journey-who' }, j.who),
        h('p', null, factText(j.summary)),
        h('p', { class: 'fact-ref' }, factText(j.ref)),
        j.traditional ? h('p', { class: 'place-note' }, 'Parts of the route are not known for sure. The map shows a traditional one.') : null,
      ]);
      say(j.summary);
    } else {
      const s = stops[at];
      const note = s.place ? siteNote(s.place) : null;
      const km = at > 0 ? Math.round(kmBetween(stops[at - 1].ll, s.ll) / 5) * 5 : 0;
      append(card, [
        h('div', { class: 'journey-kicker' }, `Stop ${at + 1} of ${stops.length}${at > 0 && km >= 10 ? ` · about ${km} km ${s.sea ? 'by sea' : 'from the last stop'}` : ''}`),
        h('h2', null, factText(s.name), s.place?.aka ? h('span', { class: 'journey-aka' }, factText(` (also ${s.place.aka})`)) : null),
        h('p', null, factText(s.text)),
        s.ref ? h('p', { class: 'fact-ref' }, factText(s.ref)) : null,
        note ? h('p', { class: 'place-note' }, note) : null,
      ]);
      say(s.text);
    }
    replay(card, 'pop-in');
    prev.disabled = at < 0;
    next.querySelector('.btn-label')!.textContent = at < 0 ? 'Begin' : at >= stops.length - 1 ? 'Finish' : 'Next stop';
  };

  const go = (to: number) => {
    if (to > stops.length - 1) {
      // The end of the road.
      for (const id of followedJourney(player, j.id)) {
        const a = award(id);
        if (a) toast(`⭐ New award: ${a.name}`);
      }
      sfx.fanfare();
      app.back();
      return;
    }
    const back = to < at;
    at = Math.max(-1, to);
    narrator.stop();
    render();
    if (!map) return;
    if (at < 0) {
      map.setRoute(routeStops(stops));
      labelled = false;
      void map.routeTo(stops.length - 1, 0);
      void map.flyToFrame(routeFrame(stops), 900, 36, 120);
      return;
    }
    if (!labelled) {
      map.setRoute(routeStops(stops, true));
      labelled = true;
      void map.routeTo(Math.max(0, at - 1), 0);
    }
    const s = stops[at];
    if (at === 0) {
      void map.routeTo(0, 0);
      // Frame the start with the road ahead, so the first stop is not a dot on an empty map.
      void map.flyToFrame(stops.length > 1 ? [s.ll, stops[1].ll] : [s.ll], 900, 60, 420);
      return;
    }
    const frame = [stops[at - 1].ll, ...s.via, s.ll];
    void map.flyToFrame(frame, 1000, 60, 60);
    sfx.whoosh();
    void map.routeTo(at, back ? 0 : 1300);
  };

  render();
  const el = h(
    'div',
    { class: 'bible-journey' },
    topbar(j.title),
    h('div', { class: 'journey-stage' }, slot),
    card,
    h('div', { class: 'row-buttons journey-nav' }, prev, next),
  );
  return {
    el,
    captions: 'none',
    enter() {
      const load = (): void => void loadBibleMap().then((data) => {
        if (gone) return;
        slot.replaceChildren();
        map = new BibleMap(data, { interactive: true });
        slot.appendChild(map.el);
        map.showGround();
        map.setLabels(j.t);
        map.setRoute(routeStops(stops));
        map.jumpToFrame(routeFrame(stops), 36, 120);
        void map.routeTo(stops.length - 1, 2600);
      }).catch(() => slot.replaceChildren(loadError(load)));
      load();
    },
    leave() {
      gone = true;
      narrator.stop();
      setTimeout(() => map?.destroy(), 350);
    },
  };
}
