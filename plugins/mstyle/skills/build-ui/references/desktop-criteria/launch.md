---
description: デスクトップアプリの起動体験に関する基準を確認するときに読む。
---

# 2. アプリを開く

| 番号 | 基準                                                                                       | 根拠                                                                                                                                                                                                                                                             |
| ---- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1  | 開いたらすぐ操作でき、起動画面やスプラッシュ画面を出さない                                 | HIG は即時起動を求め、起動画面を宣伝に使わないよう定めている（[起動](https://web.archive.org/web/20261127093231/https://developer.apple.com/design/human-interface-guidelines/launching)）                                                                       |
| 2.2  | 起動時に白や黒のちらつきが出ない                                                           | 背景色を指定し、描画が済んでからウィンドウを見せる（[Electron BrowserWindow](https://web.archive.org/web/20261124175244/https://www.electronjs.org/docs/latest/api/browser-window)）。Raycast は透明なウィンドウを先に前面へ出し、描画後に表示する               |
| 2.3  | ウィンドウやスクロール位置まで含め、利用者が中断した状態から再開する                       | HIG は再起動時に直前の状態へ戻すよう求めている。VS Code は `window.restoreWindows` とホットエグジットでウィンドウ配置や未保存の編集内容を復元する（[VS Code](https://web.archive.org/web/20261203190339/https://code.visualstudio.com/docs/editing/codebasics)） |
| 2.4  | 初回の案内は短くスキップ可能にし、必要な場面で出す。大きなダウンロードで使い始めを止めない | HIG は長い導入フローより文脈に沿った短いヒントを勧め、必須でない初期設定は後回しにして妥当な既定値で始めるよう求めている（[Onboarding](https://web.archive.org/web/20261113045702/https://developer.apple.com/design/human-interface-guidelines/onboarding)）    |
| 2.5  | 端末内で完結する機能にアカウントを求めない                                                 | Insomnia はアカウント必須化で批判を浴び、ローカル専用プロジェクトを戻した（[GitHub](https://github.com/Kong/insomnia/discussions/6626)）                                                                                                                         |
| 2.6  | オフライン起動時に警告ダイアログを出さない                                                 | HIG は起動直後のアラートを禁じており、通信できないときはローカルデータで開いた上で控えめな表示にとどめる（[アラート](https://web.archive.org/web/20261129212509/https://developer.apple.com/design/human-interface-guidelines/alerts)）                          |
