-- Rider profiles, weekly leagues, races, rewards, team goals and parents' own rewards.
--
-- Safe to run more than once. It adds new tables beside the ones the app already uses and changes none of them.
--
-- How it fits the accounts in 002:
--   * Children do not sign in. The parent does, and each child is a row in learner_profiles. So a real rider has the
--     same id as the child's learner_profiles row (learner_id), not the id of a sign-in. Bots have neither.
--   * learner_profiles stays in charge of the streak and Freezes, because the apps already out there use them.
--     The new function calls submit_quiz_score() first, then copies the streak, so a child sees one streak only.
--   * Only children whose grown-up turned on the leaderboard are shown to strangers or matched with them.
--   * Browsers can read their own family's rows. Stars, trophies, XP, shields and rewards change only in functions here.

create extension if not exists pg_cron;

-- ---------- Tables ----------

create table if not exists public.rider_profiles (
  id uuid primary key default gen_random_uuid(),
  -- Set for every real child, and always equal to id. Deleting the child or the account deletes the rider.
  learner_id uuid unique references public.learner_profiles (id) on delete cascade check (learner_id = id),
  -- The sign-in that owns this rider. Bots use the all-zero id, which nobody can sign in as.
  parent_id uuid not null,
  -- Made by the database, so it can never be a real name.
  display_handle text not null unique check (display_handle ~ '^[A-Za-z0-9_]{3,24}$'),
  year_level int not null check (year_level between 1 and 9),
  active_mascot text not null check (active_mascot in ('hop_frog', 'felix_fox', 'ollie_owl')),
  equipped_skin text not null default 'default',
  equipped_title text not null default 'Rookie Rider',
  equipped_track text not null default 'default',
  equipped_confetti text not null default 'default',
  total_stars int not null default 0 check (total_stars >= 0),
  total_trophies int not null default 0 check (total_trophies >= 0),
  current_streak int not null default 0 check (current_streak >= 0),
  streak_freezes int not null default 0 check (streak_freezes between 0 and 2),
  last_freeze_used_at date,
  daily_easy_xp int not null default 0 check (daily_easy_xp between 0 and 150),
  last_xp_date date,
  is_bot boolean not null default false,
  bot_difficulty_rating numeric not null default 0.75 check (bot_difficulty_rating between 0 and 1),
  notifications_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  check (not is_bot or learner_id is null)
);
create index if not exists rider_profiles_parent on public.rider_profiles (parent_id);
create index if not exists rider_profiles_bots on public.rider_profiles (year_level) where is_bot;

create table if not exists public.weekly_league_entries (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references public.rider_profiles (id) on delete cascade,
  year_level int not null check (year_level between 1 and 9),
  -- A child who is not on the leaderboard gets a bucket of their own, with the same id as the rider.
  league_bucket_id uuid not null,
  week_start date not null check (extract(isodow from week_start) = 1),
  weekly_xp int not null default 0 check (weekly_xp >= 0),
  unique (rider_id, week_start)
);
create index if not exists weekly_league_bucket on public.weekly_league_entries (week_start, league_bucket_id, weekly_xp desc);
create index if not exists weekly_league_year on public.weekly_league_entries (year_level, week_start);

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  room_code text unique check (room_code ~ '^[A-Z0-9]{6}$'),
  challenger_id uuid not null references public.rider_profiles (id) on delete cascade,
  opponent_id uuid references public.rider_profiles (id) on delete cascade,
  year_level int not null check (year_level between 1 and 9),
  topic_slug text not null,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  -- Both riders get the same questions from the same seed. Every race has 10.
  question_seed int not null default floor(random() * 2147483647)::int,
  challenger_score int check (challenger_score between 0 and 10),
  challenger_time_sec int check (challenger_time_sec > 0),
  opponent_score int check (opponent_score between 0 and 10),
  opponent_time_sec int check (opponent_time_sec > 0),
  winner_id uuid references public.rider_profiles (id) on delete set null,
  -- open: no second rider yet. pending_opponent: two riders, and a score is still missing.
  status text not null default 'open' check (status in ('open', 'pending_opponent', 'completed', 'expired')),
  expires_at timestamptz not null default now() + interval '24 hours',
  created_at timestamptz not null default now(),
  check (opponent_id <> challenger_id)
);
create index if not exists challenges_challenger on public.challenges (challenger_id, created_at desc);
create index if not exists challenges_opponent on public.challenges (opponent_id, created_at desc);
create index if not exists challenges_winner on public.challenges (winner_id);
create index if not exists challenges_open on public.challenges (year_level, created_at) where status = 'open' and room_code is null;

create table if not exists public.challenge_reactions (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  sender_id uuid not null references public.rider_profiles (id) on delete cascade,
  reaction_slug text not null check (reaction_slug in ('good_race', 'rematch', 'whoa_fast', 'high_five')),
  created_at timestamptz not null default now(),
  unique (challenge_id, sender_id)
);
create index if not exists challenge_reactions_sender on public.challenge_reactions (sender_id);

create table if not exists public.reward_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null check (category in ('accessory', 'track_theme', 'title', 'confetti', 'mascot_skin')),
  unlock_type text not null check (unlock_type in ('stars', 'streak', 'challenges_won')),
  threshold int not null check (threshold > 0)
);

