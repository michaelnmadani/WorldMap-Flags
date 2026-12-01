// Extra fun facts (20 more per country), loaded in the background so the app starts fast.
import type { Entity } from './entities';
import { store } from './store';

let extra: Record<string, string[]> = {};
let loading: Promise<void> | null = null;

export function loadExtraFacts(): Promise<void> {
  if (!loading) {
    const files = import.meta.glob<{ default: Record<string, string[]> }>('../data/facts/*.json');
    loading = Promise.all(Object.values(files).map((load) => load()))
      .then((mods) => {
        const merged: Record<string, string[]> = {};
        for (const m of mods) Object.assign(merged, m.default);
        extra = merged;
      })
      .catch(() => {});
  }
  return loading;
}

/** All facts for an entity: the original first, then the extra ones. */
export function factsFor(e: Entity): string[] {
  return [e.fact, ...(extra[e.code] ?? [])];
}

/**
 * The next fact to show for an entity. Each player works through every fact in turn,
 * so the same country keeps teaching something new.
 */
export function nextFact(e: Entity): { index: number; text: string } {
  const all = factsFor(e);
  const p = store.player;
  if (!p) {
    const index = Math.floor(Math.random() * all.length);
    return { index, text: all[index] };
  }
  const st = (p.stats.perEntity[e.code] ??= { s: 0, c: 0, r: 0, t: 0 });
  const index = (st.f ?? 0) % all.length;
  st.f = index + 1;
  return { index, text: all[index] };
}
