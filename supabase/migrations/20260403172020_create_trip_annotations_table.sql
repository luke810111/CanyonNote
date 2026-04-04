-- Trip annotations: temporary observations per visit
CREATE TABLE IF NOT EXISTS trip_annotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_report_id UUID NOT NULL REFERENCES trip_reports(id) ON DELETE CASCADE,
  lat FLOAT8 NOT NULL,
  lng FLOAT8 NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('obstacle', 'danger', 'collapse', 'fallen_tree', 'new_feature', 'note')),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE trip_annotations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read" ON trip_annotations FOR SELECT TO anon USING (true);
