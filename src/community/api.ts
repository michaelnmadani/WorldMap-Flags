// Everything the app asks the community database for. The Supabase client is loaded only when
// it is first needed, so players who never open the community pay nothing for it.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { BoardLength, Level, Mode, Player, ScoreEntry } from '../core/store';
import { clockLength, defaultPrefs, emptyStats, isChallenge, store } from '../core/store';
import { isApp } from '../core/platform';
import { SUPABASE_KEY, SUPABASE_URL, communityReady, communityShown } from './config';
import { ADJECTIVES, ANIMALS, type NickParts } from './names';

export interface BoardRow {
  place: number;
  explorer_id: string;
  nickname: string;
  avatar: string;
  color: string;
  score: number;
  stars: number;
  played_at: string;
  mine: boolean;
}

export interface Club {
  id: string;
  code: string;
  name: string;
}

let clientPromise: Promise<SupabaseClient> | null = null;

function client(): Promise<SupabaseClient> {
  if (!communityReady) return Promise.reject(new Error('The community is not switched on yet.'));
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'globe-hopper.auth' },
    }),
  );
  clientPromise.catch(() => (clientPromise = null));
  return clientPromise;
}

/** Friendly wording for the errors a grown-up might see. */
export function explain(err: unknown): string {
  const msg = err instanceof Error ? err.message : typeof err === 'object' && err && 'message' in err ? String((err as { message: unknown }).message) : String(err);
  if (/fetch|network|load failed/i.test(msg)) return 'No internet connection. Try again in a moment.';
  if (/expired|invalid.*(otp|token)|token.*invalid/i.test(msg)) return 'That code didn\'t work. Check the email and try again.';
  if (/rate limit|too many requests|security purposes/i.test(msg)) return 'Too many tries. Wait a minute, then try again.';
  if (/no club has that code/i.test(msg)) return 'No club has that code. Check the letters and try again.';
  if (/club is full/i.test(msg)) return 'That club is full.';
  if (/too many/i.test(msg)) return 'That\'s the most allowed for now.';
  return msg || 'Something went wrong. Try again.';
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const c = await client();
  const { data, error } = await c.rpc(fn, args);
  if (error) throw error;
  return data as T;
}

// ---------------------------------------------------------------- grown-up sign in (email code)
/**
 * Signing in is only offered in the iPhone and Android apps. The website is the free version:
 * it shows the world board, but nobody signs in and nothing is sent.
 */
export function canSignIn(): boolean {
  return communityShown() && communityReady && isApp();
}

export async function signedInEmail(): Promise<string | null> {
  if (!canSignIn()) return null;
  const { data } = await (await client()).auth.getSession();
  return data.session?.user.email ?? null;
}

export async function sendCode(email: string): Promise<void> {
  const { error } = await (await client()).auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
  if (error) throw error;
}

export async function verifyCode(email: string, code: string): Promise<void> {
  const { error } = await (await client()).auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  await (await client()).auth.signOut();
  store.data.accountUnlock = null;
  store.save();
}

/** Ask whether this account has Challenges for free (gh_unlocks), and remember the answer. */
export async function refreshUnlock(): Promise<boolean> {
  const { data, error } = await (await client()).from('gh_unlocks').select('reason').maybeSingle();
  if (error) throw error;
  const reason = (data as { reason: string } | null)?.reason ?? null;
  if (store.data.accountUnlock !== reason) {
    store.data.accountUnlock = reason;
    store.save();
  }
  return reason !== null;
}

/** Deletes the account and everything stored for it online. Players on this device are unlinked. */
export async function deleteAccount(): Promise<void> {
  await rpc('gh_delete_my_account', {});
  await (await client()).auth.signOut().catch(() => {});
  for (const p of store.data.players) delete p.cloud;
  store.data.accountUnlock = null;
  store.save();
}

// ---------------------------------------------------------------- explorers
/** Link a player on this device to the community (or update their nickname and picture). */
export async function linkPlayer(player: Player, nick: NickParts): Promise<void> {
  const row = await rpc<{ id: string }>('gh_save_explorer', {
    p_local_id: player.id,
    p_adj: nick.adj,
    p_animal: nick.animal,
    p_num: nick.num,
    p_avatar: player.avatar,
    p_color: player.color,
    p_stamps: Object.keys(player.stats.stamps).length,
    p_stickers: Object.keys(player.stickers).length,
  });
  player.cloud = { explorerId: row.id, ...nick, club: player.cloud?.club ?? null };
  store.save();
}

