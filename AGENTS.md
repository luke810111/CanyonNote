<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# CanyonNote — 工地現場手冊

溯溪與溪降個人探訪紀錄平台，版本 v1.7.0.0（正式部署另行驗證）。Next.js 15 + Supabase + Leaflet。
本檔案供**所有在此專案目錄工作的 Agent** 閱讀（包括 WorkTree 沙盒）。

產品規格與功能邊界請見職位說明書：`C:\projects\Agent\CanyonNote\AGENTS.md`

---

## 指令

```bash
bun dev              # 啟動 dev server（http://localhost:3000）
bun run build        # Production build
bun run lint         # ESLint
bun run test         # Vitest 單元測試
bun run test:e2e     # Playwright E2E 測試
bun run seed         # 種子資料（需要 .env.local）
```

### 環境變數

需要 `.env.local`（參考 `.env.local.example`）：
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

---

## 專案結構

```
src/
├── app/                           ← Next.js App Router 路由
│   ├── layout.tsx                 ← 根版面
│   ├── page.tsx                   ← 首頁 Explorer
│   ├── auth/login/page.tsx        ← 登入
│   ├── auth/register/page.tsx     ← 註冊
│   ├── canyons/[slug]/page.tsx    ← 溪谷詳情
│   └── contribute/page.tsx        ← 投稿（需登入）
│
├── components/                    ← UI 元件（按 feature 分目錄）
│   ├── auth/                      ← LoginForm, RegisterForm
│   ├── canyon/                    ← CanyonSummaryFacts, TripReportList
│   ├── contribute/                ← ContributeForm
│   ├── elevation/                 ← ElevationChart, DynamicElevationChart
│   ├── explorer/                  ← ExplorerPage, ExplorerMap, SearchBar,
│   │                                 RouteInfoPanel, TripList, ElevationPanel, StarRating
│   └── map/                       ← MapContainer, DynamicMap, SimplifiedTrackMap,
│                                     MapLayerControl
│
├── lib/                           ← 業務邏輯與工具（按 feature 分目錄）
│   ├── auth/actions.ts            ← login/register/logout Server Actions
│   ├── contributions/actions.ts   ← 投稿 Server Action
│   ├── data/canyons.ts            ← Supabase 查詢（溪谷、trip）
│   ├── data/explorer.ts           ← 首頁路線列表查詢
│   ├── explorer/helpers.ts        ← 搜尋過濾邏輯
│   ├── explorer/summary.ts        ← Summary Facts 統計計算
│   ├── gpx.ts                     ← GPX → GeoJSON + 路線統計
│   ├── gpx/ingest.ts              ← GPX 解析 + 驗證（投稿用）
│   ├── supabase/client.ts         ← 瀏覽器端 Supabase client
│   ├── supabase/server.ts         ← 伺服器端 Supabase client（SSR/Server Actions）
│   ├── tile-layers.ts             ← 地圖圖層設定
│   └── utils/slug.ts              ← URL slug 產生/驗證

├── types/
│   ├── canyon.ts                  ← 應用層型別（CanyonDetail, ExplorerRoute 等）
│   ├── database.types.ts          ← Supabase 自動產生（DO NOT EDIT）
│   └── global.ts                  ← 全域型別擴展

└── middleware.ts                  ← Supabase Auth session 驗證

scripts/seed.ts                    ← 種子資料
e2e/                               ← Playwright E2E 測試
supabase/migrations/               ← 10 個 SQL migration
```

---

## 架構模式（必須遵循）

### 1. Server Actions 處理所有寫入

所有 mutation（登入、註冊、投稿）使用 Next.js Server Actions，不使用 API Routes。

```
正確：lib/auth/actions.ts → "use server" → 直接操作 Supabase
錯誤：app/api/auth/route.ts → API Route
```

**新增寫入功能時**：在 `lib/{feature}/actions.ts` 建立 Server Action。

### 2. Supabase Client 分兩種

| 場景 | 用哪個 | 路徑 |
|------|--------|------|
| 瀏覽器端（Client Component） | `createBrowserClient()` | `lib/supabase/client.ts` |
| 伺服器端（Server Component / Server Action / Middleware） | `createServerClient()` | `lib/supabase/server.ts` |

**絕對不要在 Server Component 裡用 browser client，反之亦然。**

### 3. Leaflet 必須 dynamic import

