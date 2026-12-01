# モンキーテストの種類別の再発防止

`monkey-test` が出す `kind` ごとに、修正スレッドが同じ PR に含めるべき直し方と再発防止策を定める。機械で判定できるものは `msch` の検査・lint・テストに落とし、できないものだけスキルの規則に書く（何を選んだかは依頼への返信に明記する）。

| `kind` | 起きている事象 | 原因の直し方と再発防止策 |
| --- | --- | --- |
| **`cli-startup`** | 公開 bin が起動直後に落ちる（依存更新後の `ERR_PACKAGE_PATH_NOT_EXPORTED`・`ERR_MODULE_NOT_FOUND` 等） | 壊した依存範囲の絞り込みまたは import 修正を行い、公開時の `msch-publishing`（compat の `--help` 検証）が見落とした理由を調べて検査を補う |
| **`cli-crash`** | 不正入力や未知フラグでスタックトレースを出して落ちる | 入口の `runMain` と引数解釈を直して利用者向け 1 行説明＋終了コードにし、他の bin にも横展開したうえで「共通エラー整形部品の使用」を検査化する |
| **`cli-hang`** | 標準入力を閉じても入力待ち等で終了しない | 無入力時の分岐抜けを塞ぎ、入力読み取りに上限を置く |
| **`page-load` / `page-error` / `page-server-error`** | 画面読込失敗、操作後の未捕捉エラー、GET の 5xx | 遷移競合はアプリごとの握りつぶしではなくルーター設定で直し、同じ画面操作を Playwright / E2E テストに足す |
| **`desktop-load` / `desktop-error` / `desktop-server-error`** | `tauri.conf.json` の開発サーバー＋模擬 IPC（空応答）での Tauri フロントエンド失敗 | 空の IPC 応答で落ちる箇所は応答欠落を型で表して扱い、同じ操作をテストに足す（Rust 側の不具合はここには出ない） |
| **`doc-build` / `doc-layout` / `page-layout`** | 長大語・巨大表・深い入れ子・空見出し・危険 href 等での生成失敗、または幅 320〜1920・明暗別の横はみ出し・ナビ溢れ・検索枠超過 | 個別入力の見た目調整ではなく生成ツールの CSS と変換部品で直し（長文折り返し／省略、表の横スクロール、入れ子インデント上限）、再現入力をツールのテストに足す |
| **`mcp-contract`** | 自作 MCP の `tools/list`・`tools/call` 規約違反（エラー説明欠落、`outputSchema` 不一致、一覧順序の揺れ） | 個別ツール任せにせず、ツール登録の共通部品側で `outputSchema` 必須・原因と次手つきエラー・順序固定を強制する |
| **`mcp-server-error` / `mcp-crash` / `mcp-hang`** | 不正引数（型違い・必須欠落・未知項目・長文・制御文字）での内部エラー・切断・30 秒無応答 | 引数検証は入力スキーマに任せ、スキーマ通過後の例外は共通部品でエラー結果へ変換する（対象は `readOnlyHint: true` のみ。トークンなしで `monkey.skip mcp <host> no access token` が出た専用サーバーは [monkey-test-portal-run](monkey-test-portal-run.md) で走らせ直す） |
