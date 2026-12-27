-- The one gap between the live database and the Phase 1 brief. Safe to run more than once, and it changes no data.
-- Two policies on coop_goals look up a family's goals by parent_id, but only active family goals were indexed.
create index if not exists coop_goals_parent on public.coop_goals (parent_id) where parent_id is not null;
