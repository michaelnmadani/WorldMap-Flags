// Turns the iPhone project into the grown-up edition's app ("Atlas") before it is built:
// its own name, bundle ID, icon and launch picture. The web code is the same; build it with
// VITE_EDITION=grownup first (npm run ios:sync:atlas does both).
//
// The kids' app is what is checked in. To go back to it: git checkout -- ios
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

export const ATLAS = {
  name: 'Atlas',
  // Permanent once the app is on the App Store: change it here first if you want another.
  bundleId: 'com.mikemadaniai.globehopper.atlas',
};

const app = 'ios/App/App';
const plist = `${app}/Info.plist`;
const project = 'ios/App/App.xcodeproj/project.pbxproj';

function replaceOnce(file, pattern, replacement, what) {
  const before = readFileSync(file, 'utf8');
  if (!pattern.test(before)) throw new Error(`${file}: could not find ${what}`);
  writeFileSync(file, before.replace(pattern, replacement));
}

replaceOnce(plist, /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/, `$1${ATLAS.name}$2`, 'the display name');
// The reasons iOS shows when the app asks for the microphone name the app: this one, not the kids' one.
replaceOnce(
  plist,
  /(UsageDescription<\/key>\s*<string>)([^<]*Globe Hopper[^<]*)(<\/string>)/g,
  (_, before, reason, after) => `${before}${reason.replaceAll('Globe Hopper', ATLAS.name)}${after}`,
  'the reasons for asking for the microphone',
);
replaceOnce(project, /PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${ATLAS.bundleId};`, 'the bundle ID');

copyFileSync('store/atlas/AppIcon-1024.png', `${app}/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`);
for (const f of readdirSync(`${app}/Assets.xcassets/Splash.imageset`)) {
  if (f.endsWith('.png')) copyFileSync('store/atlas/splash-2732.png', `${app}/Assets.xcassets/Splash.imageset/${f}`);
}

console.log(`iPhone project is now ${ATLAS.name} (${ATLAS.bundleId}). To undo: git checkout -- ios`);
