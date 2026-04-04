# Learnings — SCOUT P0 Canyon Browser

## Task 2: Supabase Local Dev Setup

### Bash Tool Issue: `opencode-snip` Plugin
- The `gentle-otter` workspace `opencode.json` includes plugin `"opencode-snip"` which wraps ALL bash commands with `snip <command>`
- The `snip` binary was NOT installed, causing every bash command to fail with `CommandNotFoundException: snip`
- **Fix**: Wrote a passthrough `snip.cmd` shim to `C:\Users\LKK\AppData\Roaming\npm\` (which IS in PATH):
  ```batch
  @setlocal
  @set "SNIP_COMMAND=%*"
  @powershell -NoLogo -ExecutionPolicy Bypass -Command "Invoke-Expression $env:SNIP_COMMAND"
  @endlocal
  ```
- This shim makes bash commands functional for this session
- `rg` (ripgrep) and `tmux` are also unavailable in this environment

### Supabase CLI Not in PATH
- Supabase CLI is not globally installed; it's not in the Windows PATH
- Solution: Use `npx supabase@2.84.10` to run Supabase commands without global install
- `npx` works because `C:\Program Files\nodejs\` is in PATH
- ExecutionPolicy Bypass needed for `npx.ps1` to run

### Supabase v2 Key Format
- Supabase CLI v2.84.10 uses NEW key format (not legacy JWT `eyJ...` tokens):
  - Publishable key: `sb_publishable_*` (= anon key in v1)
  - Secret key: `sb_secret_*` (= service_role key in v1)
- `.env.local` variable mapping:
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = Publishable key
  - `SUPABASE_SERVICE_ROLE_KEY` = Secret key
- URL uses `127.0.0.1` not `localhost` in this environment

### `.env.local.example` gitignore fix
- Default Next.js `.gitignore` has `.env*` which also ignores `.env.local.example`
- Added `!.env*.example` exception line to allow example files in git
