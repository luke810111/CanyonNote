-- Existing routes remain public; every newly submitted route requires review.
BEGIN;

CREATE TABLE public.route_administrators (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
ALTER TABLE public.route_administrators ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.route_administrators FROM anon, authenticated;
GRANT SELECT ON public.route_administrators TO authenticated;
CREATE POLICY admin_read_self ON public.route_administrators FOR SELECT
  TO authenticated USING (user_id = auth.uid());

CREATE FUNCTION public.is_route_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (
  SELECT 1 FROM public.route_administrators WHERE user_id = auth.uid()
) $$;
REVOKE ALL ON FUNCTION public.is_route_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_route_admin() TO anon, authenticated;

ALTER TABLE public.canyons ADD COLUMN review_status text NOT NULL DEFAULT 'approved'
  CHECK (review_status IN ('pending', 'approved'));
ALTER TABLE public.canyons ALTER COLUMN review_status SET DEFAULT 'pending';
CREATE INDEX canyons_pending_review ON public.canyons(created_at) WHERE review_status = 'pending';

CREATE FUNCTION public.can_read_canyon(route_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (
  SELECT 1 FROM public.canyons c WHERE c.id = route_id AND
    (c.review_status = 'approved' OR c.created_by = auth.uid() OR public.is_route_admin())
) $$;
CREATE FUNCTION public.can_read_trip(report_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (
  SELECT 1 FROM public.trip_reports t JOIN public.canyons c ON c.id = t.canyon_id
  WHERE t.id = report_id AND
    (c.review_status = 'approved' OR t.created_by = auth.uid() OR public.is_route_admin())
) $$;
REVOKE ALL ON FUNCTION public.can_read_canyon(uuid), public.can_read_trip(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_read_canyon(uuid), public.can_read_trip(uuid) TO anon, authenticated;

-- Remove all previous SELECT policies, including historical authenticated ones.
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT tablename, policyname FROM pg_policies
    WHERE schemaname = 'public' AND cmd = 'SELECT'
    AND tablename IN ('canyons', 'trip_reports', 'canyon_waypoints', 'trip_annotations', 'media')
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, p.tablename);
  END LOOP;
END $$;

CREATE POLICY read_reviewed_canyons ON public.canyons FOR SELECT TO anon, authenticated
  USING (review_status = 'approved' OR created_by = auth.uid() OR public.is_route_admin());
CREATE POLICY read_reviewed_trips ON public.trip_reports FOR SELECT TO anon, authenticated
  USING (public.can_read_trip(id));
CREATE POLICY read_reviewed_waypoints ON public.canyon_waypoints FOR SELECT TO anon, authenticated
  USING (public.can_read_canyon(canyon_id));
CREATE POLICY read_reviewed_annotations ON public.trip_annotations FOR SELECT TO anon, authenticated
  USING (public.can_read_trip(trip_report_id));
CREATE POLICY read_reviewed_media ON public.media FOR SELECT TO anon, authenticated
  USING (public.can_read_trip(trip_report_id) AND
    (published OR public.is_route_admin() OR EXISTS (
      SELECT 1 FROM public.trip_reports t WHERE t.id = trip_report_id AND t.created_by = auth.uid()
    )));

DROP POLICY auth_insert_canyons ON public.canyons;
CREATE POLICY auth_insert_canyons ON public.canyons FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid() AND review_status = 'pending');
DROP POLICY auth_update_own_canyons ON public.canyons;
CREATE POLICY admin_update_canyons ON public.canyons FOR UPDATE TO authenticated
  USING (public.is_route_admin()) WITH CHECK (public.is_route_admin());
DROP POLICY auth_delete_own_canyons ON public.canyons;
CREATE POLICY delete_pending_own_canyons ON public.canyons FOR DELETE TO authenticated
  USING (review_status = 'pending' AND (created_by = auth.uid() OR public.is_route_admin()));

-- Admin RPCs run as the owner; triggers still verify the caller's identity.
CREATE FUNCTION public.protect_route_identity() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL AND NEW.review_status <> 'pending' THEN
      RAISE EXCEPTION 'New routes require review';
    END IF;
  ELSIF (NEW.name, NEW.slug, NEW.review_status, NEW.created_by)
    IS DISTINCT FROM (OLD.name, OLD.slug, OLD.review_status, OLD.created_by)
    AND auth.uid() IS NOT NULL AND NOT public.is_route_admin() THEN
    RAISE EXCEPTION 'Only route administrators can change route identity';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER protect_route_identity BEFORE INSERT OR UPDATE ON public.canyons
  FOR EACH ROW EXECUTE FUNCTION public.protect_route_identity();

CREATE FUNCTION public.protect_trip_route() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.canyon_id IS DISTINCT FROM OLD.canyon_id
    AND EXISTS (SELECT 1 FROM public.canyons WHERE id = OLD.canyon_id AND review_status = 'pending')
    AND NOT public.is_route_admin() THEN
    RAISE EXCEPTION 'Pending routes must be reassigned by an administrator';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.canyons c WHERE c.id = NEW.canyon_id AND
    (c.review_status = 'approved' OR c.created_by = auth.uid() OR public.is_route_admin()))
    AND auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'Route unavailable';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER protect_trip_route BEFORE INSERT OR UPDATE OF canyon_id ON public.trip_reports
  FOR EACH ROW EXECUTE FUNCTION public.protect_trip_route();

CREATE FUNCTION public.review_route(route_id uuid, official_name text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE route_region text;
BEGIN
  IF NOT public.is_route_admin() THEN RAISE EXCEPTION 'Administrator required'; END IF;
  official_name := btrim(official_name);
  IF official_name IS NULL OR char_length(official_name) NOT BETWEEN 1 AND 100
    OR official_name ~* '\.gpx$'
    OR official_name ~ '^[0-9]{4}[-_][0-9]{2}[-_][0-9]{2}[-_ ]' THEN
    RAISE EXCEPTION 'Use a route name, not a GPX filename';
  END IF;
  -- Serialize naming and merge operations to avoid concurrent duplicate approval.
  PERFORM pg_advisory_xact_lock(71412026);
  SELECT region INTO route_region FROM public.canyons WHERE id = route_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Route not found'; END IF;
  IF EXISTS (SELECT 1 FROM public.canyons WHERE id <> route_id AND review_status = 'approved'
    AND lower(btrim(name)) = lower(official_name) AND region = route_region) THEN
    RAISE EXCEPTION 'Name already exists in this region; merge the pending route instead';
  END IF;
  -- Preserve slug, UUID, original GPX, and every related report.
  UPDATE public.canyons SET name = official_name, review_status = 'approved' WHERE id = route_id;
END $$;

CREATE FUNCTION public.merge_pending_route(source_id uuid, target_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_route_admin() THEN RAISE EXCEPTION 'Administrator required'; END IF;
  IF source_id = target_id THEN RAISE EXCEPTION 'Choose a different route'; END IF;
  PERFORM pg_advisory_xact_lock(71412026);
  PERFORM 1 FROM public.canyons WHERE id IN (source_id, target_id) ORDER BY id FOR UPDATE;
  IF NOT EXISTS (SELECT 1 FROM public.canyons WHERE id = source_id AND review_status = 'pending')
    OR NOT EXISTS (SELECT 1 FROM public.canyons WHERE id = target_id AND review_status = 'approved') THEN
    RAISE EXCEPTION 'Merge requires a pending source and an approved destination';
  END IF;
  UPDATE public.trip_reports SET canyon_id = target_id WHERE canyon_id = source_id;
  UPDATE public.canyon_waypoints SET canyon_id = target_id WHERE canyon_id = source_id;
  DELETE FROM public.canyons WHERE id = source_id;
END $$;
REVOKE ALL ON FUNCTION public.review_route(uuid, text), public.merge_pending_route(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_route(uuid, text), public.merge_pending_route(uuid, uuid) TO authenticated;
COMMIT;
