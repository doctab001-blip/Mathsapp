-- Reminders start switched off. Parents who already have an account keep the settings they have.
alter table public.parent_accounts alter column notification_prefs
  set default '{"daily_reminder": false, "streak_save": false, "weekly_summary": false, "quiet_hours_start": "21:00", "quiet_hours_end": "07:00", "preferred_hour": 16}';

-- Copies the stars a child earned without an account. It can run again when a family earns more while signed out:
-- the better score wins, and it never gives XP. The streak is copied only if the child has not played yet.
create or replace function public.import_progress(p_learner_id uuid, p_stars jsonb, p_best jsonb, p_streak int, p_last date) returns boolean
language plpgsql security definer set search_path = '' as $$
declare kid public.learner_profiles; today date; days int;
begin
  select * into kid from public.learner_profiles where id = p_learner_id and parent_id = auth.uid() for update;
  if not found then raise exception 'profile_not_found' using errcode = '42501'; end if;

  insert into public.learner_progress as g
  select kid.id, r.topic_id, r.difficulty, v.stars, v.best from private.topic_rounds r
  cross join lateral (select array_position(array['easy', 'medium', 'hard'], r.difficulty) - 1 as i) l
  cross join lateral (select case when p_stars -> r.topic_id ->> l.i ~ '^[1-3]$' then (p_stars -> r.topic_id ->> l.i)::int end as stars,
    case when p_best -> r.topic_id ->> l.i ~ '^([0-9]{1,2}|100)$' then (p_best -> r.topic_id ->> l.i)::int else 0 end as best) v
  where v.stars is not null
  on conflict (learner_id, topic_id, difficulty) do update set stars = greatest(g.stars, excluded.stars), best_percent = greatest(g.best_percent, excluded.best_percent);

  select (now() at time zone timezone)::date into today from public.parent_accounts where id = kid.parent_id;
  if kid.last_active_date is null and p_last between today - 1 and today and p_streak > 0 then
    days := least(p_streak, 365);
    insert into public.streak_days select kid.id, p_last - n, 'played' from generate_series(0, days - 1) n on conflict do nothing;
  end if;
  update public.learner_profiles set imported_at = coalesce(imported_at, now()), total_stars = (select coalesce(sum(stars), 0) from public.learner_progress where learner_id = kid.id),
    current_streak = coalesce(days, current_streak), longest_streak = greatest(longest_streak, coalesce(days, 0)), last_active_date = case when days is null then last_active_date else p_last end
  where id = kid.id;
  return true;
end $$;
