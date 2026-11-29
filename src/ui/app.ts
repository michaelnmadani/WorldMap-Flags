// App shell: switches between screens and shows Poppy's caption bubble.
import { narrator } from '../audio/voice';
import { h } from './dom';
import { poppySvg } from './mascot';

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
  | 'game'
  | 'results'
  | 'scores'
  | 'passport'
  | 'stickers'
  | 'explore'
  | 'settings';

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
    this.stage = h('div', { class: 'stage' });
    this.captionText = h('div', { class: 'caption-text' });
    const face = h('div', { class: 'caption-face' });
    face.appendChild(poppySvg());
    this.captionEl = h('div', { class: 'caption', 'aria-live': 'polite' }, face, this.captionText);
    root.append(this.stage, this.captionEl);
    narrator.onCaption((text) => {
      if (text) {
        this.captionText.textContent = text;
        this.captionEl.classList.add('show');
      } else {
        this.captionEl.classList.remove('show');
      }
      document.querySelectorAll('.poppy').forEach((p) => p.classList.toggle('talking', !!text));
    });
  }

  register(name: ScreenName, factory: Factory): void {
    this.factories.set(name, factory);
  }

  get screenName(): ScreenName | null {
    return this.currentName;
  }

  go(name: ScreenName, params?: unknown, opts: { back?: boolean; replace?: boolean } = {}): void {
    const factory = this.factories.get(name);
    if (!factory) throw new Error(`unknown screen ${name}`);
    const prev = this.current;
    if (prev) {
      prev.leave?.();
      const old = prev.el;
      old.classList.add(opts.back ? 'leave-back' : 'leave');
      old.style.pointerEvents = 'none';
      setTimeout(() => old.remove(), 320);
    }
    if (!opts.back && !opts.replace && this.currentName && this.currentName !== name) {
      this.history.push({ name: this.currentName, params: this.lastParams });
      if (this.history.length > 20) this.history.shift();
    }
    const screen = factory(params ?? {});
    this.current = screen;
    this.currentName = name;
    this.lastParams = params;
    screen.el.classList.add('screen', `screen-${name}`, opts.back ? 'enter-back' : 'enter');
    this.root.dataset.captions = screen.captions ?? 'bottom';
    this.root.dataset.screen = name;
    this.stage.appendChild(screen.el);
    requestAnimationFrame(() => screen.enter?.());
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

export const app = new App();
