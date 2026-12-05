// Where the game is running: the iPhone or Android app, or the website.
// The website is the free version: no Challenges and no signing in to the community.
import { Capacitor } from '@capacitor/core';
import { store } from './store';

/** True in the iPhone and Android apps. (The browser tests set `__GH_APP__` to try the app's screens.) */
export function isApp(): boolean {
  return Capacitor.isNativePlatform() || (globalThis as { __GH_APP__?: boolean }).__GH_APP__ === true;
}

/** The signed-in grown-up's account has Challenges for free (the family's own account, gifts). */
export function accountUnlocked(): boolean {
  return !!store.data.accountUnlock;
}

/**
 * Whether Challenges (Beat the Clock and Pin Drop) can be played here. On the website they are
 * shown but locked. In the app they stay open until the paywall is wired up (see README,
 * "Paywall"); then this becomes: isApp() && (bought in the store || accountUnlocked()).
 */
export function challengesOpen(): boolean {
  return isApp();
}
