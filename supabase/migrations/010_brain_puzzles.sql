-- The +10 Bonus Stars for each brain puzzle solved in a round. It adds two functions and no tables. Safe to run more than once. Run it after 009.

-- The off switch for the puzzles alone. The app asks it at the start and leaves the puzzles out when it says false, and then no puzzle stars are given.
-- supabase/switches/puzzles-off.sql and puzzles-on.sql change it. It is made only once, so running this file again never turns the puzzles back on.
do $$ begin
  if to_regprocedure('public.puzzles_on()') is null then
    create function public.puzzles_on() returns boolean language sql stable set search_path = '' as 'select true';
  end if;
end $$;
revoke all on function public.puzzles_on() from public;
grant execute on function public.puzzles_on() to anon, authenticated;

-- Finishes a quiz in the usual way, with hints and a detour counted as before, then adds the puzzle stars to the child's Reward Stars.
-- Puzzles are marked on the child's device, so the server keeps the limits:
--   * 2 puzzles a round at most, and 100 puzzle stars a day (in the family's own time zone).
--   * A round sent twice gets them once. A race, or a child who is resting, gets none.
-- The maths score, XP, topic stars, streak and league stay as they are.
create or replace function public.complete_quiz_with_puzzles(p_puzzles_solved int, p_detour boolean, p_hints_used int, p_difficulty text, p_correct_count int, p_total_questions int, p_challenge_id uuid default null, p_time_sec int default null,
  p_rider_id uuid default null, p_round_id uuid default null, p_topic_slug text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare answer jsonb; me public.rider_profiles; zone text; had int; more int; room int; shields int; new_rewards jsonb; new_parent jsonb; preview jsonb; per_puzzle constant int := 10; per_day constant int := 100;
begin
  if p_detour then answer := public.complete_quiz_with_detour(p_hints_used, p_difficulty, p_correct_count, p_total_questions, p_challenge_id, p_time_sec, p_rider_id, p_round_id, p_topic_slug);
  else answer := public.complete_quiz_with_hints(p_hints_used, p_difficulty, p_correct_count, p_total_questions, p_challenge_id, p_time_sec, p_rider_id, p_round_id, p_topic_slug); end if;
  if (answer ->> 'repeat')::boolean or coalesce((answer -> 'score' ->> 'resting')::boolean, false) or p_challenge_id is not null or p_round_id is null or not public.puzzles_on() then return answer; end if;

  -- The call above locked this rider's row, so two devices cannot go over the day's limit together.
  me := private.my_rider(p_rider_id);
  zone := coalesce((select timezone from public.parent_accounts where id = me.parent_id), 'UTC');
  select coalesce(sum((result ->> 'puzzle_stars')::int), 0) into had from private.rider_rounds where rider_id = me.id and created_at >= date_trunc('day', now() at time zone zone) at time zone zone;
  room := greatest(per_day - had, 0);
  more := least(per_puzzle * least(greatest(coalesce(p_puzzles_solved, 0), 0), 2), room);

  if more > 0 then
    -- The same rules as a finished round in 005: a shield for reaching 100 stars, then any rewards the new total unlocks.
    shields := case when me.total_stars < 100 and me.total_stars + more >= 100 then least(me.streak_freezes + 1, 2) else me.streak_freezes end;
    update public.rider_profiles set total_stars = total_stars + more, streak_freezes = shields where id = me.id returning * into me;
    if me.learner_id is not null then update public.learner_profiles set streak_freezes = shields where id = me.learner_id and streak_freezes < shields; end if;
    with won as (insert into public.rider_rewards (rider_id, reward_id) select me.id, w.id from public.reward_catalog w where w.unlock_type = 'stars' and w.threshold <= me.total_stars on conflict do nothing returning reward_id)
    select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'slug', w.slug, 'name', w.name, 'category', w.category) order by w.threshold), '[]'::jsonb) into new_rewards from won join public.reward_catalog w on w.id = won.reward_id;
    with won as (update public.parent_custom_rewards set status = 'earned', earned_at = now() where rider_id = me.id and status = 'active' and star_threshold <= me.total_stars returning id, title, star_threshold)
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'star_threshold', star_threshold) order by star_threshold), '[]'::jsonb) into new_parent from won;
    -- The locked reward the child is nearest to, worked out again with the new total.
    select jsonb_build_object('name', n.name, 'current', n.now, 'target', n.target, 'category', n.category, 'unit', n.unit, 'is_parent_reward', n.parent) into preview from (
      select w.name, case w.unlock_type when 'stars' then me.total_stars when 'streak' then me.current_streak else me.total_trophies end as now, w.threshold as target, w.category, w.unlock_type as unit, false as parent
      from public.reward_catalog w where not exists (select 1 from public.rider_rewards rr where rr.rider_id = me.id and rr.reward_id = w.id)
      union all
      select title, me.total_stars, star_threshold, 'parent_reward', 'stars', true from public.parent_custom_rewards where rider_id = me.id and status = 'active') n
    order by n.now::numeric / n.target desc, n.target limit 1;
    answer := answer || jsonb_build_object('new_total_stars', me.total_stars, 'streak_freezes', shields, 'next_reward_preview', preview,
      'newly_unlocked_rewards', (answer -> 'newly_unlocked_rewards') || new_rewards, 'newly_earned_parent_rewards', (answer -> 'newly_earned_parent_rewards') || new_parent);
    if jsonb_typeof(answer -> 'score') = 'object' then answer := jsonb_set(answer, '{score,streak_freezes}', to_jsonb(shields)); end if;
  end if;
  -- puzzle_stars_left tells the app when to stop promising more today.
  answer := answer || jsonb_build_object('puzzle_stars', more, 'puzzle_stars_left', room - more);
  update private.rider_rounds set result = answer where round_id = p_round_id;
  return answer;
end $$;

revoke all on function public.complete_quiz_with_puzzles(int, boolean, int, text, int, int, uuid, int, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.complete_quiz_with_puzzles(int, boolean, int, text, int, int, uuid, int, uuid, uuid, text) to authenticated;
