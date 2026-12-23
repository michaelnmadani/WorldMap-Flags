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
import { BibleMap, loadBibleMap } from '../map';
import { routeStops } from './route';

/** Honey running down from the top of the screen. The three longest drops keep stretching, slowly. */
const HONEY = `<svg viewBox="0 0 420 150" preserveAspectRatio="xMidYMin meet" xmlns="http://www.w3.org/2000/svg"><defs>
<linearGradient id="hny" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="140"><stop offset="0" stop-color="#8a4f05"/><stop offset=".22" stop-color="#d07f0c"/><stop offset=".6" stop-color="#f3a824"/><stop offset="1" stop-color="#ffc94f"/></linearGradient></defs>
<g id="run"><g fill="url(#hny)"><path d="M-30 0H438V30C424 30 424 44 412 44S400 28 386 28 366 30 354 30H300C286 30 288 40 276 40S266 28 252 28H172C158 28 160 38 148 38S138 28 124 28H96C82 28 84 34 70 34S40 28 30 28 16 46 4 46-10 30-30 30Z"/>
<path class="drop d1" d="M36 24H92C78 30 77 44 77 62V84A13 13 0 0 1 51 84V62C51 44 50 30 36 24Z"/>
<path class="drop d2" d="M308 24H376C358 30 357 50 357 72V104A15 15 0 0 1 327 104V72C327 50 326 30 308 24Z"/>
<path class="drop d3" d="M256 22H296C286 28 285 36 285 46V54A9 9 0 0 1 267 54V46C267 36 266 28 256 22Z"/></g>
<g fill="none" stroke="#fff3c9" stroke-linecap="round" stroke-opacity=".75"><path stroke-width="4" d="M58 50V78"/><path stroke-width="4.500" d="M335 52V98"/><path stroke-width="3" d="M272 40V52"/><path stroke-width="3" stroke-opacity=".5" d="M112 17H160M196 17H240"/></g></g>
${[-3, -2, -1, 1, 2, 3].map((n) => `<use href="#run" x="${n * 420}"/>`).join('')}</svg>`;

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
    h('div', { class: 'honey', 'aria-hidden': 'true', html: HONEY }),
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
