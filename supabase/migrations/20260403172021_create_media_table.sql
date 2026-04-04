-- Media: photos/videos (reserved for P1, not used in P0)
CREATE TABLE IF NOT EXISTS media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_report_id UUID NOT NULL REFERENCES trip_reports(id) ON DELETE CASCADE,
  waypoint_id UUID REFERENCES canyon_waypoints(id) ON DELETE SET NULL,
  file_path TEXT,
  file_type TEXT,
  lat FLOAT8,
  lng FLOAT8,
  taken_at TIMESTAMPTZ,
  caption TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE media ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read" ON media FOR SELECT TO anon USING (true);
