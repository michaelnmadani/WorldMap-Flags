// Connection details for the community database (Supabase).
// Both values are public by design (the "publishable" key only allows what the database's
// row level security permits), so they are safe to ship inside the app.
// Set them in .env.production:  VITE_SUPABASE_URL=...  VITE_SUPABASE_KEY=...
import { TEST_HOOKS, testSwitch } from '../core/hooks';

/**
 * The community (world scoreboard, clubs, online backup) is switched off for version 1, on the
 * website and in the apps, so Globe Hopper collects no information at all. The code is kept: set
 * this to true to bring it back (and COMMUNITY_ON in vite.config.ts, which lets the pages reach
 * the database), and restore its parts of the privacy policy and
 * ios/App/App/PrivacyInfo.xcprivacy first. README, "Community", lists what else to settle.
 */
const COMMUNITY_ON = false;

/** (A build made for the browser tests can show it with `__GH_COMMUNITY__`, to keep testing it.) */
export function communityShown(): boolean {
  return COMMUNITY_ON || testSwitch('__GH_COMMUNITY__') === true;
}

// While the community is off, the database's address and key are left out of what is built:
// nothing that is shipped can reach it.
const connected = COMMUNITY_ON || TEST_HOOKS;
export const SUPABASE_URL: string = connected ? (import.meta.env.VITE_SUPABASE_URL ?? '') : '';
export const SUPABASE_KEY: string = connected ? (import.meta.env.VITE_SUPABASE_KEY ?? '') : '';

/** False until a Supabase project has been connected: the community screen then shows "coming soon". */
export const communityReady = connected && SUPABASE_URL.startsWith('https://') && SUPABASE_KEY.length > 20;
