// The verse shown with a question: the words of the Berean Standard Bible (public domain), kept as they are,
// except that while the question is open the answer's own name is left as a gap to fill.
import { VERSES } from './data/verses';
import { givesAway, type BQuestion, type Lesson } from './quiz';

export interface Scripture {
  /** The words, in pieces; the answer's name stands between them. */
  pieces: string[];
  /** Chapter and verse, or null when the book's name would say the answer. */
  ref: string | null;
}

export const verseText = (l: Lesson): string => VERSES[l.verse] ?? '';

/** Words in the names of places and journeys that say nothing about which one it is. */
const COMMON = new Set(
  ('mount mountains river sea great the of valley country beyond land lake city roman province dead salt red fair pool and at on in to from his her their a as by with ' +
    'journey journeys travels flight first second third last around through before after teaches heals begins enters taken sold leaves later called home homeland people woman believers visits run birth childhood voyage broken ministry slave cross seven').split(' '),
);

/** What a verse may call an answer, besides the names on the map. */
const ALSO: Record<string, string> = {
  rome: 'Romans?', media: 'Medes?', philistia: 'Philistines?', jerusalem: 'Zion|City of David', megiddo: 'Armageddon', chebar: 'Kebar',
  magdala: 'Magdalene', mesopotamia: 'Aram-naharaim', crete: 'Cretans?', bethel: 'house of God', 'mount-sinai': 'mountain of God',
  abraham: 'Abram', joshua: 'Israel(?:ites)?', exodus: 'Israel|Moses', jacob: 'Israel', nativity: 'Bethlehem',
};

/** A pattern for one name and what is made from it: Berea and Bereans, Ethiopia and Ethiopian. */
function pattern(word: string): string {
  if (word.length <= 3) return word;
  if (word.length === 4) return `${word}(?:s|ites?|itess)?`;
  const stem = word.replace(/(?:ia|ea|ae|us|um|a|e)$/, '');
  return `(?:${stem.length >= 4 ? `${stem}|` : ''}${word})[a-z]*`;
}

function patterns(names: string[]): string[] {
  const plain = names.map((n) => n.replace(/\(.*?\)/g, '').replace(/^The /, '').trim()).filter(Boolean);
  const words = plain.flatMap((n) => n.split(/[\s,]+/)).flatMap((w) => (w.includes('-') ? [w, ...w.split('-').filter((x) => x.length > 4)] : [w]));
  return [...plain.filter((n) => n.includes(' ')), ...words.map((w) => w.replace(/[’'].*$/, '')).filter((w) => w.length > 1 && !COMMON.has(w.toLowerCase())).map(pattern)];
}

/** The verse for a question that is still open. */
export function scriptureFor(q: BQuestion, l: Lesson): Scripture {
  const text = verseText(l);
  const ref = givesAway(q, l.verse) ? null : l.verse;
  // Find the Place names its place in the question: there is nothing to hide.
  if (q.kind === 'finder') return { pieces: [text], ref };
  const right = q.choices.find((c) => c.id === q.answer)!;
  const who = q.kind === 'journey' && q.form === 'who';
  const id = who ? q.journey!.id : right.place?.id;
  const names = who ? [right.label, right.full ?? '', right.sub ?? ''] : [right.label, right.place?.name ?? '', ...(right.place?.aka?.split(',') ?? [])];
  const all = [...(id && ALSO[id] ? [ALSO[id]] : []), ...patterns(names)];
  // The town called On is only ever "of On": the word itself begins many a sentence.
  if (id === 'on') return { pieces: text.replace(/\bof On\b/g, 'of \0').split('\0'), ref };
  // Short names are matched as they are written, so that "ai" in a word is not taken for Ai.
  const re = new RegExp(`\\b(?:${all.join('|')})\\b`, all.some((p) => p.length <= 3) && !who ? 'g' : 'gi');
  // Two names side by side leave one gap.
  return { pieces: text.split(re).filter((t, i, all) => i === 0 || i === all.length - 1 || t.trim()), ref };
}
