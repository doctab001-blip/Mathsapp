-- Two small additions to 005. Safe to run more than once.
--   1. One XP number. submit_quiz_score() still works out the old XP first, and this corrects it to the new amount, so the
--      finish screen, the league, the leaderboard for everyone and the weekly email all agree. Older apps, which call
--      only submit_quiz_score(), keep the old amounts.
--   2. News about a finished race, for the child who raced first. It shows under the bell, and goes to devices where the
--      parent turned notifications on, never from 8 in the evening until the parent's quiet time ends.

-- ---------- One XP number ----------

-- Finished rounds stay locked. Only the XP of a round can change, and only while the correction below runs.
create or replace function private.no_edits() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_setting('mathsride.correcting', true) = 'on' and to_jsonb(new) - 'xp_awarded' = to_jsonb(old) - 'xp_awarded' then return new; end if;
  raise exception 'score_events cannot be changed';
end $$;

create or replace function private.one_xp() returns trigger language plpgsql security definer set search_path = '' as $$
declare more int := (new.result ->> 'earned_xp')::int - (new.result -> 'score' ->> 'xp')::int;
begin
  if more is null or more = 0 or (new.result -> 'score' ->> 'repeat')::boolean then return null; end if;
  perform set_config('mathsride.correcting', 'on', true);
  update public.score_events set xp_awarded = (new.result ->> 'earned_xp')::int where id = new.round_id;
  perform set_config('mathsride.correcting', '', true);
  update public.learner_profiles set total_xp = greatest(total_xp + more, 0), weekly_xp = greatest(weekly_xp + more, 0) where id = new.rider_id;
  return null;
end $$;
create or replace trigger one_xp after insert on private.rider_rounds for each row execute function private.one_xp();

-- ---------- News about a race ----------

alter table public.notification_logs drop constraint if exists notification_logs_type_check;
alter table public.notification_logs add constraint notification_logs_type_check
  check (type in ('routine_nudge', 'streak_save', 'streak_freeze_used', 'leaderboard_rank', 'weekly_parent_digest', 'race_result'));
-- Set once the news was handed over for sending, so it goes out once.
alter table public.notification_logs add column if not exists handed_over_at timestamptz;

create or replace function private.race_news() returns trigger language plpgsql security definer set search_path = '' as $$
declare first_done uuid; r public.rider_profiles; rival text; nickname text; day date;
begin
  -- The rider whose score was already there is the one who has not seen the result.
  first_done := case when old.challenger_score is not null then new.challenger_id when old.opponent_score is not null then new.opponent_id end;
  select * into r from public.rider_profiles where id = first_done and learner_id is not null and notifications_enabled;
  if not found then return null; end if;
  select display_handle into rival from public.rider_profiles where id = case when first_done = new.challenger_id then new.opponent_id else new.challenger_id end;
  select display_name into nickname from public.learner_profiles where id = r.learner_id;
  select (now() at time zone timezone)::date into day from public.parent_accounts where id = r.parent_id;
  perform private.add_notice(r.parent_id, r.learner_id, 'race_result', 'in_app', nickname || ' · Race finished',
    case when new.winner_id = first_done then format('You beat %s! You earned a trophy.', rival) when new.winner_id is null then format('It was a draw with %s!', rival) else format('%s was ahead this time. Ready for another race?', rival) end, day);
  return null;
end $$;
create or replace trigger race_news after update of status on public.challenges for each row when (old.status <> 'completed' and new.status = 'completed') execute function private.race_news();

-- Hands over race news for devices with notifications on. No email is sent for it.
create or replace function private.claim_race_news(p_now timestamptz) returns table (id uuid, type text, title text, body text, email text, devices jsonb, digest jsonb)
language sql volatile security definer set search_path = '' as $$
  with due as (
    select n.id, s.devices from public.notification_logs n join public.parent_accounts a on a.id = n.parent_id
    join lateral (select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', jsonb_build_object('p256dh', p.p256dh, 'auth', p.auth))) as devices from public.push_subscriptions p where p.parent_id = a.id) s on s.devices is not null
    where n.type = 'race_result' and n.handed_over_at is null and n.opened_at is null and n.sent_at > p_now - interval '24 hours'
      and (p_now at time zone a.timezone)::time < '20:00' and (p_now at time zone a.timezone)::time >= '07:00'
      and not private.in_quiet_hours((p_now at time zone a.timezone)::time, (a.notification_prefs ->> 'quiet_hours_start')::time, (a.notification_prefs ->> 'quiet_hours_end')::time)
    limit 500)
  update public.notification_logs n set handed_over_at = p_now from due where n.id = due.id
  returning n.id, n.type, n.title, n.body, null::text, due.devices, null::jsonb $$;

-- The hourly job keeps calling claim_due_notifications(). The one from 002 moves to the private schema, and this
-- one asks both. So the send-notifications function needs no change.
do $$ begin
  if to_regprocedure('private.claim_due_notifications(timestamptz, int)') is null then alter function public.claim_due_notifications(timestamptz, int) set schema private; end if;
end $$;
create or replace function public.claim_due_notifications(p_now timestamptz default now(), p_limit int default 500) returns table (id uuid, type text, title text, body text, email text, devices jsonb, digest jsonb)
language plpgsql security definer set search_path = '' as $$
begin
  return query select * from private.claim_due_notifications(p_now, p_limit);
  return query select * from private.claim_race_news(p_now);
end $$;

revoke all on function private.no_edits(), private.one_xp(), private.race_news(), private.claim_race_news(timestamptz), private.claim_due_notifications(timestamptz, int), public.claim_due_notifications(timestamptz, int) from public, anon, authenticated;
grant execute on function public.claim_due_notifications(timestamptz, int) to service_role;
