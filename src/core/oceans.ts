// Which ocean or sea is at a point on the globe (for taps on water in Explore).
// Rough on purpose: big boxes for the open oceans, plus labelled points around Central America
// and the Caribbean, where three bodies of water meet across very narrow strips of land.

export type Water =
  | 'oceanPacific'
  | 'oceanAtlantic'
  | 'oceanIndian'
  | 'oceanArctic'
  | 'oceanSouthern'
  | 'seaMediterranean'
  | 'seaCaribbean'
  | 'seaBlack'
  | 'seaCaspian';

type Seed = [lon: number, lat: number];

const PACIFIC: Seed[] = [
  [-116, 29], [-114, 30.5], [-113.5, 26], [-111.5, 27], [-109.5, 24], [-107, 22], [-105.5, 19], [-101.5, 17], [-100, 12],
  [-96.5, 15.5], [-93.5, 15], [-91, 13.5], [-90, 8], [-88.5, 12.8], [-87, 11.5], [-86, 10], [-84, 8.8], [-82, 7.8], [-80, 7.5],
  [-79.2, 8.6], [-78.2, 7], [-78, 5.5],
];
const CARIBBEAN: Seed[] = [
  [-86, 20.5], [-86.5, 18], [-87, 16.5], [-84, 16], [-83, 18.5], [-81, 19.5], [-80.5, 21], [-78.5, 17], [-82, 13], [-82.5, 11],
  [-81.8, 9.5], [-79.8, 9.6], [-77.5, 10], [-75, 11.5], [-75, 14], [-71.5, 12.5], [-71.5, 17.5], [-68, 15], [-67, 11.5],
  [-66.5, 17.5], [-63.5, 16.5], [-63, 13],
];
// The Gulf of Mexico is counted as part of the Atlantic.
const ATLANTIC: Seed[] = [
  [-90, 25], [-94, 21], [-94.5, 19.3], [-88, 28], [-84.5, 27], [-97, 23], [-93, 29], [-88, 22.5], [-83.5, 24.5],
  [-79.7, 25.5], [-79, 22.8], [-78, 26], [-79, 30], [-74, 24], [-72, 28], [-70, 22], [-66, 20.5], [-65, 31], [-62, 19.5],
  [-58, 15], [-58.5, 11], [-59.5, 9], [-56, 8], [-55, 6.5],
];

function nearest(lon: number, lat: number): Water {
  let best: Water = 'oceanAtlantic';
  let bestD = Infinity;
  const k = Math.cos((lat * Math.PI) / 180);
  const scan = (seeds: Seed[], water: Water) => {
    for (const [x, y] of seeds) {
      const d = ((x - lon) * k) ** 2 + (y - lat) ** 2;
      if (d < bestD) {
        bestD = d;
        best = water;
      }
    }
  };
  scan(PACIFIC, 'oceanPacific');
  scan(CARIBBEAN, 'seaCaribbean');
  scan(ATLANTIC, 'oceanAtlantic');
  return best;
}

export function oceanAt(lon: number, lat: number): Water {
  if (lat < -58) return 'oceanSouthern';
  if (lat > 66) return 'oceanArctic';
  if (lon > 46.5 && lon < 54.5 && lat > 36.5 && lat < 47.2) return 'seaCaspian';
  if (lon > 27 && lon < 42 && lat > 40.8 && lat < 47.3) return 'seaBlack';
  // The Mediterranean box would also catch the Bay of Biscay, which is Atlantic.
  if (lon > -5.6 && lon < 37 && lat > 30 && lat < 46 && !(lon < 0 && lat > 42)) return 'seaMediterranean';
  // Hudson Bay opens onto the Arctic.
  if (lon > -95.5 && lon < -76 && lat > 51 && lat <= 66) return 'oceanArctic';
  if (lon > -118 && lon < -55 && lat > 4 && lat < 32) return nearest(lon, lat);
  if (lon >= 20 && lon <= 100 && lat < 30) return 'oceanIndian';
  // South of Indonesia and around western and southern Australia.
  if (lon > 100 && lon <= 146 && lat < -9) return 'oceanIndian';
  if (lon > 100) return 'oceanPacific';
  // West of the Americas: the land runs north-west, so the dividing line leans with it.
  if (lat >= 32) return lon < -108 ? 'oceanPacific' : 'oceanAtlantic';
  return lon < -70 ? 'oceanPacific' : 'oceanAtlantic';
}
