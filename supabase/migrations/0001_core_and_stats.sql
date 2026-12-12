CREATE SCHEMA IF NOT EXISTS dev_hub;
SET search_path = dev_hub, public;

-- ============================================================================
-- 0001_core_and_stats.sql
-- Core identity, server-protected stats, per-course progress & spaced repetition
-- ============================================================================

-- 1. Public profile (NO email/PII; user can update display_name, avatar_url, active_title, preferred_lang)
CREATE TABLE IF NOT EXISTS dev_hub.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT 'Learner' CHECK (char_length(display_name) BETWEEN 1 AND 40),
  avatar_url TEXT,
  active_title TEXT NOT NULL DEFAULT 'apprentice',
  preferred_lang TEXT NOT NULL DEFAULT 'en' CHECK (preferred_lang IN ('vi', 'en', 'bilingual')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE dev_hub.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_all" ON dev_hub.profiles;
CREATE POLICY "profiles_select_all" ON dev_hub.profiles
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON dev_hub.profiles;
CREATE POLICY "profiles_insert_own" ON dev_hub.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON dev_hub.profiles;
CREATE POLICY "profiles_update_own" ON dev_hub.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- 2. Server-authoritative stats (Client SELECT-only; NO INSERT/UPDATE/DELETE policies)
CREATE TABLE IF NOT EXISTS dev_hub.user_stats (
  user_id UUID PRIMARY KEY REFERENCES dev_hub.profiles(id) ON DELETE CASCADE,
  xp INT NOT NULL DEFAULT 0 CHECK (xp >= 0),
  credits INT NOT NULL DEFAULT 0 CHECK (credits >= 0),
  level INT NOT NULL DEFAULT 1 CHECK (level >= 1),
  league_tier TEXT NOT NULL DEFAULT 'bronze'
    CHECK (league_tier IN ('bronze', 'silver', 'gold', 'diamond', 'master')),
  current_streak INT NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INT NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  streak_freezes INT NOT NULL DEFAULT 0 CHECK (streak_freezes BETWEEN 0 AND 2),
  last_active_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE dev_hub.user_stats ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_stats_select_all" ON dev_hub.user_stats;
CREATE POLICY "user_stats_select_all" ON dev_hub.user_stats
  FOR SELECT USING (true);

-- 3. Per-course learning progress (Owner read/write)
CREATE TABLE IF NOT EXISTS dev_hub.user_course_progress (
  user_id UUID NOT NULL REFERENCES dev_hub.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL,
  current_lesson_id TEXT,
  completed_lessons JSONB NOT NULL DEFAULT '[]'::jsonb,
  step_progress JSONB NOT NULL DEFAULT '{}'::jsonb,
  completed_steps JSONB NOT NULL DEFAULT '{}'::jsonb,
  completed_exercises JSONB NOT NULL DEFAULT '[]'::jsonb,
  quiz_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes JSONB NOT NULL DEFAULT '{}'::jsonb,
  bookmarks JSONB NOT NULL DEFAULT '[]'::jsonb,
  saved_code JSONB NOT NULL DEFAULT '{}'::jsonb,
  capstone_milestones JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, course_id)
);

ALTER TABLE dev_hub.user_course_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "progress_own_all" ON dev_hub.user_course_progress;
CREATE POLICY "progress_own_all" ON dev_hub.user_course_progress
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 4. Mistake notebook for spaced repetition (TEXT canonical option ID)
CREATE TABLE IF NOT EXISTS dev_hub.user_mistakes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES dev_hub.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  question_snapshot JSONB NOT NULL,
  correct_option_id TEXT NOT NULL,
  last_wrong_option_id TEXT,
  stage INT NOT NULL DEFAULT 1 CHECK (stage BETWEEN 1 AND 5),
  fail_count INT NOT NULL DEFAULT 1 CHECK (fail_count >= 1),
  next_review_date DATE NOT NULL,
  mastered BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id, question_id)
);

CREATE INDEX IF NOT EXISTS user_mistakes_due_idx
  ON dev_hub.user_mistakes (user_id, mastered, next_review_date);

ALTER TABLE dev_hub.user_mistakes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mistakes_own_all" ON dev_hub.user_mistakes;
CREATE POLICY "mistakes_own_all" ON dev_hub.user_mistakes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 5. Bootstrap profile + user_stats automatically on new auth user signup
CREATE OR REPLACE FUNCTION dev_hub.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = dev_hub, public, pg_temp
AS $$
DECLARE
  v_name TEXT;
BEGIN
  v_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'name'), ''),
    'Learner'
  );
  v_name := LEFT(v_name, 40);

  INSERT INTO dev_hub.profiles (id, display_name, avatar_url)
  VALUES (NEW.id, v_name, NEW.raw_user_meta_data ->> 'avatar_url')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO dev_hub.user_stats (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_dev_hub ON auth.users;
CREATE TRIGGER on_auth_user_created_dev_hub
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION dev_hub.handle_new_user();
