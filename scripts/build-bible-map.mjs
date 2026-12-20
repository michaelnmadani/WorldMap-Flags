/**
 * Builds the base map of the Bible edition: public/data/bible-map.json
 *
 * Land, natural lakes and the rivers that matter to the stories, cut out of Natural Earth's
 * 1:10m data for the lands of the Bible (Spain to Persia, the Black Sea to the Horn of Africa).
 * Modern reservoirs and canals are left out. Coastlines are today's.
 *
 * Natural Earth is in the public domain (naturalearthdata.com). The script reads the GeoJSON
 * files from a folder, downloading them there first if they are missing:
 *
 *   node scripts/build-bible-map.mjs [folder]      (default: scripts/out/natural-earth)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import polygonClipping from 'polygon-clipping';
import { topology } from 'topojson-server';
import { quantize } from 'topojson-client';

const root = new URL('..', import.meta.url).pathname;
const dir = process.argv[2] ?? join(root, 'scripts/out/natural-earth');
const BASE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
const FILES = ['ne_10m_land', 'ne_10m_minor_islands', 'ne_10m_lakes', 'ne_10m_rivers_lake_centerlines'];

/** The whole sheet: west, south, east, north. */
export const SHEET = [-12, 8, 62, 52];
const [W, S, E, N] = SHEET;

async function load(name) {
  const file = join(dir, `${name}.geojson`);
  if (!existsSync(file)) {
    mkdirSync(dir, { recursive: true });
    console.log(`downloading ${name}…`);
    const res = await fetch(`${BASE}${name}.geojson`);
    if (!res.ok) throw new Error(`could not download ${name}: ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return JSON.parse(readFileSync(file, 'utf8'));
}

const polys = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []);
const lines = (g) => (g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []);
const inSheet = ([x, y]) => x >= W && x <= E && y >= S && y <= N;
const touches = (ring) => ring.some(inSheet);
const round = (c) => [Math.round(c[0] * 1e4) / 1e4, Math.round(c[1] * 1e4) / 1e4];

const [land, islands, lakes, rivers] = await Promise.all(FILES.map(load));

// ---------------------------------------------------------------- land
const sheet = [[[W, S], [E, S], [E, N], [W, N], [W, S]]];
const landPolys = [];
for (const f of [...land.features, ...islands.features]) {
  for (const p of polys(f.geometry)) {
    if (!touches(p[0])) continue;
    // Whole islands inside the sheet are kept as they are; anything crossing its edge is cut.
    if (p[0].every(inSheet)) landPolys.push(p.map((ring) => ring.map(round)));
    else for (const cut of polygonClipping.intersection([p], [sheet])) landPolys.push(cut.map((ring) => ring.map(round)));
  }
}

// ---------------------------------------------------------------- lakes
// Natural lakes only: nothing dammed in modern times, and not the lakes far from any story.
const KEEP_LAKES = new Set([
  'Dead Sea', 'Sea of Galilee', 'Lake Van', 'Lake Urmia', 'Lake Sevan', 'Lake Tuz', 'Beyşehir', 'Eğirdir',
  'Great Bitter Lake', 'Lake Hammar', 'Lake Tana', 'Lake Skadar', 'Lago di Garda', 'Lago di Como', 'Lago di Bracciano',
]);
const lakePolys = [];
for (const f of lakes.features) {
  const name = f.properties.name;
  if (f.properties.featurecla === 'Reservoir' || !KEEP_LAKES.has(name)) continue;
  for (const p of polys(f.geometry)) if (touches(p[0])) lakePolys.push({ name, coordinates: p.map((ring) => ring.map(round)) });
}

// ---------------------------------------------------------------- rivers
// Natural Earth names stretches of one river differently (Firat, Al Furat and Euphrates are one river).
const RIVERS = {
  Nile: ['Nile', 'Rosetta Branch', 'Damietta Branch', 'El Bahr el Abyad', 'El Bahr el Azraq', 'Atbara', 'Abay'],
  Jordan: ['Jordan'],
  Euphrates: ['Euphrates', 'Firat', 'Al Furat', 'Murat', 'Shatt al Arab'],
  Tigris: ['Tigris', 'Dicle'],
  Karkheh: ['Karkheh'],
  Tiber: ['Tevere'],
  Maeander: ['Byk Menderes'],
  Strymon: ['Strymnas'],
  Araxes: ['Aras', 'Kura'],
  Po: ['Po'],
};
const riverOf = new Map();
for (const [river, names] of Object.entries(RIVERS)) for (const n of names) riverOf.set(n, river);
const riverLines = [];
for (const f of rivers.features) {
  const river = riverOf.get(f.properties.name);
  if (!river || !f.geometry) continue;
  for (const l of lines(f.geometry)) {
    // Keep the stretch inside the sheet.
    let run = [];
    for (const c of l) {
      if (inSheet(c)) run.push(round(c));
      else {
        if (run.length > 1) riverLines.push({ name: river, coordinates: run });
        run = [];
      }
    }
    if (run.length > 1) riverLines.push({ name: river, coordinates: run });
  }
}

// ---------------------------------------------------------------- write
const fc = (features) => ({ type: 'FeatureCollection', features });
const topo = topology({
  land: fc([{ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: landPolys } }]),
  lakes: fc(lakePolys.map((l) => ({ type: 'Feature', properties: { name: l.name }, geometry: { type: 'Polygon', coordinates: l.coordinates } }))),
  rivers: fc(riverLines.map((l) => ({ type: 'Feature', properties: { name: l.name }, geometry: { type: 'LineString', coordinates: l.coordinates } }))),
});
// About 80 m steps: far finer than the data itself.
const packed = quantize(topo, 1e5);
packed.sheet = SHEET;
const outFile = join(root, 'public/data/bible-map.json');
writeFileSync(outFile, JSON.stringify(packed));
const count = (list) => list.reduce((n, p) => n + (p.coordinates ?? p).flat(p.coordinates ? 1 : 1).length, 0);
console.log(`land: ${landPolys.length} pieces, ${landPolys.reduce((n, p) => n + p.reduce((m, r) => m + r.length, 0), 0)} points`);
console.log(`lakes: ${[...new Set(lakePolys.map((l) => l.name))].join(', ')}`);
console.log(`rivers: ${[...new Set(riverLines.map((l) => l.name))].join(', ')} (${riverLines.reduce((n, l) => n + l.coordinates.length, 0)} points)`);
console.log(`wrote ${outFile} (${Math.round(JSON.stringify(packed).length / 1024)} KB)`);
void count;
