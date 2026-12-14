# Personal trip activities — v1.7.0.0

## Scope and confirmed decisions

- Personal records first, publicly browsable; existing authentication, ownership
  and route-name review remain unchanged. This is not an administrator-only site.
- New records still require a valid timestamped GPX.
- Manually choose `river_tracing` (溯溪), `canyoning` (溪降), or `mixed` (混合)
  per trip, not per canyon. A little rappelling does not automatically make an
  ascent mixed; approach climbing does not make a descent mixed. Mixed denotes
  two substantial ascent/descent activities within one outing.
- The owner confirmed **all existing trips are canyoning**. The migration
  backfills those rows, without inferring direction or grades from GPX.
- Null activity is retained for compatibility with old writers and displayed
  as unclassified; new application submissions require a valid activity.
- No new dependency, AI service, tracing grade scale, or automated grading.

## Display and editing

- Homepage activity filtering filters the nested trips as well as canyons.
  Card preview, marker, default track, trip list and selected summary obey it.
  Cards and the map panel link to a validated per-canyon `?trip=<id>` selection.
- Summary facts describe only the selected trip: no cross-trip grade, distance,
  time or elevation averages. The old aggregation utilities remain for backward
  compatibility but no longer drive the displayed summary.
- Per-trip entry and exit coordinates never fall back to canyon coordinates.
  Missing locations are marked as unrecorded. Parking retains the common
  canyon fallback.
- V/A/I–VI are optional descent ratings, blank by default. Ascent and mixed
  trips show ungraded rather than reinterpreting descent grades.
- Changing activity clears the visible difficulty inputs and warns before save.
  On save, changing to ascent/mixed clears descent grades. Unchanged historical
  ascent/mixed records retain hidden legacy grades without presenting them as
  valid ascent grades. Rappel counts and lengths are not automatically deleted.
- The edit map accepts historical object tracks and current tuple tracks.

## Implementation

- `supabase/migrations/20261214010000_trip_activity_type.sql`
- `src/lib/trips/`: activity labels, definitions, single-trip summary, edit-track
  compatibility.
- Database types were regenerated from the actual target schema with
  `supabase gen types --remote --schema public,graphql_public`; repository content
  matches the generator output (BOM/newlines normalized). `src/lib/routes/schema.ts`
  only narrows the checked review-status text column.
- `src/lib/app-version.ts` is the release source of truth: `v1.7.0.0`.
  Activity and route-name review integration share
  `feature/route-name-review`; keep unrelated pre-existing work out of commits.

## Validation

- `npm run test`: 84 tests passed.
- `npx tsc --noEmit --incremental false`: passed, including the two corrected
  historical test factories affected by the activity model.
- `npm run build` with `CANYONNOTE_BUILD_CHECK=1`: passed in a separate
  `.next-build-check` directory; only existing image-element lint warnings remain.
- `scripts/test-route-review.ps1`: migration backfill assertion, database
  activity constraint/ownership checks, route-review RLS checks and 9 Playwright
  cases passed on isolated PostgreSQL + fixture Auth at localhost:3100.
- Includes 1440×1000 desktop and 390×844 mobile: activity filtering, matching
  default GPX link, single-trip summary, missing entry/exit, photo viewer reset,
  no horizontal page overflow, no page errors on the media scenarios.
- Fixture Auth is **not** a real account login verification; photo bytes are
  synthetic. GPX rendering and application/database flows use the local stack.
- After the authorized production migration, readonly Playwright smoke passed
  on the existing localhost:3000 service using the production public API:
  1440×1000 and 390×844, 10 canyoning cards, zero ascent/mixed cards, working
  filters and selected-trip detail summaries, no page errors or page overflow.
  The service was not stopped or repointed. Inherited real-session owner
  acceptance, full legacy E2E and production app deployment remain unverified.
- On 2026-12-15 the user reported manual acceptance of real-account
  create/edit/admin review and both Drive videos, and approved v1.7.0.0/main
  integration. The environment was not specified. This is user-reported
  acceptance, not agent-observed inherited login, automated playback success,
  or production rollout verification.
- Release preflight confirmed both required production migrations registered,
  11 canyons / 11 trips / 73 media, no null activity rows and one administrator.
  These are a later snapshot than the original 10-trip backfill below.

## Production database update — 2026-12-15

- The owner explicitly authorized backup and the activity migration after
  localhost:3000 failed with `42703` (missing `trip_reports.activity_type`).
