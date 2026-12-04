import { describe, expect, it } from 'vitest';
import { oceanAt } from '../../src/core/oceans';

describe('which ocean is that?', () => {
  const cases: [string, number, number, string][] = [
    ['middle of the Pacific', -150, 10, 'oceanPacific'],
    ['off Lima, Peru', -77.5, -12, 'oceanPacific'],
    ['off central Chile', -73, -33, 'oceanPacific'],
    ['off Guatemala', -91, 13.2, 'oceanPacific'],
    ['off El Salvador', -90, 12, 'oceanPacific'],
    ['Gulf of Panama', -79.5, 8.3, 'oceanPacific'],
    ['Gulf of California', -110, 25.5, 'oceanPacific'],
    ['off California', -125, 36, 'oceanPacific'],
    ['off Japan', 150, 35, 'oceanPacific'],
    ['South China Sea', 115, 15, 'oceanPacific'],
    ['off eastern Australia', 157, -30, 'oceanPacific'],
    ['Caribbean off Colón, Panama', -79.9, 9.6, 'seaCaribbean'],
    ['Caribbean off Bocas del Toro', -82, 9.5, 'seaCaribbean'],
    ['Caribbean off Honduras', -86, 16.5, 'seaCaribbean'],
    ['middle of the Caribbean', -75, 15, 'seaCaribbean'],
    ['Gulf of Mexico', -90, 25, 'oceanAtlantic'],
    ['Bay of Campeche', -94.5, 19.5, 'oceanAtlantic'],
    ['north of the Bahamas', -76, 28, 'oceanAtlantic'],
    ['off Brazil', -30, -15, 'oceanAtlantic'],
    ['north Atlantic', -40, 45, 'oceanAtlantic'],
    ['Bay of Biscay', -4, 45, 'oceanAtlantic'],
    ['off Argentina', -60, -42, 'oceanAtlantic'],
    ['off west Africa', -20, 10, 'oceanAtlantic'],
    ['Mediterranean', 18, 35, 'seaMediterranean'],
    ['Alboran Sea', -3, 36, 'seaMediterranean'],
    ['Black Sea', 34, 43, 'seaBlack'],
    ['Caspian Sea', 51, 42, 'seaCaspian'],
    ['Indian Ocean', 75, -10, 'oceanIndian'],
    ['off western Australia', 110, -28, 'oceanIndian'],
    ['Arabian Sea', 63, 15, 'oceanIndian'],
    ['Hudson Bay', -86, 60, 'oceanArctic'],
    ['north of Norway', 20, 75, 'oceanArctic'],
    ['near Antarctica', 0, -65, 'oceanSouthern'],
  ];
  for (const [name, lon, lat, want] of cases) {
    it(name, () => expect(oceanAt(lon, lat)).toBe(want));
  }
});