export async function unlinkPlayer(player: Player): Promise<void> {
  if (!player.cloud) return;
  const c = await client();
  const { error } = await c.from('gh_explorers').delete().eq('id', player.cloud.explorerId);
  if (error) throw error;
  delete player.cloud;
  store.save();
}

/** Save a copy of the player's progress online, so it can be brought back on a new phone. */
export async function backupPlayer(player: Player): Promise<void> {
  if (!player.cloud) return;
  const { cloud: _cloud, ...rest } = player;
  await rpc('gh_backup_explorer', { p_explorer: player.cloud.explorerId, p_save: rest });
}

export interface CloudExplorer {
  id: string;
  local_id: string;
  nickname: string;
  updated_at: string;
  save: (Omit<Player, 'cloud'> & { id: string }) | null;
}

/** The family's explorers stored online (used to restore progress on a new device). */
export async function familyExplorers(): Promise<CloudExplorer[]> {
  const c = await client();
  const { data, error } = await c.from('gh_explorers').select('id, local_id, nickname, updated_at, save').order('updated_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as CloudExplorer[];
}

/** Put a player saved online back on this device (a new phone, or the app reinstalled). */
export function restorePlayer(e: CloudExplorer): Player {
  const [adj, animal, num] = e.nickname.split(' ');
  const p: Player = {
    ...e.save!,
    prefs: { ...defaultPrefs(), ...(e.save!.prefs ?? {}) },
    stats: { ...emptyStats(), ...(e.save!.stats ?? {}) },
    stickers: e.save!.stickers ?? {},
    id: e.local_id,
    cloud: { explorerId: e.id, adj: Math.max(0, ADJECTIVES.indexOf(adj as never)), animal: Math.max(0, ANIMALS.indexOf(animal as never)), num: Number(num) || 10, club: null },
  };
  store.data.players.push(p);
  store.save();
  return p;
}

/** The family's players saved online that are not on this device yet. */
export async function missingPlayers(): Promise<CloudExplorer[]> {
  const here = new Set(store.data.players.map((p) => p.id));
  return (await familyExplorers()).filter((e) => e.save && !here.has(e.local_id));
}

// ---------------------------------------------------------------- scores
export async function submitScore(player: Player, e: ScoreEntry): Promise<void> {
  // The world scoreboards have no boards for these challenges, and their scores must not land on the everyday ones.
  if (!player.cloud || e.score <= 0 || isChallenge(e.advanced)) return;
  await rpc('gh_submit_score', {
    p_explorer: player.cloud.explorerId,
    p_mode: e.mode,
    p_level: e.level,
    // Beat the Clock runs have boards of their own: '1m', '3m' and '5m'.
    p_length: e.advanced === 'clock' ? clockLength(e.minutes ?? 1) : String(e.length),
    p_era: e.era,
    p_timer: e.timer,
    p_region: e.region,
    p_score: e.score,
    p_correct: e.correct,
    p_total: e.total,
    p_stars: e.stars,
  });
}

/** After a game: send the score and refresh the backup. Never interrupts play if it fails. */
export function afterGame(player: Player, entry: ScoreEntry): Promise<boolean> {
  if (!canSignIn() || !player.cloud) return Promise.resolve(false);
  return (async () => {
    try {
      if (!(await signedInEmail())) return false;
      await submitScore(player, entry);
      void backupPlayer(player).catch(() => {});
      return entry.score > 0;
    } catch {
      return false;
    }
  })();
}

export function leaderboard(board: { mode: Mode; level: Level; length: BoardLength }, period: 'week' | 'all', clubId: string | null): Promise<BoardRow[]> {
  return rpc<BoardRow[]>('gh_leaderboard', {
    p_mode: board.mode,
    p_level: board.level,
    p_length: String(board.length),
    p_period: period,
    p_club: clubId,
    p_limit: 50,
  });
}

// ---------------------------------------------------------------- clubs
function setClub(player: Player, club: Club | null): void {
  if (!player.cloud) return;
  player.cloud.club = club ? { id: club.id, name: club.name, code: club.code } : null;
  store.save();
}

export async function createClub(player: Player, adj: number, animal: number): Promise<Club> {
  const club = await rpc<Club>('gh_create_club', { p_explorer: player.cloud!.explorerId, p_adj: adj, p_animal: animal });
  setClub(player, club);
  return club;
}

export async function joinClub(player: Player, code: string): Promise<Club> {
  const club = await rpc<Club>('gh_join_club', { p_explorer: player.cloud!.explorerId, p_code: code });
  setClub(player, club);
  return club;
}

export async function leaveClub(player: Player): Promise<void> {
  await rpc('gh_leave_club', { p_explorer: player.cloud!.explorerId });
  setClub(player, null);
}
