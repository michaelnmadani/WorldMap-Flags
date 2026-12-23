import { afterEach, describe, expect, it } from 'vitest';
import { BRANDS, edition, resetEdition, tx } from '../../src/core/edition';
import { defaultBibleSettings } from '../../src/core/store';
import { BibleQuiz, givesAway, kindsFor, lessonFor, poolCounts, quizName, regionsFor } from '../../src/bible/quiz';
import { PLACES, PLACE_BY_ID, inTestament } from '../../src/bible/places';
import { JOURNEYS, stopsOf } from '../../src/bible/journeys';
import { AWARDS } from '../../src/bible/awards';
import { MAP_LABELS } from '../../src/bible/labels';
import { sharesName } from '../../src/bible/map';
import { FEATURES } from '../../src/bible/data/features';
import { RELIEF, STREAMS } from '../../src/bible/data/relief';
import { scriptureFor, verseText } from '../../src/bible/scripture';
import { JOURNEY_VERSES, PLACE_VERSES } from '../../src/bible/data/verse-choice';
import { VERSES } from '../../src/bible/data/verses';
import type { BiblePrefs, BLevel, BMode, TestamentChoice } from '../../src/bible/types';

const as = (e: 'kids' | 'grownup' | 'bible' | undefined) => {
  (globalThis as { __GH_EDITION__?: string }).__GH_EDITION__ = e;
  resetEdition();
};
afterEach(() => as(undefined));

/** A repeatable random number source, so a failing game can be played again. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const MODES: BMode[] = ['place', 'finder', 'story', 'journey', 'mix'];
const LEVELS: BLevel[] = ['easy', 'medium', 'hard'];
const TESTAMENTS: TestamentChoice[] = ['ot', 'nt', 'both'];

function play(prefs: BiblePrefs, seed: number) {
  const quiz = new BibleQuiz(prefs, { rng: seeded(seed) });
  const asked = [];
  while (!quiz.isOver) {
    const q = quiz.next();
    if (!q) break;
    asked.push(q);
    // Answer right on even questions and wrong on odd ones, so both paths run.
    const wrong = q.choices.find((c) => c.id !== q.answer)!;
    quiz.answer(asked.length % 2 ? q.answer : wrong.id, 3000, 0);
  }
  return { quiz, asked };
}

/** Whether a verse lies inside a passage such as "Acts 9:32-11:18" or "Genesis 23:17-20; 24:1, 5". */
function inPassage(verse: string, passage: string): boolean {
  const v = /^(.+) (\d+):(\d+)$/.exec(verse)!;
  const at = Number(v[2]) * 1000 + Number(v[3]);
  let book = '';
  let chapter = 0;
  for (const raw of passage.split(/[;,]/)) {
    const m = /^((?:\d )?[A-Za-z][A-Za-z ]*? )?(?:(\d+):)?(\d+)(?:-(?:(\d+):)?(\d+))?$/.exec(raw.trim())!;
    if (!m) throw new Error(`Cannot read ${raw} in ${passage}`);
    if (m[1]) [book, chapter] = [m[1].trim(), 0];
    const whole = !m[2] && (m[1] || !chapter);
    if (m[2]) chapter = Number(m[2]);
    const from = whole ? Number(m[3]) * 1000 : chapter * 1000 + Number(m[3]);
    const to = whole ? Number(m[5] ?? m[3]) * 1000 + 999 : Number(m[4] ?? chapter) * 1000 + Number(m[5] ?? m[3]);
    if (m[4]) chapter = Number(m[4]);
    if (book === v[1] && at >= from && at <= to) return true;
  }
  return false;
}

