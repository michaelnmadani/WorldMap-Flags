-- Accounts with Challenges unlocked without buying them (the family's own account, gifts).
-- Rows are added by hand in the Supabase SQL editor; the app can only read its own row.
-- A purchase in the App Store or Google Play is checked by the app itself, not stored here.
create table public.gh_unlocks (
  owner uuid primary key references auth.users (id) on delete cascade,
  reason text not null default 'gift' check (reason in ('gift', 'family', 'tester')),
  created_at timestamptz not null default now()
);
alter table public.gh_unlocks enable row level security;
create policy gh_unlocks_read_own on public.gh_unlocks for select to authenticated using (owner = (select auth.uid()));
grant select on public.gh_unlocks to authenticated;
