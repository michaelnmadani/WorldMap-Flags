// Flag Colours: a pie chart of how much of each colour a flag has, with the numbers next to it.
import { colourName, flagColours } from '../core/colours';
import { h } from './dom';

const INK = '#1b2a6b';

/** One slice of a pie centred on (60, 60), between two fractions of a full turn from the top. */
function slice(from: number, to: number, r: number): string {
  const at = (k: number) => {
    const a = k * 2 * Math.PI - Math.PI / 2;
    return `${(60 + r * Math.cos(a)).toFixed(2)} ${(60 + r * Math.sin(a)).toFixed(2)}`;
  };
  return `M60 60L${at(from)}A${r} ${r} 0 ${to - from > 0.5 ? 1 : 0} 1 ${at(to)}Z`;
}

export function colourChart(code: string): HTMLElement {
  const colours = flagColours(code);
  const r = 54;
  let turn = 0;
  const slices = colours
    .map(([, pct, shade]) => {
      const from = turn;
      turn += pct / 100;
      return pct >= 100
        ? `<circle cx="60" cy="60" r="${r}" fill="${shade}" stroke="${INK}" stroke-width="2.5"/>`
        : `<path d="${slice(from, turn, r)}" fill="${shade}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
    })
    .join('');
  const pie = h('div', { class: 'colour-pie', 'aria-hidden': 'true' });
  pie.innerHTML = `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">${slices}</svg>`;
  const legend = h(
    'ul',
    { class: 'colour-legend' },
    ...colours.map(([family, pct, shade]) =>
      h(
        'li',
        { class: 'colour-row' },
        h('span', { class: 'colour-swatch', style: { background: shade } }),
        h('span', { class: 'colour-name' }, colourName(family, shade)),
        h('b', { class: 'colour-pct' }, `${pct}%`),
      ),
    ),
  );
  const label = colours.map(([family, pct, shade]) => `${colourName(family, shade)} ${pct} percent`).join(', ');
  return h('div', { class: `colour-chart n${colours.length}`, role: 'img', 'aria-label': `A flag made of: ${label}` }, pie, legend);
}
