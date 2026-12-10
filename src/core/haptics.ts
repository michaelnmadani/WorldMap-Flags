// Little buzzes you can feel: a tap on every button, a happy buzz for a right answer,
// a double buzz for a wrong one. Native haptics in the iPhone and Android apps;
// the vibration API on Android browsers (iPhone browsers have none, so nothing happens there).
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { store } from './store';

type Kind = 'tap' | 'success' | 'error' | 'bump';

const PATTERN: Record<Kind, number | number[]> = { tap: 8, bump: 18, success: [12, 60, 24], error: [30, 50, 30] };

let last = 0;

export function buzz(kind: Kind): void {
  if (!store.settings.haptics) return;
  const now = performance.now();
  if (kind === 'tap' && now - last < 60) return; // never a rattle
  last = now;
  try {
    if (Capacitor.isNativePlatform()) {
      if (kind === 'success') void Haptics.notification({ type: NotificationType.Success });
      else if (kind === 'error') void Haptics.notification({ type: NotificationType.Error });
      else void Haptics.impact({ style: kind === 'bump' ? ImpactStyle.Medium : ImpactStyle.Light });
    } else if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(PATTERN[kind]);
    }
  } catch {
    // Vibration is a nice extra; never let it break a tap.
  }
}

/** Whether this device can vibrate at all (the settings switch is hidden when it cannot). */
export function canBuzz(): boolean {
  return Capacitor.isNativePlatform() || typeof navigator.vibrate === 'function';
}
