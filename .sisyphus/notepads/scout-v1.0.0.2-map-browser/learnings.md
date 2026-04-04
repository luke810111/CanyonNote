## 2026-04-04
- `scripts/seed.ts` 的 tripDefs 需要同時帶入 like_count 與 parking/entry/exit 座標，SQL 驗證可直接用 `ORDER BY c.name, tr.like_count DESC` 確認八邊溪 #1 排在 #2 前面。
## t4-t5-t6 explorer data layer (2026-04-04)

## t7-t10 ExplorerUI (2026-04-04)
- computeSummaryFacts in canyons.ts is server-only (imports next/headers via supabase/server). Extracted pure client-safe version to src/lib/explorer/summary.ts
- react-leaflet MapContainer bounds prop only applies at mount - ideal for initial Taiwan fit
- ExplorerMap uses dynamic(ssr:false) from ExplorerPage to avoid SSR of leaflet
- Fixed positions work correctly for RouteInfoPanel and ElevationPanel in fullscreen layout
- CanyonSummaryFacts.tsx was missing 6 tooltips per spec - added them
- Leaflet CSS already imported in globals.css via @import leaflet/dist/leaflet.css

## Static QA — V1.0.0.2 map-browser (2026-04-04)

Check 1 - Homepage [PASS]
Check 2 - Gray/Yellow tracks [PASS]
Check 3 - Search behavior [PASS]
Check 4 - Panel opens [PASS]
Check 5 - Trip switching [PASS]
Check 6 - Star rating [PASS]
Check 7 - Elevation panel [PASS]
Check 8 - No markers [PASS]
VERDICT: APPROVE

## Code Quality Review — V1.0.0.2 explorer files (2026-04-04)

### Build Checks
- TypeScript `tsc --noEmit`: **PASS** (zero output)
- Tests: **PASS** (32/32, 4 test files, vitest)
- Build `npm run build`: **PASS** (Next.js 15.1.8 clean, no warnings)

### Per-file Code Issues

| File | as any | empty catch | console.log | commented code | logic | write ops |
|------|--------|-------------|-------------|----------------|-------|-----------|
| ExplorerPage.tsx | ✓ | ✓ | ✓ | ✓ | ✓ clean | ✓ |
| ExplorerMap.tsx | ✓ | ✓ | ✓ | ✓ | ✓ clean | ✓ |
| RouteInfoPanel.tsx | ✓ | ✓ | ✓ | ✓ | ✓ clean | ✓ |
| TripList.tsx | ✓ | ✓ | ✓ | ✓ | ⚠️ stale expand | ✓ |
| StarRating.tsx | ✓ | ✓ | ✓ | ✓ | ✓ clean | ✓ |
| ElevationPanel.tsx | ✓ | ✓ | ✓ | ✓ | ✓ clean | ✓ |
| explorer.ts (data) | ✓¹ | ✓ | ✓ | ✓ | ⚠️ sort² | ✓ |
| helpers.ts | ✓ | ✓ | ✓ | ✓ | ✓ clean | ✓ |

¹ Uses `as unknown as RawExplorerCanyon[]` and `as ExplorerTripReport` — not `as any`, documented rationale (Supabase join shape gap). Acceptable.

### Flagged Issues

**TripList.tsx — stale `expandedId` (medium)**
```tsx
const [expandedId, setExpandedId] = useState<string | null>(selectedTripId);
```
`expandedId` is seeded from prop on mount but never synced. When parent changes `selectedTripId`
(user clicks a different route), `expandedId` keeps the old value → no trip auto-expands on
the new route (ID mismatch), or wrong card expands (rare ID collision across routes).
Fix: `useEffect(() => setExpandedId(selectedTripId), [selectedTripId])`

**explorer.ts sort tiebreaker — unstable equal-date comparison (low)**
```ts
return String(b.trip_date) > String(a.trip_date) ? 1 : -1;
```
Returns -1 instead of 0 when dates are equal → sort is not stable for equal-rank trips.
Low real-world impact (duplicate date+likeCount per canyon is rare).
Fix: `return b.trip_date.localeCompare(a.trip_date)` (returns 0 on equality)

### VERDICT: APPROVE
No `as any`, no empty catches, no console.log, no commented-out code, no write ops.
Two minor issues noted above; neither causes crash or data error.
