// Three editions of one app. The kids' edition is Globe Hopper as it has always been. The grown-up
// edition (Atlas) is the same game, data, scoring and back end with a calmer look and plainer words;
// players, progress and scoreboards are shared between those two, which read and write one save.
// The Bible edition has the grown-up edition's calm style and its own subject: the places and
// journeys of the Old and New Testaments on a map of their own. It keeps a save of its own.
//
// Which edition runs is decided once, when the page loads:
//   - the page says so (atlas.html carries data-edition="grownup", bible.html "bible"), or
//   - the app was built as one (VITE_EDITION, for a separate iPhone or Android app), or
//   - a browser test asks for it (window.__GH_EDITION__).
import { GROWNUP_CALM, GROWNUP_RULES, GROWNUP_TEXT } from '../edition/grownupText';
import { BIBLE_TEXT } from '../edition/bibleText';
import { testSwitch } from './hooks';

export type Edition = 'kids' | 'grownup' | 'bible';

export const BRANDS: Record<Edition, { name: string; short: string; tagline: string }> = {
  kids: { name: 'Globe Hopper', short: 'Globe Hopper', tagline: 'Maps & Flags Adventure' },
  grownup: { name: 'Globe Hopper Atlas', short: 'Atlas', tagline: 'World maps and flags quiz' },
  bible: { name: 'Lands of Milk and Honey', short: 'Milk & Honey', tagline: 'Places and journeys of the Old and New Testaments' },
};

const isEdition = (v: unknown): v is Edition => v === 'kids' || v === 'grownup' || v === 'bible';

function read(): Edition {
  const forced = testSwitch('__GH_EDITION__');
  if (isEdition(forced)) return forced;
  const page = typeof document !== 'undefined' ? document.documentElement.dataset.edition : undefined;
  if (page === 'grownup' || page === 'bible') return page;
  // Written out in full so the build can put the value straight into the code.
  if (import.meta.env.VITE_EDITION === 'bible') return 'bible';
  return import.meta.env.VITE_EDITION === 'grownup' ? 'grownup' : 'kids';
}

let cached: Edition | null = null;

export function edition(): Edition {
  return (cached ??= read());
}

/** Tests only: forget the edition so it is worked out again. */
export function resetEdition(): void {
  cached = null;
}

/** The Bible edition: its own subject, map, games and save. */
export const bible = (): boolean => edition() === 'bible';

/** Atlas itself: the countries game in the calm style (not the Bible edition, which shares that style). */
export const atlas = (): boolean => edition() === 'grownup';

/**
 * The calm, plain style: line icons, no mascot, plainer words, a sound instead of praise.
 * Atlas and the Bible edition both have it.
 */
export const grownUp = (): boolean => edition() !== 'kids';

export const brand = () => BRANDS[edition()];

/** Pick a value by edition: `ed('Let's fly!', 'Start')`. */
export function ed<T>(kids: T, grown: T): T {
  return grownUp() ? grown : kids;
}

/**
 * On-screen text for this edition. The kids' edition shows text as written. The grown-up edition
 * swaps whole lines it knows for plainer ones, then calms what is left (no "Poppy", no "!").
 * An empty result means "show nothing".
 */
export function tx(text: string): string {
  if (!grownUp() || !text) return text;
  const lead = text.match(/^\s*/)![0];
  const trail = text.match(/\s*$/)![0];
  const core = text.slice(lead.length, text.length - trail.length || undefined);
  if (!core) return text;
  // A player's own name, alone on a line, is shown as it was typed.
  if (typed.includes(core)) return text;
  const out = reword(hide(core));
  return out === undefined ? '' : lead + show(out) + trail;
}

/** A line in this edition's words: a whole line it knows, or else the rules. `undefined` means "show nothing". */
function reword(core: string): string | undefined {
  // The Bible edition's own wording comes first, then the plain wording it shares with Atlas.
  const known = (bible() ? BIBLE_TEXT[core] : undefined) ?? GROWNUP_TEXT[core];
  if (known !== undefined) return known || undefined;
  let out = core;
  for (const [from, to] of GROWNUP_RULES) out = out.replace(from, to);
  return out;
}

/**
 * What the players typed themselves (their names). A child called Poppy, or Max!, keeps that name
 * in the grown-up editions, where the rules would otherwise turn it into "the narrator" or "Max.".
 */
let typed: string[] = [];

export function keepAsTyped(words: Iterable<string>): void {
  typed = [];
  if (!grownUp()) return;
  // Only the names the rules would change need looking after; the longest first, so "Poppy Ann" wins over "Poppy".
  typed = [...new Set(words)].filter((w) => w && reword(w) !== w).sort((a, b) => b.length - a.length);
}

const WORD = /[\p{L}\p{N}]/u;
// Private-use characters stand in for a name while the rules run, so no rule can touch it.
const OPEN = '\uE000';
const CLOSE = '\uE001';

function hide(core: string): string {
  let out = core;
  typed.forEach((name, n) => {
    let from = 0;
    for (;;) {
      const i = out.indexOf(name, from);
      if (i < 0) break;
      const end = i + name.length;
      // Whole words only: a player called "Al" must not shield the middle of "Albania".
      const inside = (i > 0 && WORD.test(out[i - 1]) && WORD.test(name[0])) || (end < out.length && WORD.test(out[end]) && WORD.test(name[name.length - 1]));
      if (inside) {
        from = end;
        continue;
      }
      const token = OPEN + n + CLOSE;
      out = out.slice(0, i) + token + out.slice(end);
      from = i + token.length;
    }
  });
  return out;
}

function show(text: string): string {
  return typed.length ? text.replace(/\uE000(\d+)\uE001/g, (_, n: string) => typed[Number(n)] ?? '') : text;
}

/**
 * A country's fact or name for the screen: written as data, not as the app's own wording, so the
 * grown-up edition only calms its punctuation and never swaps its words.
 */
export function calm(text: string): string {
  if (!grownUp() || !text) return text;
  let out = text;
  for (const [from, to] of GROWNUP_CALM) out = out.replace(from, to);
  return out;
}
