// Tiny DOM helpers (hyperscript style) so screens stay readable without a framework.
import { calm } from '../core/edition';
import { withArt } from './art';

type Child = Node | string | number | false | null | undefined | Child[];
type Props = Record<string, unknown> & {
  class?: string;
  style?: string | Partial<CSSStyleDeclaration>;
  dataset?: Record<string, string>;
};

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props?: Props | null,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'class') el.className = String(value);
      else if (key === 'style') {
        if (typeof value === 'string') el.setAttribute('style', value);
        else {
          for (const [prop, v] of Object.entries(value as Record<string, string>)) {
            if (prop.startsWith('--')) el.style.setProperty(prop, v);
            else (el.style as unknown as Record<string, string>)[prop] = v;
          }
        }
      } else if (key === 'dataset') Object.assign(el.dataset, value as Record<string, string>);
      else if (key.startsWith('on') && typeof value === 'function') {
        el.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
      } else if (key === 'html') el.innerHTML = String(value);
      else if (value === true) el.setAttribute(key, '');
      else if (key in el && typeof value !== 'string') (el as any)[key] = value;
      else el.setAttribute(key, String(value));
    }
  }
  append(el, children);
  return el;
}

/**
 * A country's fact, as a child for h(): shown as written. (A plain string child is treated as the
 * app's own wording, which the grown-up edition rewords; a fact only has its punctuation calmed.)
 */
export function factText(text: string): Text {
  return document.createTextNode(calm(text));
}

export function append(parent: Node, children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(parent, c);
    else if (typeof c === 'object') parent.appendChild(c);
    // Emoji in on-screen text become Globe Hopper's own drawings (see art.ts).
    else for (const part of withArt(String(c))) parent.appendChild(typeof part === 'string' ? document.createTextNode(part) : part);
  }
}

export function clear(el: Element): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export function svgEl(markup: string): SVGSVGElement {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild as SVGSVGElement;
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function nextFrame(): Promise<void> {
  return new Promise((r) => requestAnimationFrame(() => r()));
}

/** Restart a CSS animation class on an element. */
export function replay(el: Element, cls: string): void {
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
}

export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/** Fast-tap handler: fires on pointerup inside the element (no 300ms delay, ignores drags). */
export function onTap(el: HTMLElement, fn: (e: PointerEvent) => void): void {
  let startX = 0;
  let startY = 0;
  let active = false;
  el.addEventListener('pointerdown', (e) => {
    active = true;
    startX = e.clientX;
    startY = e.clientY;
    el.classList.add('pressed');
  });
  const cancel = () => {
    active = false;
    el.classList.remove('pressed');
  };
  el.addEventListener('pointerleave', cancel);
  el.addEventListener('pointercancel', cancel);
  el.addEventListener('pointerup', (e) => {
    const wasActive = active;
    cancel();
    if (!wasActive) return;
    if (Math.hypot(e.clientX - startX, e.clientY - startY) > 24) return;
    if ((el as HTMLButtonElement).disabled) return;
    fn(e);
  });
  // Keyboard / assistive tech activation.
  el.addEventListener('click', (e) => {
    if ((e as PointerEvent).pointerType === '' || e.detail === 0) fn(e as PointerEvent);
  });
}
