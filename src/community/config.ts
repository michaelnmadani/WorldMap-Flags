// Connection details for the community database (Supabase).
// Both values are public by design (the "publishable" key only allows what the database's
// row level security permits), so they are safe to ship inside the app.
// Set them in .env.production:  VITE_SUPABASE_URL=...  VITE_SUPABASE_KEY=...
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? '';
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_KEY ?? '';

/** False until a Supabase project has been connected: the community screen then shows "coming soon". */
export const communityReady = SUPABASE_URL.startsWith('https://') && SUPABASE_KEY.length > 20;
