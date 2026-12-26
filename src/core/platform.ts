// Where the game is running: the iPhone or Android app, or the website.
// The website is the free version: one Beat the Clock round a day, and the other Challenges only
// described. (The community is switched off everywhere for now: see ../community/config.ts.)
import { Capacitor } from '@capacitor/core';
import { communityShown } from '../community/config';
import { testSwitch } from './hooks';
import { store } from './store';

/** True in the iPhone and Android apps. (The browser tests set `__GH_APP__` to try the app's screens.) */
export function isApp(): boolean {
  return Capacitor.isNativePlatform() || testSwitch('__GH_APP__') === true;
}

/** True in the Android apps. (The browser tests set `__GH_ANDROID__`, together with `__GH_APP__`.) */
export function isAndroidApp(): boolean {
  return Capacitor.getPlatform() === 'android' || testSwitch('__GH_ANDROID__') === true;
}

/**
 * The signed-in grown-up's account has the Explorer Pass for free (the family's own account, gifts).
 * Only the community can say so, and only while it is switched on: a value left in a save is not enough.
 */
export function accountUnlocked(): boolean {
  return communityShown() && !!store.data.accountUnlock;
}

// What the Explorer Pass opens, and buying it: see ./pass.ts.
