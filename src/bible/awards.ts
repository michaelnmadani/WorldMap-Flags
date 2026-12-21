// Footprints in the Scriptures: the awards a player can earn.
import { HABIT_AWARDS, habitRules, isPerfect } from '../core/habits';
import type { Player } from '../core/store';
import { JOURNEYS } from './journeys';
import { PLACE_BY_ID, testamentsOf } from './places';
import type { BLevel, BMode } from './types';

export interface Award {
  id: string;
  name: string;
  /** A picture: drawn as a line icon (see edition/grownupIcons.ts). */
  emoji: string;
  desc: string;
}

/** What a finished game tells the awards. */
export interface BibleGameFacts {
  mode: BMode;
  level: BLevel;
  survival: boolean;
  correct: number;
  total: number;
  stars: number;
  bestStreak: number;
}

export const AWARDS: Award[] = [
  { id: 'first', name: 'First Footprint', emoji: '👣', desc: 'Get your first answer right' },
  { id: 'streak5', name: 'Steady Steps', emoji: '🔥', desc: '5 right answers in a row' },
  { id: 'streak10', name: 'Sure-footed', emoji: '⚡', desc: '10 right answers in a row' },
  { id: 'perfect', name: 'Without a Slip', emoji: '🎯', desc: 'Every answer right in a game of 10 or more' },
  { id: 'places10', name: 'Ten Places', emoji: '📍', desc: 'Collect 10 places' },
  { id: 'places50', name: 'Fifty Places', emoji: '🗺', desc: 'Collect 50 places' },
  { id: 'places120', name: 'Well Travelled', emoji: '🧭', desc: 'Collect 120 places' },
  { id: 'ot30', name: 'Old Paths', emoji: '📜', desc: 'Collect 30 places of the Old Testament' },
  { id: 'nt30', name: 'New Roads', emoji: '📖', desc: 'Collect 30 places of the New Testament' },
  { id: 'story25', name: 'Storyteller', emoji: '📖', desc: '25 Story Quiz questions right' },
  { id: 'finder25', name: 'Pathfinder', emoji: '🔍', desc: '25 Find the Place questions right' },
  { id: 'journey10', name: 'Fellow Traveller', emoji: '🚶', desc: '10 Journey Quiz questions right' },
  { id: 'follow5', name: 'On the Road', emoji: '🚶', desc: 'Follow 5 journeys to the end' },
  { id: 'followAll', name: 'Every Road', emoji: '🏆', desc: 'Follow every journey to the end' },
  { id: 'paul', name: 'With Paul', emoji: '⛵', desc: "Follow all of Paul's journeys and his voyage to Rome" },
  { id: 'exodus', name: 'Out of Egypt', emoji: '⛰', desc: 'Follow the Exodus to the end' },
  { id: 'hard', name: 'Deep Waters', emoji: '🌊', desc: 'Two stars or more at Hard' },
  { id: 'survivor', name: 'Endurance', emoji: '❤', desc: 'Get 10 right in Survival' },
  { id: 'explorer', name: 'Explorer', emoji: '🔎', desc: 'Open 15 places in Explore' },
  { id: 'mix', name: 'All Together', emoji: '🎲', desc: 'Two stars or more in Mixed' },
  { id: 'days3', name: 'Day by Day', emoji: '📅', desc: 'Play on 3 different days' },
  // more days, days in a row, and perfect quizzes
  ...HABIT_AWARDS,
];

const PAUL = ['paul-1', 'paul-2', 'paul-3', 'rome'];

export function award(id: string): Award | undefined {
  return AWARDS.find((a) => a.id === id);
}

/** Places collected, in all and by testament. */
export function placeCounts(player: Player): { all: number; ot: number; nt: number } {
  let ot = 0;
  let nt = 0;
  let all = 0;
  for (const id of Object.keys(player.stats.stamps)) {
    const p = PLACE_BY_ID.get(id);
    if (!p) continue;
    all++;
    const ts = testamentsOf(p);
    if (ts.includes('ot')) ot++;
    if (ts.includes('nt')) nt++;
  }
  return { all, ot, nt };
}

/** Awards newly earned (and recorded on the player). */
export function newAwards(player: Player, game?: BibleGameFacts): string[] {
  const s = player.stats;
  const kinds = s.kinds ?? {};
  const followed = s.journeys ?? [];
  const n = placeCounts(player);
  const rules: Record<string, boolean> = {
    first: s.correct > 0,
    streak5: s.bestStreak >= 5 || (game?.bestStreak ?? 0) >= 5,
    streak10: s.bestStreak >= 10 || (game?.bestStreak ?? 0) >= 10,
    perfect: !!game && isPerfect(game),
    places10: n.all >= 10,
    places50: n.all >= 50,
    places120: n.all >= 120,
    ot30: n.ot >= 30,
    nt30: n.nt >= 30,
    story25: (kinds.story ?? 0) >= 25,
    finder25: (kinds.finder ?? 0) >= 25,
    journey10: (kinds.journey ?? 0) >= 10,
    follow5: followed.length >= 5,
    followAll: JOURNEYS.every((j) => followed.includes(j.id)),
    paul: PAUL.every((id) => followed.includes(id)),
    exodus: followed.includes('exodus'),
    hard: !!game && game.level === 'hard' && game.stars >= 2,
    survivor: !!game && game.survival && game.correct >= 10,
    explorer: s.explored.length >= 15,
    mix: !!game && game.mode === 'mix' && game.stars >= 2,
    days3: s.daysPlayed.length >= 3,
    ...habitRules(s),
  };
  const out: string[] = [];
  for (const a of AWARDS) {
    if (rules[a.id] && !player.stickers[a.id]) {
      player.stickers[a.id] = Date.now();
      out.push(a.id);
    }
  }
  return out;
}
