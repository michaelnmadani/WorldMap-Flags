// The lie of the land, written on the maps: mountains, valleys, plains, deserts and rivers.
// Names are the Bible's where it has one, otherwise the ones in use today. `angle` turns a name to run along
// a range or a valley (degrees, clockwise). `show` is as in labels.ts. The
// ones marked `first` are written before the names of the lesser-known places, which then keep clear of them.
import type { MapLabel } from '../labels';

const both = 'both' as const;

export const FEATURES: MapLabel[] = [
  // Mountains, seen from afar
  { text: 'Taurus Mountains', ll: [33.4, 37.2], kind: 'range', t: both, show: [420, 3400], size: 12.5, angle: -12, first: true, on: 'land' },
  { text: 'Zagros Mountains', ll: [48.3, 33.4], kind: 'range', t: both, show: [600, 5200], size: 12.5, angle: 42, first: true, on: 'land' },
  { text: 'Caucasus Mountains', ll: [44.0, 42.8], kind: 'range', t: both, show: [900, 4200], size: 12, angle: 24, on: 'land' },
  { text: 'Pontic Mountains', ll: [38.6, 40.55], kind: 'range', t: both, show: [450, 2200], size: 11.5, on: 'land' },
  { text: 'Alps', ll: [10.2, 46.5], kind: 'range', t: both, show: [600, 5200], size: 12.5, on: 'land' },
  { text: 'Apennines', ll: [13.0, 42.95], kind: 'range', t: both, show: [350, 1900], size: 11.5, angle: 42, on: 'land' },
  { text: 'Pindus Mountains', ll: [21.2, 39.75], kind: 'range', t: both, show: [260, 1500], size: 11, angle: 62, on: 'land' },
  { text: 'Balkan Mountains', ll: [24.9, 42.75], kind: 'range', t: both, show: [450, 1900], size: 11, on: 'land' },
  { text: 'Atlas Mountains', ll: [-4.2, 32.6], kind: 'range', t: both, show: [700, 5200], size: 12, angle: -28, on: 'land' },
  { text: 'Ethiopian Highlands', ll: [38.6, 11.6], kind: 'range', t: both, show: [800, 4200], size: 12, on: 'land' },
  { text: 'Mountains of Sinai', ll: [33.95, 28.75], kind: 'range', t: both, show: [180, 1100], size: 11, first: true, on: 'land' },

  // Mountains of the Holy Land and its neighbours
  { text: 'Anti-Lebanon Mountains', ll: [36.33, 33.78], kind: 'range', t: both, show: [90, 520], size: 11, angle: -47, on: 'land' },
  { text: 'Hills of Galilee', ll: [35.36, 32.97], kind: 'range', t: both, show: [30, 170], size: 10.5, on: 'land' },
  { text: 'Hill country of Ephraim', ll: [35.2, 32.08], kind: 'range', t: both, show: [30, 300], size: 10.5, first: true, on: 'land' },
  { text: 'Hill country of Judah', ll: [35.06, 31.5], kind: 'range', t: both, show: [30, 300], size: 10.5, angle: -65, first: true, on: 'land' },
  { text: 'Mountains of Seir', ll: [35.52, 30.25], kind: 'range', t: both, show: [70, 620], size: 11, angle: -76, on: 'land' },

  // Single peaks
  { text: 'Mount Ebal', ll: [35.273, 32.234], kind: 'peak', t: both, show: [0, 150], size: 11.5, on: 'land' },
  { text: 'Hill of Moreh', ll: [35.355, 32.62], kind: 'peak', t: both, show: [0, 150], size: 11.5, on: 'land' },
  { text: 'Mount Casius', ll: [35.97, 35.952], kind: 'peak', t: both, show: [0, 700], size: 11.5, on: 'land' },
  { text: 'Mount Olympus', ll: [22.35, 40.085], kind: 'peak', t: both, show: [0, 1300], size: 11.5, on: 'land' },
  { text: 'Mount Parnassus', ll: [22.622, 38.536], kind: 'peak', t: both, show: [0, 600], size: 11.5, on: 'land' },
  { text: 'Mount Ida', ll: [24.771, 35.226], kind: 'peak', t: both, show: [0, 600], size: 11.5, on: 'land' },
  { text: 'Mount Etna', ll: [14.995, 37.75], kind: 'peak', t: both, show: [0, 1300], size: 11.5, on: 'land' },
  { text: 'Mount Vesuvius', ll: [14.426, 40.821], kind: 'peak', t: both, show: [0, 900], size: 11.5, on: 'land' },
  { text: 'Mount Argaeus', ll: [35.447, 38.531], kind: 'peak', t: both, show: [0, 1300], size: 11.5, on: 'land' },

  // Valleys and plains
  { text: 'Jordan Valley', ll: [35.5, 32.02], kind: 'plain', t: both, show: [30, 330], size: 11, angle: -84, first: true, on: 'land' },
  { text: 'Jezreel Valley', ll: [35.27, 32.59], kind: 'plain', t: both, show: [30, 330], size: 11, first: true, on: 'land' },
  { text: 'Plain of Sharon', ll: [34.88, 32.33], kind: 'plain', t: both, show: [40, 380], size: 11, angle: -76, first: true, on: 'land' },
  { text: 'The Shephelah', ll: [34.88, 31.62], kind: 'plain', t: both, show: [30, 260], size: 11, angle: -62, first: true, on: 'land' },
  { text: 'Valley of Lebanon', ll: [36.02, 33.84], kind: 'plain', t: both, show: [60, 330], size: 10.5, angle: -52, on: 'land' },
  { text: 'The Arabah', ll: [35.17, 30.35], kind: 'plain', t: both, show: [60, 700], size: 11.5, angle: -76, first: true, on: 'land' },
  { text: 'Nile Delta', ll: [31.05, 30.95], kind: 'plain', t: both, show: [180, 1700], size: 11.5, on: 'land' },
  { text: 'Plain of Shinar', ll: [44.9, 32.75], kind: 'plain', t: both, show: [350, 2200], size: 11.5, angle: 32, on: 'land' },

  // Deserts
  { text: 'Wilderness of Judea', ll: [35.3, 31.42], kind: 'desert', t: both, show: [30, 260], size: 10.5, angle: -76, first: true, on: 'land' },
  { text: 'Negev', ll: [34.85, 30.75], kind: 'desert', t: 'nt', only: true, show: [60, 620], size: 11.5, on: 'land' },
  { text: 'Syrian Desert', ll: [38.9, 32.9], kind: 'desert', t: both, show: [380, 3600], size: 12.5, first: true, on: 'land' },
  { text: 'Arabian Desert', ll: [46.2, 21.4], kind: 'desert', t: both, show: [900, 5200], size: 13, on: 'land' },
  { text: 'Libyan Desert', ll: [25.4, 26.6], kind: 'desert', t: both, show: [800, 5200], size: 13, on: 'land' },
  { text: 'Eastern Desert', ll: [32.9, 27.2], kind: 'desert', t: both, show: [380, 1900], size: 11.5, angle: 58, on: 'land' },
  { text: 'Wilderness of Paran', ll: [34.3, 30.1], kind: 'desert', t: both, show: [120, 900], size: 11, on: 'land' },

  // Water: rivers and gulfs the map does not name otherwise
  { text: 'Jabbok', ll: [35.78, 32.2], kind: 'sea', t: both, show: [0, 260], size: 11 },
  { text: 'Yarmuk', ll: [35.8, 32.73], kind: 'sea', t: both, show: [0, 260], size: 11 },
  { text: 'Arnon', ll: [35.76, 31.48], kind: 'sea', t: both, show: [0, 260], size: 11 },
  { text: 'Zered', ll: [35.74, 30.98], kind: 'sea', t: both, show: [0, 260], size: 11 },
  { text: 'Kishon', ll: [35.13, 32.7], kind: 'sea', t: both, show: [0, 170], size: 11 },
  { text: 'Gulf of\nSuez', ll: [32.95, 29.05], kind: 'sea', t: both, show: [180, 1300], size: 11, on: 'water' },
  { text: 'Gulf of\nAqaba', ll: [34.72, 28.85], kind: 'sea', t: both, show: [180, 1300], size: 11, on: 'water' },
];
