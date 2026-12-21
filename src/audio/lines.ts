// Everything Poppy (the narrator) can say. Each line has a clip id (an mp3 in public/voice/)
// plus the text used for captions and as a fallback for the device's own voice.
import type { Entity } from '../core/entities';
import { withThe } from '../core/entities';
import { neighboursOf } from '../data/neighbours';
import { TERRITORIES, territoryClipId } from '../data/territories';

export interface Say {
  /** clip id, e.g. 'p_correct_3' or 'c_fr' */
  id: string;
  /** what should be spoken (may contain pronunciation respellings) */
  text: string;
  /** what is shown in the caption bubble */
  caption: string;
  /** false: if Poppy has no recording, stay quiet instead of using the phone's voice */
  fallback?: boolean;
  /** true: never spoken (by Poppy or the phone), only captioned. Used for the quiet flag-only entries. */
  silent?: boolean;
}

export const PHRASES = {
  welcome: ["Hi there! I'm Poppy, your hot air balloon guide. Let's explore the world!"],
  who: ["Who's exploring today?", "Who's ready for an adventure?"],
  newPlayer: ['A new explorer! Type your name and pick a buddy.'],
  hello: [
    'Welcome back, explorer!',
    "Hooray, you're back! Where shall we fly today?",
    'Hello again! Ready for take off?',
  ],
  choose: ['Pick a game!', 'What shall we play today?'],
  setup: ['Choose your adventure!'],
  advanced: ['Challenges! These are for expert explorers.', 'Ready for a real challenge?'],
  clock: ['Beat the clock! How many can you get?', 'The clock is ticking! Ready?'],
  pin: ["Pin Drop! I'll drop a pin, and tell you how far away the mystery country is."],
  qPin: ['Which country is this far from the pin?', 'The pin has landed! Which country is on the ring?', 'How far is it? Find the country on the ring!'],
  colours: ["Flag Colours! I'll show you how much of each colour a flag has. Whose flag is it?"],
  qColours: ['Whose flag has these colours?', 'Which flag is made of these colours?', 'Look at the colours! Whose flag is it?'],
  neighbours: ["Neighbours! I'll show you a country. Which country is next door?"],
  spin: ['Hold on tight! The map is turning.', 'Twist and turn! North is not always at the top.'],
  go: ['Ready, set, fly!', 'Up, up and away!', 'Here we go!', "Let's take off!"],
  qMap: ['Which country is this?', 'Where in the world are we?', 'Which country is glowing?', 'Do you know this country?'],
  qFlag: ['Whose flag is this?', 'Which country waves this flag?', 'Do you know this flag?'],
  qMapOld: ['This place is from long ago. What was it called?', 'Time travel! Which old country is this?'],
  qFlagOld: ['This flag is from history. Whose was it?', 'An old flag! Who used it?'],
  correct: [
    'Awesome!',
    'You got it!',
    'Fantastic!',
    'Brilliant!',
    'Woohoo!',
    'Nailed it!',
    'Super!',
    'Way to go!',
    'Amazing!',
    'Spot on!',
    'Balloon-tastic!',
    'Yes! Great job!',
    "You're a star!",
    'Excellent!',
    'Perfect!',
  ],
  streak3: ['Three in a row!'],
  streak5: ["Five in a row! You're on fire!"],
  streak10: ["Ten in a row! You're unstoppable!"],
  streak15: ['Fifteen in a row! Incredible!'],
  streak20: ["Twenty in a row! You're a geography legend!"],
  wrong: ['Oops!', 'Not quite!', 'Good try!', 'Uh oh!', 'Hmm, not that one!'],
  timeUp: ["Time's up!", 'Oh no, the clock ran out!'],
  lastLife: ['Careful! This is your last heart!'],
  lastQuestion: ['Last question!', 'Final question! Make it count!'],
  halfway: ['Halfway there! Keep going!'],
  fifty: ['Poof! Some wrong answers disappeared!'],
  hint: ["Here's a clue!", 'Let me give you a hint!'],
  end: ['What a trip!', 'Great game!', 'Well done, explorer!'],
  stars3: ["Three stars! You're a geography superstar!"],
  stars2: ['Two stars! Really great flying!'],
  stars1: ["One star! Keep practicing and you'll soar even higher!"],
  stars0: ["Every great explorer starts somewhere. Let's try again!"],
  perfect: ['A perfect game! You got every single one!'],
  highScore: ['A new high score! Hooray!'],
  personalBest: ["That's your best score ever!"],
  sticker: ['You earned a new sticker!'],
  stamps: ['You got new stamps for your passport!'],
  explore: ['Spin the globe and tap any country to learn about it!'],
  exploreOld: ['These are countries from long ago. Tap one to find out more!'],
  passport: ['This is your passport! Every country you get right earns a stamp.'],
  trophies: ['Here are the high scores!'],
  stickers: ["Here's your sticker book!"],
  survival: ['Survival mode! You have three hearts. How far can you fly?'],
  outOfHearts: ['Out of hearts!'],
  testVoice: ["Hi! I'm Poppy! This is how I sound."],
  random: ["Let's fly somewhere new!"],
  oceanPacific: ["That's the Pacific Ocean, the biggest ocean on Earth!"],
  oceanAtlantic: ["That's the Atlantic Ocean!"],
  oceanIndian: ["That's the Indian Ocean!"],
  oceanArctic: ["That's the Arctic Ocean, the coldest ocean of all!"],
  oceanSouthern: ["That's the Southern Ocean, all around Antarctica!"],
  seaMediterranean: ["That's the Mediterranean Sea!"],
  seaCaribbean: ["That's the Caribbean Sea!"],
  seaBlack: ["That's the Black Sea!"],
  seaCaspian: ["That's the Caspian Sea, the biggest lake in the world!"],
  territory: ['This place belongs to another country.'],
  tapShape: ['Tap inside one of the dotted shapes, or pick a name below!'],
  bye: ['See you next time, explorer!'],
} as const satisfies Record<string, readonly string[]>;

