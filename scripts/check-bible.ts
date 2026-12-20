// Checks what the Bible edition says against the text of the Bible.
//
//   npx tsx scripts/check-bible.ts [folder holding en_kjv.json] [--dump file]
//
// For every fact about a place and every stop of a journey it checks that
//   - the reference exists (book, chapter and verses),
//   - the reference is in the testament the line is filed under,
//   - the verses name the place (in the spelling of the King James Version, or one listed below),
//   - the places, journeys and questions hold together (ids, stops, enough places to play).
// The King James Version (public domain) is used only here, for checking: none of it ships in the app.
// With --dump it also writes every line beside the verses it cites, for a person to read through.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { JOURNEYS, stopsOf } from '../src/bible/journeys';
import { PLACES, PLACE_BY_ID, REGIONS, placesFor } from '../src/bible/places';
import type { Testament } from '../src/bible/types';

const SOURCE = 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_kjv.json';
const args = process.argv.slice(2);
const dumpAt = args.indexOf('--dump');
const dumpFile = dumpAt >= 0 ? args[dumpAt + 1] : null;
const dir = args.find((a, i) => !a.startsWith('--') && i !== dumpAt + 1) ?? 'scripts/out/kjv';
const file = join(dir, 'en_kjv.json');
if (!existsSync(file)) {
  mkdirSync(dir, { recursive: true });
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`Could not fetch ${SOURCE}: ${res.status}`);
  writeFileSync(file, await res.text());
}

export const BOOKS = [
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel',
  '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs',
  'Ecclesiastes', 'Song of Solomon', 'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos',
  'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
  'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians',
  'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon',
  'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation',
];
const kjv = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) as Array<{ chapters: string[][] }>;
if (kjv.length !== 66) throw new Error('The Bible text does not have 66 books');
const bookIndex = (name: string): number => BOOKS.indexOf(name === 'Psalm' ? 'Psalms' : name);

interface Span {
  book: number;
  /** Chapter and verse, both from 1. A whole chapter runs from verse 1 to its last. */
  from: [number, number];
  to: [number, number];
}

/**
 * Reads a reference: 'Genesis 13:18', 'Genesis 13:18; 23:17-20', '1 Samuel 17:2, 48-50',
 * 'Acts 9:32-11:18', 'Genesis 28-35', 'Luke 2; Matthew 2'.
 */
export function parseRef(ref: string): Span[] {
  const out: Span[] = [];
  let book = -1;
  for (const raw of ref.split(';')) {
    let part = raw.trim();
    const named = /^((?:[123] )?[A-Za-z]+(?: of [A-Za-z]+)?) (.+)$/.exec(part);
    if (named) {
      book = bookIndex(named[1]);
      if (book < 0) throw new Error(`no such book "${named[1]}"`);
      part = named[2];
    }
    if (book < 0) throw new Error(`no book in "${raw}"`);
    const chapters = kjv[book].chapters;
    const lastVerse = (c: number) => {
      if (!chapters[c - 1]) throw new Error(`${BOOKS[book]} has no chapter ${c}`);
      return chapters[c - 1].length;
    };
    let chapter = 0;
    for (const piece of part.split(',').map((x) => x.trim())) {
      let m: RegExpExecArray | null;
      let from: [number, number];
      let to: [number, number];
      if ((m = /^(\d+):(\d+)-(\d+):(\d+)$/.exec(piece))) {
        from = [Number(m[1]), Number(m[2])];
        to = [Number(m[3]), Number(m[4])];
        chapter = to[0];
      } else if ((m = /^(\d+):(\d+)-(\d+)$/.exec(piece))) {
        from = [Number(m[1]), Number(m[2])];
        to = [Number(m[1]), Number(m[3])];
        chapter = from[0];
      } else if ((m = /^(\d+):(\d+)$/.exec(piece))) {
        from = [Number(m[1]), Number(m[2])];
        to = from;
        chapter = from[0];
      } else if ((m = /^(\d+)-(\d+)$/.exec(piece)) && chapter) {
        from = [chapter, Number(m[1])];
        to = [chapter, Number(m[2])];
      } else if ((m = /^(\d+)$/.exec(piece)) && chapter) {
        from = [chapter, Number(m[1])];
        to = from;
      } else if ((m = /^(\d+)-(\d+)$/.exec(piece))) {
        from = [Number(m[1]), 1];
        to = [Number(m[2]), lastVerse(Number(m[2]))];
      } else if ((m = /^(\d+)$/.exec(piece))) {
        from = [Number(m[1]), 1];
        to = [Number(m[1]), lastVerse(Number(m[1]))];
      } else throw new Error(`cannot read "${piece}"`);
      for (const [c, v] of [from, to]) if (v < 1 || v > lastVerse(c)) throw new Error(`${BOOKS[book]} ${c} has no verse ${v}`);
      if (from[0] > to[0] || (from[0] === to[0] && from[1] > to[1])) throw new Error(`"${piece}" runs backwards`);
      out.push({ book, from, to });
    }
  }
  return out;
}

