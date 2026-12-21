/**
 * Builds public/data/historical.json — the shapes of historical countries,
 * composed from modern borders (Natural Earth via world-atlas, plus us-atlas
 * for Texas). Run with:  npx tsx scripts/build-historical.ts
 *
 * Shapes are approximations meant for a kids' quiz on a globe: where an old
 * border does not follow a modern one (East/West Germany, North/South Yemen,
 * Austria-Hungary, ...) we clip modern countries with hand-drawn polygons.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { feature, merge } from 'topojson-client';
import polygonClipping from 'polygon-clipping';
import { geoArea, geoCentroid } from 'd3-geo';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson';
import { COUNTRIES } from '../src/data/countries';

type Pt = [number, number];
type Ring = Pt[];
type Poly = Ring[];
type MP = Poly[];

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = <T>(p: string): T => JSON.parse(readFileSync(resolve(root, p), 'utf8')) as T;

const world = readJson<Topology>('node_modules/world-atlas/countries-50m.json');
const usAtlas = readJson<Topology>('node_modules/us-atlas/states-10m.json');
const countries = world.objects.countries as GeometryCollection<{ name: string }>;

/** ISO alpha-2 → world-atlas numeric id (Kosovo has no id: matched by name). */
const NUM: Record<string, string> = {
  RU: '643', UA: '804', BY: '112', MD: '498', EE: '233', LV: '428', LT: '440', GE: '268',
  AM: '051', AZ: '031', KZ: '398', UZ: '860', TM: '795', KG: '417', TJ: '762', FI: '246',
  PL: '616', SI: '705', HR: '191', BA: '070', RS: '688', ME: '499', MK: '807', CZ: '203',
  SK: '703', DE: '276', TR: '792', SY: '760', LB: '422', IL: '376', PS: '275', JO: '400',
  IQ: '368', SA: '682', AT: '040', HU: '348', RO: '642', IT: '380', US: '840', EG: '818',
  VN: '704', TZ: '834', YE: '887', GB: '826', CD: '180', BF: '854', IR: '364', TH: '764',
  LK: '144', ET: '231', BD: '050', JM: '388', TT: '780', BB: '052', GD: '308', LC: '662',
  VC: '670', AG: '028', KN: '659', DM: '212', GT: '320', SV: '222', HN: '340', NI: '558',
  CR: '188', SN: '686', ML: '466', MM: '104', CO: '170', VE: '862', EC: '218', PA: '591',
  BJ: '204', SZ: '748',
  CN: '156', MN: '496', TW: '158', BR: '076', FR: '250', KR: '410', KP: '408', LA: '418',
  KH: '116', OM: '512', PT: '620', AF: '004',
};

for (const c of COUNTRIES) NUM[c.code] ??= c.num;

function geometryOf(code: string) {
  const g =
    code === 'XK'
      ? countries.geometries.find((x) => x.properties?.name === 'Kosovo')
      : countries.geometries.find((x) => x.id === NUM[code]);
  if (!g || (code !== 'XK' && !NUM[code])) throw new Error(`No atlas geometry for ${code}`);
  return g as Parameters<typeof merge>[1][number];
}

const asMP = (g: Polygon | MultiPolygon): MP =>
  (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as unknown as MP;

/** Topological union of whole modern countries (keeps d3 winding). */
const countriesMP = (...codes: string[]): MP => asMP(merge(world, codes.map(geometryOf)));

/** A single modern country. */
const country = (code: string): MP => {
  const f = feature(world, geometryOf(code)) as unknown as Feature<Polygon | MultiPolygon>;
  return asMP(f.geometry);
};

/** Planar centroid of a polygon's outer ring (winding independent). */
function planarCentroid(poly: Poly): Pt {
  const ring = poly[0];
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x0, y0] = ring[j];
    const [x1, y1] = ring[i];
    const f = x0 * y1 - x1 * y0;
    a += f;
    cx += (x0 + x1) * f;
    cy += (y0 + y1) * f;
  }
  if (Math.abs(a) < 1e-12) return ring[0];
  return [cx / (3 * a), cy / (3 * a)];
}

