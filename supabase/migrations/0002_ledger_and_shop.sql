CREATE SCHEMA IF NOT EXISTS dev_hub;
SET search_path = dev_hub, public;

-- ============================================================================
-- 0002_ledger_and_shop.sql
-- Immutable XP ledger, anomaly logging (from 2.Education/0020), quests, shop,
-- achievements, and server-authoritative RPCs.
-- ============================================================================

-- 1. Immutable XP & Credits ledger (client SELECT-only)
CREATE TABLE IF NOT EXISTS dev_hub.xp_events (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES dev_hub.profiles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'step_read', 'lesson_complete', 'challenge_pass', 'quiz_pass', 'mistake_review', 'daily_chest'
  )),
  course_id TEXT,
  ref_id TEXT NOT NULL,
  xp_delta INT NOT NULL CHECK (xp_delta > 0 AND xp_delta <= 100),
  credits_delta INT NOT NULL DEFAULT 0 CHECK (credits_delta >= 0 AND credits_delta <= 50),
  event_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, event_type, ref_id)
);

CREATE INDEX IF NOT EXISTS xp_events_heatmap_idx
  ON dev_hub.xp_events (user_id, event_date DESC);

ALTER TABLE dev_hub.xp_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "xp_events_select_own" ON dev_hub.xp_events;
CREATE POLICY "xp_events_select_own" ON dev_hub.xp_events
  FOR SELECT USING (auth.uid() = user_id);

-- 2. Reward anomaly log (no client policies; internal/RPC write only)
CREATE TABLE IF NOT EXISTS dev_hub.reward_anomalies (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES dev_hub.profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  detail JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE dev_hub.reward_anomalies ENABLE ROW LEVEL SECURITY;

-- 3. Daily Quests (client SELECT-only)
CREATE TABLE IF NOT EXISTS dev_hub.daily_quests (
  user_id UUID NOT NULL REFERENCES dev_hub.profiles(id) ON DELETE CASCADE,
  quest_date DATE NOT NULL,
  steps_done INT NOT NULL DEFAULT 0,
  challenges_done INT NOT NULL DEFAULT 0,
  quizzes_done INT NOT NULL DEFAULT 0,
  chest_claimed BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (user_id, quest_date)
);

ALTER TABLE dev_hub.daily_quests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "daily_quests_select_own" ON dev_hub.daily_quests;
CREATE POLICY "daily_quests_select_own" ON dev_hub.daily_quests
  FOR SELECT USING (auth.uid() = user_id);

-- 4. User Inventory & Achievements (client SELECT-only)
CREATE TABLE IF NOT EXISTS dev_hub.user_inventory (
  user_id UUID NOT NULL REFERENCES dev_hub.profiles(id) ON DELETE CASCADE,
  item_code TEXT NOT NULL,
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_code)
);

ALTER TABLE dev_hub.user_inventory ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "inventory_select_own" ON dev_hub.user_inventory;
CREATE POLICY "inventory_select_own" ON dev_hub.user_inventory
  FOR SELECT USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS dev_hub.user_achievements (
  user_id UUID NOT NULL REFERENCES dev_hub.profiles(id) ON DELETE CASCADE,
  badge_code TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, badge_code)
);

ALTER TABLE dev_hub.user_achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "achievements_select_all" ON dev_hub.user_achievements;
CREATE POLICY "achievements_select_all" ON dev_hub.user_achievements
  FOR SELECT USING (true);

-- Guard profiles.active_title so user can only equip owned titles (or 'Apprentice')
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

DROP TRIGGER IF EXISTS trg_validate_profile_title ON dev_hub.profiles;
CREATE TRIGGER trg_validate_profile_title
  BEFORE UPDATE ON dev_hub.profiles
  FOR EACH ROW EXECUTE FUNCTION dev_hub.validate_profile_title();

-- Helper: server local date in Asia/Ho_Chi_Minh
CREATE OR REPLACE FUNCTION dev_hub.server_today_vn()
RETURNS DATE
LANGUAGE sql
STABLE
AS $$
  SELECT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
$$;

-- RPC 1: award_learning_event (idempotent via xp_events UNIQUE)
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

  -- Server-authoritative reward schedule
  CASE p_event_type
    WHEN 'step_read' THEN v_xp_delta := 5; v_credits_delta := 1;
    WHEN 'lesson_complete' THEN v_xp_delta := 25; v_credits_delta := 5;
    WHEN 'challenge_pass' THEN v_xp_delta := 40; v_credits_delta := 10;
    WHEN 'quiz_pass' THEN v_xp_delta := 30; v_credits_delta := 8;
    WHEN 'mistake_review' THEN v_xp_delta := 15; v_credits_delta := 3;
    ELSE
      RAISE EXCEPTION 'Invalid event_type: %', p_event_type USING ERRCODE = 'invalid_parameter_value';
  END CASE;

  -- Rate limit check (<= 60 events/min)
  SELECT COUNT(*) INTO v_recent_count
  FROM dev_hub.xp_events
  WHERE user_id = v_uid AND created_at > now() - INTERVAL '1 minute';

  IF v_recent_count >= 60 THEN
    -- Log outside rollbackable transaction via PostgreSQL server log as well
    RAISE LOG 'reward_anomaly rate_limit_exceeded user=% count=% event_type=%', v_uid, v_recent_count, p_event_type;
    RAISE EXCEPTION 'Too many XP events in 1 minute' USING ERRCODE = 'check_violation';
  END IF;

  -- Daily XP cap (2,000 XP/day) to prevent scripted farming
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

  -- Compute streak with optional Streak Freeze recovery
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

  -- Update Daily Quests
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

  -- Sync weekly leaderboard if migration 0003 has created the function
  IF to_regprocedure('dev_hub.sync_user_weekly_xp(uuid,text,int)') IS NOT NULL THEN
    PERFORM dev_hub.sync_user_weekly_xp(v_uid, v_week, v_xp_delta);
  END IF;

  -- Server-evaluated milestone achievements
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

