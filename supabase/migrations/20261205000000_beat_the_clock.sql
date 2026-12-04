-- Beat the Clock: 1, 3 and 5 minute runs of the Map and Flag quizzes, always at the Hard level.
-- Their boards are named by length: '1m', '3m' and '5m'.

alter table public.gh_scores drop constraint gh_scores_length_check;
alter table public.gh_scores add constraint gh_scores_length_check
  check (length in ('10', '20', '30', 'survival', '1m', '3m', '5m'));

create or replace function public.gh_submit_score(
  p_explorer uuid, p_mode text, p_level text, p_length text, p_era text, p_timer int, p_region text,
  p_score int, p_correct int, p_total int, p_stars int
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint;
  v_cap numeric;
  v_most int;
  v_clock boolean := p_length in ('1m', '3m', '5m');
begin
  if not exists (select 1 from public.gh_explorers where id = p_explorer and owner = (select auth.uid())) then
    raise exception 'not your explorer';
  end if;
  -- Beat the Clock is only played as a Hard Map or Flag quiz of today's countries, worldwide.
  if v_clock and (p_level <> 'hard' or p_mode not in ('map', 'flag') or p_timer <> 0 or p_era <> 'today' or p_region <> 'world') then
    raise exception 'impossible score';
  end if;
  -- The most one question can be worth: 100, plus 100 for a long streak, plus 50 for speed when
  -- the timer is on, times the level (see pointsFor in src/core/quiz.ts).
  -- (Worked out here rather than inside an IF: plpgsql would take a CASE's THEN for the IF's own.)
  v_cap := (200 + (case when p_timer > 0 then 50 else 0 end))
           * (case p_level when 'easy' then 1 when 'medium' then 1.5 else 2 end);
  -- The most questions a game can hold. Beat the Clock: 100 a minute (CLOCK_MAX_PER_MINUTE).
  v_most := (case p_length when 'survival' then 150 when '1m' then 100 when '3m' then 300 when '5m' then 500 else p_length::int end);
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

revoke all on function public.gh_submit_score(uuid, text, text, text, text, int, text, int, int, int, int) from public, anon;
grant execute on function public.gh_submit_score(uuid, text, text, text, text, int, text, int, int, int, int) to authenticated;
