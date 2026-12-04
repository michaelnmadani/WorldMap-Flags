// Reusable UI pieces: buttons, segmented pickers, toggles, sheets, toasts, flags.
import { sfx } from '../audio/sfx';
import { h, onTap } from './dom';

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
}

export function segmented<T>(
  options: SegOption<T>[],
  value: T,
  onChange: (v: T) => void,
  opts: { class?: string; name?: string } = {},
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
      { class: 'seg-btn', type: 'button', role: 'radio' },
      o.icon ? h('span', { class: 'seg-icon', 'aria-hidden': 'true' }, o.icon) : null,
      h('span', { class: 'seg-label' }, o.label),
      o.sub ? h('span', { class: 'seg-sub' }, o.sub) : null,
    );
    onTap(b, () => {
      sfx.select();
      select(o.value);
      onChange(o.value);
    });
    buttons.push(b);
    wrap.appendChild(b);
  }
  select(value);
  return wrap;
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
  input.addEventListener('input', () => onChange(Number(input.value) / 100));
  input.addEventListener('change', () => sfx.select());
  return h('div', { class: 'row' }, h('span', { class: 'row-label' }, label), input);
}

export function flagImg(src: string, alt: string, cls = ''): HTMLImageElement {
  const img = h('img', { class: `flag ${cls}`, src, alt, draggable: 'false', decoding: 'async' }) as HTMLImageElement;
  return img;
}

/** Bottom sheet / modal dialog. Returns a close function. */
export function sheet(
  content: HTMLElement,
  opts: { title?: string; onClose?: () => void; dismissable?: boolean; class?: string } = {},
): () => void {
  const backdrop = h('div', { class: 'sheet-backdrop' });
  const panel = h(
    'div',
    { class: `sheet ${opts.class ?? ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.title ?? 'Dialog' },
    opts.title ? h('h2', { class: 'sheet-title' }, opts.title) : null,
    content,
  );
  backdrop.appendChild(panel);
  document.getElementById('app')!.appendChild(backdrop);
  requestAnimationFrame(() => backdrop.classList.add('open'));
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    // Let taps go straight through while the sheet fades away.
    backdrop.style.pointerEvents = 'none';
    backdrop.classList.remove('open');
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
  const el = h('div', { class: `toast ${cls}` }, content);
  document.getElementById('app')!.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 400);
  }, ms);
}

export function stars(n: number, max = 3): HTMLElement {
  const wrap = h('span', { class: 'stars', 'aria-label': `${n} of ${max} stars` });
  for (let i = 0; i < max; i++) wrap.appendChild(h('span', { class: `star ${i < n ? 'on' : ''}` }, '★'));
  return wrap;
}

export function avatarBadge(avatar: string, color: string, size: 'sm' | 'md' | 'lg' = 'md'): HTMLElement {
  return h('span', { class: `avatar avatar-${size}`, style: { background: color } }, avatar);
}

/** "Grown-ups only" gate: hold the button for 2 seconds. */
export function parentGate(onPass: () => void): void {
  const bar = h('div', { class: 'hold-fill' });
  const hold = h('button', { class: 'btn btn-hold', type: 'button' }, bar, h('span', { class: 'btn-label' }, 'Press and hold'));
  let timer = 0;
  let raf = 0;
  let start = 0;
  const reset = () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(raf);
    bar.style.width = '0%';
  };
  const content = h(
    'div',
    { class: 'gate' },
    h('p', null, 'This part is for grown-ups. Press and hold the button for 2 seconds.'),
    hold,
  );
  const close = sheet(content, { title: '👨‍👩‍👧 Grown-ups only' });
  let pointer = -1;
  hold.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    // One finger at a time: a second touch must not leave an old timer running.
    reset();
    pointer = e.pointerId;
    start = performance.now();
    const anim = () => {
      const k = Math.min(1, (performance.now() - start) / 2000);
      bar.style.width = `${k * 100}%`;
      if (k < 1) raf = requestAnimationFrame(anim);
    };
    raf = requestAnimationFrame(anim);
    timer = window.setTimeout(() => {
      reset();
      if (!hold.isConnected) return;
      sfx.select();
      close();
      onPass();
    }, 2000);
  });
  const release = (e: PointerEvent) => {
    if (e.pointerId === pointer) reset();
  };
  hold.addEventListener('pointerup', release);
  hold.addEventListener('pointerleave', release);
  hold.addEventListener('pointercancel', release);
  hold.addEventListener('contextmenu', (e) => e.preventDefault());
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