const keepPolys = (mp: MP, keep: (c: Pt) => boolean): MP => mp.filter((p) => keep(planarCentroid(p)));
const inBox = ([x, y]: Pt, x0: number, y0: number, x1: number, y1: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

const close = (ring: Ring): Ring => {
  const [a, b] = [ring[0], ring[ring.length - 1]];
  return a[0] === b[0] && a[1] === b[1] ? ring : [...ring, a];
};
const clipPoly = (ring: Ring): Poly => [close(ring)];

const union = (...gs: MP[]): MP => {
  const parts = gs.filter((g) => g.length > 0);
  return parts.length === 1 ? parts[0] : (polygonClipping.union(parts[0], ...parts.slice(1)) as MP);
};
const intersect = (g: MP, ring: Ring): MP => polygonClipping.intersection(g, clipPoly(ring)) as MP;
const minus = (g: MP, ...rings: Ring[]): MP => polygonClipping.difference(g, ...rings.map(clipPoly)) as MP;

// ---------------------------------------------------------------------------
// Hand-drawn clip polygons (lon, lat). Approximate historical borders.
// ---------------------------------------------------------------------------

/** East Germany: everything east of the inner German border. */
const GDR: Ring = [
  [11.6, 55.5], [11.6, 54.3], [11.25, 54.22], [10.95, 54.1], [10.93, 53.97], [10.835, 53.88],
  [10.77, 53.75], [10.85, 53.62], [10.8, 53.45], [10.64, 53.36], [10.83, 53.3], [11.05, 53.2],
  [11.25, 53.12], [11.45, 53.06], [11.58, 53.03], [11.45, 52.95], [11.15, 52.91], [10.95, 52.86],
  [10.8, 52.74], [10.98, 52.6], [10.95, 52.43], [11.05, 52.22], [11.0, 52.13], [10.75, 51.98],
  [10.62, 51.87], [10.595, 51.8], [10.635, 51.73], [10.645, 51.58], [10.45, 51.55], [10.25, 51.49],
  [9.92, 51.35], [10.0, 51.25], [10.15, 51.15], [10.1, 50.98], [10.0, 50.84], [9.92, 50.72],
  [10.08, 50.62], [10.1, 50.55], [10.35, 50.48], [10.5, 50.34], [10.8, 50.32], [11.05, 50.34],
  [11.15, 50.345], [11.3, 50.4], [11.4, 50.51], [11.6, 50.43], [11.85, 50.37], [12.1, 50.32],
  [12.2, 50.24], [12.45, 50.1], [13.5, 49.6], [16.0, 49.6], [16.0, 55.5],
];

/** North Yemen (Yemen Arab Republic): the west and north-west of today's Yemen. */
const YAR: Ring = [
  [42.0, 18.0], [42.0, 12.7], [43.45, 12.7], [43.65, 12.9], [44.1, 13.15], [44.5, 13.45],
  [44.75, 13.75], [45.15, 13.75], [45.6, 13.95], [45.7, 14.4], [45.65, 14.9], [45.9, 15.3],
  [46.5, 15.6], [46.9, 16.3], [46.9, 18.0],
];

/** Everything south of the 17th parallel (the line that divided Vietnam). */
const SOUTH_OF_17: Ring = [[100, 5], [100, 17.0], [112, 17.0], [112, 5]];

/** Scotland: north of the Anglo-Scottish border, avoiding Northern Ireland. */
const SCOTLAND: Ring = [
  [-3.06, 54.99], [-2.85, 55.08], [-2.7, 55.17], [-2.55, 55.3], [-2.4, 55.38], [-2.2, 55.47],
  [-2.17, 55.58], [-2.3, 55.64], [-2.2, 55.7], [-2.03, 55.81], [-1.9, 55.86], [-0.5, 56.0],
  [-0.5, 61.5], [-9.5, 61.5], [-9.5, 56.0], [-7.5, 55.5], [-6.05, 55.4], [-5.95, 55.27],
  [-5.65, 55.18], [-5.3, 55.05], [-5.3, 54.45], [-4.0, 54.45], [-3.75, 54.65], [-3.52, 54.83],
  [-3.3, 54.95],
];

/** Wales: west of the England–Wales border. */
const WALES: Ring = [
  [-3.6, 53.55], [-3.28, 53.4], [-3.1, 53.27], [-2.95, 53.2], [-2.9, 53.1], [-2.75, 52.98],
  [-3.05, 52.9], [-3.1, 52.7], [-3.15, 52.55], [-3.0, 52.4], [-3.05, 52.25], [-3.1, 52.08],
  [-2.95, 51.95], [-2.68, 51.86], [-2.65, 51.72], [-2.64, 51.6], [-3.0, 51.42], [-3.5, 51.37],
  [-4.2, 51.4], [-5.6, 51.45], [-5.6, 53.55],
];

/**
 * Austria-Hungary's lands that are now in Poland, Ukraine, Romania and Serbia:
 * Galicia, Bukovina, Transcarpathia, Transylvania, Banat and Vojvodina.
 * The northern edge is the old Russian–Austrian border.
 */
const AH_EAST: Ring = [
  [18.5, 49.9], [19.0, 50.0], [19.18, 50.24], [19.6, 50.12], [20.1, 50.1], [20.7, 50.25],
  [21.3, 50.45], [21.85, 50.7], [22.5, 50.6], [23.3, 50.45], [24.05, 50.42], [24.6, 50.35],
  [25.2, 50.1], [25.95, 49.95], [26.05, 49.4], [26.2, 48.8], [26.45, 48.25], [26.35, 47.75],
  [25.95, 47.35], [25.55, 47.05], [25.85, 46.6], [26.1, 46.1], [26.2, 45.8], [25.85, 45.55],
  [25.3, 45.42], [24.5, 45.35], [23.6, 45.38], [22.75, 45.15], [22.45, 44.72], [21.5, 44.78],
  [20.5, 44.85], [19.4, 44.95], [19.0, 45.0], [18.5, 45.5],
];
/** Trentino and South Tyrol (now Italy). */
const TYROL: Ring = [
  [10.45, 46.0], [10.5, 46.6], [10.47, 46.87], [11.0, 46.78], [11.5, 47.02], [12.2, 47.09],
  [12.48, 46.75], [12.0, 46.35], [11.7, 46.0], [11.0, 45.7], [10.6, 45.85],
];
/** Gorizia, Trieste and Tarvisio (now Italy). */
const TRIESTE: Ring = [[13.35, 45.75], [13.4, 46.0], [13.5, 46.2], [13.72, 46.52], [14.0, 46.5], [13.9, 45.6], [13.6, 45.55]];
/** Bay of Kotor (now Montenegro). */
const KOTOR: Ring = [[18.43, 42.42], [18.5, 42.6], [18.75, 42.55], [18.95, 42.27], [19.05, 42.15], [18.95, 42.1]];

/** Congress Poland: the part of Poland ruled by the Russian Empire. */
const CONGRESS_POLAND: Ring = [
  [19.18, 50.24], [18.95, 50.6], [18.9, 50.75], [18.2, 51.25], [17.95, 51.7], [17.85, 52.3],
  [18.3, 52.6], [18.75, 52.95], [19.1, 53.1], [19.5, 53.2], [20.3, 53.2], [21.0, 53.35],
  [21.9, 53.5], [22.5, 53.75], [22.6, 54.2], [22.9, 54.5], [24.5, 54.5], [24.5, 50.3],
  [24.05, 50.42], [23.3, 50.45], [22.5, 50.6], [21.85, 50.7], [21.3, 50.45], [20.7, 50.25],
  [20.1, 50.1], [19.6, 50.12],
];
/** Kars and Ardahan (north-east Turkey), Russian from 1878 to 1918. */
const KARS: Ring = [
  [41.5, 41.55], [41.6, 41.0], [41.9, 40.6], [42.3, 40.3], [42.8, 40.1], [43.3, 40.0],
  [43.6, 39.75], [44.3, 39.65], [44.9, 39.7], [45.0, 41.6],
];
/** Hejaz and Asir: the Red Sea coast of Arabia held by the Ottomans. */
const HEJAZ: Ring = [
  [34.6, 28.0], [34.9, 29.5], [36.5, 29.4], [37.6, 28.2], [39.0, 26.5], [40.4, 24.5], [41.2, 22.5],
  [42.2, 20.5], [43.2, 18.5], [43.5, 17.4], [42.8, 16.4], [41.5, 17.5], [40.0, 19.5], [38.5, 22.0],
  [37.0, 24.5], [35.5, 26.5],
];

/**
 * Planar clipping cannot cope with rings that jump across the antimeridian
 * (Chukotka). Shift western longitudes east by 360° while clipping, then wrap back.
 */
const shiftEast = (mp: MP): MP => mp.map((p) => p.map((r) => r.map(([x, y]) => [x < 0 ? x + 360 : x, y] as Pt)));
const wrapWest = (mp: MP): MP => mp.map((p) => p.map((r) => r.map(([x, y]) => [x > 180 ? x - 360 : x, y] as Pt)));
const jumps = (ring: Ring) => ring.some((p, i) => i > 0 && Math.abs(p[0] - ring[i - 1][0]) > 180);

const USSR = ['RU', 'UA', 'BY', 'MD', 'EE', 'LV', 'LT', 'GE', 'AM', 'AZ', 'KZ', 'UZ', 'TM', 'KG', 'TJ'];
const notKaliningrad = (c: Pt) => !inBox(c, 19, 54, 23, 56);

function texas(): MP {
  const states = usAtlas.objects.states as GeometryCollection<{ name: string }>;
  const tx = states.geometries.find((g) => g.id === '48');
  if (!tx) throw new Error('Texas not found');
  const f = feature(usAtlas, tx) as unknown as Feature<Polygon | MultiPolygon>;
  return asMP(f.geometry);
}

const yar = () => intersect(country('YE'), YAR);
const kingdomOfGreatBritain = () => keepPolys(country('GB'), (c) => !inBox(c, -8.5, 53.9, -5.4, 55.4));

/** Recipe per entity: [build, DP tolerance in degrees, min island area in deg²]. */
const RECIPES: Record<string, [() => MP, number, number]> = {
  'H-SU': [() => countriesMP(...USSR), 0.06, 0.05],
  'H-YU': [() => countriesMP('SI', 'HR', 'BA', 'RS', 'ME', 'MK', 'XK'), 0.01, 0.002],
  'H-CS': [() => countriesMP('CZ', 'SK'), 0.01, 0.002],
  'H-DD': [() => intersect(country('DE'), GDR), 0.01, 0.002],
  'H-FRG': [() => minus(country('DE'), GDR), 0.01, 0.002],
  'H-OTT': [
    () => union(countriesMP('TR', 'SY', 'LB', 'IL', 'PS', 'JO', 'IQ'), intersect(country('SA'), HEJAZ), yar()),
    0.03, 0.01,
  ],
  'H-AH': [
    () =>
      union(
        countriesMP('AT', 'HU', 'CZ', 'SK', 'SI', 'HR', 'BA'),
        intersect(countriesMP('PL', 'UA', 'RO', 'RS'), AH_EAST),
        intersect(country('IT'), TYROL),
        intersect(country('IT'), TRIESTE),
        intersect(country('ME'), KOTOR),
      ),
    0.015, 0.005,
  ],
  'H-RUE': [
    () =>
      wrapWest(
        minus(
          union(
            shiftEast(keepPolys(countriesMP(...USSR, 'FI'), notKaliningrad)),
            intersect(country('PL'), CONGRESS_POLAND),
            intersect(country('TR'), KARS),
          ),
          AH_EAST,
        ),
      ),
    0.06, 0.05,
  ],
  'H-HAW': [() => keepPolys(country('US'), (c) => inBox(c, -161, 18, -154, 23)), 0.005, 0.001],
  'H-TEX': [texas, 0.02, 0.005],
  'H-UAR': [() => countriesMP('EG', 'SY'), 0.02, 0.005],
  'H-SVN': [() => intersect(country('VN'), SOUTH_OF_17), 0.01, 0.002],
  'H-SCG': [() => countriesMP('RS', 'ME', 'XK'), 0.01, 0.002],
  'H-TAN': [() => keepPolys(country('TZ'), (c) => !inBox(c, 39.0, -6.6, 40.2, -4.8)), 0.02, 0.005],
  'H-YAR': [yar, 0.01, 0.002],
  'H-YMD': [() => minus(country('YE'), YAR), 0.02, 0.005],
  'H-GBK': [kingdomOfGreatBritain, 0.015, 0.004],
  'H-ENG': [() => minus(kingdomOfGreatBritain(), SCOTLAND, WALES), 0.01, 0.002],
  'H-SCO': [() => intersect(kingdomOfGreatBritain(), SCOTLAND), 0.015, 0.004],
  'H-ZR': [() => country('CD'), 0.02, 0.005],
  'H-HV': [() => country('BF'), 0.02, 0.005],
  'H-PER': [() => country('IR'), 0.02, 0.005],
  'H-SIAM': [() => country('TH'), 0.015, 0.003],
  'H-CEY': [() => country('LK'), 0.01, 0.002],
  'H-ABY': [() => country('ET'), 0.02, 0.005],
  'H-EPK': [() => country('BD'), 0.01, 0.002],
  'H-WIF': [() => countriesMP('JM', 'TT', 'BB', 'GD', 'LC', 'VC', 'AG', 'KN', 'DM'), 0.004, 0.0008],
  'H-CAM': [() => countriesMP('GT', 'SV', 'HN', 'NI', 'CR'), 0.015, 0.004],
  'H-MLF': [() => countriesMP('SN', 'ML'), 0.02, 0.005],
  'H-EGK': [() => country('EG'), 0.02, 0.005],
  'H-IQK': [() => country('IQ'), 0.015, 0.004],
  'H-BUR': [() => country('MM'), 0.015, 0.004],
  'H-GCO': [() => countriesMP('CO', 'VE', 'EC', 'PA'), 0.02, 0.005],
  'H-DAH': [() => country('BJ'), 0.01, 0.002],
  'H-SWZ': [() => country('SZ'), 0.005, 0.001],
  'H-QING': [() => countriesMP('CN', 'MN', 'TW'), 0.04, 0.02],
  'H-BRE': [() => country('BR'), 0.03, 0.01],
  'H-FRK': [() => keepPolys(country('FR'), (c) => inBox(c, -6, 41, 10, 52)), 0.015, 0.004],
  'H-KRE': [() => countriesMP('KR', 'KP'), 0.012, 0.003],
  'H-LAK': [() => country('LA'), 0.012, 0.003],
  'H-KHR': [() => country('KH'), 0.012, 0.003],
  'H-NGR': [() => countriesMP('CO', 'PA'), 0.02, 0.005],
  'H-MUS': [() => country('OM'), 0.015, 0.004],
  'H-PTK': [() => country('PT'), 0.012, 0.003],
  'H-AFK': [() => country('AF'), 0.02, 0.005],
  'H-YEK': [yar, 0.01, 0.002],
};

// ---------------------------------------------------------------------------
// Post-processing: simplify, round, fix winding for d3-geo.
// ---------------------------------------------------------------------------

function perpDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function douglasPeucker(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop()!;
    let maxD = 0;
    let idx = -1;
    for (let i = s + 1; i < e; i++) {
      const d = perpDist(pts[i], pts[s], pts[e]);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (idx >= 0 && maxD > tol) {
      keep[idx] = 1;
      stack.push([s, idx], [idx, e]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

function simplifyRing(ring: Ring, tol: number): Ring {
  const open = ring.slice(0, -1);
  if (open.length < 4 || tol <= 0) return ring;
  // Split at the point farthest from the first one so both halves are open polylines.
  let far = 0;
  let farD = -1;
  for (let i = 1; i < open.length; i++) {
    const d = Math.hypot(open[i][0] - open[0][0], open[i][1] - open[0][1]);
    if (d > farD) { farD = d; far = i; }
  }
  const a = douglasPeucker(open.slice(0, far + 1), tol);
  const b = douglasPeucker([...open.slice(far), open[0]], tol);
  return [...a, ...b.slice(1)];
}

const planarArea = (ring: Ring) => {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return Math.abs(a / 2);
};

const r2 = (v: number) => Math.round(v * 100) / 100;

function tidyRing(ring: Ring): Ring | null {
  const out: Ring = [];
  for (const [x, y] of ring) {
    const p: Pt = [r2(x), r2(y)];
    const last = out[out.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p);
  }
  if (out.length && (out[0][0] !== out[out.length - 1][0] || out[0][1] !== out[out.length - 1][1])) out.push(out[0]);
  // A ring needs at least 3 distinct points.
  return out.length >= 4 ? out : null;
}

function finish(mp: MP, tol: number, minArea: number): MP {
  const out: MP = [];
  for (const raw of mp) {
    // Work on unwrapped rings so planar maths behaves across the antimeridian.
    const poly = raw.map((r) => (jumps(r) ? r.map(([x, y]) => [x < 0 ? x + 360 : x, y] as Pt) : r));
    const outer = poly[0];
    if (planarArea(outer) < minArea) continue;
    const rings: Ring[] = [];
    for (let i = 0; i < poly.length; i++) {
      const simplified = simplifyRing(close(poly[i]), tol).map(([x, y]) => [x > 180 ? x - 360 : x, y] as Pt);
      const tidy = tidyRing(simplified);
      if (!tidy) { if (i === 0) break; continue; }
      if (i > 0 && planarArea(tidy) < minArea / 4) continue; // drop tiny holes
      rings.push(tidy);
    }
    if (!rings.length) continue;
    // d3-geo wants exterior rings clockwise on the sphere: a polygon covering
    // more than a hemisphere means the winding is inverted.
    if (geoArea({ type: 'Polygon', coordinates: rings as Position[][] }) > 2 * Math.PI) {
      for (const r of rings) r.reverse();
    }
    out.push(rings);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Former states added with the quiet flag-only entries (src/data/historicalMore.ts):
// unions of whole modern countries, and shapes made of today's provinces
// (scripts/data/admin1-shapes.json, built by scripts/extract-admin1.ts from Natural Earth).
// ---------------------------------------------------------------------------
const unionsOf = readJson<Record<string, string[]>>('scripts/data/historical-unions.json');
/** Big shapes need less detail on a globe: a coarser outline and no tiny islands. */
const COARSE = new Set(['H-FME', 'H-NFL', 'H-FER', 'H-UPBA', 'H-SWN', 'H-PLC', 'H-GEMP', 'H-PRU', 'H-PBC', 'H-FAR', 'H-COE', 'H-IRK']);
const detail = (code: string): [number, number] => (COARSE.has(code) ? [0.03, 0.02] : [0.012, 0.002]);
for (const [code, isos] of Object.entries(unionsOf)) RECIPES[code] ??= [() => countriesMP(...isos), ...detail(code)];
const provinces = readJson<Record<string, MP>>('scripts/data/admin1-shapes.json');
for (const [code, mp] of Object.entries(provinces)) RECIPES[code] ??= [() => mp, ...detail(code)];

const features: Feature<MultiPolygon>[] = [];
const report: string[] = [];
for (const [code, [build, tol, minArea]] of Object.entries(RECIPES)) {
  const mp = finish(build(), tol, minArea);
  const geometry: MultiPolygon = { type: 'MultiPolygon', coordinates: mp as Position[][][] };
  const f: Feature<MultiPolygon> = { type: 'Feature', id: code, properties: {}, geometry };
  const area = geoArea(f);
  if (!(area > 0 && area < 2 * Math.PI)) throw new Error(`${code}: bad spherical area ${area}`);
  for (const poly of mp) {
    const a = geoArea({ type: 'Polygon', coordinates: poly as Position[][] });
    if (a >= 2 * Math.PI) throw new Error(`${code}: inverted polygon`);
  }
  const [lon, lat] = geoCentroid(f);
  const points = mp.reduce((n, p) => n + p.reduce((m, r) => m + r.length, 0), 0);
  report.push(
    `${code.padEnd(7)} polys=${String(mp.length).padStart(3)} pts=${String(points).padStart(5)} ` +
      `area=${Math.round(area * 6371 * 6371).toLocaleString('en-US').padStart(11)} km² ll=[${lon.toFixed(1)}, ${lat.toFixed(1)}]`,
  );
  features.push(f);
}

const fc: FeatureCollection<MultiPolygon> = { type: 'FeatureCollection', features };
const json = JSON.stringify(fc);
writeFileSync(resolve(root, 'public/data/historical.json'), json);
console.log(report.join('\n'));
console.log(`\nWrote public/data/historical.json: ${features.length} features, ${(json.length / 1024).toFixed(1)} KB`);
