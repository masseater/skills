---
name: marketplace-install-check
description: masseater-skills プラグインを claude.ai のマーケットプレイスから再び追加できるようになったか確かめ、復旧していればクラウド環境の設定を戻して暫定インストールとこの定期確認自体を消す。日次の marketplace 導入確認タスク発火時、または回避策を外せるか聞かれたときに使う。
---

# marketplace-install-check

2026-11-28 に発生した Claude アプリの不具合によりマーケットプレイスから `masseater-skills` を追加できなくなったため、暫定回避策としてクラウド環境のセットアップスクリプトで `claude plugin install masseater-skills@masseater` を実行している。誰も復旧を確かめなければ暫定経路が恒久化して二重管理が残り、アプリ側の修正にも気づけない。

`masseater-skills` がマーケットプレイスだけから導入され、セットアップスクリプトやドキュメント・メモリに回避策の記述もこの定期確認自体も残っていない状態を目指す。

## 判定基準と復旧時の撤去対象

`ListPlugins` はプロジェクトスレッド内ではプロジェクト単位のプラグインしか返さず、アカウント側にプラグインがあっても空になるため判定には使わない（2026-12-01 確認）。代わりに次の情報源を突き合わせる。

- **確認する情報源**：claude.ai から同期されたプラグイン情報（`claude plugin list` の `Synced from claude.ai` 欄と `~/.claude/plugins/synced/*/manifest.json`）、環境 `env_018gUDNTzQHd13KvJKc6FqQ4` のセットアップスクリプト（`get_environment`）、`masseater/skills` の `plugins/masseater-skills/README.md`、プロジェクトメモリの `cloud-plugins` と `masseater-skills-plugin-workaround`。
- **復旧の判定条件**：同期された manifest に `marketplaceKind: "account_marketplace"` で `masseater-skills` が載り、その skills ディレクトリに現在の `main` のスキル群が入っていること（回避策が残っている間はセットアップスクリプト版が優先されるため、`claude plugin list` で `masseater-skills@synced` が未ロード表示になるのは正常である）。

| 判定結果 | 行う処理と報告 |
| --- | --- |
| **復旧している** | **(1)** `update_environment` でセットアップスクリプトから `add_marketplace` の `masseater-skills` 引数・`claude plugin update masseater-skills@masseater`・回避策コメントだけを外す。**(2)** PR を出して `plugins/masseater-skills/README.md` の回避策セクション（文面変更が要る場合は英語下書き→PLaMo 翻訳→誤訳のみ修正）と**このスキル自身**を削除し、`masseater.dev` の `apps/holon-mcp/src/shared/config/schedules.ts` にある定期タスク定義も削除する。**(3)** メモリ `cloud-plugins` の回避策記述を消し、`masseater-skills-plugin-workaround` ノートを削除する。**(4)** PR リンクを添えて復旧と撤去完了をスレッド末尾に 1 行書き、スレッドを解決する |
| **まだ使えない** | セットアップスクリプト等には一切触れず、まだ利用不可である旨と確認日をスレッド末尾に 1 行だけ書いてスレッドを解決する（コーディネーターへは送らない） |
| **情報源の読取失敗・両方未導入** | 読めなかった情報源またはどちらからも入っていない旨を 1 行でコーディネーターへ送り、スレッドを解決する |