-- RPC 2: claim_daily_chest
CREATE OR REPLACE FUNCTION dev_hub.claim_daily_chest()
RETURNS TABLE (xp INT, credits INT, level INT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = dev_hub, public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_today DATE := dev_hub.server_today_vn();
  v_week TEXT := to_char(v_today, 'IYYY-"W"IW');
  v_q dev_hub.daily_quests%ROWTYPE;
  v_stats dev_hub.user_stats%ROWTYPE;
  v_new_xp INT;
  v_new_level INT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_q FROM dev_hub.daily_quests
  WHERE user_id = v_uid AND quest_date = v_today FOR UPDATE;

  IF NOT FOUND OR v_q.chest_claimed THEN
    RAISE EXCEPTION 'Daily chest already claimed or no quests started today' USING ERRCODE = 'check_violation';
  END IF;

  IF v_q.steps_done < 3 OR (v_q.challenges_done < 1 AND v_q.quizzes_done < 1) THEN
    RAISE EXCEPTION 'Daily quest criteria not met yet' USING ERRCODE = 'check_violation';
  END IF;

  UPDATE dev_hub.daily_quests SET chest_claimed = TRUE WHERE user_id = v_uid AND quest_date = v_today;

  INSERT INTO dev_hub.xp_events (user_id, event_type, course_id, ref_id, xp_delta, credits_delta, event_date)
  VALUES (v_uid, 'daily_chest', NULL, v_today::text, 60, 25, v_today)
  ON CONFLICT DO NOTHING;

  SELECT * INTO v_stats FROM dev_hub.user_stats WHERE user_id = v_uid FOR UPDATE;
  v_new_xp := v_stats.xp + 60;
  v_new_level := floor(sqrt(v_new_xp / 100.0))::int + 1;

  UPDATE dev_hub.user_stats
  SET xp = v_new_xp, credits = v_stats.credits + 25, level = v_new_level, updated_at = now()
  WHERE user_id = v_uid;

  IF to_regprocedure('dev_hub.sync_user_weekly_xp(uuid,text,int)') IS NOT NULL THEN
    PERFORM dev_hub.sync_user_weekly_xp(v_uid, v_week, 60);
  END IF;

  RETURN QUERY SELECT v_new_xp, v_stats.credits + 25, v_new_level;
END;
$$;

-- RPC 3: purchase_shop_item
CREATE OR REPLACE FUNCTION dev_hub.purchase_shop_item(p_item_code TEXT)
RETURNS TABLE (credits INT, streak_freezes INT, item_code TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = dev_hub, public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_price INT;
  v_stats dev_hub.user_stats%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  CASE p_item_code
    WHEN 'streak_freeze' THEN v_price := 40;
    WHEN 'title_js_ninja' THEN v_price := 100;
    WHEN 'title_ba_architect' THEN v_price := 100;
    WHEN 'title_bug_hunter' THEN v_price := 120;
    WHEN 'title_polyglot' THEN v_price := 150;
    WHEN 'title_system_thinker' THEN v_price := 200;
    ELSE
      RAISE EXCEPTION 'Unknown shop item: %', p_item_code USING ERRCODE = 'invalid_parameter_value';
  END CASE;

  SELECT * INTO v_stats FROM dev_hub.user_stats WHERE user_id = v_uid FOR UPDATE;

  IF v_stats.credits < v_price THEN
    RAISE EXCEPTION 'Insufficient credits' USING ERRCODE = 'check_violation';
  END IF;

  IF p_item_code = 'streak_freeze' THEN
    IF v_stats.streak_freezes >= 2 THEN
      RAISE EXCEPTION 'Maximum 2 streak freezes allowed' USING ERRCODE = 'check_violation';
    END IF;
    UPDATE dev_hub.user_stats
    SET credits = v_stats.credits - v_price, streak_freezes = v_stats.streak_freezes + 1, updated_at = now()
    WHERE user_id = v_uid;
    RETURN QUERY SELECT v_stats.credits - v_price, v_stats.streak_freezes + 1, p_item_code;
    RETURN;
  END IF;

  IF EXISTS (SELECT 1 FROM dev_hub.user_inventory WHERE user_id = v_uid AND user_inventory.item_code = p_item_code) THEN
    RAISE EXCEPTION 'Title already owned' USING ERRCODE = 'check_violation';
  END IF;

  UPDATE dev_hub.user_stats
  SET credits = v_stats.credits - v_price, updated_at = now()
  WHERE user_id = v_uid;

  INSERT INTO dev_hub.user_inventory (user_id, item_code) VALUES (v_uid, p_item_code);

  RETURN QUERY SELECT v_stats.credits - v_price, v_stats.streak_freezes, p_item_code;
END;
$$;

-- RPC 4: submit_quiz_attempt (records mistakes for SRS & awards quiz_pass if >= 80%)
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

REVOKE ALL ON FUNCTION dev_hub.award_learning_event(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION dev_hub.award_learning_event(TEXT, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION dev_hub.claim_daily_chest() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION dev_hub.claim_daily_chest() TO authenticated;

REVOKE ALL ON FUNCTION dev_hub.purchase_shop_item(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION dev_hub.purchase_shop_item(TEXT) TO authenticated;

REVOKE ALL ON FUNCTION dev_hub.submit_quiz_attempt(TEXT, TEXT, INT, INT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION dev_hub.submit_quiz_attempt(TEXT, TEXT, INT, INT, JSONB) TO authenticated;
