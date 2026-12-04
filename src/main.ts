import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import './styles/main.css';

import { audio, installAudioUnlock } from './audio/engine';
import { music } from './audio/music';
import { narrator } from './audio/voice';
import { store } from './core/store';
import { loadExtraFacts } from './core/facts';
import { app } from './ui/app';
import { toast } from './ui/components';
import { loadWorld } from './ui/world';
import { splashScreen } from './ui/screens/splash';
import { playersScreen } from './ui/screens/players';
import { homeScreen } from './ui/screens/home';
import { setupScreen } from './ui/screens/setup';
import { advancedScreen } from './ui/screens/advanced';
import { gameScreen } from './ui/screens/game';
import { resultsScreen } from './ui/screens/results';
import { scoresScreen } from './ui/screens/scores';
import { passportScreen } from './ui/screens/passport';
import { stickersScreen } from './ui/screens/stickers';
import { exploreScreen } from './ui/screens/explore';
import { settingsScreen } from './ui/screens/settings';
import { communityScreen } from './ui/screens/community';

export function applySettings(): void {
  const s = store.settings;
  audio.setSfxVolume(s.sfxVolume, s.sfx);
  audio.setMusicVolume(s.musicVolume, s.music);
  document.documentElement.classList.toggle('reduce-motion', s.reduceMotion);
  document.documentElement.classList.toggle('big-text', s.bigText);
  if (audio.ready) {
    if (s.music && !music.playing) music.start(app.screenName === 'game' ? 'game' : 'menu');
    if (!s.music && music.playing) music.stop();
  }
}

function boot(): void {
  const root = document.getElementById('app')!;
  app.mount(root);
  app.register('splash', splashScreen);
  app.register('players', playersScreen);
  app.register('home', homeScreen);
  app.register('setup', setupScreen);
  app.register('advanced', advancedScreen);
  app.register('game', gameScreen);
  app.register('results', resultsScreen);
  app.register('scores', scoresScreen);
  app.register('passport', passportScreen);
  app.register('stickers', stickersScreen);
  app.register('explore', exploreScreen);
  app.register('settings', settingsScreen);
  app.register('community', communityScreen);

  installAudioUnlock(() => {
    narrator.unlockDeviceVoice();
    applySettings();
  });
  store.subscribe(applySettings);
  applySettings();
  void narrator.init();
  void loadExtraFacts();
  void loadWorld().catch((err) => console.error('map data failed to load', err));

  // Phones held sideways get a "turn me upright" card: the game is laid out for portrait.
  // (Checked from the device's own orientation, so an on-screen keyboard can't trigger it.)
  const sideways = () => {
    const type = screen.orientation?.type ?? (Math.abs(Number((window as unknown as { orientation?: number }).orientation ?? 0)) === 90 ? 'landscape' : 'portrait');
    const phone = navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse)').matches;
    document.documentElement.classList.toggle('sideways', phone && type.startsWith('landscape') && window.innerHeight < 520);
  };
  window.addEventListener('resize', sideways);
  window.addEventListener('orientationchange', sideways);
  sideways();

  // Keep iOS from bouncing/zooming the whole page.
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

  app.go('splash');

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    keepUpToDate();
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        void navigator.storage?.persist?.().catch(() => {});
        // An installed app is rarely launched fresh: phones keep it alive in the background
        // for days. So look for a new version every time it comes back to the front.
        let lastCheck = Date.now();
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState !== 'visible' || Date.now() - lastCheck < 60_000) return;
          lastCheck = Date.now();
          void reg.update().catch(() => {});
        });
      })
      .catch(() => {
        /* offline support unavailable (e.g. inside a preview frame) */
      });
  }
}

const UPDATED_KEY = 'gh-updated';

/**
 * When a new version has been downloaded and has taken over, switch to it by reloading,
 * but only on the splash or home screen so a game is never interrupted.
 */
function keepUpToDate(): void {
  const sw = navigator.serviceWorker;
  // No controller yet means this is the very first visit: nothing older to replace.
  let installed = !!sw.controller;
  let ready = false;
  const quiet = (name: string | null) => name === 'splash' || name === 'home';
  const apply = () => {
    if (!ready || !quiet(app.screenName)) return;
    ready = false;
    try {
      // Never reload twice in a row, whatever happens.
      const last = Number(sessionStorage.getItem(UPDATED_KEY) ?? 0);
      if (Date.now() - last < 30_000) return;
      sessionStorage.setItem(UPDATED_KEY, String(Date.now()));
    } catch {
      return;
    }
    location.reload();
  };
  sw.addEventListener('controllerchange', () => {
    if (!installed) {
      installed = true;
      return;
    }
    ready = true;
    apply();
  });
  app.onScreen(() => apply());
  try {
    const last = Number(sessionStorage.getItem(UPDATED_KEY) ?? 0);
    if (last && Date.now() - last < 15_000) setTimeout(() => toast('✨ Updated to the newest version!', 3200), 600);
  } catch {
    /* private mode: no message, the update still applied */
  }
}

boot();
