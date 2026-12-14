# Isolated integration tests. Never reads .env.local or touches a remote database.
$ErrorActionPreference = "Stop"
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$root = Split-Path $PSScriptRoot -Parent
$network = "canyonnote-review-$PID"
$db = "$network-db"
$rest = "$network-rest"
$adapter = $null
$oldEnv = @{}
foreach ($key in @("ROUTE_REVIEW_E2E", "ROUTE_REVIEW_ANON_KEY", "ROUTE_REVIEW_OUTPUT_DIR")) {
    $oldEnv[$key] = [Environment]::GetEnvironmentVariable($key)
}
function Invoke-Sql([string]$sql) {
    $sql | docker exec -i $db psql -U postgres -v ON_ERROR_STOP=1
    if ($LASTEXITCODE -ne 0) { throw "Local SQL test/setup failed." }
}
Push-Location $root
try {
    docker network create $network | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Cannot create isolated Docker network." }
    docker run --name $db --network $network -e POSTGRES_PASSWORD=local-review-only -d postgres:latest | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Cannot start isolated PostgreSQL." }
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        # Initdb's temporary server accepts sockets before the final TCP server.
        docker exec $db pg_isready -h 127.0.0.1 -U postgres *> $null
        if ($LASTEXITCODE -eq 0) { $ready = $true; break }
        Start-Sleep -Milliseconds 500
    }
    if (-not $ready) { throw "PostgreSQL startup timed out." }
    Invoke-Sql @'
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY, raw_user_meta_data jsonb DEFAULT '{}');
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub')::uuid
$$;
GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
'@
    Get-ChildItem "supabase/migrations/*.sql" | Sort-Object Name | ForEach-Object {
        if ($_.Name -eq "20261214010000_trip_activity_type.sql") {
            Invoke-Sql @'
INSERT INTO public.canyons(id, name, slug, region, review_status)
VALUES ('20000000-0000-0000-0000-000000000099', 'Migration fixture', 'migration-fixture', 'Test', 'approved');
INSERT INTO public.trip_reports(canyon_id, trip_date)
VALUES ('20000000-0000-0000-0000-000000000099', '2026-01-01');
'@
        }
        Invoke-Sql (Get-Content -Raw -Encoding UTF8 $_.FullName)
    }
    Invoke-Sql @'
DO $$ BEGIN
  IF (SELECT activity_type FROM public.trip_reports WHERE canyon_id = '20000000-0000-0000-0000-000000000099') IS DISTINCT FROM 'canyoning' THEN
    RAISE EXCEPTION 'Existing trip was not backfilled as canyoning';
  END IF;
END $$;
DELETE FROM public.canyons WHERE id = '20000000-0000-0000-0000-000000000099';
'@
    Invoke-Sql (Get-Content -Raw -Encoding UTF8 "supabase/tests/route_name_review.sql")
    Invoke-Sql @'
INSERT INTO auth.users(id, raw_user_meta_data) VALUES
('10000000-0000-0000-0000-000000000001','{"display_name":"Review admin"}'),
('10000000-0000-0000-0000-000000000002','{"display_name":"Review owner"}'),
('10000000-0000-0000-0000-000000000003','{"display_name":"Other member"}');
INSERT INTO public.route_administrators VALUES ('10000000-0000-0000-0000-000000000001');
'@
    Invoke-Sql (Get-Content -Raw -Encoding UTF8 "supabase/tests/trip_activity.sql")
    docker run --name $rest --network $network -p 127.0.0.1:55442:3000 `
        -e "PGRST_DB_URI=postgres://postgres:local-review-only@${db}:5432/postgres" `
        -e PGRST_DB_ANON_ROLE=anon -e PGRST_DB_SCHEMAS=public `
        -e PGRST_JWT_SECRET=canyonnote-route-review-local-only-jwt-secret-2026 `
        -d public.ecr.aws/supabase/postgrest:v14.7 | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Cannot start local PostgREST (port 55442 must be free)." }
    $adapter = Start-Process node -ArgumentList "e2e/fixtures/route-review-backend.mjs", "--serve" -PassThru -NoNewWindow
    $env:ROUTE_REVIEW_E2E = "1"
    $env:ROUTE_REVIEW_ANON_KEY = node --input-type=module -e "import {token} from './e2e/fixtures/route-review-backend.mjs'; console.log(token('anon'))"
    $env:ROUTE_REVIEW_OUTPUT_DIR = Join-Path $env:LOCALAPPDATA "Temp/opencode/canyonnote-route-review-e2e"
    npx playwright test --config playwright.route-review.config.ts
    if ($LASTEXITCODE -ne 0) { throw "Route review browser tests failed." }
}
finally {
    if ($adapter -and -not $adapter.HasExited) { Stop-Process -Id $adapter.Id }
    # Missing resources on setup failure must not hide the original error.
    $ErrorActionPreference = "Continue"
    docker rm -f -v $rest $db 2>$null | Out-Null
    docker network rm $network 2>$null | Out-Null
    foreach ($key in $oldEnv.Keys) { [Environment]::SetEnvironmentVariable($key, $oldEnv[$key]) }
    Pop-Location
}
