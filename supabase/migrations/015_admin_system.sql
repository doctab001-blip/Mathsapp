-- The admin console at mathsride.com/admin: who may use it, what they may do, and a record of everything they did.
-- Safe to run more than once. Run it after 014. If you ever run 002 to 014 again, run this file again after them.
--
-- How it stays safe:
--   * The console is a web page, and anyone can read a web page's code. So the page decides nothing. Every read and every change
--     goes through a function here, and each one first asks private.admin_guard() who is calling and what their role allows.
--     Turning an admin off works at once, also for a console that is already open.
--   * The page cannot write to any table. Each change and its line in admin_audit_logs are one transaction: both happen or neither.
--   * Children do not sign in, so a "learner" here is a learner_profiles row, as in 002.
--
-- ==================== The first super admin ====================
-- Nobody can make the first admin from the console. Only the owner of the database can, in Supabase's SQL Editor:
--   1. Make a normal MathsRide account with a strong password, and open the link in the email.
--   2. Open supabase/switches/first-admin.sql, put that email in it, and run it in the SQL Editor.
--   3. Sign in at mathsride.com/admin. Add everyone else there, under Team and settings.
-- ===============================================================

-- ---------- Tables ----------

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('super_admin', 'curriculum_editor', 'moderator', 'support_ops')),
  is_active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists admin_users_created_by on public.admin_users (created_by);

-- Rows can only be added. admin_id and target_id are plain values, not links, because a link would have to change or remove rows
-- when an account is deleted. For the same reason no email or nickname may ever go in here.
create table if not exists public.admin_audit_logs (
  id bigint generated always as identity primary key,
  admin_id uuid,
  action text not null check (char_length(action) between 1 and 60),
  target_table text not null,
  target_id text,
  before_state jsonb,
  after_state jsonb,
  reason text,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_logs_target on public.admin_audit_logs (target_id, id desc);
create index if not exists admin_audit_logs_action on public.admin_audit_logs (action, id desc);

-- An empty count means the topic's own number (private.topic_rounds). 10 is the shortest round the scoring knows, and 20 the longest the questions are tested for.
create table if not exists public.curriculum_overrides (
  id uuid primary key default gen_random_uuid(),
  year_group int not null check (year_group between 1 and 9),
  topic_id text not null check (char_length(topic_id) between 1 and 40),
  is_enabled boolean not null default true,
  easy_count int check (easy_count between 10 and 20),
  medium_count int check (medium_count between 10 and 20),
  hard_count int check (hard_count between 10 and 20),
  notes text check (char_length(notes) <= 1000),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (year_group, topic_id)
);
create index if not exists curriculum_overrides_updated_by on public.curriculum_overrides (updated_by);

-- The reason is picked from a list, so a child cannot type anything about themselves.
create table if not exists public.question_reports (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid references public.learner_profiles (id) on delete set null,
  reported_by uuid default auth.uid() references auth.users (id) on delete set null,
  year_group int not null check (year_group between 1 and 9),
  topic_id text not null check (char_length(topic_id) between 1 and 40),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  -- Topic, level and sub-skill. Questions are made fresh each time, so this groups reports about the same kind of question.
  question_key text not null check (char_length(question_key) between 1 and 200),
  question_snapshot jsonb not null check (jsonb_typeof(question_snapshot) = 'object' and jsonb_typeof(question_snapshot -> 'prompt') = 'string' and octet_length(question_snapshot::text) <= 8000),
  reason text not null check (reason in ('wrong_answer', 'confusing', 'picture', 'spelling', 'other')),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  admin_notes text check (char_length(admin_notes) <= 1000),
  resolved_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists question_reports_status on public.question_reports (status, created_at desc);
create index if not exists question_reports_key on public.question_reports (question_key);
create index if not exists question_reports_learner on public.question_reports (learner_id);
create index if not exists question_reports_reporter on public.question_reports (reported_by, created_at desc);
create index if not exists question_reports_resolver on public.question_reports (resolved_by);

-- A new decision ends the one before it, so a child has at most one that counts now. The old ones stay as history.
create table if not exists public.leaderboard_moderation (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.learner_profiles (id) on delete cascade,
  status text not null check (status in ('flagged', 'hidden', 'banned', 'cleared')),
  exclude_from_leaderboard boolean not null default false,
  reason text not null,
  moderated_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists leaderboard_moderation_learner on public.leaderboard_moderation (learner_id, created_at desc);
create index if not exists leaderboard_moderation_moderator on public.leaderboard_moderation (moderated_by);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  body text not null check (char_length(btrim(body)) between 1 and 300),
  audience text not null default 'all' check (audience in ('all', 'y1_3', 'y4_6', 'y7_9')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists announcements_created_by on public.announcements (created_by);

-- Refuses a value the game could not use, also when it is typed in the SQL Editor.
create or replace function private.good_setting(p_key text, p_value jsonb) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(case p_key
    when 'notifications_enabled' then jsonb_typeof(p_value) = 'boolean'
    when 'leaderboard_enabled' then jsonb_typeof(p_value) = 'boolean'
    when 'streak_freeze_cap' then p_value::text ~ '^[0-5]$'
    when 'xp_multipliers' then jsonb_typeof(p_value) = 'object' and (select count(*) = 3 and bool_and(k in ('easy', 'medium', 'hard') and case when jsonb_typeof(v) = 'number' then v::text::numeric between 0.5 and 3 else false end) from jsonb_each(case when jsonb_typeof(p_value) = 'object' then p_value else '{}' end) e (k, v))
    else false end, false) $$;

create table if not exists public.system_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint good_setting check (private.good_setting(key, value))
);
create index if not exists system_settings_updated_by on public.system_settings (updated_by);
-- These are what the game does today, so running this file changes nothing for children.
insert into public.system_settings (key, value) values
  ('notifications_enabled', 'true'), ('xp_multipliers', '{"easy": 1, "medium": 1, "hard": 1}'), ('streak_freeze_cap', '2'), ('leaderboard_enabled', 'true')
on conflict (key) do nothing;

create table if not exists public.admin_export_jobs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users (id) on delete set null,
  export_type text not null check (export_type in ('analytics', 'moderation', 'audit')),
  filters jsonb not null default '{}',
  status text not null default 'running' check (status in ('running', 'completed', 'failed')),
  row_count int,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists admin_export_jobs_admin on public.admin_export_jobs (admin_id);

-- Everyone's weekly XP just before a manual reset, so a reset made by mistake can be put right.
create table if not exists private.weekly_xp_snapshots (
  run_id uuid not null,
  learner_id uuid not null references public.learner_profiles (id) on delete cascade,
  week_start date not null,
  weekly_xp int not null,
  league_xp int,
  taken_at timestamptz not null default now(),
  primary key (run_id, learner_id)
);
create index if not exists weekly_xp_snapshots_learner on private.weekly_xp_snapshots (learner_id);

-- Mixed into the scrambled internet address, so nobody can work the address out by trying them all.
create table if not exists private.admin_salt (only_row boolean primary key default true check (only_row), salt text not null default gen_random_uuid()::text || gen_random_uuid()::text);
insert into private.admin_salt default values on conflict do nothing;

-- A paused child can still play, but earns no XP, gets no reminders and is not on any board.
alter table public.learner_profiles add column if not exists is_active boolean not null default true;
-- Room for a higher streak_freeze_cap. What a child can really hold is still the setting, which starts at 2.
alter table public.learner_profiles drop constraint if exists learner_profiles_streak_freezes_check, add constraint learner_profiles_streak_freezes_check check (streak_freezes between 0 and 5);
alter table public.rider_profiles drop constraint if exists rider_profiles_streak_freezes_check, add constraint rider_profiles_streak_freezes_check check (streak_freezes between 0 and 5);
alter table public.notification_logs drop constraint if exists notification_logs_type_check;
alter table public.notification_logs add constraint notification_logs_type_check
  check (type in ('routine_nudge', 'streak_save', 'streak_freeze_used', 'leaderboard_rank', 'weekly_parent_digest', 'race_result', 'admin_test'));

-- ---------- Who is an admin ----------

-- True if the person calling is an active admin, and, if roles are given, has one of them.
create or replace function public.is_admin(required_roles text[] default null) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()) and is_active and (required_roles is null or role = any (required_roles))) $$;

-- Every admin function starts with this. The message is the same whoever calls, so it says nothing about who is an admin.
create or replace function private.admin_guard(p_roles text[] default null) returns void language plpgsql stable security definer set search_path = '' as $$
begin if not public.is_admin(p_roles) then raise exception 'not_allowed' using errcode = '42501'; end if; end $$;

create or replace function private.good_reason(p_reason text) returns text language plpgsql immutable set search_path = '' as $$
begin
  if char_length(btrim(coalesce(p_reason, ''))) not between 3 and 500 then raise exception 'reason_needed'; end if;
  return btrim(p_reason);
end $$;

create or replace function private.mask_email(p_email text) returns text language sql immutable set search_path = '' as $$ select left(p_email, 1) || '•••@' || split_part(p_email, '@', 2) $$;
create or replace function private.admin_name(p_id uuid) returns text language sql stable security definer set search_path = '' as $$ select coalesce((select private.mask_email(email) from auth.users where id = p_id), case when p_id is null then 'SQL Editor' else 'Deleted account' end) $$;

-- Adds a line to the record.
create or replace function private.audit(p_action text, p_table text, p_target text, p_before jsonb, p_after jsonb, p_reason text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare h jsonb := nullif(current_setting('request.headers', true), '')::jsonb; ip text := btrim(coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1)));
begin
  insert into public.admin_audit_logs (admin_id, action, target_table, target_id, before_state, after_state, reason, ip_hash)
  values (auth.uid(), p_action, p_table, p_target, p_before, p_after, p_reason, case when ip <> '' then (select encode(sha256(convert_to(salt || ip, 'UTF8')), 'hex') from private.admin_salt) end);
