// Reusable UI pieces: buttons, segmented pickers, toggles, sheets, toasts, flags.
import { sfx } from '../audio/sfx';
import { grownUp, tx } from '../core/edition';
import { habitCounts } from '../core/habits';
import type { PlayerStats } from '../core/store';
import { LINE_ICONS } from '../edition/grownupIcons';
import { h, onTap, replay } from './dom';
import { ICONS } from './icons';

export function button(
  label: string | Node | (string | Node)[],
  onClick: () => void,
  opts: { class?: string; icon?: string; aria?: string; sound?: 'tap' | 'select' | 'back' | 'pop' | 'none' } = {},
): HTMLButtonElement {
  const children = Array.isArray(label) ? label : [label];
  const b = h(
    'button',
    { class: `btn ${opts.class ?? ''}`, type: 'button', 'aria-label': opts.aria },
    opts.icon
      ? opts.icon.startsWith('<svg')
        ? h('span', { class: 'btn-icon', 'aria-hidden': 'true', html: opts.icon })
        : h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, opts.icon)
      : null,
    h('span', { class: 'btn-label' }, ...children),
  );
  onTap(b, () => {
    const s = opts.sound ?? 'tap';
    if (s !== 'none') sfx[s]();
    onClick();
  });
  return b;
}

export function iconButton(icon: string, aria: string, onClick: () => void, cls = ''): HTMLButtonElement {
  return button('', onClick, { class: `icon-btn ${cls}`, icon, aria, sound: 'select' });
}

export interface SegOption<T> {
  value: T;
  label: string;
  icon?: string;
  sub?: string;
  /** shown with a little lock; tapping it calls `onLocked` instead of choosing it */
  locked?: boolean;
}

export function segmented<T>(
  options: SegOption<T>[],
  value: T,
  onChange: (v: T) => void,
  opts: { class?: string; name?: string; onLocked?: (v: T) => void } = {},
): HTMLElement {
  const wrap = h('div', { class: `seg ${opts.class ?? ''}`, role: 'radiogroup', 'aria-label': opts.name });
  const buttons: HTMLButtonElement[] = [];
  const select = (v: T) => {
    options.forEach((o, i) => {
      const on = o.value === v;
      buttons[i].classList.toggle('on', on);
      buttons[i].setAttribute('aria-checked', String(on));
    });
  };
  for (const o of options) {
    const b = h(
      'button',
      { class: `seg-btn ${o.locked ? 'locked' : ''}`, type: 'button', role: 'radio', 'aria-label': o.locked ? `${o.label}, locked` : undefined },
      o.icon ? h('span', { class: 'seg-icon', 'aria-hidden': 'true' }, o.icon) : null,
      h('span', { class: 'seg-label' }, o.label),
      o.sub ? h('span', { class: 'seg-sub' }, o.sub) : null,
      o.locked ? h('span', { class: 'seg-lock', 'aria-hidden': 'true' }, '🔒') : null,
    );
    onTap(b, () => {
      if (o.locked) {
        sfx.back();
        replay(b, 'shake');
        opts.onLocked?.(o.value);
        return;
      }
      sfx.select();
      select(o.value);
      // The picked option's icon gives a little hop.
      const icon = b.querySelector('.seg-icon');
      if (icon) replay(icon, 'hop');
      onChange(o.value);
    });
    buttons.push(b);
    wrap.appendChild(b);
  }
  arrowKeys(wrap);
  select(value);
  return wrap;
}

/** In a group of choices the arrow keys move between them, as they do in any other radio group. */
export function arrowKeys(group: HTMLElement): void {
  group.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    const all = [...group.querySelectorAll<HTMLElement>('[role="radio"]')];
    const at = all.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    e.preventDefault();
    all[(at + step + all.length) % all.length].focus();
  });
}

export function toggle(label: string, value: boolean, onChange: (v: boolean) => void, sub?: string): HTMLElement {
  const input = h('input', { type: 'checkbox', class: 'toggle-input', role: 'switch' }) as HTMLInputElement;
  input.checked = value;
  input.addEventListener('change', () => {
    sfx.select();
    onChange(input.checked);
  });
  return h(
    'label',
    { class: 'row toggle' },
    h('span', { class: 'row-text' }, h('span', { class: 'row-label' }, label), sub ? h('span', { class: 'row-sub' }, sub) : null),
    input,
    h('span', { class: 'toggle-track', 'aria-hidden': 'true' }, h('span', { class: 'toggle-thumb' })),
  );
}

export function slider(label: string, value: number, onChange: (v: number) => void): HTMLElement {
  const input = h('input', { type: 'range', min: '0', max: '100', class: 'slider', 'aria-label': label }) as HTMLInputElement;
  input.value = String(Math.round(value * 100));
  // How far the track is filled, for the styles.
  const fill = () => input.style.setProperty('--at', `${input.value}%`);
  fill();
  input.addEventListener('input', () => {
    fill();
    onChange(Number(input.value) / 100);
  });
  input.addEventListener('change', () => sfx.select());
  return h('div', { class: 'row' }, h('span', { class: 'row-label' }, label), input);
}