describe('Lands of Milk and Honey', () => {
  it('is its own edition with its own name', () => {
    as('bible');
    expect(edition()).toBe('bible');
    expect(BRANDS.bible.name).toBe('Lands of Milk and Honey');
    expect(BRANDS.bible.short).toBe('Milk & Honey');
  });

  it('keeps its music and voice off until the player turns them on', () => {
    expect(defaultBibleSettings().music).toBe(false);
    expect(defaultBibleSettings().narrator).toBe('off');
  });

  it('words the levels for places, not countries', () => {
    as('bible');
    expect(tx('More places')).toBe('More places');
    expect(tx('Best-known places')).toBe('Best-known places');
    expect(tx('Passport')).toBe('Places');
  });

  for (const mode of MODES)
    for (const level of LEVELS)
      for (const testament of TESTAMENTS)
        it(`plays a full ${mode} game on ${level}, ${testament}`, () => {
          const prefs: BiblePrefs = { mode, level, testament, region: 'all', length: 20, timer: 0 };
          const { quiz, asked } = play(prefs, mode.length * 31 + level.length * 7 + testament.length);
          expect(asked.length).toBe(20);
          expect(quiz.records.length).toBe(20);
          for (const q of asked) {
            const ids = q.choices.map((c) => c.id);
            const labels = q.choices.map((c) => c.label.toLowerCase());
            expect(new Set(ids).size, q.prompt).toBe(ids.length);
            expect(new Set(labels).size, `${q.prompt}: ${labels.join(', ')}`).toBe(labels.length);
            expect(ids).toContain(q.answer);
            expect(q.choices.length).toBe(level === 'easy' ? 3 : 4);
            if (q.place && testament !== 'both') expect(inTestament(q.place, testament), q.prompt).toBe(true);
            if (q.journey && testament !== 'both') expect(q.journey.t).toBe(testament);
            expect(kindsFor(prefs)).toContain(q.kind);
          }
          // Nothing comes back twice in a row.
          for (let i = 1; i < asked.length; i++) expect(asked[i].key === asked[i - 1].key && asked[i].prompt === asked[i - 1].prompt).toBe(false);
        });

  it('can keep to one part of the map', () => {
    for (const t of TESTAMENTS)
      for (const r of regionsFor(t)) {
        const prefs: BiblePrefs = { mode: 'place', level: 'hard', testament: t, region: r, length: 10, timer: 0 };
        expect(poolCounts(prefs).places).toBeGreaterThan(0);
        const { asked } = play(prefs, 7);
        expect(asked.length).toBe(10);
        for (const q of asked) expect(q.place?.region).toBe(r);
      }
  });

  it('ends a survival game after three wrong answers', () => {
    const quiz = new BibleQuiz({ mode: 'place', level: 'easy', testament: 'both', region: 'all', length: 'survival', timer: 0 }, { rng: seeded(3) });
    for (let i = 0; i < 3; i++) {
      const q = quiz.next()!;
      quiz.answer(q.choices.find((c) => c.id !== q.answer)!.id, 1000, 0);
    }
    expect(quiz.isOver).toBe(true);
  });

  it('has places and journeys that hang together', () => {
    expect(PLACES.length).toBeGreaterThanOrEqual(150);
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
    for (const p of PLACES) {
      expect(p.facts.length, p.id).toBeGreaterThan(0);
      if (!p.at) {
        const [lon, lat] = p.ll;
        expect(lon, p.id).toBeGreaterThan(-10);
        expect(lon, p.id).toBeLessThan(60);
        expect(lat, p.id).toBeGreaterThan(10);
        expect(lat, p.id).toBeLessThan(48);
      }
    }
    expect(JOURNEYS.length).toBeGreaterThanOrEqual(20);
    for (const j of JOURNEYS) {
      const stops = stopsOf(j);
      expect(stops.length, j.id).toBeGreaterThanOrEqual(2);
      for (const s of j.stops) if ('place' in s && typeof s.place === 'string') expect(PLACE_BY_ID.has(s.place), `${j.id}: ${s.place}`).toBe(true);
    }
  });

  it('never names a stop of the journey in what a question calls it', () => {
    // The words of a name that say which place it is: 'Sea of Galilee' is given away by 'Galilee'.
    const words = (n: string) => (n.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => w.length > 3 && !/^(mount|river|beyond|crossing|across|lake|road|home|long|through|great|city|antioch|country|wilderness|olives)$/.test(w));
    for (const j of JOURNEYS) {
      const said = quizName(j).toLowerCase();
      for (const s of stopsOf(j)) for (const w of words(s.name)) expect(said.includes(w), `${quizName(j)}: ${s.name}`).toBe(false);
      for (const land of ['canaan', 'egypt', 'babylon', 'samaria', 'galilee', 'judea', 'jerusalem', 'rome', 'coast']) expect(said.includes(land), `${quizName(j)}: ${land}`).toBe(false);
    }
    expect(new Set(JOURNEYS.map(quizName)).size).toBe(JOURNEYS.length);
    const prefs: BiblePrefs = { mode: 'journey', level: 'hard', testament: 'both', region: 'all', length: 30, timer: 0 };
    for (let seed = 1; seed < 12; seed++) for (const q of play(prefs, seed).asked) {
      const right = q.choices.find((c) => c.id === q.answer)!;
      if (q.form === 'next') expect(q.prompt.toLowerCase().includes(right.label.toLowerCase()), q.prompt).toBe(false);
      else expect(right.label).toBe(quizName(q.journey!));
    }
  });

  it('keeps the name of the book back when it is the answer', () => {
    let kept = 0;
    let shown = 0;
    for (const mode of MODES)
      for (let seed = 1; seed < 8; seed++)
        for (const q of play({ mode, level: 'hard', testament: 'both', region: 'all', length: 30, timer: 0 }, seed).asked) {
          const lesson = lessonFor(q, 'both', seed, true)!;
          expect(lesson.ref, q.prompt).toMatch(/\d/);
          const right = q.choices.find((c) => c.id === q.answer)!;
          if (givesAway(q, lesson.ref)) kept++;
          else {
            shown++;
            const stems = [['Ephes', 'Ephesus'], ['Philipp', 'Philippi'], ['Coloss', 'Colossae'], ['Thessalon', 'Thessalonica'], ['Corinth', 'Corinth'], ['Rom', 'Rome'], ['Ruth', 'Ruth and Naomi'], ['Jonah', "Jonah's journey"], ['Exodus', 'The Exodus']];
            if (q.kind !== 'finder') for (const [book, name] of stems) expect(lesson.ref.includes(book) && right.label === name, `${lesson.ref}: ${name}`).toBe(false);
          }
        }
    expect(kept).toBeGreaterThan(0);
    expect(shown).toBeGreaterThan(kept * 10);
  });

  it('has the words of a verse for every line, from the passage the line cites', () => {
    const used = new Set<string>();
    const check = (what: string, verse: string | undefined, passage: string) => {
      expect(verse, what).toBeTruthy();
      expect(VERSES[verse!]?.length, `${what}: ${verse}`).toBeGreaterThan(20);
      expect(inPassage(verse!, passage), `${what}: ${verse} in ${passage}`).toBe(true);
      used.add(verse!);
    };
    for (const p of PLACES) {
      expect(PLACE_VERSES[p.id], p.id).toHaveLength(p.facts.length);
      p.facts.forEach((f, i) => check(`${p.id} ${i}`, PLACE_VERSES[p.id][i], f.ref));
    }
    for (const j of JOURNEYS) {
      expect(JOURNEY_VERSES[j.id], j.id).toHaveLength(j.stops.length + 1);
      check(j.id, JOURNEY_VERSES[j.id][0], j.ref);
      j.stops.forEach((s, i) => check(`${j.id} stop ${i}`, JOURNEY_VERSES[j.id][i + 1], s.ref ?? j.ref));
    }
    expect(Object.keys(VERSES).filter((v) => !used.has(v))).toEqual([]);
    // Spaces are lost easily where a footnote stood.
    for (const [ref, t] of Object.entries(VERSES)) expect(t, ref).not.toMatch(/ [.,;!?]|[.,;?!][A-Za-z]|”[A-Za-z]|\s{2}|[<>{}|\\]/);
  });

  it('leaves a gap in the verse where it names the answer', () => {
    let gaps = 0;
    for (const mode of MODES)
      for (let seed = 1; seed < 12; seed++)
        for (const q of play({ mode, level: 'hard', testament: 'both', region: 'all', length: 30, timer: 0 }, seed).asked) {
          const lesson = lessonFor(q, 'both', seed, true)!;
          const { pieces, ref } = scriptureFor(q, lesson);
          expect(pieces.join('').trim().length, lesson.verse).toBeGreaterThan(15);
          expect(ref).toBe(givesAway(q, lesson.verse) ? null : lesson.verse);
          if (q.kind === 'finder') {
            expect(pieces).toEqual([verseText(lesson)]);
            continue;
          }
          gaps += pieces.length - 1;
          // The words that are left are the verse's own, in order.
          let from = 0;
          for (const t of pieces) {
            from = verseText(lesson).indexOf(t, from);
            expect(from, `${lesson.verse}: ${t}`).toBeGreaterThanOrEqual(0);
            from += t.length;
          }
          const right = q.choices.find((c) => c.id === q.answer)!;
          const names = [right.label, right.place?.name, ...(right.place?.aka?.split(', ') ?? [])].filter((n): n is string => !!n && n !== 'On');
          for (const n of names) expect(new RegExp(`\\b${n}\\b`).test(pieces.join(' ____ ')), `${lesson.verse}: ${n}`).toBe(false);
        }
    expect(gaps).toBeGreaterThan(300);
  });

  it('leaves names off a quiz map that would give the answer away', () => {
    expect(sharesName('The Great Sea\n(Mediterranean)', 'The Great Sea')).toBe(true);
    expect(sharesName('River Jordan', 'Bethany beyond the Jordan')).toBe(true);
    expect(sharesName('Mountains of Sinai', 'Mount Sinai')).toBe(true);
    expect(sharesName('Mount Ebal', 'Mount Gerizim and Mount Ebal')).toBe(true);
    expect(sharesName('Red Sea', 'Dead Sea')).toBe(false);
    expect(sharesName('Jordan Valley', 'Valley of Elah')).toBe(false);
    for (const l of [...MAP_LABELS, ...FEATURES]) for (const p of PLACES) {
      if (p.name.toLowerCase() === l.text.toLowerCase().replace('\n', ' ')) expect(sharesName(l.text, p.name), p.name).toBe(true);
    }
  });

  it('has the lie of the land for the Explore map, all of it on the sheet', () => {
    const [far, , near] = RELIEF.map((r) => r.box);
    const inside = ([x, y]: readonly number[], [w, n, e, s]: number[]) => x >= w && x <= e && y <= n && y >= s;
    expect(new Set(FEATURES.map((f) => f.text)).size).toBe(FEATURES.length);
    for (const f of FEATURES) {
      expect(inside(f.ll, far), f.text).toBe(true);
      expect(f.show[0], f.text).toBeLessThan(f.show[1]);
    }
    for (const kind of ['range', 'peak', 'plain', 'desert', 'sea']) expect(FEATURES.some((f) => f.kind === kind), kind).toBe(true);
    for (const [name, line] of Object.entries(STREAMS)) {
      expect(line.length, name).toBeGreaterThan(10);
      for (const p of line) expect(inside(p, near), name).toBe(true);
    }
  });

  it('has awards with names and different ids', () => {
    expect(new Set(AWARDS.map((a) => a.id)).size).toBe(AWARDS.length);
    for (const a of AWARDS) expect(a.name.length).toBeGreaterThan(0);
  });
});
