-- V1.2.3.0: Add updated_at column to trip_reports for edit tracking
-- Function to automatically update updated_at on row update
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add updated_at column (idempotent - won't fail if already exists)
ALTER TABLE trip_reports ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Set updated_at = created_at for existing rows (where it's NULL or same as created_at)
UPDATE trip_reports 
SET updated_at = created_at 
WHERE updated_at IS NULL OR updated_at = created_at;

-- Create trigger to auto-update on every UPDATE
DROP TRIGGER IF EXISTS update_trip_reports_updated_at ON trip_reports;
CREATE TRIGGER update_trip_reports_updated_at
    BEFORE UPDATE ON trip_reports
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