/** A title as a screen reader should say it: in this edition's words, and without the picture in front of it. */
const spoken = (title: string): string => tx(title).replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '').trim() || title;

let flagToast = -1e9;

export function flagImg(src: string, alt: string, cls = ''): HTMLImageElement {
  const img = h('img', { class: `flag ${cls}`, src, alt, draggable: 'false', decoding: 'async' }) as HTMLImageElement;
  // A flag that did not arrive (a tunnel, a train) is asked for again: once straight away, and
  // again each time the connection comes back. (A game shows every question's flag in the one
  // picture, so what failed is read from the picture itself, and only that flag is asked for again.)
  let failed = '';
  let tries = 0;
  const showing = () => (img.getAttribute('src') ?? '').replace(/[?&]again=\d+$/, '');
  const again = () => {
    if (!img.isConnected) return window.removeEventListener('online', again);
    if (!failed || showing() !== failed) return;
    img.src = `${failed}${failed.includes('?') ? '&' : '?'}again=${++tries}`;
  };
  img.addEventListener('error', () => {
    const now = showing();
    if (!now) return;
    if (now !== failed) {
      failed = now;
      tries = 0;
    }
    img.classList.add('flag-missing');
    if (tries === 0) return void setTimeout(again, 1200);
    window.addEventListener('online', again);
    // Said once, however many flags are on the screen.
    if (performance.now() - flagToast > 8000) {
      flagToast = performance.now();
      toast('A flag could not be loaded. Check your internet connection.', 4000);
    }
  });
  img.addEventListener('load', () => {
    img.classList.remove('flag-missing');
    failed = '';
    window.removeEventListener('online', again);
  });
  return img;
}

/** In place of a map that could not be fetched: says so, and tries again. */
export function loadError(again: () => void): HTMLElement {
  return h(
    'div',
    { class: 'card load-failed', role: 'alert' },
    h('p', null, 'The map could not be loaded. Check your internet connection.'),
    button('Try again', again, { class: 'btn-primary' }),
  );
}

/**
 * Bottom sheet / modal dialog. Returns a close function. While it is open nothing behind it can be
 * reached, by touch, keyboard or screen reader; afterwards the focus goes back to what opened it.
 */