Leaflet 依賴 `window`，不能 SSR。所有地圖元件都用 `next/dynamic` + `ssr: false` 包裝：

```
components/map/MapContainer.tsx         ← 實際元件
components/map/DynamicMap.tsx           ← dynamic(() => import('./MapContainer'), { ssr: false })
```

**新增地圖相關元件時**：先寫實際元件，再寫 Dynamic 包裝。頁面只 import Dynamic 版本。

### 4. Feature-based 目錄組織

元件和 lib 都按 feature 分目錄，不按技術角色分：

```
正確：components/explorer/SearchBar.tsx  （按 feature）
錯誤：components/ui/SearchBar.tsx        （按角色）

正確：lib/contributions/actions.ts       （按 feature）
錯誤：lib/actions/contribute.ts          （按角色）
```

### 5. 型別來源

| 需求 | 來源 |
|------|------|
| Supabase 表的原始欄位型別 | `types/database.types.ts`（自動產生，不要手動改） |
| 應用層 view model（含 join/計算欄位） | `types/canyon.ts` |
| 新的 server action state | `lib/{feature}/types.ts` |

---

## 資料模型（快速參考）

### V1.7.0.0：個人紀錄活動分類

- 每筆 `trip_reports.activity_type` 手動選擇溯溪／溪降／混合；使用者已確認既有紀錄全補溪降。
- 2026-12-15 使用者確認後，已備份正式 public schema/data、套用並登記 migration `20261214010000`；10 筆既有紀錄全補溪降，10 條溪谷／32 筆媒體保留，勿重跑。備份詳見 `docs/trip-activities.md`。
- 首頁依活動篩選實際探訪與 GPX；摘要只顯示所選單筆紀錄，不混算不同走法的難度與統計。
- 新紀錄維持 timestamped GPX-first；分級選填，不從 GPX 推定難度。溯溪／混合不直接套用溪降分級。
- 自動化證據：84 項單元測試、型別檢查、正式 build、9 項隔離 Playwright（localhost:3100、fixture Auth）及 localhost:3000 桌機／手機公開 smoke 通過；不代表代理親自繼承真實登入或完整既有 E2E 全綠。
- 2026-12-15 使用者回報真實帳號新增／編輯、管理員審核與兩支 Drive 影片手動驗收通過（環境未指明），並確認 v1.7.0.0 合併 main。此為使用者回報，不是自動播放測試通過；正式部署／rollout 另行驗證。
- 版號只認 `src/lib/app-version.ts` 的 v1.7.0.0；發布順序與限制見 `docs/trip-activities.md`。AI 分級知識與問答留待後續階段。
- 2026-12-15 碧綠溪行程媒體資料維護：已公開 39 張照片＋2 支 Drive 影片；第二支依使用者指示採起拍時間插值推估，caption 記錄 GPX 500 秒間隔，不是逐秒同步。另 2 張照片未定位；原 GPX、其他行程媒體不變。localhost:3000 桌機／手機顯示與連結檢查通過；自動測試未確認 Drive 實際播放。影片說明與另開 Drive 連結的程式尚未部署；備份與完整限制見 `docs/trip-activities.md`。

6 張表，完整定義見 `supabase/migrations/` 和 `types/database.types.ts`：

| 表 | 用途 | 關鍵欄位 |
|----|------|----------|
| `profiles` | 使用者資料（auth trigger 自動建立） | id, display_name |
| `canyons` | 溪谷（永久地理實體） | slug, name, region, entry/exit/parking coords |
| `trip_reports` | 探訪紀錄（每次造訪一筆） | canyon_id, trip_date, gpx_data, ratings, stats |
| `canyon_waypoints` | 溪谷航點（永久地標） | canyon_id, lat/lng, type |
| `trip_annotations` | 探訪標註（當次限定觀察） | trip_report_id, lat/lng, type |
| `media` | 探訪照片與外部影片（V1.6.0.0） | trip_report_id, file_path, published |

