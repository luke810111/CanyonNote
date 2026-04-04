-- Add like_count for trip report ranking
-- Add per-trip location overrides for parking/entry/exit
ALTER TABLE trip_reports
  ADD COLUMN IF NOT EXISTS like_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS parking_lat FLOAT8,
  ADD COLUMN IF NOT EXISTS parking_lng FLOAT8,
  ADD COLUMN IF NOT EXISTS entry_lat FLOAT8,
  ADD COLUMN IF NOT EXISTS entry_lng FLOAT8,
  ADD COLUMN IF NOT EXISTS exit_lat FLOAT8,
  ADD COLUMN IF NOT EXISTS exit_lng FLOAT8;

-- Ensure non-negative likes
ALTER TABLE trip_reports
  ADD CONSTRAINT trip_reports_like_count_check CHECK (like_count >= 0);
