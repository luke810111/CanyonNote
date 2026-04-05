# Decisions — canyonnote-roadmap-v1-2-to-v1-3

## 2026-04-05 Session Init

### Task 16 前置決策
- canyons 座標欄位需要改為 nullable，以支援「只用 name + region 建立新 canyon」
- detail page 需要對 null coords 做 graceful 處理（條件渲染，不呼叫 .toFixed()）
- slug UNIQUE constraint 需要確認是否存在
- GPX time extraction 需要確認是否已實作