### 所有權（RLS）
- 已發布 schema：一般路線資料匿名可讀，`media` 僅公開 published 列；公開照片 bucket 不保證草稿檔案私密。
- 登入者只能寫/改/刪自己 `created_by` 的資料
- `trip_annotations` 和 `media` 的權限由父級 `trip_report.created_by` 決定
- v1.7.0.0 新增 `route_administrators`、`canyons.review_status` 與管理員 RPC；2026-12-14 已套用正式 migration 並指定唯一管理員。原開發分支為 `feature/route-name-review`；不得把 Git 合併／推送視為正式部署驗證。
- 套用路線審核 migration 後：新溪谷 pending、既有溪谷 approved；未核准資料僅投稿者與管理員可讀，正式路線名稱只有管理員能改。公開標題使用正式名稱與日期，不使用 GPX `<name>`。改名保留 slug。
- 部署／隔離 SQL 與 Playwright 測試流程見 `docs/route-name-review.md`。

---

## 測試

### 單元測試（Vitest）

- 放在對應模組的 `__tests__/` 目錄
- 例：`lib/data/__tests__/canyons.test.ts`
- 執行：`bun run test`

### E2E 測試（Playwright）

- 放在 `e2e/` 目錄
- 例：`e2e/auth.spec.ts`（註冊→登入→登出流程）
- 執行：`bun run test:e2e`

### 新增測試時

- 單元測試跟著模組放（`__tests__/` 子目錄）
- E2E 測試放 `e2e/`，命名 `{feature}.spec.ts`

---

## 安全護欄（MUST NOT）

| # | 禁止 | 原因 | 正確做法 |
|---|------|------|---------|
| 1 | 手動編輯 `types/database.types.ts` | 這是 Supabase 自動產生的 | 修改 migration → 重新 generate |
| 2 | 在 Server Component 裡 import Leaflet | Leaflet 需要 `window`，SSR 會炸 | 用 `DynamicMap` 等 dynamic import 包裝 |
| 3 | 用 API Routes 處理 mutation | 專案慣例用 Server Actions | 在 `lib/{feature}/actions.ts` 寫 Server Action |
| 4 | 在 `lib/supabase/server.ts` 裡用 `createBrowserClient` | 環境不對會拿不到 cookie | Server = `createServerClient`，Browser = `createBrowserClient` |
| 5 | 新增 Phase 1 範圍外的功能 | MVP 守則 | 確認功能在 Phase 1 ✅ 或 🔲 清單內 |
| 6 | 不經測試就改 Supabase migration | 資料庫結構錯了很難回頭 | 先在本地測試，確認後才 push |
| 7 | 把 `.env.local` 或密鑰 commit 進版控 | 安全問題 | 已在 .gitignore，別手動 add |
| 8 | 安裝新依賴不說明理由 | 一人 sideproject，每個依賴都是維護成本 | 先確認現有工具是否能解決 |

---

## 命名規則

| 類型 | 規則 | 範例 |
|------|------|------|
| 元件檔案 | PascalCase | `ExplorerMap.tsx` |
| lib 檔案 | kebab-case 或 camelCase | `tile-layers.ts`、`slug.ts` |
| 目錄 | kebab-case | `components/explorer/` |
| 路由目錄 | kebab-case | `app/canyons/[slug]/` |
| 資料庫欄位 | snake_case | `trip_date`、`created_by` |
| TypeScript 型別 | PascalCase | `CanyonDetail`、`ExplorerRoute` |
| Server Action 函式 | camelCase | `submitTripReport()` |

---

## 常見任務速查

### 加一個新頁面
1. `src/app/{route}/page.tsx` 建立頁面
2. 如需 loading skeleton → 同目錄加 `loading.tsx`
3. 如需登入才能存取 → middleware 已攔截，確認路由 pattern

### 加一個新元件
1. `src/components/{feature}/{ComponentName}.tsx`
2. 如果用到 Leaflet → 額外建 `Dynamic{ComponentName}.tsx` 包裝
3. 如果是互動元件 → 檔案頂部加 `"use client"`

### 加一個新 Server Action
1. `src/lib/{feature}/actions.ts` → `"use server"`
2. `src/lib/{feature}/types.ts` → action state 型別
3. 使用 `createServerClient()` 操作 Supabase
4. 回傳 `{ success, error }` 格式

### 加一個新資料庫表
1. 在 `supabase/migrations/` 新增 SQL migration
2. 定義 RLS policies（匿名可讀 + 登入者只能寫自己的）
3. 重新 generate `types/database.types.ts`
4. 在 `types/canyon.ts` 加對應的 view model 型別

### 加一個新的 Supabase 查詢
1. `src/lib/data/{feature}.ts` → 查詢函式
2. 使用 `createServerClient()` （因為在 Server Component 呼叫）
3. 在 `__tests__/` 寫對應測試
