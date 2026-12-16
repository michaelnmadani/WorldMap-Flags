// Connection details for the community database (Supabase).
// Both values are public by design (the "publishable" key only allows what the database's
// row level security permits), so they are safe to ship inside the app.
// Set them in .env.production:  VITE_SUPABASE_URL=...  VITE_SUPABASE_KEY=...
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? '';
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_KEY ?? '';

/**
 * The community (world scoreboard, clubs, online backup) is switched off for version 1, on the
 * website and in the apps, so Globe Hopper collects no information at all. The code is kept: set
 * this to true to bring it back, and restore its parts of the privacy policy and
 * ios/App/App/PrivacyInfo.xcprivacy first. (The browser tests set `__GH_COMMUNITY__` to keep
 * testing it.)
 */
export function communityShown(): boolean {
  return (globalThis as { __GH_COMMUNITY__?: boolean }).__GH_COMMUNITY__ === true;
}

/** False until a Supabase project has been connected: the community screen then shows "coming soon". */
export const communityReady = SUPABASE_URL.startsWith('https://') && SUPABASE_KEY.length > 20;
