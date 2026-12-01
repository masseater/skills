# 形式的手法

通常の画面描画・単純な CRUD・接着コードには使わず、手書きケースでは尽くせない並行順序や高リスク計算に絞る。

## 段階別の手法とツール

| 段階 | 適用対象 | 使うツールと接続方法 |
| --- | --- | --- |
| 1. 設計のモデル検査（実装前） | 競合・更新ロスト・二重配信・復帰不能状態を起こしうる状態機械（Durable Object プロトコル、Workflow ステップ、再試行付き Queue コンシューマー、OAuth / MCP ハンドシェイク、同期・競合解決） | Quint（TypeScript 経験者の第一選択。TLA+ 意味論に型付き構文・シミュレーター・テスト実行器を搭載）、TLA+（TLC / Apalache）、PlusCal、FizzBee、P、Alloy |
| 2. モデルベーステスト（実装後） | モデルと実装の乖離防止、および本番トレースとモデルの照合 | `quint run --mbt` で ITF トレースを吐き出し、TypeScript は `@firfi/quint-connect`、Rust は `quint-connect` クレートのドライバー越しに実装へ再生する |
| 3. 定理証明・有界検査 | 金額・サイズ・権限計算など 1 回の誤りも許されない純粋関数（先に同じ規則でプロパティテストを書いてから証明を付ける） | TypeScript は `//@ requires` / `//@ ensures` コメントから本番コードを汚さず Dafny・Lean 4 へ変換する LemmaScript、Rust は Verus / Kani、汎用証明器は Lean 4・Dafny・Rocq・Isabelle |

## AI 連携と運用規則

- **人間と機械の役割分担**：誤った証明は証明チェッカーが弾くため AI の書いた証明はそのまま受け入れ、人間は「モデルと不変条件（命題）が仕様と合っているか」の精査に集中する（[Kleppmann の議論](https://martin.kleppmann.com/2025/12/08/ai-formal-verification.html)）。検査前に不変条件を 1 文で書き出して持ち主に確認を取る。
- **モデルの粒度と反例の回収**：コードと同規模のモデルは発見を生まないため、不変条件に関わる状態と遷移だけに絞る。モデル検査で見つかった反例はすべて実装側のテストケースへ変換する。
- **エージェントからの実行**：Quint 公式スキル、TLA+ 拡張の MCP サーバー＋スキル、leanprover 公式スキル＋`lean-lsp-mcp` で直接動かせる（一覧は [Quint の検証ツールリファレンス](https://quint.sh/guides/formal-verification-tools)）。クラウドセッション前提で進める前にツール一式がセッション上で動くか確かめ、シード固定・終了コード判定のコマンドとして回す。
