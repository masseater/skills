# 基準の背景

## 17. OS の直近変更 (2026-08〜2026-11)

### macOS 27 (`2026-09-14`; `10-26` に 27.2、`11-09` に 27.2.1、`11-03` に 27.3 beta 1)

出典：[macOS 27 リリースノート](https://developer.apple.com/documentation/macos-release-notes/macos-27-release-notes)、[27.2 リリースノート](https://developer.apple.com/documentation/macos-release-notes/macos-27_2-release-notes)、[Developer News](https://developer.apple.com/news/)。

| 変化 | 利用者への影響 | Tauri で要る対応 |
| --- | --- | --- |
| Apple silicon 専用。Rosetta は 27 が最後で 28 では Intel アプリ不可（27.2 以降は更新時に Rosetta を自動削除しない） | Intel 向けアプリに「macOS 28 では動作しない」警告が出る | `arm64` またはユニバーサルでビルドし、x86 専用の同梱バイナリがないか検査する（`hostArchitecture` なしの `.pkg` は `arm64` 扱い） |
| 旧 Developer ID Sub-CA が `2027-02-01` に失効 | 旧証明書署名の `.pkg` が導入不可になる | G2 証明書で再署名・再公証する |
| 他開発者のアプリデータコンテナが既定拒否。XProtect がブラウザプロファイル等を保護し TCC DB の直接読取も不可 | インポートが黙って失敗する | `EPERM` を検知して設定画面へ案内する |
| フルディスクアクセス付与手順の厳格化を発表（時期未定） | 警告が増えた付与フローになる見込み | フルディスクアクセスに依存しない |
| ローカルネットワーク権限の削除・再設定が可能に (27.2) | 実行中に権限を取り消されうる | 実行中の権限取り消しを処理する |
| メニューアイコンが既定で非表示 | アプリメニューからアイコンが消える | 27 SDK ビルド時は `preferredImageVisibility` を指定する |
| 「開く」「保存」パネルを「ウィンドウ」メニューから移動可能。ジェスチャー認識が既定で排他動作 | − | − |
| `launchd` が `quarantine` 属性付き plist を読まない | 導入済み LaunchAgent が起動しない | 導入時に `quarantine` 属性を外す |
| Safari 27 と WKWebView（macOS 26・Sequoia も同様）でスクロールアンカリング既定有効化、同一ページ内遷移への CSP 適用、`data:` リダイレクト遮断、ループバック Secure Cookie 許可 | スクロール位置ずれや旧 JS の停止が起きる | 実画面を再テストする |
| Siri AI 向け App Intents（27.3 beta、開発用のみ。App Store 提出は 2027 年春〜） | 未影響 | Web 層からは呼べず Swift 拡張が要る |
| Liquid Glass 採用の要否 | 未確認 | 未確認 |

### Windows 11 26H2 (`2026-09-29`)

出典：[IT Pro guide](https://techcommunity.microsoft.com/blog/windows-itpro-blog/an-it-pro%e2%80%99s-guide-to-windows-11-version-26h2/4559760)（26H1 は新型 Arm PC 専用別系統で 26H2 へ直接更新不可）。

| 変化 | 利用者への影響 | Tauri で要る対応 |
| --- | --- | --- |
| OS 再導入なしで Smart App Control を切替可能に（`2026-04` 以降） | 有効化端末が増え未署名ソフトが遮断される | 全 `exe`・`DLL`・サイドカーに署名する |
| 管理者保護が一般提供され 10 月更新でセキュリティベースライン既定に | 昇格のたびに Windows Hello を要求される | ユーザー単位インストールにする |
| Windows Update 連携のアプリ更新（オプトイン） | − | − |
| 非パッケージアプリのカメラ・マイク・位置情報権限管理と署名必須の Baseline Security Mode（Insider 検証中、時期未定） | 未署名アプリが「未署名」や誤名で警告表示される | 署名と発行元情報を揃える |
| WebView2 が 152 から 2 週間周期になり Beta 検証期間が約 21 日に短縮（[告知](https://github.com/MicrosoftEdge/WebView2Announcements/issues/137)） | 退行が早期に表面化する | Edge Beta・Dev で CI を回す（固定版同梱は更新頻度が倍増） |
| Windows MCP はプレリリース継続。Microsoft Execution Containers が一般提供（[2026-10-07](https://blogs.windows.com/windowsdeveloper/2026/10/07/microsoft-execution-containers-policy-driven-containment-for-ai-agents/)） | − | OS へ MCP コネクタを公開するには MSIX または MCPB のパッケージ ID が要る |
| `2026-10-22` 施行 Microsoft Store ポリシー 7.20 | − | [`criteria`](desktop-criteria.md) の 1 章を参照 |

### Linux

| 変化 | 利用者への影響 | Tauri で要る対応 |
| --- | --- | --- |
| GNOME 50 (`2026-03`) と Plasma 6.8 (`2026-10-14`) で X11 セッション廃止、Ubuntu 26.10 (`10-15`)・Fedora 45（11 月上旬）がそのまま出荷 | X11 前提のグローバルホットキー・位置指定・画面キャプチャが動かない | ポータルを使い位置設定 API に頼らない。サイズと最大化状態のみ自前保存する |
| GTK 4.23 (GNOME 51) が `xdg-session-management-v1` でウィンドウ位置復元 | GTK4 アプリは前回位置に開く | Tauri は GTK3 のため対象外 |
| GNOME Software と Ubuntu App Center が導入前に権限を表示 | 過剰な権限が可視化される | 権限を最小限に絞る |
| WebKitGTK 2.54 (`2026-09`) がコンポジターを Skia へ切替 | 描画差や表示崩れが起きうる | 2.54 でテストする（LTS には未収録） |
| Ubuntu 26.10 が Rust 製 coreutils を採用 | − | インストーラーとシェルスクリプトを検証する |
| Flatpak 1.18.1〜1.18.4 でサンドボックス脱出修正 | − | − |

## 18. 規格・ライセンス・法規制

| 枠組み | 要点 | 個人の無償アプリへの適用 |
| --- | --- | --- |
| [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html) | 9 品質特性（機能適合性・性能効率性・互換性・相互作用能力・信頼性・セキュリティ・保守性・柔軟性・2023 年追加の安全性。利用時品質は ISO/IEC 25019 へ分離。副特性の一部は [Sonar](https://www.sonarsource.com/resources/library/iso-iec-25010-explained/) 参照） | 法的義務なし（抜け漏れ点検用） |
| [OWASP Desktop App Security Top 10](https://owasp.org/www-project-desktop-app-security-top-10/) | 2021 年版（インジェクション・認証・機密露出・暗号誤用・認可不備・設定ミス・非暗号通信・低コード品質・脆弱部品・ログ不足）。WebView 側には [ASVS 5.0.0](https://asvs.owasp.org/) (`2025-05-30`) が該当 | 法的義務なし |
| Tauri 2 外部監査 | Radically Open Security（`2023-11`〜`2024-08`）の指摘 23 件（High 11 件）は 2.0 までに修正済み（[報告書](https://github.com/tauri-apps/tauri/blob/dev/audits/Radically_Open_Security-v2-report.pdf)、参考：[Electron 20 項目](https://www.electronjs.org/docs/latest/tutorial/security)） | − |
| EU サイバーレジリエンス法（CRA, 2024/2847） | `2026-09-11` から悪用中脆弱性・重大インシデント報告義務（24h / 72h / 14 日）、`2027-12-11` 全面適用（最低 5 年サポート・更新 10 年提供・SBOM・脆弱性窓口・安全更新・CE マーク、[欧州委員会](https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act)） | 商業活動のみ対象で非収益化 FLOSS は対象外（有料版・サービス収益化・セキュリティ/互換性目的外の個人データ要求で対象化。寄付の扱いは解釈が割れている） |
| 欧州 EN 301 549 | `2026-09-02` 公開の v4.1.1（条項 11.7）が WCAG 2.2 AA を引用。EU 官報掲載（2026 年末見込み）までは v3.2.1 (WCAG 2.1) が法的効力を持つ（[AccessibleEU](https://accessible-eu-centre.ec.europa.eu/content-corner/news/european-accessibility-standard-en-301-549-has-been-updated-2026-09-07_en)） | 個人の非営利アプリは義務対象外 |
| EU AI 法第 50 条 | `2026-08-02` 適用。チャットボット・エージェント・ディープフェイク・未確認の公益 AI 生成文に開示義務（誤字修正・整形・翻訳・人間確認済み文は除外） | [`criteria`](desktop-criteria.md) の 12 章を参照 |
| 改正個人情報保護法（令和 8 年法律第 56 号） | `2026-07-17` 公布、2 年以内施行（政令は `2026-10-14` 時点で未定）。課徴金、16 歳未満の法定代理人同意、顔特徴データ規定、AI 開発を含む統計作成の同意例外を追加（[個人情報保護委員会](https://www.ppc.go.jp/personalinfo/legal/r8kaiseihogohou/)） | クラッシュレポート・テレメトリへの適用は未調査 |
| 電気通信事業法 外部送信規律（第 27 条の 12、`2023-06-16` 施行） | メッセージ媒介・SNS・検索・オンライン情報提供の 4 類型で Cookie やテレメトリ・解析 SDK の外部送信に通知/公表・同意・オプトアウトを要求（不可欠通信と提供者自身への送信は除外、[総務省 FAQ](https://www.soumu.go.jp/main_sosiki/joho_tsusin/d_syohi/gaibusoushin_kiritsu_00002.html)。2026 年作業部会で対象拡大議論中） | 端末内完結アプリは対象外とみられる（FAQ からの推察） |
| JIS X 8341 | 第 3 部は 2016 年版（WCAG 2.0 相当、WCAG 2.2 改訂中）。デスクトップ UI の第 2 部は現行版未確認 | − |
| AGPL-3.0 / GPL-3.0 第 6 条 | バイナリ配布時はソース提供（同梱・3 年有効の書面申出・同一配布場所公開のいずれか）が必須。AGPL 第 13 条はローカルアプリには不適用（[OSI](https://opensource.org/license/agpl-v3)） | − |
| LGPL-3.0 第 4 条 | Rust は既定で静的リンクのため、LGPL クレート利用時は再リンク可能形式か動的リンクが要る（[OSI](https://opensource.org/license/lgpl-3-0)）。`cargo-about` で一覧生成、`cargo-deny` で照合可能 | 依存ライセンス一覧未同梱なら未確認 |
| WebView2 配布 | Evergreen は共有ランタイム利用。固定版は 250 MB 超同梱＋自前パッチ更新が必須。`WebView2Loader` は同梱か静的リンクが必要（[Learn](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution), `2026-10`） | Evergreen なら追加負担なし |

## 19. 品質の検証手段

| 対象 | 使える手段と制約 |
| --- | --- |
| 実アプリ E2E | Tauri 公式推奨は WebdriverIO `@wdio/tauri-service`（組み込み WebDriver モードなら WKWebView 用ドライバー不在の macOS でも動作、[Tauri](https://v2.tauri.app/develop/tests/webdriver/), `2026-06-29`）。`tauri-driver` 単体は Windows / Linux 限定、Playwright CDP 接続は WebView2（Windows）限定（[Playwright](https://playwright.dev/docs/webview2)） |
| 画面単体テスト | `@tauri-apps/api/mocks` の `mockIPC` と `mockWindows` |
| ビジュアル退行 | フォント・描画差があるため OS 別にベースライン画像を持つ |
| IME | CDP `Input.imeSetComposition` で自動検証できるのは WebView2 のみ。WKWebView と WebKitGTK は実機手動確認が必須 |
| アクセシビリティ | Windows は CI 自動検査と重大退行時のリリース停止を推奨 |
| 擬似ローカライズ | `qps-ploc` 等で長文時の見切れ・はみ出しを検出 |
| クラッシュ・ハング | 実験段階の `tauri-plugin-sentry` で JS エラー・Rust panic・別プロセス受け取りミニダンプを収集（Sentry ネイティブ SDK のハング検出は既定オフ。モバイル中央値はクラッシュなしセッション率 99.95%［[Luciq 2025](https://www.luciq.ai/mobile-app-stability-outlook-2025)］だがデスクトップは 1 起動＝1 セッションのため単純比較不可） |
| ログ | 公式 `log` プラグインでローテーション保存 |
| 性能・省電力 | 起動時間・入力遅延・待機時メモリと CPU を計測（macOS はアクティビティモニタ「エネルギー」、Windows はタスクマネージャー QoS・効率モードで確認） |
| 先行版 WebView | WebView2 Beta / Dev と WebKitGTK 2.54 で CI を回す |

## 20. Tauri 2.12.5 ではネイティブ実装が要る穴

Tauri 2.12.5 単体では次の項目が未対応または不具合を抱えており、OS の作法に合わせるには自前のネイティブコードかサードパーティ製プラグインが要る（Tauri 3.0 `alpha.6`［`2026-11-06`、[移行ガイド](https://v3.tauri.app/start/migrate/from-tauri-2/)］では数百 MB 増と引き換えに CEF 同梱を選べる）。

- **印刷・PDF**：印刷設定・PDF 書き出し・サイレント印刷（#4917, #12284）、iframe 印刷（#13451）
- **ドラッグ＆ドロップ**：アプリ外ドラッグでの実ファイル生成（#2593）、Windows でのファイルドロップと HTML5 DnD の併用（#15138）
- **シェル統合**：ジャンプリスト・Dock メニュー（#9916, #14460, #14699）、Quick Look・Windows プレビュー・Spotlight・Windows Search 登録、共有シート
- **Linux / Wayland**：WebKitGTK のスクリーンリーダー対応、Wayland のグローバルショートカット（plugins-workspace #3267）・ウィンドウ位置復元（GTK3）・分数スケーリング（GTK3）、Linux トレイクリック
- **配布・更新・管理**：段階的ロールアウト・差分更新・更新チャネル、NSIS 更新停止不具合（#16277）、再現可能ビルド（#13612）、管理者ポリシー（ADMX 等）
- **認証・通信・状態**：秘密情報保存（公式キーリングなし、v3 で Stronghold 廃止予定）、プロキシ PAC 解釈・認証、`window-state` の不具合（#3289, #3521, #3474, #3350）
- **IME 不具合**：Windows（#16391, #15436）、macOS（#15924）、Linux（#11412, wry #1724）

## 21. 未確認事項

- Azure Artifact Signing の対象国に関する Microsoft 文書間の食い違い（クイックスタートには日本があるがコード署名オプションには米・加・EU・英のみ。日本在住の個人が対象外である点は一致）
- 改正個人情報保護法のクラッシュレポート・テレメトリへの適用範囲
- EU CRA における寄付の商業活動該当性（ガイダンス本文と引用前文の不整合）
- macOS での Liquid Glass 採用必須化の有無、および macOS 26 のシステム全体文字サイズ設定と WKWebView の追従有無
- 日本語スペルチェックが動作する WebView の有無、JIS X 8341-2 の現行版、オフライン競合時の Notion 公式仕様、デスクトップアプリの公開クラッシュ率ベンチマーク
- anthropics の issue #92196・#94205 の本文（検索要約まで確認）
