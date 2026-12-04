-- Globe Hopper community: world leaderboards, clubs and cloud backup.
--
-- Built for a children's game, so:
--   * a grown-up signs in (email code); children never have accounts;
--   * nothing a child types is ever shown to other people: nicknames and club names are built
--     on the server from fixed word lists, and there is no chat or free text anywhere;
--   * other players only ever see a nickname, an avatar emoji, a colour and scores;
--   * every table has row level security, and all public reads go through functions that
--     return just those safe columns.

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------ word lists (same as src/community/names.ts)
create or replace function public.gh_adjectives() returns text[] language sql immutable as $$
  select array[
    'Brave','Clever','Jolly','Speedy','Sunny','Mighty','Curious','Lucky',
    'Happy','Daring','Gentle','Zippy','Cosmic','Breezy','Bouncy','Wise',
    'Swift','Bright','Cheery','Bold','Quiet','Merry','Nimble','Proud',
    'Snowy','Golden','Starry','Misty','Rapid','Kind','Witty','Royal']
$$;

create or replace function public.gh_animals() returns text[] language sql immutable as $$
  select array[
    'Otter','Panda','Falcon','Dolphin','Tiger','Koala','Penguin','Fox',
    'Owl','Lynx','Turtle','Parrot','Lemur','Gecko','Heron','Bison',
    'Puffin','Walrus','Jaguar','Zebra','Camel','Eagle','Badger','Narwhal',
    'Toucan','Yak','Kiwi','Llama','Moose','Orca','Quokka','Ibex']
$$;

-- The pictures a player can choose (same as AVATARS in src/community/names.ts).
create or replace function public.gh_avatars() returns text[] language sql immutable as $$
  select array['🦊','🐼','🐯','🦁','🐨','🐸','🐙','🦄','🐧','🐵','🐶','🐱','🐰','🐻','🦉','🐬','🦖','🐢','🦜','🐝']
$$;

-- ------------------------------------------------------------------ tables
create table public.gh_clubs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  name text not null,
  owner uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.gh_explorers (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users (id) on delete cascade,
  local_id text not null check (char_length(local_id) between 4 and 40),
  nickname text not null,
  avatar text not null check (char_length(avatar) between 1 and 16),
  color text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  stamps int not null default 0 check (stamps between 0 and 400),
  stickers int not null default 0 check (stickers between 0 and 200),
  club_id uuid references public.gh_clubs (id) on delete set null,
  save jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner, local_id)
);
create index gh_explorers_owner_idx on public.gh_explorers (owner);
create index gh_explorers_club_idx on public.gh_explorers (club_id);

create table public.gh_scores (
  id bigint generated always as identity primary key,
  explorer_id uuid not null references public.gh_explorers (id) on delete cascade,
  mode text not null check (mode in ('map', 'flag', 'finder', 'mix')),
  level text not null check (level in ('easy', 'medium', 'hard')),
  length text not null check (length in ('10', '20', '30', 'survival')),
  era text not null check (era in ('today', 'history', 'both')),
  timer int not null check (timer in (0, 7, 12, 20)),
  region text not null check (region in ('world', 'Africa', 'Asia', 'Europe', 'Americas', 'Oceania')),
  score int not null check (score between 1 and 200000),
  correct int not null check (correct between 0 and 1000),
  total int not null check (total between 1 and 1000),
  stars int not null check (stars between 0 and 3),
  created_at timestamptz not null default now()
);
create index gh_scores_board_idx on public.gh_scores (mode, level, length, score desc);
create index gh_scores_explorer_idx on public.gh_scores (explorer_id, created_at desc);

-- ------------------------------------------------------------------ row level security
alter table public.gh_clubs enable row level security;
alter table public.gh_explorers enable row level security;
alter table public.gh_scores enable row level security;

-- A family sees and manages only its own explorers. Everything else goes through the functions below.
create policy "own explorers: read" on public.gh_explorers for select to authenticated using (owner = (select auth.uid()));
create policy "own explorers: delete" on public.gh_explorers for delete to authenticated using (owner = (select auth.uid()));
create policy "own scores: read" on public.gh_scores for select to authenticated
  using (exists (select 1 from public.gh_explorers e where e.id = explorer_id and e.owner = (select auth.uid())));
create policy "own club: read" on public.gh_clubs for select to authenticated
  using (owner = (select auth.uid())
    or exists (select 1 from public.gh_explorers e where e.club_id = gh_clubs.id and e.owner = (select auth.uid())));

