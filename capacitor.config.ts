import type { CapacitorConfig } from '@capacitor/cli';

// Wraps the web game (the dist folder) in a native iPhone app.
// See README "iPhone app" for how to build it in Xcode.
//
// VITE_EDITION=grownup builds the grown-up edition's app instead (see README "Two editions"
// and scripts/ios-edition.mjs, which gives the Xcode project the same name and bundle ID).
const grownup = process.env.VITE_EDITION === 'grownup';
const background = grownup ? '#f5f3ee' : '#1b2a6b';

const config: CapacitorConfig = {
  // The bundle ID is permanent once the app is on the App Store: change it here first if you want another.
  appId: grownup ? 'com.mikemadaniai.globehopper.atlas' : 'com.mikemadaniai.globehopper',
  appName: grownup ? 'Atlas' : 'Globe Hopper',
  webDir: 'dist',
  backgroundColor: background,
  ios: {
    contentInset: 'never',
    backgroundColor: background,
    // Children should stay inside the game: no rubber-band scrolling, no link previews.
    scrollEnabled: false,
    allowsLinkPreview: false,
  },
};

export default config;
