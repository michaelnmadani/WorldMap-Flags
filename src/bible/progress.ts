// Footprints in the Scriptures: a player's progress as they play, and the wrap-up of a game.
import { today } from '../core/progress';
import { store, type Player } from '../core/store';
import { newAwards, type BibleGameFacts } from './awards';
import type { BibleQuiz, BQuestion } from './quiz';
import { bibleBoardKey, type BibleScore, type BiblePrefs } from './types';

/**
 * Counts an answer. Returns true when a right answer collected a place for the first time.
 * ("Which journey is this?" names no single place, so it collects none.)
 */
export function recordBibleAnswer(player: Player, q: BQuestion, correct: boolean): boolean {
  const s = player.stats;
  s.answered++;
  const st = (s.perEntity[q.key] ??= { s: 0, c: 0, r: 0, t: 0 });
  st.s++;
  st.t = Date.now();
  if (!correct) {
    st.r = 0;
    return false;
  }
  s.correct++;
  st.c++;
  st.r++;
  const kinds = (s.kinds ??= {});
  kinds[q.kind] = (kinds[q.kind] ?? 0) + 1;
  const placeId = q.form === 'who' ? null : q.place?.id;
  if (placeId && !s.stamps[placeId]) {
    s.stamps[placeId] = Date.now();
    return true;
  }
  return false;
}

/** Marks a journey as followed to its end in the journeys viewer. Returns new awards. */
export function followedJourney(player: Player, id: string): string[] {
  const list = (player.stats.journeys ??= []);
  if (!list.includes(id)) list.push(id);
  const won = newAwards(player);
  store.save();
  return won;
}

/** Marks a place as opened in Explore. Returns new awards. */
export function exploredPlace(player: Player, id: string): string[] {
  if (player.stats.explored.includes(id)) return [];
  player.stats.explored.push(id);
  const won = newAwards(player);
  store.save();
  return won;
}

export interface BibleSummary {
  score: number;
  correct: number;
  total: number;
  stars: number;
  bestStreak: number;
  survival: boolean;
  newAwards: string[];
  newPlaces: number;
  rank: number;
  isTopScore: boolean;
  isPersonalBest: boolean;
  hadScores: boolean;
}

export function bibleBoard(key: Pick<BiblePrefs, 'mode' | 'level' | 'length' | 'testament'>): BibleScore[] {
  const k = bibleBoardKey(key);
  return (store.data.bibleScores ?? []).filter((s) => bibleBoardKey(s) === k).sort((a, b) => b.score - a.score || a.date - b.date);
}

export function finishBibleGame(player: Player, quiz: BibleQuiz, newPlaces: number): BibleSummary {
  const s = player.stats;
  const cfg = quiz.cfg;
  s.games++;
  s.totalScore += quiz.score;
  s.bestStreak = Math.max(s.bestStreak, quiz.bestStreak);
  if (quiz.survival) s.bestSurvival = Math.max(s.bestSurvival, quiz.correct);
  const d = today();
  if (!s.daysPlayed.includes(d)) s.daysPlayed.push(d);
  if (s.daysPlayed.length > 60) s.daysPlayed = s.daysPlayed.slice(-60);

  const facts: BibleGameFacts = {
    mode: cfg.mode,
    level: cfg.level,
    survival: quiz.survival,
    correct: quiz.correct,
    total: quiz.records.length,
    stars: quiz.stars,
    bestStreak: quiz.bestStreak,
  };
  const board = bibleBoard(cfg);
  const mine = board.filter((b) => b.playerId === player.id);
  const previousBest = mine.length ? mine[0].score : 0;
  const entry: BibleScore = {
    playerId: player.id,
    name: player.name,
    avatar: player.avatar,
    color: player.color,
    mode: cfg.mode,
    level: cfg.level,
    testament: cfg.testament,
    region: cfg.region,
    length: cfg.length,
    timer: cfg.timer,
    score: quiz.score,
    correct: quiz.correct,
    total: quiz.records.length,
    stars: quiz.stars,
    date: Date.now(),
  };
  const won = newAwards(player, facts);
  if (quiz.score > 0) store.addBibleScore(entry);
  else store.save();
  const after = bibleBoard(cfg);
  const rank = quiz.score > 0 ? after.findIndex((e) => e.date === entry.date && e.playerId === player.id) + 1 : 0;
  return {
    score: quiz.score,
    correct: quiz.correct,
    total: quiz.records.length,
    stars: quiz.stars,
    bestStreak: quiz.bestStreak,
    survival: quiz.survival,
    newAwards: won,
    newPlaces,
    rank,
    isTopScore: rank === 1 && board.length > 0,
    isPersonalBest: quiz.score > previousBest && mine.length > 0,
    hadScores: board.length > 0,
  };
}
