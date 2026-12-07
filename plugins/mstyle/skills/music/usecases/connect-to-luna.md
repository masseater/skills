---
description: クラウドから持ち主の PC の LUNA につなぐときに読む。
---

# クラウドから LUNA につなぐ

1. クラウドのセッションで `~/.ssh/win.pub` の 1 行を渡し、ポータルのツール `sundries_join_tailnet` を呼ぶ。返ってきた値で次のコマンドを実行し、`sshCertificate` を `~/.ssh/win-cert.pub` に書き出す。

   ```sh
   tailscale up --client-id=<clientId> --id-token=<idToken> --advertise-tags=tag:agent --accept-dns=false
   ```

   ID トークンの有効期限は 5 分、証明書は 1 時間である。`ssh win` で `Connection closed` が返るか `tailscale status` が `Logged out` になっていたら、この手順をやり直す。

2. `ssh win` の応答と、`Get-Process LUNA` での起動と、`127.0.0.1:4718` でのエンジンの待ち受けを確かめる。持ち主がすでに LUNA を開いていれば、そのまま使う。起動していなければ SSH から `Start-Process "C:\Program Files\LUNA\LUNA.exe" -WindowStyle Minimized` で直接起動し、その SSH セッションを閉じずに保つ。閉じると LUNA も終了する。タスクスケジューラは使わないこと。この起動方法ならウィンドウが出ないので、持ち主の作業画面を邪魔しない。ただし起動したまま残すと持ち主が LUNA を開けなくなるので、作業の後はセッションを保存し、自分で起動した LUNA を必ず終了する。
3. ユーザーフォルダ配下の `sandbox`（`%USERPROFILE%\sandbox`）に一度だけ SDK を入れる。Windows の既定の改行コード変換では `SKILL.md` でビルドが落ちるので、次の 2 つを実行する。

   ```sh
   git clone --depth 1 -c core.autocrlf=false https://github.com/uaudio-labs/luna-builder-sdk
   npm ci
   ```

   エンジンの待ち受け状態は `node dist\cli.js doctor` で確認できる。

4. クラウド側で書いたスクリプトを `scp` で送り、`ssh win 'node C:\path\script.mjs'` で実行する。PowerShell 経由だと JSON の引用符が壊れるため、引数はファイル経由で渡すこと。また Windows の Node はドライブ文字始まりのパスをそのまま import できないため、SDK の `dist/index.js` は `pathToFileURL` で `file:` URL に変換して import する。
5. 次のコードで、持ち主が開いているセッションを取得する。

   ```js
   const luna = await Luna.connect();
   const session = await luna.session();
   await session.ready?.();
   ```

   自分で起動した LUNA ではセッションが未オープンのため、`await luna.workspace.recent(8)` から名前で探し、`await luna.sessions.open(uid, 120000)` で開く。