end $$;

-- Nobody changes or removes a line, not even the database's owner by accident.
create or replace function private.audit_is_final() returns trigger language plpgsql set search_path = '' as $$ begin raise exception 'admin_audit_logs cannot be changed'; end $$;
create or replace trigger audit_is_final before update or delete on public.admin_audit_logs for each row execute function private.audit_is_final();
create or replace trigger audit_stays before truncate on public.admin_audit_logs for each statement execute function private.audit_is_final();

-- ---------- Row rules ----------

alter table public.admin_users enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.curriculum_overrides enable row level security;
alter table public.question_reports enable row level security;
alter table public.leaderboard_moderation enable row level security;
alter table public.announcements enable row level security;
alter table public.system_settings enable row level security;
alter table public.admin_export_jobs enable row level security;
alter table private.weekly_xp_snapshots enable row level security;
alter table private.admin_salt enable row level security;

drop policy if exists admins_read on public.admin_users;
create policy admins_read on public.admin_users for select to authenticated using ((select public.is_admin()));
drop policy if exists admins_read on public.admin_audit_logs;
create policy admins_read on public.admin_audit_logs for select to authenticated using ((select public.is_admin()));
drop policy if exists admins_read on public.leaderboard_moderation;
create policy admins_read on public.leaderboard_moderation for select to authenticated using ((select public.is_admin()));
drop policy if exists admins_read on public.system_settings;
create policy admins_read on public.system_settings for select to authenticated using ((select public.is_admin()));
drop policy if exists admins_read on public.admin_export_jobs;
create policy admins_read on public.admin_export_jobs for select to authenticated using ((select public.is_admin(array['super_admin', 'support_ops'])));
drop policy if exists admins_read on public.question_reports;
create policy admins_read on public.question_reports for select to authenticated using ((select public.is_admin()));
drop policy if exists report_for_own_child on public.question_reports;
create policy report_for_own_child on public.question_reports for insert to authenticated
  with check (reported_by = (select auth.uid()) and (learner_id is null or learner_id in (select id from public.learner_profiles where parent_id = (select auth.uid()))));
drop policy if exists everyone_reads on public.curriculum_overrides;
create policy everyone_reads on public.curriculum_overrides for select to anon, authenticated using (true);
drop policy if exists everyone_reads_current on public.announcements;
create policy everyone_reads_current on public.announcements for select to anon, authenticated using (is_active and starts_at <= now() and (ends_at is null or ends_at > now()));

-- Column rules: start from nothing. There is no direct way to change anything here, for admins either: the functions below do it and write the record.
revoke all on public.admin_users, public.admin_audit_logs, public.curriculum_overrides, public.question_reports, public.leaderboard_moderation, public.announcements, public.system_settings, public.admin_export_jobs from public, anon, authenticated, service_role;
revoke all on private.weekly_xp_snapshots, private.admin_salt from public, anon, authenticated;
grant select on public.admin_users, public.admin_audit_logs, public.leaderboard_moderation, public.system_settings, public.admin_export_jobs, public.question_reports to authenticated;
grant insert (learner_id, year_group, topic_id, difficulty, question_key, question_snapshot, reason) on public.question_reports to authenticated;
-- The admins' notes and who wrote them stay out of the game.
grant select (year_group, topic_id, is_enabled, easy_count, medium_count, hard_count) on public.curriculum_overrides to anon, authenticated;
grant select (id, title, body, audience, starts_at, ends_at) on public.announcements to anon, authenticated;
grant select on public.admin_users, public.admin_audit_logs, public.curriculum_overrides, public.question_reports, public.leaderboard_moderation, public.announcements, public.system_settings, public.admin_export_jobs to service_role;

-- Only about a topic that exists, always new and open, and at most 20 a day from one account.
create or replace function private.tidy_report() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.topic_rounds where topic_id = new.topic_id and year_group = new.year_group and difficulty = new.difficulty) then raise exception 'bad_topic'; end if;
  perform pg_advisory_xact_lock(hashtext('maths_reports'), hashtext(new.reported_by::text));
  if (select count(*) from public.question_reports where reported_by = new.reported_by and created_at > now() - interval '1 day') >= 20 then raise exception 'too_many_reports'; end if;
  return new;
