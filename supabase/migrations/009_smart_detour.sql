-- The +10 XP for finishing a Smart Detour. It adds one function and no tables. Safe to run more than once. Run it after 007.

-- Finishes a quiz in the usual way, with hints taken off, then adds 10 XP. A round sent twice gets it once.
-- A detour only opens after 2 missed questions, so a round with fewer misses gets nothing extra. Neither does a race, or a child who is resting.
-- Reward Stars, trophies and streak stay as they are.
create or replace function public.complete_quiz_with_detour(p_hints_used int, p_difficulty text, p_correct_count int, p_total_questions int, p_challenge_id uuid default null, p_time_sec int default null,
  p_rider_id uuid default null, p_round_id uuid default null, p_topic_slug text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare answer jsonb; me public.rider_profiles; more constant int := 10;
begin
  answer := public.complete_quiz_with_hints(p_hints_used, p_difficulty, p_correct_count, p_total_questions, p_challenge_id, p_time_sec, p_rider_id, p_round_id, p_topic_slug);
  if (answer ->> 'repeat')::boolean or (answer -> 'score' ->> 'resting')::boolean or p_challenge_id is not null or p_total_questions - p_correct_count < 2 then return answer; end if;
  me := private.my_rider(p_rider_id);
  update public.weekly_league_entries set weekly_xp = weekly_xp + more where rider_id = me.id and week_start = private.week_of(now());
  if me.learner_id is not null then
    -- 006 allows a change to the XP of a round, and only while this is on.
    perform set_config('mathsride.correcting', 'on', true);
    update public.score_events set xp_awarded = xp_awarded + more where id = p_round_id;
    perform set_config('mathsride.correcting', '', true);
    update public.learner_profiles set total_xp = total_xp + more, weekly_xp = weekly_xp + more where id = me.learner_id;
  end if;
  answer := answer || jsonb_build_object('earned_xp', (answer ->> 'earned_xp')::int + more, 'detour_xp', more);
  update private.rider_rounds set result = answer where round_id = p_round_id;
  return answer;
end $$;

revoke all on function public.complete_quiz_with_detour(int, text, int, int, uuid, int, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.complete_quiz_with_detour(int, text, int, int, uuid, int, uuid, uuid, text) to authenticated;
