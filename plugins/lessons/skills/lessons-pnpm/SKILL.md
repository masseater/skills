---
name: lessons-pnpm
description: pnpm と Cargo 連携で AI が経験した失敗事例と経緯をまとめ、pnpm-workspace.yaml の Cargo 連携や configDependencies を設定するとき、Cargo のパス依存を node_modules の中へ向けるとき、Rust クレート同梱のパッケージを扱うとき、新規クローンで初回インストールするときに読む。
---

# lessons-pnpm

pnpm で AI が経験した失敗事例とその経緯をまとめる。

## cargo.enabled のまま node_modules 内のクレートへパス依存すると、新規クローンでインストールが落ちる

| 項目       | 内容                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 起きたこと | `src-tauri/Cargo.toml` が `path = "../node_modules/@r_masseater/masseater-utils/native/desktop-shell"` を参照するリポジトリで、`node_modules` のない状態から `vp install` を実行すると `cargo metadata failed ... failed to read .../native/desktop-shell/Cargo.toml` で止まり、npm パッケージも入らなかった。                                                                                                                                                                                                             |
| 原因       | `cargo.enabled: true` の pnpm 12 は、npm パッケージを展開する前に Cargo ワークスペースを読み込み、ワークスペース外のパス依存まで解決しようとする。`Cargo.lock` があっても同じ挙動になる。                                                                                                                                                                                                                                                                                                                                  |
| 避け方     | クレートを同梱した npm パッケージを `pnpm-workspace.yaml` の `configDependencies` にも登録し、パス依存を `node_modules/.pnpm-config/<パッケージ>/...` へ向ける。pnpm は `configDependencies` を通常依存や Cargo より先に展開するため、新規クローンでも `cargo.enabled: true` のままインストールが通る。`configDependencies` には通常の `dependencies` を書けないため、peer 依存のみのパッケージに限られる。なお `cargo.enabled: false` に変えると msch の `cargo-outside-pnpm` に弾かれ、pnpm も `.pnpm/rust` を作らない。 |
| 根拠       | https://github.com/pnpm/pnpm/blob/main/pnpm/docs/cargo.md の「What an install does」、https://github.com/pnpm/pnpm/blob/main/pnpm/docs/config-dependencies.md 、手元での再現（node_modules を消して `vp install`）                                                                                                                                                                                                                                                                                                         |
