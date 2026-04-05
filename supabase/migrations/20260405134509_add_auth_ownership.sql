-- Migration 8: Add auth ownership (profiles table + created_by columns)
-- Supports V1.2.0.0 user authentication & content ownership

-- =============================================================
-- 1. profiles table (mirrors auth.users)
-- =============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Anyone can read profiles
CREATE POLICY "anon_read" ON profiles
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Users can insert their own profile
CREATE POLICY "auth_insert_profiles" ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "auth_update_own_profiles" ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Auto-create profile when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', 'Anonymous')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =============================================================
-- 2. Add created_by to content tables (nullable for seed compat)
-- =============================================================
ALTER TABLE trip_reports
  ADD COLUMN created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE canyons
  ADD COLUMN created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE canyon_waypoints
  ADD COLUMN created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