function versesOf(span: Span): Array<{ where: string; text: string }> {
  const out: Array<{ where: string; text: string }> = [];
  const chapters = kjv[span.book].chapters;
  for (let c = span.from[0]; c <= span.to[0]; c++) {
    const first = c === span.from[0] ? span.from[1] : 1;
    const last = c === span.to[0] ? span.to[1] : chapters[c - 1].length;
    for (let v = first; v <= last; v++) out.push({ where: `${c}:${v}`, text: chapters[c - 1][v - 1].replace(/\{[^}]*\}/g, '').trim() });
  }
  return out;
}
const textOf = (ref: string): string => parseRef(ref).flatMap(versesOf).map((v) => v.text).join(' ');
const testamentOf = (span: Span): Testament => (span.book < 39 ? 'ot' : 'nt');

/**
 * How the King James Version spells a place, where that differs from the name the app uses, and
 * the plain words it uses where it gives no name ("the river" for the Nile, "the sea" for the lake).
 */
const KJV_NAMES: Record<string, string[]> = {
  jerusalem: ['Jerusalem', 'Zion', 'Jebus', 'city of David'],
  megiddo: ['Megiddo', 'Armageddon'],
  magdala: ['Magdala', 'Magdalene'],
  cyrene: ['Cyrene', 'Cyrenian'],
  bethlehem: ['Bethlehem', 'Beth-lehem'],
  hebron: ['Hebron'],
  beersheba: ['Beer-sheba'],
  bethel: ['Beth-el'],
  engedi: ['En-gedi'],
  'beth-shemesh': ['Beth-shemesh'],
  'kiriath-jearim': ['Kirjath-jearim'],
  'valley-of-elah': ['valley of Elah'],
  mizpah: ['Mizpeh', 'Mizpah'],
  shechem: ['Shechem', 'Sichem'],
  'mount-gerizim': ['Gerizim', 'Ebal'],
  'mount-of-olives': ['mount of Olives', 'Olivet', 'mount Olivet'],
  bethesda: ['Bethesda'],
  siloam: ['Siloam'],
  samaria: ['Samaria'],
  'samaria-region': ['Samaria'],
  lydda: ['Lydda'],
  ashdod: ['Ashdod', 'Azotus'],
  ashkelon: ['Askelon', 'Ashkelon'],
  gerasenes: ['Gadarenes', 'Gergesenes'],
  'caesarea-philippi': ['Caesarea Philippi'],
  sidon: ['Sidon', 'Zidon', 'Zidonians'],
  tyre: ['Tyre', 'Tyrus'],
  'bethany-beyond-jordan': ['Bethabara'],
  penuel: ['Penuel', 'Peniel'],
  'jabesh-gilead': ['Jabesh-gilead', 'Jabesh'],
  'ramoth-gilead': ['Ramoth-gilead'],
  'mount-carmel': ['Carmel'],
  'mount-tabor': ['Tabor'],
  'mount-gilboa': ['Gilboa'],
  'mount-hermon': ['Hermon'],
  'mount-nebo': ['Nebo'],
  'sea-of-galilee': ['sea of Galilee', 'Chinnereth', 'Gennesaret', 'sea of Tiberias', 'the sea', 'the ship'],
  jordan: ['Jordan'],
  'dead-sea': ['salt sea'],
  cherith: ['Cherith'],
  judea: ['Judaea', 'Judah'],
  philistia: ['Philistines'],
  moab: ['Moab'],
  edom: ['Edom'],
  nile: ['the river'],
  on: ['On'],
  'red-sea': ['Red sea', 'the sea'],
  'mount-sinai': ['Sinai', 'Horeb'],
  'kadesh-barnea': ['Kadesh'],
  'ezion-geber': ['Ezion-geber'],
  'mount-hor': ['mount Hor'],
  ethiopia: ['Ethiopia', 'Ethiopians'],
  ur: ['Ur of the Chaldees'],
  babylon: ['Babylon', 'Babel'],
  susa: ['Shushan'],
  ecbatana: ['Achmetha'],
  euphrates: ['Euphrates'],
  tigris: ['Hiddekel'],
  chebar: ['Chebar'],
  ararat: ['Ararat'],
  assyria: ['Assyria'],
  media: ['Medes'],
  antioch: ['Antioch'],
  'antioch-pisidia': ['Antioch'],
  lebanon: ['Lebanon'],
  syria: ['Syria'],
  pergamum: ['Pergamos'],
  colossae: ['Colosse'],
  asia: ['Asia'],
  cenchreae: ['Cenchrea'],
  berea: ['Berea'],
  malta: ['Melita', 'the island', 'the land'],
  'fair-havens': ['fair havens'],
  crete: ['Crete'],
  'great-sea': ['great sea', 'sailed', 'ship'],
  adria: ['Adria'],
  italy: ['Italy'],
  goshen: ['Goshen'],
  egypt: ['Egypt'],
  rome: ['Rome'],
  cyprus: ['Cyprus'],
};

