# スタックのテストツール

## Vite+ と Vitest

- 全体実行は `vp test`、変更影響分のみは `vp test run --since-last-run`、不安定テストのあぶり出しは `--repeats <n>` を使う（不安定なテストはリトライでごまかさず原因を直す）。
- 既定で `clearMocks` が有効なためモック履歴は次のテストへ残らない。引数別の戻り値は `vi.when(spy).calledWith(...)` で設定し、フェイクタイマーは `Temporal` にも効く。

## Effect

- `it.effect` は `TestClock` と `TestConsole` 付きで走るため、実時間 sleep ではなく `TestClock.adjust(duration)` で時計を進める。実時間が要るときは `it.live`、テスト間のレイヤー共有は `it.layer(layer)`（テストごとに再構築するときは `buildPerTest: true`）を使う。
- 本番と同じコード経路を通すため、サービスをテスト用レイヤーへ差し替えてレイヤー越しに検証する。

## Cloudflare Workers

- `@cloudflare/vitest-plugin` を使う（2026-08-19 より前の旧 `@cloudflare/vitest-pool-workers` が残るリポジトリは `@cloudflare/codemods vitest:pool-workers-to-vitest-plugin` で移行する）。
- `cloudflare:workers` から `env` と `exports` を取得でき、`exports.default.fetch(request)` で同一 isolate 内のメイン Worker を直接呼べる。
- `cloudflare:test` は `createExecutionContext`・`waitOnExecutionContext`・`runInDurableObject`・`runDurableObjectAlarm`・`listDurableObjectIds`・`applyD1Migrations`・`introspectWorkflowInstance` を備え、外向き通信モックには `@msw/cloudflare` を使う。
- ストレージはテストファイル単位で分離されるため、別ファイルで作った Durable Object は見えない。
