---
name: lessons-pnpm
description: pnpm-workspace.yaml の Cargo 連携や configDependencies を設定するとき、Cargo のパス依存を node_modules の中へ向けるとき、Rust クレート同梱のパッケージを扱うとき、新規クローンで初回インストールするときに読む。
---

# lessons-pnpm

## cargo.enabled のまま node_modules 内のクレートへパス依存すると、新規クローンでインストールが落ちる

| 項目       | 内容                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 起きたこと | `src-tauri/Cargo.toml` が `path = "../node_modules/@r_masseater/desktop-shell/native/desktop-shell"` を参照するリポジトリで、`node_modules` のない状態から `vp install` を実行すると `cargo metadata failed ... failed to read .../native/desktop-shell/Cargo.toml` で止まった。                                                                                                                                                             |
| 原因       | `cargo.enabled: true` の pnpm 12 は、npm パッケージを展開する前に Cargo ワークスペースを読み込み、ワークスペース外のパス依存まで解決しようとする。`Cargo.lock` があっても同じ。                                                                                                                                                                                                                                                              |
| 避け方     | クレートを同梱した npm パッケージを `pnpm-workspace.yaml` の `configDependencies` にも登録し、パス依存を `node_modules/.pnpm-config/<パッケージ>/...` へ向ける。pnpm は `configDependencies` を Cargo より先に展開する。`configDependencies` は `dependencies` を持つパッケージを入れられないため、peer 依存のみのパッケージに限る。`cargo.enabled: false` にすると msch の `cargo-outside-pnpm` に弾かれ、pnpm も `.pnpm/rust` を作らない。 |
| 根拠       | https://github.com/pnpm/pnpm/blob/main/pnpm/docs/cargo.md の「What an install does」、https://github.com/pnpm/pnpm/blob/main/pnpm/docs/config-dependencies.md 、手元での再現（node_modules を消して `vp install`）                                                                                                                                                                                                                           |