create table if not exists public.rider_rewards (
  rider_id uuid not null references public.rider_profiles (id) on delete cascade,
  reward_id uuid not null references public.reward_catalog (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (rider_id, reward_id)
);
create index if not exists rider_rewards_reward on public.rider_rewards (reward_id);

create table if not exists public.coop_goals (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('year_level', 'family_vault')),
  year_level int check (year_level between 1 and 9),
  parent_id uuid,
  title text not null check (char_length(title) between 1 and 120),
  target_questions int not null check (target_questions between 1 and 1000000),
  current_questions int not null default 0 check (current_questions >= 0),
  reward_slug text not null default 'bonus_sticker' check (char_length(reward_slug) <= 40),
  week_start date not null default private.week_of(now()),
  status text not null default 'active' check (status in ('active', 'completed')),
  check ((scope = 'year_level' and year_level is not null and parent_id is null) or (scope = 'family_vault' and parent_id is not null and year_level is null))
);
create unique index if not exists coop_one_year_goal_a_week on public.coop_goals (year_level, week_start) where scope = 'year_level';
create unique index if not exists coop_one_active_vault on public.coop_goals (parent_id) where scope = 'family_vault' and status = 'active';

create table if not exists public.parent_custom_rewards (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null,
  rider_id uuid not null references public.rider_profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 60),
  star_threshold int not null check (star_threshold between 1 and 100000),
  status text not null default 'active' check (status in ('active', 'earned', 'redeemed')),
  earned_at timestamptz,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists parent_custom_rewards_rider on public.parent_custom_rewards (rider_id, status);
create index if not exists parent_custom_rewards_parent on public.parent_custom_rewards (parent_id);

