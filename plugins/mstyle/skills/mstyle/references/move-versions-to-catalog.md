---
description: msch のバージョンを上げたあとの catalog 移行を済ませるときに読む。
---

# msch を上げたあとの移行を済ませる

検査が増えたバージョンの msch に上げると、利用側のリポジトリが新しい検査に引っかかる。公開パッケージに移行ツールは作らない方針のため、コーディングエージェントが指摘を 1 件ずつ手で直す。別 PR に分けると `main` の verify がその間ずっと赤くなるため、必ず msch を上げる PR の中で一緒に直す。

## 手順

1. `vp exec msch` を実行し、指摘を洗い出す。
2. `uncataloged-dependency` の指摘ごとに次の順で直す。
   - 依存パッケージの名前とバージョンを、ルートの `pnpm-workspace.yaml` の `catalog:` 末尾に 1 行足す。足す前に同名のエントリがすでに `catalog:` へ入っていないか確かめ、同じバージョンがあれば足さない。異なるバージョンが入っている場合はどちらに揃えるか決めてから全 `package.json` を揃え、黙って片方に寄せない。
   - `package.json` 側のバージョン指定を `catalog:` に書き換える。
3. msch 0.64.0 で廃止された `msch-publish prepublish` の残骸を消す。公開は OIDC の Trusted Publishing に一本化されており、tarball への `npm publish` では `prepublishOnly` が走らない。公開パッケージの `scripts.prepublishOnly` に `vp exec msch-publish prepublish .` が残っていれば削除する。
4. `vp install`、`vp exec msch`、`vp run verify` を順に実行し、指摘が 0 件になったことを確かめる。

## してはいけないこと

- YAML の構文木を組み直すツールで `pnpm-workspace.yaml` を書き換えない。pnpm の書き込み関数（`@pnpm/workspace.workspace-manifest-writer`）を通すと、`key: # exit: ...` のような行末コメントが次の行へ移動し、引用符の種類も変わる。行末の `# exit:` は msch-exits が読むため、位置がずれると別の検査に落ちる（masseater.dev で確認済み）。該当行をテキストとして足すだけの編集にとどめる。
- 指摘を黙らせるために検査の設定を変えない。
