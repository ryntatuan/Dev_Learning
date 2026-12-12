CREATE SCHEMA IF NOT EXISTS dev_hub;
SET search_path = dev_hub, public;

-- ============================================================================
-- 0004_fix_rpc_and_title_guard.sql
-- Idempotent upgrade script for already-provisioned databases.
-- Also grants the dev_hub schema/table privileges required by PostgREST.
-- ============================================================================

ALTER TABLE dev_hub.profiles
  ALTER COLUMN active_title SET DEFAULT 'apprentice',
  ALTER COLUMN preferred_lang SET DEFAULT 'en';

DO $$
DECLARE
  v_conname TEXT;
BEGIN
  FOR v_conname IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'dev_hub.profiles'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%preferred_lang%'
  LOOP
    EXECUTE format('ALTER TABLE dev_hub.profiles DROP CONSTRAINT %I', v_conname);
  END LOOP;
END $$;

ALTER TABLE dev_hub.profiles
  ADD CONSTRAINT profiles_preferred_lang_check
  CHECK (preferred_lang IN ('vi', 'en', 'bilingual'));

ALTER TABLE dev_hub.weekly_leaderboard
  ALTER COLUMN active_title SET DEFAULT 'apprentice';

CREATE OR REPLACE FUNCTION dev_hub.validate_profile_title()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = dev_hub, public, pg_temp
AS $$
BEGIN
  IF NEW.active_title NOT IN ('Apprentice', 'apprentice') THEN
    IF NOT EXISTS (
      SELECT 1 FROM dev_hub.user_inventory
      WHERE user_id = NEW.id AND item_code = NEW.active_title
    ) THEN
      RAISE EXCEPTION 'Title "%" not owned by user', NEW.active_title
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- Re-created RPCs so already-provisioned databases receive the validation,
-- daily XP cap, server-side achievements and bot-free league rollover.
-- ============================================================================

