// Puts the words of the Berean Standard Bible beside the verses chosen in src/bible/data/verse-choice.ts.
//
//   npx tsx scripts/make-verses.ts <folder of BSB .usj files>
//
// The files are BSB_usj.zip from https://github.com/BSB-publishing/bsb2usfm/releases (v5.21 was used). The Berean
// Standard Bible is in the public domain (https://berean.bible/terms.htm), and its words are kept as they are.
// Writes src/bible/data/verses.ts. Every chosen verse has to lie inside the passage its line cites.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { JOURNEY_VERSES, PLACE_VERSES } from '../src/bible/data/verse-choice';

const dir = process.argv[2];
if (!dir) throw new Error('Say which folder holds the BSB .usj files');

const CODES: Record<string, string> = {
  Genesis: 'GEN', Exodus: 'EXO', Numbers: 'NUM', Deuteronomy: 'DEU', Joshua: 'JOS', Judges: 'JDG', Ruth: 'RUT',
  '1 Samuel': '1SA', '2 Samuel': '2SA', '1 Kings': '1KI', '2 Kings': '2KI', '1 Chronicles': '1CH', '2 Chronicles': '2CH',
  Ezra: 'EZR', Nehemiah: 'NEH', Esther: 'EST', Psalm: 'PSA', Isaiah: 'ISA', Jeremiah: 'JER', Ezekiel: 'EZK', Daniel: 'DAN',
  Amos: 'AMO', Jonah: 'JON', Matthew: 'MAT', Mark: 'MRK', Luke: 'LUK', John: 'JHN', Acts: 'ACT', Romans: 'ROM',
  '1 Corinthians': '1CO', '2 Corinthians': '2CO', Galatians: 'GAL', Ephesians: 'EPH', Colossians: 'COL', Titus: 'TIT', Revelation: 'REV',
};

/** Spaces lost or gained in the files where a footnote stood. */
const SPACING: [string, string][] = [
  ['Jehoashwas', 'Jehoash was'],
  ['Elothin', 'Eloth in'],
  ['city,requiring', 'city, requiring'],
  ['you?”Jesus', 'you?” Jesus'],
  ['made , and', 'made, and'],
  ['Jerusalem .Then', 'Jerusalem. Then'],
];

interface Usj {
  type?: string;
  marker?: string;
  number?: string;
  content?: (Usj | string)[];
}

/** Headings, titles and cross-references: not the words of a verse. */
const NOT_TEXT = /^(h|toc\d|mt\d?|s\d?|r|ms\d?|mr|d|qa|sp|sr|rem|cl|cp|is\d?|ip)$/;

function readBook(code: string): Map<string, string> {
  const out = new Map<string, string>();
  let chapter = 0;
  let verse = 0;
  const add = (s: string) => {
    if (verse) out.set(`${chapter}:${verse}`, (out.get(`${chapter}:${verse}`) ?? '') + s);
  };
  const walk = (n: Usj | string): void => {
    if (typeof n === 'string') return add(n);
    if (n.type === 'chapter') {
      chapter = Number(n.number);
      verse = 0;
      return;
    }
    if (n.type === 'verse') {
      verse = parseInt(n.number!, 10);
      return;
    }
    if (n.type === 'note' || n.type === 'book' || (n.type === 'para' && NOT_TEXT.test(n.marker ?? ''))) return;
    if (n.type === 'para') add(' ');
    n.content?.forEach(walk);
  };
  (JSON.parse(readFileSync(join(dir, `${code}.usj`), 'utf8')) as Usj).content!.forEach(walk);
  return out;
}

/** A verse on its own: dots where the sentence began before it or goes on after it, and its speech marks in pairs. */
function alone(s: string): string {
  let t = s.replace(/\s+/g, ' ').replace(/\s*—\s*/g, '—').trim();
  if (/^[a-z]/.test(t)) t = `… ${t}`;
  if (!/[.!?](?:[”’)]|\s)*$/.test(t)) t = `${t.replace(/[\s,;:—-]+$/, '')} …`;
  let open = 0;
  let before = false;
  for (const c of t) {
    if (c === '“') open++;
    else if (c === '”') {
      if (open) open--;
      else before = true;
    }
  }
  return `${before ? '“' : ''}${t}${open ? '”' : ''}`;
}

const books = new Map<string, Map<string, string>>();
const wanted = [...new Set([...Object.values(PLACE_VERSES), ...Object.values(JOURNEY_VERSES)].flat())];
const lines = wanted.map((ref) => {
  const m = /^(.+) (\d+:\d+)$/.exec(ref);
  const code = m && CODES[m[1]];
  if (!m || !code) throw new Error(`Not a verse: ${ref}`);
  if (!books.has(code)) books.set(code, readBook(code));
  let text = books.get(code)!.get(m[2]);
  if (!text?.trim()) throw new Error(`No words for ${ref}`);
  for (const [bad, good] of SPACING) text = text.replace(bad, good);
  return `  '${ref}': ${JSON.stringify(alone(text))},`;
});
writeFileSync(
  new URL('../src/bible/data/verses.ts', import.meta.url),
  `// Made by scripts/make-verses.ts: do not edit.
// The Holy Bible, Berean Standard Bible, BSB: in the public domain (https://berean.bible/terms.htm).
export const VERSES: Record<string, string> = {
${lines.join('\n')}
};
`,
);
console.log(`${wanted.length} verses`);
