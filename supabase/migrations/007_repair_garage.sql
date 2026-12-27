-- The Repair Garage: tricky questions come back in a Pit Stop a day later. Also a small XP nudge for using the hint bulb.
--
-- Safe to run more than once. It adds new things beside 005 and 006 and changes none of them, so
-- complete_quiz_and_award_rewards() works exactly as before, for the website and for apps already out there.
--
--   * Children do not sign in, so "own rows" means the rows of the signed-in parent's own riders (see 005).
--   * The app uses the functions here. They keep the times and the bonus on the server.
--   * The bonus is 15 Reward Stars, once a day, for fixing 2 questions, or 1 if no more are due.

-- ---------- Table ----------

create table if not exists public.repair_garage_items (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references public.rider_profiles (id) on delete cascade,
  -- The year the topic belongs to, which may not be the child's own year.
  year_level int not null check (year_level between 1 and 9),
  topic_slug text not null check (char_length(topic_slug) between 1 and 40),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  -- The exact question, as questions/core.js made it.
  question_payload jsonb not null check (jsonb_typeof(question_payload) = 'object' and question_payload ->> 'prompt' is not null and question_payload ->> 'answer' is not null and octet_length(question_payload::text) <= 6000),
  miss_count int not null default 1 check (miss_count > 0),
  next_review_at timestamptz not null default now() + interval '1 day',
  status text not null default 'pending' check (status in ('pending', 'fixed')),
  created_at timestamptz not null default now()
);
-- The same question waits only once. Its answers may be shuffled, so the words and the picture decide.
create unique index if not exists repair_garage_one_each on public.repair_garage_items (rider_id, topic_slug, md5((question_payload ->> 'prompt') || coalesce(question_payload ->> 'visual', ''))) where status = 'pending';
create index if not exists repair_garage_due on public.repair_garage_items (rider_id, status, next_review_at);

-- How many questions a rider fixed on one day, and whether that day's bonus was given.
create table if not exists private.pit_stop_days (
  rider_id uuid not null references public.rider_profiles (id) on delete cascade,
  day date not null,
  fixed int not null default 0,
  paid boolean not null default false,
  primary key (rider_id, day)
);

-- At most 5 wait at once. Before a sixth goes in, the one missed the fewest times goes, and the oldest of those first.
create or replace function private.garage_room() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'pending' or (tg_op = 'UPDATE' and old.status = 'pending') then return new; end if;
  -- One at a time for each rider, so two devices can never go over 5 together.
  perform pg_advisory_xact_lock(hashtext('maths_garage'), hashtext(new.rider_id::text));
  delete from public.repair_garage_items where id in (
    select id from public.repair_garage_items where rider_id = new.rider_id and status = 'pending' and id <> new.id order by miss_count desc, created_at desc, id offset 4);
  -- Fixed ones are kept for 30 days.
  delete from public.repair_garage_items where rider_id = new.rider_id and status = 'fixed' and id <> new.id and created_at < now() - interval '30 days';
  return new;
end $$;
create or replace trigger garage_room before insert or update of status on public.repair_garage_items for each row execute function private.garage_room();

-- ---------- Who can see and change what ----------

alter table public.repair_garage_items enable row level security;
alter table private.pit_stop_days enable row level security;

drop policy if exists own_garage on public.repair_garage_items;
create policy own_garage on public.repair_garage_items for select to authenticated using (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid()) or r.id = (select auth.uid())));
drop policy if exists add_to_own_garage on public.repair_garage_items;
create policy add_to_own_garage on public.repair_garage_items for insert to authenticated with check (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid()) or r.id = (select auth.uid())));
drop policy if exists change_own_garage on public.repair_garage_items;
create policy change_own_garage on public.repair_garage_items for update to authenticated using (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid()) or r.id = (select auth.uid())))
  with check (rider_id in (select r.id from public.rider_profiles r where r.parent_id = (select auth.uid()) or r.id = (select auth.uid())));

revoke all on public.repair_garage_items from public, anon, authenticated;
grant select, insert (rider_id, year_level, topic_slug, difficulty, question_payload), update (status, miss_count, next_review_at) on public.repair_garage_items to authenticated;
grant all on public.repair_garage_items to service_role;