CREATE OR REPLACE FUNCTION dev_hub.award_learning_event(
  p_event_type TEXT,
  p_course_id TEXT,
  p_ref_id TEXT
)
RETURNS TABLE (
  awarded BOOLEAN,
  xp INT,
  credits INT,
  level INT,
  current_streak INT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = dev_hub, public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_today DATE := dev_hub.server_today_vn();
  v_week TEXT := to_char(v_today, 'IYYY-"W"IW');
  v_xp_delta INT;
  v_credits_delta INT;
  v_recent_count INT;
  v_today_xp INT;
  v_inserted_id BIGINT;
  v_stats dev_hub.user_stats%ROWTYPE;
  v_new_streak INT;
  v_new_freezes INT;
  v_new_xp INT;
  v_new_level INT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_course_id IS NULL OR length(trim(p_course_id)) = 0 OR char_length(p_course_id) > 64 THEN
    RAISE EXCEPTION 'course_id is invalid' USING ERRCODE = 'invalid_parameter_value';
  END IF;

  IF p_ref_id IS NULL OR length(trim(p_ref_id)) = 0 OR char_length(p_ref_id) > 160 THEN
    RAISE EXCEPTION 'ref_id is invalid' USING ERRCODE = 'invalid_parameter_value';
  END IF;

  CASE p_event_type
    WHEN 'step_read' THEN v_xp_delta := 5; v_credits_delta := 1;
    WHEN 'lesson_complete' THEN v_xp_delta := 25; v_credits_delta := 5;
    WHEN 'challenge_pass' THEN v_xp_delta := 40; v_credits_delta := 10;
    WHEN 'quiz_pass' THEN v_xp_delta := 30; v_credits_delta := 8;
    WHEN 'mistake_review' THEN v_xp_delta := 15; v_credits_delta := 3;
    ELSE
      RAISE EXCEPTION 'Invalid event_type: %', p_event_type USING ERRCODE = 'invalid_parameter_value';
  END CASE;

  SELECT COUNT(*) INTO v_recent_count
  FROM dev_hub.xp_events
  WHERE user_id = v_uid AND created_at > now() - INTERVAL '1 minute';

  IF v_recent_count >= 60 THEN
    RAISE LOG 'reward_anomaly rate_limit_exceeded user=% count=% event_type=%', v_uid, v_recent_count, p_event_type;
    RAISE EXCEPTION 'Too many XP events in 1 minute' USING ERRCODE = 'check_violation';
  END IF;

  SELECT COALESCE(SUM(xp_delta), 0) INTO v_today_xp
  FROM dev_hub.xp_events
  WHERE user_id = v_uid AND event_date = v_today;

  IF v_today_xp + v_xp_delta > 2000 THEN
    RAISE LOG 'reward_anomaly daily_xp_cap user=% today_xp=% event_type=%', v_uid, v_today_xp, p_event_type;
    RAISE EXCEPTION 'Daily XP cap exceeded' USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO dev_hub.xp_events (user_id, event_type, course_id, ref_id, xp_delta, credits_delta, event_date)
  VALUES (v_uid, p_event_type, p_course_id, p_ref_id, v_xp_delta, v_credits_delta, v_today)
  ON CONFLICT (user_id, event_type, ref_id) DO NOTHING
  RETURNING id INTO v_inserted_id;

  SELECT * INTO v_stats FROM dev_hub.user_stats WHERE user_id = v_uid FOR UPDATE;

  IF v_inserted_id IS NULL THEN
    RETURN QUERY SELECT FALSE, v_stats.xp, v_stats.credits, v_stats.level, v_stats.current_streak;
    RETURN;
  END IF;

  v_new_freezes := v_stats.streak_freezes;
  IF v_stats.last_active_date = v_today THEN
    v_new_streak := GREATEST(v_stats.current_streak, 1);
  ELSIF v_stats.last_active_date = v_today - 1 THEN
    v_new_streak := v_stats.current_streak + 1;
  ELSIF v_stats.last_active_date = v_today - 2 AND v_stats.streak_freezes > 0 THEN
    v_new_freezes := v_stats.streak_freezes - 1;
    v_new_streak := v_stats.current_streak + 1;
  ELSE
    v_new_streak := 1;
  END IF;

  v_new_xp := v_stats.xp + v_xp_delta;
  v_new_level := floor(sqrt(v_new_xp / 100.0))::int + 1;

  UPDATE dev_hub.user_stats
  SET
    xp = v_new_xp,
    credits = v_stats.credits + v_credits_delta,
    level = v_new_level,
    current_streak = v_new_streak,
    longest_streak = GREATEST(v_stats.longest_streak, v_new_streak),
    streak_freezes = v_new_freezes,
    last_active_date = v_today,
    updated_at = now()
  WHERE user_id = v_uid;

  INSERT INTO dev_hub.daily_quests (user_id, quest_date, steps_done, challenges_done, quizzes_done)
  VALUES (
    v_uid,
    v_today,
    CASE WHEN p_event_type = 'step_read' THEN 1 ELSE 0 END,
    CASE WHEN p_event_type = 'challenge_pass' THEN 1 ELSE 0 END,
    CASE WHEN p_event_type = 'quiz_pass' THEN 1 ELSE 0 END
  )
  ON CONFLICT (user_id, quest_date) DO UPDATE SET
    steps_done = daily_quests.steps_done + CASE WHEN p_event_type = 'step_read' THEN 1 ELSE 0 END,
    challenges_done = daily_quests.challenges_done + CASE WHEN p_event_type = 'challenge_pass' THEN 1 ELSE 0 END,
    quizzes_done = daily_quests.quizzes_done + CASE WHEN p_event_type = 'quiz_pass' THEN 1 ELSE 0 END;

  IF to_regprocedure('dev_hub.sync_user_weekly_xp(uuid,text,int)') IS NOT NULL THEN
    PERFORM dev_hub.sync_user_weekly_xp(v_uid, v_week, v_xp_delta);
  END IF;

  IF v_new_streak >= 7 THEN
    INSERT INTO dev_hub.user_achievements (user_id, badge_code)
    VALUES (v_uid, 'streak_7') ON CONFLICT DO NOTHING;
  END IF;

  IF p_event_type = 'lesson_complete' THEN
    INSERT INTO dev_hub.user_achievements (user_id, badge_code)
    VALUES (v_uid, 'first_lesson') ON CONFLICT DO NOTHING;

    IF (
      SELECT COUNT(DISTINCT course_id)
      FROM dev_hub.xp_events
      WHERE user_id = v_uid AND course_id IS NOT NULL
    ) >= 2 THEN
      INSERT INTO dev_hub.user_achievements (user_id, badge_code)
      VALUES (v_uid, 'polyglot_2') ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  RETURN QUERY SELECT TRUE, v_new_xp, v_stats.credits + v_credits_delta, v_new_level, v_new_streak;
END;
$$;

CREATE OR REPLACE FUNCTION dev_hub.submit_quiz_attempt(
  p_course_id TEXT,
  p_lesson_id TEXT,
  p_correct INT,
  p_total INT,
  p_mistakes JSONB DEFAULT '[]'::jsonb
)
RETURNS TABLE (awarded BOOLEAN, xp INT, credits INT, level INT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = dev_hub, public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_today DATE := dev_hub.server_today_vn();
  v_m JSONB;
  v_award RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_total IS NULL OR p_total <= 0 OR p_correct IS NULL OR p_correct < 0 OR p_correct > p_total THEN
    RAISE EXCEPTION 'Invalid quiz score bounds' USING ERRCODE = 'invalid_parameter_value';
  END IF;

  FOR v_m IN SELECT * FROM jsonb_array_elements(COALESCE(p_mistakes, '[]'::jsonb))
  LOOP
    INSERT INTO dev_hub.user_mistakes (
      user_id, course_id, lesson_id, question_id,
      question_snapshot, correct_option_id, last_wrong_option_id,
      stage, fail_count, next_review_date, mastered, updated_at
    )
    VALUES (
      v_uid,
      p_course_id,
      p_lesson_id,
      v_m ->> 'question_id',
      COALESCE(v_m -> 'question_snapshot', '{}'::jsonb),
      v_m ->> 'correct_option_id',
      v_m ->> 'wrong_option_id',
      1,
      1,
      v_today + 1,
      FALSE,
      now()
    )
    ON CONFLICT (user_id, course_id, question_id) DO UPDATE SET
      last_wrong_option_id = EXCLUDED.last_wrong_option_id,
      stage = 1,
      fail_count = user_mistakes.fail_count + 1,
      next_review_date = v_today + 1,
      mastered = FALSE,
      updated_at = now();
  END LOOP;

  IF p_total > 0 AND (p_correct::numeric / p_total) >= 0.8 THEN
    SELECT * INTO v_award FROM dev_hub.award_learning_event('quiz_pass', p_course_id, p_course_id || ':' || p_lesson_id);
    RETURN QUERY SELECT v_award.awarded, v_award.xp, v_award.credits, v_award.level;
    RETURN;
  END IF;

  RETURN QUERY
    SELECT FALSE, s.xp, s.credits, s.level FROM dev_hub.user_stats s WHERE s.user_id = v_uid;
END;
$$;

CREATE OR REPLACE FUNCTION dev_hub.ensure_week_rollover(p_current_week TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = dev_hub, public, pg_temp
AS $$
DECLARE
  v_prev RECORD;
  v_tiers TEXT[] := ARRAY['bronze', 'silver', 'gold', 'diamond', 'master'];
  v_tier TEXT;
  v_i INT;
  v_base_xp INT;
  v_names TEXT[] := ARRAY['Ada', 'Linus', 'Grace', 'Ken', 'Margaret', 'Guido', 'Bjarne', 'Yukihiro'];
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('dev_learning_hub_week_rollover'));

  FOR v_prev IN
    SELECT week_key FROM dev_hub.league_weeks
    WHERE week_key < p_current_week AND settled = FALSE
    ORDER BY week_key ASC
  LOOP
    WITH ranked AS (
      SELECT
        entry_id,
        user_id,
        tier,
        weekly_xp,
        is_bot,
        ROW_NUMBER() OVER (PARTITION BY tier, cohort_id ORDER BY weekly_xp DESC, updated_at ASC) AS rk,
        COUNT(*) OVER (PARTITION BY tier, cohort_id) AS cohort_size
      FROM dev_hub.weekly_leaderboard
      WHERE week_key = v_prev.week_key
        AND is_bot = FALSE
    ),
    real_updates AS (
      SELECT
        user_id,
        tier,
        rk,
        cohort_size,
        CASE
          WHEN rk <= 10 AND weekly_xp > 0 THEN
            CASE tier
              WHEN 'bronze' THEN 'silver'
              WHEN 'silver' THEN 'gold'
              WHEN 'gold' THEN 'diamond'
              WHEN 'diamond' THEN 'master'
              ELSE 'master'
            END
          WHEN (rk > GREATEST(cohort_size - 5, 10) OR weekly_xp = 0) THEN
            CASE tier
              WHEN 'master' THEN 'diamond'
              WHEN 'diamond' THEN 'gold'
              WHEN 'gold' THEN 'silver'
              WHEN 'silver' THEN 'bronze'
              ELSE 'bronze'
            END
          ELSE tier
        END AS next_tier
      FROM ranked
      WHERE is_bot = FALSE AND user_id IS NOT NULL
    )
    UPDATE dev_hub.user_stats s
    SET league_tier = r.next_tier, updated_at = now()
    FROM real_updates r
    WHERE s.user_id = r.user_id;

    INSERT INTO dev_hub.user_achievements (user_id, badge_code, metadata)
    SELECT
      user_id,
      'weekly_top3_' || v_prev.week_key,
      jsonb_build_object('week', v_prev.week_key, 'tier', tier, 'rank', rk)
    FROM (
      SELECT
        user_id, tier, is_bot, weekly_xp,
        ROW_NUMBER() OVER (PARTITION BY tier, cohort_id ORDER BY weekly_xp DESC, updated_at ASC) AS rk
      FROM dev_hub.weekly_leaderboard
      WHERE week_key = v_prev.week_key
        AND is_bot = FALSE
    ) t
    WHERE user_id IS NOT NULL AND weekly_xp > 0 AND rk <= 3
    ON CONFLICT DO NOTHING;

    UPDATE dev_hub.league_weeks
    SET settled = TRUE, settled_at = now()
    WHERE week_key = v_prev.week_key;
  END LOOP;

  INSERT INTO dev_hub.league_weeks (week_key)
  VALUES (p_current_week)
  ON CONFLICT (week_key) DO NOTHING;

  IF NOT EXISTS (SELECT 1 FROM dev_hub.weekly_leaderboard WHERE week_key = p_current_week AND is_bot = TRUE) THEN
    FOREACH v_tier IN ARRAY v_tiers LOOP
      v_base_xp := CASE v_tier
        WHEN 'bronze' THEN 60
        WHEN 'silver' THEN 140
        WHEN 'gold' THEN 240
        WHEN 'diamond' THEN 380
        ELSE 520
      END;
      FOR v_i IN 1..8 LOOP
        INSERT INTO dev_hub.weekly_leaderboard (
          entry_id, week_key, user_id, cohort_id, tier, display_name, active_title, weekly_xp, is_bot
        )
        VALUES (
          'pacer_' || v_tier || '_' || v_i,
          p_current_week,
          NULL,
          1,
          v_tier,
          v_names[v_i] || ' [Pacer]',
          'Pacer',
          v_base_xp + (v_i * 25),
          TRUE
        )
        ON CONFLICT (entry_id, week_key) DO NOTHING;
      END LOOP;
    END LOOP;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION dev_hub.award_learning_event(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION dev_hub.award_learning_event(TEXT, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION dev_hub.submit_quiz_attempt(TEXT, TEXT, INT, INT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION dev_hub.submit_quiz_attempt(TEXT, TEXT, INT, INT, JSONB) TO authenticated;

REVOKE ALL ON FUNCTION dev_hub.ensure_week_rollover(TEXT) FROM PUBLIC, anon, authenticated;

-- Backfill badges that were previously only granted client-side.
INSERT INTO dev_hub.user_achievements (user_id, badge_code)
SELECT user_id, 'first_lesson'
FROM dev_hub.xp_events
WHERE event_type = 'lesson_complete'
ON CONFLICT DO NOTHING;

INSERT INTO dev_hub.user_achievements (user_id, badge_code)
SELECT user_id, 'polyglot_2'
FROM dev_hub.xp_events
WHERE course_id IS NOT NULL
GROUP BY user_id
HAVING COUNT(DISTINCT course_id) >= 2
ON CONFLICT DO NOTHING;

-- Trigger functions are only invoked by PostgreSQL; no client EXECUTE needed.
REVOKE ALL ON FUNCTION dev_hub.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION dev_hub.validate_profile_title() FROM PUBLIC, anon, authenticated;

-- PostgREST connects as `authenticator` then SET ROLE authenticated; both need schema USAGE.
DO $$
DECLARE
  r TEXT;
BEGIN
  FOREACH r IN ARRAY ARRAY['authenticator', 'authenticated', 'service_role'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('GRANT USAGE ON SCHEMA dev_hub TO %I', r);
    END IF;
  END LOOP;
END $$;

GRANT USAGE ON SCHEMA dev_hub TO anon;
GRANT SELECT ON ALL TABLES IN SCHEMA dev_hub TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA dev_hub
  GRANT SELECT ON TABLES TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA dev_hub TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA dev_hub TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA dev_hub
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA dev_hub
  GRANT USAGE, SELECT ON SEQUENCES TO authenticated;

-- `service_role` is server-only (bypasses RLS); keep full access for admin jobs.
GRANT ALL ON ALL TABLES IN SCHEMA dev_hub TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA dev_hub TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA dev_hub TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA dev_hub
  GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA dev_hub
  GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA dev_hub
  GRANT ALL ON FUNCTIONS TO service_role;

-- Remember to add `dev_hub` to Supabase → Project Settings → API → Exposed schemas.

