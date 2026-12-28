-- Wave 1: every times-table answer, the result of each Starting Check, and each Smart Detour, for the parent progress page. Safe to run more than once. Run it after 010.
--
-- It adds three tables and two functions, and changes nothing that is already there. No stars, XP, trophies or streaks are touched here.
--
--   * Children do not sign in, so "own rows" means the rows of the signed-in parent's own riders (see 005).
--   * The app can only read fact_attempts. record_mtc_run_attempts() writes the answers, and checks whose rider it is.
--   * The app adds a Starting Check and a detour itself, and later changes only accepted_year and completed. Nothing in them earns anything.
--   * Removing a child or the account removes their rows.

-- ---------- Tables ----------

create table if not exists public.fact_attempts (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references public.rider_profiles (id) on delete cascade,
  -- In the order the child saw them, so 6 × 7 and 7 × 6 are kept apart. Put them together when reading.
  factor_a int not null check (factor_a between 2 and 12),
  factor_b int not null check (factor_b between 2 and 12),
  correct boolean not null,
  -- A question that ran out of time in mtc_check is saved as wrong, with 6000 or more.
  response_ms int not null check (response_ms between 0 and 600000),
  mode text not null check (mode in ('sprint', 'mtc_check', 'mtc_calm', 'quiz')),
  created_at timestamptz not null default now()
);
create index if not exists fact_attempts_rider on public.fact_attempts (rider_id, created_at);

create table if not exists public.placement_checks (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references public.rider_profiles (id) on delete cascade,
  -- Only a suggestion. The child's real year stays in learner_profiles.
  recommended_year int not null check (recommended_year between 1 and 9),
  questions_asked int not null check (questions_asked between 8 and 12),
  unsure_count int not null default 0,
  score_pct numeric not null check (score_pct between 0 and 100),
  weak_slugs text[] not null default '{}' check (cardinality(weak_slugs) <= 12 and array_position(weak_slugs, null) is null),
  -- The year the child or parent chose in the end. Empty until they choose.
  accepted_year int check (accepted_year between 1 and 9),
  completed_at timestamptz not null default now(),
  check (unsure_count between 0 and questions_asked)
);
create index if not exists placement_checks_rider on public.placement_checks (rider_id, completed_at);

-- One row each time a detour is offered. completed turns true once its 3 questions are done.
create table if not exists public.detour_events (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references public.rider_profiles (id) on delete cascade,
  topic_slug text not null check (char_length(topic_slug) between 1 and 40),
  prereq_slug text not null check (char_length(prereq_slug) between 1 and 40),
  completed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists detour_events_rider on public.detour_events (rider_id, created_at);

-- ---------- Who can see and change what ----------

alter table public.fact_attempts enable row level security;
alter table public.placement_checks enable row level security;

drop policy if exists parent_reads_facts on public.fact_attempts;
create policy parent_reads_facts on public.fact_attempts for select to authenticated using (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid())));
drop policy if exists own_placements on public.placement_checks;
create policy own_placements on public.placement_checks for select to authenticated using (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid()) or r.id = (select auth.uid())));
drop policy if exists add_own_placement on public.placement_checks;
create policy add_own_placement on public.placement_checks for insert to authenticated with check (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid()) or r.id = (select auth.uid())));
drop policy if exists choose_own_year on public.placement_checks;
create policy choose_own_year on public.placement_checks for update to authenticated using (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid()) or r.id = (select auth.uid())))
  with check (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid()) or r.id = (select auth.uid())));

alter table public.detour_events enable row level security;
drop policy if exists own_detours on public.detour_events;
create policy own_detours on public.detour_events for select to authenticated using (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid()) or r.id = (select auth.uid())));
drop policy if exists add_own_detour on public.detour_events;
create policy add_own_detour on public.detour_events for insert to authenticated with check (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid()) or r.id = (select auth.uid())));
drop policy if exists finish_own_detour on public.detour_events;
create policy finish_own_detour on public.detour_events for update to authenticated using (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid()) or r.id = (select auth.uid())))
  with check (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid()) or r.id = (select auth.uid())));

revoke all on public.fact_attempts, public.placement_checks, public.detour_events from public, anon, authenticated;
grant select on public.fact_attempts to authenticated;
-- The id may come from the app, so a check sent twice is kept once.
grant select, insert (id, rider_id, recommended_year, questions_asked, unsure_count, score_pct, weak_slugs, accepted_year), update (accepted_year) on public.placement_checks to authenticated;
grant select, insert (id, rider_id, topic_slug, prereq_slug), update (completed) on public.detour_events to authenticated;
grant all on public.fact_attempts, public.placement_checks, public.detour_events to service_role;

-- ---------- Saving a run ----------

-- Saves up to 25 answers from one run, all or none. A longer sprint is sent in parts, each with its own p_run_id.
-- The app makes p_run_id. Each row's id is worked out from it, so a run sent twice (for example after losing the connection) counts once.
create or replace function public.record_mtc_run_attempts(p_rider_id uuid, p_mode text, p_attempts jsonb, p_run_id uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_caller_id uuid := (select auth.uid());
  v_inserted int;
begin
  if v_caller_id is null then raise exception 'Unauthorized' using errcode = '42501'; end if;
  if p_mode is null or p_mode not in ('sprint', 'mtc_check', 'mtc_calm') then raise exception 'Invalid MTC mode: %', p_mode; end if;
  -- Two steps, because the length of something that is not a list is an error of its own.
  if jsonb_typeof(p_attempts) is distinct from 'array' then raise exception 'Expected array of at most 25 attempts'; end if;
  if jsonb_array_length(p_attempts) > 25 then raise exception 'Expected array of at most 25 attempts'; end if;

  if not exists (select 1 from public.rider_profiles rp where rp.id = p_rider_id and (rp.id = v_caller_id or rp.parent_id = v_caller_id)) then
    raise exception 'Forbidden rider scope' using errcode = '42501';
  end if;

  -- The time is rounded and kept within limits. A missing or impossible factor is refused by the table,
  -- because changing it would mark the wrong fact as weak.
  insert into public.fact_attempts (id, rider_id, factor_a, factor_b, correct, response_ms, mode)
  select case when p_run_id is null then gen_random_uuid() else md5(p_rider_id::text || p_run_id::text || place)::uuid end, p_rider_id, (item ->> 'factor_a')::int, (item ->> 'factor_b')::int, coalesce((item ->> 'correct')::boolean, false),
    round(greatest(0, least(600000, coalesce((item ->> 'response_ms')::numeric, 0))))::int, p_mode
  from jsonb_array_elements(p_attempts) with ordinality as list (item, place)
  on conflict (id) do nothing;
  get diagnostics v_inserted = row_count;
  return jsonb_build_object('inserted_count', v_inserted);
end $$;

revoke all on function public.record_mtc_run_attempts(uuid, text, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.record_mtc_run_attempts(uuid, text, jsonb, uuid) to authenticated;

-- ---------- For the parent progress page ----------

-- The Bonus Stars from brain puzzles since a moment. They sit in private.rider_rounds, which the app cannot read, so this gives only the total.
create or replace function public.puzzle_stars_since(p_rider_id uuid, p_since timestamptz) returns int language plpgsql stable security definer set search_path = '' as $$
declare me public.rider_profiles := private.my_rider(p_rider_id);
begin return (select coalesce(sum((result ->> 'puzzle_stars')::int), 0)::int from private.rider_rounds where rider_id = me.id and created_at >= p_since); end $$;
revoke all on function public.puzzle_stars_since(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.puzzle_stars_since(uuid, timestamptz) to authenticated;
