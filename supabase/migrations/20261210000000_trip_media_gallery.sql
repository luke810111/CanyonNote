-- V1.6.0.0: Trip media gallery
-- Extends the existing (reserved, unused) `media` table to support photo/video
-- markers that are time-matched against a trip's GPX track.
-- Photos are compressed and stored in Supabase Storage; videos stay on Google
-- Drive and are referenced via `external_url`.

ALTER TABLE media
  ADD COLUMN media_type TEXT NOT NULL DEFAULT 'photo' CHECK (media_type IN ('photo', 'video')),
  ADD COLUMN external_url TEXT,
  ADD COLUMN published BOOLEAN NOT NULL DEFAULT false;

-- Public should only ever see media the owner has explicitly published.
-- Replace the previous unconditional anon_read policy with a published-aware one.
DROP POLICY IF EXISTS "anon_read" ON media;

CREATE POLICY "public_read_published_media" ON media
  FOR SELECT
  TO anon, authenticated
  USING (published = true);

-- Owners can still see their own unpublished (draft) media for review.
CREATE POLICY "owner_read_own_media" ON media
  FOR SELECT
  TO authenticated
  USING (
    trip_report_id IN (
      SELECT id FROM trip_reports WHERE created_by = auth.uid()
    )
  );
