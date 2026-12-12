-- ============================================================================
-- 0003_leagues_rollover.sql
-- Weekly leaderboard with (entry_id, week_key) PK, cohort support, and
-- idempotent lazy rollover.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.league_weeks (
  week_key TEXT PRIMARY KEY,
  settled BOOLEAN NOT NULL DEFAULT FALSE,
  settled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.league_weeks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "league_weeks_select_all" ON public.league_weeks;
CREATE POLICY "league_weeks_select_all" ON public.league_weeks FOR SELECT USING (true);

CREATE TABLE IF NOT EXISTS public.weekly_leaderboard (
  entry_id TEXT NOT NULL,
  week_key TEXT NOT NULL REFERENCES public.league_weeks(week_key) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  cohort_id INT NOT NULL DEFAULT 1,
  tier TEXT NOT NULL CHECK (tier IN ('bronze', 'silver', 'gold', 'diamond', 'master')),
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  active_title TEXT NOT NULL DEFAULT 'Apprentice',
  weekly_xp INT NOT NULL DEFAULT 0 CHECK (weekly_xp >= 0),
  is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (entry_id, week_key),
  CHECK (is_bot OR user_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS weekly_leaderboard_rank_idx
  ON public.weekly_leaderboard (week_key, tier, cohort_id, weekly_xp DESC, updated_at ASC);

ALTER TABLE public.weekly_leaderboard ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "weekly_leaderboard_select_all" ON public.weekly_leaderboard;
CREATE POLICY "weekly_leaderboard_select_all" ON public.weekly_leaderboard FOR SELECT USING (true);

CREATE OR REPLACE FUNCTION public.ensure_week_rollover(p_current_week TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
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

  -- 1. Settle any previous unsettled weeks idempotently
  FOR v_prev IN
    SELECT week_key FROM public.league_weeks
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
      FROM public.weekly_leaderboard
      WHERE week_key = v_prev.week_key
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
    UPDATE public.user_stats s
    SET league_tier = r.next_tier, updated_at = now()
    FROM real_updates r
    WHERE s.user_id = r.user_id;

    INSERT INTO public.user_achievements (user_id, badge_code, metadata)
    SELECT
      user_id,
      'weekly_top3_' || v_prev.week_key,
      jsonb_build_object('week', v_prev.week_key, 'tier', tier, 'rank', rk)
    FROM (
      SELECT
        user_id, tier, is_bot, weekly_xp,
        ROW_NUMBER() OVER (PARTITION BY tier, cohort_id ORDER BY weekly_xp DESC, updated_at ASC) AS rk
      FROM public.weekly_leaderboard
      WHERE week_key = v_prev.week_key
    ) t
    WHERE is_bot = FALSE AND user_id IS NOT NULL AND weekly_xp > 0 AND rk <= 3
    ON CONFLICT DO NOTHING;

    UPDATE public.league_weeks
    SET settled = TRUE, settled_at = now()
    WHERE week_key = v_prev.week_key;
  END LOOP;

  -- 2. Ensure current week exists & seed [Pacer] bots if freshly created
  INSERT INTO public.league_weeks (week_key)
  VALUES (p_current_week)
  ON CONFLICT (week_key) DO NOTHING;

  IF NOT EXISTS (SELECT 1 FROM public.weekly_leaderboard WHERE week_key = p_current_week AND is_bot = TRUE) THEN
    FOREACH v_tier IN ARRAY v_tiers LOOP
      v_base_xp := CASE v_tier
        WHEN 'bronze' THEN 60
        WHEN 'silver' THEN 140
        WHEN 'gold' THEN 240
        WHEN 'diamond' THEN 380
        ELSE 520
      END;
      FOR v_i IN 1..8 LOOP
        INSERT INTO public.weekly_leaderboard (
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

CREATE OR REPLACE FUNCTION public.sync_user_weekly_xp(
  p_user_id UUID,
  p_week_key TEXT,
  p_xp_delta INT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prof public.profiles%ROWTYPE;
  v_stats public.user_stats%ROWTYPE;
BEGIN
  PERFORM public.ensure_week_rollover(p_week_key);

  SELECT * INTO v_prof FROM public.profiles WHERE id = p_user_id;
  SELECT * INTO v_stats FROM public.user_stats WHERE user_id = p_user_id;

  INSERT INTO public.weekly_leaderboard (
    entry_id, week_key, user_id, cohort_id, tier, display_name, avatar_url, active_title, weekly_xp, is_bot, updated_at
  )
  VALUES (
    p_user_id::text,
    p_week_key,
    p_user_id,
    1,
    v_stats.league_tier,
    v_prof.display_name,
    v_prof.avatar_url,
    v_prof.active_title,
    GREATEST(p_xp_delta, 0),
    FALSE,
    now()
  )
  ON CONFLICT (entry_id, week_key) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    avatar_url = EXCLUDED.avatar_url,
    active_title = EXCLUDED.active_title,
    weekly_xp = weekly_leaderboard.weekly_xp + GREATEST(p_xp_delta, 0),
    updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_week_rollover(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_user_weekly_xp(UUID, TEXT, INT) FROM PUBLIC, anon, authenticated;
