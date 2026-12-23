// The names written across the map: lands and seas as each testament knew them.
// `show` is the range of scales a name appears at, as km across the shorter side of the map,
// so "EGYPT" is read on the whole sheet and "GALILEE" only once the Holy Land fills the view.
import type { Testament } from './types';

export interface MapLabel {
  text: string;
  ll: [number, number];
  /** Lands and seas; and the lie of the land (data/features.ts). */
  kind: 'land' | 'sea' | 'range' | 'peak' | 'plain' | 'desert';
  t: Testament | 'both';
  /** Only when that testament is shown on its own (JUDAH gives way to JUDEA when both are on). */
  only?: boolean;
  show: [number, number];
  size?: number;
  /** Turned this many degrees, to run along a range or a valley. */
  angle?: number;
  /** Written before the names of the lesser-known places. */
  first?: boolean;
  /** Never moved off the land, or off the water. */
  on?: 'land' | 'water';
}

const FAR: [number, number] = [900, 9000];
const MID: [number, number] = [260, 2600];
const NEAR: [number, number] = [0, 620];

export const MAP_LABELS: MapLabel[] = [
  // Seas
  { text: 'The Great Sea\n(Mediterranean)', ll: [19.5, 34.6], kind: 'sea', t: 'both', show: [1400, 9000], size: 15 },
  { text: 'The Great Sea', ll: [33.6, 32.7], kind: 'sea', t: 'both', show: [160, 1400], size: 13 },
  { text: 'Red Sea', ll: [37.2, 22.6], kind: 'sea', t: 'both', show: [700, 9000], size: 13 },
  { text: 'Black Sea', ll: [34.5, 43.3], kind: 'sea', t: 'both', show: [900, 9000], size: 13 },
  { text: 'Caspian\nSea', ll: [51.0, 41.6], kind: 'sea', t: 'both', show: [1200, 9000], size: 12 },
  { text: 'Persian Gulf', ll: [51.3, 27.2], kind: 'sea', t: 'both', show: [900, 9000], size: 12 },
  { text: 'Adriatic Sea', ll: [16.4, 42.9], kind: 'sea', t: 'nt', show: [500, 5000], size: 11.5 },
  { text: 'Aegean Sea', ll: [25.1, 38.9], kind: 'sea', t: 'nt', show: [300, 3200], size: 11.5 },
  { text: 'Sea of\nGalilee', ll: [35.59, 32.81], kind: 'sea', t: 'both', show: [0, 150], size: 11.5 },
  { text: 'Dead Sea', ll: [35.48, 31.5], kind: 'sea', t: 'nt', only: true, show: [0, 330], size: 11.5 },
  { text: 'Salt Sea', ll: [35.48, 31.5], kind: 'sea', t: 'ot', only: true, show: [0, 330], size: 11.5 },
  { text: 'Dead Sea\n(Salt Sea)', ll: [35.48, 31.5], kind: 'sea', t: 'both', show: [0, 330], size: 11 },
  { text: 'River Jordan', ll: [35.72, 32.3], kind: 'sea', t: 'both', show: [0, 260], size: 11 },
  { text: 'Nile', ll: [31.9, 26.6], kind: 'sea', t: 'both', show: [500, 5000], size: 12 },
  { text: 'Euphrates', ll: [40.6, 34.2], kind: 'sea', t: 'both', show: [700, 5000], size: 12 },
  { text: 'Tigris', ll: [44.6, 33.9], kind: 'sea', t: 'both', show: [700, 5000], size: 12 },

  // Lands of the Old Testament
  { text: 'Egypt', ll: [29.6, 27.6], kind: 'land', t: 'both', show: [600, 9000], size: 15 },
  { text: 'Canaan', ll: [35.15, 31.95], kind: 'land', t: 'ot', show: [700, 5200], size: 13 },
  { text: 'Sinai', ll: [33.9, 29.6], kind: 'land', t: 'ot', show: [300, 3600], size: 12 },
  { text: 'Midian', ll: [36.2, 27.9], kind: 'land', t: 'ot', show: [500, 3600], size: 12 },
  { text: 'Arabia', ll: [42.5, 25.6], kind: 'land', t: 'both', show: FAR, size: 15 },
  { text: 'Cush', ll: [32.4, 18.6], kind: 'land', t: 'ot', show: FAR, size: 14 },
  { text: 'Sheba', ll: [44.6, 16.2], kind: 'land', t: 'ot', show: FAR, size: 13 },
  { text: 'Aram', ll: [37.6, 33.9], kind: 'land', t: 'ot', show: [500, 5200], size: 13 },
  { text: 'Mesopotamia', ll: [41.4, 35.6], kind: 'land', t: 'both', show: FAR, size: 13 },
  { text: 'Assyria', ll: [43.6, 36.9], kind: 'land', t: 'ot', show: FAR, size: 13 },
  { text: 'Babylonia', ll: [45.6, 31.9], kind: 'land', t: 'ot', show: FAR, size: 13 },
  { text: 'Media', ll: [48.6, 35.4], kind: 'land', t: 'ot', show: FAR, size: 13 },
  { text: 'Elam', ll: [49.4, 32.3], kind: 'land', t: 'ot', show: [900, 5200], size: 12 },
  { text: 'Persia', ll: [53.2, 30.2], kind: 'land', t: 'ot', show: FAR, size: 14 },
  { text: 'Ararat', ll: [43.2, 39.4], kind: 'land', t: 'ot', show: FAR, size: 12 },
  { text: 'Phoenicia', ll: [35.75, 33.75], kind: 'land', t: 'both', show: [180, 1100], size: 11.5 },
  { text: 'Philistia', ll: [34.6, 31.52], kind: 'land', t: 'ot', show: NEAR, size: 11.5 },
  { text: 'Israel', ll: [35.3, 32.45], kind: 'land', t: 'ot', only: true, show: [200, 700], size: 13 },
  { text: 'Judah', ll: [35.0, 31.45], kind: 'land', t: 'ot', only: true, show: [120, 700], size: 13 },
  { text: 'Gilead', ll: [35.9, 32.35], kind: 'land', t: 'ot', show: NEAR, size: 11.5 },
  { text: 'Bashan', ll: [36.15, 32.95], kind: 'land', t: 'ot', show: NEAR, size: 11.5 },
  { text: 'Ammon', ll: [36.2, 31.95], kind: 'land', t: 'ot', show: NEAR, size: 11.5 },
  { text: 'Moab', ll: [35.85, 31.3], kind: 'land', t: 'ot', show: NEAR, size: 11.5 },
  { text: 'Edom', ll: [35.55, 30.45], kind: 'land', t: 'ot', show: [0, 1100], size: 11.5 },
  { text: 'Negev', ll: [34.85, 30.95], kind: 'land', t: 'ot', show: NEAR, size: 11.5 },
  { text: 'Goshen', ll: [31.75, 30.62], kind: 'land', t: 'ot', show: [0, 1300], size: 11.5 },

  // Lands of the New Testament
  { text: 'Galilee', ll: [35.33, 32.92], kind: 'land', t: 'nt', show: NEAR, size: 12 },
  { text: 'Samaria', ll: [35.18, 32.3], kind: 'land', t: 'nt', show: NEAR, size: 12 },
  { text: 'Judea', ll: [35.0, 31.55], kind: 'land', t: 'nt', show: [0, 900], size: 12.5 },
  { text: 'Perea', ll: [35.8, 31.95], kind: 'land', t: 'nt', show: [0, 420], size: 11 },
  { text: 'Decapolis', ll: [35.95, 32.52], kind: 'land', t: 'nt', show: NEAR, size: 11 },
  { text: 'Idumea', ll: [34.85, 31.2], kind: 'land', t: 'nt', show: [0, 420], size: 11 },
  { text: 'Syria', ll: [37.4, 35.0], kind: 'land', t: 'nt', show: [500, 5200], size: 13.5 },
  { text: 'Cilicia', ll: [35.0, 37.25], kind: 'land', t: 'nt', show: MID, size: 12 },
  { text: 'Cappadocia', ll: [35.6, 38.75], kind: 'land', t: 'nt', show: MID, size: 12 },
  { text: 'Galatia', ll: [32.7, 39.6], kind: 'land', t: 'nt', show: MID, size: 12.5 },
  { text: 'Asia', ll: [28.4, 38.6], kind: 'land', t: 'nt', show: [260, 3200], size: 13.5 },
  { text: 'Bithynia', ll: [31.0, 40.75], kind: 'land', t: 'nt', show: MID, size: 12 },
  { text: 'Pontus', ll: [36.6, 40.75], kind: 'land', t: 'nt', show: MID, size: 12 },
  { text: 'Phrygia', ll: [30.3, 38.9], kind: 'land', t: 'nt', show: [200, 1500], size: 11.5 },
  { text: 'Pamphylia', ll: [31.3, 37.05], kind: 'land', t: 'nt', show: [200, 1500], size: 11 },
  { text: 'Lycia', ll: [29.7, 36.6], kind: 'land', t: 'nt', show: [200, 1500], size: 11 },
  { text: 'Macedonia', ll: [22.4, 41.1], kind: 'land', t: 'nt', show: [260, 3600], size: 13 },
  { text: 'Achaia', ll: [22.1, 38.05], kind: 'land', t: 'nt', show: [260, 2600], size: 12.5 },
  { text: 'Italy', ll: [13.6, 42.9], kind: 'land', t: 'nt', show: [400, 9000], size: 14 },
  { text: 'Sicily', ll: [14.2, 37.55], kind: 'land', t: 'nt', show: [300, 2600], size: 11.5 },
  { text: 'Crete', ll: [24.9, 35.22], kind: 'land', t: 'nt', show: [200, 2600], size: 11.5 },
  { text: 'Cyprus', ll: [33.2, 35.02], kind: 'land', t: 'both', show: [200, 3200], size: 11.5 },
  { text: 'Cyrene', ll: [21.6, 31.2], kind: 'land', t: 'nt', show: [900, 5200], size: 12 },
  { text: 'Illyricum', ll: [18.2, 44.0], kind: 'land', t: 'nt', show: [600, 5200], size: 12 },
  { text: 'Spain', ll: [-4.2, 40.0], kind: 'land', t: 'nt', show: FAR, size: 14 },
];
