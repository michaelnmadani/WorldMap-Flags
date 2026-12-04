import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLOCK_MAX_PER_MINUTE, LEVEL_MULT, MAX_SURVIVAL_QUESTIONS, pointsFor } from '../../src/core/quiz';
import { CLOCK_MINUTES, clockLength } from '../../src/core/store';
import { ADJECTIVES, ANIMALS, AVATARS, clubName, nickname, randomNick } from '../../src/community/names';

const sql = readdirSync('supabase/migrations')
  .filter((f) => f.endsWith('.sql'))
  .map((f) => readFileSync(`supabase/migrations/${f}`, 'utf8'))
  .join('\n');

function sqlList(fn: string): string[] {
  const body = sql.split(`function public.${fn}()`)[1].split('$$')[1];
  return [...body.matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
}

describe('community nicknames', () => {
  it('uses the same word lists in the app and in the database', () => {
    expect(sqlList('gh_adjectives')).toEqual([...ADJECTIVES]);
    expect(sqlList('gh_animals')).toEqual([...ANIMALS]);
    const avatars = sql.split('function public.gh_avatars()')[1].split('$$')[1];
    expect([...avatars.matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual(AVATARS);
  });

  it('builds friendly names from numbers only', () => {
    expect(nickname({ adj: 0, animal: 0, num: 42 })).toBe('Brave Otter 42');
    expect(clubName(25, 16)).toBe('The Golden Puffins');
    for (let i = 0; i < 200; i++) {
      const n = randomNick();
      expect(n.adj).toBeLessThan(ADJECTIVES.length);
      expect(n.animal).toBeLessThan(ANIMALS.length);
      expect(n.num).toBeGreaterThanOrEqual(10);
      expect(n.num).toBeLessThanOrEqual(99);
      expect(nickname(n)).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+ \d\d$/);
    }
  });

  it('has no duplicate words', () => {
    expect(new Set(ADJECTIVES).size).toBe(ADJECTIVES.length);
    expect(new Set(ANIMALS).size).toBe(ANIMALS.length);
  });
});

describe('community database rules', () => {
  it('turns on row level security for every table', () => {
    const tables = [...sql.matchAll(/create table public\.(\w+)/g)].map((m) => m[1]);
    expect(tables.length).toBeGreaterThan(0);
    for (const t of tables) expect(sql).toContain(`alter table public.${t} enable row level security`);
  });

  it('pins the search path of every privileged function', () => {
    const definers = sql.split('create or replace function').filter((f) => f.includes('security definer'));
    expect(definers.length).toBeGreaterThan(5);
    for (const f of definers) expect(f).toContain("set search_path = ''");
  });
});

describe('score limits', () => {
  // The database rejects scores above these limits (gh_submit_score in the migration).
  // If the scoring rules change, change the limits there too.
  it('match the most a question can be worth in the game', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) {
      const best = (timeLimitMs: number) => pointsFor({ level, streak: 99, timeMs: 0, timeLimitMs, usedFifty: false, usedHint: false });
      expect(best(0)).toBe(200 * LEVEL_MULT[level]);
      expect(best(7000)).toBe(250 * LEVEL_MULT[level]);
    }
    expect(LEVEL_MULT).toEqual({ easy: 1, medium: 1.5, hard: 2 });
    expect(MAX_SURVIVAL_QUESTIONS).toBe(150);
    // The newest version of the function is the one the database runs.
    const submit = sql.split('create or replace function public.gh_submit_score(').at(-1)!.split('end $$')[0];
    expect(submit).toContain("(200 + (case when p_timer > 0 then 50 else 0 end))");
    expect(submit).toContain(`when 'survival' then ${MAX_SURVIVAL_QUESTIONS}`);
    for (const m of CLOCK_MINUTES) expect(submit).toContain(`when '${clockLength(m)}' then ${CLOCK_MAX_PER_MINUTE * m}`);
    // The longest Beat the Clock run, all right at the top streak, still fits the score column.
    const most = CLOCK_MAX_PER_MINUTE * Math.max(...CLOCK_MINUTES) * 200 * LEVEL_MULT.hard;
    expect(sql).toContain(`score int not null check (score between 1 and ${most})`);
  });

  it('accept every Beat the Clock board', () => {
    const check = sql.split('gh_scores_length_check').at(-1)!;
    for (const m of CLOCK_MINUTES) expect(check).toContain(`'${clockLength(m)}'`);
    expect(check).toContain("'survival'");
  });
});
