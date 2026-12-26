-- Parent accounts, children's profiles, scores, streaks, the leaderboard and reminders.
--
-- How it stays safe:
--   * The browser can read a family's own rows. It can change only the harmless columns
--     (nickname, year, leaderboard choice, reminder settings). XP, stars and streaks have no
--     direct write access at all. They change only inside submit_quiz_score().
--   * Everything internal is in the "private" schema, which the Supabase API does not serve.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create schema if not exists private;
revoke all on schema private from public;

-- ---------- Small helpers ----------

create function private.stage_mascot(p_year int) returns text language sql immutable set search_path = '' as
$$ select case when p_year <= 3 then 'frog' when p_year <= 6 then 'fox' else 'owl' end $$;

-- Returns the time zone if PostgreSQL knows it, otherwise UTC.
create function private.safe_timezone(p_zone text) returns text language plpgsql stable set search_path = '' as $$
begin
  if p_zone is null or (p_zone <> 'UTC' and p_zone !~ '^[A-Za-z_]+(/[A-Za-z0-9_+-]+){1,2}$') then return 'UTC'; end if;
  perform now() at time zone p_zone;
  return p_zone;
exception when others then return 'UTC';
end $$;

-- The Monday (UTC) that starts the week holding this moment.
create function private.week_of(p_at timestamptz) returns date language sql immutable set search_path = '' as
$$ select date_trunc('week', p_at at time zone 'UTC')::date $$;

create function private.in_quiet_hours(p_time time, p_start time, p_end time) returns boolean language sql immutable set search_path = '' as
$$ select case when p_start = p_end then false when p_start < p_end then p_time >= p_start and p_time < p_end else p_time >= p_start or p_time < p_end end $$;

create function private.good_prefs(p jsonb) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(jsonb_typeof(p) = 'object'
    and jsonb_typeof(p -> 'daily_reminder') = 'boolean' and jsonb_typeof(p -> 'streak_save') = 'boolean' and jsonb_typeof(p -> 'weekly_summary') = 'boolean'
    and p ->> 'quiet_hours_start' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and p ->> 'quiet_hours_end' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    and p ->> 'preferred_hour' ~ '^([0-9]|1[0-9]|2[0-3])$' and length(p::text) < 400, false) $$;

-- ---------- Tables ----------