end $$;
create or replace trigger tidy_report before insert on public.question_reports for each row execute function private.tidy_report();

-- ---------- What the settings do in the game ----------

create or replace function private.setting(p_key text) returns jsonb language sql stable security definer set search_path = '' as $$ select value from public.system_settings where key = p_key $$;
create or replace function private.freeze_cap() returns int language sql stable security definer set search_path = '' as $$ select coalesce(private.setting('streak_freeze_cap')::text::int, 2) $$;
-- One more Freeze, up to the cap. A child who already has more, from before the cap went down, keeps them.
create or replace function private.add_freeze(p_have int) returns int language sql stable security definer set search_path = '' as $$ select greatest(p_have, least(p_have + 1, private.freeze_cap())) $$;
create or replace function private.xp_multiplier(p_level text) returns numeric language sql stable security definer set search_path = '' as $$ select coalesce((private.setting('xp_multipliers') ->> p_level)::numeric, 1) $$;
-- An older phone app, or a round finished without internet, may still use the topic's own length, so both are right.
-- With a longer round, a few small topics run out of different questions early, so anything up to the full length counts.
create or replace function private.round_length_ok(p_topic text, p_level text, p_total int, p_own int) returns boolean language sql stable security definer set search_path = '' as $$
  select p_total in (10, p_own, p_own + 5) or exists (select 1 from public.curriculum_overrides o cross join lateral (select case p_level when 'easy' then o.easy_count when 'medium' then o.medium_count else o.hard_count end as n) c where o.topic_id = p_topic and p_total between 10 and c.n + 5) $$;
-- Whether an admin keeps this child off every board: paused, or hidden or banned right now.
create or replace function private.off_board(p_learner uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.learner_profiles where id = p_learner and not is_active)
    or exists (select 1 from public.leaderboard_moderation where learner_id = p_learner and exclude_from_leaderboard and (expires_at is null or expires_at > now())) $$;

-- What the game may know about the settings. It needs no sign-in and says nothing about anyone.
create or replace function public.live_settings() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('leaderboard_enabled', coalesce(private.setting('leaderboard_enabled'), 'true'), 'streak_freeze_cap', private.freeze_cap()) $$;

-- The functions of 002 to 010 are long and well tested, so this changes only the few words that must change in each.
-- If a function is not what this file expects, it stops, and nothing at all is changed.
create or replace function private.patch_function(p_function regprocedure, p_old text, p_new text) returns void language plpgsql set search_path = '' as $$
declare def text := pg_get_functiondef(p_function);
begin
  if position(p_new in def) > 0 then return; end if;
  if position(p_old in def) = 0 then raise exception 'Cannot change %: "%" is not there', p_function, p_old; end if;
  execute replace(def, p_old, p_new);
end $$;
do $$
declare
  submit constant regprocedure := 'public.submit_quiz_score(uuid, uuid, text, text, int, int)';
  finish constant regprocedure := 'public.complete_quiz_and_award_rewards(text, int, int, uuid, int, uuid, uuid, text)';
  due constant regprocedure := 'private.claim_due_notifications(timestamptz, int)';
begin
  perform private.patch_function(submit, 'p_total not in (10, info.question_count, info.question_count + 5)', 'not private.round_length_ok(p_topic_id, p_difficulty, p_total, info.question_count)');
  perform private.patch_function(submit, 'streak % 7 = 0 and freezes < 2 then', 'streak % 7 = 0 and freezes < private.freeze_cap() then');
  -- A paused child is treated as one who is resting: the round is saved and gives no XP.
  perform private.patch_function(submit, 'busy := (select', 'busy := not kid.is_active or (select');
  perform private.patch_function(submit, $x$xp := case when busy then 0 else p_correct * case p_difficulty when 'easy' then 10 when 'medium' then 15 else 25 end end;$x$,
    $x$xp := case when busy then 0 else round(p_correct * case p_difficulty when 'easy' then 10 when 'medium' then 15 else 25 end * private.xp_multiplier(p_difficulty))::int end;$x$);
  perform private.patch_function(submit, 'if kid.on_leaderboard and not kid.board_blocked then', 'if kid.on_leaderboard and not kid.board_blocked and not private.off_board(kid.id) then');
  perform private.patch_function(submit, 'where on_leaderboard and not board_blocked and year_group', 'where on_leaderboard and not board_blocked and not private.off_board(id) and year_group');
  perform private.patch_function(finish, 'least(shields + 1, 2)', 'private.add_freeze(shields)');
  perform private.patch_function(finish, 'when streak >= 3 then 1.1 else 1 end)::int end;', 'when streak >= 3 then 1.1 else 1 end * private.xp_multiplier(level))::int end;');
  perform private.patch_function('public.answer_repair_item(uuid, uuid, boolean)', 'least(me.streak_freezes + 1, 2)', 'private.add_freeze(me.streak_freezes)');
  perform private.patch_function('public.complete_quiz_with_puzzles(int, boolean, int, text, int, int, uuid, int, uuid, uuid, text)', 'least(me.streak_freezes + 1, 2)', 'private.add_freeze(me.streak_freezes)');
  perform private.patch_function(due, 'l.on_leaderboard and not l.board_blocked)', 'l.on_leaderboard and not l.board_blocked and not private.off_board(l.id))');
  perform private.patch_function(due, 'and (l.last_active_date is null or l.last_active_date < today)', 'and l.is_active and (l.last_active_date is null or l.last_active_date < today)');
  perform private.patch_function('private.claim_race_news(timestamptz)', $x$n.type = 'race_result'$x$, $x$n.type in ('race_result', 'admin_test')$x$);
  perform private.patch_function('private.rider_is_public(uuid)', '(l.on_leaderboard and not l.board_blocked)', '(l.on_leaderboard and not l.board_blocked and not private.off_board(l.id))');
  perform private.patch_function('private.race_topic(text, int)', $x$where year_group = p_year and difficulty = 'easy' order$x$, $x$where year_group = p_year and difficulty = 'easy' and topic_id not in (select o.topic_id from public.curriculum_overrides o where not o.is_enabled) order$x$);
end $$;
drop function private.patch_function(regprocedure, text, text);

-- The off switch for all reminders. While it is off nothing is claimed, so nothing is marked as sent either.
-- The two emails about the account itself (the record of consent and the warning before deletion) still go out.
create or replace function public.claim_due_notifications(p_now timestamptz default now(), p_limit int default 500) returns table (id uuid, type text, title text, body text, email text, devices jsonb, digest jsonb)
language plpgsql security definer set search_path = '' as $$
begin
  if private.setting('notifications_enabled') = 'false' then return; end if;
  return query select * from private.claim_due_notifications(p_now, p_limit);
  return query select * from private.claim_race_news(p_now);
end $$;

