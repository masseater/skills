---
description: パッケージを npm に公開する手順を確認するときに読む。
---

# パッケージを npm に公開する

1. パッケージの `package.json` から `private` を外し、`publishConfig` を付ける。`publish.yml` はこの 2 つを見て公開対象を選ぶ。
2. 公開には Trusted Publisher（GitHub OIDC）と `--provenance` を使う。npm 側には `publish.yml` と environment `npm` を登録し、トークンは保管しない。
3. release-please を使う場合は、`verify.yml` の `release` ジョブの `if` を対象リポジトリ名に書き換え、`extra-files` でパッケージの `package.json` のバージョンも引き上げる。リリースが作られると `publish.yml` が呼ばれる。
4. `vp pack` の設定に `publint: { strict: true }` と `attw: { profile: "esm-only", level: "error" }` を書く。devDependencies には `publint` と `@arethetypeswrong/core` を足す。fallow はこの 2 つの利用経路を辿れないため、`.fallowrc.jsonc` の `ignoreDependencies` に載せる。
5. バンドルサイズを size-limit（`@size-limit/file`）で測る。パッケージの `run.tasks` に `size: { command: "size-limit", dependsOn: ["build"] }` を、`package.json` に `size-limit` の設定を置く。ルートの `vite.config.ts` に `"size-all": "vp run -r size"` を足して `verify` の `dependsOn` に入れる。対象のタスクが 1 つもないと `vp run -r` は失敗する。
6. size-limit で捕まえたいのは依存パッケージの丸ごと混入のような桁違いの肥大化であり、数バイトの揺れで main を赤くしないよう、`limit` には現在のサイズに約 10% の余裕を足した値をバイト単位で書く。余裕を超えて増えるときは `limit` を引き上げ、理由をコミットメッセージに残す。
7. 他リポジトリで動く AI が `vp pm search maintainer:r_masseater` で公開パッケージを探す際、検索結果には `description` しか表示されない。そのため `package.json` の `description` には、パッケージの機能と使う場面の両方を書く。
8. 各ツールチェーンの対応範囲を宣言し、CI でその下限と上限の両端をテストする。基準の詳細は [`published-packages`](published-packages.md) に従うこと。