export type PhraseKey = keyof typeof PHRASES;

export const MAX_GOT = 60;

export function phrase(key: PhraseKey, index?: number): Say {
  const list = PHRASES[key];
  const i = index ?? Math.floor(Math.random() * list.length);
  const text = list[i % list.length];
  return { id: `p_${key.toLowerCase()}_${i % list.length}`, text, caption: text };
}

function numberWord(n: number): string {
  const ones = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty'];
  if (n < 20) return ones[n];
  return tens[Math.floor(n / 10)] + (n % 10 ? '-' + ones[n % 10] : '');
}

export function gotRight(n: number): Say {
  const k = Math.max(0, Math.min(MAX_GOT, Math.round(n)));
  if (n > MAX_GOT) {
    const text = 'You got so many right!';
    return { id: 'p_got_many', text, caption: text };
  }
  const text = k === 0 ? "Let's try again!" : `You got ${numberWord(k)} right!`;
  return { id: `p_got_${k}`, text, caption: k === 0 ? text : `You got ${k} right!` };
}

const clipKey = (code: string) => code.toLowerCase();

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Lines that are specific to one country / historical entity. */
export function entityLines(e: Entity) {
  const k = clipKey(e.code);
  const spoken = withThe(e.say);
  const shown = withThe(e.name);
  const was = e.historical ? 'was' : 'is';
  const quiet = e.silent ? { silent: true } : {};
  return {
    correct: { id: `c_${k}`, text: `That's ${spoken}!`, caption: `That's ${shown}!`, ...quiet },
    answer: { id: `a_${k}`, text: `The answer is ${spoken}.`, caption: `The answer is ${shown}.`, ...quiet },
    find: { id: `q_${k}`, text: `Find the flag of ${spoken}!`, caption: `Find the flag of ${shown}!`, ...quiet },
    fact: { id: `f_${k}`, text: e.fact, caption: e.fact, ...quiet },
    intro: {
      id: `x_${k}`,
      text: `${cap(spoken)}! The capital ${was} ${e.capitalSay}.`,
      caption: `${cap(shown)}! The capital ${was} ${e.capital}.`,
      ...quiet,
    },
  } satisfies Record<string, Say>;
}

/** Neighbours: the question about one of today's countries. */
export function neighbourLine(e: Entity): Say {
  return { id: `n_${clipKey(e.code)}`, text: `Which country is a neighbour of ${withThe(e.say)}?`, caption: `Which country is a neighbour of ${withThe(e.name)}?` };
}

export function territoryLine(key: string): Say | null {
  const t = TERRITORIES[key];
  if (!t) return null;
  return { id: territoryClipId(key), text: t.note, caption: t.note };
}

/** Fact number `index` (0 = the original fact) for an entity. */
export function factLine(e: Entity, index: number, text: string): Say {
  const k = clipKey(e.code);
  return { id: index === 0 ? `f_${k}` : `f_${k}_${index}`, text, caption: text, fallback: false, ...(e.silent ? { silent: true } : {}) };
}

/** Every clip the voice generator should produce. */
/** Phrases the grown-up edition still says: what was tapped in Explore (oceans, seas, territories). */
const GROWNUP_PHRASES = /^p_(ocean|sea|territory|tapshape)/;

/**
 * Whether the grown-up edition ever says this line. It has no chatty guide (most `p_` phrases go),
 * and nothing is said about an answer, which gets a sound instead (`c_` and `a_`). What is left:
 * questions that name a country, facts, and places in Explore. Its own voice is recorded for these only.
 */
export function saidInGrownup(id: string): boolean {
  if (id.startsWith('p_')) return GROWNUP_PHRASES.test(id);
  return !/^[ca]_/.test(id);
}

export function allLines(entities: Entity[], extraFacts: Record<string, string[]> = {}): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = [];
  for (const key of Object.keys(TERRITORIES)) {
    const t = territoryLine(key)!;
    out.push({ id: t.id, text: t.text });
  }
  for (const key of Object.keys(PHRASES) as PhraseKey[]) {
    PHRASES[key].forEach((_, i) => {
      const s = phrase(key, i);
      out.push({ id: s.id, text: s.text });
    });
  }
  for (let n = 0; n <= MAX_GOT; n++) {
    const s = gotRight(n);
    out.push({ id: s.id, text: s.text });
  }
  const many = gotRight(MAX_GOT + 1);
  out.push({ id: many.id, text: many.text });
  for (const e of entities) {
    // The quiet flag-only entries have no recordings at all.
    if (e.silent) continue;
    const l = entityLines(e);
    for (const s of Object.values(l)) out.push({ id: s.id, text: s.text });
    if (!e.historical && neighboursOf(e.code).length) {
      const s = neighbourLine(e);
      out.push({ id: s.id, text: s.text });
    }
    (extraFacts[e.code] ?? []).forEach((text, i) => {
      const s = factLine(e, i + 1, text);
      out.push({ id: s.id, text: s.text });
    });
  }
  return out;
}
