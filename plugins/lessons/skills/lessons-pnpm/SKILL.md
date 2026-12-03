---
name: lessons-pnpm
description: pnpm-workspace.yaml の cargo や configDependencies を設定するとき、Cargo のパス依存を node_modules の中へ向けるとき、npm パッケージに同梱した Rust の crate を使うとき、新しいリポジトリで初めて vp install するときに読む。AI が過去に踏んだ落とし穴と経緯を集めている。
---

# lessons-pnpm

pnpm で AI が踏んだ落とし穴と、その経緯を集める。

## cargo.enabled のまま node_modules の中の crate へパス依存すると、新しいクローンで install が落ちる

| 項目       | 内容                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 起きたこと | `src-tauri/Cargo.toml` が `path = "../node_modules/@r_masseater/masseater-utils/native/desktop-shell"` を読むリポジトリで、`node_modules` の無い状態から `vp install` すると `cargo metadata failed ... failed to read .../native/desktop-shell/Cargo.toml` で止まり、npm のパッケージも入らない。                                                                                                                                                                                           |
| 原因       | `cargo.enabled: true` の pnpm 12 は、npm のパッケージを入れる前に Cargo のワークスペースを読み、ワークスペース外のパス依存まで解決する。`Cargo.lock` があっても同じだった。                                                                                                                                                                                                                                                                                                                  |
| 避け方     | crate を同梱した npm パッケージを `pnpm-workspace.yaml` の `configDependencies` にも入れ、パス依存を `node_modules/.pnpm-config/<パッケージ>/...` へ向ける。pnpm は config dependency を通常の依存と Cargo より先に入れるので、新しいクローンでも `cargo.enabled: true` のまま install が通る。config dependency は通常の `dependencies` を持てないので、peer だけのパッケージに限る。`cargo.enabled: false` にすると msch の `cargo-outside-pnpm` が止め、pnpm は `.pnpm/rust` も作らない。 |
| as-of      | 2026-12-03                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 根拠       | https://github.com/pnpm/pnpm/blob/main/pnpm/docs/cargo.md の「What an install does」、https://github.com/pnpm/pnpm/blob/main/pnpm/docs/config-dependencies.md 、手元での再現（node_modules を消して `vp install`）                                                                                                                                                                                                                                                                           |

## masseater-utils のサブパスを使うアプリは、その peer を自分で依存に書く

| 項目       | 内容                                                                                                                                                                                                                                                       |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 起きたこと | `@r_masseater/masseater-utils/desktop-shell/vite` を読むアプリで、install は通るのに `vp run verify` が `Cannot find package '@tailwindcss/vite'`、続けて `@vitest/browser-playwright` と `dejavu-fonts-ttf` で task graph の読み込みに失敗した。          |
| 原因       | masseater-utils は多くのサブパスを持つので、外部パッケージをすべて省略可能な peer にしている。pnpm は省略可能な peer を入れないので、足りないものは読み込んだときに初めて分かる。                                                                          |
| 避け方     | 使うサブパスの dist から import と `import.meta.resolve` をたどり、`peerDependencies` にあるものをアプリの依存に足す。1 つずつ verify で見つけると往復が増える。ブラウザで画面を撮るタスクを使うなら `@vitest/browser-playwright` と `playwright` も要る。 |
| as-of      | 2026-12-03                                                                                                                                                                                                                                                 |
| 根拠       | masseater-utils 0.9.1 の package.json の `peerDependenciesMeta`                                                                                                                                                                                            |
