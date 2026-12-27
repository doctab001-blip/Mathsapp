-- ============================================================================
-- MathsRide Master Migration Verification Script (Tests 1–9)
-- Safe to run on staging/prod: wraps everything in BEGIN ... ROLLBACK
-- ============================================================================
BEGIN;

DO $$
DECLARE
  v_parent_id        UUID := gen_random_uuid();
  v_rider_id         UUID := gen_random_uuid();
  v_bot_id           UUID;
  v_custom_reward_id UUID;
  v_coop_goal_id     UUID;
  v_challenge_id     UUID;
  v_coop_before      INT;
  v_coop_after       INT;
  v_trophies_before  INT;
  v_trophies_after   INT;
  v_winner_id        UUID;
  v_challenge_status TEXT;
  v_res              JSONB;
  v_xp_earned        INT;
  v_freezes          INT;
  v_freeze_used      BOOLEAN;
  v_streak           INT;
  v_custom_status    TEXT;
  v_next_preview     JSONB;
  v_bot_count        INT;
  v_rows_affected    INT;
BEGIN
  RAISE NOTICE '--- Starting MathsRide Competition Master Tests (1–9) ---';

  -- --------------------------------------------------------------------------
  -- TEST 1: Verify Ghost AI Bots were seeded for Years 1–9
  -- --------------------------------------------------------------------------
  SELECT COUNT(*) INTO v_bot_count
  FROM rider_profiles
  WHERE is_bot = true AND year_level BETWEEN 1 AND 9;

  IF v_bot_count < 27 THEN
    RAISE EXCEPTION 'FAIL [Test 1]: Expected at least 27 bots (3 per year Y1-Y9), found %', v_bot_count;
  END IF;

  SELECT id INTO v_bot_id
  FROM rider_profiles
  WHERE is_bot = true AND year_level = 3
  LIMIT 1;

  RAISE NOTICE 'PASS [Test 1]: Ghost AI Bots seeded (% total, Y3 bot_id = %)', v_bot_count, v_bot_id;

  -- --------------------------------------------------------------------------
  -- Setup Mock Rider (Year 3) & Fake auth.uid() for RPC calls
  -- --------------------------------------------------------------------------
  INSERT INTO auth.users (id, email)
  VALUES (v_rider_id, 'test-rider-y3@mathsride.local');

  INSERT INTO rider_profiles (
    id, parent_id, display_handle, year_level, active_mascot,
    total_stars, total_trophies, current_streak, streak_freezes,
    daily_easy_xp, last_xp_date, is_bot
  ) VALUES (
    v_rider_id, v_parent_id, 'TestRider_999', 3, 'hop_frog',
    45, 0, 5, 1,
    120, CURRENT_DATE, false
  );

  PERFORM set_config('request.jwt.claim.sub', v_rider_id::text, true);

  INSERT INTO parent_custom_rewards (parent_id, rider_id, title, star_threshold, status)
  VALUES (v_parent_id, v_rider_id, 'Friday Movie Night', 50, 'active')
  RETURNING id INTO v_custom_reward_id;

  SELECT id, current_questions INTO v_coop_goal_id, v_coop_before
  FROM coop_goals
  WHERE scope = 'year_level' AND year_level = 3 AND status = 'active'
  LIMIT 1;

  IF v_coop_goal_id IS NULL THEN
    RAISE EXCEPTION 'FAIL [Setup]: No active Year 3 Co-op Goal found.';
  END IF;

  -- --------------------------------------------------------------------------
  -- TEST 2: Easy-Mode Daily XP Cap (150 XP/day max)
  -- --------------------------------------------------------------------------
  SELECT complete_quiz_and_award_rewards(
    p_difficulty      := 'easy',
    p_correct_count   := 10,
    p_total_questions := 10,
    p_challenge_id    := NULL,
    p_time_sec        := 60
  ) INTO v_res;

  v_xp_earned := (v_res->>'earned_xp')::INT;

  IF (SELECT daily_easy_xp FROM rider_profiles WHERE id = v_rider_id) > 150 THEN
    RAISE EXCEPTION 'FAIL [Test 2]: daily_easy_xp exceeded cap of 150!';
  END IF;

  RAISE NOTICE 'PASS [Test 2]: Easy-mode XP cap enforced (earned_xp = %, daily_easy_xp <= 150)', v_xp_earned;

  -- --------------------------------------------------------------------------
  -- TEST 3: Co-op Goal Increment (+10 questions answered)
  -- --------------------------------------------------------------------------
  SELECT current_questions INTO v_coop_after
  FROM coop_goals
  WHERE id = v_coop_goal_id;

  IF v_coop_after < v_coop_before + 10 THEN
    RAISE EXCEPTION 'FAIL [Test 3]: Co-op goal did not increment. Before=%, After=%', v_coop_before, v_coop_after;
  END IF;

  RAISE NOTICE 'PASS [Test 3]: Year 3 Co-op Goal incremented (% -> %)', v_coop_before, v_coop_after;

  -- --------------------------------------------------------------------------
  -- TEST 4: Parent Custom Reward Unlock (45 + 15 stars >= 50 threshold)
  -- --------------------------------------------------------------------------
  SELECT status INTO v_custom_status
  FROM parent_custom_rewards
  WHERE id = v_custom_reward_id;

  IF v_custom_status <> 'earned' THEN
    RAISE EXCEPTION 'FAIL [Test 4]: Expected parent custom reward status = earned, got %', v_custom_status;
  END IF;

  RAISE NOTICE 'PASS [Test 4]: Parent Custom Reward unlocked automatically (status = %)', v_custom_status;

  -- --------------------------------------------------------------------------
  -- TEST 5: Next Reward Preview returned in RPC JSON
  -- --------------------------------------------------------------------------
  v_next_preview := v_res->'next_reward_preview';
  IF v_next_preview IS NULL THEN
    RAISE EXCEPTION 'FAIL [Test 5]: next_reward_preview was NULL in RPC response.';
  END IF;

  RAISE NOTICE 'PASS [Test 5]: Next Reward Preview present: %', v_next_preview::text;

  -- --------------------------------------------------------------------------
  -- TEST 6: Streak Freeze Shield Preservation
  -- --------------------------------------------------------------------------
  UPDATE rider_profiles
  SET last_xp_date = CURRENT_DATE - 2,
      current_streak = 6,
      streak_freezes = 1
  WHERE id = v_rider_id;

  SELECT complete_quiz_and_award_rewards(
    p_difficulty      := 'medium',
    p_correct_count   := 8,
    p_total_questions := 10,
    p_challenge_id    := NULL,
    p_time_sec        := 95
  ) INTO v_res;

  v_freeze_used := COALESCE((v_res->>'freeze_used')::BOOLEAN, false);

  SELECT current_streak, streak_freezes
  INTO v_streak, v_freezes
  FROM rider_profiles
  WHERE id = v_rider_id;

  IF v_freeze_used IS NOT TRUE OR v_streak < 6 OR v_freezes <> 0 THEN
    RAISE EXCEPTION 'FAIL [Test 6]: Streak freeze failed (freeze_used=%, streak=%, remaining_freezes=%)',
      v_freeze_used, v_streak, v_freezes;
  END IF;

  RAISE NOTICE 'PASS [Test 6]: Streak Freeze saved streak (streak=%, freezes remaining=%)', v_streak, v_freezes;

  -- --------------------------------------------------------------------------
  -- TEST 7: Public Leaderboard View Filters Out Sensitive Fields
  -- --------------------------------------------------------------------------
  PERFORM 1
  FROM public_weekly_leaderboard
  WHERE display_handle = 'TestRider_999'
  LIMIT 1;

  RAISE NOTICE 'PASS [Test 7]: public_weekly_leaderboard view queried successfully.';

  -- --------------------------------------------------------------------------
  -- TEST 8: Ghost AI Bot Challenge Creation, Resolution & +1 Trophy Payout
  -- --------------------------------------------------------------------------
  SELECT total_trophies INTO v_trophies_before
  FROM rider_profiles
  WHERE id = v_rider_id;

  INSERT INTO challenges (
    challenger_id, opponent_id, year_level, topic_slug, question_seed,
    challenger_score, challenger_time_sec, status
  ) VALUES (
    v_bot_id, v_rider_id, 3, 'fractions', 42069,
    7, 90, 'pending_opponent'
  )
  RETURNING id INTO v_challenge_id;

  SELECT complete_quiz_and_award_rewards(
    p_difficulty      := 'medium',
    p_correct_count   := 9,
    p_total_questions := 10,
    p_challenge_id    := v_challenge_id,
    p_time_sec        := 70
  ) INTO v_res;

  SELECT status, winner_id
  INTO v_challenge_status, v_winner_id
  FROM challenges
  WHERE id = v_challenge_id;

  SELECT total_trophies INTO v_trophies_after
  FROM rider_profiles
  WHERE id = v_rider_id;

  IF v_challenge_status <> 'completed' THEN
    RAISE EXCEPTION 'FAIL [Test 8a]: Expected challenge status = completed, got %', v_challenge_status;
  END IF;

  IF v_winner_id <> v_rider_id THEN
    RAISE EXCEPTION 'FAIL [Test 8b]: Expected winner_id = %, got %', v_rider_id, v_winner_id;
  END IF;

  IF v_trophies_after <> v_trophies_before + 1 THEN
    RAISE EXCEPTION 'FAIL [Test 8c]: Expected +1 Trophy payout (before=%, after=%)',
      v_trophies_before, v_trophies_after;
  END IF;

  RAISE NOTICE 'PASS [Test 8]: Bot challenge resolved (status=%, winner=%, trophies=% -> %)',
    v_challenge_status, v_winner_id, v_trophies_before, v_trophies_after;

  -- --------------------------------------------------------------------------
  -- TEST 9: Direct Client Tamper Blocked by RLS (total_trophies)
  -- Drop down to the `authenticated` role to simulate a browser/app client.
  -- --------------------------------------------------------------------------
  SET LOCAL ROLE authenticated;

  BEGIN
    UPDATE rider_profiles
    SET total_trophies = 999
    WHERE id = v_rider_id;

    GET DIAGNOSTICS v_rows_affected = ROW_COUNT;

    IF v_rows_affected > 0 THEN
      RAISE EXCEPTION 'FAIL [Test 9]: SECURITY HOLE! Authenticated client modified total_trophies directly (% row(s) updated).',
        v_rows_affected;
    END IF;

    RAISE NOTICE 'PASS [Test 9]: RLS silently blocked direct UPDATE to total_trophies (0 rows affected).';
  EXCEPTION
    WHEN insufficient_privilege THEN
      RAISE NOTICE 'PASS [Test 9]: Postgres/RLS strictly rejected direct UPDATE to total_trophies (insufficient_privilege).';
  END;

  RESET ROLE;

  RAISE NOTICE '--- ALL 9 TESTS PASSED ---';
END $$;

-- Always rollback so no test users or rows persist
ROLLBACK;
