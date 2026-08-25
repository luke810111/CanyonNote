-- Fix: Grant SELECT to authenticated users on canyon_waypoints
-- Previously only anon role had SELECT, causing authenticated users
-- to be unable to read waypoints (blocking update/delete ownership checks).

DROP POLICY IF EXISTS "auth_read_canyon_waypoints" ON canyon_waypoints;
CREATE POLICY "auth_read_canyon_waypoints"
  ON canyon_waypoints
  FOR SELECT
  TO authenticated
  USING (true);
