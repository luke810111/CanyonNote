-- Migration 9: Add write RLS policies for authenticated users
-- Preserves existing anon read policies on all tables

-- =============================================================
-- 1. trip_reports write policies (ownership via created_by)
-- =============================================================
CREATE POLICY "auth_insert_trip_reports" ON trip_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "auth_update_own_trip_reports" ON trip_reports
  FOR UPDATE
  TO authenticated
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "auth_delete_own_trip_reports" ON trip_reports
  FOR DELETE
  TO authenticated
  USING (created_by = auth.uid());

-- =============================================================
-- 2. canyons write policies (ownership via created_by)
-- =============================================================
CREATE POLICY "auth_insert_canyons" ON canyons
  FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "auth_update_own_canyons" ON canyons
  FOR UPDATE
  TO authenticated
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "auth_delete_own_canyons" ON canyons
  FOR DELETE
  TO authenticated
  USING (created_by = auth.uid());

-- =============================================================
-- 3. canyon_waypoints write policies (ownership via created_by)
-- =============================================================
CREATE POLICY "auth_insert_canyon_waypoints" ON canyon_waypoints
  FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "auth_update_own_canyon_waypoints" ON canyon_waypoints
  FOR UPDATE
  TO authenticated
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "auth_delete_own_canyon_waypoints" ON canyon_waypoints
  FOR DELETE
  TO authenticated
  USING (created_by = auth.uid());

-- =============================================================
-- 4. trip_annotations write policies
--    (no created_by column; ownership via parent trip_report)
-- =============================================================
CREATE POLICY "auth_insert_trip_annotations" ON trip_annotations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    trip_report_id IN (
      SELECT id FROM trip_reports WHERE created_by = auth.uid()
    )
  );

CREATE POLICY "auth_update_own_trip_annotations" ON trip_annotations
  FOR UPDATE
  TO authenticated
  USING (
    trip_report_id IN (
      SELECT id FROM trip_reports WHERE created_by = auth.uid()
    )
  )
  WITH CHECK (
    trip_report_id IN (
      SELECT id FROM trip_reports WHERE created_by = auth.uid()
    )
  );

CREATE POLICY "auth_delete_own_trip_annotations" ON trip_annotations
  FOR DELETE
  TO authenticated
  USING (
    trip_report_id IN (
      SELECT id FROM trip_reports WHERE created_by = auth.uid()
    )
  );

-- =============================================================
-- 5. media write policies
--    (no created_by column; ownership via parent trip_report)
-- =============================================================
CREATE POLICY "auth_insert_media" ON media
  FOR INSERT
  TO authenticated
  WITH CHECK (
    trip_report_id IN (
      SELECT id FROM trip_reports WHERE created_by = auth.uid()
    )
  );

CREATE POLICY "auth_update_own_media" ON media
  FOR UPDATE
  TO authenticated
  USING (
    trip_report_id IN (
      SELECT id FROM trip_reports WHERE created_by = auth.uid()
    )
  )
  WITH CHECK (
    trip_report_id IN (
      SELECT id FROM trip_reports WHERE created_by = auth.uid()
    )
  );

CREATE POLICY "auth_delete_own_media" ON media
  FOR DELETE
  TO authenticated
  USING (
    trip_report_id IN (
      SELECT id FROM trip_reports WHERE created_by = auth.uid()
    )
  );
