# Learnings — canyonnote-roadmap-v1-2-to-v1-3

## 2026-04-05 Session Init

### 技術棧
- Next.js 15 (App Router), Supabase, Leaflet, Vercel
- TypeScript, Vitest, Playwright

### 已完成 Milestones
- M1 (V1.2.0.0): Tasks 1-5 全部 [x]
- M2 (V1.2.1.0): Tasks 6-9 全部 [x]
- Gate M1 + Gate M2 大部分 [x]（只剩 evidence 資料夾未建）

### 目前狀態
- 最新 commit: `c03beba ignore vercel`
- 有 `V1.2.2.0` commit (159b5bb) 和 `V1.2.0.0` commit (475c857)
- 下一個任務: **Task 16 — V1.2.1.1 前置驗證與基礎補強**

### Schema 現況（已確認）
- `canyons` table: `entry_lat`, `entry_lng`, `exit_lat`, `exit_lng` 目前為 `NOT NULL`
- `database.types.ts` 中 canyon Insert 型別也要求這四個欄位必填
- `src/app/canyons/[slug]/page.tsx` 對 `entry_lat.toFixed()` 沒有 null 保護

### 關鍵決策（已鎖定）
- Auth: Email+密碼
- 投稿時可同時建立新 canyon（最小欄位 `name + region`）
- 投稿先直接公開
- like_count 延後到 V1.2.2.0 之後

## 2026-04-05 Task 16 完成
- GPX time extraction: 新增
- Canyon INSERT RLS: 已存在（20260405134510_add_write_rls_policies.sql）
- Slug UNIQUE: 已存在（20260403171918_create_canyons_table.sql）
- Slug 生成工具: src/lib/utils/slug.ts
- Nullable coords migration: 20260405150000_make_canyon_coords_nullable.sql
- Detail page null safety: src/app/canyons/[slug]/page.tsx 128-143 行

## 2026-04-05 Task 17 完成
- ContributeForm 重構位置: src/components/contribute/ContributeForm.tsx
- GPX 預覽地圖組件: 重用 src/components/map/DynamicSimplifiedTrackMap.tsx
- trip_date 自動填入: 上傳後於 client 端呼叫 parseAndValidateGpx，將 result.trip_date 寫入受控 date input
- build: pass

## 2026-04-05 Task 18 完成
- canyon_mode: select | create（useState 切換，form hidden name="canyon_mode"）
- 原子化策略: application-level rollback — 記錄 createdCanyonId，若 GPX 解析或 trip_report INSERT 失敗則 DELETE canyon
- slug 衝突錯誤碼: 23505（PostgreSQL unique_violation）
- redirect 邏輯: create 模式直接用 newCanyon.slug，select 模式先查 canyon.slug 再 redirect
- Canyon INSERT 需包含 created_by（RLS WITH CHECK requires auth.uid()）
- build: pass
## 2026-04-05 Task 19 完成
- npm run build: pass
- npm run test: pass, 1 failure (allowed pre-existing: summary-facts.test.ts)
- playwright list: pass
- Gate M2.1: pass
