// Android's Back button (or swipe from the edge). It does what the back or close button on the
// screen would do: closes a window that is open, leaves a card, asks before leaving a game, goes
// back a screen. On the first screens it puts the app away, as Android apps do, without ending it.
import { Capacitor } from '@capacitor/core';
import { testSwitch } from '../core/hooks';
import { app } from './app';

const press = (el: HTMLElement) => el.click();

/** Goes back one step. False when there is nowhere to go back to. */
export function stepBack(): boolean {
  // A window on top of everything. (Tapping beside it is how it closes; some must be answered.)
  const sheets = document.querySelectorAll<HTMLElement>('.sheet-backdrop.open');
  const top = sheets[sheets.length - 1];
  if (top) {
    top.dispatchEvent(new PointerEvent('pointerdown', { bubbles: false }));
    return true;
  }
  const screens = document.querySelectorAll<HTMLElement>('.stage > .screen');
  const screen = screens[screens.length - 1];
  const button = (selector: string) => screen?.querySelector<HTMLElement>(selector) ?? null;
  const card = button('.show > .card-close');
  if (card) {
    press(card);
    return true;
  }
  const quit = button('.quit-btn');
  if (quit) {
    press(quit);
    return true;
  }
  const back = button('.topbar .icon-btn[aria-label="Back"]');
  if (back) {
    press(back);
    return true;
  }
  if (app.screenName === 'results') {
    app.go('home', {}, { replace: true });
    return true;
  }
  if (app.screenName === 'players') {
    app.back('splash');
    return true;
  }
  return false;
}

export function installAndroidBack(): void {
  // Lets the browser tests press it.
  if (testSwitch('__GH_ANDROID__')) Object.assign(window, { __ghBack: stepBack });
  if (Capacitor.getPlatform() !== 'android') return;
  void import('@capacitor/app').then(({ App }) =>
    App.addListener('backButton', () => {
      if (!stepBack()) void App.minimizeApp();
    }),
  );
}