-- What each round gave, so a round sent twice (for example after losing the connection) counts once.
create table if not exists private.rider_rounds (
  round_id uuid primary key,
  rider_id uuid not null references public.rider_profiles (id) on delete cascade,
  result jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists rider_rounds_rider on private.rider_rounds (rider_id);

-- ---------- Making riders ----------

create or replace function private.rider_mascot(p_year int) returns text language sql immutable set search_path = '' as
$$ select case when p_year <= 3 then 'hop_frog' when p_year <= 6 then 'felix_fox' else 'ollie_owl' end $$;

-- A handle such as SwiftFrog42.
create or replace function private.new_rider_handle(p_mascot text) returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  words text[] := string_to_array('Swift Clever Star Brave Sunny Jolly Lucky Mighty Bouncy Bright Merry Cosy Daring Dancing Giggly Golden Happy Humming Jumping Kind Leaping Lively Magic Nimble Playful Proud Quick Shiny Silver Singing Smiling Sparkly Speedy Splashy Super Turbo Whizzy Zippy Rocket Comet', ' ');
  animal text := case p_mascot when 'hop_frog' then 'Frog' when 'felix_fox' then 'Fox' else 'Owl' end;
  made text;
begin
  -- One at a time, so two children can never be given the same handle.
  perform pg_advisory_xact_lock(hashtext('maths_rider_handle'));
  for i in 1..200 loop
    -- Two numbers at first. Five if the short ones are running out.
    made := words[1 + floor(random() * array_length(words, 1))] || animal || case when i <= 30 then lpad(floor(random() * 100)::text, 2, '0') else lpad(floor(random() * 100000)::text, 5, '0') end;
    exit when not exists (select 1 from public.rider_profiles where display_handle = made);
  end loop;
  return made;
end $$;

create or replace function private.make_rider(kid public.learner_profiles) returns void language sql security definer set search_path = '' as $$
  insert into public.rider_profiles (id, learner_id, parent_id, display_handle, year_level, active_mascot, total_stars, current_streak, streak_freezes)
  select kid.id, kid.id, kid.parent_id, private.new_rider_handle(private.rider_mascot(kid.year_group)), kid.year_group, private.rider_mascot(kid.year_group), kid.total_stars, kid.current_streak, kid.streak_freezes
  where not exists (select 1 from public.rider_profiles where id = kid.id)
  on conflict (id) do nothing $$;

create or replace function private.follow_learner() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then perform private.make_rider(new);
  else update public.rider_profiles set year_level = new.year_group, active_mascot = private.rider_mascot(new.year_group) where id = new.id and year_level <> new.year_group;
  end if;
  return null;
end $$;
create or replace trigger make_rider after insert or update of year_group on public.learner_profiles for each row execute function private.follow_learner();

-- Children who already have a profile start with the stars and streak they have today.
do $$ declare k public.learner_profiles; begin
  for k in select * from public.learner_profiles order by created_at loop perform private.make_rider(k); end loop;
end $$;

-- Family goals have no child to hang on to, so they go when the account goes.
create or replace function private.forget_family_goals() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from public.coop_goals where parent_id = old.id; return null; end $$;
create or replace trigger forget_family_goals after delete on public.parent_accounts for each row execute function private.forget_family_goals();

-- ---------- Bots, rewards and this week's goals ----------

insert into public.rider_profiles (parent_id, display_handle, year_level, active_mascot, equipped_title, is_bot, bot_difficulty_rating, notifications_enabled)
select '00000000-0000-0000-0000-000000000000', b.name || '_Y' || y, y, b.mascot, 'Bot Rival', true, b.rating, false
from generate_series(1, 9) y cross join (values ('TurboTurtle_Bot', 'hop_frog', 0.6), ('PixelPanda_Bot', 'felix_fox', 0.72), ('CometKoala_Bot', 'ollie_owl', 0.85)) b (name, mascot, rating)
on conflict (display_handle) do nothing;

insert into public.reward_catalog (slug, name, category, unlock_type, threshold) values
  ('racing_goggles', 'Racing Goggles', 'accessory', 'stars', 50),
  ('neon_space_track', 'Neon Space Track', 'track_theme', 'stars', 150),
  ('fraction_flyer', 'Fraction Flyer', 'title', 'stars', 300),
  ('starburst_celebration', 'Starburst Celebration', 'confetti', 'stars', 300),
  ('lucky_rider_chest', 'Lucky Rider Chest', 'mascot_skin', 'streak', 7),
  ('race_champion', 'Race Champion', 'title', 'challenges_won', 3),
  ('golden_edition', 'Golden Edition', 'mascot_skin', 'stars', 1000)
on conflict (slug) do update set name = excluded.name, category = excluded.category, unlock_type = excluded.unlock_type, threshold = excluded.threshold;

-- Makes this week's goal for one year, or for all of them. Goals not reached in an earlier week are removed.
create or replace function private.start_week_goals(p_year int default null) returns void language plpgsql security definer set search_path = '' as $$
declare week date := private.week_of(now());
begin
  delete from public.coop_goals where scope = 'year_level' and status = 'active' and week_start < week and (p_year is null or year_level = p_year);
  insert into public.coop_goals (scope, year_level, title, target_questions, reward_slug, week_start)
  select 'year_level', y, format('All Year %s Riders: Answer 5,000 questions together to unlock a Bonus Sticker!', y), 5000, 'bonus_sticker', week
  from generate_series(1, 9) y where p_year is null or y = p_year
  on conflict do nothing;
end $$;
select private.start_week_goals();

-- ---------- Who can see and change what ----------

alter table public.rider_profiles enable row level security;
alter table public.weekly_league_entries enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_reactions enable row level security;
alter table public.reward_catalog enable row level security;
alter table public.rider_rewards enable row level security;
alter table public.coop_goals enable row level security;
alter table public.parent_custom_rewards enable row level security;
alter table private.rider_rounds enable row level security;

drop policy if exists own_riders on public.rider_profiles;
create policy own_riders on public.rider_profiles for select to authenticated using (parent_id = (select auth.uid()) or id = (select auth.uid()));
drop policy if exists parent_changes_rider on public.rider_profiles;
create policy parent_changes_rider on public.rider_profiles for update to authenticated using (parent_id = (select auth.uid())) with check (parent_id = (select auth.uid()));
drop policy if exists own_league_entries on public.weekly_league_entries;
create policy own_league_entries on public.weekly_league_entries for select to authenticated using (rider_id in (select id from public.rider_profiles));
drop policy if exists own_challenges on public.challenges;
create policy own_challenges on public.challenges for select to authenticated using (challenger_id in (select id from public.rider_profiles) or opponent_id in (select id from public.rider_profiles));
drop policy if exists own_reactions on public.challenge_reactions;
create policy own_reactions on public.challenge_reactions for select to authenticated using (challenge_id in (select id from public.challenges));
drop policy if exists everyone_reads_rewards on public.reward_catalog;
create policy everyone_reads_rewards on public.reward_catalog for select to anon, authenticated using (true);
drop policy if exists own_unlocked on public.rider_rewards;
create policy own_unlocked on public.rider_rewards for select to authenticated using (rider_id in (select id from public.rider_profiles));
drop policy if exists see_goals on public.coop_goals;
create policy see_goals on public.coop_goals for select to authenticated using (scope = 'year_level' or parent_id = (select auth.uid()));
drop policy if exists parent_adds_vault on public.coop_goals;
create policy parent_adds_vault on public.coop_goals for insert to authenticated with check (scope = 'family_vault' and parent_id = (select auth.uid()));
drop policy if exists parent_removes_vault on public.coop_goals;
create policy parent_removes_vault on public.coop_goals for delete to authenticated using (scope = 'family_vault' and parent_id = (select auth.uid()));
-- The parent and the child's rider can read. Only the parent can add, edit or remove, and an earned reward can no longer be edited.
drop policy if exists family_reads_rewards on public.parent_custom_rewards;
create policy family_reads_rewards on public.parent_custom_rewards for select to authenticated using (parent_id = (select auth.uid()) or rider_id = (select auth.uid()));
drop policy if exists parent_adds_rewards on public.parent_custom_rewards;
create policy parent_adds_rewards on public.parent_custom_rewards for insert to authenticated with check (parent_id = (select auth.uid()) and rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid())));
drop policy if exists parent_edits_rewards on public.parent_custom_rewards;
create policy parent_edits_rewards on public.parent_custom_rewards for update to authenticated using (parent_id = (select auth.uid()) and status = 'active') with check (parent_id = (select auth.uid()) and status = 'active');
drop policy if exists parent_removes_rewards on public.parent_custom_rewards;
create policy parent_removes_rewards on public.parent_custom_rewards for delete to authenticated using (parent_id = (select auth.uid()));

