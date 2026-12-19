// Updates a player's stats as they play, and wraps up a finished game.
import { newStickers, type GameFacts } from './achievements';
import type { Entity } from './entities';
import type { QKind, QuizEngine } from './quiz';
import { boardScores, spins, store, type Player, type ScoreEntry } from './store';

export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Returns true when this answer earned a brand-new passport stamp. */
export function recordAnswer(player: Player, answer: Entity, kind: QKind, correct: boolean): boolean {
  const s = player.stats;
  s.answered++;
  const st = (s.perEntity[answer.code] ??= { s: 0, c: 0, r: 0, t: 0 });
  st.s++;
  st.t = Date.now();
  let newStamp = false;
  if (correct) {
    s.correct++;
    st.c++;
    st.r++;
    if (kind === 'map' || kind === 'pin' || kind === 'neighbour') s.mapCorrect++;
    else if (kind === 'flag' || kind === 'colours') s.flagCorrect++;
    else s.finderCorrect++;
    if (!s.stamps[answer.code]) {
      s.stamps[answer.code] = Date.now();
      newStamp = true;
    }
    if (!s.continentsCorrect.includes(answer.continent)) s.continentsCorrect.push(answer.continent);
  } else {
    st.r = 0;
  }
  return newStamp;
}

export interface GameSummary {
  score: number;
  correct: number;
  total: number;
  stars: number;
  bestStreak: number;
  survival: boolean;
  newStickers: string[];
  /** rank on this board (1-based) */
  rank: number;
  isTopScore: boolean;
  isPersonalBest: boolean;
  /** this board already had scores before this game */
  hadScores: boolean;
  previousBest: number;
}

export function finishGame(player: Player, engine: QuizEngine, newStampCount: number): GameSummary & { newStamps: number; entry: ScoreEntry } {
  const s = player.stats;
  const cfg = engine.cfg;
  s.games++;
  s.totalScore += engine.score;
  s.bestStreak = Math.max(s.bestStreak, engine.bestStreak);
  if (engine.survival) s.bestSurvival = Math.max(s.bestSurvival, engine.correct);
  const d = today();
  if (!s.daysPlayed.includes(d)) s.daysPlayed.push(d);
  if (s.daysPlayed.length > 60) s.daysPlayed = s.daysPlayed.slice(-60);

  const correctTimes = engine.records.filter((r) => r.correct).map((r) => r.timeMs);
  const facts: GameFacts = {
    mode: cfg.mode,
    level: cfg.level,
    era: cfg.era,
    timer: cfg.timer,
    survival: engine.survival,
    correct: engine.correct,
    total: engine.records.length,
    score: engine.score,
    stars: engine.stars,
    fastestCorrectMs: correctTimes.length ? Math.min(...correctTimes) : 0,
  };

  const board = boardScores(store.data.scores, cfg);
  const mine = board.filter((b) => b.playerId === player.id);
  const previousBest = mine.length ? mine[0].score : 0;
  const entry: ScoreEntry = {
    playerId: player.id,
    name: player.name,
    avatar: player.avatar,
    color: player.color,
    mode: cfg.mode,
    level: cfg.level,
    era: cfg.era,
    length: cfg.length,
    timer: cfg.timer,
    region: cfg.region,
    ...(cfg.advanced ? { advanced: cfg.advanced } : {}),
    ...(cfg.advanced === 'clock' ? { minutes: cfg.minutes ?? 1 } : {}),
    ...(spins(cfg) ? { spin: true } : {}),
    score: engine.score,
    correct: engine.correct,
    total: engine.records.length,
    stars: engine.stars,
    date: Date.now(),
  };
  const unlocked = newStickers(player, facts);
  if (engine.score > 0) store.addScore(entry);
  else store.save();
  const after = boardScores(store.data.scores, cfg);
  const rank = engine.score > 0 ? after.findIndex((e) => e.date === entry.date && e.playerId === player.id) + 1 : 0;
  return {
    score: engine.score,
    correct: engine.correct,
    total: engine.records.length,
    stars: engine.stars,
    bestStreak: engine.bestStreak,
    survival: engine.survival,
    newStickers: unlocked,
    rank,
    isTopScore: rank === 1 && board.length > 0,
    isPersonalBest: engine.score > previousBest && mine.length > 0,
    hadScores: board.length > 0,
    previousBest,
    newStamps: newStampCount,
    entry,
  };
}
