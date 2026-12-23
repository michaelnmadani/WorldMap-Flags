import type { CapacitorConfig } from '@capacitor/cli';

// Wraps the web game (the dist folder) in native iPhone and Android apps.
// See README "iPhone app" and "Android apps" for how to build them.
//
// VITE_EDITION chooses which edition's app to build: the kids' (the default), grownup (Atlas) or
// bible (Lands of Milk and Honey, Android only so far). The names and IDs here match scripts/ios-edition.mjs
// on iPhone and the flavours in android/app/build.gradle on Android.
const APPS = {
  kids: { appId: 'com.mikemadaniai.globehopper', appName: 'Globe Hopper', background: '#1b2a6b' },
  grownup: { appId: 'com.mikemadaniai.globehopper.atlas', appName: 'Atlas', background: '#06113c' },
  // (Its ID keeps the app's first name, Footprints: nobody sees it, and a new one would be a new app without the player's progress.)
  bible: { appId: 'com.mikemadaniai.globehopper.footprints', appName: 'Milk & Honey', background: '#fff4da' },
};
const edition = process.env.VITE_EDITION === 'grownup' || process.env.VITE_EDITION === 'bible' ? process.env.VITE_EDITION : 'kids';
const { appId, appName, background } = APPS[edition];

// Lands of Milk and Honey listens to nothing and sells nothing, so it has no microphone or billing permission.
const microphoneAndShop = ['@capacitor-community/speech-recognition', '@capgo/native-purchases'];

const config: CapacitorConfig = {
  // The bundle ID is permanent once the app is on the App Store: change it here first if you want another.
  appId,
  appName,
  webDir: 'dist',
  backgroundColor: background,
  ios: {
    contentInset: 'never',
    backgroundColor: background,
    // Children should stay inside the game: no rubber-band scrolling, no link previews.
    scrollEnabled: false,
    allowsLinkPreview: false,
    includePlugins: ['@capacitor-community/speech-recognition', '@capacitor/haptics', '@capgo/native-purchases'],
  },
  android: {
    backgroundColor: background,
    // The Back button and a spoken voice need a plugin on Android (iPhone web views have a voice of their own).
    includePlugins: ['@capacitor/app', '@capacitor/haptics', '@capacitor-community/text-to-speech', ...(edition === 'bible' ? [] : microphoneAndShop)],
  },
  plugins: {
    // White clock and battery at the top of the screen: every edition has a strong colour there.
    SystemBars: { style: 'DARK' },
  },
};

export default config;
