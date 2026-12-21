// Coming back and playing well: days played, days in a row, and perfect quizzes.
// All three editions count them the same way and have awards for them (see achievements.ts
// and bible/awards.ts).
import type { PlayerStats } from './store';

/** How many days are remembered: far more than the longest award needs. */
const DAYS_KEPT = 1000;

/** The local date as YYYY-MM-DD. */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Whole days since 1970 for a YYYY-MM-DD date (in UTC, so clock changes don't matter). */
function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** A perfect quiz: every question right in a quiz of 10 or more (Survival ends on a miss, so it has none). */
export const isPerfect = (g: { survival: boolean; correct: number; total: number }): boolean => !g.survival && g.total >= 10 && g.correct === g.total;

/** Notes a finished game in the player's days and perfect quizzes. */
export function noteGame(stats: PlayerStats, perfect: boolean, day = today()): void {
  if (!stats.daysPlayed.includes(day)) stats.daysPlayed.push(day);
  if (stats.daysPlayed.length > DAYS_KEPT) stats.daysPlayed = stats.daysPlayed.slice(-DAYS_KEPT);
  if (perfect) stats.perfectGames = (stats.perfectGames ?? 0) + 1;
}

/** The length of each run of days in a row, oldest first, with the day it ended on. */
function runs(days: string[]): { length: number; end: number }[] {
  const out: { length: number; end: number }[] = [];
  for (const n of [...new Set(days.map(dayNumber))].sort((a, b) => a - b)) {
    const last = out[out.length - 1];
    if (last && n === last.end + 1) {
      last.length++;
      last.end = n;
    } else out.push({ length: 1, end: n });
  }
  return out;
}

/** Days in a row up to now. Not lost until a whole day has been missed, so yesterday's still counts. */
export function dayStreak(days: string[], now = today()): number {
  const last = runs(days).pop();
  return last && dayNumber(now) - last.end <= 1 ? last.length : 0;
}

/** The most days in a row so far. */
export function bestDayStreak(days: string[]): number {
  return Math.max(0, ...runs(days).map((r) => r.length));
}

export interface HabitAward {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  color: string;
}

type Count = 'days' | 'streak' | 'perfect';
const tier = (count: Count, need: number, id: string, name: string, emoji: string, desc: string, color: string) => ({ count, need, id, name, emoji, desc, color });

/** The awards themselves. (3 days played and the first perfect quiz are older awards, kept in each edition's own list.) */
const TIERS = [
  tier('days', 10, 'days10', 'Regular', '📅10', 'Play on 10 different days', '#4cc9f0'),
  tier('days', 30, 'days30', 'Seasoned Player', '📅30', 'Play on 30 different days', '#3a86ff'),
  tier('days', 100, 'days100', 'Hundred Days', '📅100', 'Play on 100 different days', '#6d597a'),
  tier('streak', 3, 'dayrow3', 'Three in a Row', '🔥3', 'Play 3 days in a row', '#ffd23f'),
  tier('streak', 7, 'dayrow7', 'Full Week', '🔥7', 'Play 7 days in a row', '#f9c74f'),
  tier('streak', 14, 'dayrow14', 'Two Weeks Strong', '🔥14', 'Play 14 days in a row', '#90be6d'),
  tier('streak', 30, 'dayrow30', 'Whole Month', '🔥30', 'Play 30 days in a row', '#43aa8b'),
  tier('perfect', 5, 'perfect5', 'Perfect Five', '💯5', 'Get every answer right in 5 quizzes', '#ffb3c6'),
  tier('perfect', 10, 'perfect10', 'Perfect Ten', '💯10', 'Get every answer right in 10 quizzes', '#a2d2ff'),
  tier('perfect', 25, 'perfect25', 'Flawless', '💯25', 'Get every answer right in 25 quizzes', '#b8a1ff'),
  tier('perfect', 50, 'perfect50', 'Perfectionist', '💯50', 'Get every answer right in 50 quizzes', '#2a9d8f'),
];

export const HABIT_AWARDS: HabitAward[] = TIERS.map(({ id, name, emoji, desc, color }) => ({ id, name, emoji, desc, color }));

/** The three counts, as shown at the top of the awards. */
export function habitCounts(stats: PlayerStats, now = today()): { days: number; streak: number; bestStreak: number; perfect: number } {
  return { days: stats.daysPlayed.length, streak: dayStreak(stats.daysPlayed, now), bestStreak: bestDayStreak(stats.daysPlayed), perfect: stats.perfectGames ?? 0 };
}

/** Which of them have been reached: award id -> true or false. */
export function habitRules(stats: PlayerStats): Record<string, boolean> {
  const n = habitCounts(stats);
  const have: Record<Count, number> = { days: n.days, streak: n.bestStreak, perfect: n.perfect };
  return Object.fromEntries(TIERS.map((t) => [t.id, have[t.count] >= t.need]));
}