-- The same view as in 002, without children an admin took off the board. It is empty while the leaderboard is off.
create or replace view public.public_leaderboard with (security_barrier = true) as
with board as (
  select p.public_id as learner_id, p.board_name as display_name, p.year_group, p.mascot_id, p.total_xp,
    case when p.week_start = private.week_of(now()) then p.weekly_xp else 0 end as weekly_xp,
    p.total_stars,
    case when p.last_active_date >= (now() at time zone a.timezone)::date - case when p.streak_freezes > 0 then 2 else 1 end then p.current_streak else 0 end as current_streak
  from public.learner_profiles p join public.parent_accounts a on a.id = p.parent_id
  where p.on_leaderboard and not p.board_blocked and p.is_active
    and not exists (select 1 from public.leaderboard_moderation m where m.learner_id = p.id and m.exclude_from_leaderboard and (m.expires_at is null or m.expires_at > now()))
    and not exists (select 1 from public.system_settings s where s.key = 'leaderboard_enabled' and s.value = 'false')
)
select *,
  rank() over (order by weekly_xp desc) as weekly_rank,
  rank() over (partition by year_group order by weekly_xp desc) as weekly_year_rank,
  rank() over (order by total_xp desc) as total_rank,
  rank() over (partition by year_group order by total_xp desc) as total_year_rank
from board;

-- The same for the leagues in 005. A family still sees its own child.
create or replace view public.public_weekly_leaderboard with (security_barrier = true) as
select r.display_handle, r.active_mascot, r.equipped_skin, r.equipped_title, e.year_level, e.league_bucket_id, e.week_start, e.weekly_xp, r.is_bot
from public.weekly_league_entries e
join public.rider_profiles r on r.id = e.rider_id
left join public.learner_profiles l on l.id = r.learner_id
where r.parent_id = (select auth.uid()) or (
  not exists (select 1 from public.system_settings s where s.key = 'leaderboard_enabled' and s.value = 'false')
  and (r.is_bot or r.learner_id is null or (l.on_leaderboard and not l.board_blocked and l.is_active
    and not exists (select 1 from public.leaderboard_moderation m where m.learner_id = l.id and m.exclude_from_leaderboard and (m.expires_at is null or m.expires_at > now())))));

-- ---------- The console: who am I, and the overview ----------

-- Nothing for anyone who is not an active admin, without saying why.
create or replace function public.admin_me() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', a.user_id, 'role', a.role, 'email', u.email) from public.admin_users a join auth.users u on u.id = a.user_id where a.user_id = (select auth.uid()) and a.is_active $$;

create or replace function private.audit_row(l public.admin_audit_logs) returns jsonb language sql stable security definer set search_path = '' as $$
  select to_jsonb(l) - 'ip_hash' || jsonb_build_object('admin', private.admin_name(l.admin_id), 'ip', left(l.ip_hash, 8)) $$;

-- The decision about a child that counts now, or nothing.
create or replace function private.board_status(p_learner uuid) returns public.leaderboard_moderation language sql stable security definer set search_path = '' as $$
  select m from public.leaderboard_moderation m where learner_id = p_learner and status <> 'cleared' and (expires_at is null or expires_at > now()) order by created_at desc limit 1 $$;

create or replace function public.admin_overview() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare midnight timestamptz := date_trunc('day', now(), 'UTC');
begin
  perform private.admin_guard();
  return jsonb_build_object(
    'parents', (select count(*) from public.parent_accounts), 'learners', (select count(*) from public.learner_profiles),
    'active_today', (select count(distinct learner_id) from public.score_events where completed_at >= midnight),
    'rounds_7d', (select count(*) from public.score_events where completed_at > now() - interval '7 days'),
    'open_reports', (select count(*) from public.question_reports where status = 'open'),
    'flagged', (select count(*) from public.learner_profiles p where (private.board_status(p.id)).status = 'flagged'),
    'stages', (with kids as (select s, count(l.id) as learners from generate_series(0, 2) s left join public.learner_profiles l on (l.year_group - 1) / 3 = s group by s),
        played as (select (l.year_group - 1) / 3 as s, count(*) as rounds, count(distinct l.id) as active, round(100.0 * sum(e.correct_count) / sum(e.total_questions)) as accuracy from public.score_events e join public.learner_profiles l on l.id = e.learner_id where e.completed_at > now() - interval '7 days' group by 1)
      select jsonb_agg(jsonb_build_object('stage', k.s, 'learners', k.learners, 'active_7d', coalesce(p.active, 0), 'rounds_7d', coalesce(p.rounds, 0), 'accuracy_7d', p.accuracy) order by k.s) from kids k left join played p using (s)),
    'recent', (select coalesce(jsonb_agg(private.audit_row(l) order by l.id desc), '[]') from (select * from public.admin_audit_logs order by id desc limit 8) l));
end $$;

-- ---------- Families ----------

-- One child as the console lists it. The nickname is the only thing a child's family typed, so moderators do not get it.
create or replace function private.learner_card(p public.learner_profiles) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'nickname', case when public.is_admin(array['super_admin', 'support_ops']) then p.display_name end, 'board_name', p.board_name, 'handle', (select display_handle from public.rider_profiles where id = p.id),
    'year', p.year_group, 'mascot', p.mascot_id, 'is_active', p.is_active, 'on_leaderboard', p.on_leaderboard, 'board_blocked', p.board_blocked, 'total_xp', p.total_xp,
    'weekly_xp', case when p.week_start = private.week_of(now()) then p.weekly_xp else 0 end, 'stars', p.total_stars, 'streak', p.current_streak, 'longest_streak', p.longest_streak, 'freezes', p.streak_freezes,
    'last_active', p.last_active_date, 'created_at', p.created_at, 'status', (private.board_status(p.id)).status, 'status_until', (private.board_status(p.id)).expires_at) $$;

-- Emails are always masked here. A super admin can search by part of an email. Support must know the whole address, so nobody can guess one letter by letter.
create or replace function public.admin_search_users(p_query text default '', p_offset int default 0) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare q text := lower(btrim(coalesce(p_query, ''))); super boolean; names boolean; page constant int := 20;
begin
  perform private.admin_guard(array['super_admin', 'support_ops', 'moderator']);
  super := public.is_admin(array['super_admin']); names := public.is_admin(array['super_admin', 'support_ops']);
  return (with found as (
      select a.id, a.email, a.created_at, a.last_seen_at from public.parent_accounts a where q = '' or a.id::text = q or (names and lower(a.email) = q) or (super and position(q in lower(a.email)) > 0)
        or exists (select 1 from public.learner_profiles l left join public.rider_profiles r on r.id = l.id where l.parent_id = a.id
          and (l.id::text = q or position(q in lower(l.board_name)) > 0 or position(q in lower(r.display_handle)) > 0 or (names and position(q in lower(l.display_name)) > 0)))),
    shown as (select * from found order by created_at desc, id limit page offset greatest(p_offset, 0))
    select jsonb_build_object('total', (select count(*) from found), 'page', page, 'rows', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'email', private.mask_email(s.email), 'created_at', s.created_at, 'last_seen_at', s.last_seen_at,
      'learners', (select coalesce(jsonb_agg(private.learner_card(l) order by l.created_at), '[]') from public.learner_profiles l where l.parent_id = s.id)) order by s.created_at desc, s.id), '[]') from shown s)));
end $$;

