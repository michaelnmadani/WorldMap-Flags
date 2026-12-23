-- From the security review of December 2026. Nothing here changes what the app can do.

-- New tables in Supabase start with every right given to everyone, and only row level security in
-- between. gh_unlocks needs one right: a signed-in grown-up may read their own row.
revoke all on public.gh_unlocks from anon, authenticated;
grant select on public.gh_unlocks to authenticated;

-- The word lists are only read by the functions above them, and need no search path.
alter function public.gh_adjectives() set search_path = '';
alter function public.gh_animals() set search_path = '';
alter function public.gh_avatars() set search_path = '';
revoke all on function public.gh_adjectives() from public, anon, authenticated;
revoke all on function public.gh_animals() from public, anon, authenticated;
revoke all on function public.gh_avatars() from public, anon, authenticated;

-- The world board was open to anyone with the app's public key. The community is switched off, so
-- for now nobody needs it. When it comes back:
--   grant execute on function public.gh_leaderboard(text, text, text, text, uuid, int) to anon, authenticated;
revoke all on function public.gh_leaderboard(text, text, text, text, uuid, int) from public, anon, authenticated;