- Project `tsmzekamuuatlnubldsf`: backed up public schema/data to
  `C:\Users\LKK\AppData\Local\Temp\opencode\canyonnote-trip-activity-backup-20261214-235928`.
  This excludes Auth accounts and Storage files. `backup-receipt.json` records
  sizes, SHA-256 hashes and before counts.
- Applied **only** `20261214010000` and registered it in
  `supabase_migrations.schema_migrations` in the same transaction. Did not run
  `db push` or replay unregistered historical migrations.
- Verified all 10 existing trips are `canyoning`; 10 canyons, 32 media,
  7 profiles, 1 administrator, 0 waypoints and 0 annotations remain.
  Transaction guards compared original trip content fingerprints, excluding
  the new column and `updated_at` (maintained by the existing update trigger).
- Activity check constraint is present, trip RLS remains enabled and anonymous
  API returns 200 with 10 canyoning records. No production test records,
  authentication changes, app deployment, commit, push or version bump.
- `apply-activity.sql` is a one-time guarded execution receipt, not an
  idempotent migration. **Do not rerun**: the column and version already exist.
- `localhost-verification.json` and desktop/mobile screenshots in the backup
  directory record the actual localhost:3000 public smoke. Authenticated
  create/edit against the production account was not performed.

## Deployment checklist

1. User-reported functional acceptance is recorded above. Verify actual
   production admin/owner rollout after deployment; preserve unrelated work.
2. Public schema/data backup and activity migration are complete as recorded
   above; do not reapply. Older clients can write null during rollout; review
   such rows rather than silently guessing.
3. Recheck schema/data and migration history when preparing app deployment;
   retain backups and verify any intervening old-client submissions.
4. Types have been regenerated for v1.7.0.0. Deploy the application and
   invalidate affected caches.
   New application queries require the column, so do not deploy app first.
5. Public localhost:3000 desktop/mobile smoke is complete. Still verify with
   inherited real browser login, then verify the production owner flow and
   deployed public pages. No test emails or artificial identities against
   production Auth.
6. Release number v1.7.0.0 and its task/event/version records must be synchronized
   with the main integration. Git merge/push alone is not deployment verification.

## Trip media maintenance — 2026-12-15

- User supplied the shared 碧綠溪右股溯登畢祿山 folder and authorized publication.
  Target trip: `e402374d-e0b8-4e27-a38f-e34cf3be1764`.
- 41 photos and 2 videos were audited against the original GPX. Photo EXIF
  offsets are explicitly +08:00 and agree with Pixel UTC filename times.
- Published 39 photos and 2 Drive-linked videos (41 target rows; 73 total media
  at verification). No original trip/GPX or other-trip media were changed.
- The second video uses recording-start filename UTC
  `2026-12-11T02:27:03.353Z` as its first-frame reference, per user instruction.
  Position `24.21310503235,121.31600334177` is an estimate between GPX samples
  500 seconds apart, not independently measured first-frame GPS or per-second
  playback synchronization. Caption records that limitation.
- Two photos remain excluded: `PXL_20261211_085614522.jpg` (15h09m05s recording
  gap) and `PXL_20261213_050155031.MP.jpg` (after the GPX ends).
- Database `trip_date` is still `2026-12-10` (UTC date); actual Taiwan start is
  `2026-12-11 07:57:27`. The UTC-date display issue was not changed in this task.
- Scoped prewrite JSON backups, manifest, publication SQL/IDs, source/compressed
  photo checksums and verification receipts are in
  `C:\Users\LKK\AppData\Local\Temp\opencode\bilu-media-20261215`.
- v1.7.0.0 `MediaViewer.tsx` displays video captions and a direct Drive fallback
  link. Verify deployment separately from source merge/push.
- 84 unit tests, type checking and production build passed. localhost:3000
  desktop/mobile Playwright confirmed 41 entries, correct iframe/fallback URLs,
  photo open/close, estimated-position note, no page errors or mobile overflow.
  **Automated Drive playback remains unverified**: nested-player progress stayed
  at zero. This is not proof of a permission or Drive failure. The user later
  reported manual playback success (environment unspecified); production rollout
  playback must still be verified separately.

## Later phase

Build a sourced, versioned grading knowledge base first, then owner-side Agent
assistance and visitor Q&A grounded in that same material. Suggestions require
owner confirmation; missing evidence must be explicit. Historical records are
not live water/weather conditions or a safety guarantee.
