// App shell: switches between screens and shows Poppy's caption bubble.
import { narrator } from '../audio/voice';
import { store } from '../core/store';
import { brand } from '../core/edition';
import { h } from './dom';

export interface Screen {
  el: HTMLElement;
  /** called after the screen is in the DOM */
  enter?(): void;
  /** called before the screen is removed */
  leave?(): void;
  /** where captions should appear on this screen */
  captions?: 'top' | 'bottom' | 'none';
}

export type ScreenName =
  | 'splash'
  | 'players'
  | 'home'
  | 'setup'
  | 'advanced'
  | 'game'
  | 'results'
  | 'scores'
  | 'passport'
  | 'stickers'
  | 'explore'
  | 'settings'
  | 'community'
  | 'pass'
  // The Bible edition: the list of journeys, and one journey followed on the map.
  | 'journeys'
  | 'journey';

type Factory = (params: any) => Screen;

class App {
  root!: HTMLElement;
  private stage!: HTMLElement;
  private captionEl!: HTMLElement;
  private captionText!: HTMLElement;
  private current: Screen | null = null;
  private currentName: ScreenName | null = null;
  private factories = new Map<ScreenName, Factory>();
  private history: { name: ScreenName; params: unknown }[] = [];

  mount(root: HTMLElement): void {
    this.root = root;
    this.stage = h('main', { class: 'stage' });
    this.captionText = h('div', { class: 'caption-text' });
    this.captionEl = h('div', { class: 'caption', 'aria-live': 'polite' }, this.captionText);
    root.append(this.stage, this.captionEl);
    narrator.onCaption((text) => {
      if (text) {
        this.captionText.textContent = text;
        this.captionEl.classList.add('show');
      } else {
        this.captionEl.classList.remove('show');
      }
    });
    narrator.onTalk((on) => {
      document.querySelectorAll('.poppy').forEach((p) => p.classList.toggle('talking', on));
    });
  }

  register(name: ScreenName, factory: Factory): void {
    this.factories.set(name, factory);
  }

  get screenName(): ScreenName | null {
    return this.currentName;
  }

  private watchers: ((name: ScreenName) => void)[] = [];

  /** Called every time a screen opens. */
  onScreen(cb: (name: ScreenName) => void): void {
    this.watchers.push(cb);
  }

  go(name: ScreenName, params?: unknown, opts: { back?: boolean; replace?: boolean } = {}): void {
    const factory = this.factories.get(name);
    if (!factory) throw new Error(`unknown screen ${name}`);
    // Another tab may have saved something since (see store.ts). A screen handed its data keeps to it.
    if (['splash', 'players', 'home', 'scores'].includes(name)) store.refresh();
    const prev = this.current;
    if (prev) {
      prev.leave?.();
      const old = prev.el;
      old.classList.add(opts.back ? 'leave-back' : 'leave');
      old.style.pointerEvents = 'none';
      // On its way out: no longer there for the keyboard or a screen reader either.
      old.setAttribute('inert', '');
      setTimeout(() => old.remove(), 320);
    }
    if (!opts.back && !opts.replace && this.currentName && this.currentName !== name) {
      // One-time parameters (like the hello on Home) must not replay when coming Back.
      const kept = this.lastParams && typeof this.lastParams === 'object' ? { ...(this.lastParams as object), greet: undefined } : this.lastParams;
      this.history.push({ name: this.currentName, params: kept });
      if (this.history.length > 20) this.history.shift();
    }
    // A screen that cannot open must not leave an empty page with no way on.
    let screen: Screen;
    try {
      screen = factory(params ?? {});
    } catch (e) {
      console.error(e);
      screen = stuck();
    }
    this.current = screen;
    this.currentName = name;
    this.lastParams = params;
    screen.el.classList.add('screen', `screen-${name}`, opts.back ? 'enter-back' : 'enter');
    this.root.dataset.captions = screen.captions ?? 'bottom';
    this.root.dataset.screen = name;
    // A new screen ignores touches while it slides in, so the second half of a double-tap
    // can't press whatever happens to appear under the finger.
    screen.el.style.pointerEvents = 'none';
    setTimeout(() => {
      if (this.current === screen) screen.el.style.pointerEvents = '';
    }, 320);
    this.stage.appendChild(screen.el);
    // Tab starts at the top of the new screen, and a screen reader says which one it is.
    const title = screen.el.querySelector('h1')?.textContent?.trim();
    screen.el.setAttribute('role', 'group');
    screen.el.setAttribute('aria-label', title || brand().name);
    screen.el.tabIndex = -1;
    if (!document.querySelector('.sheet-backdrop.open')) screen.el.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (this.current === screen) screen.enter?.();
    });
    for (const cb of this.watchers) cb(name);
  }

  private lastParams: unknown;

  back(fallback: ScreenName = 'home'): void {
    const prev = this.history.pop();
    if (prev) this.go(prev.name, prev.params, { back: true });
    else this.go(fallback, undefined, { back: true });
  }

  clearHistory(): void {
    this.history = [];
  }
}

/** Shown in place of a screen that failed to open: says so, and starts the app again. */
function stuck(): Screen {
  return {
    el: h(
      'section',
      { class: 'stuck' },
      h(
        'div',
        { class: 'empty' },
        h('h1', {}, 'Something went wrong'),
        h('p', {}, 'This screen could not open. Starting again usually puts it right.'),
        h('button', { class: 'btn btn-primary', type: 'button', onclick: () => location.reload() }, h('span', { class: 'btn-label' }, 'Start again')),
      ),
    ),
    captions: 'none',
  };
}

export const app = new App();
