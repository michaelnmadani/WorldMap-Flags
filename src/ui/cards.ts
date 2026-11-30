import { ICONS } from './icons';
// Country / historical entity detail card (used by Passport and Explore).
import { entityLines } from '../audio/lines';
import { narrator } from '../audio/voice';
import type { Entity } from '../core/entities';
import { flagImg, iconButton } from './components';
import { h } from './dom';
import { Globe } from './globe';
import { continentEmoji } from './screens/game';
import { shapeOf, worldIfLoaded } from './world';

export function entityInfo(e: Entity, opts: { stamped?: boolean; globe?: boolean } = {}): { el: HTMLElement; destroy: () => void } {
  let globe: Globe | null = null;
  const lines = entityLines(e);
  const speak = iconButton(ICONS.speaker, `Hear about ${e.name}`, () => void narrator.say([lines.intro, lines.fact]), 'speak-btn');
  const globeSlot = h('div', { class: 'info-globe' });
  const el = h(
    'div',
    { class: 'info' },
    h(
      'div',
      { class: 'info-head' },
      e.flag ? flagImg(e.flag, `Flag of ${e.name}`, 'info-flag') : h('div', { class: 'info-flag fb-noflag' }, '🏰'),
      h(
        'div',
        { class: 'info-names' },
        h('div', { class: 'info-name' }, e.name),
        e.aka ? h('div', { class: 'info-aka' }, `also called ${e.aka}`) : null,
        opts.stamped ? h('div', { class: 'info-stamp' }, '🛂 Stamped!') : null,
      ),
      speak,
    ),
    h(
      'div',
      { class: 'info-facts' },
      e.historical ? h('div', { class: 'info-line' }, `📅 ${e.years}`) : null,
      h('div', { class: 'info-line' }, `🏛️ Capital: ${e.capital}`),
      h('div', { class: 'info-line' }, `${continentEmoji(e.continent)} ${e.continent}`),
      e.historical && e.today ? h('div', { class: 'info-line' }, `🗺️ Today: ${e.today}`) : null,
    ),
    h('div', { class: 'info-fact' }, '💡 ', e.fact),
    opts.globe && e.hasMap ? globeSlot : null,
  );
  if (opts.globe && e.hasMap) {
    const world = worldIfLoaded();
    if (world) {
      const { shape, meta } = shapeOf(world, e);
      if (meta) {
        globe = new Globe(world, { palette: 'quiz', interactive: true });
        globe.setHighlight(shape, meta, { color: '#ff3b6b' });
        globe.jumpTo(meta.p, Globe.zoomFor(meta.r, 'wide'));
        globeSlot.appendChild(globe.el);
      }
    }
  }
  return {
    el,
    destroy: () => globe?.destroy(),
  };
}
