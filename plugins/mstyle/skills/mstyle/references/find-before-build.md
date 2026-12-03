---
description: 新しい処理やツールを書く前に、既存の手段を探す順序と用途別の定番を確かめるときに読む。
metadata:
  keywords: 既存, 探す, 自作, ライブラリ選定, 車輪の再発明
---

# 既存の手段を探す

## 探す順序と選び方

定番の手段に載っていない用途でも、いきなり書かず上から順に探す。学習時点より後に出たものや非公開のものは知らないので、知らないものほど一覧を直接確かめる。検索結果の要約には一部のパッケージしか出ないため、候補のスコープ配下や `packages/` の一覧を直接確かめる。

| 順序 | 探す場所                               | 探し方・選定基準                                                                                                                                                                                                                                                                                                                           |
| ---- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1    | ランタイム標準・Effect モジュール      | Web 標準 API と `effect` パッケージのモジュール一覧を直接見る                                                                                                                                                                                                                                                                              |
| 2    | モノレポ内ワークスペース・導入済み依存 | プロンプトに `kogane:` 一覧があれば最優先で読む。[masseater/masseater.dev](github:masseater/masseater.dev) 等ではルートで `grep -h '"description"' */*/package.json` を実行して全ワークスペースを走査し、pnpm がリンクした依存スキル（旧 `.intent/hooks` が残る環境は `vp exec intent list` と `vp exec intent load <pkg>#<skill>`）も読む |
| 3    | masseater の公開パッケージ             | 通常の npm 検索では人気順に埋もれるため `vp pm search maintainer:r_masseater` で一覧し、`https://unpkg.com/<name>/README.md` で用途を確認して未導入でも追加する                                                                                                                                                                            |
| 4    | npm 上の既存ライブラリ・生成 SDK       | 標準規格や普及した形式は既存実装がある前提で RFC・W3C・ECMA・ISO の番号や形式名で探し、複数候補からは保守継続・型定義あり・依存少のものを 1 つ選ぶ                                                                                                                                                                                         |

## 用途別の定番手段

| 用途                                                                                                | 使う手段                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 配列・オブジェクト・文字列のユーティリティ（`groupBy`、`chunk`、`debounce`、deep merge / equality） | `es-toolkit`                                                                                                                                                                                    |
| 外部入力（URL、メール、日付文字列、JSON 構造）のパースと検証                                        | `Schema`                                                                                                                                                                                        |
| 環境変数・設定値の読み込み / シークレット保持（ログ秘匿）                                           | `Config` / `Redacted`                                                                                                                                                                           |
| 日時・タイムゾーン・期間の計算 / cron パースと次回実行算出                                          | `DateTime`、`Duration` / `Cron`                                                                                                                                                                 |
| リトライとバックオフ                                                                                | `Schedule.exponential` + `Schedule.jittered` による `Effect.retry`                                                                                                                              |
| 並行数制限・ロック・キュー・キャッシュ / 値の形による分岐                                           | `Semaphore`、`Queue`、`Cache` / `Match`                                                                                                                                                         |
| Base64・Hex 変換 / UUID・乱数・ランダム文字列 / ハッシュ・署名・暗号化                              | `effect/encoding`（`Base64`、`Base64Url`、`Hex`） / `crypto.randomUUID`、`Random`、`Hex.encode(crypto.getRandomValues(...))` / `crypto.subtle`                                                  |
| CLI 引数・サブコマンド解析 / シェル文字列エスケープ                                                 | `effect/cli`（`Command`、`Flag`、`Argument`） / `shell-quote`                                                                                                                                   |
| YAML / Markdown のパースと変換                                                                      | `yaml` / `remark`                                                                                                                                                                               |
| 外部 HTTP のテストモック                                                                            | `HttpClient.make` で `HttpClient` を差し込む                                                                                                                                                    |
| Effect からの外部 API・SaaS クライアント                                                            | 手書きラッパーを作らず (1) 公式 Effect パッケージ → (2) `@distilled.cloud/<service>`（例：`@distilled.cloud/cloudflare`） → (3) `@effect/openapi-generator` の `openapigen` で OpenAPI から生成 |
| SQL とマイグレーション / 認証・セッション・パスキー・API キー / TOTP                                | `drizzle-orm` / `better-auth` / `otpauth`                                                                                                                                                       |
| React のデータ取得 / フォーム / テーブル / 仮想スクロール / デバウンス・レート制限                  | `@tanstack/react-query` / `@tanstack/react-form` / `@tanstack/react-table` / `@tanstack/react-virtual` / `@tanstack/react-pacer`                                                                |
