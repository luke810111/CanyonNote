-- Trip reports: each visit/expedition to a canyon
CREATE TABLE IF NOT EXISTS trip_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  canyon_id UUID NOT NULL REFERENCES canyons(id) ON DELETE CASCADE,
  trip_date DATE NOT NULL,
  gpx_data TEXT,
  simplified_track JSONB,
  water_level TEXT CHECK (water_level IN ('dry', 'low', 'normal', 'high', 'crazy')),
  v_rating INT CHECK (v_rating >= 1 AND v_rating <= 7),
  a_rating INT CHECK (a_rating >= 1 AND a_rating <= 7),
  t_rating TEXT CHECK (t_rating IN ('I', 'II', 'III', 'IV', 'V', 'VI')),
  distance_km FLOAT8,
  duration_min INT,
  elevation_gain FLOAT8,
  elevation_loss FLOAT8,
  max_elevation FLOAT8,
  min_elevation FLOAT8,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE trip_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read" ON trip_reports FOR SELECT TO anon USING (true);
