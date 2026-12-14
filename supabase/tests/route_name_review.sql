-- Run only in an isolated local database after migrations; fixtures roll back.
\set ON_ERROR_STOP on
BEGIN;
CREATE FUNCTION pg_temp.assert_true(ok boolean, message text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'Assertion failed: %', message; END IF; END $$;
INSERT INTO auth.users(id, raw_user_meta_data) VALUES
  ('10000000-0000-0000-0000-000000000001', '{"display_name":"Review admin"}'),
  ('10000000-0000-0000-0000-000000000002', '{"display_name":"Review owner"}'),
  ('10000000-0000-0000-0000-000000000003', '{"display_name":"Other member"}');
INSERT INTO public.route_administrators VALUES ('10000000-0000-0000-0000-000000000001');
INSERT INTO public.canyons(id, name, slug, region, review_status) VALUES
  ('20000000-0000-0000-0000-000000000001', 'Existing route', 'stable-existing', 'Test', 'approved');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
INSERT INTO public.canyons(id, name, slug, region, created_by) VALUES
  ('20000000-0000-0000-0000-000000000002', 'Suggested route', 'stable-pending', 'Test', auth.uid());
INSERT INTO public.trip_reports(id, canyon_id, trip_date, gpx_data, created_by) VALUES
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', '2026-05-17', '<gpx>original</gpx>', auth.uid());
INSERT INTO public.canyon_waypoints(id, canyon_id, lat, lng, type, created_by) VALUES
  ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 23, 121, 'entry', auth.uid());
INSERT INTO public.trip_annotations(trip_report_id, lat, lng, type) VALUES
  ('30000000-0000-0000-0000-000000000001', 23, 121, 'note');
INSERT INTO public.media(trip_report_id, file_path, published) VALUES
  ('30000000-0000-0000-0000-000000000001', 'test.jpg', true);
SELECT pg_temp.assert_true((SELECT review_status = 'pending' FROM public.canyons WHERE slug = 'stable-pending'), 'new routes default pending');
SELECT pg_temp.assert_true((SELECT count(*) = 1 FROM public.trip_reports), 'owner can read pending report');
DO $$ BEGIN
  BEGIN
    INSERT INTO public.route_administrators VALUES (auth.uid());
    RAISE EXCEPTION 'Self promotion succeeded';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.review_route('20000000-0000-0000-0000-000000000002', 'Unauthorized');
    RAISE EXCEPTION 'Review bypass';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Administrator required' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.trip_reports SET canyon_id = '20000000-0000-0000-0000-000000000001';
    RAISE EXCEPTION 'Reassignment bypass';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Pending routes must be reassigned by an administrator' THEN RAISE; END IF;
  END;
END $$;
UPDATE public.canyons SET name = 'Unauthorized rename' WHERE slug = 'stable-pending';
SELECT pg_temp.assert_true((SELECT name = 'Suggested route' FROM public.canyons WHERE slug = 'stable-pending'), 'owner cannot rename route directly');

SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT pg_temp.assert_true((SELECT count(*) = 1 FROM public.canyons), 'anonymous only sees approved canyon');
SELECT pg_temp.assert_true((SELECT count(*) = 0 FROM public.trip_reports), 'anonymous cannot fetch pending GPX');
SELECT pg_temp.assert_true((SELECT count(*) = 0 FROM public.canyon_waypoints), 'anonymous cannot fetch pending waypoints');
SELECT pg_temp.assert_true((SELECT count(*) = 0 FROM public.trip_annotations), 'anonymous cannot fetch pending annotations');
SELECT pg_temp.assert_true((SELECT count(*) = 0 FROM public.media), 'published media still private under pending route');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
SELECT pg_temp.assert_true((SELECT count(*) = 0 FROM public.trip_reports), 'unrelated member cannot fetch pending GPX');
SELECT pg_temp.assert_true((SELECT count(*) = 1 FROM public.canyons), 'unrelated member cannot see pending route');
DO $$ BEGIN
  BEGIN
    INSERT INTO public.canyons(name, slug, region, created_by, review_status)
      VALUES ('Bypass', 'bypass', 'Test', auth.uid(), 'approved');
    RAISE EXCEPTION 'Insert approval bypass';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'New routes require review' THEN RAISE; END IF;
  END;
END $$;

SELECT set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
SELECT pg_temp.assert_true(public.is_route_admin(), 'administrator recognized');
SELECT pg_temp.assert_true((SELECT count(*) = 1 FROM public.canyons WHERE review_status = 'pending'), 'admin pending count');
SELECT pg_temp.assert_true((SELECT count(*) = 1 FROM public.trip_reports), 'admin can review GPX');
DO $$ BEGIN
  BEGIN
    PERFORM public.review_route('20000000-0000-0000-0000-000000000002', '2026-05-17_07-42-29 route.gpx');
    RAISE EXCEPTION 'Filename accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Use a route name, not a GPX filename' THEN RAISE; END IF;
  END;
END $$;
SELECT public.review_route('20000000-0000-0000-0000-000000000002', 'Official route');
SELECT public.review_route('20000000-0000-0000-0000-000000000002', 'Renamed route');
SELECT pg_temp.assert_true((SELECT name = 'Renamed route' AND slug = 'stable-pending' FROM public.canyons WHERE id = '20000000-0000-0000-0000-000000000002'), 'rename preserves identity and URL');
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT pg_temp.assert_true((SELECT count(*) = 1 FROM public.trip_reports), 'report public after approval');
SELECT pg_temp.assert_true((SELECT count(*) = 1 FROM public.media), 'published media visible after approval');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
INSERT INTO public.canyons(id, name, slug, region, created_by) VALUES
  ('20000000-0000-0000-0000-000000000003', 'Duplicate proposal', 'duplicate-proposal', 'Test', auth.uid());
INSERT INTO public.trip_reports(id, canyon_id, trip_date, gpx_data, created_by) VALUES
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003', '2026-05-18', '<gpx>preserve</gpx>', auth.uid());
INSERT INTO public.canyon_waypoints(id, canyon_id, lat, lng, type, created_by) VALUES
  ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003', 23, 121, 'entry', auth.uid());
INSERT INTO public.media(trip_report_id, waypoint_id, file_path, published) VALUES
  ('30000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000002', 'preserve.jpg', true);
SELECT public.merge_pending_route('20000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001');
SELECT pg_temp.assert_true(NOT EXISTS (SELECT 1 FROM public.canyons WHERE slug = 'duplicate-proposal'), 'duplicate pending entry removed');
SELECT pg_temp.assert_true((SELECT canyon_id = '20000000-0000-0000-0000-000000000001' AND gpx_data = '<gpx>preserve</gpx>' FROM public.trip_reports WHERE id = '30000000-0000-0000-0000-000000000002'), 'merge preserves and moves report');
SELECT pg_temp.assert_true((SELECT canyon_id = '20000000-0000-0000-0000-000000000001' FROM public.canyon_waypoints WHERE id = '40000000-0000-0000-0000-000000000002'), 'merge moves waypoints');
SELECT pg_temp.assert_true(EXISTS (SELECT 1 FROM public.media WHERE file_path = 'preserve.jpg' AND waypoint_id = '40000000-0000-0000-0000-000000000002'), 'merge preserves media references');
ROLLBACK;
