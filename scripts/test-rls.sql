-- ============================================================================
-- scripts/test-rls.sql
-- Security verification suite for Dev Learning Hub (run in Supabase SQL Editor
-- or local Postgres inside a rolled-back transaction).
-- ============================================================================

BEGIN;

-- Create a test auth user (triggers handle_new_user)
INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES ('11111111-1111-1111-1111-111111111111', 'attacker@test.local', '{"full_name":"Tester"}')
ON CONFLICT (id) DO NOTHING;

-- Switch into authenticated user context
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

-- Attack 1: Direct UPDATE on user_stats must affect 0 rows / be denied
DO $$
DECLARE v_rows INT;
BEGIN
  UPDATE dev_hub.user_stats SET xp = 999999 WHERE user_id = '11111111-1111-1111-1111-111111111111';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows > 0 THEN
    RAISE EXCEPTION 'SECURITY FAIL: authenticated user updated user_stats directly';
  END IF;
EXCEPTION WHEN insufficient_privilege THEN
  NULL; -- Expected
END $$;

-- Attack 2: Direct INSERT into weekly_leaderboard must fail
DO $$
BEGIN
  INSERT INTO dev_hub.weekly_leaderboard (entry_id, week_key, user_id, tier, display_name, weekly_xp)
  VALUES ('11111111-1111-1111-1111-111111111111', '2026-W50', '11111111-1111-1111-1111-111111111111', 'bronze', 'Hacked', 99999);
  RAISE EXCEPTION 'SECURITY FAIL: direct insert into weekly_leaderboard succeeded';
EXCEPTION WHEN insufficient_privilege THEN
  NULL;
END $$;

-- Attack 3: Direct INSERT into user_achievements must fail
DO $$
BEGIN
  INSERT INTO dev_hub.user_achievements (user_id, badge_code)
  VALUES ('11111111-1111-1111-1111-111111111111', 'fake_badge');
  RAISE EXCEPTION 'SECURITY FAIL: direct insert into user_achievements succeeded';
EXCEPTION WHEN insufficient_privilege THEN
  NULL;
END $$;

-- Attack 4: Idempotent award_learning_event (2nd call with same ref_id grants 0 XP)
DO $$
DECLARE
  r1 RECORD;
  r2 RECORD;
  v_ref TEXT := 'rls-check-' || gen_random_uuid()::text;
BEGIN
  SELECT * INTO r1 FROM dev_hub.award_learning_event('lesson_complete', 'js-30-days', v_ref);
  SELECT * INTO r2 FROM dev_hub.award_learning_event('lesson_complete', 'js-30-days', v_ref);
  IF NOT r1.awarded OR r2.awarded OR r2.xp <> r1.xp THEN
    RAISE EXCEPTION 'SECURITY FAIL: duplicate award_learning_event was not idempotent (r1=%, r2=%)', r1.xp, r2.xp;
  END IF;
END $$;

-- Attack 5: profiles must NOT expose an email column
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'dev_hub' AND table_name = 'profiles' AND column_name = 'email'
  ) THEN
    RAISE EXCEPTION 'PRIVACY FAIL: dev_hub.profiles exposes email column';
  END IF;
END $$;

ROLLBACK;
