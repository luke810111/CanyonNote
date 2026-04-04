# Decisions — SCOUT P0 Canyon Browser

## Task 2: Supabase Local Dev

### Decision: Use npx instead of global supabase CLI
- Supabase CLI not globally installed; `npx supabase@2.84.10` used instead
- Acceptable for dev setup; if performance matters in future tasks, consider global install

### Decision: Use `sb_publishable_` / `sb_secret_` key format
- Supabase CLI v2.84.10 outputs new key format, not legacy JWT tokens
- Task description showed legacy JWT tokens but actual output differs
- Used the REAL output from `npx supabase status` — these are the actual local dev keys

### Decision: Added `!.env*.example` exception to .gitignore
- Default `.env*` pattern was too broad, also ignoring `.env.local.example`
- Added exception so template files can be tracked in git
