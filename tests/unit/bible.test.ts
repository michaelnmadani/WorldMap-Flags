import { afterEach, describe, expect, it } from 'vitest';
import { BRANDS, edition, resetEdition, tx } from '../../src/core/edition';
import { defaultBibleSettings } from '../../src/core/store';
import { BibleQuiz, givesAway, kindsFor, lessonFor, poolCounts, quizName, regionsFor } from '../../src/bible/quiz';
import { PLACES, PLACE_BY_ID, inTestament } from '../../src/bible/places';
import { JOURNEYS, stopsOf } from '../../src/bible/journeys';
import { AWARDS } from '../../src/bible/awards';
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

  it('keeps a scripture section back when its name is the answer', () => {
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

  it('has awards with names and different ids', () => {
    expect(new Set(AWARDS.map((a) => a.id)).size).toBe(AWARDS.length);
    for (const a of AWARDS) expect(a.name.length).toBeGreaterThan(0);
  });
});
