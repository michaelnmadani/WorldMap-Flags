// The drawn pictures on the home tiles and in the journey list (public/art, made by scripts/make-art.mjs).
import { atlas, bible } from '../core/edition';
import { h } from './dom';

const FOLDER = () => (bible() ? 'bible' : atlas() ? 'atlas' : 'kids');

/** A picture of this edition, e.g. `picture('map')`. If it cannot be fetched, `instead` (an icon) takes its place. */
export function picture(name: string, cls: string, instead = ''): HTMLElement {
  const img = h('img', { src: `${import.meta.env.BASE_URL}art/${FOLDER()}/${name}.webp`, alt: '', decoding: 'async', draggable: 'false' });
  const el = h('span', { class: cls, 'aria-hidden': 'true' }, img);
  img.addEventListener(
    'error',
    () => {
      el.replaceChildren();
      el.append(instead);
      el.classList.add('no-picture');
    },
    { once: true },
  );
  return el;
}
