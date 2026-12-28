-- Wave 1: every times-table answer, and the result of each Starting Check. Safe to run more than once. Run it after 010.
--
-- It adds two tables and one function, and changes nothing that is already there. No stars, XP, trophies or streaks are touched here.
--
--   * Children do not sign in, so "own rows" means the rows of the signed-in parent's own riders (see 005).
--   * The app can only read these tables. record_mtc_run_attempts() writes the answers, and checks whose rider it is.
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
  score_pct numeric not null check (score_pct between 0 and 100),
  weak_slugs text[] not null default '{}' check (cardinality(weak_slugs) <= 12 and array_position(weak_slugs, null) is null),
  completed_at timestamptz not null default now()
);
create index if not exists placement_checks_rider on public.placement_checks (rider_id, completed_at);

-- ---------- Who can see and change what ----------

alter table public.fact_attempts enable row level security;
alter table public.placement_checks enable row level security;

drop policy if exists parent_reads_facts on public.fact_attempts;
create policy parent_reads_facts on public.fact_attempts for select to authenticated using (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid())));
drop policy if exists parent_reads_placements on public.placement_checks;
create policy parent_reads_placements on public.placement_checks for select to authenticated using (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid())));

revoke all on public.fact_attempts, public.placement_checks from public, anon, authenticated;
grant select on public.fact_attempts, public.placement_checks to authenticated;
grant all on public.fact_attempts, public.placement_checks to service_role;

-- ---------- Saving a run ----------

-- Saves up to 25 answers from one run, all or none. A longer sprint is sent in parts.
create or replace function public.record_mtc_run_attempts(p_rider_id uuid, p_mode text, p_attempts jsonb) returns jsonb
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
  insert into public.fact_attempts (rider_id, factor_a, factor_b, correct, response_ms, mode)
  select p_rider_id, (item ->> 'factor_a')::int, (item ->> 'factor_b')::int, coalesce((item ->> 'correct')::boolean, false),
    round(greatest(0, least(600000, coalesce((item ->> 'response_ms')::numeric, 0))))::int, p_mode
  from jsonb_array_elements(p_attempts) as item;
  get diagnostics v_inserted = row_count;
  return jsonb_build_object('inserted_count', v_inserted);
end $$;

revoke all on function public.record_mtc_run_attempts(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.record_mtc_run_attempts(uuid, text, jsonb) to authenticated;
