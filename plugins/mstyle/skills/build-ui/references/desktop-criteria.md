# 基準

## 1. アプリの入手とインストール

- **1.1** Windows でインストーラーに危険性の警告が出ない
  - 根拠: すべての実行ファイルに Authenticode 署名を付ける（[旧 Windows デスクトップアプリ認定要件 6.1](https://learn.microsoft.com/en-us/previous-versions/windows/win32/win_cert/certification-requirements-for-windows-desktop-apps)）。SmartScreen の評価はダウンロード数に応じて積み上がる。2024 年以降は EV 証明書でも初回の警告をすぐには消せない（[コード署名オプション](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options)、2026-11-10 更新）
- **1.2** Smart App Control が有効な PC で動く
  - 根拠: 2026 年 4 月の更新から、Windows を入れ直さなくても Smart App Control を切り替えられるようになった。未署名や実績の乏しいアプリはブロックされ、利用者が個別に許可する手段もない（[IT Pro guide to Windows 11 26H2](https://techcommunity.microsoft.com/blog/windows-itpro-blog/an-it-pro%e2%80%99s-guide-to-windows-11-version-26h2/4559760)、[Neowin](https://www.neowin.net/news/this-windows-11-feature-no-longer-requires-clean-installing-the-system-to-activate-it/)）。すべての exe、DLL、同梱ヘルパー（サイドカー）に署名が要る
- **1.3** 日本在住の個人でもアプリに署名できる
  - 根拠: Azure Artifact Signing が受け付ける個人は米国・カナダ在住者に限られる（コード署名オプション）。他の選択肢は OV 証明書（年額 150〜300 ドル、鍵はハードウェアトークンか HSM に保管、2026-03-01 以降の有効期間は最長 460 日）と、OSI 承認ライセンスの OSS が無料で使える [SignPath Foundation](https://signpath.org/terms) だ。SignPath では発行元名が SignPath Foundation となり、全メンバーの多要素認証と「Free code signing provided by SignPath.io, certificate by SignPath Foundation」の表示が条件になる
- **1.4** macOS でアプリを開いたときにブロックされない
  - 根拠: Developer ID で署名した上で公証（notarization）を通し、チケットを staple する。公証には有料の Developer Program が要る。アドホック署名では利用者に許可手順を踏ませるままで（[Tauri: macOS signing](https://v2.tauri.app/distribute/sign/macos/)）、Sequoia 以降は Control クリックで開く回避策もない（[AppleInsider](https://appleinsider.com/inside/macos-sequoia/tips/whats-changed-in-runtime-protection-for-macos-sequoia)）
- **1.5** 既存のインストーラーがある日突然使えなくならない
  - 根拠: 旧 Developer ID Sub-CA は 2027-02-01 に失効し、その配下の証明書で署名した `.pkg` は入らなくなるため、G2 証明書で再署名する。セキュアタイムスタンプ付きの公証済みアプリは失効後もそのまま動く（[Apple Developer News 2026-10-01](https://developer.apple.com/news/)）
- **1.6** 起動直後に OS から強制終了されない
  - 根拠: macOS 26.5 以降で、既定の 16 KB ページサイズで署名された大きなバイナリを AMFI が強制終了する事例が報告されている（[tauri #15801](https://github.com/tauri-apps/tauri/issues/15801), 2026-07）
- **1.7** 管理者権限なしで入り、サイレントインストールを妨げず、再起動も強制せず、失敗時はロールバックする
  - 根拠: 旧認定要件 5.1、5.2、5.4、10.1、10.2。Windows 26H2 の管理者保護（2026-09-29 一般提供、10 月の更新からセキュリティベースラインで既定有効）では昇格のたびに Windows Hello を求められる。昇格プロセスは別プロファイルで動くため、ユーザー別パスや HKCU への書き込みが本来のプロファイルに入らない。ユーザー単位のインストールにしておく方が安全だ（[MC1506291](https://mc.merill.net/message/MC1506291)）
- **1.8** ダウングレード防止の設定が効く
  - 根拠: `allowDowngrades=false` でも NSIS がダウングレードを止めない不具合があり、Tauri 2.12.3 (2026-10-10) で修正された（[Tauri リリース](https://v2.tauri.app/release/tauri/)）
- **1.9** 利用者の手元の PC で動く
  - 根拠: macOS 27 は Apple silicon 専用で、Rosetta が入る最後のリリースとなる。Intel 向けアプリには「macOS 28 では動作しない」と出るようになった（[macOS 27 リリースノート](https://developer.apple.com/documentation/macos-release-notes/macos-27-release-notes)）。Arm 版 Windows は 2026 年時点でノート PC の約 3〜6% を占める（[TrendForce 推計](https://www.trendforce.com/news/?p=57911)、出典により幅あり）。Linux の AppImage は glibc 互換のため Ubuntu 22.04 などの古い環境でビルドする必要があり、70 MB を超えやすい（[Tauri: AppImage](https://v2.tauri.app/distribute/appimage/)）
- **1.10** 利用者が普段使う配布元から入れられる
  - 根拠: 次の表の通り

### 配布先ごとの条件

| 配布先          | 主な条件                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 最近の動き                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mac App Store   | App Sandbox 必須。entitlements、`ITSAppUsesNonExemptEncryption`、Mac Installer Distribution 証明書で署名した `.pkg` が要る（[Tauri: App Store](https://v2.tauri.app/distribute/app-store/)）。外部の CLI ツールを起動する構成はサンドボックスのまま審査を通しにくい                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-10-16 の改定で隠し機能の禁止 (2.5.19) と審査後に中身を変えるアプリの排除が明文化された。2026-06 には低価値アプリを禁じる 4.3(b) も厳格化された（[9to5Mac](https://9to5mac.com/2026/10/16/apples-new-app-store-rules-crack-down-on-ai-nudification-and-bait-and-switch-apps/)、[MacRumors](https://www.macrumors.com/2026/06/09/app-store-guidelines-low-quality-apps/)）。2027-01-12 までに新しい年齢区分アンケートの回答が必須になる |
| Microsoft Store | ストアポリシー 7.20（2026-09-15 公開、2026-10-22 施行）。Win32 の EXE・MSI は全 PE ファイルを Microsoft Trusted Root Program 傘下の証明書で署名し、サイレント導入に対応したバージョン付き URL (10.2.9) の単体インストーラーで出す。Win32 アプリには常時プライバシーポリシーが要る (10.5.1)。素早い起動・応答の維持・正常な終了 (10.4.2)、Windows 設定変更前の同意取得 (10.2.8)、通知設定の尊重 (10.9)、残骸を残さない削除 (10.2.7) も条件（[ストアポリシー](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies)）。Tauri では WebView2 を `offlineInstaller` にし、publisher 名と `productName` を同じにしない（[Tauri: Microsoft Store](https://v2.tauri.app/distribute/microsoft-store/)） | 個人開発者の登録が無料になった（[Windows Blog 2025-09-10](https://blogs.windows.com/windowsdeveloper/2025/09/10/free-developer-registration-for-individual-developers-on-microsoft-store/)）。ストア側は MSIX を無料で再署名してくれるが、Tauri は MSIX を出力しない                                                                                                                                                                       |
| winget          | コード署名は不要。代わりに複数のウイルス対策エンジンによるスキャン、Defender の動的解析、管理者・一般ユーザー双方でのサイレント導入と削除、削除後の残骸検査（`Validation-Uninstall-Error`）、ハッシュ一致を通す。インストーラーは発行元サイトからリダイレクトなしの HTTPS で直接取得できる形にする（[winget リポジトリ](https://learn.microsoft.com/en-us/windows/package-manager/package/repository)、[ポリシー](https://learn.microsoft.com/en-us/windows/package-manager/package/windows-package-manager-policies)）                                                                                                                                                                                         | −                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Flathub         | ネットワークを遮断した状態でソースから完全ビルドする。権限は最小限に絞り、ポータルがある操作は必ずポータルを通す。英語 UI、メタ情報、`.desktop` ファイル、256 px 以上のアイコンが必須で、単なる Web ラッパーは通らない。AI 生成のコード・文書・パッケージングには開示が要り、マニフェストへの AI 生成文の混入や AI エージェントによる申請 PR 作成・コメント投稿は禁じられている（[要件](https://docs.flathub.org/docs/for-app-authors/requirements)、生成 AI ポリシー）。任意の[品質ガイドライン](https://docs.flathub.org/docs/for-app-authors/metainfo-guidelines/quality-guidelines)を満たすと特集に載りやすい                                                                                               | GNOME Software と Ubuntu App Center が導入前に Flatpak・Snap の権限を出すようになり（GNOME 51、Ubuntu 26.10）、過剰な権限が利用者にそのまま見える                                                                                                                                                                                                                                                                                          |

## 2. アプリを開く

- **2.1** 開いたらすぐ操作でき、起動画面やスプラッシュ画面を出さない
  - 根拠: HIG は即時起動を求め、起動画面を宣伝に使わないよう定めている（[起動](https://developer.apple.com/design/human-interface-guidelines/launching)）。Discord の Rust 書き換え版でも起動画面をなくす見込みと報じられている（[Windows Latest 2026-11-05](https://www.windowslatest.com/2026/11/05/discord-is-killing-its-electron-app-that-can-eat-4gb-of-ram-on-windows-11-and-the-rust-rebuild-uses-just-290mb/)）
- **2.2** 起動時に白や黒のちらつきが出ない
  - 根拠: Electron は背景色を指定し、描画が済んでからウィンドウを見せる手順を案内している（[BrowserWindow](https://www.electronjs.org/docs/latest/api/browser-window)）。Raycast は透明なウィンドウを先に前面へ出し、描画後に表示する
- **2.3** ウィンドウやスクロール位置まで含め、利用者が中断した状態から再開する
  - 根拠: HIG は再起動時に直前の状態へ戻すよう求めている。VS Code は `window.restoreWindows` とホットエグジットでウィンドウ配置や未保存の編集内容を復元する（[VS Code](https://code.visualstudio.com/docs/editing/codebasics)）
- **2.4** 初回の案内は短くスキップ可能にし、必要な場面で出す。大きなダウンロードで使い始めを止めない
  - 根拠: HIG は最初に長い導入フローを挟むより文脈に沿った短いヒントを勧め、必須でない初期設定は後回しにして妥当な既定値で始めるよう求めている（[Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding), 2024-06-10）
- **2.5** 端末内で完結する機能にアカウントを求めない
  - 根拠: Affinity は無料化と引き換えに Canva アカウントを必須にして反発を招いた（[MacRumors 2025-10-31](https://www.macrumors.com/2025/10/31/canva-relaunches-affinity-free-app/)）。Insomnia もアカウント必須化で批判を浴び、ローカル専用プロジェクトを戻した（[GitHub](https://github.com/Kong/insomnia/discussions/6626)）。モバイルのレビューでも広告の次に多い不満がログイン強制だ
- **2.6** オフライン起動時に警告ダイアログを出さない
  - 根拠: HIG は起動直後のアラートを禁じており、通信できないときはローカルデータで開いた上で控えめな表示にとどめるよう求めている（[アラート](https://developer.apple.com/design/human-interface-guidelines/alerts)）

## 3. タイピングと入力

### 日本語入力

- **3.1** IME の変換を確定する Enter で送信や決定が走らない。メインの入力欄だけでなく、名前変更・コメント・検索などすべての入力欄で守る
  - 根拠: Claude Desktop ではメイン入力欄を直した後も別フィールドで同じ不具合が再発した（[claudeissues #30540](https://claudeissues.com/issue/30540-bug-claude-desktop-ime-composition-enter-key-triggers-submission-in-plan-feedbac)）。WebKit（Safari・WKWebView）では変換確定の Enter が `isComposing === false` で届くことがあるため（[WebKit bug 165004](https://bugs.webkit.org/show_bug.cgi?id=165004)）、`isComposing` と `keyCode === 229` の両方を見る（[Chrome](https://developer.chrome.com/docs/modern-web-guidance/guides/forms/ime-safe-enter-submit)、[azukiazusa](https://azukiazusa.dev/blog/ime-enter-submit)）。日本の Slack 利用者が送信キーを Cmd+Enter に変えて自衛しているのも同じ理由による
- **3.2** 変換中の未確定文字列がカーソル位置に出るほか、候補ウィンドウもカーソルの脇に開く
  - 根拠: Windows (WebView2) ではウィンドウ切り替え後に候補ウィンドウが画面左上へ飛ぶ不具合（[tauri #16391](https://github.com/tauri-apps/tauri/issues/16391), 2026-10）や、初回フォーカス時に CJK 入力で TSF が固まる不具合（#15436, 2026-05）がある。macOS ではサードパーティ製 IME で最初の 1 打鍵が消える（#15924, 2026-08）。ハングル入力では合成中の文字差し替えが keydown より先に起きるため、差分で入力を追う実装だと取りこぼす（[xterm.js #6284](https://github.com/xtermjs/xterm.js/issues/6284)）。Linux の Tauri は未確定文字列が出ないままで修正 PR も未完（[wry #1724](https://github.com/tauri-apps/wry/pull/1724), 2026-05）、候補ウィンドウも入力欄から離れた場所に出る（[tauri #11412](https://github.com/tauri-apps/tauri/issues/11412)）。CodeMirror 6 と Chrome の EditContext の組み合わせでも候補が左上に出た事例がある（[CodeMirror](https://discuss.codemirror.net/t/issue-with-google-japanese-ime-cursor-position-in-v6/8810)）
- **3.3** 変換中の文字列が消えない
  - 根拠: Mac 版 ChatGPT アプリで日本語・中国語の変換中テキストが消える報告があった（[OpenAI Community 2025-02-12](https://community.openai.com/t/chatgpt-mac-app-input-bug-with-cjk-imes/1118775)、報告 1 件）
- **3.4** 複数の IME で実機確認してある
  - 根拠: VS Code は手動の IME テスト計画を用意している（[VS Code wiki](https://github.com/Microsoft/vscode/wiki/IME-Test)）。ATOK、MS-IME、Google 日本語入力、macOS 標準 IME、fcitx5 + Mozc などで確かめる。WKWebView と WebKitGTK の IME 挙動は自動テストできない（[背景](desktop-background.md)の 19 章も読むこと）
- **3.5** 日本語が中国語フォントの字形にならず、Windows でも細すぎてかすれない
  - 根拠: Electron で言語設定が Chromium まで伝わらず漢字が中華フォントになる不具合があった（[electron #23247](https://github.com/electron/electron/pull/23247)）。Windows の游ゴシックは既定ウェイトだと細くて読みにくい（[Obsidian Forum](https://forum.obsidian.md/t/incorrect-font-for-japanese-on-windows-and-publish/59629/8)）

### キーボード

- **3.6** OS 標準のショートカットを潰したり別の動作に変えたりしない
  - 根拠: [HIG: キーボード](https://developer.apple.com/design/human-interface-guidelines/keyboards)、[Windows のキーボードアクセラレータ](https://learn.microsoft.com/en-us/windows/apps/design/input/keyboard-accelerators)（2026-08-28、標準は Ctrl+Z・Y・F・S・W・P・0・プラスマイナス・F3・F6）、[GNOME 標準のショートカット](https://developer.gnome.org/hig/reference/keyboard.html)
- **3.7** macOS のテキスト移動・編集キー（Option/Cmd + 矢印、Ctrl-A、Ctrl-E、Ctrl-K）がそのまま効く
  - 根拠: 自作エディタでは壊れやすく、ProseMirror でもインラインノード周りで Ctrl-A・Ctrl-E が効かなくなる不具合があった（[ProseMirror](https://discuss.prosemirror.net/t/shortcut-ctrl-a-ctrl-e-dont-work-on-macos-with-inline-node/4328)）
- **3.8** すべての操作をキーボードだけで完結でき、メニューやツールチップからショートカットを知ることができる
  - 根拠: macOS では独自操作もメニューに載せてショートカットを付ければフルキーボードアクセスから辿れる（[HIG: メニューバー](https://developer.apple.com/design/human-interface-guidelines/the-menu-bar)）。Windows は「コピー (Ctrl+C)」のようにツールチップへ併記し、Alt 起点のアクセスキーも付ける（[アクセスキー](https://learn.microsoft.com/en-us/windows/apps/design/input/access-keys)）。GNOME は全操作のキーボード対応と Ctrl+? の一覧画面を求める。VS Code・Linear・Zed はコマンドパレットから全操作を呼べ、Slack は Cmd/Ctrl+/、Linear は ? で一覧を出せる
- **3.9** 表示言語とキーボード配列に合わせてショートカットが動く
  - 根拠: Windows は言語ごとにアクセラレータが変わる（スペイン語の「太字」は Ctrl+N）。macOS の Electron ではグローバルショートカットが QWERTY 以外の配列で長く動かなかった（[Electron docs](https://electronjs.org/docs/latest/tutorial/keyboard-shortcuts)）
- **3.10** 利用者がショートカットを自分で変えられる
  - 根拠: VS Code や Zed はショートカット設定画面から JSON ファイルへ書き戻す仕組みを持つ
- **3.11** 割り当てのないキーを押したときに警告音が鳴らない
  - 根拠: macOS の WKWebView では、入力欄以外にフォーカスがある状態でキーを押すと警告音が鳴る（[akr](https://dev.to/akr/8-tips-for-creating-a-native-look-and-feel-in-tauri-applications-3loe)）

### マウスと選択

- **3.12** ボタンやリンクの上でカーソルを指の形にせず、ホバー時の見た目で押せることを示す
  - 根拠: Raycast は指カーソルが出た瞬間に「Web サイトっぽさ」が出ると指摘しており、Microsoft も押せる要素の上では矢印カーソルのままにするよう案内している（[マウス操作](https://learn.microsoft.com/windows/apps/develop/input/mouse-interactions)）
- **3.13** ボタンやラベルの文字がドラッグで選択されず、編集できる文字の上だけで I ビームカーソルになる
  - 根拠: [ToDesktop 2025-01-18](https://www.todesktop.com/blog/posts/designing-desktop-apps-cross-platform-ux)、[native-feel-skill](https://raw.githubusercontent.com/yetone/native-feel-skill/master/references/06-native-conventions.md)
- **3.14** UI 上のアイコン画像やリンクをウィンドウ外へ引きずり出せない
  - 根拠: 上記と同じ
- **3.15** 右クリックでブラウザ既定のメニュー（戻る・再読み込み・検証）が出ない。メニューを出す場合もその場に合う数項目に絞り、テキスト欄ではコピー＆ペースト類を残す
  - 根拠: WebView2 の既定コンテキストメニューは無効化できる（[wry 0.50.5](https://v2.tauri.app/release/wry/v0.50.5)）。Tauri ならページ側で `contextmenu` に `preventDefault` を掛け、`Menu.popup()` でネイティブメニューを出せる。Apple の HIG は項目数を絞り、同じコマンドをメニューバーにも置くよう勧めている（[Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus)）
- **3.16** ドラッグ＆ドロップがどこでも効き、Undo もできる。ウィンドウへのファイルドロップで開き、外へドラッグすれば実ファイルが作られる
  - 根拠: [HIG: ドラッグ＆ドロップ](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)。Windows 版 Tauri はファイルドロップを有効にすると HTML5 のドラッグ＆ドロップが止まり（#15138）、実行中の切り替えもできない（#13189）。アプリ外へのドラッグは 2021 年から未対応のままだ（#2593）

## 4. ブラウザの痕跡を消す

- **4.1** Ctrl/Cmd+R や F5 で画面がリロードされて作業が飛ばず、Ctrl+F や Ctrl+P でブラウザ標準の検索・印刷が開かない
  - 根拠: WebView2 は再読み込み・検索・印刷・拡大などのブラウザ用キーを既定で有効にしている（[AreBrowserAcceleratorKeysEnabled](https://learn.microsoft.com/dotnet/api/microsoft.web.webview2.core.corewebview2settings.arebrowseracceleratorkeysenabled)）。Tauri では [tauri-plugin-prevent-default](https://docs.rs/crate/tauri-plugin-prevent-default) でまとめて止められる
- **4.2** ウィンドウ全体はラバーバンドで跳ねず、内側のスクロール領域だけが macOS らしく跳ねる
  - 根拠: 1Password が内側スクロールの跳ね返りまで消した際、利用者から復活を求める声が上がった（[1Password Community](https://www.1password.community/1password-at-home-31/please-add-back-in-over-scroll-on-macs-11227)）
- **4.3** 2 本指スワイプでブラウザの「戻る」が発動しない
  - 根拠: `overscroll-behavior: contain` で防ぐ（[WebKit bug 240892](https://bugs.webkit.org/show_bug.cgi?id=240892)）
- **4.4** 画面切り替えが Web ページの遷移に見えない
  - 根拠: Raycast も画面切り替え時のちらつきを潰している
- **4.5** ツールチップやポップオーバーがウィンドウ端で欠けない
  - 根拠: Raycast はツールチップをネイティブの別ウィンドウに描き、メインウィンドウの外へはみ出せるようにしている
- **4.6** スクロール位置が勝手にずれない
  - 根拠: Safari 27 と WKWebView (2026-09-14) でスクロールアンカリングが既定で有効になった。macOS 26 と Sequoia でも同様だ（[Safari 27 リリースノート](https://developer.apple.com/documentation/safari-release-notes/safari-27-release-notes)）

## 5. ウィンドウと画面

- **5.1** 次回起動時に位置・サイズ・最大化状態を復元し、ディスプレイ構成が変わっていたら画面内へ戻す
  - 根拠: Teams は起動のたびに最大化する挙動で批判された（[tyler.io](https://tyler.io/2021/03/20/mortal-mac-app-sins/)）。生の座標をそのまま保存すると、取り外したモニターの位置にウィンドウを開いてしまう（Raymond Chen）。Windows では `SetWindowPlacement` を使えば完全に画面外へ出たウィンドウが画面内へ戻る（[Learn](https://learn.microsoft.com/windows/win32/api/winuser/nf-winuser-setwindowplacement)）。Tauri の [window-state プラグイン](https://v2.tauri.app/reference/javascript/window-state/)は保存位置がどのモニターとも重ならなければ OS に任せるが、macOS で 2 倍のサイズになる（#3521）、自動保存がない（#3474）、ズーム倍率が残らない（#3350）など不具合が多い。Wayland ではアプリ側から位置を指定できず、GNOME 51 の GTK4 は `xdg-session-management-v1` で復元に対応したものの GTK3 を使う Tauri は対象外だ（[GNOME 51](https://release.gnome.org/51/developers/)）
- **5.2** タイトルバーのドラッグで移動でき、ダブルクリック時は OS の設定通りに動く
  - 根拠: 自前のタイトルバーを作る場合はこれらを実装し直す必要がある（[DoltHub 2025-02-11](https://www.dolthub.com/blog/2025-02-11-building-a-custom-title-bar-in-electron/)）
- **5.3** Windows 11 の最大化ボタンでスナップレイアウトが出る
  - 根拠: 自作ボタンでは OS のヒットテスト応答を返す必要がある（[Learn](https://learn.microsoft.com/windows/apps/desktop/modernize/apply-snap-layout-menu)）
- **5.4** 全画面表示は OS 標準の全画面を使い、解除したら元の作業状態へ戻れる
  - 根拠: [HIG: 全画面にする](https://developer.apple.com/design/human-interface-guidelines/going-full-screen)
- **5.5** 背面にあるウィンドウは視覚的に控えめになる
  - 根拠: [Demedes](https://dev.to/vadimdemedes/making-electron-apps-feel-native-on-mac-52e8)
- **5.6** 二重起動したら既存のウィンドウを前面に出す
  - 根拠: [native-feel-skill](https://raw.githubusercontent.com/yetone/native-feel-skill/master/references/06-native-conventions.md)。Tauri の single-instance プラグインは Windows で 10 秒待ってから諦めるようになった（2026-10-10）
- **5.7** リサイズに滑らかに追従し、重要な操作部品をウィンドウ下端に置かない
  - 根拠: [HIG: Windows](https://developer.apple.com/design/human-interface-guidelines/windows)
- **5.8** 倍率の異なるディスプレイ間を動かしてもぼやけたり崩れたりしない
  - 根拠: Microsoft が推奨する Per-Monitor v2 DPI awareness を Tauri の tao も宣言している（[Learn](https://learn.microsoft.com/windows/win32/hidpi/high-dpi-desktop-application-development-on-windows)）。Linux は GTK3 が分数スケーリングに未対応のため GNOME 上で WebKitGTK がぼやけ（[WebKit bug 271714](https://bugs.webkit.org/show_bug.cgi?id=271714)）、Wayland の 2 倍画面で半分の大きさに描かれる報告もある（[wry #1727](https://github.com/tauri-apps/wry/issues/1727)）
- **5.9** OS の文字拡大設定に従う
  - 根拠: Windows の「テキストを大きくする」は WebView2 でページ全体を拡大してしまう（WebView2Feedback #3699）。WebKitGTK は GNOME の大きな文字設定（`text-scaling-factor`）を無視する（[WebKit bug 259309](https://bugs.webkit.org/show_bug.cgi?id=259309)）
- **5.10** HDR 画像が白飛びしない
  - 根拠: Safari/WebKit 26 と Chrome/Edge 136 以降が `dynamic-range-limit` に対応したため、WKWebView と WebView2 で同じように抑えられる（[WebKit 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)）

## 6. 作業を失わない

- **6.1** 保存操作を意識しなくても、利用者が戻すか消すまで作業内容が残る
  - 根拠: HIG は作業中の自動保存を求めている（[ファイル管理](https://developer.apple.com/design/human-interface-guidelines/file-management)）。VS Code も既定で終了後に未保存の内容を残し、クラッシュ後に復元する
- **6.2** 書きかけの文章や途中の作業が、アップデート・クラッシュ・再起動で消えない
  - 根拠: Claude Desktop の自動更新で作業中のセッションが消えたという報告がある（anthropics の issue #92196 と #94205、検索結果の要約まで確認）
- **6.3** 利用者が以前の状態へ戻せる
  - 根拠: Obsidian は 5 分おきに 7 日分のローカルスナップショットを残し（[ファイルの復元](https://obsidian.md/help/plugins/file-recovery)）、GitButler は変更のたびに事前スナップショットを取る（[タイムライン](https://docs.gitbutler.com/features/timeline)）。Notion もプランに応じて 7〜90 日分の履歴を持つ
- **6.4** 何度でも Undo でき、確認ダイアログの代わりに Undo で守る
  - 根拠: [HIG: Undo and redo](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo)（「Undo Typing」のように対象名をメニュー項目へ入れる）、[HIG: Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)、[GNOME HIG: Principles](https://developer.gnome.org/hig/principles.html)
- **6.5** 利用者が他のソフトで開ける形式でデータを書き出せる
  - 根拠: Obsidian はローカルの Markdown ファイルをそのまま使う設計が支持されている（[podfeet 2026-02](https://www.podfeet.com/blog/2026/02/obsidian-ed-tobias/)）。HIG は複製に Duplicate、別形式での書き出しに Export を使うよう分けている
- **6.6** 同期が競合しても片方を黙って消さない
  - 根拠: Obsidian Sync は既定で自動マージし、1.9.7 以降は端末ごとに「(Conflicted copy …)」へ逃がす設定も選べる（[Obsidian](https://help.obsidian.md/sync/troubleshoot)）。iCloud Drive はどちらを残すか尋ね、Notion はページデータを CRDT へ移行した（[Notion 2025-12-11](https://www.notion.com/blog/how-we-made-notion-available-offline)）
- **6.7** クラウド同期フォルダに置いたファイルが壊れない
  - 根拠: iCloud の「Mac ストレージを最適化」は実体を抜いたプレースホルダーへ置き換えるため、Apple 自身も作業中のプロジェクトを iCloud Drive の外に置くよう勧めている（[Eclectic Light](https://eclecticlight.co/2024/03/11/icloud-drive-in-sonoma-optimise-mac-storage-or-not/)）。OneDrive のプレースホルダーは通常の読み取りでダウンロードが走り、数秒後に進捗が出る（[Learn](https://learn.microsoft.com/windows/win32/cfapi/build-a-cloud-file-sync-engine)）。Dropbox は同時編集や別端末で開いたままの更新で「競合コピー」を作る（[Dropbox](https://help.dropbox.com/organize/conflicted-copy)）
- **6.8** OS が定める場所にデータを置く
  - 根拠: Linux では設定を `XDG_CONFIG_HOME`、データを `XDG_DATA_HOME`、ログ・履歴・ウィンドウ配置を `XDG_STATE_HOME`、消えてよいキャッシュを `XDG_CACHE_HOME` に置く（[XDG Base Directory 0.8](https://specifications.freedesktop.org/basedir/latest/)）。Windows ではインストール先フォルダに利用者のデータを置かない
- **6.9** アップデートでデータ形式が変わっても過去のデータが読める
  - 根拠: −

## 7. 速さと軽さ

- **7.1** 端末内で完結する操作に読み込み表示を出さない。200 ms 未満なら何も出さず、長引くときだけ進捗を見せる
  - 根拠: [native-feel-skill](https://raw.githubusercontent.com/yetone/native-feel-skill/master/references/06-native-conventions.md)、[HIG: Loading](https://developer.apple.com/design/human-interface-guidelines/loading)。NN/g の目安では 0.1 秒が即応、1 秒が思考を止めない限界、10 秒が注意の切れる境界とされ、1〜10 秒にはスピナー、それ以上には残り時間付きの進捗バーを使う（[NN/g](https://www.nngroup.com/videos/3-response-time-limits-interaction-design/)）。Linear は先にローカルへ書いて裏で同期する
- **7.2** 文字入力が遅れず、画面も固まらない
  - 根拠: macOS はメインスレッドが 250 ms 以上止まるとハング扱いにし、Xcode Organizer に 1 時間あたりのハング秒数を出す（[Apple](https://developer.apple.com/documentation/xcode/analyzing-responsiveness-issues-in-your-shipping-app)）。Windows は操作中に 5 秒間メッセージを捌かないウィンドウを「応答なし」にして強制終了を促す（[WER](https://learn.microsoft.com/windows/win32/wer/using-wer)）。Microsoft Store も応答性の維持を条件にしている (10.4.2)
- **7.3** 待機時のメモリ使用量が数百 MB 以内に収まる
  - 根拠: Discord は RAM 使用量が 4 GB を超えたら自動再起動する仕組みを試したほどだった（[Windows Latest 2025-12-06](https://www.windowslatest.com/2025/12/06/discord-admits-its-windows-11-app-is-a-resource-hog-tests-auto-restart-when-ram-usage-exceeds-4gb)）。6 ウィンドウでの Tauri と Electron の比較ではメモリが 172 MB 対 409 MB、配布サイズが 8.6 MiB 対 244 MiB だった（[DEV/Hopp](https://dev.to/gethopp/tauri-vs-electron-performance-bundle-size-and-the-real-trade-offs-1el4)）。起動時間は測り方で結果が変わる
- **7.4** バックグラウンドで OS 全体を重くせず、バッテリー消費・ファン音・発熱も招かない
  - 根拠: macOS Tahoe では Electron の非公開 API 利用が原因で OS 全体の描画が重くなった（[9to5Mac 2025-10-11](https://9to5mac.com/2025/10/11/macos-26-tahoe-electron-gpu-slowdown-bug-fix-rollout/)）。macOS は前面にないアプリを App Nap で抑え、許容幅付きタイマーをまとめて実行し、アクティビティモニタの「エネルギー」タブに消費を出す（[エネルギー効率ガイド](https://developer.apple.com/library/archive/documentation/Performance/Conceptual/power_efficiency_guidelines_osx/)）。Windows は最小化や完全非表示のウィンドウの QoS を Low に落とし、裏の処理にはタスクマネージャーで葉の印が付く EcoQoS（`SetProcessInformation`）を使える（[QoS](https://learn.microsoft.com/windows/win32/procthread/quality-of-service)）。Chromium は 5 分間隠れたページのタイマーを毎分 1 回へ絞る。Tauri の `backgroundThrottling` は macOS 14 以降でのみ効く
- **7.5** 隠れていたウィンドウを再表示した瞬間に最新の内容が出る
  - 根拠: WebView が非表示ウィンドウのタイマーを絞るため、Raycast はこのスロットリングを切っている
- **7.6** 使い続けてもキャッシュが際限なく膨らまない
  - 根拠: WebView2 のユーザーデータフォルダは放っておくと増え続ける。Microsoft は実行中にフォルダごと消すのではなく ClearBrowsingData API で種類や期間を指定して消すよう案内しているが（[Learn](https://learn.microsoft.com/microsoft-edge/webview2/concepts/clear-browsing-data)）、Tauri には全消去する `clear_all_browsing_data` しかない
- **7.7** アニメーションは控えめにし、OS の「視差効果を減らす」設定に従う
  - 根拠: [HIG: Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- **7.8** Windows での追加ダウンロード量を抑える
  - 根拠: Tauri は Windows の共有 WebView2 を使う。入っていない PC 向けにオフラインインストーラーを同梱すると約 127 MB、固定版だと約 180 MB 増える

## 8. アップデート

- **8.1** 作業中に再起動を強制せず、準備ができたことを控えめに知らせて利用者が選んだときに再起動する
  - 根拠: Slack は再起動を強制せずヘルプアイコンにバッジを出し（[Slack](https://slack.com/help/articles/360048367814)）、Signal は一覧上部にバナーを出す。Cursor は更新の催促が強すぎると不満が出ており（[Cursor Forum 2026-08-17](https://forum.cursor.com/t/cursor-is-too-aggressive-with-updates/168602)）、Claude Desktop でも「9 日間で 9 回強制再起動された」という報告がある
- **8.2** 利用者が手動更新へ切り替えられる
  - 根拠: VS Code の `update.mode`（[VS Code](https://code.visualstudio.com/docs/enterprise/updates)）
- **8.3** 新機能を試したい利用者が、安定版の隣にベータ版を並べて入れられる
  - 根拠: Zed、Signal、Figma、1Password は更新チャネルを分けており、Signal と Figma のベータ版はデータも分離して共存できる。Tauri の updater にはチャネル機能がないためエンドポイントを分ける（[アップデーター](https://v2.tauri.app/plugin/updater/)）
- **8.4** 全員へ一斉配信せず、不具合が見つかったら配信停止やロールバックができる
  - 根拠: VS Code は段階的に配信する（[1.131](https://code.visualstudio.com/updates/v1_131)）。Sparkle には 7 段階で配る `phasedRolloutInterval`、スキップ不可の `criticalUpdate`、下限未満で確認を出す `minimumAutoupdateVersion` があり（[Sparkle](https://sparkle-project.org/documentation/publishing/)）、electron-updater はインストールごとの ID で `stagingPercentage` を判定する。Tauri には段階的なロールアウトも差分更新もないが（#11863）、配信サーバー側で ID ごとに振り分け、`version_comparator` で旧版へ戻すことはできる
- **8.5** 更新処理が途中で止まらない
  - 根拠: Restart Manager への切り替え後、Tauri の NSIS 更新が「`Failed to kill <App>`」で止まる不具合が出ている（[#16277](https://github.com/tauri-apps/tauri/issues/16277), 2026-10）。また更新用の署名鍵を失うと、導入済みのアプリから更新を検証できなくなる
- **8.6** 更新のたびにリリースノートを押し付けず、見たいときに変更内容を確認できる
  - 根拠: VS Code は更新後にリリースノートを開くが、1.75 で抑止設定、1.81 で更新前の確認が入った（[1.75](https://code.visualstudio.com/updates/v1_75)、[1.81](https://code.visualstudio.com/updates/v1_81)）。NN/g も起動直後に出る「新機能」一覧はすぐ忘れられると指摘している（[NN/g](https://www.nngroup.com/articles/onboarding-tutorials/)）
- **8.7** 更新通知の文言が事実と食い違わない
  - 根拠: Mullvad は誤って「サポート対象外」と表示して謝罪した（[Mullvad 2025-06-05](https://mullvad.net/en/blog/2025/6/5/erroneous-warning-about-desktop-app-not-being-supported)）
- **8.8** 更新ファイルの改ざんを防ぐ
  - 根拠: Tauri の updater は署名検証が必須で、無効化できない

## 9. OS に馴染む

### メニュー

- **9.1** macOS では標準の並びでメニューバーを置き、独自操作もメニューに入れ、今使えない項目は隠さず無効表示にする
  - 根拠: 並び順はアプリ名、ファイル、編集、フォーマット、表示、独自メニュー、ウィンドウ、ヘルプ。アプリメニューは「〜について」「設定… (⌘,)」「サービス」「〜を隠す」「ほかを隠す」「すべてを表示」「終了」の順に置く。ウィンドウメニューはウィンドウが 1 枚だけでも最小化や拡大縮小を残す。ヘルプブック形式なら検索欄が自動で付き、リリースノート等は区切り線の後に置く（[HIG: メニューバー](https://developer.apple.com/design/human-interface-guidelines/the-menu-bar), 2025-06-09）
- **9.2** カスタムメニューにしても Cmd+C・Cmd+V・Cmd+Z が効く
  - 根拠: 編集メニューを外すとコピー＆ペーストが動かなくなる（[tauri #1055](https://github.com/tauri-apps/tauri/issues/1055)）
- **9.3** メニュー項目のアイコンが消えない
  - 根拠: macOS 27 は NSMenu 内のシンボル画像を非表示にし、27 SDK でビルドすると他の画像も消えるため、`NSMenuItem.preferredImageVisibility` で残す（macOS 27 リリースノート）
- **9.4** Windows や Linux でも全操作に辿り着ける
  - 根拠: Tauri は Windows と Linux でメニューバーを自動追加しない

### 見た目と部品

- **9.5** OS のフォント・文字サイズ・アクセントカラー・ダークモードの変化に再起動なしで追従する
  - 根拠: [ToDesktop](https://www.todesktop.com/blog/posts/designing-desktop-apps-cross-platform-ux)、[Microsoft Learn](https://learn.microsoft.com/en-us/windows/apps/get-started/best-practices)。macOS は Liquid Glass、Windows は Fluent（Mica、Segoe UI Variable）を使う。macOS 27 では Liquid Glass の透明度を調整でき（[Cult of Mac](https://www.cultofmac.com/news/liquid-glass-changes-ios-27-macos-27)）、Tauri 2.12.0 も Liquid Glass に対応している
- **9.6** 「開く」「保存」「確認」のダイアログに OS 標準のものを使う
  - 根拠: [native-feel-skill](https://raw.githubusercontent.com/yetone/native-feel-skill/master/references/06-native-conventions.md)。macOS 27 では「開く」「保存」パネルを「ウィンドウ」メニューから移動できる
- **9.7** 設定画面は Cmd/Ctrl+, で別ウィンドウとして開き、前回見ていたペインを復元する。OS 側の設定項目をアプリ内に二重持ちしない
  - 根拠: [HIG: Settings](https://developer.apple.com/design/human-interface-guidelines/settings)。Zed も設定を別ウィンドウへ切り出し、JSON ファイルを唯一の正とした（[Zed 2025-12-12](https://zed.dev/blog/settings-ui)）
- **9.8** スペルチェックと日付書式が OS 設定に従い、UI 部品のラベル等に赤い波線が出ない
  - 根拠: Electron アプリが地域設定を無視するという不満が出ている（[mjtsai 2025-04-25](https://mjtsai.com/blog/2025/04/25/is-electron-really-that-bad)）。スペルチェッカーは WebView2 が Windows 標準、WKWebView が NSSpellChecker、WebKitGTK が Enchant を使うが、いずれも日本語辞書の動作は確認できていない
- **9.9** 通知は必要なときだけに絞り、OS の通知センターと通知設定に従う
  - 根拠: ストアポリシー 10.9。Tauri の通知は Windows ではインストール済みアプリでないと正しく出ず、アクションボタンもモバイル限定だ（[通知](https://v2.tauri.app/plugin/notification/)）
- **9.10** 常駐状態の表示や通知が要るアプリだけシステムトレイに置く
  - 根拠: [詳細](https://learn.microsoft.com/windows/win32/shell/notification-area)。Tauri のトレイは Linux でクリックイベントが発火しない
- **9.11** 利用者の許可なくログイン時の自動起動を登録しない
  - 根拠: 旧認定要件 10.2。Tauri の autostart には、Windows で 1 回起動すると登録が消えるなどの不具合がある（#771）
- **9.12** タスクバーや Dock で進捗や注意喚起を示し、右クリックから主要操作を呼べる
  - 根拠: Tauri には `setProgressBar` と `requestUserAttention` がある一方、ジャンプリストや Dock メニューの API はない（#9916, #14460, #14699）

### ファイルと他アプリ連携

- **9.13** 関連付けられたファイルをダブルクリックすると既存ウィンドウで開く
  - 根拠: Tauri の `bundle.fileAssociations` は拡張子・UTI・MIME タイプを指定できるが、形式別の書類アイコン欄がない。開かれたファイルは `RunEvent::Opened`（[config](https://v2.tauri.app/reference/config/)）で届く。Windows と Linux ではファイル関連付けが `onOpenUrl` に届かず（plugins-workspace #1990）、2 枚目のウィンドウが開くか何も起きない
- **9.14** URL リンクからアプリが開く
  - 根拠: Windows と Linux では single-instance の `deep-link` 機能を入れないとリンクごとに別プロセスが立ち上がる。Linux では `.desktop` の `Exec` 行に `%u` が付かないため URL が黙って捨てられる（#15928）
- **9.15** OS の「最近使った項目」やジャンプリストに履歴が載る
  - 根拠: [Electron recent documents](https://www.electronjs.org/docs/latest/tutorial/recent-documents)
- **9.16** コピーした内容を他アプリへ書式付きで貼り付けられる
  - 根拠: Tauri の clipboard プラグインには HTML とプレーンテキストを一緒に出す `writeHtml` があるが `readHtml` はなく、画像や RTF もドキュメント記載の範囲に限られる
- **9.17** 共有シートから他アプリへ内容を渡せる
  - 根拠: Tauri に公式の共有プラグインはない（サードパーティ製では tauri-plugin-sharekit 0.3.1 がある）
- **9.18** Finder と Explorer でプレビューでき、Spotlight と Windows Search で中身を検索できる
  - 根拠: macOS 15 で旧来の `.qlgenerator` が廃止されたため `QLPreviewingController` 等の App Extension が要る（[Eclectic Light 2024-10-31](https://eclecticlight.co/2024/10/31/how-sequoia-has-changed-quicklook-and-its-thumbnails/)）。Spotlight には引き続き `.mdimporter` が要る（[CSImportExtension](https://developer.apple.com/documentation/corespotlight/csimportextension) は macOS では機能しない）。Windows にはプレビューハンドラーと IFilter が要るが、Tauri はいずれも生成しない
- **9.19** 印刷と PDF 書き出しが OS の作法に従う
  - 根拠: HIG は「ファイル ＞ プリント」を定位置に置き、印刷対象がないときは無効表示にし、アプリ固有の設定はプリントパネル内に収めるよう求めている（[印刷](https://developer.apple.com/design/human-interface-guidelines/printing)）。Tauri 2.12.5 には `webview.print()` しかなく、PDF 書き出し・サイレント印刷・プリンター指定の API はない。macOS では `window.print` の差し替えで動くため iframe の印刷は何も起きない（#13451）

## 10. 言語と地域

- **10.1** OS の表示言語に従いつつ、アプリ単位でも言語を切り替えられる
  - 根拠: macOS は「システム設定」からアプリ別に言語を選べ、アプリが同梱する言語だけが候補に出る。Apple はアプリ内の言語設定からこの画面へ誘導するよう勧めている（[WWDC19 403](https://developer.apple.com/videos/play/wwdc2019/403/)、[9to5Mac 2026-08-13](https://9to5mac.com/2026/08/13/psa-setting-different-default-languages-in-different-mac-apps/)）。Windows には `PrimaryLanguageOverride` があり、切り替えに再起動を要することが多い（[Learn](https://learn.microsoft.com/windows/apps/design/globalizing/manage-language-and-region)）
- **10.2** 利用者が母語で使える
  - 根拠: CSA Research の調査（2020 年、29 か国 8,709 人）では 76% が母語の製品を好み、日本・韓国・中国・台湾では 90% を超えた（[CSA](https://csa-research.com/blogs-events/csa-in-the-media/press-releases/consumers-prefer-their-own-language)）。Flathub は英語 UI を必須としている
- **10.3** 翻訳で文が伸びても見切れない
  - 根拠: 英語で 13 文字の「cut and paste」はドイツ語で 25 文字になる。Microsoft は擬似ローカライズ（`qps-ploc`、右横書きは `qps-plocm`、東アジア圏は `qps-ploca`）での検証を勧めている（[Learn](https://learn.microsoft.com/globalization/methodology/pseudolocalization)）
- **10.4** 右から左へ書く言語ではレイアウトが反転する
  - 根拠: 左右の固定指定ではなく先頭・末尾で組み、数字やラテン文字は左から右のまま保ち、向きに意味のないアイコンは反転させない（[HIG: Right to left](https://developer.apple.com/design/human-interface-guidelines/right-to-left)）
- **10.5** ショートカットとアクセスキーが表示言語に合っている
  - 根拠: 3 章・9 章の通り
- **10.6** インストーラーが利用者の言語で出る
  - 根拠: Tauri の NSIS は言語選択を出せるが、WiX/MSI は既定で `en-US` になる。Tauri 自体に i18n 機構はなく、`locale()` は `zh-Hans-CN` のようにスクリプトサブタグを含む値を返すことがある（[os-info](https://v2.tauri.app/plugin/os-info/)、[Windows installer](https://v2.tauri.app/distribute/windows-installer/)）

## 11. エラー、ヘルプ、初回の体験

- **11.1** エラー表示では、何がなぜ起き、どう直せばよいかを利用者を責めずに具体的に伝える
  - 根拠: HIG は「Error」や「Error 329347」のような見出しを避けて状況と文脈を書き、ボタン名を 1〜2 語の動詞にし、取り消せる日常操作でいちいち警告しないよう求めている。アラートは Esc と Cmd-. で閉じられるようにする（[Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)）。Microsoft も問題・原因・対処を揃えて「不明なエラー」を避け、詳細は折りたたみへ収め、エラーコードは対処法とセットでだけ出し、利用者の入力を消さないよう定めている（[エラーメッセージ](https://learn.microsoft.com/windows/win32/uxguide/mess-error), 2025-07-24）。Fluent 2 は行き止まりを防ぐため次の選択肢を 2 つ以上示すよう求める
- **11.2** モーダルなアラートではなく対象箇所のそばにエラーを出す
  - 根拠: HIG は対象要素の近くに状態を示すよう求め（[フィードバック](https://developer.apple.com/design/human-interface-guidelines/feedback)）、GNOME もエラーダイアログを避けて軽い通知にはトースト、オフラインや読み取り専用など続く状態にはバナーを使う（[ダイアログ](https://developer.gnome.org/hig/patterns/feedback/dialogs.html)、[バナー](https://developer.gnome.org/hig/patterns/feedback/banners.html)）
- **11.3** 依存する外部プログラムが見つからないとき、何が足りず、どう入れ、どこでパスを教えればよいか分かる
  - 根拠: VS Code は「Git not found. Install it or configure it using the 'git.path' setting」と出し、探索したパスを出力ログへ記録する（[VS Code](https://code.visualstudio.com/docs/sourcecontrol/troubleshooting)）
- **11.4** クラッシュレポートは利用者が同意したときだけ送り、送る中身も事前に見られる
  - 根拠: Firefox は未送信のクラッシュレポートを勝手に送らない（[Mozilla](https://support.mozilla.org/kb/unsent-crash-reports-in-firefox)）。Sentry の外部クラッシュレポーターも送信の可否を選べ、直前の操作を書き添える欄がある（[Sentry](https://docs.sentry.io/platforms/native/advanced-usage/external-crash-reporter/)）
- **11.5** 不具合報告でバージョン・環境・ログを一括で集められる
  - 根拠: VS Code の「問題の報告」はバージョン・拡張機能・環境を自動入力して重複 issue も検索する。Zed にはシステム情報のコピー、ログ表示、テンプレート入力のコマンドがあり、ログ内の秘密情報を消すよう案内している（[Zed](https://zed.dev/docs/troubleshooting)）
- **11.6** ヘルプが今の作業に合っていて、すぐ閉じられる
  - 根拠: HIG はヒントを 3 ステップ以下の機能に絞り、宣伝を混ぜず 1〜2 文で書き、すでに使っている機能には出さず、頻度もせいぜい 24 時間に 1 回までとしている。ツールチップは動詞で始めて 60〜75 文字に収める（[ヘルプの提供](https://developer.apple.com/design/human-interface-guidelines/offering-help)）
- **11.7** 空の画面では今の状態と次に取る操作を示す
  - 根拠: GNOME は避けられない初回起動の空画面にだけイラストを使い、空フォルダや検索 0 件には簡潔な記号を置き、いずれも見出しで状態と次の一手を示す（[Placeholder pages](https://developer.gnome.org/hig/patterns/feedback/placeholders.html)）
- **11.8** 権限は必要になった時点で求め、OS の許可ダイアログの前に挟む説明画面には「続行」ボタンだけを置く
  - 根拠: HIG は OS のプロンプト前の事前画面に置くボタンを「続行」か「次へ」の 1 つだけに限り、他の選択肢を並べる誘導を禁じている。理由の説明文も具体的な 1 文にする（[プライバシー](https://developer.apple.com/design/human-interface-guidelines/privacy)）

## 12. アプリ内の AI

- **12.1** AI 出力のすぐ横に破棄・Undo・再試行・編集を置き、取り消せない操作は実行前に確認を取る
  - 根拠: HIG（[Generative AI](https://developer.apple.com/design/human-interface-guidelines/generative-ai), 2026-06-08 更新）、Microsoft の Human-AI Interaction 18 指針の G7〜G9（[HAX](https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/)）。Fluent 2 もエージェントの操作に事前承認を求める（[Responsible AI](https://fluent2.microsoft.design/responsible-AI/)）
- **12.2** AI による変更を一括適用せず、箇所ごとに見比べて採用・破棄を選べる
  - 根拠: VS Code Copilot はファイル単位やハンク単位で「保持」「元に戻す」を選ぶまで編集を仮適用にとどめ、既定で各リクエスト前にチェックポイントを取る（[VS Code](https://code.visualstudio.com/docs/copilot/chat/review-code-edits)）。Zed もハンク単位の採用と中断後の「チェックポイントの復元」を備え（[Zed](https://zed.dev/docs/ai/agent-panel)）、Notion AI は計画ページを利用者が承認してから動く（[Notion](https://www.notion.com/help/review-and-approve-plans-before-notion-ai-runs)）
- **12.3** Undo で確実に元の状態へ戻る
  - 根拠: Cursor のチェックポイント復元が 2026 年に入っても効かず、エージェントを動かす前に毎回 git commit して自衛しているという報告がある（[Cursor Forum](https://forum.cursor.com/t/checkpoints-are-still-broken/169425)）
- **12.4** どこに AI が使われているか分かり、人間のふりをせず、誤りうることや限界も伝わる
  - 根拠: HIG に加え、Fluent 2 も AI に人間の名前や顔を付けないよう定めている。Apple は BBC の抗議を受けてニュースの通知要約を一時停止し、残した対象も斜体とベータ表記に変えた（[MacRumors 2025-01-16](https://www.macrumors.com/2025/01/16/ios-18-3-news-notifications-removed/)）。2026-08-02 適用の EU AI 法第 50 条でも透明性表示が義務化され、欧州委員会は公開した AI アイコン単独では足りず文言の併記が要るとしている（二次資料：[Smashing Magazine 2026-08](https://smashingmagazine.com/2026/08/eu-guidelines-ai-labelling/)）
- **12.5** 外部へ送られる内容と保存・学習への利用有無が分かり、ローカル実行モデルでは端末外へ何も送らない
  - 根拠: HIG は送信対象データと保存・学習の有無を明示し、個人データには許可を取るよう求める。Raycast は学習に使わず、BYOK の鍵を端末内に留め、Ollama 利用時は外部通信を一切行わない（[Raycast](https://manual.raycast.com/ai/raycast-ai-privacy-security)）
- **12.6** 待ち時間中、AI が今何をしているか具体的に分かる
  - 根拠: HIG は「Processing…」ではなく「Summarizing key themes from your notes」のように具体的な作業を書くよう求めている。最初のトークンが届くまでの時間（TTFT）や表示のガタつきに関する数値目安は実務家のブログにしかない
- **12.7** 失敗や拒否が起きたときに次の一手が分かり、AI なしでも作業を続けられる
  - 根拠: HIG は平易な説明と次の手順、AI に頼らない代替手段を求めている
- **12.8** AI 機能を完全に切れる
  - 根拠: Zed の `disable_ai` は AI への入口をすべて消す（[Zed 2025-07-23](https://zed.dev/blog/disable-ai-features)）。VS Code は拡張を外しても Copilot ボタンが残り続けて批判された（[The Register 2025-09-05](https://www.theregister.com/software/2025/09/05/github-copilot-on-autopilot-as-community-complaints-persist/599985)）
- **12.9** 予告なしに上限到達や追加課金が起きない
  - 根拠: Copilot は上限到達後に黙って下位モデルへ落としていたが、2026-06-01 に AI クレジット制へ移り、2026-07-20 から消費量を見られるようになった（[GitHub](https://github.blog/changelog/2026-07-20-copilot-users-can-now-see-ai-credits-used-per-billing-cycle)）。Cursor も 2025-06 の料金改定が不透明だったとして謝罪・返金に至った（[TechCrunch](https://techcrunch.com/2025/07/07/cursor-apologizes-for-unclear-pricing-changes-that-upset-users/)）
- **12.10** 出力への評価送信は任意で、作業の邪魔をしない
  - 根拠: HIG、Fluent 2（分類例：不正確・不完全・偏り・有害、出典への直接リンク付き）

## 13. 閉じる、終了する、削除する

- **13.1** macOS では最後のウィンドウを閉じてもアプリは終了せず Dock から戻せ、Windows と Linux では最後のウィンドウを閉じたら終了する
  - 根拠: [Electron macOS Dock](https://www.electronjs.org/docs/latest/tutorial/macos-dock)、[tyler.io](https://tyler.io/2021/03/20/mortal-mac-app-sins/)
- **13.2** 未保存の作業が失われるときだけ終了確認を出す
  - 根拠: [native-feel-skill](https://raw.githubusercontent.com/yetone/native-feel-skill/master/references/06-native-conventions.md)
- **13.3** 終了後にプロセスが残らず、OS のシャットダウンやログオフにも素早く応じる
  - 根拠: 旧認定要件は `WM_ENDSESSION` への 30 秒以内の応答を求めており、Microsoft Store も正常な終了を条件としている (10.4.2)
- **13.4** アンインストールで残骸を残さず、利用者データを残すか消すか選べる
  - 根拠: 削除後のゴミ掃除に別ツールが要ることへの不満は根強い（[Adobe Community](https://community.adobe.com/questions-617/creative-cloud-many-files-left-despite-uninstallation-566070)、[Microsoft Tech Community](https://techcommunity.microsoft.com/discussions/windows11/files-left-behind-after-uninstalling-windows-11-applications-require-cleaning-up/4498407)）。Windows の「インストールされているアプリ」には名前・発行元・場所・バージョンを登録する（旧認定要件 5.5・5.6）。winget はアンインストール後に残骸が残るインストーラーを審査で落とす

## 14. 誰でも使える

- **14.1** すべての操作部品に名前とフォーカス表示があり、NVDA・Narrator・VoiceOver で読み上げられる
  - 根拠: VS Code は検証済みのスクリーンリーダーを公表し、検出すると専用モードへ切り替える（[VS Code](https://code.visualstudio.com/docs/configure/accessibility/accessibility)）。Claude Desktop には名前のないアイコンボタンが 22 個あったという報告がある。Windows は名前と Tab 順の付与、Narrator での実機確認、重大なリグレッションでリリースを止める CI 自動検査を勧めている（[アクセシビリティチェックリスト](https://learn.microsoft.com/en-us/windows/apps/design/accessibility/accessibility-checklist), 2026-07-22）
- **14.2** 文字拡大や高コントラストでも崩れず、色だけに頼って情報を伝えない
  - 根拠: [HIG: アクセシビリティ](https://developer.apple.com/design/human-interface-guidelines/accessibility)、Windows チェックリスト（文字コントラスト比 4.5:1 以上、ハイコントラストテーマ、拡大鏡）、[GNOME HIG](https://developer.gnome.org/hig/guidelines/accessibility.html)、[KDE HIG](https://develop.kde.org/hig/accessibility/)
- **14.3** 激しい点滅や高速移動を避け、OS の設定に合わせて動きを抑える
  - 根拠: HIG
- **14.4** Linux でもスクリーンリーダーから内容を読める
  - 根拠: WebKitGTK が Web コンテンツを AT-SPI へ公開していないため現状は読み上げられず、修正が検討されている（WebKit bug 287517、[agent-desktop #446](https://github.com/vercel-labs/agent-desktop/issues/446)）

## 15. 信頼と安全

- **15.1** オフラインでも一通り使え、ローカルのデータを正とする
  - 根拠: Obsidian はオフラインで完結し同期を任意にしている点が評価されている。Linear はオフライン対応を「緊急用で全機能ではない」と位置付けている（[Linear](https://linear.app/docs/offline-mode)）
- **15.2** 利用状況データは送らないか明示的な同意後にだけ送り、何を送ったか利用者が確かめられる
  - 根拠: Mockoon はテレメトリ自体をやめており、更新で以前のオプトアウトが巻き戻る挙動は特に嫌われると記している（[Mockoon 2026-05-06](https://mockoon.com/blog/telemetry-removed-desktop-web-app/)）。VS Code は送信レベルを選べ、送られた中身をその場で見られる（[VS Code telemetry](https://code.visualstudio.com/docs/configure/telemetry)）
- **15.3** 利用規約が平易で、利用者の作成物に対する権利を主張しない
  - 根拠: Firefox は規約の文言で批判を浴び、約 1 週間で書き直した（[TechCrunch 2025-03-03](https://techcrunch.com/2025/03/03/mozilla-rewrites-firefoxs-terms-of-use-after-user-backlash/)）
- **15.4** 買い切りで購入した機能が後から使えなくならない
  - 根拠: Topaz Labs は永久ライセンスを打ち切って反発を招いた（[CG Channel 2025-09-30](https://cgchannel.com/2025/09/topaz-labs-to-end-perpetual-licenses-of-its-software)）
- **15.5** パスワードやトークンを平文のままディスクに残さない
  - 根拠: macOS には Keychain、Windows には DPAPI と Credential Locker（同一ユーザーの別アプリから読める点に注意、[Learn](https://learn.microsoft.com/en-us/windows/apps/develop/security/credential-locker), 2026-07）、Linux には Secret Service がある。Electron の `safeStorage` は Linux でキーリングがないと固定鍵へ落ちる（[Electron](https://www.electronjs.org/docs/latest/api/safe-storage)）。Tauri は v3 で Stronghold プラグインを外す予定で（[discussion #7846](https://github.com/orgs/tauri-apps/discussions/7846)）公式のキーリングプラグインもないため、`keyring` クレート 4.2.0 がよく使われる
- **15.6** アプリが端末内で立てたローカルサーバーに、他のアプリや Web ページから触れられない
  - 根拠: ループバックだけにバインドし、トークンで認証する
- **15.7** 画面側から呼べる権限を最小限に絞り、読み込めるリソースも制限する
  - 根拠: Tauri は capabilities と CSP（[Security](https://v2.tauri.app/security/)）で絞る。2.12.0 ではチャネル IPC を作成元ウィンドウに紐付け（GHSA-w28w-mhc8-qvjv）、リモートオリジンからの IPC にも ACL を掛けるようになった。Safari 27 は同一ページ内遷移にも CSP を適用する
- **15.8** 他アプリのデータや機密フォルダへ黙って触りにいかない
  - 根拠: macOS 27 は他の開発者のアプリデータコンテナへのアクセスを既定で拒否し、利用者が「プライバシーとセキュリティ」で管理する形にした。Apple は AI エージェントを理由に挙げてフルディスクアクセスも明示操作時に限る方針を出した（[Apple 2026-10-02](https://developer.apple.com/news/)）。macOS 27.3 beta にはフォルダ単位の権限も入っているがまだ有効化されていない（[9to5Mac 2026-11-08](https://9to5mac.com/2026/11/08/macos-changes-for-full-disk-access-ai-agents-imessage/)）。Windows も非パッケージ版アプリに対するカメラ・マイク・位置情報の権限管理を Insider で試している
- **15.9** 入手したファイルが本物か確かめられ、含まれる依存関係も確認できる
  - 根拠: `cargo-cyclonedx` と cdxgen で SBOM を作って統合し、`cargo auditable` で依存一覧をバイナリに埋め込む。GitHub のアーティファクト証明（`actions/attest`）を付けておけば利用者が `gh attestation verify` で検証できる（[GitHub Docs](https://docs.github.com/actions/security-guides/using-artifact-attestations-to-establish-provenance-for-builds)）。Tauri は再現可能ビルドに未対応だ（[#13612](https://github.com/tauri-apps/tauri/issues/13612)）
- **15.10** フレームワークや WebView のセキュリティ修正が素早く届く
  - 根拠: Tauri は OS 備え付けの WebView を使うため、WebView の修正は OS 更新で届く。WebView2 は 152 から 2 週間ごとのリリースになった（[Edge Blog 2026-08-24](https://blogs.windows.com/msedgedev/2026/08/24/webview2-is-moving-to-a-2-week-release-cadence/)）

## 16. 複数のデバイスと管理環境

- **16.1** 新しい PC へ乗り換えたときに設定やデータを移せる
  - 根拠: macOS の移行アシスタントはアプリ・アカウント・設定を移すがネットワークパスワードは移さない（[Apple](https://support.apple.com/102613)）。Windows バックアップが復元するのはストアアプリだけで、他は Web への誘導にとどまり、アプリデータも OneDrive 配下にある分しか移らない（[Microsoft](https://support.microsoft.com/windows/back-up-and-restore-with-windows-backup-87a81f8a-78fa-456e-b521-ac0560e32338)）
- **16.2** 1 台の PC を複数アカウントで使っても互いに干渉しない
  - 根拠: Tauri の single-instance プラグインはユーザーセッション単位で分離され、NSIS も既定でユーザー単位にインストールする
- **16.3** USB メモリ等に入れて持ち運べる
  - 根拠: VS Code は exe の隣に `data` フォルダを置くとポータブル動作になる（macOS では quarantine 属性が付いたままだと動かない、[VS Code](https://code.visualstudio.com/docs/editor/portable)）。Tauri にポータブルモードはない
- **16.4** 社内プロキシ配下でも通信できる
  - 根拠: Chromium 系アプリは PAC ファイルを自前で解釈する。一方 Tauri の `proxy_url` が受けるのは `http://` と `socks5://` だけで PAC と認証に対応しておらず、wry にもプロキシ認証フックがない。reqwest も OS のプロキシ設定は読むが PAC は解釈しない
- **16.5** 企業の TLS 検査が入る環境でも通信できる
  - 根拠: WebView は OS の証明書ストアを参照するが、tauri-plugin-http は既定で同梱ルート証明書を使うため社内ルート CA で失敗する（[features](https://docs.rs/crate/tauri-plugin-http/2.5.8/features)）。Node も 22.19 と 24.6 で `--use-system-ca` を足した
- **16.6** 管理者が組織内の設定を一括で配れる
  - 根拠: VS Code は ADMX/ADML テンプレート、macOS 構成プロファイル、Linux の JSON ポリシーファイルに対応し、マシンポリシーを利用者設定より優先させる（[VS Code](https://code.visualstudio.com/docs/enterprise/policies)）。Tauri にポリシー機構はない
- **16.7** 管理者権限やネット接続がない環境でもインストールできる
  - 根拠: NSIS は既定でユーザー領域（`%LOCALAPPDATA%`）へ入れる。WebView2 の同梱方式は既定（通信が必要）、+1.8 MB、+127 MB、+180 MB の 4 通りから選べる（[Windows インストーラー](https://v2.tauri.app/distribute/windows-installer/)）
