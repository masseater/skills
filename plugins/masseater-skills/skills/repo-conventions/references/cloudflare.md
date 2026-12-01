# Cloudflare にデプロイするリポジトリ

Workers Paid プランを前提に設計してよい。クラウド認証は Alchemy プロファイルで管理し、Bot Fight Mode は使わない。`masseater.dev` ゾーンの WAF カスタムルールと Logpush ジョブは `masseater/masseater.dev` だけが所有し、他リポジトリでは上書き競合を防ぐため `OWNED_ZONE` を `Option.none()` のままにする（`APP_NAME` やスタック名を変えるとリソースが再作成される点に注意する）。

## 公開形態とオリジン配置

同じオリジン（`masseater.dev/<名前>/`）に置いたサイトは cookie・`localStorage`・IndexedDB・Service Worker を共有するため、ログインを持つアプリをパス配下に置くと別ページの XSS から管理 API を叩かれる（passkey 登録先ドメインや MCP 認可 URL もホスト単位で紐づく）。画面を持たない API・MCP 以外の Web 画面は次の表に従って配置する。

| 種別                                     | 配置先と配信構成                                                                                                                             | 追加の決まり                                                                                                                                                                         |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **ログインを持たない公開静的ページ**     | `masseater.dev/<名前>/`（別 Worker を `routes` でゾーンに当て、TanStack Start で事前 HTML 化して `main` なしの `Website.StaticSite` で配信） | Worker SSR・`runWorkerFirst`・R2 配信・CSP nonce は使わず、インラインスクリプトは Vite プラグインで外部化して `security-headers` の `STATIC_PAGE_HEADERS` を `_headers` で付ける     |
| **独自ログイン・セッションを持つアプリ** | `<名前>.masseater.dev`（独立サブドメイン）                                                                                                   | サブドメインからパス配下へ移すときは新パスの配信確認後に旧 Worker のカスタムドメインを外し、zone スタック（`Dynamic URL Redirects Write` 権限が必要）でパス・クエリ維持の 301 を張る |

- **Web Analytics**：既定で有効にする。サイトは Alchemy の `Rum.Site` でホストごとに宣言し、`siteToken` をトークンとして渡す。ホストを持つスタックは `adopt(true)` と `RemovalPolicy.protect()` を付け、計測データを残したまま既存のサイトを引き継ぐ。同じホストを共有する別のスタックは `Rum.Site.lookup({ host })` で読むだけにする。SSR アプリは `start.ts` で `CF_BEACON_TOKEN` から、静的サイトはビルド時に `VITE_CF_BEACON_TOKEN` から `<head>` へ埋め込む（ゾーン自動挿入は Workers 応答に効かないため）。作成と更新に要る `Account Settings Write` は、broker が deploy 権限に含めて CI に渡す。トークンをコードに書かず、API で手作業のサイトを作らない。

## 全リソースの日本リージョン配置

Cloudflare には全製品共通の日本固定設定がないため、各リソースに最も近いヒントを指定する。

| リソース            | 指定する設定                                  | 注意点                                                   |
| ------------------- | --------------------------------------------- | -------------------------------------------------------- |
| **Workers**         | `placement: { region: "aws:ap-northeast-1" }` | `fetch` ハンドラにのみ効く                               |
| **Durable Objects** | `get()` に `locationHint: "apac-ne"`          | 初回作成時のみ有効。他地域に作られた場合は別名で作り直す |
| **D1**              | 作成時に `primaryLocationHint: "apac"`        | 既存 DB には後から効かない                               |
| **R2**              | 初回作成時に `locationHint: "apac"`           | 既存バケットには後から効かない                           |

既存リソースを移すときはデータを捨てず、ヒント付きの新リソースを作ってデータを写し、**件数一致ではなく移し元の全主キー（R2 はキー）が移し先に含まれること**を確かめてから切り替えて旧リソースを消す（詳細は [`move-workers-to-japan`](../usecases/move-workers-to-japan.md) も読むこと）。
