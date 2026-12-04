import type { CapacitorConfig } from '@capacitor/cli';

// Wraps the web game (the dist folder) in a native iPhone app.
// See README "iPhone app" for how to build it in Xcode.
const config: CapacitorConfig = {
  // The bundle ID is permanent once the app is on the App Store: change it here first if you want another.
  appId: 'com.mikemadaniai.globehopper',
  appName: 'Globe Hopper',
  webDir: 'dist',
  backgroundColor: '#1b2a6b',
  ios: {
    contentInset: 'never',
    backgroundColor: '#1b2a6b',
    // Children should stay inside the game: no rubber-band scrolling, no link previews.
    scrollEnabled: false,
    allowsLinkPreview: false,
  },
};

export default config;
