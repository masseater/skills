# スタックのツール

## Vite+でVitest

- `vp test` でテストを実行する。`vp test run --since-last-run` は、変更が影響するテストのみを実行する。
- `--repeats <n>` は各テストを繰り返し、不安定テストを検出する。不安定テストとは、テストまたはコード内のバグのことである。修正すること。再試行しないこと。
- `clearMocks` はデフォルトで有効になっているため、モックの呼び出し履歴が次のテストに残らない。`vi.when(spy).calledWith(...)` は、各引数の戻り値を設定する。
- 偽のタイマーは `Temporal` も偽装する。

## Effectライブラリ

- `it.effect` は `TestClock` と `TestConsole` を使用してエフェクトを実行する。スリープは待機せず、`TestClock.adjust(duration)` は時間を移動させる。`it.live` は実際のクロックを使用する。`it.layer(layer)` はテスト間でレイヤーを共有する。`buildPerTest: true` を指定すると、各テストごとにレイヤーがビルドされる。
- `it.prop` と `it.effect.prop` はプロパティテストである。`effect/testing` の `TestSchema.Asserts` は、Schema のデコーディング、エンコーディング、およびラウンドトリップをテストする。
- サービスをテスト用のレイヤーに置き換え、そのレイヤー経由でテストする。そうすれば、コードは本番と同じように動く。

## Cloudflare Workers

- `@cloudflare/vitest-plugin` は Workers ランタイムでテストを実行する。2026-08-19 より前は `@cloudflare/vitest-pool-workers` という名称だった。リポジトリ内の古い名称を、codemod `@cloudflare/codemods vitest:pool-workers-to-vitest-plugin` で移行すること。
- `cloudflare:workers` は `env`（バインディング）と `exports` をエクスポートする。`exports.default.fetch(request)` は、同一のアイソレート内でメインの Worker を呼び出す。
- `cloudflare:test` には、`createExecutionContext`、`waitOnExecutionContext`、`runInDurableObject`、`runDurableObjectAlarm`、`listDurableObjectIds`、`applyD1Migrations`、および `introspectWorkflowInstance` がある。
- 外向きのリクエストは `@msw/cloudflare` でモックする。
- ストレージは各テストファイルごとに分離される。あるファイルで作成されたDurable Objectは、別のファイルには表示されない。