/** Stops where the verses mean the place without naming it: the journey and the reference. */
const IMPLIED = new Set([
  // The tomb was at Jerusalem.
  'risen|Luke 24:1-12',
  // "Gone up, and saluted the church": the app says this is usually taken to mean Jerusalem.
  'paul-2|Acts 18:22',
]);

const problems: string[] = [];
const warnings: string[] = [];
const dump: string[] = [];
const norm = (s: string) => s.toLowerCase().replace(/æ/g, 'ae').replace(/[’']/g, "'");
const names = (id: string, name: string, aka?: string): string[] =>
  KJV_NAMES[id] ?? [name.replace(/ \(.*\)$/, '').replace(/^(River|Brook|Pool of|Mount|The) /, ''), ...(aka ? aka.split(',').map((x) => x.trim()) : [])];

// ---------------------------------------------------------------- places
const ids = new Set<string>();
for (const p of PLACES) {
  if (ids.has(p.id)) problems.push(`${p.id}: the id is used twice`);
  ids.add(p.id);
  if (p.at && !PLACE_BY_ID.has(p.at)) problems.push(`${p.id}: lies in "${p.at}", which is not a place`);
  if (!p.facts.length) problems.push(`${p.id}: says nothing`);
  const [lon, lat] = p.ll;
  if (lon < -12 || lon > 62 || lat < 8 || lat > 52) problems.push(`${p.id}: is off the map (${p.ll.join(', ')})`);
  for (const f of p.facts) {
    let spans: Span[];
    try {
      spans = parseRef(f.ref);
    } catch (e) {
      problems.push(`${p.id}: "${f.ref}": ${(e as Error).message}`);
      continue;
    }
    for (const s of spans) if (testamentOf(s) !== f.t) problems.push(`${p.id}: "${f.ref}" is filed under the ${f.t === 'ot' ? 'Old' : 'New'} Testament`);
    const text = norm(textOf(f.ref));
    if (!names(p.id, p.name, p.aka).some((n) => text.includes(norm(n)))) warnings.push(`${p.id}: ${f.ref} does not name it (looked for ${names(p.id, p.name, p.aka).join(' / ')})`);
    if (f.q && !/\?$/.test(f.q)) problems.push(`${p.id}: the question does not end in a question mark: ${f.q}`);
    if (f.q && norm(f.q).includes(norm(p.name.replace(/ \(.*\)$/, '')))) problems.push(`${p.id}: the question gives its own answer away: ${f.q}`);
    if (!/[.!?"]$/.test(f.text)) problems.push(`${p.id}: the line does not end in a full stop: ${f.text}`);
    dump.push(`## ${p.name} [${p.id}] (${f.t.toUpperCase()}) ${f.ref}\nSAYS: ${f.text}${f.q ? `\nASKS: ${f.q}  ->  ${p.name}` : ''}\n` + spans.flatMap((s) => versesOf(s).map((v) => `   ${BOOKS[s.book]} ${v.where}  ${v.text}`)).join('\n'));
  }
}

// Two places must not share a question's wording, or a question would have two right answers.
const asked = new Map<string, string>();
for (const p of PLACES)
  for (const f of p.facts)
    if (f.q) {
      const other = asked.get(norm(f.q));
      if (other && other !== p.id) problems.push(`${p.id} and ${other} are asked with the same question: ${f.q}`);
      asked.set(norm(f.q), p.id);
    }

// ---------------------------------------------------------------- journeys
const journeyIds = new Set<string>();
for (const j of JOURNEYS) {
  if (journeyIds.has(j.id)) problems.push(`journey ${j.id}: the id is used twice`);
  journeyIds.add(j.id);
  try {
    parseRef(j.ref);
  } catch (e) {
    problems.push(`journey ${j.id}: "${j.ref}": ${(e as Error).message}`);
  }
  let stops;
  try {
    stops = stopsOf(j);
  } catch (e) {
    problems.push((e as Error).message);
    continue;
  }
  if (stops.length < 3) problems.push(`journey ${j.id}: has fewer than three stops`);
  if (stops[0].via.length || stops[0].sea) problems.push(`journey ${j.id}: the first stop has a way to it`);
  stops.forEach((s, i) => {
    const raw = j.stops[i];
    if (!s.ref) {
      problems.push(`journey ${j.id}, ${s.name}: no reference`);
      return;
    }
    let spans: Span[];
    try {
      spans = parseRef(s.ref);
    } catch (e) {
      problems.push(`journey ${j.id}, ${s.name}: "${s.ref}": ${(e as Error).message}`);
      return;
    }
    if (!/[.!?"]$/.test(s.text)) problems.push(`journey ${j.id}, ${s.name}: the line does not end in a full stop`);
    if (i > 0 && s.ll[0] === stops[i - 1].ll[0] && s.ll[1] === stops[i - 1].ll[1]) problems.push(`journey ${j.id}: ${s.name} comes twice running`);
    for (const v of raw.via ?? []) if (typeof v === 'string' && v !== '~' && !PLACE_BY_ID.has(v)) problems.push(`journey ${j.id}: no place "${v}" on the way`);
    // A stop given a name of its own is near a place, not at it, and one the text only implies is listed above.
    if (s.place && !raw.name && !IMPLIED.has(`${j.id}|${s.ref}`)) {
      const text = norm(textOf(s.ref));
      if (!names(s.place.id, s.place.name, s.place.aka).some((n) => text.includes(norm(n)))) warnings.push(`journey ${j.id}: ${s.ref} does not name ${s.place.name}`);
    }
    dump.push(`## JOURNEY ${j.title} [${j.id}] stop ${i + 1}: ${s.name}  ${s.ref}\nSAYS: ${s.text}\n` + spans.flatMap((sp) => versesOf(sp).map((v) => `   ${BOOKS[sp.book]} ${v.where}  ${v.text}`)).join('\n'));
  });
  dump.push(`## JOURNEY ${j.title} [${j.id}] summary  (${j.ref})\nSAYS: ${j.summary}`);
}

// ---------------------------------------------------------------- enough to play
for (const t of ['ot', 'nt', 'both'] as const) {
  const all = placesFor(t).filter((p) => !p.at);
  if (all.filter((p) => p.tier === 1).length < 8) problems.push(`${t}: fewer than eight well-known places for the easy level`);
  for (const r of REGIONS) {
    const n = placesFor(t, r.id).filter((p) => !p.at).length;
    console.log(`${t.padEnd(4)} ${r.id.padEnd(9)} ${String(n).padStart(3)} places`);
  }
  console.log(`${t.padEnd(4)} ${'all'.padEnd(9)} ${String(all.length).padStart(3)} places, ${all.filter((p) => p.tier === 1).length} well known, ${JOURNEYS.filter((j) => t === 'both' || j.t === t).length} journeys`);
}
const facts = PLACES.reduce((n, p) => n + p.facts.length, 0);
const questions = PLACES.reduce((n, p) => n + p.facts.filter((f) => f.q).length, 0);
console.log(`\n${PLACES.length} places, ${facts} lines about them, ${questions} questions; ${JOURNEYS.length} journeys with ${JOURNEYS.reduce((n, j) => n + j.stops.length, 0)} stops.`);

if (dumpFile) {
  writeFileSync(dumpFile, dump.join('\n\n') + '\n');
  console.log(`Every line beside its verses: ${dumpFile}`);
}
if (warnings.length) console.log(`\nTo look at (${warnings.length}):\n  ` + warnings.join('\n  '));
if (problems.length) {
  console.log(`\nWrong (${problems.length}):\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log('\nEvery reference exists and is filed under the right testament.');
