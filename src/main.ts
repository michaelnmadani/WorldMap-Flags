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
import { loadWorld } from './ui/world';
import { splashScreen } from './ui/screens/splash';
import { playersScreen } from './ui/screens/players';
import { homeScreen } from './ui/screens/home';
import { setupScreen } from './ui/screens/setup';
import { gameScreen } from './ui/screens/game';
import { resultsScreen } from './ui/screens/results';
import { scoresScreen } from './ui/screens/scores';
import { passportScreen } from './ui/screens/passport';
import { stickersScreen } from './ui/screens/stickers';
import { exploreScreen } from './ui/screens/explore';
import { settingsScreen } from './ui/screens/settings';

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
  app.register('game', gameScreen);
  app.register('results', resultsScreen);
  app.register('scores', scoresScreen);
  app.register('passport', passportScreen);
  app.register('stickers', stickersScreen);
  app.register('explore', exploreScreen);
  app.register('settings', settingsScreen);

  installAudioUnlock(() => {
    narrator.unlockDeviceVoice();
    applySettings();
  });
  store.subscribe(applySettings);
  applySettings();
  void narrator.init();
  void loadExtraFacts();
  void loadWorld().catch((err) => console.error('map data failed to load', err));

  // Keep iOS from bouncing/zooming the whole page.
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

  app.go('splash');

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => {
        void navigator.storage?.persist?.().catch(() => {});
      })
      .catch(() => {
        /* offline support unavailable (e.g. inside a preview frame) */
      });
  }
}

boot();
