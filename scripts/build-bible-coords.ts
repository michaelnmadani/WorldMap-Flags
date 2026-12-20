// Fills in where each place of the Bible edition is, from the OpenBible.info Bible Geocoding Data
// (https://github.com/openbibleinfo/Bible-Geocoding-Data, CC BY 4.0).
//
//   npx tsx scripts/build-bible-coords.ts [folder holding ancient.jsonl]
//
// Places and journey stops name their entry in that data with `ob`. For each, the identification
// the data scores highest is taken, and its position written to src/bible/coords.ts. The report
// printed at the end shows what each name was matched to, and the runner-up where the two are
// close, which is how a place earns `site: 'uncertain'` in the lists.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { HOLY_LAND } from '../src/bible/data/holyland';
import { EGYPT } from '../src/bible/data/egypt';
import { EAST } from '../src/bible/data/east';
import { NORTH } from '../src/bible/data/north';
import { WEST } from '../src/bible/data/west';
import { JOURNEYS } from '../src/bible/data/journeys';

const SOURCE = 'https://raw.githubusercontent.com/openbibleinfo/Bible-Geocoding-Data/main/data/ancient.jsonl';
const dir = process.argv[2] ?? 'scripts/out/openbible';
const file = join(dir, 'ancient.jsonl');
if (!existsSync(file)) {
  mkdirSync(dir, { recursive: true });
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`Could not fetch ${SOURCE}: ${res.status}`);
  writeFileSync(file, await res.text());
}

interface Identification {
  description?: string;
  score?: { time_total?: number };
  resolutions?: Array<{ lonlat?: string; description?: string }>;
}
interface Entry {
  friendly_id: string;
  identifications?: Identification[];
}
const entries = new Map<string, Entry>();
for (const line of readFileSync(file, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const e = JSON.parse(line) as Entry;
  entries.set(e.friendly_id, e);
}

const strip = (s?: string) => (s ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const wanted = new Map<string, string>();
for (const p of [...HOLY_LAND, ...EGYPT, ...EAST, ...NORTH, ...WEST]) if (p.ob && !p.ll) wanted.set(p.ob, p.id);
for (const j of JOURNEYS) for (const s of j.stops) if (s.ob && !s.ll) wanted.set(s.ob, `${j.id}: ${s.name}`);

const coords: Record<string, [number, number]> = {};
const report: string[] = [];
let missing = 0;
for (const [ob, usedBy] of [...wanted].sort((a, b) => a[0].localeCompare(b[0]))) {
  const e = entries.get(ob);
  const ranked = (e?.identifications ?? [])
    .filter((i) => i.resolutions?.[0]?.lonlat)
    .sort((a, b) => (b.score?.time_total ?? 0) - (a.score?.time_total ?? 0));
  const best = ranked[0];
  if (!best) {
    report.push(`!! ${ob} (${usedBy}): not in the data`);
    missing++;
    continue;
  }
  const [lon, lat] = best.resolutions![0].lonlat!.split(',').map(Number);
  coords[ob] = [Number(lon.toFixed(4)), Number(lat.toFixed(4))];
  const next = ranked[1];
  const close = next && (next.score?.time_total ?? 0) >= (best.score?.time_total ?? 0) * 0.5;
  report.push(
    `${ob.padEnd(22)} ${String(best.score?.time_total ?? '?').padStart(5)}  ${coords[ob].join(', ').padEnd(18)} ${strip(best.description).slice(0, 44)}` +
      (close ? `\n${''.padEnd(22)} ${String(next.score?.time_total).padStart(5)}  ${next.resolutions![0].lonlat!.split(',').map((x) => Number(x).toFixed(2)).join(', ').padEnd(18)} ${strip(next.description).slice(0, 44)}  (also held)` : ''),
  );
}

const body = Object.keys(coords)
  .sort()
  .map((k) => `  ${JSON.stringify(k)}: [${coords[k][0]}, ${coords[k][1]}],`)
  .join('\n');
writeFileSync(
  'src/bible/coords.ts',
  `// Written by scripts/build-bible-coords.ts: do not edit by hand.
// Positions (longitude, latitude) from the OpenBible.info Bible Geocoding Data,
// https://www.openbible.info/geo/ (CC BY 4.0), keyed by the name of the entry there.
export const COORDS: Record<string, [number, number]> = {
${body}
};
`,
);
console.log(report.join('\n'));
console.log(`\n${Object.keys(coords).length} positions written to src/bible/coords.ts` + (missing ? `, ${missing} NOT FOUND` : ''));
if (missing) process.exit(1);
