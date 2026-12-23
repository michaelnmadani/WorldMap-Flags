// Lands of Milk and Honey: the title screen. A journey draws itself across the old map.
import { audio } from '../../audio/engine';
import { music } from '../../audio/music';
import { narrator } from '../../audio/voice';
import { brand } from '../../core/edition';
import { store } from '../../core/store';
import { app, type Screen } from '../../ui/app';
import { button } from '../../ui/components';
import { h } from '../../ui/dom';
import { JOURNEY_BY_ID, stopsOf } from '../journeys';
import { honey } from '../honey';
import { BibleMap, loadBibleMap } from '../map';
import { routeStops } from './route';

export function splashScreen(): Screen {
  const slot = h('div', { class: 'splash-map' });
  let map: BibleMap | null = null;
  let gone = false;

  const play = button(matchMedia('(pointer: fine)').matches ? 'Click to begin' : 'Tap to begin', () => {
    audio.unlock();
    narrator.unlockDeviceVoice();
    if (store.settings.music) music.start('menu');
    app.go('players', { add: store.data.players.length === 0 }, { replace: true });
  }, { class: 'btn-play btn-big', icon: '🍯', sound: 'pop' });

  const el = h(
    'div',
    null,
    h('div', { class: 'honey', 'aria-hidden': 'true', html: honey() }),
    h(
      'div',
      { class: 'splash-content' },
      h('h1', { class: 'logo logo-land', 'aria-label': brand().name }, h('span', { class: 'logo-over' }, 'Lands of'), h('span', { class: 'logo-word' }, 'Milk ', h('i', null, 'and'), h('b', null, ' Honey'))),
      h('p', { class: 'tagline' }, brand().tagline),
      slot,
      play,
    ),
  );

  return {
    el,
    captions: 'none',
    enter() {
      void loadBibleMap()
        .then(async (data) => {
          if (gone) return;
          map = new BibleMap(data, { interactive: false });
          slot.appendChild(map.el);
          map.showGround(false);
          map.setLabels('both');
          const j = JOURNEY_BY_ID.get('paul-2')!;
          const stops = stopsOf(j);
          map.setRoute(routeStops(stops));
          map.jumpToFrame(stops.map((s) => s.ll), 24);
          await new Promise((r) => setTimeout(r, 500));
          if (!gone) void map.routeTo(stops.length - 1, 9000);
        })
        .catch(() => slot.remove());
    },
    leave() {
      gone = true;
      setTimeout(() => map?.destroy(), 350);
    },
  };
}
