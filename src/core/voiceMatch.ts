// Turns what the microphone heard into a game command (touch-free play).
// Pure logic, no browser APIs, so it can be unit tested.

export type VoiceCommand =
  | { type: 'choice'; index: number; by: 'colour' | 'number' | 'name' }
  | { type: 'next' }
  | { type: 'hint' }
  | { type: 'fifty' }
  | { type: 'repeat' };

/** The four answer buttons, in order, and the words that pick them. */
export const COLOUR_NAMES = ['Red', 'Yellow', 'Green', 'Blue'] as const;

// Includes words speech recognisers often hear instead of the colour.
const COLOUR_WORDS: string[][] = [
  ['red', 'read', 'rad', 'bread', 'pink', 'rent', 'wed'],
  ['yellow', 'yello', 'yellows', 'jello', 'mellow'],
  ['green', 'greens', 'teal', 'grin', 'queen'],
  ['blue', 'blew', 'blu', 'blues', 'boo', 'glue'],
];

const NUMBER_WORDS: string[][] = [
  ['one', '1', 'first', 'won'],
  ['two', '2', 'second', 'too'],
  ['three', '3', 'third', 'tree'],
  ['four', '4', 'fourth', 'fore'],
];

const NEXT_WORDS = ['next', 'continue', 'go', 'okay', 'ok', 'skip', 'onward'];
const HINT_WORDS = ['hint', 'clue', 'help'];
const FIFTY_WORDS = ['fifty', '50'];
const REPEAT_WORDS = ['repeat', 'again', 'pardon'];

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let last = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1));
      last = tmp;
    }
  }
  return prev[b.length];
}

/** How well `name` (already normalised) is contained in the heard words. 0 = no match. */
function nameScore(words: string[], name: string): number {
  const target = name.replace(/^the /, '');
  if (!target) return 0;
  const n = target.split(' ').length;
  const slack = target.length >= 9 ? 2 : target.length >= 5 ? 1 : 0;
  let best = 0;
  for (let i = 0; i + n <= words.length; i++) {
    const heard = words.slice(i, i + n).join(' ');
    const d = editDistance(heard, target);
    if (d <= slack) best = Math.max(best, target.length * 10 - d * 15);
  }
  return best;
}

export interface VoiceContext {
  phase: 'question' | 'feedback';
  /** names (and other accepted names) of each answer button; empty list for picture answers */
  names: string[][];
  /** how many answer buttons there are */
  count: number;
  /** false while Poppy is talking, so her own words can't pick an answer by name */
  allowNames: boolean;
}

export function matchVoice(transcript: string, ctx: VoiceContext): VoiceCommand | null {
  const text = normalise(transcript);
  if (!text) return null;
  const words = text.split(' ');

  if (ctx.phase === 'feedback') {
    return words.some((w) => NEXT_WORDS.includes(w)) ? { type: 'next' } : null;
  }

  // A colour is the clearest signal: the last one said wins ("red... no, blue!").
  for (let i = words.length - 1; i >= 0; i--) {
    const c = COLOUR_WORDS.findIndex((list) => list.includes(words[i]));
    if (c >= 0 && c < ctx.count) return { type: 'choice', index: c, by: 'colour' };
  }

  if (ctx.allowNames && ctx.names.length) {
    let best = -1;
    let bestScore = 0;
    let tie = false;
    ctx.names.forEach((list, i) => {
      const score = Math.max(0, ...list.map((n) => nameScore(words, normalise(n))));
      if (score > bestScore) {
        best = i;
        bestScore = score;
        tie = false;
      } else if (score === bestScore && score > 0) {
        tie = true;
      }
    });
    if (best >= 0 && !tie) return { type: 'choice', index: best, by: 'name' };
  }

  // Numbers only count in a short phrase ("two", "number two"), since "to" and "for" are everywhere.
  if (words.length <= 3) {
    for (let i = words.length - 1; i >= 0; i--) {
      const n = NUMBER_WORDS.findIndex((list) => list.includes(words[i]));
      if (n >= 0 && n < ctx.count) return { type: 'choice', index: n, by: 'number' };
    }
  }

  if (words.some((w) => FIFTY_WORDS.includes(w))) return { type: 'fifty' };
  if (words.some((w) => HINT_WORDS.includes(w))) return { type: 'hint' };
  if (words.some((w) => REPEAT_WORDS.includes(w))) return { type: 'repeat' };
  return null;
}
