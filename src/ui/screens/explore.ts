import { ICONS } from '../icons';
import { entityLines, phrase, territoryLine, type PhraseKey } from '../../audio/lines';
import { TERRITORIES } from '../../data/territories';
import { narrator } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { newStickers, sticker } from '../../core/achievements';
import { HISTORY, MODERN, type Entity } from '../../core/entities';
import { store } from '../../core/store';
import { app, type Screen } from '../app';
import { entityInfo } from '../cards';
import { iconButton, segmented, toast } from '../components';
import { h, onTap } from '../dom';
import { Globe } from '../globe';
import { loadWorld, shapeOf, type Shape, type WorldData } from '../world';

function oceanAt(lon: number, lat: number): PhraseKey {
  if (lat < -58) return 'oceanSouthern';
  if (lat > 66) return 'oceanArctic';
  if (lon > -6 && lon < 37 && lat > 30 && lat < 46) return 'seaMediterranean';
  if (lon > -98 && lon < -60 && lat > 9 && lat < 31) return 'seaCaribbean';
  if (lon >= 20 && lon <= 120 && lat < 30) return 'oceanIndian';
  if (lon > 120 || lon < -100 || (lat < 8 && lon < -78)) return 'oceanPacific';
  return 'oceanAtlantic';
}

export function exploreScreen(): Screen {
  const player = store.player;
  let world: WorldData | null = null;
  let globe: Globe | null = null;
  let era: 'today' | 'history' = 'today';
  let info: { el: HTMLElement; destroy: () => void } | null = null;
  const byGeo = new Map<string, Entity>();
  for (const e of MODERN) if (e.geoId) byGeo.set(e.geoId, e);
  const mapHistory = HISTORY.filter((e) => e.hasMap);

  const globeSlot = h('div', { class: 'explore-globe' }, h('div', { class: 'loading' }, h('div', { class: 'spinner' }), 'Loading the map…'));
  const card = h('div', { class: 'explore-card' });
  const chips = h('div', { class: 'explore-chips hidden' });

  const closeCard = () => {
    info?.destroy();
    info = null;
    card.classList.remove('show');
  };

  const markExplored = (code: string) => {
    if (!player) return;
    if (!player.stats.explored.includes(code)) {
      player.stats.explored.push(code);
      const got = newStickers(player, undefined, ['explorer']);
      store.save();
      for (const id of got) {
        const st = sticker(id);
        if (st) {
          sfx.sticker();
          toast(`${st.emoji} New sticker: ${st.name}!`, 3200, 'toast-gold');
          void narrator.say(phrase('sticker'));
        }
      }
    }
  };

  const show = (e: Entity, fly = false) => {
    if (!world || !globe) return;
    const { shape, meta } = shapeOf(world, e);
    globe.setHighlight(shape, meta, { color: '#ff3b6b' });
    if (fly && meta) {
      sfx.whoosh();
      void globe.flyTo(meta.p, Globe.zoomFor(meta.r, 'wide'), 1400);
    }
    info?.destroy();
    info = entityInfo(e, { stamped: !!player?.stats.stamps[e.code] });
    const close = iconButton(ICONS.close, 'Close', () => {
      closeCard();
      globe?.setHighlight(null, null);
    }, 'card-close');
    card.replaceChildren(info.el, close);
    card.classList.add('show');
    void narrator.say(entityLines(e).intro);
    markExplored(e.code);
  };

  const showNote = (key: string) => {
    info?.destroy();
    info = null;
    const close = iconButton(ICONS.close, 'Close', () => {
      closeCard();
      globe?.setHighlight(null, null);
    }, 'card-close');
    const t = TERRITORIES[key];
    const line = territoryLine(key) ?? phrase('territory');
    card.replaceChildren(
      h('div', { class: 'info' }, h('div', { class: 'info-name' }, t?.name ?? key), h('div', { class: 'info-fact' }, line.caption)),
      close,
    );
    card.classList.add('show');
    void narrator.say(line);
  };

  const onTapGlobe = (lonLat: [number, number] | null, screen: [number, number]) => {
    if (!world || !globe) return;
    if (era === 'history') {
      const shapes = mapHistory.map((e) => world!.historical.get(e.geoId!)).filter((s): s is Shape => !!s);
      const hit = globe.hitTest(lonLat, screen, shapes);
      if (hit) {
        const e = mapHistory.find((x) => x.geoId === String(hit.id));
        if (e) {
          sfx.pop();
          show(e);
        }
      } else if (lonLat) {
        sfx.tap();
        void narrator.say(phrase('tapShape'));
      }
      return;
    }
    const hit = globe.hitTest(lonLat, screen);
    if (!hit) {
      if (lonLat) {
        sfx.tap();
        void narrator.say(phrase(oceanAt(lonLat[0], lonLat[1])));
      }
      return;
    }
    const e = byGeo.get(String(hit.id));
    sfx.pop();
    if (e) show(e);
    else {
      const name = hit.properties?.name ?? 'This place';
      globe.setHighlight(hit, world.meta[String(hit.id)] ?? null, { color: '#ffb703' });
      showNote(name);
    }
  };

  const surprise = () => {
    const list = era === 'today' ? MODERN : mapHistory;
    const e = list[Math.floor(Math.random() * list.length)];
    globe?.setAutoRotate(false);
    show(e, true);
  };

  const renderChips = () => {
    chips.replaceChildren(
      ...mapHistory.map((e) => {
        const b = h('button', { class: 'chip chip-btn', type: 'button' }, e.name);
        onTap(b, () => {
          sfx.select();
          show(e, true);
        });
        return b;
      }),
    );
  };

  const eraSeg = segmented<'today' | 'history'>(
    [
      { value: 'today', label: 'Today', icon: '🌍' },
      { value: 'history', label: 'Long ago', icon: '🏰' },
    ],
    era,
    (v) => {
      era = v;
      closeCard();
      globe?.setHighlight(null, null);
      chips.classList.toggle('hidden', v !== 'history');
      if (world && globe) {
        globe.setOutlines(v === 'history' ? mapHistory.map((e) => world!.historical.get(e.geoId!)).filter((s): s is Shape => !!s) : []);
      }
      void narrator.say(phrase(v === 'history' ? 'exploreOld' : 'explore'));
    },
    { name: 'Countries from', class: 'seg-small' },
  );

  const el = h(
    'div',
    { class: 'explore' },
    globeSlot,
    h('header', { class: 'topbar floating' }, iconButton(ICONS.back, 'Back', () => app.back()), eraSeg, h('div', { class: 'spacer' })),
    h(
      'div',
      { class: 'explore-tools' },
      iconButton('🎲', 'Surprise me', () => {
        void narrator.say(phrase('random'));
        surprise();
      }, 'tool-btn'),
      iconButton(ICONS.plus, 'Zoom in', () => globe?.zoomBy(1.6), 'tool-btn'),
      iconButton(ICONS.minus, 'Zoom out', () => globe?.zoomBy(1 / 1.6), 'tool-btn'),
    ),
    chips,
    card,
  );

  return {
    el,
    captions: 'top',
    enter() {
      renderChips();
      void narrator.say(phrase('explore'));
      void loadWorld().then((w) => {
        if (!el.isConnected) return;
        world = w;
        globeSlot.replaceChildren();
        globe = new Globe(w, { palette: 'explore', interactive: true, autoRotate: true, onTap: onTapGlobe });
        globe.jumpTo([10, 25], 1);
        globeSlot.appendChild(globe.el);
      });
    },
    leave() {
      narrator.stop();
      info?.destroy();
      setTimeout(() => globe?.destroy(), 400);
    },
  };
}
