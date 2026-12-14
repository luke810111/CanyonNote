-- Personal trip activity support (2026-12-14).
BEGIN;

-- Nullable/no default keeps the migration compatible with the previous app.
ALTER TABLE public.trip_reports
  ADD COLUMN activity_type text
  CONSTRAINT trip_reports_activity_type_check
  CHECK (activity_type IN ('river_tracing', 'canyoning', 'mixed'));

-- Explicitly confirmed by the owner: all pre-existing records are canyoning.
UPDATE public.trip_reports SET activity_type = 'canyoning';

COMMENT ON COLUMN public.trip_reports.activity_type IS
  'Manually selected main activity: river_tracing, canyoning, mixed. NULL for writes by older clients; never inferred from GPX.';

COMMIT;
