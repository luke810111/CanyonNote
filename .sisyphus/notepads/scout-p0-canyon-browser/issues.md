# Issues — SCOUT P0 Canyon Browser

## Task 2 Issues

### opencode-snip plugin binary missing
- Plugin `opencode-snip` in workspace `opencode.json` but binary not installed
- Workaround: `snip.cmd` shim at `C:\Users\LKK\AppData\Roaming\npm\snip.cmd`
- This is a temporary per-session workaround, not a permanent fix
- Future sessions may need this fix if the snip binary is still missing

### Supabase 2 stopped services
- `supabase start` output shows "Stopped services: [supabase_imgproxy_scout supabase_pooler_scout]"
- imgproxy (image transformation) and pooler (connection pooling) did not start
- Core services (DB, API, Auth, Studio) are running — acceptable for development
- If imgproxy is needed (for image storage), investigate separately
