---
description: パッケージを npm に公開する手順を確認するときに読む。
---

# パッケージを npm に公開する

公開対象の宣言、Trusted Publishing、版の上げ方、対応範囲の検査は `msch-publishing` スキルに従う。ワークスペースごとの設定は `msch-workspace-settings` スキルに従う。版は機能の PR で上げず、`msch publish propose` のリリース PR が上げる。パッケージが満たす基準は [`published-packages`](published-packages.md) に従う。

1. npm 側の Trusted Publisher には `publish.yml` と environment `npm` を登録し、トークンは保管しない。新しい名前の確保と登録は [`npm-web-auth`](npm-web-auth.md) に従う。
2. `vp pack` の設定に `publint: { strict: true }` と `attw: { profile: "esm-only", level: "error" }` を書き、devDependencies に `publint` と `@arethetypeswrong/core` を足す。fallow はこの 2 つの利用経路を辿れないため、`vite.config.ts` の `msch.fallow.ignoreDependencies` に載せる。
3. バンドルサイズを size-limit（`@size-limit/file`）で測るときは、次のタスクをパッケージの `run.tasks` に置き、`verify` の `dependsOn` に入れる。タスクは `size: { command: "size-limit", dependsOn: ["build"] }` とする。設定は `package.json` の `size-limit` に置く。捕まえたいのは依存パッケージの丸ごと混入のような桁違いの肥大化なので、`limit` には現在のサイズに約 10% の余裕を足した値をバイト単位で書く。余裕を超えて増えるときは `limit` を引き上げ、理由をコミットメッセージに残す。
