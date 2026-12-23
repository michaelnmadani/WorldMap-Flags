// Lands of Milk and Honey starts here: its typefaces, its look and its own screens.
// Fetched only on its own page (see main.ts), so the other editions never load any of it.
import '@fontsource/young-serif/latin-400.css';
import '@fontsource/source-serif-4/latin-400.css';
import '@fontsource/source-serif-4/latin-400-italic.css';
import '../styles/bible.css';
import { editionInfo } from '../core/bridge';
import { store } from '../core/store';
import { app } from '../ui/app';
import { loadBibleMap, loadGround } from './map';
import { PLACES } from './places';
import { awardsScreen } from './screens/awards';
import { exploreScreen } from './screens/explore';
import { gameScreen } from './screens/game';
import { homeScreen } from './screens/home';
import { journeyScreen } from './screens/journey';
import { journeysScreen } from './screens/journeys';
import { placesScreen } from './screens/places';
import { resultsScreen } from './screens/results';
import { scoresScreen } from './screens/scores';
import { setupScreen } from './screens/setup';
import { splashScreen } from './screens/splash';

export function registerBible(): void {
  editionInfo.placeTotal = PLACES.length;
  // The players and settings screens are shared with the other editions; the rest are its own.
  app.register('splash', splashScreen);
  app.register('home', homeScreen);
  app.register('setup', setupScreen);
  app.register('game', gameScreen);
  app.register('results', resultsScreen);
  app.register('scores', scoresScreen);
  app.register('passport', placesScreen);
  app.register('stickers', awardsScreen);
  app.register('explore', exploreScreen);
  app.register('journeys', journeysScreen);
  app.register('journey', journeyScreen);
  // Start unrolling the map straight away.
  void loadBibleMap()
    .then(() => (store.settings.showGround ? loadGround() : null))
    .catch(() => {});
}
