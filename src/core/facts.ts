// Extra fun facts (20 more per country), loaded in the background so the app starts fast.
import type { Entity } from './entities';
import { store } from './store';

let extra: Record<string, string[]> = {};
let loading: Promise<void> | null = null;
let ready = false;

export function loadExtraFacts(): Promise<void> {
  if (!loading) {
    const files = import.meta.glob<{ default: Record<string, string[]> }>('../data/facts/*.json');
    loading = Promise.allSettled(Object.values(files).map((load) => load())).then((results) => {
      const merged: Record<string, string[]> = { ...extra };
      let missing = false;
      for (const r of results) {
        if (r.status === 'fulfilled') Object.assign(merged, r.value.default);
        else missing = true;
      }
      extra = merged;
      // A file that failed (bad connection) is tried again the next time facts are needed.
      if (missing) loading = null;
      else ready = true;
    });
  }
  return loading;
}

/** All facts for an entity: the original first, then the extra ones. */
export function factsFor(e: Entity): string[] {
  // The quiet flag-only entries have no facts.
  if (e.silent) return [];
  return [e.fact, ...(extra[e.code] ?? [])];
}

/**
 * The next fact to show for an entity. Each player works through every fact in turn,
 * so the same country keeps teaching something new.
 */
export function nextFact(e: Entity): { index: number; text: string } {
  const all = factsFor(e);
  if (!all.length) return { index: 0, text: '' };
  const p = store.player;
  if (!p) {
    const index = Math.floor(Math.random() * all.length);
    return { index, text: all[index] };
  }
  const st = (p.stats.perEntity[e.code] ??= { s: 0, c: 0, r: 0, t: 0 });
  const index = (st.f ?? 0) % all.length;
  // While the extra facts are still loading, don't move the bookmark past facts the player hasn't heard.
  if (ready || index === 0) st.f = index + 1;
  if (!ready) void loadExtraFacts();
  return { index, text: all[index] };
}
