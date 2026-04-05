-- V1.2.1.4: Ensure canyon coordinate columns are nullable (idempotent)
-- May already be applied. DROP NOT NULL is a no-op if already nullable.
ALTER TABLE canyons ALTER COLUMN entry_lat DROP NOT NULL;
ALTER TABLE canyons ALTER COLUMN entry_lng DROP NOT NULL;
ALTER TABLE canyons ALTER COLUMN exit_lat DROP NOT NULL;
ALTER TABLE canyons ALTER COLUMN exit_lng DROP NOT NULL;
-- parking_lat/lng were always nullable, no action needed

-- Add new columns to trip_reports
ALTER TABLE trip_reports ADD COLUMN IF NOT EXISTS shuttle_info TEXT;
ALTER TABLE trip_reports ADD COLUMN IF NOT EXISTS total_drop_m FLOAT8;