-- Column rules: start from nothing, then allow only what the app needs.
revoke all on public.rider_profiles, public.weekly_league_entries, public.challenges, public.challenge_reactions, public.reward_catalog, public.rider_rewards, public.coop_goals, public.parent_custom_rewards from public, anon, authenticated;
grant select, update (active_mascot, notifications_enabled) on public.rider_profiles to authenticated;
grant select on public.weekly_league_entries, public.rider_rewards to authenticated;
-- Races and stickers are read through my_challenges(), which gives handles and never another child's id.
-- So challenges and challenge_reactions have no direct access at all.
grant select on public.reward_catalog to anon, authenticated;
grant select, delete, insert (scope, parent_id, title, target_questions, reward_slug) on public.coop_goals to authenticated;
grant select, delete, insert (parent_id, rider_id, title, star_threshold), update (title, star_threshold) on public.parent_custom_rewards to authenticated;
grant all on public.rider_profiles, public.weekly_league_entries, public.challenges, public.challenge_reactions, public.reward_catalog, public.rider_rewards, public.coop_goals, public.parent_custom_rewards to service_role;

-- ---------- Leaderboard ----------

-- Whether strangers may see this rider: the grown-up turned the leaderboard on, and the child was not taken off it.
create or replace function private.rider_is_public(p_rider uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select r.is_bot or r.learner_id is null or (l.on_leaderboard and not l.board_blocked)
  from public.rider_profiles r left join public.learner_profiles l on l.id = r.learner_id where r.id = p_rider $$;

-- This view reads past the row rules on purpose, so it lists each safe column by name. Children who are not on the
-- leaderboard are seen only by their own family. Count prize places over rows where is_bot is false.
create or replace view public.public_weekly_leaderboard with (security_barrier = true) as
select r.display_handle, r.active_mascot, r.equipped_skin, r.equipped_title, e.year_level, e.league_bucket_id, e.week_start, e.weekly_xp, r.is_bot
from public.weekly_league_entries e
join public.rider_profiles r on r.id = e.rider_id
left join public.learner_profiles l on l.id = r.learner_id
where r.is_bot or r.learner_id is null or (l.on_leaderboard and not l.board_blocked) or r.parent_id = (select auth.uid());
revoke all on public.public_weekly_leaderboard from public, anon, authenticated;
grant select on public.public_weekly_leaderboard to authenticated, service_role;

-- Adds XP to this week's league, and first finds the rider a place if they have none.
create or replace function private.add_league_xp(p_rider uuid, p_year int, p_xp int) returns void language plpgsql security definer set search_path = '' as $$
declare week date := private.week_of(now()); mine public.weekly_league_entries; bucket uuid; shown boolean := private.rider_is_public(p_rider); full_at constant int := 20;
begin
  -- One at a time for each year, so a bucket can never go over 20.
  perform pg_advisory_xact_lock(hashtext('maths_league'), p_year);
  select * into mine from public.weekly_league_entries where rider_id = p_rider and week_start = week;
  bucket := mine.league_bucket_id;

  if mine.id is null or mine.year_level <> p_year or (shown and bucket = p_rider) then
    if not shown then bucket := p_rider;
    else
      -- Fills the fullest open bucket first, so children are not spread thinly.
      select e.league_bucket_id into bucket from public.weekly_league_entries e join public.rider_profiles r on r.id = e.rider_id
      where e.year_level = p_year and e.week_start = week and not r.is_bot and e.league_bucket_id <> e.rider_id
      group by e.league_bucket_id having count(*) < full_at order by count(*) desc, e.league_bucket_id limit 1;
      bucket := coalesce(bucket, gen_random_uuid());
    end if;
  end if;

  insert into public.weekly_league_entries as e (rider_id, year_level, league_bucket_id, week_start, weekly_xp) values (p_rider, p_year, bucket, week, p_xp)
  -- A child who changes year starts again in the new year's league.
  on conflict (rider_id, week_start) do update set weekly_xp = case when e.year_level = excluded.year_level then e.weekly_xp else 0 end + excluded.weekly_xp, year_level = excluded.year_level, league_bucket_id = excluded.league_bucket_id;

  -- The three bots keep company in a bucket with room. Once it is full of real riders, or has none left, they move to the next one.
  -- Their XP grows a little each day of the week and never goes down.
  if shown then
    insert into public.weekly_league_entries as e (rider_id, year_level, league_bucket_id, week_start, weekly_xp)
    select b.id, p_year, bucket, week, round(b.bot_difficulty_rating * 130 * extract(isodow from now() at time zone 'UTC'))::int from public.rider_profiles b where b.is_bot and b.year_level = p_year
    on conflict (rider_id, week_start) do update set weekly_xp = greatest(e.weekly_xp, excluded.weekly_xp),
      league_bucket_id = case when (select count(*) from public.weekly_league_entries x join public.rider_profiles r on r.id = x.rider_id where x.league_bucket_id = e.league_bucket_id and x.week_start = week and not r.is_bot) not between 1 and full_at - 1 then excluded.league_bucket_id else e.league_bucket_id end;
  end if;
end $$;

-- ---------- Races ----------

-- Finds one of the family's own riders, or stops.
create or replace function private.my_rider(p_rider uuid) returns public.rider_profiles language plpgsql stable security definer set search_path = '' as $$
declare r public.rider_profiles;
begin
  select * into r from public.rider_profiles where id = coalesce(p_rider, auth.uid()) and (parent_id = auth.uid() or id = auth.uid()) and not is_bot;
  if not found then raise exception 'rider_not_found' using errcode = '42501'; end if;
  return r;
end $$;

-- One race as one rider sees it. The rival is a handle and a buddy, never an id.
create or replace function private.race_card(c public.challenges, p_me uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'room_code', c.room_code, 'year_level', c.year_level, 'topic_slug', c.topic_slug, 'difficulty', c.difficulty, 'question_seed', c.question_seed, 'question_count', 10,
    'status', case when c.status in ('open', 'pending_opponent') and c.expires_at < now() then 'expired' else c.status end, 'created_at', c.created_at, 'expires_at', c.expires_at,
    'my_score', s.my_score, 'my_time_sec', s.my_time, 'rival_score', s.rival_score, 'rival_time_sec', s.rival_time,
    'rival', case when r.id is not null then jsonb_build_object('display_handle', r.display_handle, 'active_mascot', r.active_mascot, 'equipped_skin', r.equipped_skin, 'equipped_title', r.equipped_title) end,
    'is_bot_opponent', coalesce(r.is_bot, false),
    'outcome', case when c.status <> 'completed' then 'waiting' when c.winner_id = p_me then 'won' when c.winner_id is null then 'draw' else 'lost' end,
    'my_reaction', (select reaction_slug from public.challenge_reactions where challenge_id = c.id and sender_id = p_me),
    'rival_reaction', (select reaction_slug from public.challenge_reactions where challenge_id = c.id and sender_id = r.id))
  from (select case when first then c.opponent_id else c.challenger_id end as rival_id,
      case when first then c.challenger_score else c.opponent_score end as my_score, case when first then c.challenger_time_sec else c.opponent_time_sec end as my_time,
      case when first then c.opponent_score else c.challenger_score end as rival_score, case when first then c.opponent_time_sec else c.challenger_time_sec end as rival_time
    from (select c.challenger_id = p_me as first) f) s
  left join public.rider_profiles r on r.id = s.rival_id $$;

-- Picks a race's topic: the one asked for, or any topic from the rider's year.
create or replace function private.race_topic(p_topic text, p_year int) returns text language plpgsql volatile security definer set search_path = '' as $$
declare t text;
begin
  if p_topic is null then select topic_id into t from private.topic_rounds where year_group = p_year and difficulty = 'easy' order by random() limit 1;
  else select topic_id into t from private.topic_rounds where topic_id = p_topic limit 1; end if;
  if t is null then raise exception 'bad_topic'; end if;
  return t;
end $$;

-- A race straight away: a real rider's finished run from the last day if there is one, otherwise a bot.
create or replace function public.quick_match_challenge(p_rider_id uuid, p_topic_slug text default null, p_difficulty text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me public.rider_profiles := private.my_rider(p_rider_id); c public.challenges; bot public.rider_profiles; level text := coalesce(p_difficulty, 'medium'); chance numeric; ghost int; pace numeric;
begin
  if level not in ('easy', 'medium', 'hard') then raise exception 'bad_difficulty'; end if;
  perform 1 from public.rider_profiles where id = me.id for update;

  -- A race that was started but not played comes back, so tapping again does not pile them up.
  select * into c from public.challenges where room_code is null and status = 'pending_opponent' and expires_at > now() and year_level = me.year_level
    and ((challenger_id = me.id and challenger_score is null) or (opponent_id = me.id and opponent_score is null))
    and (p_topic_slug is null or topic_slug = p_topic_slug) and (p_difficulty is null or difficulty = p_difficulty) order by created_at desc limit 1;
  if found then return private.race_card(c, me.id); end if;

  -- Children who are not on the leaderboard race bots only.
  if private.rider_is_public(me.id) then
    select * into c from public.challenges o where o.status = 'open' and o.room_code is null and o.year_level = me.year_level and o.challenger_id <> me.id and o.created_at > now() - interval '24 hours'
      and private.rider_is_public(o.challenger_id) and (p_topic_slug is null or o.topic_slug = p_topic_slug) and (p_difficulty is null or o.difficulty = p_difficulty)
      order by o.created_at limit 1 for update skip locked;
    if found then
      update public.challenges set opponent_id = me.id, status = 'pending_opponent', expires_at = now() + interval '24 hours' where id = c.id returning * into c;
      return private.race_card(c, me.id);
    end if;
  end if;

  select * into bot from public.rider_profiles where is_bot and year_level = me.year_level order by random() limit 1;
  if not found then raise exception 'no_bots'; end if;
  -- The ghost gets each of 10 questions right with its own chance, a bit higher on Easy and lower on Hard.
  chance := least(0.95, greatest(0.2, bot.bot_difficulty_rating + case level when 'easy' then 0.08 when 'hard' then -0.12 else 0 end));
  select count(*) filter (where random() < chance), sum(1 + random()) into ghost, pace from generate_series(1, 10);
  -- About 5 to 10 seconds for each Easy question, and twice that for a Hard one. Better bots are a little faster.
  pace := pace * case level when 'easy' then 5 when 'medium' then 7.5 else 10 end * (1.4 - bot.bot_difficulty_rating / 2);
  insert into public.challenges (challenger_id, opponent_id, year_level, topic_slug, difficulty, opponent_score, opponent_time_sec, status)
  values (me.id, bot.id, me.year_level, private.race_topic(p_topic_slug, me.year_level), level, ghost, greatest(20, round(pace))::int, 'pending_opponent') returning * into c;
  return private.race_card(c, me.id);
end $$;

-- Makes a room and its code. A child gives the code to a friend in person.
create or replace function public.create_challenge_room(p_rider_id uuid, p_topic_slug text default null, p_difficulty text default 'medium') returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me public.rider_profiles := private.my_rider(p_rider_id); c public.challenges; topic text := private.race_topic(p_topic_slug, me.year_level);
  -- No vowels, so no words, and no letters that look like numbers.
  letters constant text := 'BCDFGHJKMNPQRTVWXYZ2346789'; code text;
begin
  perform 1 from public.rider_profiles where id = me.id for update;
  if (select count(*) from public.challenges where challenger_id = me.id and room_code is not null and status = 'open' and expires_at > now()) >= 10 then raise exception 'too_many_rooms'; end if;
  for i in 1..20 loop
    select string_agg(substr(letters, 1 + floor(random() * length(letters))::int, 1), '') into code from generate_series(1, 6);
    insert into public.challenges (room_code, challenger_id, year_level, topic_slug, difficulty, expires_at) values (code, me.id, me.year_level, topic, p_difficulty, now() + interval '7 days')
    on conflict (room_code) do nothing returning * into c;
    if c.id is not null then return private.race_card(c, me.id); end if;
  end loop;
  raise exception 'try_again';
end $$;

create or replace function public.join_challenge_room(p_rider_id uuid, p_room_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me public.rider_profiles := private.my_rider(p_rider_id); c public.challenges;
begin
  select * into c from public.challenges where room_code = upper(btrim(p_room_code)) and expires_at > now() for update;
  if not found then raise exception 'room_not_found'; end if;
  if c.challenger_id = me.id or c.opponent_id = me.id then return private.race_card(c, me.id); end if;
  if c.status <> 'open' then raise exception 'room_full'; end if;
  update public.challenges set opponent_id = me.id, status = 'pending_opponent' where id = c.id returning * into c;
  return private.race_card(c, me.id);
end $$;

-- The rider's races, newest first.
create or replace function public.my_challenges(p_rider_id uuid, p_limit int default 30) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me public.rider_profiles := private.my_rider(p_rider_id);
begin
  return (select coalesce(jsonb_agg(private.race_card(c, me.id) order by c.created_at desc), '[]'::jsonb) from (
    select * from public.challenges where challenger_id = me.id or opponent_id = me.id order by created_at desc limit least(greatest(p_limit, 1), 100)) c);
end $$;

create or replace function public.send_challenge_reaction(p_rider_id uuid, p_challenge_id uuid, p_reaction_slug text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare me public.rider_profiles := private.my_rider(p_rider_id);
begin
  if not exists (select 1 from public.challenges where id = p_challenge_id and status = 'completed' and me.id in (challenger_id, opponent_id)) then raise exception 'race_not_finished'; end if;
  insert into public.challenge_reactions (challenge_id, sender_id, reaction_slug) values (p_challenge_id, me.id, p_reaction_slug)
  on conflict (challenge_id, sender_id) do update set reaction_slug = excluded.reaction_slug, created_at = now();
end $$;

-- ---------- Using rewards ----------

-- Puts an unlocked reward on. Doing it again takes it off.
create or replace function public.equip_reward(p_rider_id uuid, p_reward_id uuid) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me public.rider_profiles := private.my_rider(p_rider_id); w public.reward_catalog;
begin
  select c.* into w from public.reward_catalog c join public.rider_rewards rr on rr.reward_id = c.id where rr.rider_id = me.id and c.id = p_reward_id;
  if not found then raise exception 'reward_locked'; end if;
  update public.rider_profiles set
    equipped_skin = case when w.category in ('accessory', 'mascot_skin') then case when equipped_skin = w.slug then 'default' else w.slug end else equipped_skin end,
    equipped_title = case when w.category = 'title' then case when equipped_title = w.name then 'Rookie Rider' else w.name end else equipped_title end,
    equipped_track = case when w.category = 'track_theme' then case when equipped_track = w.slug then 'default' else w.slug end else equipped_track end,
    equipped_confetti = case when w.category = 'confetti' then case when equipped_confetti = w.slug then 'default' else w.slug end else equipped_confetti end
  where id = me.id returning * into me;
  return jsonb_build_object('equipped_skin', me.equipped_skin, 'equipped_title', me.equipped_title, 'equipped_track', me.equipped_track, 'equipped_confetti', me.equipped_confetti);
end $$;

-- Only the parent who made the reward can mark it as given, and only once it is earned.
create or replace function public.redeem_parent_reward(p_reward_id uuid) returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.parent_custom_rewards set status = 'redeemed', redeemed_at = now() where id = p_reward_id and parent_id = auth.uid() and status = 'earned';
  if not found then raise exception 'reward_not_earned' using errcode = '42501'; end if;
end $$;

-- ---------- Finishing a quiz ----------

-- The app calls this once when a round ends. For a real child it needs p_rider_id, p_round_id and p_topic_slug as well:
-- it saves the round with submit_quiz_score() and then trusts only what that saved. "score" in the answer is its reply.
create or replace function public.complete_quiz_and_award_rewards(p_difficulty text, p_correct_count int, p_total_questions int, p_challenge_id uuid default null, p_time_sec int default null,
  p_rider_id uuid default null, p_round_id uuid default null, p_topic_slug text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me public.rider_profiles; c public.challenges; ev public.score_events; old private.rider_rounds; score jsonb;
  level text := p_difficulty; good int := p_correct_count; asked int := p_total_questions; seconds int := case when p_time_sec > 0 then least(p_time_sec, 86400) end;
  today date := current_date; new_day boolean; streak int; shields int; used boolean := false; resting boolean := false;
  perfect boolean; stars int; xp int; easy_today int; race jsonb; new_rewards jsonb; new_parent jsonb; preview jsonb; answer jsonb;
begin
  me := private.my_rider(p_rider_id);
  -- Rows are locked in the same order every time (race, riders by id, league, goals), so two children never block each other for good.
  if p_challenge_id is not null then
    select * into c from public.challenges where id = p_challenge_id and me.id in (challenger_id, opponent_id) for update;
  end if;
  perform 1 from public.rider_profiles where id in (me.id, c.challenger_id, c.opponent_id) and not is_bot order by id for update;
  select * into me from public.rider_profiles where id = me.id;

  if p_round_id is not null then
    select * into old from private.rider_rounds where round_id = p_round_id;
    if found then
      if old.rider_id <> me.id then raise exception 'bad_round'; end if;
      return old.result || jsonb_build_object('repeat', true);
    end if;
  end if;

  if me.learner_id is not null then
    if p_round_id is null then raise exception 'bad_round'; end if;
    score := public.submit_quiz_score(p_round_id, me.learner_id, p_topic_slug, p_difficulty, p_correct_count, p_total_questions);
    select * into ev from public.score_events where id = p_round_id and learner_id = me.learner_id;
    -- Rounds from before this feature do not count again.
    if ev.completed_at < now() - interval '1 day' then raise exception 'bad_round'; end if;
    level := ev.difficulty; good := ev.correct_count; asked := ev.total_questions; resting := coalesce((score ->> 'resting')::boolean, false);
    select (now() at time zone timezone)::date into today from public.parent_accounts where id = me.parent_id;
    new_day := me.last_xp_date is null or me.last_xp_date < today;
    streak := (score ->> 'current_streak')::int; shields := (score ->> 'streak_freezes')::int; used := (score ->> 'freeze_used')::boolean;
  else
    if level is null or level not in ('easy', 'medium', 'hard') or asked is null or good is null or asked not between 1 and 30 or good not between 0 and asked then raise exception 'bad_round'; end if;
    new_day := me.last_xp_date is null or me.last_xp_date < today;
    streak := greatest(me.current_streak, 1); shields := me.streak_freezes;
    if new_day then
      if me.last_xp_date = today - 1 then streak := me.current_streak + 1;
      elsif me.last_xp_date = today - 2 and shields > 0 then used := true; shields := shields - 1; streak := me.current_streak + 1;
      else streak := 1; end if;
    end if;
  end if;

  -- Stars and XP.
  perfect := good = asked and asked >= 10;
  stars := case when resting then 0 else good + case when perfect then 5 else 0 end end;
  xp := case when resting then 0 else round((good * case level when 'easy' then 10 when 'medium' then 20 else 35 end + case when perfect then 50 else 0 end)
    * case when streak >= 14 then 1.5 when streak >= 7 then 1.25 when streak >= 3 then 1.1 else 1 end)::int end;
  easy_today := case when new_day then 0 else me.daily_easy_xp end;
  if level = 'easy' then xp := least(xp, greatest(150 - easy_today, 0)); easy_today := easy_today + xp; end if;

  -- One shield for reaching 5 days, and one for reaching 100 stars.
  if new_day and streak = 5 then shields := least(shields + 1, 2); end if;
  if me.total_stars < 100 and me.total_stars + stars >= 100 then shields := least(shields + 1, 2); end if;

  update public.rider_profiles set total_stars = total_stars + stars, current_streak = streak, streak_freezes = shields, daily_easy_xp = easy_today,
    last_xp_date = greatest(last_xp_date, today), last_freeze_used_at = case when used then today else last_freeze_used_at end where id = me.id;
  if me.learner_id is not null then
    update public.learner_profiles set streak_freezes = shields where id = me.learner_id and streak_freezes <> shields;
    score := score || jsonb_build_object('streak_freezes', shields);
  end if;

  -- The race. A second try, the wrong topic or level, or a race that has run out does not count, but the round still earns XP.
  if p_challenge_id is not null then
    if c.id is null or c.status not in ('open', 'pending_opponent') or c.expires_at < now() or asked <> 10 or level <> c.difficulty or (ev.id is not null and ev.topic_id <> c.topic_slug)
      or (case when c.challenger_id = me.id then c.challenger_score else c.opponent_score end) is not null then
      race := jsonb_build_object('outcome', 'not_counted');
    else
      if c.challenger_id = me.id then c.challenger_score := good; c.challenger_time_sec := seconds; else c.opponent_score := good; c.opponent_time_sec := seconds; end if;
      if c.challenger_score is not null and c.opponent_score is not null then
        c.status := 'completed';
        -- More right answers win. If that is equal, the faster rider wins. If that is equal too, it is a draw.
        c.winner_id := case when c.challenger_score > c.opponent_score then c.challenger_id when c.challenger_score < c.opponent_score then c.opponent_id
          when c.challenger_time_sec < c.opponent_time_sec then c.challenger_id when c.challenger_time_sec > c.opponent_time_sec then c.opponent_id end;
        update public.rider_profiles set total_trophies = total_trophies + 1 where id = c.winner_id and not is_bot;
      end if;
      update public.challenges set challenger_score = c.challenger_score, challenger_time_sec = c.challenger_time_sec, opponent_score = c.opponent_score, opponent_time_sec = c.opponent_time_sec, status = c.status, winner_id = c.winner_id where id = c.id;
      race := private.race_card(c, me.id);
      -- After a race with a bot, the run waits a day as a ghost for the next real rider in the same year.
      if (race ->> 'is_bot_opponent')::boolean and private.rider_is_public(me.id) and not exists (select 1 from public.challenges where challenger_id = me.id and room_code is null and status = 'open' and expires_at > now()) then
        insert into public.challenges (challenger_id, year_level, topic_slug, difficulty, question_seed, challenger_score, challenger_time_sec) values (me.id, c.year_level, c.topic_slug, c.difficulty, c.question_seed, good, seconds);
      end if;
    end if;
  end if;

  perform private.add_league_xp(me.id, me.year_level, xp);

  -- Team goals count questions answered.
  perform private.start_week_goals(me.year_level);
  update public.coop_goals set current_questions = current_questions + asked, status = case when current_questions + asked >= target_questions then 'completed' else 'active' end
  where status = 'active' and ((scope = 'year_level' and year_level = me.year_level and week_start = private.week_of(now())) or (scope = 'family_vault' and parent_id = me.parent_id));

  -- Rewards.
  select * into me from public.rider_profiles where id = me.id;
  with won as (insert into public.rider_rewards (rider_id, reward_id) select me.id, w.id from public.reward_catalog w
      where w.threshold <= case w.unlock_type when 'stars' then me.total_stars when 'streak' then me.current_streak else me.total_trophies end on conflict do nothing returning reward_id)
  select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'slug', w.slug, 'name', w.name, 'category', w.category) order by w.threshold), '[]'::jsonb) into new_rewards from won join public.reward_catalog w on w.id = won.reward_id;
  with won as (update public.parent_custom_rewards set status = 'earned', earned_at = now() where rider_id = me.id and status = 'active' and star_threshold <= me.total_stars returning id, title, star_threshold)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'star_threshold', star_threshold) order by star_threshold), '[]'::jsonb) into new_parent from won;

  -- The locked reward the child is nearest to, by share of the way there.
  select jsonb_build_object('name', n.name, 'current', n.now, 'target', n.target, 'category', n.category, 'unit', n.unit, 'is_parent_reward', n.parent) into preview from (
    select w.name, case w.unlock_type when 'stars' then me.total_stars when 'streak' then me.current_streak else me.total_trophies end as now, w.threshold as target, w.category, w.unlock_type as unit, false as parent
    from public.reward_catalog w where not exists (select 1 from public.rider_rewards rr where rr.rider_id = me.id and rr.reward_id = w.id)
    union all
    select title, me.total_stars, star_threshold, 'parent_reward', 'stars', true from public.parent_custom_rewards where rider_id = me.id and status = 'active') n
  order by n.now::numeric / n.target desc, n.target limit 1;

  answer := jsonb_build_object('earned_xp', xp, 'earned_stars', stars, 'new_total_stars', me.total_stars, 'current_streak', streak, 'streak_freezes', shields, 'freeze_used', used,
    'challenge_result', race, 'newly_unlocked_rewards', new_rewards, 'newly_earned_parent_rewards', new_parent, 'next_reward_preview', preview, 'score', score, 'repeat', false);
  if p_round_id is not null then insert into private.rider_rounds (round_id, rider_id, result) values (p_round_id, me.id, answer); end if;
  return answer;
