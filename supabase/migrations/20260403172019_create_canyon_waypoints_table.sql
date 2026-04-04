-- Canyon waypoints: permanent landmarks (waterfalls, pools, rappel points)
CREATE TABLE IF NOT EXISTS canyon_waypoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  canyon_id UUID NOT NULL REFERENCES canyons(id) ON DELETE CASCADE,
  lat FLOAT8 NOT NULL,
  lng FLOAT8 NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('waterfall', 'pool', 'rappel', 'entry', 'exit', 'danger', 'photo_spot')),
  name TEXT,
  description TEXT,
  elevation FLOAT8,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE canyon_waypoints ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read" ON canyon_waypoints FOR SELECT TO anon USING (true);
