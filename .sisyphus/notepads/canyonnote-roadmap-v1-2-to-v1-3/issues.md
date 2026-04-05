# Issues — canyonnote-roadmap-v1-2-to-v1-3

## 2026-04-05 Session Init

### 已知問題
1. `canyons` table 的 `entry_lat/lng`, `exit_lat/lng` 為 NOT NULL，與「只用 name+region 建立新 canyon」衝突
2. `src/app/canyons/[slug]/page.tsx` 第 131-138 行直接呼叫 `canyon.entry_lat.toFixed(5)` 沒有 null 保護
3. Gate M1/M2 的 evidence 資料夾尚未建立（`- [ ] 證據保存於 .sisyphus/evidence/gate-v1.2.0.0/`）