-- ---------- Saving and fixing ----------

create or replace function private.rider_today(r public.rider_profiles) returns date language sql stable security definer set search_path = '' as $$
  select coalesce((select (now() at time zone timezone)::date from public.parent_accounts where id = r.parent_id), current_date) $$;

-- Puts a missed question in the garage, or counts another miss if it is already there. Either way it comes back in a day.
create or replace function public.save_missed_question(p_rider_id uuid, p_topic_slug text, p_difficulty text, p_question jsonb) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare me public.rider_profiles := private.my_rider(p_rider_id); topic_year int; item uuid;
begin
  select year_group into topic_year from private.topic_rounds where topic_id = p_topic_slug and difficulty = p_difficulty;
  if not found then raise exception 'bad_topic'; end if;
  perform pg_advisory_xact_lock(hashtext('maths_garage'), hashtext(me.id::text));
  update public.repair_garage_items set miss_count = miss_count + 1, next_review_at = now() + interval '1 day'
  where rider_id = me.id and status = 'pending' and topic_slug = p_topic_slug
    and md5((question_payload ->> 'prompt') || coalesce(question_payload ->> 'visual', '')) = md5((p_question ->> 'prompt') || coalesce(p_question ->> 'visual', ''))
  returning id into item;
  if item is null then
    insert into public.repair_garage_items (rider_id, year_level, topic_slug, difficulty, question_payload) values (me.id, topic_year, p_topic_slug, p_difficulty, p_question) returning id into item;
  end if;
  return item;
end $$;

-- Everything waiting, with the time each one is due, and whether today's bonus can still be earned.
create or replace function public.my_garage(p_rider_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me public.rider_profiles := private.my_rider(p_rider_id); d private.pit_stop_days;
begin
  select * into d from private.pit_stop_days where rider_id = me.id and day = private.rider_today(me);
  return jsonb_build_object('bonus_ready', not coalesce(d.paid, false), 'fixed_today', coalesce(d.fixed, 0), 'items', (
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'year_level', year_level, 'topic_slug', topic_slug, 'difficulty', difficulty, 'question_payload', question_payload, 'miss_count', miss_count, 'next_review_at', next_review_at) order by next_review_at, id), '[]'::jsonb)
    from public.repair_garage_items where rider_id = me.id and status = 'pending'));
end $$;

-- One answer in a Pit Stop. Right marks the question as fixed. Wrong brings it back in 2 days.
-- A question that is not due (or was already answered, if the same answer is sent twice) changes nothing.
create or replace function public.answer_repair_item(p_rider_id uuid, p_item_id uuid, p_correct boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me public.rider_profiles := private.my_rider(p_rider_id); item public.repair_garage_items; d private.pit_stop_days;
  today date; bonus int := 0; shields int; new_rewards jsonb := '[]'; new_parent jsonb := '[]';
begin
  if p_correct is null then raise exception 'bad_answer'; end if;
  select * into me from public.rider_profiles where id = me.id for update;
  today := private.rider_today(me);
  update public.repair_garage_items set status = case when p_correct then 'fixed' else status end, miss_count = miss_count + case when p_correct then 0 else 1 end,
    next_review_at = case when p_correct then next_review_at else now() + interval '2 days' end
  where id = p_item_id and rider_id = me.id and status = 'pending' and next_review_at <= now() returning * into item;

  if item.id is not null then
    delete from private.pit_stop_days where rider_id = me.id and day < today - 7;
    insert into private.pit_stop_days as p (rider_id, day, fixed) values (me.id, today, p_correct::int) on conflict (rider_id, day) do update set fixed = p.fixed + excluded.fixed returning * into d;
    if not d.paid and (d.fixed >= 2 or (d.fixed = 1 and not exists (select 1 from public.repair_garage_items where rider_id = me.id and status = 'pending' and next_review_at <= now()))) then
      bonus := 15;
      update private.pit_stop_days set paid = true where rider_id = me.id and day = today;
      -- The same rules as a finished round in 005: a shield for reaching 100 stars, then any rewards the new total unlocks.
      shields := case when me.total_stars < 100 and me.total_stars + bonus >= 100 then least(me.streak_freezes + 1, 2) else me.streak_freezes end;
      update public.rider_profiles set total_stars = total_stars + bonus, streak_freezes = shields where id = me.id returning * into me;
      if me.learner_id is not null then update public.learner_profiles set streak_freezes = shields where id = me.learner_id and streak_freezes < shields; end if;
      with won as (insert into public.rider_rewards (rider_id, reward_id) select me.id, w.id from public.reward_catalog w where w.unlock_type = 'stars' and w.threshold <= me.total_stars on conflict do nothing returning reward_id)
      select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'slug', w.slug, 'name', w.name, 'category', w.category) order by w.threshold), '[]'::jsonb) into new_rewards from won join public.reward_catalog w on w.id = won.reward_id;
      with won as (update public.parent_custom_rewards set status = 'earned', earned_at = now() where rider_id = me.id and status = 'active' and star_threshold <= me.total_stars returning id, title, star_threshold)
      select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'star_threshold', star_threshold) order by star_threshold), '[]'::jsonb) into new_parent from won;
    end if;
  end if;
  return jsonb_build_object('counted', item.id is not null, 'status', item.status, 'next_review_at', item.next_review_at, 'bonus_stars', bonus, 'new_total_stars', me.total_stars,
    'newly_unlocked_rewards', new_rewards, 'newly_earned_parent_rewards', new_parent);
