---
description: 持ち主の Windows PC をクラウドから操作するときに読む。
---

# 持ち主の Windows PC をクラウドから操作する

持ち主は PC の作業を Claude に任せる前提で環境を整えている。手作業の依頼、前面ウィンドウの奪取、無断の経路切り替えは、持ち主の作業を直接止めるため、繰り返し不快とされた。

1. 接続は `ssh win` だけで行い、Remote Control は使わない。つなぎ方は [`connect-to-luna`](../../music/usecases/connect-to-luna.md) の手順 1 に従う。
2. 設定の編集、アプリの操作、トークンの発行は Claude が自分で行う。「〜を足してください」と持ち主の作業にしない。
3. 前面ウィンドウとフォーカスは、ゲーム中でも変えない。UI Automation、PostMessage、CDP、API で操作する。Chromium はボタンを押すとそのウィンドウを前面に出すため、URL は背面の既存タブのアドレスバーに入れ、新しいタブを開くボタンは押さない。PC 側のフックは、msedge の起動、URL 付きの `Start-Process`、デスクトップエージェントのフォーカスと起動の呼び出しを拒否する。
4. 決めた経路が失敗したら、別の経路に切り替えず、失敗の原因を直す。持ち主が許していない経路（フォルダアクセスの要求・`device_bash`・computer use・PC 上のファイルの読み取り）は、使う前に持ち主へ聞く。
5. 複数行の PowerShell は、UTF-16LE を base64 にして `pwsh -EncodedCommand` で渡す。標準入力は、エラーなしで何も実行されないことがある。
6. クラウドから取得できない YouTube は、`ssh win` で yt-dlp を動かして `scp` で持ってくる。Windows の Claude Code は `winget upgrade --id Anthropic.ClaudeCode --silent` で更新する。
7. 証明書が切れたあとも作業を続けるときは、切れる前に親の接続を開く。`ssh -M -S ~/.ssh/cm-win -fN -o ControlPersist=8h win` を実行し、`~/.ssh/config` の `Host win` に `ControlPath ~/.ssh/cm-win` を足す。こうすると `ssh win` と `scp` が同じ接続を使い続け、`join_tailnet` が失敗している間も止まらない。
8. `ssh win` のセッションは管理者のトークンで動くので、UAC なしで管理者の処理ができる。
9. PC 側で Remote Control が毎回起動に失敗するときは、ホームに空の `%USERPROFILE%\.git` がないか確かめる。デスクトップアプリがそこを git の起点にして `git_startup_failed` になる。理由は `%LOCALAPPDATA%\Claude\logs\remote-control.log` と `main.log` に出る。

## App Sandbox の VM

- VM の画面、入力、SSH は API で扱い、持ち主のマウスとキーボードには触れない。`ssh -L` で `127.0.0.1:51152` を転送し、Bearer トークンは `C:\ProgramData\AppSandbox\host.json` の `token` を使う。起動のたびに変わる。
- Steam のログインが要る作業は、VM `sts2-dev` のブランチ `dev` だけで行う。ログイン済みの VM からブランチを 2 つ以上起動せず、ログインを持つ VM のスナップショットを取らず、ゲストのパスワードを管理者権限でリセットしない。ゲストの Steam はオフラインに固定する。オンラインにすると、ホストにある持ち主のゲームと取り合うためである。
- 何台も要る作業は `agent-base` から複製し、終わったら消す。
- 本体は Windows のタスク `AppSandbox-Headless` がログオン時に起動する。管理者の処理は `ssh win` か、`%USERPROFILE%\sandbox\appsandbox\jobs\job.ps1` を最上位の特権で動かすタスク `AppSandbox-Job` で行う。
- API は `curl -H "Authorization: Bearer $T" http://127.0.0.1:51152/v1/vms` で呼ぶ。スクリーンショットは `POST /v1/vm-ids/<id>/screenshot` で、本文 `{}` が必須であり、無いと 411 になる。入力は `POST /v1/vm-ids/<id>/input` で、ゲームのボタンは move と button の押す・離すを分けて送る。トークンが 401 になったら取り直す。
- STS2 の mod は `ssh win` で `pwsh -NoProfile -File %USERPROFILE%\sandbox\appsandbox\bin\sts2-loop.ps1 -Mods <Mod>` を実行して回す。ゲスト内で取得、ビルド、導入、起動をして、`RESULT=<JSON>` と `SCREENSHOT=<PNG のパス>` を出力する。`-Instances 2` を付けると、`--fastmp=host_standard` と `--fastmp=join --clientId=N` で多重起動を確かめる。終わったらゲームを閉じる。
- ゲストのパスワードを管理者権限でリセットすると、Steam のログを復号できなくなりログインが外れる。ログインが外れても持ち主に頼まず、原因を直す。
- App Sandbox の `iso-patch.exe` は、bcdboot の衝突（exit 183）を避ける自前ビルドに差し替えてある。元は `iso-patch.exe.orig` である。App Sandbox を更新すると消えるので、当て直す。
