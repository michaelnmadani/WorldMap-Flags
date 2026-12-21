// Where the game is running: the iPhone or Android app, or the website.
// The website is the free version: no Challenges and no signing in to the community.
import { Capacitor } from '@capacitor/core';
import { store } from './store';

/** True in the iPhone and Android apps. (The browser tests set `__GH_APP__` to try the app's screens.) */
export function isApp(): boolean {
  return Capacitor.isNativePlatform() || (globalThis as { __GH_APP__?: boolean }).__GH_APP__ === true;
}

/** True in the Android apps. (The browser tests set `__GH_ANDROID__`, together with `__GH_APP__`.) */
export function isAndroidApp(): boolean {
  return Capacitor.getPlatform() === 'android' || (globalThis as { __GH_ANDROID__?: boolean }).__GH_ANDROID__ === true;
}

/** The signed-in grown-up's account has the Explorer Pass for free (the family's own account, gifts). */
export function accountUnlocked(): boolean {
  return !!store.data.accountUnlock;
}

// What the Explorer Pass opens, and buying it: see ./pass.ts.