end $$;

-- ---------- The hint bulb ----------

-- Finishes a quiz in the usual way, then takes off 2 XP for each question where the hint was used, never below zero.
-- Stars, trophies, streak and the race stay as they are.
create or replace function public.complete_quiz_with_hints(p_hints_used int, p_difficulty text, p_correct_count int, p_total_questions int, p_challenge_id uuid default null, p_time_sec int default null,
  p_rider_id uuid default null, p_round_id uuid default null, p_topic_slug text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare answer jsonb; me public.rider_profiles; less int;
begin
  answer := public.complete_quiz_and_award_rewards(p_difficulty, p_correct_count, p_total_questions, p_challenge_id, p_time_sec, p_rider_id, p_round_id, p_topic_slug);
  less := least(2 * least(greatest(coalesce(p_hints_used, 0), 0), p_total_questions), (answer ->> 'earned_xp')::int);
  -- A round sent twice already has its lower XP.
  if (answer ->> 'repeat')::boolean or less <= 0 then return answer; end if;
  me := private.my_rider(p_rider_id);
  update public.weekly_league_entries set weekly_xp = greatest(weekly_xp - less, 0) where rider_id = me.id and week_start = private.week_of(now());
  if me.learner_id is not null then
    -- 006 allows a change to the XP of a round, and only while this is on.
    perform set_config('mathsride.correcting', 'on', true);
    update public.score_events set xp_awarded = xp_awarded - less where id = p_round_id;
    perform set_config('mathsride.correcting', '', true);
    update public.learner_profiles set total_xp = greatest(total_xp - less, 0), weekly_xp = greatest(weekly_xp - less, 0) where id = me.learner_id;
  end if;
  answer := answer || jsonb_build_object('earned_xp', (answer ->> 'earned_xp')::int - less, 'hint_xp', less);
  update private.rider_rounds set result = answer where round_id = p_round_id;
  return answer;
end $$;

-- ---------- Who can call what ----------

revoke all on function private.garage_room(), private.rider_today(public.rider_profiles) from public, anon, authenticated;
revoke all on function public.save_missed_question(uuid, text, text, jsonb), public.my_garage(uuid), public.answer_repair_item(uuid, uuid, boolean), public.complete_quiz_with_hints(int, text, int, int, uuid, int, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.save_missed_question(uuid, text, text, jsonb), public.my_garage(uuid), public.answer_repair_item(uuid, uuid, boolean), public.complete_quiz_with_hints(int, text, int, int, uuid, int, uuid, uuid, text) to authenticated;