revoke all on public.gh_clubs, public.gh_explorers, public.gh_scores from anon, authenticated;
grant select, delete on public.gh_explorers to authenticated;
grant select on public.gh_scores, public.gh_clubs to authenticated;

-- ------------------------------------------------------------------ explorers
-- Create or update one of the family's players. The nickname is built here from word numbers.
create or replace function public.gh_save_explorer(
  p_local_id text, p_adj int, p_animal int, p_num int, p_avatar text, p_color text,
  p_stamps int default 0, p_stickers int default 0
) returns public.gh_explorers
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_adj text[] := public.gh_adjectives();
  v_ani text[] := public.gh_animals();
  v_name text;
  v_row public.gh_explorers;
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  if p_adj not between 0 and array_length(v_adj, 1) - 1
     or p_animal not between 0 and array_length(v_ani, 1) - 1
     or p_num not between 10 and 99 then
    raise exception 'bad nickname';
  end if;
  -- The picture must be one of the game's own, so it can never carry a message.
  if not (p_avatar = any (public.gh_avatars())) then raise exception 'bad avatar'; end if;
  if (select count(*) from public.gh_explorers where owner = v_uid and local_id <> p_local_id) >= 8 then
    raise exception 'too many explorers';
  end if;
  v_name := v_adj[p_adj + 1] || ' ' || v_ani[p_animal + 1] || ' ' || p_num;
  insert into public.gh_explorers (owner, local_id, nickname, avatar, color, stamps, stickers)
  values (v_uid, p_local_id, v_name, p_avatar, p_color, p_stamps, p_stickers)
  on conflict (owner, local_id) do update
    set nickname = excluded.nickname, avatar = excluded.avatar, color = excluded.color,
        stamps = excluded.stamps, stickers = excluded.stickers, updated_at = now()
  returning * into v_row;
  return v_row;
end $$;