create table public.parent_accounts (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique,
  timezone text not null default 'UTC',
  notification_prefs jsonb not null default '{"daily_reminder": true, "streak_save": true, "weekly_summary": true, "quiet_hours_start": "21:00", "quiet_hours_end": "07:00", "preferred_hour": 16}'
    check (private.good_prefs(notification_prefs)),
  -- When the parent ticked "I am the parent or guardian, and I agree", and when we emailed them a record of it.
  consent_at timestamptz,
  consent_email_at timestamptz,
  -- Accounts are deleted after 12 months without use, at least 30 days after a warning email.
  last_seen_at timestamptz not null default now(),
  closing_email_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.learner_profiles (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parent_accounts (id) on delete cascade,
  -- The only id the leaderboard shows. It cannot be used to read or change anything.
  public_id uuid not null unique default gen_random_uuid(),
  -- One word, so a full name does not fit. No email or web address either.
  display_name text not null check (char_length(display_name) between 1 and 16 and display_name !~ '[[:space:]@./\\:<>&"#]' and display_name !~ '[0-9]{4}'),
  -- The only name strangers see, such as Speedy Otter. The database picks it, so it can never be a real name.
  board_name text not null unique,
  year_group int not null check (year_group between 1 and 9),
  mascot_id text not null check (mascot_id in ('frog', 'fox', 'owl')),
  -- A grown-up turns this on. Until then the child is not on the board.
  on_leaderboard boolean not null default false,
  -- For the app's owner only: takes a child off the board, for example after made-up scores.
  board_blocked boolean not null default false,
  total_xp int not null default 0 check (total_xp >= 0),
  weekly_xp int not null default 0 check (weekly_xp >= 0),
  week_start date not null default private.week_of(now()),
  total_stars int not null default 0 check (total_stars between 0 and 810),
  current_streak int not null default 0,
  longest_streak int not null default 0,
  streak_freezes int not null default 1 check (streak_freezes between 0 and 2),
  last_active_date date,
  -- How often each sub-skill was right first time. Only the family sees it.
  skills jsonb not null default '{}' check (jsonb_typeof(skills) = 'object' and length(skills::text) < 60000),
  imported_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.learner_profiles (parent_id);
create index on public.learner_profiles (week_start, weekly_xp desc) where on_leaderboard;

-- The levels that exist, and how long a full round is. tests/cloud.js checks this against questions/.
create table private.topic_rounds (topic_id text, year_group int not null, difficulty text, question_count int not null, primary key (topic_id, difficulty));

create table public.score_events (
  id uuid primary key,
  learner_id uuid not null references public.learner_profiles (id) on delete cascade,
  year_group int not null,
  topic_id text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  correct_count int not null check (correct_count >= 0),
  total_questions int not null check (total_questions > 0),
  xp_awarded int not null,
  stars_awarded int not null,
  completed_at timestamptz not null default now(),
  check (correct_count <= total_questions)
);
create index on public.score_events (learner_id, completed_at desc);
create index on public.score_events (completed_at);

-- Best stars at each level, which is what the topic cards show.
create table public.learner_progress (
  learner_id uuid not null references public.learner_profiles (id) on delete cascade,
  topic_id text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  stars int not null check (stars between 1 and 3),
  best_percent int not null default 0 check (best_percent between 0 and 100),
  primary key (learner_id, topic_id, difficulty)
);

-- The days shown on the streak calendar.
create table public.streak_days (
  learner_id uuid not null references public.learner_profiles (id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('played', 'frozen')),
  primary key (learner_id, day)
);

create table public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parent_accounts (id) on delete cascade,
  learner_id uuid references public.learner_profiles (id) on delete cascade,
  type text not null check (type in ('routine_nudge', 'streak_save', 'streak_freeze_used', 'leaderboard_rank', 'weekly_parent_digest')),
  channel text not null check (channel in ('web_push', 'email', 'in_app')),
  title text not null,
  body text not null,
  local_day date not null,
  sent_at timestamptz not null default now(),
  opened_at timestamptz
);
-- The same message can never go out twice in one day, even if the hourly job runs twice.
create unique index notification_once_a_day on public.notification_logs (parent_id, coalesce(learner_id, '00000000-0000-0000-0000-000000000000'), type, local_day);
create index on public.notification_logs (parent_id, sent_at desc);
create index on public.notification_logs (learner_id, local_day);

-- One row for each browser where a parent turned reminders on.
create table public.push_subscriptions (
  endpoint text primary key check (endpoint like 'https://%' and length(endpoint) < 1000),
  parent_id uuid not null references public.parent_accounts (id) on delete cascade,
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  created_at timestamptz not null default now()
);
create index on public.push_subscriptions (parent_id);

-- ---------- Upkeep ----------

create function private.new_parent() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.parent_accounts (id, email, timezone, consent_at) values (new.id, new.email, private.safe_timezone(new.raw_user_meta_data ->> 'timezone'), case when new.raw_user_meta_data ->> 'guardian' = 'true' then now() end)
  on conflict (id) do update set email = excluded.email;
  return new;
end $$;
create trigger maths_new_parent after insert on auth.users for each row execute function private.new_parent();
create trigger maths_parent_email after update of email on auth.users for each row when (old.email is distinct from new.email) execute function private.new_parent();
insert into public.parent_accounts (id, email) select id, email from auth.users on conflict do nothing;

create function private.tidy_parent() returns trigger language plpgsql set search_path = '' as $$
begin new.timezone := private.safe_timezone(new.timezone); return new; end $$;
create trigger tidy before update on public.parent_accounts for each row execute function private.tidy_parent();

-- 1,600 friendly names. If one is taken it tries again, and after ten tries it adds a number.
create function private.new_board_name() returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  a text[] := string_to_array('Speedy Happy Brave Clever Sunny Jolly Gentle Lucky Mighty Bouncy Bright Merry Swift Cosy Daring Dancing Fearless Friendly Giggly Golden Graceful Humming Jumping Kind Leaping Lively Magic Nimble Playful Proud Quick Shiny Silver Singing Smiling Sparkly Splashy Starry Super Whizzy', ' ');
  b text[] := string_to_array('Otter Panda Koala Tiger Lion Zebra Giraffe Penguin Dolphin Turtle Rabbit Badger Beaver Hedgehog Squirrel Hamster Puffin Robin Parrot Toucan Falcon Eagle Swan Seal Whale Octopus Starfish Seahorse Crab Bee Ladybird Butterfly Dragonfly Kangaroo Camel Llama Alpaca Gecko Meerkat Lemur', ' ');
  made text;
begin
  -- One at a time, so two children can never be given the same name.
  perform pg_advisory_xact_lock(hashtext('maths_board_name'));
  for i in 1..200 loop
    made := a[1 + floor(random() * array_length(a, 1))] || ' ' || b[1 + floor(random() * array_length(b, 1))] || case when i > 10 then ' ' || (10 + floor(random() * 990))::int else '' end;
    exit when not exists (select 1 from public.learner_profiles where board_name = made);
  end loop;
  return made;
end $$;

create function private.tidy_learner() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.mascot_id := private.stage_mascot(new.year_group);
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.board_name := private.new_board_name();
    perform 1 from public.parent_accounts where id = new.parent_id for update;
    if (select count(*) from public.learner_profiles where parent_id = new.parent_id) >= 8 then raise exception 'too_many_profiles'; end if;
  end if;
  return new;
end $$;
create trigger tidy before insert or update on public.learner_profiles for each row execute function private.tidy_learner();

create function private.no_edits() returns trigger language plpgsql set search_path = '' as $$ begin raise exception 'score_events cannot be changed'; end $$;
create trigger no_edits before update on public.score_events for each row execute function private.no_edits();

-- ---------- Who can see and change what ----------

alter table private.topic_rounds enable row level security;
alter table public.parent_accounts enable row level security;
alter table public.learner_profiles enable row level security;
alter table public.score_events enable row level security;
alter table public.learner_progress enable row level security;
alter table public.streak_days enable row level security;
alter table public.notification_logs enable row level security;
alter table public.push_subscriptions enable row level security;

-- Row rules: a parent reaches only their own family.
create policy own_account on public.parent_accounts for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy own_children on public.learner_profiles for all to authenticated using (parent_id = (select auth.uid())) with check (parent_id = (select auth.uid()));
create policy own_scores on public.score_events for select to authenticated using (learner_id in (select id from public.learner_profiles where parent_id = (select auth.uid())));
create policy own_progress on public.learner_progress for select to authenticated using (learner_id in (select id from public.learner_profiles where parent_id = (select auth.uid())));
create policy own_days on public.streak_days for select to authenticated using (learner_id in (select id from public.learner_profiles where parent_id = (select auth.uid())));
create policy own_notices on public.notification_logs for all to authenticated using (parent_id = (select auth.uid())) with check (parent_id = (select auth.uid()));
create policy own_devices on public.push_subscriptions for all to authenticated using (parent_id = (select auth.uid())) with check (parent_id = (select auth.uid()));

-- Column rules: start from nothing, then allow only what the app needs.
revoke all on public.parent_accounts, public.learner_profiles, public.score_events, public.learner_progress, public.streak_days, public.notification_logs, public.push_subscriptions from public, anon, authenticated;
grant select, update (timezone, notification_prefs) on public.parent_accounts to authenticated;
grant select, delete, insert (parent_id, display_name, year_group, on_leaderboard), update (display_name, year_group, on_leaderboard, skills) on public.learner_profiles to authenticated;
grant select on public.score_events, public.learner_progress, public.streak_days to authenticated;
grant select, update (opened_at) on public.notification_logs to authenticated;
grant select, delete on public.push_subscriptions to authenticated;
grant all on public.parent_accounts, public.learner_profiles, public.score_events, public.learner_progress, public.streak_days, public.notification_logs, public.push_subscriptions to service_role;

-- ---------- Leaderboard ----------

-- This view reads past the row rules on purpose, so it lists each safe column by name.
-- Its display_name is the made-up board name. The child's nickname never leaves the family.
-- It works out this week's XP from week_start, so the board is right even if the Monday job is late.
create view public.public_leaderboard with (security_barrier = true) as
with board as (
  select p.public_id as learner_id, p.board_name as display_name, p.year_group, p.mascot_id, p.total_xp,
    case when p.week_start = private.week_of(now()) then p.weekly_xp else 0 end as weekly_xp,
    p.total_stars,
    case when p.last_active_date >= (now() at time zone a.timezone)::date - case when p.streak_freezes > 0 then 2 else 1 end then p.current_streak else 0 end as current_streak
  from public.learner_profiles p join public.parent_accounts a on a.id = p.parent_id
  where p.on_leaderboard and not p.board_blocked
)
select *,
  rank() over (order by weekly_xp desc) as weekly_rank,
  rank() over (partition by year_group order by weekly_xp desc) as weekly_year_rank,
  rank() over (order by total_xp desc) as total_rank,
  rank() over (partition by year_group order by total_xp desc) as total_year_rank
from board;
revoke all on public.public_leaderboard from public, anon, authenticated;
grant select on public.public_leaderboard to anon, authenticated, service_role;

-- ---------- Notices ----------

-- Writes a notice, unless this child already had two today or this one was already sent.
create function private.add_notice(p_parent uuid, p_learner uuid, p_type text, p_channel text, p_title text, p_body text, p_day date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if p_learner is not null then
    perform 1 from public.learner_profiles where id = p_learner for update;
    if (select count(*) from public.notification_logs where learner_id = p_learner and local_day = p_day) >= 2 then return null; end if;
  end if;
  insert into public.notification_logs (parent_id, learner_id, type, channel, title, body, local_day)
  values (p_parent, p_learner, p_type, p_channel, p_title, p_body, p_day) on conflict do nothing returning id into new_id;
  return new_id;
end $$;

create function private.mascot_name(p_mascot text) returns text language sql immutable set search_path = '' as
$$ select case p_mascot when 'frog' then 'Hop' when 'fox' then 'Felix' else 'Ollie' end $$;

-- ---------- Scoring and streaks ----------

-- The app calls this when a child finishes a round. p_round_id is made by the app for each round,
-- so sending the same round twice (for example after losing the connection) counts once.
create function public.submit_quiz_score(p_round_id uuid, p_learner_id uuid, p_topic_id text, p_difficulty text, p_correct int, p_total int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  kid public.learner_profiles; old public.score_events; info private.topic_rounds;
  zone text; today date; week date := private.week_of(now());
  xp int; bonus int := 0; round_stars int; had_stars int; more_stars int; week_xp int; busy boolean;
  streak int; freezes int; used boolean := false; earned boolean := false; saved int := 0; notice text;
  rank_before int; rank_after int; others int;
begin
  select * into kid from public.learner_profiles where id = p_learner_id and parent_id = auth.uid() for update;
  if not found then raise exception 'profile_not_found' using errcode = '42501'; end if;
  if p_round_id is null then raise exception 'bad_round'; end if;

  select * into old from public.score_events where id = p_round_id;
  if found then
    if old.learner_id <> kid.id then raise exception 'bad_round'; end if;
    return jsonb_build_object('repeat', true, 'xp', old.xp_awarded, 'bonus', 0, 'new_stars', old.stars_awarded, 'current_streak', kid.current_streak, 'streak_freezes', kid.streak_freezes, 'total_xp', kid.total_xp, 'weekly_xp', kid.weekly_xp, 'freeze_used', false, 'freeze_earned', false);
  end if;

  -- The round must be one the app can really make: Quick (10), full length, or five extra.
  select * into info from private.topic_rounds where topic_id = p_topic_id and difficulty = p_difficulty;
  if not found or p_total is null or p_correct is null or p_total not in (10, info.question_count, info.question_count + 5) or p_correct < 0 or p_correct > p_total then
    raise exception 'bad_round';
  end if;

  update public.parent_accounts set last_seen_at = now(), closing_email_at = null where id = kid.parent_id returning timezone into zone;
  today := (now() at time zone zone)::date;
  streak := kid.current_streak; freezes := kid.streak_freezes;

  -- Streak. A date that is already today or later (a family that flew west) changes nothing.
  if kid.last_active_date is null then streak := 1;
  elsif kid.last_active_date >= today then null;
  elsif kid.last_active_date = today - 1 then streak := streak + 1;
  elsif kid.last_active_date = today - 2 and freezes > 0 then
    used := true; saved := streak; freezes := freezes - 1; streak := streak + 1;
    insert into public.streak_days values (kid.id, today - 1, 'frozen') on conflict do nothing;
  else streak := 1;
  end if;
  if (kid.last_active_date is null or kid.last_active_date < today) and streak % 7 = 0 and freezes < 2 then freezes := freezes + 1; earned := true; end if;
  insert into public.streak_days values (kid.id, today, 'played') on conflict (learner_id, day) do update set kind = 'played';

  -- XP. Nobody answers 600 questions in an hour, so rounds past that still count but earn no XP.
  busy := (select coalesce(sum(total_questions), 0) + p_total > 600 from public.score_events where learner_id = kid.id and completed_at > now() - interval '1 hour');
  xp := case when busy then 0 else p_correct * case p_difficulty when 'easy' then 10 when 'medium' then 15 else 25 end end;
  if streak >= 3 and not busy then bonus := 20; end if;
  week_xp := case when kid.week_start = week then kid.weekly_xp else 0 end;

  -- Stars. The same rule as the app: 1 for finishing, 2 from 60%, 3 from 90%. Only an improvement adds stars.
  round_stars := case when p_correct * 10 >= p_total * 9 then 3 when p_correct * 10 >= p_total * 6 then 2 else 1 end;
  select stars into had_stars from public.learner_progress where learner_id = kid.id and topic_id = p_topic_id and difficulty = p_difficulty;
  more_stars := greatest(round_stars - coalesce(had_stars, 0), 0);
  insert into public.learner_progress as g values (kid.id, p_topic_id, p_difficulty, round_stars, round(100.0 * p_correct / p_total))
  on conflict (learner_id, topic_id, difficulty) do update set stars = greatest(g.stars, excluded.stars), best_percent = greatest(g.best_percent, excluded.best_percent);

  insert into public.score_events values (p_round_id, kid.id, info.year_group, p_topic_id, p_difficulty, p_correct, p_total, xp + bonus, more_stars, now());

  if kid.on_leaderboard and not kid.board_blocked then
    select count(*), count(*) filter (where weekly_xp > week_xp) + 1, count(*) filter (where weekly_xp > week_xp + xp + bonus) + 1 into others, rank_before, rank_after
    from public.learner_profiles where on_leaderboard and not board_blocked and year_group = kid.year_group and week_start = week and weekly_xp > 0 and id <> kid.id;
  end if;

  update public.learner_profiles set total_xp = total_xp + xp + bonus, weekly_xp = week_xp + xp + bonus, week_start = week, total_stars = total_stars + more_stars,
    current_streak = streak, longest_streak = greatest(longest_streak, streak), streak_freezes = freezes, last_active_date = greatest(last_active_date, today)
  where id = kid.id;

  if used then
    notice := format('%s saved your %s-day streak with a Freeze!', private.mascot_name(kid.mascot_id), saved);
    perform private.add_notice(kid.parent_id, kid.id, 'streak_freeze_used', 'in_app', kid.display_name || ' · Streak saved', notice, today);
  end if;
  -- Once a week, and only when the year's board is busy enough for the top 3 to mean something.
  if others >= 5 and rank_after <= 3 and (rank_before > 3 or week_xp = 0)
    and not exists (select 1 from public.notification_logs where learner_id = kid.id and type = 'leaderboard_rank' and sent_at >= week::timestamp at time zone 'UTC') then
    perform private.add_notice(kid.parent_id, kid.id, 'leaderboard_rank', 'in_app', kid.display_name || ' · Top 3!', format('You are number %s in Year %s this week.', rank_after, kid.year_group), today);
  end if;

  return jsonb_build_object('repeat', false, 'xp', xp + bonus, 'bonus', bonus, 'resting', busy, 'new_stars', more_stars, 'current_streak', streak, 'streak_freezes', freezes,
    'freeze_used', used, 'freeze_earned', earned, 'notice', notice, 'total_xp', kid.total_xp + xp + bonus, 'weekly_xp', week_xp + xp + bonus);
end $$;

-- Copies the stars and streak a child earned before the family had an account. It works once for each profile
-- and gives no XP, because the server did not see those rounds.
create function public.import_progress(p_learner_id uuid, p_stars jsonb, p_best jsonb, p_streak int, p_last date) returns boolean
language plpgsql security definer set search_path = '' as $$
declare kid public.learner_profiles; today date; days int;
begin
  select * into kid from public.learner_profiles where id = p_learner_id and parent_id = auth.uid() for update;
  if not found then raise exception 'profile_not_found' using errcode = '42501'; end if;
  if kid.imported_at is not null then return false; end if;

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
  update public.learner_profiles set imported_at = now(), total_stars = (select coalesce(sum(stars), 0) from public.learner_progress where learner_id = kid.id),
    current_streak = coalesce(days, current_streak), longest_streak = greatest(longest_streak, coalesce(days, 0)), last_active_date = case when days is null then last_active_date else p_last end
  where id = kid.id;
  return true;
end $$;

-- Gives a child a different made-up name. The parent can ask again, but nobody can type one.
create function public.change_board_name(p_learner_id uuid) returns text language plpgsql security definer set search_path = '' as $$
declare made text;
begin
  perform 1 from public.learner_profiles where id = p_learner_id and parent_id = auth.uid() for update;
  if not found then raise exception 'profile_not_found' using errcode = '42501'; end if;
  made := private.new_board_name();
  update public.learner_profiles set board_name = made where id = p_learner_id;
  return made;
end $$;

create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  insert into public.push_subscriptions (endpoint, parent_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set parent_id = excluded.parent_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;

-- Removes the parent's sign-in and, with it, every row about the family.
create function public.delete_my_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- ---------- Consent record and unused accounts ----------

-- The app calls this each time a signed-in family opens it.
create function public.seen() returns void language sql security definer set search_path = '' as
$$ update public.parent_accounts set last_seen_at = now(), closing_email_at = null where id = auth.uid() $$;

-- Emails about the account itself. They ignore the reminder switches, because parents must get them.
-- The function marks each one only after it was sent, so a failed email is tried again the next hour.
create function public.account_emails_due(p_now timestamptz default now()) returns table (id uuid, kind text, email text, closes_on date)
language sql stable security definer set search_path = '' as $$
  select p.id, k.kind, p.email, case when k.kind = 'closing' then greatest(p.last_seen_at + interval '12 months', p_now + interval '30 days')::date + 1 end
  from public.parent_accounts p join auth.users u on u.id = p.id
  cross join lateral (values ('consent', p.consent_at is not null and p.consent_email_at is null), ('closing', p.closing_email_at is null and p.last_seen_at < p_now - interval '11 months')) k (kind, due)
  where k.due and p.email is not null and u.email_confirmed_at is not null order by p.created_at limit 500 $$;

create function public.account_email_sent(p_id uuid, p_kind text) returns void language sql security definer set search_path = '' as $$
  update public.parent_accounts set consent_email_at = case when p_kind = 'consent' then now() else consent_email_at end,
    -- If the family came back while the email was on its way, the warning no longer applies.
    closing_email_at = case when p_kind = 'closing' and last_seen_at < now() - interval '11 months' then now() else closing_email_at end where id = p_id $$;

-- Runs every night. No warning email means no deletion. Sign-ups never confirmed go after 30 days.
create function private.delete_unused_accounts(p_now timestamptz default now()) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from auth.users u using public.parent_accounts p where p.id = u.id and (
    (p.last_seen_at < p_now - interval '12 months' and p.closing_email_at < p_now - interval '30 days')
    or (u.email_confirmed_at is null and u.last_sign_in_at is null and u.created_at < p_now - interval '30 days'));
  get diagnostics n = row_count; return n;
end $$;

-- ---------- Reminders ----------

create function private.nudge_text(p_mascot text, p_year int, p_on_board boolean, p_day date) returns text language sql immutable set search_path = '' as $$
  select t[1 + (p_day - date '2026-01-01') % array_length(t, 1)] from (select case p_mascot
    when 'frog' then array['Hop is waiting on stone #1! Ready for a quick 5-minute maths hop?', 'Hop has found some new stones. Shall we count them together?', 'One little round with Hop? The stars are ready!']
    when 'fox' then array['Felix spotted a bonus XP round! ' || case when p_on_board then format('Keep your Year %s rank climbing!', p_year) else format('Keep your Year %s skills growing!', p_year) end, 'Felix is on the trail of a new topic. Want to explore it?', 'Five minutes with Felix? Pick any topic you like.']
    else array['Quick warm-up? Ollie’s got your next mastery challenge ready.', 'Ollie saved you a good problem. Ready when you are.', 'A short round today keeps the ideas fresh. Ollie is in.'] end as t) x $$;

-- Finds every reminder due this hour, writes it in the log, and hands it to the send-notifications function.
-- Writing it first means a second run in the same hour finds nothing to do. It hands over p_limit at a time,
-- and the function asks again until none are left. p_now lets you test any moment.
create function public.claim_due_notifications(p_now timestamptz default now(), p_limit int default 500) returns table (id uuid, type text, title text, body text, email text, devices jsonb, digest jsonb)
language plpgsql security definer set search_path = '' as $$
declare
  a record; k public.learner_profiles; local_now timestamp; today date; hr int; q_start time; q_end time; digest_hr int; since date; live int; kind text; way text; note uuid; n int := 0;
begin
  for a in select p.*, (select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'keys', jsonb_build_object('p256dh', s.p256dh, 'auth', s.auth))) from public.push_subscriptions s where s.parent_id = p.id) as subs
    from public.parent_accounts p join auth.users u on u.id = p.id where u.email_confirmed_at is not null
  loop
    local_now := p_now at time zone a.timezone; today := local_now::date; hr := extract(hour from local_now);
    q_start := (a.notification_prefs ->> 'quiet_hours_start')::time; q_end := (a.notification_prefs ->> 'quiet_hours_end')::time;
    continue when private.in_quiet_hours(local_now::time, q_start, q_end);
    way := case when a.subs is null then 'email' else 'web_push' end;

    for k in select * from public.learner_profiles l where l.parent_id = a.id
      and (l.last_active_date is null or l.last_active_date < today)
      -- After two weeks without a visit the reminders stop by themselves.
      and greatest(l.last_active_date, (l.created_at at time zone a.timezone)::date) > today - 14
    loop
      live := case when k.last_active_date >= today - case when k.streak_freezes > 0 then 2 else 1 end then k.current_streak else 0 end;
      kind := case
        when (a.notification_prefs ->> 'streak_save')::boolean and live >= 2 and hr = extract(hour from q_start - interval '2 hours') then 'streak_save'
        when (a.notification_prefs ->> 'daily_reminder')::boolean and hr = (a.notification_prefs ->> 'preferred_hour')::int then 'routine_nudge' end;
      continue when kind is null;
      title := case kind when 'streak_save' then format('%s’s %s-day streak', k.display_name, live) else format('Maths time for %s', k.display_name) end;
      body := case kind when 'streak_save' then format('One round today keeps it going. %s is ready!', private.mascot_name(k.mascot_id)) else private.nudge_text(k.mascot_id, k.year_group, k.on_leaderboard, today) end;
      note := private.add_notice(a.id, k.id, kind, way, title, body, today);
      if note is not null then id := note; type := kind; email := a.email; devices := a.subs; digest := null; return next; n := n + 1; if n >= p_limit then return; end if; end if;
    end loop;

    -- Sunday at 18:00, or the hour before quiet time if that comes sooner.
    digest_hr := case when private.in_quiet_hours('18:00', q_start, q_end) then (extract(hour from q_start)::int + 23) % 24 else 18 end;
    if (a.notification_prefs ->> 'weekly_summary')::boolean and extract(isodow from local_now) = 7 and hr = digest_hr then
      -- The leaderboard week. Going back 12 hours keeps it right where Sunday evening is already Monday in UTC.
      since := private.week_of(p_now - interval '12 hours');
      with week as (select e.learner_id, count(*) as rounds, sum(e.correct_count) as good, sum(e.total_questions) as asked, sum(e.xp_awarded) as xp from public.score_events e
          where e.completed_at >= since::timestamp at time zone 'UTC' and e.completed_at < (since + 7)::timestamp at time zone 'UTC' group by e.learner_id),
        ranks as (select l.id, rank() over (partition by l.year_group order by w.xp desc) as place from public.learner_profiles l join week w on w.learner_id = l.id where l.on_leaderboard and not l.board_blocked)
      select jsonb_agg(jsonb_build_object('name', l.display_name, 'year', l.year_group, 'rounds', coalesce(w.rounds, 0), 'accuracy', round(100.0 * w.good / w.asked), 'xp', coalesce(w.xp, 0), 'rank', r.place,
          'streak', case when l.last_active_date >= today - case when l.streak_freezes > 0 then 2 else 1 end then l.current_streak else 0 end) order by l.created_at)
        into digest from public.learner_profiles l left join week w on w.learner_id = l.id left join ranks r on r.id = l.id where l.parent_id = a.id;
      if digest is not null then
        title := 'This week in maths';
        select string_agg(format('%s: %s %s', d ->> 'name', d ->> 'rounds', case when d ->> 'rounds' = '1' then 'round' else 'rounds' end), '. ') || '.' into body from jsonb_array_elements(digest) d;
        note := private.add_notice(a.id, null, 'weekly_parent_digest', 'email', title, body, today);
        if note is not null then id := note; type := 'weekly_parent_digest'; email := a.email; devices := null; return next; n := n + 1; if n >= p_limit then return; end if; end if;
      end if;
    end if;
  end loop;
end $$;

-- ---------- Who can call what ----------

revoke all on all functions in schema private from public, anon, authenticated;
grant usage on schema private to authenticated, service_role, anon;
-- Column checks run as the person making the change, so these three must be callable.
grant execute on function private.good_prefs(jsonb), private.safe_timezone(text), private.week_of(timestamptz) to authenticated, anon, service_role;
revoke all on function public.submit_quiz_score(uuid, uuid, text, text, int, int), public.import_progress(uuid, jsonb, jsonb, int, date), public.save_push_subscription(text, text, text), public.delete_my_account(), public.claim_due_notifications(timestamptz, int) from public, anon, authenticated;
grant execute on function public.submit_quiz_score(uuid, uuid, text, text, int, int), public.import_progress(uuid, jsonb, jsonb, int, date), public.save_push_subscription(text, text, text), public.delete_my_account() to authenticated;
grant execute on function public.claim_due_notifications(timestamptz, int) to service_role;
revoke all on function public.seen(), public.account_emails_due(timestamptz), public.account_email_sent(uuid, text) from public, anon, authenticated;
revoke all on function public.change_board_name(uuid) from public, anon;
grant execute on function public.seen(), public.change_board_name(uuid) to authenticated;
grant execute on function public.account_emails_due(timestamptz), public.account_email_sent(uuid, text) to service_role;

-- ---------- Timed jobs ----------

-- Monday 00:00 UTC. It only touches rows from an earlier week, so running it at any other time does nothing.
create function private.reset_weekly_xp() returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.learner_profiles set weekly_xp = 0, week_start = private.week_of(now()) where week_start < private.week_of(now());
  get diagnostics n = row_count; return n;
end $$;

-- Every hour. It stays quiet until both secrets are in the Vault (see docs/accounts-setup.md).
create function private.call_send_notifications() returns void language plpgsql security definer set search_path = '' as $$
declare site text; secret text;
begin
  select decrypted_secret into site from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'reminder_secret';
  if site is null or secret is null then return; end if;
  perform net.http_post(url := rtrim(site, '/') || '/functions/v1/send-notifications', headers := jsonb_build_object('Content-Type', 'application/json', 'x-reminder-secret', secret), body := '{}'::jsonb, timeout_milliseconds := 60000);
end $$;
revoke all on function private.reset_weekly_xp(), private.call_send_notifications() from public, anon, authenticated;

select cron.schedule('maths-weekly-reset', '0 0 * * 1', 'select private.reset_weekly_xp()');
select cron.schedule('maths-unused-accounts', '30 3 * * *', 'select private.delete_unused_accounts()');
select cron.schedule('maths-hourly-reminders', '0 * * * *', 'select private.call_send_notifications()');

-- ---------- The 90 topics ----------
-- topic, year, then questions in a full Easy, Medium and Hard round.
insert into private.topic_rounds (topic_id, year_group, difficulty, question_count)
select t.id, t.yr, d.name, d.n from (values
  ('y1-count',1,10,10,10), ('y1-add',1,10,10,10), ('y1-take',1,10,10,10), ('y1-groups',1,10,10,10), ('y1-half',1,10,10,10), ('y1-shape',1,10,10,10), ('y1-measure',1,10,10,10), ('y1-time',1,10,10,10), ('y1-money',1,10,10,10), ('y1-position',1,10,10,10),
  ('y2-place',2,10,10,10), ('y2-addsub',2,10,10,10), ('y2-tables',2,10,10,10), ('y2-div',2,10,10,10), ('y2-frac',2,10,10,10), ('y2-time',2,10,10,10), ('y2-money',2,10,10,10), ('y2-shape',2,10,10,10), ('y2-measure',2,10,10,10), ('y2-data',2,10,10,10),
  ('y3-place',3,10,10,10), ('y3-addsub',3,10,10,10), ('y3-tables',3,10,10,10), ('y3-mult',3,10,10,10), ('y3-frac',3,10,10,10), ('y3-perim',3,10,10,10), ('y3-time',3,10,10,10), ('y3-money',3,10,10,10), ('y3-angles',3,10,10,10), ('y3-data',3,10,10,10),
  ('y4-round',4,10,10,10), ('y4-addsub',4,10,10,10), ('y4-tables',4,10,10,10), ('y4-mult',4,10,10,10), ('y4-frac',4,10,10,10), ('y4-dec',4,10,10,10), ('y4-area',4,10,10,10), ('y4-angles',4,10,10,10), ('y4-coords',4,10,10,10), ('y4-sym',4,10,10,10),
  ('y5-place',5,10,10,10), ('y5-written',5,10,10,10), ('y5-special',5,10,10,10), ('y5-muldiv',5,10,10,10), ('y5-frac',5,10,10,10), ('y5-percent',5,10,10,10), ('y5-area',5,10,10,10), ('y5-angles',5,10,10,10), ('y5-moves',5,10,10,10), ('y5-data',5,10,10,10),
  ('y6-place',6,10,10,12), ('y6-order',6,10,12,12), ('y6-long',6,10,12,14), ('y6-frac',6,12,14,15), ('y6-dec',6,12,14,15), ('y6-algebra',6,12,14,16), ('y6-ratio',6,12,14,15), ('y6-area',6,10,12,14), ('y6-circle',6,12,14,15), ('y6-stats',6,12,15,16),
  ('y7-int',7,12,14,15), ('y7-fdp',7,12,14,15), ('y7-algebra',7,15,16,18), ('y7-equations',7,12,14,15), ('y7-seq',7,12,12,15), ('y7-ratio',7,12,15,15), ('y7-angles',7,12,15,15), ('y7-area',7,12,12,14), ('y7-prob',7,12,12,14), ('y7-stats',7,12,15,15),
  ('y8-primes',8,12,14,16), ('y8-indices',8,12,14,16), ('y8-frac',8,14,15,15), ('y8-brackets',8,15,16,20), ('y8-equations',8,12,15,16), ('y8-graphs',8,12,15,15), ('y8-percent',8,12,15,15), ('y8-transform',8,12,15,16), ('y8-solids',8,14,16,16), ('y8-pythag',8,15,16,18),
  ('y9-surds',9,15,15,18), ('y9-quad',9,15,18,20), ('y9-simul',9,15,16,20), ('y9-formulae',9,15,15,18), ('y9-graphs',9,15,15,15), ('y9-percent',9,15,15,16), ('y9-trig',9,15,18,20), ('y9-polygons',9,15,15,18), ('y9-solids',9,15,16,20), ('y9-stats',9,15,18,20)
) as t (id, yr, easy, medium, hard) cross join lateral (values ('easy', t.easy), ('medium', t.medium), ('hard', t.hard)) as d (name, n);
