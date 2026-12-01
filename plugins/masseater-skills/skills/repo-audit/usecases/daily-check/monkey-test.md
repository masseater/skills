# モンキーテストの結果を回収し Access 配下も検査する

壊れたバイト列での CLI 異常終了、連打後の画面クラッシュ、異常文字列での 500 エラー、極端な長文・巨大表・深い入れ子でのレイアウト崩れは、通常の `verify` やモデルの思いつき入力では再現しない。同じシードから同じ乱数入力を再現し、プログラムが出力した機械判定行だけを根拠として 1 日以内に担当スレッドへ届ける（費用を抑えるため、この監査を動かすモデル自身は手探りの探索を一切せず、ジョブやコマンドの出力行を読んで振り分けるだけに徹する）。

## 公開対象（`daily.yml`）のログ回収

`masseater.dev` の `tools/monkey-test`（`daily.yml` の `monkey-test` ジョブ）が、持ち主の bin 付き公開 npm パッケージ、公開 HTML を返すカスタムドメイン、`tauri.conf.json` から見つけた Tauri アプリ（IPC を差し替えた開発サーバー）、`/mcp` が OAuth チャレンジを返すカスタムドメイン（読み取り専用ツールのみ）、および `@r_masseater/intent-book` 等の生成ツール（異常なスキルパッケージから生成したサイトの幅・明暗別検証 `doc-build` / `doc-layout`）を自動列挙して走らせるため、ここに固定の対象リストは持たない（新しい生成ツールを公開したら同様の検査追加を依頼する）。

- **実行不能の先行報告**：`monkey-test` ジョブの欠落・キャンセル、Access トークンの取得失敗、パッケージ導入失敗などで走らなかった対象があれば、何よりも先に報告する。
- **検出行とシードの抽出**：GitHub MCP ツールで `masseater.dev` の最新 `daily.yml` 内 `monkey-test` ジョブを読み、`monkey.finding <kind> <target> <detail>` の全行と末尾の `monkey.done seed=<n> findings=<n>`（再現用シード）を回収する。同じシードの再実行で消えた不具合も「アプリが非決定論的である」という事実を添えてそのまま報告する。

## CI から届かない Access 配下の実行

トークンをファイル・ログ・PR・報告書に書き出すことや、持ち主にブラウザ操作・ログイン・トークン発行を頼むことは絶対に行わない。

| 対象 | 実行経路と手順 |
| --- | --- |
| **持ち主運用の専用 MCP サーバー** | `portal_list_servers` が返す持ち主運用のサーバーを毎回動的に取り、[monkey-test-portal-run](../../references/monkey-test-portal-run.md) に従って `codemode.tools()` の読み取り専用ツール一覧から `--portal-tools` で計画を作り、`portal_codemode_execute` で実行して `--portal-outcomes` で判定する |
| **Access 配下の Web サイト** | ポータルの `get_access_token` が `ok` を返したホストを JSON マップ `MONKEY_ACCESS_TOKENS` で渡してページ読み込み・クリック検査を走らせる（GET と HEAD 以外は中断されるため副作用はない。`login` が返ったサイトは未カバーとして報告する） |

## 振り分けと再発防止の依頼

公開パッケージの不具合はそのパッケージの担当スレッド、サイトの不具合はそのサイトの担当スレッドへ、`kind`・`target`・`seed`・`detail` を渡して根本原因の修正を頼む（エラーの握りつぶしやページのスキップは決して依頼しない）。併せて [monkey-test-finding-kinds](../../references/monkey-test-finding-kinds.md) に沿った再発防止（機械判定できるものは `msch`・lint・テスト、できないものだけスキル規則。未知の `kind` ならその表への追記も）を同じ修正 PR に含めるよう依頼する。
