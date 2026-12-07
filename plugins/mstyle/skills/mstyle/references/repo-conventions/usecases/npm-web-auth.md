# npm への書き込みを持ち主の 2FA 承認で通す

npm への書き込みは 5 分で失効する 2FA 承認リンクを要し、承認結果を返す `doneUrl` はリンクを発行した接続と同じ出口 IP にしか応答せず、得られたワンタイムトークンも 1 回の書き込みで失効する。クラウドのコンテナは接続ごとに出口 IP が変わり、端末がない環境では `npm` CLI がリンク自体を伏せるため、素の CLI を呼ぶと承認済みでも検知できずにリンク再発行を繰り返すか、実際の画面にない操作を頼む誤りが起きる。

書き込み前に必要な承認回数を伝える。持ち主が席にいる間、[`scripts/npm-web.ts`](../scripts/npm-web.ts) の単一プロセスで全リンクを一括発行し、1 通のメッセージで渡す。持ち主は往復なしでリンクを開いて承認するだけで済む状態を保つ。レジストリの非公開仕様に触るときは [`registry-facts`](../references/npm-registry-facts.md) も読むこと。

## 操作別の承認回数とコマンド

| 操作                | 承認回数                                                | コマンドと挙動                                                                                                                                                                                                                                                                                                              |
| ------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `login`             | 1 回（約 2 時間有効）                                   | `node references/repo-conventions/scripts/npm-web.ts login`（`NPM_WEB_DIR` 既定 `$TMPDIR/npm-web` 配下の `npmrc` に mode 600 で保存。Git には入れない）                                                                                                                                                                     |
| `claim`             | 1 名前につき 1 回                                       | `node references/repo-conventions/scripts/npm-web.ts claim <package-dir>...`（`0.0.0` の仮版で未公開名を確保し、レジストリ反映の `VISIBLE` まで待機）                                                                                                                                                                       |
| `trust`             | 単一プロセスなら全件まとめて 1 回                       | `node references/repo-conventions/scripts/npm-web.ts trust <owner/repo> <workflow> <env> <pkg>...`（既存設定を消して再登録。bypass 2FA の granular token は [制限](https://web.archive.org/web/20261104212453/https://github.blog/changelog/2026-07-31-restricting-npm-bypass-2fa-granular-access-tokens/) により使用不可） |
| `deprecate`         | 1 対象につき 1 回（2 件目以降は承認不要で通る場合あり） | `node references/repo-conventions/scripts/npm-web.ts deprecate "<message>" <pkg[@v1,v2]>...`（誰の作業も進めず承認負担だけが増えるため、持ち主から明示的に頼まれたときのみ実行）                                                                                                                                            |
| `publish`（対象外） | 0 回（このスキルは使わない）                            | `publish.yml` の Trusted Publishing（OIDC）が承認なしで担うため、手動承認の手順に混ぜない                                                                                                                                                                                                                                   |

## 操作の順序と前提

未公開名はレジストリ上にパッケージが存在するまで Trusted Publisher を登録できず、OIDC の初回公開も通らない。そのため新しい名前は、先に `login` を済ませて `claim` で名前を確保する。全件が `VISIBLE` になったら `trust` を登録し、最後に `publish.yml` で OIDC 公開が通ることを確かめる。どの操作も、全対象を 1 コマンドに渡して承認を 1 回にまとめる。

`deprecate` は持ち主が明示的に依頼した対象にだけ行い、件数を伝えてから始める。5 分を超えて `EXPIRED` になった対象は、その対象だけに絞って再実行する。

## 実行と障害切り分けの規則

### 在席確認と全リンク一括送信

リンクは 5 分で失効するため、持ち主の在席を確認できたときだけ `run_in_background` で 1 回のコマンドに全対象を渡す。スクリプトが最後に `APPROVALS <件数>` を出したら、直前の全 `APPROVAL <url> <対象>` 行を 1 通の `post_message` で即座に渡す（1 件ずつ送ると往復中に残りが失効する）。各リンクは `[承認する対象](url)` の Markdown リンクにする。素の URL を並べると、持ち主のアプリでは押せないことがある。

### 単一プロセスの維持

接続が変わると `doneUrl` が応答しなくなるため、すべての書き込みを `references/repo-conventions/scripts/npm-web.ts` の単一 Node プロセス内で完結させる。`npm` CLI・別プロセス・`curl` は使わない。

### 存在しないチェックボックスを頼まない

承認画面に出るのはセキュリティキーの承認だけで、「5 分間は確認しない」のチェックボックスは存在しないため押すよう頼まない。

### 不発時の切り分けと Settings フォームへの切り替え

承認結果が返らないときは持ち主の未承認と決めつけず、単一プロセス維持・403・`EXPIRED` を先に確認する。`trust` の承認リンクが何度出しても通らない場合は、npmjs.com のパッケージ Settings にある Trusted Publisher フォームからの手入力を持ち主に頼む。12 回連続で通らなかった実例がある。フォームには GitHub Actions・リポジトリ・`publish.yml`・環境 `npm` を入れる。