export function sheet(
  content: HTMLElement,
  opts: { title?: string; label?: string; onClose?: () => void; dismissable?: boolean; class?: string } = {},
): () => void {
  const backdrop = h('div', { class: 'sheet-backdrop' });
  let close = () => {};
  // A way out that can be seen: not everybody knows to tap the dimmed part of the screen.
  const closeBtn =
    opts.dismissable !== false ? button('', () => close(), { class: 'icon-btn sheet-close', icon: ICONS.close, aria: 'Close', sound: 'back' }) : null;
  const panel = h(
    'div',
    { class: `sheet ${opts.class ?? ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': spoken(opts.title ?? opts.label ?? 'Dialog'), tabindex: '-1' },
    h('div', { class: `sheet-head${opts.title ? '' : ' bare'}` }, opts.title ? h('h2', { class: 'sheet-title' }, opts.title) : null, closeBtn),
    content,
  );
  backdrop.appendChild(panel);
  const root = document.getElementById('app')!;
  const opener = document.activeElement as HTMLElement | null;
  const behind = [...root.children].filter((e) => !e.hasAttribute('inert') && (e.matches('.stage') || e.matches('.sheet-backdrop')));
  behind.forEach((e) => e.setAttribute('inert', ''));
  root.appendChild(backdrop);
  panel.focus({ preventScroll: true });
  requestAnimationFrame(() => backdrop.classList.add('open'));
  let closed = false;
  close = () => {
    if (closed) return;
    closed = true;
    // Let taps go straight through while the sheet fades away.
    backdrop.style.pointerEvents = 'none';
    backdrop.classList.remove('open');
    backdrop.setAttribute('inert', '');
    behind.forEach((e) => e.removeAttribute('inert'));
    if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
    setTimeout(() => backdrop.remove(), 280);
    opts.onClose?.();
  };
  const opened = performance.now();
  if (opts.dismissable !== false) {
    backdrop.addEventListener('pointerdown', (e) => {
      // Not in the first moments: a double-tap on what opened the sheet would close it again.
      if (e.target === backdrop && performance.now() - opened > 350) {
        sfx.back();
        close();
      }
    });
  }
  return close;
}

export function toast(content: string | HTMLElement, ms = 2600, cls = ''): void {
  const el = h('div', { class: `toast ${cls}`, role: 'status' }, content);
  document.getElementById('app')!.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 400);
  }, ms);
}

export function stars(n: number, max = 3): HTMLElement {
  const wrap = h('span', { class: 'stars', role: 'img', 'aria-label': `${n} of ${max} stars` });
  for (let i = 0; i < max; i++) wrap.appendChild(h('span', { class: `star ${i < n ? 'on' : ''}` }, '★'));
  return wrap;
}

/**
 * A player's picture on their colour. The grown-up edition shows the first letter of the name
 * instead of the animal (the animal is still saved, and shows in the kids' edition).
 */
export function avatarBadge(avatar: string, color: string, size: 'sm' | 'md' | 'lg' = 'md', name = ''): HTMLElement {
  if (grownUp()) {
    const letter = [...name.trim()][0]?.toUpperCase() ?? '';
    const el = h('span', { class: `avatar avatar-${size} avatar-initial`, style: { background: color } });
    if (letter) el.textContent = letter;
    else el.innerHTML = LINE_ICONS['👥'];
    return el;
  }
  return h('span', { class: `avatar avatar-${size}`, style: { background: color } }, avatar);
}

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];

/** A grown-ups question: a multiplication written in words, e.g. "fourteen times seven". */
export function gateQuestion(rng: () => number = Math.random): { text: string; answer: number } {
  const a = 12 + Math.floor(rng() * 8);
  const b = 3 + Math.floor(rng() * 7);
  return { text: `${TEENS[a - 10]} times ${ONES[b]}`, answer: a * b };
}

/**
 * "Grown-ups only" gate, in front of anything a child should not do alone (signing in,
 * buying, settings). The app stores ask for a question a young child can't answer, so it is a
 * multiplication written in words. Three wrong answers close it.
 */
export function parentGate(onPass: () => void): void {
  // The grown-up edition is not a children's app: there is nobody to keep out.
  if (grownUp()) {
    onPass();
    return;
  }
  let q = gateQuestion();
  let tries = 0;
  const ask = h('p', { class: 'gate-q' });
  const input = h('input', {
    class: 'name-input text-input gate-input',
    type: 'text',
    inputmode: 'numeric',
    autocomplete: 'off',
    'aria-label': 'Answer',
    maxlength: '4',
  }) as HTMLInputElement;
  const note = h('p', { class: 'note gate-note', role: 'status' });
  const show = () => {
    ask.replaceChildren('What is ', h('b', null, q.text), '?');
    input.value = '';
  };
  let close = () => {};
  const check = () => {
    if (Number(input.value.trim()) === q.answer) {
      sfx.select();
      close();
      onPass();
      return;
    }
    tries++;
    replay(input, 'shake');
    if (tries >= 3) {
      close();
      toast('That was not it. Ask a grown-up to help.', 3200);
      return;
    }
    note.textContent = 'Not quite. Try this one.';
    q = gateQuestion();
    show();
    input.focus();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    // Closing hands the focus back to the button that opened the gate: without this the same
    // press of Enter would go on to press that button, and open a new gate.
    e.preventDefault();
    check();
  });
  const content = h(
    'div',
    { class: 'gate' },
    h('p', null, 'This part is for grown-ups. Type the answer in numbers.'),
    ask,
    h('div', { class: 'row-buttons' }, input, button('OK', check, { class: 'btn-primary', sound: 'none' })),
    note,
  );
  show();
  close = sheet(content, { title: '👨‍👩‍👧 Grown-ups only' });
  setTimeout(() => input.focus(), 350);
}

export function confirmSheet(title: string, message: string, confirmLabel: string, onConfirm: () => void): void {
  let close = () => {};
  const body = h(
    'div',
    { class: 'confirm' },
    h('p', null, message),
    h(
      'div',
      { class: 'row-buttons' },
      button('Cancel', () => close(), { class: 'btn-ghost', sound: 'back' }),
      button(confirmLabel, () => {
        close();
        onConfirm();
      }, { class: 'btn-danger' }),
    ),
  );
  close = sheet(body, { title });
}

/** Days played, days in a row and perfect quizzes, at the top of the awards. */
export function habitRow(stats: PlayerStats): HTMLElement {
  const n = habitCounts(stats);
  const box = (icon: string, value: number, label: string, note = '') =>
    h(
      'div',
      { class: 'card habit' },
      h('span', { class: 'habit-icon', 'aria-hidden': 'true' }, icon),
      h('b', { class: 'habit-count' }, String(value)),
      h('span', { class: 'habit-label' }, label),
      note ? h('span', { class: 'habit-note' }, note) : null,
    );
  return h(
    'div',
    { class: 'habits' },
    box('📅', n.days, n.days === 1 ? 'day played' : 'days played'),
    box('🔥', n.streak, 'day streak', n.bestStreak > n.streak ? `Best ${n.bestStreak}` : ''),
    box(grownUp() ? '🎯' : '💯', n.perfect, n.perfect === 1 ? 'perfect quiz' : 'perfect quizzes'),
  );
}
