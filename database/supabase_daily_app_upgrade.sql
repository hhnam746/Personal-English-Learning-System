-- ====================================================================
-- VOP Recall — Daily App Comprehensive Upgrade Migration
-- Target: Supabase Cloud PostgreSQL (rylqsmypijhxstcqscur)
-- Safe & Idempotent: Can be re-run without breaking existing rows
-- ====================================================================

-- 1. Extend exercise_type ENUM outside explicit transaction block
-- (PostgreSQL requires ALTER TYPE ... ADD VALUE outside multi-statement BEGIN/COMMIT on older PG versions)
DO $$ BEGIN
    ALTER TYPE exercise_type ADD VALUE IF NOT EXISTS 'picture_quiz';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TYPE exercise_type ADD VALUE IF NOT EXISTS 'word_scramble';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TYPE exercise_type ADD VALUE IF NOT EXISTS 'speech_check';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

BEGIN;

-- 2. Extend learning_progress with FSRS-lite & Leech ("hay quên") columns
ALTER TABLE learning_progress
  ADD COLUMN IF NOT EXISTS meaning_id uuid REFERENCES vocabulary_meanings(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS ease_factor numeric(4,2) NOT NULL DEFAULT 2.50,
  ADD COLUMN IF NOT EXISTS interval_hours integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reps integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS lapses integer NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS ix_learning_progress_user_lapses
  ON learning_progress(user_id, lapses)
  WHERE lapses >= 3 AND is_suspended = false;

-- 3. Create user_daily_profiles table (Daily Goal, XP, Streak Shield)
CREATE TABLE IF NOT EXISTS user_daily_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_goal_words integer NOT NULL DEFAULT 10,
  xp_total integer NOT NULL DEFAULT 0,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  streak_freezes integer NOT NULL DEFAULT 1,
  last_study_date date,
  reminder_hour smallint NOT NULL DEFAULT 20,
  preferred_language varchar(10) NOT NULL DEFAULT 'en',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (daily_goal_words BETWEEN 1 AND 200),
  CHECK (streak_freezes BETWEEN 0 AND 5),
  CHECK (reminder_hour BETWEEN 0 AND 23)
);

ALTER TABLE user_daily_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can only access their own daily profile" ON user_daily_profiles;
CREATE POLICY "Users can only access their own daily profile"
  ON user_daily_profiles
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. Create daily_activity_logs table (Daily heatmap, accuracy & XP history)
CREATE TABLE IF NOT EXISTS daily_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  study_date date NOT NULL,
  words_reviewed integer NOT NULL DEFAULT 0,
  words_learned integer NOT NULL DEFAULT 0,
  correct_count integer NOT NULL DEFAULT 0,
  total_count integer NOT NULL DEFAULT 0,
  flashcard_reviews integer NOT NULL DEFAULT 0,
  completed_sessions integer NOT NULL DEFAULT 0,
  xp_earned integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_daily_activity_user_date
  ON daily_activity_logs(user_id, study_date);

CREATE INDEX IF NOT EXISTS ix_daily_activity_user_date_desc
  ON daily_activity_logs(user_id, study_date DESC);

ALTER TABLE daily_activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can only access their own daily activity logs" ON daily_activity_logs;
CREATE POLICY "Users can only access their own daily activity logs"
  ON daily_activity_logs
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

COMMIT;