-- The whole address, for answering a parent. Each look is in the record.
create or replace function public.admin_reveal_email(p_parent_id uuid, p_reason text) returns text language plpgsql volatile security definer set search_path = '' as $$
declare found_email text; why text;
begin
  perform private.admin_guard(array['super_admin', 'support_ops']);
  why := private.good_reason(p_reason);
  select email into found_email from public.parent_accounts where id = p_parent_id;
  if not found then raise exception 'not_found'; end if;
  perform private.audit('email_revealed', 'parent_accounts', p_parent_id::text, null, null, why);
  return found_email;
end $$;

create or replace function public.admin_learner(p_learner_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare kid public.learner_profiles;
begin
  perform private.admin_guard(array['super_admin', 'support_ops', 'moderator']);
  select * into kid from public.learner_profiles where id = p_learner_id;
  if not found then raise exception 'not_found'; end if;
  return private.learner_card(kid) || jsonb_build_object('parent_id', kid.parent_id, 'freeze_cap', private.freeze_cap(),
    'siblings', (select coalesce(jsonb_agg(private.learner_card(l) order by l.created_at), '[]') from public.learner_profiles l where l.parent_id = kid.parent_id and l.id <> kid.id),
    'rounds', (select coalesce(jsonb_agg(to_jsonb(e) - 'learner_id' order by e.completed_at desc), '[]') from (select * from public.score_events where learner_id = kid.id order by completed_at desc limit 20) e),
    'moderation', (select coalesce(jsonb_agg(to_jsonb(m) - 'moderated_by' || jsonb_build_object('admin', private.admin_name(m.moderated_by)) order by m.created_at desc), '[]') from public.leaderboard_moderation m where m.learner_id = kid.id),
    'history', (select coalesce(jsonb_agg(private.audit_row(l) order by l.id desc), '[]') from (select * from public.admin_audit_logs where target_id = kid.id::text order by id desc limit 10) l));
end $$;

-- Finds a child and keeps other changes to them waiting. The rider first, in the same order as when a round is saved.
create or replace function private.lock_learner(p_learner uuid) returns public.learner_profiles language plpgsql volatile security definer set search_path = '' as $$
declare kid public.learner_profiles;
begin
  perform 1 from public.rider_profiles where id = p_learner for update;
  select * into kid from public.learner_profiles where id = p_learner for update;
  if not found then raise exception 'not_found'; end if;
  return kid;
end $$;

create or replace function public.admin_set_learner_active(p_learner_id uuid, p_active boolean, p_reason text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare kid public.learner_profiles; why text;
begin
  perform private.admin_guard(array['super_admin', 'support_ops']);
  why := private.good_reason(p_reason); kid := private.lock_learner(p_learner_id);
  if p_active is null then raise exception 'bad_value'; end if;
  update public.learner_profiles set is_active = p_active where id = kid.id;
  perform private.audit(case when p_active then 'learner_resumed' else 'learner_paused' end, 'learner_profiles', kid.id::text, jsonb_build_object('is_active', kid.is_active), jsonb_build_object('is_active', p_active), why);
end $$;

create or replace function public.admin_set_streak_freezes(p_learner_id uuid, p_freezes int, p_reason text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare kid public.learner_profiles; why text;
begin
  perform private.admin_guard(array['super_admin', 'support_ops']);
  why := private.good_reason(p_reason); kid := private.lock_learner(p_learner_id);
  if p_freezes is null or p_freezes < 0 or p_freezes > private.freeze_cap() then raise exception 'bad_value'; end if;
  update public.learner_profiles set streak_freezes = p_freezes where id = kid.id;
  update public.rider_profiles set streak_freezes = p_freezes where id = kid.id;
  perform private.audit('freezes_set', 'learner_profiles', kid.id::text, jsonb_build_object('streak_freezes', kid.streak_freezes), jsonb_build_object('streak_freezes', p_freezes), why);
end $$;

-- ---------- Leaderboard ----------

-- Everyone on the board, and everyone taken off it. perfect_7d and rounds_7d help to spot made-up scores.
create or replace function public.admin_leaderboard(p_year int default null, p_period text default 'week', p_status text default 'all') returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admin_guard(array['super_admin', 'moderator', 'support_ops']);
  return (select coalesce(jsonb_agg(card order by xp desc, id), '[]') from (
    select l.id, x.xp, private.learner_card(l) || jsonb_build_object('xp', x.xp, 'rounds_7d', e.rounds, 'perfect_7d', e.perfect) as card
    from public.learner_profiles l
    cross join lateral (select case when p_period = 'all' then l.total_xp when l.week_start = private.week_of(now()) then l.weekly_xp else 0 end as xp) x
    cross join lateral (select (private.board_status(l.id)).status as s) m
    cross join lateral (select count(*) as rounds, count(*) filter (where correct_count = total_questions) as perfect from public.score_events where learner_id = l.id and completed_at > now() - interval '7 days') e
    where (p_year is null or l.year_group = p_year) and (l.on_leaderboard or m.s is not null or l.board_blocked)
      and case coalesce(p_status, 'all') when 'all' then true when 'clear' then m.s is null and not l.board_blocked else m.s = p_status end
    order by x.xp desc, l.id limit 100) t);
end $$;

create or replace function public.admin_moderate_learner(p_learner_id uuid, p_status text, p_reason text, p_expires_at timestamptz default null) returns void language plpgsql volatile security definer set search_path = '' as $$
declare kid public.learner_profiles; was public.leaderboard_moderation; why text; off boolean := p_status in ('hidden', 'banned');
begin
  perform private.admin_guard(array['super_admin', 'moderator']);
  why := private.good_reason(p_reason); kid := private.lock_learner(p_learner_id);
  if p_status is null or p_status not in ('flagged', 'hidden', 'banned', 'cleared') or p_expires_at <= now() then raise exception 'bad_value'; end if;
  was := private.board_status(kid.id);
  update public.leaderboard_moderation set expires_at = now() where learner_id = kid.id and (expires_at is null or expires_at > now());
  insert into public.leaderboard_moderation (learner_id, status, exclude_from_leaderboard, reason, moderated_by, expires_at) values (kid.id, p_status, off, why, auth.uid(), case when p_status <> 'cleared' then p_expires_at end);
  -- board_blocked is the older way to take a child off (docs/accounts-setup.md). Clearing undoes that too.
  if p_status = 'cleared' and kid.board_blocked then update public.learner_profiles set board_blocked = false where id = kid.id; end if;
  perform private.audit('board_' || p_status, 'leaderboard_moderation', kid.id::text, jsonb_build_object('status', coalesce(was.status, 'clear'), 'excluded', coalesce(was.exclude_from_leaderboard, false) or kid.board_blocked),
    jsonb_build_object('status', p_status, 'excluded', off, 'expires_at', p_expires_at), why);
end $$;

-- New made-up names for the board and the leagues. The nickname is seen only by the family. It can be replaced too, and the record says only that it was.
create or replace function public.admin_reset_display_name(p_learner_id uuid, p_reason text, p_nickname_too boolean default false) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare kid public.learner_profiles; rider public.rider_profiles; why text; board text; handle text;
begin
  perform private.admin_guard(array['super_admin', 'moderator']);
  why := private.good_reason(p_reason); kid := private.lock_learner(p_learner_id);
  select * into rider from public.rider_profiles where id = kid.id;
  board := private.new_board_name(); handle := private.new_rider_handle(rider.active_mascot);
  update public.learner_profiles set board_name = board, display_name = case when p_nickname_too then 'Rider' else display_name end where id = kid.id;
  update public.rider_profiles set display_handle = handle where id = kid.id;
  perform private.audit('name_reset', 'learner_profiles', kid.id::text, jsonb_build_object('board_name', kid.board_name, 'handle', rider.display_handle), jsonb_build_object('board_name', board, 'handle', handle, 'nickname_replaced', coalesce(p_nickname_too, false)), why);
  return jsonb_build_object('board_name', board, 'handle', handle);
end $$;

-- Adds or takes away XP, in the totals and in this week's league. score_events holds only rounds that were really played,
-- so the change is written in the record and not as a made-up round.
create or replace function public.admin_adjust_learner_xp(p_learner_id uuid, p_xp_delta int, p_reason text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare kid public.learner_profiles; why text; week date := private.week_of(now()); week_xp int; now_total int; now_week int; league int;
begin
  perform private.admin_guard(array['super_admin', 'moderator']);
  why := private.good_reason(p_reason); kid := private.lock_learner(p_learner_id);
  if p_xp_delta is null or p_xp_delta = 0 or p_xp_delta not between -100000 and 100000 then raise exception 'bad_value'; end if;
  week_xp := case when kid.week_start = week then kid.weekly_xp else 0 end;
  update public.learner_profiles set total_xp = greatest(total_xp + p_xp_delta, 0), weekly_xp = greatest(week_xp + p_xp_delta, 0), week_start = week where id = kid.id returning total_xp, weekly_xp into now_total, now_week;
  update public.weekly_league_entries set weekly_xp = greatest(weekly_xp + p_xp_delta, 0) where rider_id = kid.id and week_start = week returning weekly_xp into league;
  perform private.audit('xp_adjusted', 'learner_profiles', kid.id::text, jsonb_build_object('total_xp', kid.total_xp, 'weekly_xp', week_xp), jsonb_build_object('total_xp', now_total, 'weekly_xp', now_week, 'league_xp', league, 'delta', p_xp_delta), why);
  return jsonb_build_object('total_xp', now_total, 'weekly_xp', now_week);
end $$;

-- Sets everyone's XP for this week back to 0, on the board and in the leagues. All-time XP, stars and streaks stay.
-- The usual reset still happens by itself every Monday (002).
create or replace function public.admin_trigger_weekly_reset(p_reason text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare why text; run uuid := gen_random_uuid(); week date := private.week_of(now()); n int; xp bigint; done jsonb;
begin
  perform private.admin_guard(array['super_admin']);
  why := private.good_reason(p_reason);
  perform pg_advisory_xact_lock(hashtext('maths_manual_reset'));
  insert into private.weekly_xp_snapshots (run_id, learner_id, week_start, weekly_xp, league_xp)
  select run, l.id, week, case when l.week_start = week then l.weekly_xp else 0 end, e.weekly_xp from public.learner_profiles l left join public.weekly_league_entries e on e.rider_id = l.id and e.week_start = week
  where (l.week_start = week and l.weekly_xp > 0) or e.weekly_xp > 0;
  select count(*), coalesce(sum(weekly_xp), 0) into n, xp from private.weekly_xp_snapshots where run_id = run;
  update public.weekly_league_entries set weekly_xp = 0 where week_start = week and weekly_xp > 0;
  update public.learner_profiles set weekly_xp = 0, week_start = week where weekly_xp > 0 or week_start < week;
  done := jsonb_build_object('run_id', run, 'learners_reset', n);
  perform private.audit('weekly_reset', 'learner_profiles', run::text, jsonb_build_object('week_start', week, 'learners', n, 'weekly_xp', xp), done, why);
  return done;
end $$;

-- ---------- Topics and reported questions ----------

create or replace function public.admin_curriculum(p_year int) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admin_guard();
  return (select coalesce(jsonb_agg(jsonb_build_object('topic_id', t.topic_id, 'own', t.own, 'is_enabled', coalesce(o.is_enabled, true), 'easy_count', o.easy_count, 'medium_count', o.medium_count, 'hard_count', o.hard_count, 'notes', o.notes, 'updated_at', o.updated_at,
      'updated_by', case when o.id is not null then private.admin_name(o.updated_by) end, 'open_reports', (select count(*) from public.question_reports r where r.topic_id = t.topic_id and r.status in ('open', 'reviewing')))), '[]')
    from (select topic_id, jsonb_object_agg(difficulty, question_count) as own from private.topic_rounds where year_group = p_year group by topic_id) t left join public.curriculum_overrides o on o.topic_id = t.topic_id and o.year_group = p_year);
end $$;

create or replace function public.admin_save_topic(p_year int, p_topic_id text, p_enabled boolean, p_easy int, p_medium int, p_hard int, p_notes text, p_reason text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare was public.curriculum_overrides; made public.curriculum_overrides; why text;
begin
  perform private.admin_guard(array['super_admin', 'curriculum_editor']);
  why := private.good_reason(p_reason);
  if p_enabled is null or not exists (select 1 from private.topic_rounds where topic_id = p_topic_id and year_group = p_year and year_group > 0) then raise exception 'bad_topic'; end if;
  perform pg_advisory_xact_lock(hashtext('maths_topics'), p_year);
  if not p_enabled and (select count(distinct topic_id) from private.topic_rounds where year_group = p_year) - (select count(*) from public.curriculum_overrides where year_group = p_year and not is_enabled and topic_id <> p_topic_id) <= 1 then raise exception 'last_topic'; end if;
  select * into was from public.curriculum_overrides where year_group = p_year and topic_id = p_topic_id;
  insert into public.curriculum_overrides (year_group, topic_id, is_enabled, easy_count, medium_count, hard_count, notes, updated_by) values (p_year, p_topic_id, p_enabled, p_easy, p_medium, p_hard, nullif(btrim(p_notes), ''), auth.uid())
  on conflict (year_group, topic_id) do update set is_enabled = excluded.is_enabled, easy_count = excluded.easy_count, medium_count = excluded.medium_count, hard_count = excluded.hard_count, notes = excluded.notes, updated_by = excluded.updated_by, updated_at = now()
  returning * into made;
  perform private.audit('topic_changed', 'curriculum_overrides', p_topic_id, case when was.id is not null then to_jsonb(was) - array['id', 'updated_by', 'updated_at'] end, to_jsonb(made) - array['id', 'updated_by', 'updated_at'], why);
end $$;

create or replace function public.admin_reports(p_status text default 'open', p_offset int default 0) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admin_guard(array['super_admin', 'curriculum_editor', 'support_ops']);
  return jsonb_build_object('total', (select count(*) from public.question_reports where p_status = 'all' or status = p_status), 'page', 20, 'rows', (select coalesce(jsonb_agg(row order by at desc), '[]') from (
    select r.created_at as at, to_jsonb(r) - array['learner_id', 'reported_by', 'resolved_by'] || jsonb_build_object('admin', case when r.resolved_at is not null then private.admin_name(r.resolved_by) end, 'same_kind', (select count(*) from public.question_reports x where x.question_key = r.question_key)) as row
    from public.question_reports r where p_status = 'all' or r.status = p_status order by r.created_at desc limit 20 offset greatest(p_offset, 0)) t));
end $$;

create or replace function public.admin_update_report(p_report_id uuid, p_status text, p_notes text default null) returns void language plpgsql volatile security definer set search_path = '' as $$
declare was public.question_reports; note text := nullif(btrim(p_notes), ''); closed boolean := p_status in ('resolved', 'dismissed');
begin
  perform private.admin_guard(array['super_admin', 'curriculum_editor', 'support_ops']);
  select * into was from public.question_reports where id = p_report_id for update;
  if not found then raise exception 'not_found'; end if;
  if p_status is null then raise exception 'bad_value'; end if;
  update public.question_reports set status = p_status, admin_notes = note, resolved_by = case when closed then auth.uid() end, resolved_at = case when closed then now() end where id = was.id;
  perform private.audit('report_' || p_status, 'question_reports', was.id::text, jsonb_build_object('status', was.status, 'admin_notes', was.admin_notes), jsonb_build_object('status', p_status, 'admin_notes', note), note);
end $$;

-- ---------- Announcements and notifications ----------

create or replace function public.admin_announcements() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admin_guard();
  return (select coalesce(jsonb_agg(to_jsonb(a) - 'created_by' || jsonb_build_object('admin', private.admin_name(a.created_by), 'showing', a.is_active and a.starts_at <= now() and (a.ends_at is null or a.ends_at > now())) order by a.created_at desc), '[]') from (select * from public.announcements order by created_at desc limit 100) a);
end $$;

create or replace function public.admin_save_announcement(p_id uuid, p_title text, p_body text, p_audience text, p_starts_at timestamptz, p_ends_at timestamptz, p_active boolean) returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare was public.announcements; made public.announcements;
begin
  perform private.admin_guard(array['super_admin', 'curriculum_editor']);
  if p_id is null then
    insert into public.announcements (title, body, audience, starts_at, ends_at, is_active, created_by) values (btrim(p_title), btrim(p_body), p_audience, coalesce(p_starts_at, now()), p_ends_at, coalesce(p_active, true), auth.uid()) returning * into made;
  else
    select * into was from public.announcements where id = p_id for update;
    if not found then raise exception 'not_found'; end if;
    update public.announcements set title = btrim(p_title), body = btrim(p_body), audience = p_audience, starts_at = coalesce(p_starts_at, starts_at), ends_at = p_ends_at, is_active = coalesce(p_active, is_active) where id = p_id returning * into made;
  end if;
  perform private.audit(case when p_id is null then 'announcement_created' else 'announcement_changed' end, 'announcements', made.id::text, case when p_id is not null then to_jsonb(was) - array['created_by', 'created_at'] end, to_jsonb(made) - array['created_by', 'created_at'], null);
  return made.id;
end $$;

create or replace function public.admin_delete_announcement(p_id uuid, p_reason text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare was public.announcements; why text;
begin
  perform private.admin_guard(array['super_admin', 'curriculum_editor']);
  why := private.good_reason(p_reason);
  delete from public.announcements where id = p_id returning * into was;
  if was.id is null then raise exception 'not_found'; end if;
  perform private.audit('announcement_deleted', 'announcements', p_id::text, to_jsonb(was) - array['created_by', 'created_at'], null, why);
end $$;

-- How messages went. Reminders and the weekly email go to a device or by email. One of those that is marked in_app reached neither.
-- The words of a message hold a child's nickname, so they are left out.
create or replace function public.admin_notifications(p_days int default 7) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare since timestamptz := now() - make_interval(days => least(greatest(coalesce(p_days, 7), 1), 90)); outside constant text[] := array['routine_nudge', 'streak_save', 'weekly_parent_digest'];
begin
  perform private.admin_guard(array['super_admin', 'support_ops']);
  return jsonb_build_object('enabled', coalesce(private.setting('notifications_enabled'), 'true'), 'devices', (select count(*) from public.push_subscriptions),
    'types', (select coalesce(jsonb_agg(to_jsonb(t) order by t.type), '[]') from (select type, count(*) as total, count(*) filter (where channel = 'web_push') as push, count(*) filter (where channel = 'email') as email, count(*) filter (where channel = 'in_app') as in_app,
        count(*) filter (where opened_at is not null) as opened, case when type = any (outside) then count(*) filter (where channel = 'in_app') end as failed from public.notification_logs where sent_at > since group by type) t),
    'recent', (select coalesce(jsonb_agg(to_jsonb(r) order by r.sent_at desc), '[]') from (select n.id, n.type, n.channel, n.sent_at, n.opened_at, private.mask_email(a.email) as parent, n.type = any (outside) and n.channel = 'in_app' as failed from public.notification_logs n join public.parent_accounts a on a.id = n.parent_id order by n.sent_at desc limit 50) r));
end $$;

-- A test message for one account. It shows under the bell at once, and goes to that parent's devices in a moment, but never in their quiet time.
create or replace function public.admin_send_test_notification(p_target text, p_reason text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare who public.parent_accounts; why text; note uuid; devices int;
begin
  perform private.admin_guard(array['super_admin', 'support_ops']);
  why := private.good_reason(p_reason);
  select * into who from public.parent_accounts where lower(email) = lower(btrim(p_target)) or id::text = lower(btrim(p_target));
  if not found then raise exception 'not_found'; end if;
  note := private.add_notice(who.id, null, 'admin_test', 'in_app', 'A test message from MathsRide', 'We are checking that messages arrive. You don’t need to do anything.', (now() at time zone who.timezone)::date);
  if note is null then raise exception 'already_today'; end if;
  select count(*) into devices from public.push_subscriptions where parent_id = who.id;
  perform private.audit('test_notification', 'notification_logs', note::text, null, jsonb_build_object('parent_id', who.id, 'devices', devices), why);
  if private.setting('notifications_enabled') = 'false' then devices := 0; elsif devices > 0 then perform private.call_send_notifications(); end if;
  return jsonb_build_object('devices', devices);
end $$;

-- ---------- The record and exports ----------

create or replace function public.admin_audit(p_action text default null, p_admin_id uuid default null, p_target text default null, p_from date default null, p_to date default null, p_before_id bigint default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admin_guard();
  return jsonb_build_object('actions', (select coalesce(jsonb_agg(distinct action), '[]') from public.admin_audit_logs),
    'admins', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', private.admin_name(id))), '[]') from (select distinct admin_id as id from public.admin_audit_logs where admin_id is not null) a),
    'rows', (select coalesce(jsonb_agg(private.audit_row(l) order by l.id desc), '[]') from (select * from public.admin_audit_logs where (p_action is null or action = p_action) and (p_admin_id is null or admin_id = p_admin_id) and (nullif(btrim(p_target), '') is null or target_id = btrim(p_target))
      and (p_from is null or created_at >= p_from::timestamp at time zone 'UTC') and (p_to is null or created_at < (p_to + 1)::timestamp at time zone 'UTC') and (p_before_id is null or id < p_before_id) order by id desc limit 50) l));
end $$;

-- The rows of one export, at most 10,000. The page turns them into a CSV file. No export has an email or a nickname.
create or replace function public.admin_export(p_type text, p_from date, p_to date) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare job uuid; rows jsonb; a timestamptz := p_from::timestamp at time zone 'UTC'; b timestamptz := (p_to + 1)::timestamp at time zone 'UTC'; most constant int := 10000;
begin
  perform private.admin_guard(array['super_admin', 'support_ops']);
  if p_type is null or p_type not in ('analytics', 'moderation', 'audit') or a is null or b is null or b <= a then raise exception 'bad_value'; end if;
  insert into public.admin_export_jobs (admin_id, export_type, filters) values (auth.uid(), p_type, jsonb_build_object('from', p_from, 'to', p_to)) returning id into job;
  if p_type = 'analytics' then
    -- Totals only. Below 5 children it does not say how many, so a row never points at one child.
    select jsonb_agg(to_jsonb(t) order by t.day, t.topic_id, t.difficulty) into rows from (select (completed_at at time zone 'UTC')::date as day, year_group, topic_id, difficulty, case when count(distinct learner_id) < 5 then 'under 5' else count(distinct learner_id)::text end as children,
      count(*) as rounds, sum(total_questions) as questions, sum(correct_count) as right_first_time, round(100.0 * sum(correct_count) / sum(total_questions)) as percent_right from public.score_events where completed_at >= a and completed_at < b group by 1, 2, 3, 4 order by 1, 3, 4 limit most) t;
  elsif p_type = 'moderation' then
    select jsonb_agg(to_jsonb(t) order by t.created_at desc) into rows from (select m.created_at, m.learner_id, l.year_group, m.status, m.exclude_from_leaderboard, m.expires_at, m.reason, private.admin_name(m.moderated_by) as admin from public.leaderboard_moderation m join public.learner_profiles l on l.id = m.learner_id where m.created_at >= a and m.created_at < b order by m.created_at desc limit most) t;
  else
    select jsonb_agg(to_jsonb(t) order by t.id desc) into rows from (select id, created_at, private.admin_name(admin_id) as admin, action, target_table, target_id, before_state, after_state, reason from public.admin_audit_logs where created_at >= a and created_at < b order by id desc limit most) t;
  end if;
  rows := coalesce(rows, '[]');
  update public.admin_export_jobs set status = 'completed', row_count = jsonb_array_length(rows), completed_at = now() where id = job;
  perform private.audit('exported', 'admin_export_jobs', job::text, null, jsonb_build_object('type', p_type, 'from', p_from, 'to', p_to, 'rows', jsonb_array_length(rows)), null);
  return jsonb_build_object('job_id', job, 'rows', rows);
end $$;

create or replace function public.admin_exports() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admin_guard(array['super_admin', 'support_ops']);
  return (select coalesce(jsonb_agg(to_jsonb(j) - 'admin_id' || jsonb_build_object('admin', private.admin_name(j.admin_id)) order by j.created_at desc), '[]') from (select * from public.admin_export_jobs order by created_at desc limit 20) j);
end $$;

-- ---------- The team and the settings ----------

create or replace function public.admin_team() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admin_guard(array['super_admin']);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', a.user_id, 'email', u.email, 'role', a.role, 'is_active', a.is_active, 'created_at', a.created_at, 'added_by', private.admin_name(a.created_by), 'last_sign_in', u.last_sign_in_at, 'me', a.user_id = auth.uid()) order by a.created_at), '[]') from public.admin_users a join auth.users u on u.id = a.user_id);
end $$;

-- Adds someone, or changes their role, or turns them off or on. They need a MathsRide account first, with their email confirmed.
create or replace function public.admin_save_member(p_email text, p_role text, p_active boolean, p_reason text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare who uuid; was public.admin_users; why text;
begin
  perform private.admin_guard(array['super_admin']);
  why := private.good_reason(p_reason);
  if p_role is null or p_role not in ('super_admin', 'curriculum_editor', 'moderator', 'support_ops') or p_active is null then raise exception 'bad_value'; end if;
  select id into who from auth.users where lower(email) = lower(btrim(p_email)) and email_confirmed_at is not null;
  if not found then raise exception 'no_account'; end if;
  -- One at a time, so two super admins cannot remove each other in the same moment. The check comes again after the wait.
  perform pg_advisory_xact_lock(hashtext('maths_admin_team'));
  if not exists (select 1 from public.admin_users where user_id = auth.uid() and role = 'super_admin' and is_active) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into was from public.admin_users where user_id = who;
  if was.role = 'super_admin' and was.is_active and (p_role <> 'super_admin' or not p_active) and not exists (select 1 from public.admin_users where user_id <> who and role = 'super_admin' and is_active) then raise exception 'last_super_admin'; end if;
  insert into public.admin_users (user_id, role, is_active, created_by) values (who, p_role, p_active, auth.uid()) on conflict (user_id) do update set role = excluded.role, is_active = excluded.is_active, updated_at = now();
  perform private.audit(case when was.user_id is null then 'admin_added' when was.is_active and not p_active then 'admin_turned_off' when p_active and not was.is_active then 'admin_turned_on' else 'admin_role_changed' end, 'admin_users', who::text,
    case when was.user_id is not null then jsonb_build_object('role', was.role, 'is_active', was.is_active) end, jsonb_build_object('role', p_role, 'is_active', p_active), why);
end $$;

create or replace function public.admin_settings() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admin_guard();
  return (select jsonb_object_agg(key, jsonb_build_object('value', value, 'updated_at', updated_at, 'admin', case when updated_by is not null then private.admin_name(updated_by) end)) from public.system_settings);
end $$;

create or replace function public.admin_save_setting(p_key text, p_value jsonb, p_reason text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare was jsonb; why text;
begin
  perform private.admin_guard(array['super_admin']);
  why := private.good_reason(p_reason);
  if not private.good_setting(p_key, p_value) then raise exception 'bad_value'; end if;
  select value into was from public.system_settings where key = p_key for update;
  insert into public.system_settings (key, value, updated_by) values (p_key, p_value, auth.uid()) on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now();
  perform private.audit('setting_changed', 'system_settings', p_key, was, p_value, why);
end $$;

-- ---------- Who can call what ----------

-- Everything new here is closed, and then only what the page and the game need is opened. The functions of 002 to 014 keep their own rules.
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and (p.proname like 'admin\_%' or p.proname in ('is_admin', 'live_settings')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'private'::regnamespace and p.proname in ('good_setting', 'admin_guard', 'good_reason', 'mask_email', 'admin_name', 'audit', 'audit_is_final', 'tidy_report', 'setting', 'freeze_cap', 'add_freeze', 'xp_multiplier', 'round_length_ok', 'off_board', 'audit_row', 'board_status', 'learner_card', 'lock_learner') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.live_settings() to anon;