-- Cloud backup of one player's progress (only the family can read it back).
create or replace function public.gh_backup_explorer(p_explorer uuid, p_save jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if pg_column_size(p_save) > 300000 then raise exception 'backup too large'; end if;
  update public.gh_explorers set save = p_save, updated_at = now()
  where id = p_explorer and owner = (select auth.uid());
  if not found then raise exception 'not your explorer'; end if;
end $$;

-- ------------------------------------------------------------------ scores
create or replace function public.gh_submit_score(
  p_explorer uuid, p_mode text, p_level text, p_length text, p_era text, p_timer int, p_region text,
  p_score int, p_correct int, p_total int, p_stars int
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint;
  v_cap numeric;
  v_most int;
begin
  if not exists (select 1 from public.gh_explorers where id = p_explorer and owner = (select auth.uid())) then
    raise exception 'not your explorer';
  end if;
  -- The most one question can be worth: 100, plus 100 for a long streak, plus 50 for speed when
  -- the timer is on, times the level (see pointsFor in src/core/quiz.ts).
  -- (Worked out here rather than inside an IF: plpgsql would take a CASE's THEN for the IF's own.)
  v_cap := (200 + (case when p_timer > 0 then 50 else 0 end))
           * (case p_level when 'easy' then 1 when 'medium' then 1.5 else 2 end);
  v_most := (case when p_length = 'survival' then 150 else p_length::int end);
  -- Sanity checks: nobody can score more than the game allows.
  if p_correct > p_total or p_score > p_correct * v_cap then raise exception 'impossible score'; end if;
  if p_total > v_most then raise exception 'impossible score'; end if;
  if (select count(*) from public.gh_scores where explorer_id = p_explorer and created_at > now() - interval '1 day') >= 300 then
    raise exception 'too many scores today';
  end if;
  insert into public.gh_scores (explorer_id, mode, level, length, era, timer, region, score, correct, total, stars)
  values (p_explorer, p_mode, p_level, p_length, p_era, p_timer, p_region, p_score, p_correct, p_total, p_stars)
  returning id into v_id;
  return v_id;
end $$;

-- Top scores for one board: each explorer's best score, this week or of all time,
-- for the whole world or for one club. Anyone may look, signed in or not.
create or replace function public.gh_leaderboard(
  p_mode text, p_level text, p_length text, p_period text default 'week', p_club uuid default null, p_limit int default 50
) returns table (place bigint, explorer_id uuid, nickname text, avatar text, color text, score int, stars int, played_at timestamptz, mine boolean)
language sql stable security definer set search_path = '' as $$
  with best as (
    select distinct on (s.explorer_id) s.explorer_id, s.score, s.stars, s.created_at
    from public.gh_scores s
    join public.gh_explorers e on e.id = s.explorer_id
    where s.mode = p_mode and s.level = p_level and s.length = p_length
      and (p_period <> 'week' or s.created_at >= date_trunc('week', now()))
      and (p_club is null or e.club_id = p_club)
    order by s.explorer_id, s.score desc, s.created_at
  )
  select row_number() over (order by b.score desc, b.created_at) as place,
         e.id, e.nickname, e.avatar, e.color, b.score, b.stars, b.created_at,
         coalesce(e.owner = (select auth.uid()), false) as mine
  from best b join public.gh_explorers e on e.id = b.explorer_id
  order by b.score desc, b.created_at
  limit least(greatest(p_limit, 1), 100)
$$;

-- ------------------------------------------------------------------ clubs
-- A club is a private leaderboard for a family, class or group of friends, joined with a 6 letter code.
create or replace function public.gh_create_club(p_explorer uuid, p_adj int, p_animal int) returns public.gh_clubs
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_adj text[] := public.gh_adjectives();
  v_ani text[] := public.gh_animals();
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_club public.gh_clubs;
begin
  if not exists (select 1 from public.gh_explorers where id = p_explorer and owner = v_uid) then
    raise exception 'not your explorer';
  end if;
  if p_adj not between 0 and array_length(v_adj, 1) - 1 or p_animal not between 0 and array_length(v_ani, 1) - 1 then
    raise exception 'bad club name';
  end if;
  if (select count(*) from public.gh_clubs where owner = v_uid) >= 5 then raise exception 'too many clubs'; end if;
  loop
    select string_agg(substr(v_alphabet, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % 32), 1), '')
      into v_code from generate_series(1, 6);
    exit when not exists (select 1 from public.gh_clubs where code = v_code);
  end loop;
  insert into public.gh_clubs (code, name, owner)
  values (v_code, 'The ' || v_adj[p_adj + 1] || ' ' || v_ani[p_animal + 1] || 's', v_uid)
  returning * into v_club;
  update public.gh_explorers set club_id = v_club.id where id = p_explorer;
  return v_club;
end $$;

create or replace function public.gh_join_club(p_explorer uuid, p_code text) returns public.gh_clubs
language plpgsql security definer set search_path = '' as $$
declare
  v_club public.gh_clubs;
begin
  if not exists (select 1 from public.gh_explorers where id = p_explorer and owner = (select auth.uid())) then
    raise exception 'not your explorer';
  end if;
  select * into v_club from public.gh_clubs where code = upper(trim(p_code));
  if not found then raise exception 'no club has that code'; end if;
  if (select count(*) from public.gh_explorers where club_id = v_club.id) >= 200 then raise exception 'club is full'; end if;
  update public.gh_explorers set club_id = v_club.id where id = p_explorer;
  return v_club;
end $$;

create or replace function public.gh_leave_club(p_explorer uuid) returns void
language sql security definer set search_path = '' as $$
  update public.gh_explorers set club_id = null where id = p_explorer and owner = (select auth.uid())
$$;

-- ------------------------------------------------------------------ deleting everything
-- Removes the grown-up's account and, through the foreign keys, every explorer, score and club they own.
create or replace function public.gh_delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'sign in first'; end if;
  delete from auth.users where id = (select auth.uid());
end $$;

-- ------------------------------------------------------------------ who may call what
revoke all on function public.gh_save_explorer(text, int, int, int, text, text, int, int) from public, anon;
revoke all on function public.gh_backup_explorer(uuid, jsonb) from public, anon;
revoke all on function public.gh_submit_score(uuid, text, text, text, text, int, text, int, int, int, int) from public, anon;
revoke all on function public.gh_create_club(uuid, int, int) from public, anon;
revoke all on function public.gh_join_club(uuid, text) from public, anon;
revoke all on function public.gh_leave_club(uuid) from public, anon;
revoke all on function public.gh_delete_my_account() from public, anon;
grant execute on function public.gh_save_explorer(text, int, int, int, text, text, int, int) to authenticated;
grant execute on function public.gh_backup_explorer(uuid, jsonb) to authenticated;
grant execute on function public.gh_submit_score(uuid, text, text, text, text, int, text, int, int, int, int) to authenticated;
grant execute on function public.gh_create_club(uuid, int, int) to authenticated;
grant execute on function public.gh_join_club(uuid, text) to authenticated;
grant execute on function public.gh_leave_club(uuid) to authenticated;
grant execute on function public.gh_delete_my_account() to authenticated;
grant execute on function public.gh_leaderboard(text, text, text, text, uuid, int) to anon, authenticated;
