---
description: Cloudflare にデプロイするリポジトリのオリジン配置や制約を確認するときに読む。
---

# Cloudflare にデプロイするリポジトリ

Workers Paid プランを前提に設計してよい。クラウド認証は Alchemy プロファイルで管理し、Bot Fight Mode は使わない。`masseater.dev` ゾーンの WAF カスタムルールと Logpush ジョブは `masseater/masseater.dev` だけが所有する。他のリポジトリでは上書きの競合を防ぐため `OWNED_ZONE` を `Option.none()` のままにする。`APP_NAME` やスタック名を変えるとリソースが作り直される。

## 公開形態とオリジン配置

同じオリジン（`masseater.dev/<名前>/`）上のサイトは cookie や `localStorage`、IndexedDB、Service Worker を共有する。ログイン機能のあるアプリをパス配下に置くと、別ページの XSS から管理 API を叩かれる。passkey の登録先ドメインや MCP の認可 URL もホスト単位で紐づく。画面のない API・MCP を除く Web 画面は次の表に従って配置する。

| 種別                                       | 配置先と配信構成                                                                                                                           | 追加の決まり                                                                                                                                                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **ログイン機能のない公開静的ページ**       | `masseater.dev/<名前>/`（別 Worker を `routes` でゾーンに当て、Vite で事前に HTML へビルドして `main` なしの `Website.StaticSite` で配信） | Worker SSR や `runWorkerFirst`、R2 配信、CSP nonce は使わず、インラインスクリプトは Vite プラグインで外部化して `security-headers` の `STATIC_PAGE_HEADERS` を `_headers` で付ける   |
| **独自のログイン・セッションがあるアプリ** | `<名前>.masseater.dev`（独立サブドメイン）                                                                                                 | サブドメインからパス配下へ移すときは新パスの配信確認後に旧 Worker のカスタムドメインを外し、zone スタック（`Dynamic URL Redirects Write` 権限が必要）でパス・クエリ維持の 301 を張る |

### Web Analytics

既定で有効にする。サイトは Alchemy の `Rum.Site` でホストごとに宣言し、`siteToken` をトークンとして渡す。ホストを管理するスタックには `adopt(true)` と `RemovalPolicy.protect()` を付け、計測データを残したまま既存のサイトを引き継ぐ。同じホストを共有する別のスタックは `Rum.Site.lookup({ host })` で読むだけにする。SSR アプリは `start.ts` で `CF_BEACON_TOKEN` から、静的サイトはビルド時に `VITE_CF_BEACON_TOKEN` から `<head>` へ埋め込む（ゾーン自動挿入は Workers の応答に適用されないため）。作成と更新に要る `Account Settings Write` は broker が deploy 権限に含めて CI に渡す。トークンをコードに書かず、API で手作業のサイトを作らない。

## 全リソースの日本リージョン配置

Cloudflare には全製品共通の日本固定設定がないため、各リソースに最も近いヒントを指定する。

| リソース            | 指定する設定                                  | 注意点                                                   |
| ------------------- | --------------------------------------------- | -------------------------------------------------------- |
| **Workers**         | `placement: { region: "aws:ap-northeast-1" }` | `fetch` ハンドラにのみ適用される                         |
| **Durable Objects** | `get()` に `locationHint: "apac-ne"`          | 初回作成時のみ有効。他地域に作られた場合は別名で作り直す |
| **D1**              | 作成時に `primaryLocationHint: "apac"`        | 作成済みの DB には後から反映されない                     |
| **R2**              | 初回作成時に `locationHint: "apac"`           | 作成済みのバケットには後から反映されない                 |

既存のリソースを移すときはデータを捨てず、ヒント付きの新しいリソースを作ってデータを写す。件数の一致ではなく移し元の全主キー（R2 はキー）が移し先に含まれることを確かめてから切り替え、旧リソースを消す。詳細は [`move-workers-to-japan`](move-workers-to-japan.md) に書いてある。
