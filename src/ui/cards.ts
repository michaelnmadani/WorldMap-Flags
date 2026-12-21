import { ICONS } from './icons';
// Country / historical entity detail card (used by Passport and Explore).
import { entityLines, factLine } from '../audio/lines';
import { nextFact, factsFor } from '../core/facts';
import { narrator } from '../audio/voice';
import type { Entity } from '../core/entities';
import { button, flagImg, iconButton } from './components';
import { factText as asWritten, h } from './dom';
import { Globe } from './globe';
import { continentEmoji } from './screens/game';
import { shapeOf, worldIfLoaded } from './world';
import { calm } from '../core/edition';

export function entityInfo(e: Entity, opts: { stamped?: boolean; globe?: boolean } = {}): { el: HTMLElement; destroy: () => void } {
  let globe: Globe | null = null;
  const lines = entityLines(e);
  let fact = nextFact(e);
  const factText = h('span', null, asWritten(fact.text));
  const factCount = h('span', { class: 'fact-count' });
  const showCount = () => (factCount.textContent = `Fact ${fact.index + 1} of ${factsFor(e).length}`);
  showCount();
  // The quiet flag-only entries have no facts and no voice: no speaker button or fact row.
  const speak = e.silent ? null : iconButton(ICONS.speaker, `Hear about ${e.name}`, () => void narrator.say([lines.intro, factLine(e, fact.index, fact.text)]), 'speak-btn');
  const another = button('Another fact', () => {
    fact = nextFact(e);
    factText.textContent = calm(fact.text);
    showCount();
    void narrator.say(factLine(e, fact.index, fact.text));
  }, { class: 'btn-small btn-ghost another-fact', icon: '🎲' });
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
      e.historical ? h('div', { class: 'info-line' }, `📅 ${e.years}${e.flagYears && e.flag ? ` · this flag ${e.flagYears}` : ''}`) : null,
      h('div', { class: 'info-line' }, `🏛️ Capital: ${e.capital}`),
      h('div', { class: 'info-line' }, `${continentEmoji(e.continent)} ${e.continent}`),
      e.historical && e.today ? h('div', { class: 'info-line' }, `🗺️ Today: ${e.today}`) : null,
    ),
    e.silent ? null : h('div', { class: 'info-fact' }, '💡 ', factText),
    e.silent ? null : h('div', { class: 'fact-row' }, factCount, another),
    opts.globe && e.geoId ? globeSlot : null,
  );
  if (opts.globe && e.geoId) {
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
