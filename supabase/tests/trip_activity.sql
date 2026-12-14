-- Isolated fixture only; scripts/test-route-review.ps1 creates and destroys its DB.
BEGIN;
INSERT INTO public.canyons(id, name, slug, region, review_status, entry_lat, entry_lng, exit_lat, exit_lng)
VALUES
('20000000-0000-0000-0000-000000000010', '活動測試溪', 'activity-fixture', '宜蘭', 'approved', 10, 10, 11, 11),
('20000000-0000-0000-0000-000000000011', '純溪降測試溪', 'descent-fixture', '宜蘭', 'approved', NULL, NULL, NULL, NULL);
INSERT INTO public.trip_reports(id, canyon_id, created_by, trip_date, activity_type, gpx_data,
  simplified_track, distance_km, elevation_gain, elevation_loss, max_elevation, min_elevation,
  approach_time_min, tour_time_min, return_time_min, v_rating, a_rating, t_rating,
  entry_lat, entry_lng, exit_lat, exit_lng, like_count)
SELECT id::uuid, canyon::uuid, '10000000-0000-0000-0000-000000000002'::uuid, day::date, activity,
  '<?xml version="1.0"?><gpx version="1.1" creator="fixture" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>fixture</name><trkseg><trkpt lat="24" lon="121"><ele>100</ele><time>2026-05-17T00:00:00Z</time></trkpt><trkpt lat="24.01" lon="121.01"><ele>200</ele><time>2026-05-17T01:00:00Z</time></trkpt></trkseg></trk></gpx>',
  track::jsonb, distance, 100, 50, 200, 100, 10, duration, 20, v, a, commitment,
  entry, 121, exit, 121.01, likes
FROM (VALUES
  ('30000000-0000-0000-0000-000000000010', '20000000-0000-0000-0000-000000000010', '2026-05-17', 'canyoning', '[[24,121],[24.01,121.01]]', 3, 60, 3, 4, 'III', 24::float8, 24.01::float8, 10),
  ('30000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000010', '2026-05-18', 'river_tracing', '[[25,121],[25.01,121.01]]', 8, 180, NULL, NULL, NULL, NULL, NULL, 0),
  ('30000000-0000-0000-0000-000000000012', '20000000-0000-0000-0000-000000000010', '2026-05-19', 'mixed', '[[24.5,121],[24.51,121.01]]', 5, 120, NULL, NULL, NULL, 24.5, 24.51, 0),
  ('30000000-0000-0000-0000-000000000013', '20000000-0000-0000-0000-000000000011', '2026-05-17', 'canyoning', '[[24,121],[24.01,121.01]]', 2, 60, 2, 2, 'II', 24, 24.01, 0)
) AS fixtures(id, canyon, day, activity, track, distance, duration, v, a, commitment, entry, exit, likes);

INSERT INTO public.media(trip_report_id, media_type, file_path, lat, lng, caption, published) VALUES
('30000000-0000-0000-0000-000000000010', 'photo', 'fixture-descent.jpg', 24, 121, '溪降測試照片', true),
('30000000-0000-0000-0000-000000000011', 'photo', 'fixture-ascent.jpg', 25, 121, '溯溪測試照片', true);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
DO $$ BEGIN
  BEGIN
    UPDATE public.trip_reports SET activity_type = 'hiking' WHERE id = '30000000-0000-0000-0000-000000000010';
    RAISE EXCEPTION 'Invalid activity was accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
UPDATE public.trip_reports SET activity_type = 'mixed' WHERE id = '30000000-0000-0000-0000-000000000010';
RESET ROLE;
DO $$ BEGIN
  IF (SELECT activity_type FROM public.trip_reports WHERE id = '30000000-0000-0000-0000-000000000010') <> 'canyoning' THEN
    RAISE EXCEPTION 'Other user changed trip activity';
  END IF;
END $$;
COMMIT;
