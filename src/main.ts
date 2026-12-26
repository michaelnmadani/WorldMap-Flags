import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import './styles/main.css';
// The grown-up edition's typefaces and theme (only fetched and applied on its page).
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/source-serif-4/latin-600.css';
import './styles/grownup.css';

import { Capacitor } from '@capacitor/core';
import { installAndroidSpeech } from './audio/androidSpeech';
import { audio, installAudioUnlock } from './audio/engine';
import { music } from './audio/music';
import { narrator } from './audio/voice';
import { atlas, bible, brand, edition, grownUp } from './core/edition';
import { store } from './core/store';
import { loadExtraFacts } from './core/facts';
import { app } from './ui/app';
import { installAndroidBack, stepBack } from './ui/androidBack';
import { mountBackdrop } from './ui/backdrop';
import { loadRelief } from './ui/relief';
import { toast } from './ui/components';
import { startUpdater } from './ui/updater';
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
import { passScreen } from './ui/screens/pass';
import { startPass } from './core/pass';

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
  installAndroidSpeech();
  installAndroidBack();
  document.documentElement.classList.toggle('edition-grownup', grownUp());
  document.documentElement.classList.toggle('edition-bible', bible());
  document.documentElement.dataset.edition = edition();
  document.title = brand().name;
  const root = document.getElementById('app')!;
  app.mount(root);
  // Atlas plays in space: stars, and the Earth turning slowly behind the screens.
  if (atlas()) {
    mountBackdrop(root);
    // Ready before the first globe is, without holding up the title screen.
    setTimeout(() => store.settings.showGround && void loadRelief(), 2000);
  }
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
  app.register('pass', passScreen);

  installAudioUnlock(() => {
    narrator.unlockDeviceVoice();
    applySettings();
  });
  store.subscribe(applySettings);
  store.onSaveFailed = () => toast('This browser is not saving your progress. Its storage may be full or switched off.', 6000);
  // The player in this tab was deleted in another one: there is nobody here to play as now.
  store.onPlayerGone = () => {
    toast('This player was deleted in another tab.', 5000);
    app.clearHistory();
    app.go('players', undefined, { replace: true });
  };
  // Back from another tab that has saved something: show it straight away.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && (app.screenName === 'home' || app.screenName === 'players') && store.refresh()) app.go(store.player ? app.screenName : 'players', undefined, { replace: true });
  });
  // The phone's own "Reduce Motion" switch is followed whenever it is on, not only on the first day.
  const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const followCalm = () => {
    if (calm?.matches && !store.settings.reduceMotion) store.updateSettings({ reduceMotion: true });
    applySettings();
  };
  calm?.addEventListener?.('change', followCalm);
  followCalm();
  void narrator.init();
  // Lands of Milk and Honey has no countries, flags or Explorer Pass.
  if (!bible()) {
    void loadExtraFacts();
    // The Explorer Pass: ask the App Store what this Apple Account owns (the app only).
    void startPass();
    void loadWorld().catch((err) => console.error('map data failed to load', err));
  }

  // Escape does what the Back or close button on the screen would do.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || (e.target as Element | null)?.closest?.('select') || root.hasAttribute('inert')) return;
    stepBack();
  });

  // Phones held sideways get a "turn me upright" card: the game is laid out for portrait.
  // (Checked from the device's own orientation, so an on-screen keyboard can't trigger it.)
  const sideways = () => {
    const type = screen.orientation?.type ?? (Math.abs(Number((window as unknown as { orientation?: number }).orientation ?? 0)) === 90 ? 'landscape' : 'portrait');
    const phone = navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse)').matches;
    const on = phone && type.startsWith('landscape') && window.innerHeight < 520;
    document.documentElement.classList.toggle('sideways', on);
    // The card covers the game, so nothing under it may be reached by keyboard or screen reader.
    if (on) root.setAttribute('inert', '');
    else if (!document.querySelector('.update-gate.show')) root.removeAttribute('inert');
  };
  window.addEventListener('resize', sideways);
  window.addEventListener('orientationchange', sideways);
  sideways();

  // Two fingers on a globe or a map turn and zoom that, not the page. Anywhere else the page can be made bigger.
  document.addEventListener('gesturestart', (e) => {
    if ((e.target as Element | null)?.closest?.('canvas')) e.preventDefault();
  });
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

  const start = () => {
    app.go('splash');
    // The apps carry every file inside them. (Android's WebView would run the website's offline copy as well.)
    if ('serviceWorker' in navigator && import.meta.env.PROD && !Capacitor.isNativePlatform()) startUpdater();
  };
  if (!bible()) return start();
  // Lands of Milk and Honey brings its own screens (and its map and places), fetched only on its page.
  import('./bible/boot')
    .then((m) => {
      m.registerBible();
      start();
    })
    .catch((err) => {
      console.error('Lands of Milk and Honey failed to load', err);
      root.replaceChildren(Object.assign(document.createElement('p'), { className: 'load-error', textContent: 'Something went wrong while loading. Please check your connection and reload the page.' }));
    });
}

boot();
