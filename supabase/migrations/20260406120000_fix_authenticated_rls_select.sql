-- Fix: Grant SELECT to authenticated users on canyons and trip_reports
-- Previously only anon role had SELECT, causing data to disappear after login.

-- canyons
DROP POLICY IF EXISTS "auth_read_canyons" ON canyons;
CREATE POLICY "auth_read_canyons"
  ON canyons
  FOR SELECT
  TO authenticated
  USING (true);

-- trip_reports
DROP POLICY IF EXISTS "auth_read_trip_reports" ON trip_reports;
CREATE POLICY "auth_read_trip_reports"
  ON trip_reports
  FOR SELECT
  TO authenticated
  USING (true);
