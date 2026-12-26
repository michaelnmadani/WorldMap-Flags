// Stickers (achievements) a player can collect.
import { HABIT_AWARDS, habitRules, isPerfect } from './habits';
import type { Player } from './store';

export interface Sticker {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  color: string;
}

export interface GameFacts {
  mode: string;
  level: string;
  era: string;
  timer: number;
  survival: boolean;
  correct: number;
  total: number;
  score: number;
  stars: number;
  fastestCorrectMs: number;
}

export const STICKERS: Sticker[] = [
  { id: 'first', name: 'First Stamp', emoji: '🥇', desc: 'Get your very first answer right', color: '#ffd23f' },
  { id: 'streak5', name: 'Hot Streak', emoji: '🔥', desc: '5 right answers in a row', color: '#ff8a3d' },
  { id: 'streak10', name: 'On Fire', emoji: '☄️', desc: '10 right answers in a row', color: '#ff5a5f' },
  { id: 'streak20', name: 'Unstoppable', emoji: '🚀', desc: '20 right answers in a row', color: '#8b5cf6' },
  { id: 'perfect', name: 'Perfect Trip', emoji: '💯', desc: 'Get every answer right in a game', color: '#ffd9e2' },
  { id: 'speedy', name: 'Speedy', emoji: '⚡', desc: 'Answer correctly in under 2 seconds', color: '#ffd23f' },
  { id: 'map25', name: 'Map Reader', emoji: '🗺️', desc: '25 map questions right', color: '#06d6a0' },
  { id: 'map150', name: 'Cartographer', emoji: '🧭', desc: '150 map questions right', color: '#118ab2' },
  { id: 'flag25', name: 'Flag Spotter', emoji: '🚩', desc: '25 flag questions right', color: '#ef476f' },
  { id: 'flag150', name: 'Flag Master', emoji: '🎌', desc: '150 flag questions right', color: '#d62839' },
  { id: 'explorer', name: 'Explorer', emoji: '🔭', desc: 'Tap 15 countries in Explore', color: '#4cc9f0' },
  { id: 'trotter', name: 'Globe Trotter', emoji: '🌐', desc: 'Right answers on all 6 continents', color: '#3a86ff' },
  { id: 'history', name: 'Time Traveller', emoji: '⏳', desc: 'Finish a game with countries from long ago', color: '#b5838d' },
  { id: 'eagle', name: 'Brave Eagle', emoji: '🦅', desc: 'Get 2 stars or more on Hard', color: '#6d597a' },
  { id: 'survivor', name: 'Survivor', emoji: '❤️', desc: 'Get 10 right in Survival', color: '#e63946' },
  { id: 'lightning', name: 'Lightning', emoji: '🌩️', desc: 'Earn a star with the 7 second timer', color: '#7209b7' },
  { id: 'mix', name: 'Mix Master', emoji: '🎲', desc: 'Get 2 stars or more in Mix It Up', color: '#f72585' },
  { id: 'stamps25', name: 'Stamp Collector', emoji: '📮', desc: 'Collect 25 passport stamps', color: '#2a9d8f' },
  { id: 'stamps75', name: 'World Traveller', emoji: '✈️', desc: 'Collect 75 passport stamps', color: '#264653' },
  { id: 'stamps150', name: 'Passport Pro', emoji: '🛂', desc: 'Collect 150 passport stamps', color: '#e76f51' },
  { id: 'tiny', name: 'Tiny Places', emoji: '🔎', desc: 'Stamp 3 of the world\'s tiniest countries', color: '#43aa8b' },
  { id: 'score2000', name: 'High Flyer', emoji: '🎈', desc: 'Score 2,000 points in one game', color: '#f9844a' },
  { id: 'days3', name: 'Daily Explorer', emoji: '📅', desc: 'Play on 3 different days', color: '#577590' },
  // more days, days in a row, and perfect quizzes
  ...HABIT_AWARDS,
];

export const TINY = ['VA', 'MC', 'SM', 'LI', 'AD', 'MT', 'NR', 'TV', 'PW', 'KN', 'MV', 'SG', 'BH', 'SC', 'MH', 'LC', 'GD', 'VC', 'AG', 'DM', 'BB', 'TO'];

/** What an award's medal is made of in the grown-up editions: the harder it is to earn, the finer. */
const GOLD = ['streak20', 'map150', 'flag150', 'stamps150', 'eagle', 'days100', 'dayrow30', 'perfect25', 'perfect50', 'places120', 'followAll', 'hard'];
const SILVER = ['streak10', 'perfect', 'trotter', 'survivor', 'lightning', 'stamps75', 'tiny', 'score2000', 'days30', 'dayrow7', 'dayrow14', 'perfect5', 'perfect10', 'places50', 'follow5', 'paul'];
export const medalOf = (id: string): 'gold' | 'silver' | 'bronze' => (GOLD.includes(id) ? 'gold' : SILVER.includes(id) ? 'silver' : 'bronze');

const CONTINENTS = 6;

/** Checks every sticker against the player's stats (and, optionally, the game just played). */
export function newStickers(player: Player, game?: GameFacts, only?: string[]): string[] {
  const s = player.stats;
  const has = (id: string) => !!player.stickers[id];
  const stamps = Object.keys(s.stamps);
  const rules: Record<string, boolean> = {
    first: s.correct >= 1,
    streak5: s.bestStreak >= 5,
    streak10: s.bestStreak >= 10,
    streak20: s.bestStreak >= 20,
    perfect: !!game && isPerfect(game),
    speedy: !!game && game.fastestCorrectMs > 0 && game.fastestCorrectMs < 2000,
    map25: s.mapCorrect >= 25,
    map150: s.mapCorrect >= 150,
    flag25: s.flagCorrect + s.finderCorrect >= 25,
    flag150: s.flagCorrect + s.finderCorrect >= 150,
    explorer: s.explored.length >= 15,
    trotter: s.continentsCorrect.length >= CONTINENTS,
    history: !!game && game.era !== 'today',
    eagle: !!game && game.level === 'hard' && game.stars >= 2,
    survivor: s.bestSurvival >= 10,
    // Not for sitting a game out: every question timing out used to win it.
    lightning: !!game && game.timer === 7 && game.stars >= 1,
    mix: !!game && game.mode === 'mix' && game.stars >= 2,
    stamps25: stamps.length >= 25,
    stamps75: stamps.length >= 75,
    stamps150: stamps.length >= 150,
    tiny: stamps.filter((c) => TINY.includes(c)).length >= 3,
    score2000: !!game && game.score >= 2000,
    days3: s.daysPlayed.length >= 3,
    ...habitRules(s),
  };
  const unlocked: string[] = [];
  for (const st of STICKERS) {
    if (only && !only.includes(st.id)) continue;
    if (!has(st.id) && rules[st.id]) {
      player.stickers[st.id] = Date.now();
      unlocked.push(st.id);
    }
  }
  return unlocked;
}

export function sticker(id: string): Sticker | undefined {
  return STICKERS.find((s) => s.id === id);
}
