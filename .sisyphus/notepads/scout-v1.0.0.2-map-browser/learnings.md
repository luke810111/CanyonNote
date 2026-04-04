## 2026-04-04
- `scripts/seed.ts` 的 tripDefs 需要同時帶入 like_count 與 parking/entry/exit 座標，SQL 驗證可直接用 `ORDER BY c.name, tr.like_count DESC` 確認八邊溪 #1 排在 #2 前面。
