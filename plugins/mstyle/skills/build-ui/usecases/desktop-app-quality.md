---
description: デスクトップアプリの品質を設計する、レビューするときに読む。
---

# デスクトップアプリの品質を設計・レビューする

デスクトップアプリを作る AI は機能が一通り動いた時点で手を止めがちだが、利用者の不満は新機能の不足より基本動作の不備に約 6 倍多く集まる。さらに WebView 上に Web 技術で画面を描く構成では、明示的に消さない限りリロードや指カーソル、ブラウザの右クリックメニューが残り続け、IME の変換確定や保存、ウィンドウ復元の不具合も機能テストでは見抜けない。

出荷先の各 OS で標準の作法どおりに動き、利用者が作業を失ったり待たされたりしない状態を保つ。

## 適用の原則

### 基準と技術背景の参照

設計や開発、レビューのときは、次の表から作業に関わる章を読み、該当する項目をすべて満たす。OS の直近の変更や法規制、検証手段に加え、ネイティブ実装なしの Tauri では埋まらない穴をまとめた [`background`](../references/desktop-background.md) もあわせて読む。

| 章                                                                                        | 読む場面                                                                                             |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [1. アプリの入手とインストール](../references/desktop-criteria/install.md)                | 署名、公証、インストーラー、配布先を決める、出荷する                                                 |
| [2. アプリを開く](../references/desktop-criteria/launch.md)                               | 起動画面、起動時のちらつき、中断した状態からの再開、初回の案内、アカウント要求、オフライン起動を作る |
| [3. タイピングと入力](../references/desktop-criteria/input.md)                            | 日本語入力、キーボード、マウスと選択を作る                                                           |
| [4. ブラウザの痕跡を消す](../references/desktop-criteria/browser-traces.md)               | WebView のリロード、右クリックメニュー、選択やドラッグを整える                                       |
| [5. ウィンドウと画面](../references/desktop-criteria/window.md)                           | ウィンドウの位置、サイズ、複数画面、DPI、全画面を扱う                                                |
| [6. 作業を失わない](../references/desktop-criteria/keep-work.md)                          | 保存、自動保存、復元、元に戻す、異常終了を扱う                                                       |
| [7. 速さと軽さ](../references/desktop-criteria/performance.md)                            | 起動時間、応答、メモリ、省電力を測る、直す                                                           |
| [8. アップデート](../references/desktop-criteria/update.md)                               | 自動更新、更新の通知、ロールバックを作る                                                             |
| [9. OS に馴染む](../references/desktop-criteria/os-fit.md)                                | メニュー、見た目、部品、通知、ファイルや他アプリとの連携を各 OS に合わせる                           |
| [10. 言語と地域](../references/desktop-criteria/locale.md)                                | 表示言語、日付や数値の書式、翻訳を扱う                                                               |
| [11. エラーとヘルプと初回の体験](../references/desktop-criteria/errors-and-onboarding.md) | エラー表示、ヘルプ、初回起動、権限の求め方を作る                                                     |
| [12. アプリ内の AI](../references/desktop-criteria/in-app-ai.md)                          | アプリに AI 機能を載せる                                                                             |
| [13. 閉じる、終了する、削除する](../references/desktop-criteria/quit-and-uninstall.md)    | 終了、トレイ常駐、アンインストール、データの削除を扱う                                               |
| [14. 誰でも使える](../references/desktop-criteria/accessibility.md)                       | アクセシビリティ、キーボード操作、拡大、コントラストを確かめる                                       |
| [15. 信頼と安全](../references/desktop-criteria/trust-and-safety.md)                      | オフライン動作、利用状況データ、規約、秘密情報の保管、ローカルサーバー、WebView の権限を設計する     |
| [16. 複数のデバイスと管理環境](../references/desktop-criteria/devices.md)                 | PC の乗り換え、複数アカウント、持ち運び、社内プロキシや TLS 検査、管理者による設定配布を扱う         |

### 出荷先 OS での実機確認

コードを読むだけでは WebView や OS 固有の挙動は分からず、品質はそこで崩れるため、出荷先の各 OS で実機を動かして確かめるまでは基準を満たしたと判定しない。

### 仕様鮮度の確認

各基準は調査時点の仕様に基づいている。特定バージョンの仕様や挙動へ依存するときは、最新のリリースノートを先に確かめる。