end $$;

-- ---------- Upkeep ----------

-- Runs every night. Closes races nobody finished, and deletes old ones.
create or replace function private.tidy_races() returns void language sql security definer set search_path = '' as $$
  update public.challenges set status = 'expired' where status in ('open', 'pending_opponent') and expires_at < now();
  delete from public.challenges where created_at < now() - interval '90 days';
  delete from private.rider_rounds where created_at < now() - interval '30 days';
  delete from public.weekly_league_entries where week_start < private.week_of(now()) - 84 $$;

select cron.schedule('maths-weekly-goals', '0 0 * * 1', 'select private.start_week_goals()');
select cron.schedule('maths-tidy-races', '45 3 * * *', 'select private.tidy_races()');

-- ---------- Who can call what ----------

revoke all on function private.rider_mascot(int), private.new_rider_handle(text), private.make_rider(public.learner_profiles), private.follow_learner(), private.forget_family_goals(), private.start_week_goals(int),
  private.rider_is_public(uuid), private.add_league_xp(uuid, int, int), private.my_rider(uuid), private.race_card(public.challenges, uuid), private.race_topic(text, int), private.tidy_races() from public, anon, authenticated;
revoke all on function public.quick_match_challenge(uuid, text, text), public.create_challenge_room(uuid, text, text), public.join_challenge_room(uuid, text), public.my_challenges(uuid, int), public.send_challenge_reaction(uuid, uuid, text),
  public.equip_reward(uuid, uuid), public.redeem_parent_reward(uuid), public.complete_quiz_and_award_rewards(text, int, int, uuid, int, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.quick_match_challenge(uuid, text, text), public.create_challenge_room(uuid, text, text), public.join_challenge_room(uuid, text), public.my_challenges(uuid, int), public.send_challenge_reaction(uuid, uuid, text),
  public.equip_reward(uuid, uuid), public.redeem_parent_reward(uuid), public.complete_quiz_and_award_rewards(text, int, int, uuid, int, uuid, uuid, text) to authenticated;
