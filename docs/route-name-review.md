# 路線名稱管理與上線檢查

## 行為

- 原始 GPX 的 `<name>` 與檔案內容不變，不再用作公開探訪標題。
- 新溪谷由投稿者提出建議名稱，資料庫預設 `pending`；管理員確認後才成為 `approved`。
- 公開標題由正式路線名稱與探訪日期組合。已確認名稱可以再次修改，UUID、slug 與舊網址維持不變。
- 管理員登入後可見站內待確認數量，點入 `/admin/routes` 處理；看過不等於處理完成。
- 新投稿或編輯後回到個人頁；待確認項目可進入私人地圖預覽。
- 可把待確認溪谷歸入已確認溪谷；資料庫交易會搬移探訪紀錄及航點，保留媒體關聯與原始 GPX。
- 既有溪谷在升級時維持公開，不自動改名；例如檔名型的既有名稱須由管理員另外核對後修改。

## 權限與限制

- 管理員名單在 `public.route_administrators`，一般會員不能自行加入、更新或刪除。
- 匿名及非投稿者不能直接讀取待確認溪谷、探訪 GPX、航點、標註或媒體列；不是僅靠畫面隱藏。
- 管理員判定使用資料庫函式，不使用可由會員修改的 `user_metadata`。
- 公開查詢仍使用無登入 cookie 的 client；私人預覽與管理頁不進共用資料快取。
- GPX 下載經過登入者 RLS，回應 `private, no-store`；匿名只能下載已確認路線。
- **公開照片 bucket 不提供檔案隱私**：待確認媒體列雖不可公開查詢，已知照片 URL 仍可直接讀取。本功能不是儲存桶私有化。

## 正式環境進度（2026-12-14）

- 已備份 `public` schema 與資料：`C:\Users\LKK\AppData\Local\Temp\opencode\canyonnote-route-review-backup-20261214\public-schema.sql`、`public-data.sql`。不包含 Auth 帳號資料或 Storage 檔案，不是全服務備份。
- 正式專案 `tsmzekamuuatlnubldsf` 已套用 `20261214000000_route_name_review.sql`，並只登記這筆 migration 為 applied；未重跑歷史 migration。
- 使用者指定的既有已驗證會員已授予管理權限；驗證管理員總數為 1，指定帳號的 `is_route_admin()` 為 true。管理員身分不寫入公開程式設定。
- 驗證原有 10 條溪谷與 10 筆探訪紀錄保留、所有既有溪谷為 approved；匿名 API 可讀原有公開紀錄，但不可讀管理員名單或自行取得管理權限。
- 套用後 localhost:3000 Playwright 首頁 smoke 通過；尚未繼承真實管理員瀏覽器登入狀態驗證操作。
- **程式仍在工作分支，尚未合併 main／部署**；工作分支提交或推送不等於正式發布。正式網站目前不一定具備管理入口，正式版號仍為 V1.6.0.0，不可視為完整發版。
- 管理員提示與管理頁可先在本機新版程式登入後確認。正式發布仍需版號、文件同步與部署驗證。

## 上線順序

1. 備份正式資料庫並檢查現有 `pg_policies`。migration 會替換五張內容表的 SELECT policies。（已完成 public 備份與核對）
2. 本機 SQL、瀏覽器流程驗證通過後，套用 `supabase/migrations/20261214000000_route_name_review.sql`。（已完成，勿重跑）
3. **由使用者確認管理員的既有登入 Email**；不要自動把第一位會員或所有投稿者升為管理員。（已完成）
4. 在 Supabase SQL Editor 以可信管理身分執行下列 SQL（替換 Email），確認只命中指定帳號：

   ```sql
   select id, email from auth.users where lower(email) = lower('管理員的登入Email');
   insert into public.route_administrators(user_id)
   select id from auth.users where lower(email) = lower('管理員的登入Email')
   on conflict do nothing;
   ```

5. 部署對應程式；未套 migration 前不要單獨發布新版程式，否則新增欄位查詢會失敗。
6. 用真實管理員現有瀏覽器登入狀態驗證待處理提示、確認、再次改名；另以匿名瀏覽器驗證待確認路線不可讀。
7. 本次主線版本為 v1.7.0.0，依 SOP 同步 `app-version.ts`、TK / EV / PJ 與 Agent 目前版本；正式部署須另行驗證。

撤銷管理權限：由可信資料庫管理身分刪除該使用者的 `route_administrators` 列，不刪會員資料。

## 測試

```powershell
npm run test
npm run build
powershell -ExecutionPolicy Bypass -File scripts/test-route-review.ps1
```

整合測試使用獨立 Docker PostgreSQL、PostgREST 與測試專用 Auth `/user` adapter，不讀正式資料庫、不寄登入信、不輸入真實密碼。Next.js 在 `localhost:3100` 使用獨立 `.next-route-review`，避免干擾使用者的 `localhost:3000`。

SQL 測試涵蓋角色隔離、不可自行取得管理權限、不可繞過審核、重複改名及合併資料保留。瀏覽器測試涵蓋投稿、私人預覽、管理提示、核准、再次改名與公開顯示；**不代表正式 GoTrue 登入及完整既有 E2E 已驗證**。

## v1.7.0.0 發布驗收（2026-12-15）

- 本次包含路線名稱審核、每次探訪的溯溪／溪降／混合分類、單筆摘要，以及影片定位說明與另開 Drive 連結。
- 使用者回覆「以確認」，確認真實帳號新增／編輯、管理員審核及兩支 Drive 影片的功能性手動驗收，並同意 v1.7.0.0 合併 main；環境未指明，不記成代理親自繼承登入驗證或正式站 rollout 通過。
- 自動測試證據與人工回報分開保存；自動 Drive 播放進度測試未通過，不能寫成完整 E2E 全綠。
- `20261214000000` 與 `20261214010000` 均已套用正式資料庫，勿重跑；正式站部署與部署後管理者／公開頁面驗證仍須獨立確認。
