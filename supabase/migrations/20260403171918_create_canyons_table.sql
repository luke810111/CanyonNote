-- Create the canyons table (permanent geographic entities)
CREATE TABLE IF NOT EXISTS canyons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  river_system TEXT,
  description TEXT,
  parking_lat FLOAT8,
  parking_lng FLOAT8,
  entry_lat FLOAT8 NOT NULL,
  entry_lng FLOAT8 NOT NULL,
  exit_lat FLOAT8 NOT NULL,
  exit_lng FLOAT8 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Enable Row Level Security
ALTER TABLE canyons ENABLE ROW LEVEL SECURITY;

-- Allow anonymous users to read all canyons
CREATE POLICY "anon_read" ON canyons
  FOR SELECT
  TO anon
  USING (true);
