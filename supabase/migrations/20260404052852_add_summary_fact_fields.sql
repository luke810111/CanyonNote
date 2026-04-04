-- Add summary fact fields to trip_reports
ALTER TABLE trip_reports
  ADD COLUMN IF NOT EXISTS approach_time_min INT CHECK (approach_time_min >= 0),
  ADD COLUMN IF NOT EXISTS tour_time_min INT CHECK (tour_time_min >= 0),
  ADD COLUMN IF NOT EXISTS return_time_min INT CHECK (return_time_min >= 0),
  ADD COLUMN IF NOT EXISTS rating INT CHECK (rating >= 1 AND rating <= 5),
  ADD COLUMN IF NOT EXISTS raps_count INT CHECK (raps_count >= 0),
  ADD COLUMN IF NOT EXISTS longest_rappel_m FLOAT8 CHECK (longest_rappel_m > 0);
