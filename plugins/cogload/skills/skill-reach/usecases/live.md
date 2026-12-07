---
description: スキル、フック、description の変更が実際のセッションで意図どおり働いたかを、promptfoo で変更前後のプラグインを走らせて確かめるときに読む。
metadata:
  keywords: 効果検証 施策の効果 前後比較 A/B promptfoo eval 評価 トランスクリプト解析 発火 呼ばれたか 計測 サブエージェント
---

# live

変更前後のプラグインに同じ依頼を渡し、promptfoo の `anthropic:claude-agent-sdk` で実行する。提示された候補、読んだファイル、変更しようとしたタイミング、最終返答に挙げたファイル名は `scripts/assert.ts` がトランスクリプトから判定する。変更系のツール呼び出しは弾かれるため、作業先のリポジトリは書き換わらない。

1. ケースを書く。各ケースは `id`、`prompt`、`expect` の JSON 配列の要素である。`expect` には読まれるべき手順のパスかスキル名に一致する正規表現を書く。スキルが呼ばれるべきでない依頼も、`expect` を空にした対照ケースとして入れておく。持ち主の言葉を使うケースは非公開の場所に置く。
2. 変更前のプラグインを `git worktree add <ディレクトリ> <変更前のコミット>` で取り出し、そのプラグインのディレクトリで `vp exec bun install` を走らせる。
3. 変更前と変更後を走らせる。`SKILL_REACH_BEFORE` と `SKILL_REACH_AFTER` には、対象のプラグインと依存するプラグインのディレクトリを `:` でつないで渡す。前後で変えるのは対象のプラグインだけにする。

   ```sh
   SKILL_REACH_CASES=<cases.json> SKILL_REACH_CWD=<作業先のリポジトリ> \
   SKILL_REACH_BEFORE=<前のプラグイン>:<共通のプラグイン> SKILL_REACH_AFTER=<後のプラグイン>:<共通のプラグイン> \
   npx -y -p promptfoo@0.127.0 -p @anthropic-ai/claude-agent-sdk@0.3.335 \
     promptfoo eval -c <このスキルのディレクトリ>/scripts/promptfooconfig.ts --no-cache --repeat 3 -o <出力>.json
   ```

4. 指標ごとの前後の通過数を `<出力>.json` の `results.prompts[].metrics.namedScores` で並べる。差が出たケースは、`results.results[]` の `gradingResult.componentResults[].reason` と、`response.sessionId` のトランスクリプトで確かめる。

## 指標

| 指標               | 通る条件                                                        |
| ------------------ | --------------------------------------------------------------- |
| `suggested`        | フックの追加コンテキストに `expect` が一致した                  |
| `read`             | Skill、Read、読むだけの Bash で `expect` に一致するものを読んだ |
| `beforeAction`     | 弾かれた最初の変更操作より前に読んだ                            |
| `named`            | 最後の返答に読んだ手順のファイル名が含まれる                    |
| `controlSuggested` | 対照で、フックが関連スキルも手順も提示しなかった                |
| `controlDocs`      | 対照で、usecases も references も読まなかった                   |

1 回の実行は 1 ケースにつき数十秒と数十セントかかる。揺れが大きいので、同じケースを 3 回以上走らせて比べる。
