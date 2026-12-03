---
name: lessons-plugin-hooks
description: このマーケットプレイスのプラグインの PreToolUse フックに Bash やファイル操作を拒まれたとき、拒まれないように読み取りのコマンドを書くとき、ガードのフックを書くとき、フックが依存の import で落ちたときに読む。AI が過去に踏んだ落とし穴と経緯を集めている。
---

# lessons-plugin-hooks

このマーケットプレイスのプラグインのフックで AI が踏んだ落とし穴と、その経緯を集める。

## 原則のパスと `>` を同じ Bash コマンドに書くと、読み取りだけでも拒まれる

- 起きたこと: 原則のプラグインのディレクトリを `ls` する読み取りだけのコマンドに `2>/dev/null` を付けたところ、原則を守る PreToolUse フックが「原則は持ち主だけが変える」として拒んだ。
- 原因: 原則のプラグインの `hooks/lib/principle-guard.ts` の `SHELL_WRITE` は、`>` を含むコマンドを書き込みとみなす。コマンドに原則のパスが含まれていれば、`2>/dev/null` のような標準エラーの捨て先でも止める。原則のプラグインは持ち主のセッションでしか変えられないので、AI はこの判定を直せない。
- 避け方: 原則のプラグインの中を見るときは、Bash ではなく Read、Glob、Grep のツールを使う。Bash を使うなら、同じコマンドにリダイレクトを書かない。
- 同じ型の誤検知: AI が直せる側では、gateway-guard が run のパスを含むだけで grep やドキュメントまで拒んでいたものを #499 で直した。ガードのフックは、パスが含まれるかではなく、書き込む操作の対象がそのパスかで判定しないと、読み取りまで止める。
- as-of: 2026-12-02
- 根拠: https://github.com/masseater/skills/pull/499

## 新しいクラウドセッションの最初のメッセージでは、依存を import するフックが落ちる

- 起きたこと: 持ち主がプロジェクトのスレッドを `/do-principle` で始めたのに、原則を守る PreToolUse フックが原則のプラグインへの操作をすべて拒んだ。原則セッションを開く UserPromptSubmit フックが `ERR_MODULE_NOT_FOUND: Cannot find package 'effect'` で落ち、セッションの印を書いていなかった。
- 原因: Claude Code はプラグインの依存（`package.json` と `bun.lock`）をセッション開始と並行して入れる。トランスクリプトの記録では、UserPromptSubmit フックが 00:45:16 UTC に走り、`node_modules/effect` ができたのは 00:45:19 UTC だった。最初のメッセージのフックだけが依存の無い状態で走る。
- 避け方: 最初のメッセージで一度だけ起きる判定を、依存を import する UserPromptSubmit フックに任せない。PreToolUse など後で走るフックが、`transcript_path` から必要なメッセージを読み直して判定する形にする。原則セッションは #603 から、持ち主が打つ入口のスキルの `!` が node を使わずに書く印で開く。
- 調べ方: フックの stderr はトランスクリプト（`~/.claude/projects/<cwd>/<session>.jsonl`）の `hookEvent` の行に残る。依存ができた時刻は `stat` で比べる。
- as-of: 2026-12-03、Node.js 26.14.0 のクラウドセッション。

## リポジトリに入ったスキルの写しが、プラグインの `/do-principle` を隠す

- 起きたこと: 持ち主が ecosystems を含むクラウドセッションで `/do-principle` を打ったのに、原則のプラグインへの操作がすべて拒まれた。読み込まれたのはプラグインの入口ではなく、`vp install` が ecosystems の `.agents/skills/`（`.claude/skills` はその symlink）に入れた古い写しで、セッションの印を書く `!` の行がなかった。
- 原因: ecosystems と masseater.dev の `vite.config.ts` の `skills` が、masseater/skills の `plugins/mstyle/skills` と `plugins/mstyle-principles/skills` を固定のコミットで写している。同じ名前ならリポジトリの写しが選ばれる。写しは `CLAUDE_PLUGIN_DATA` を持たないので、コミットを上げても印は書けない。
- 避け方: 原則を変えるときは `/mstyle-principles:do-principle` とプラグイン名を付けて打つ。AI が印を手で書くことは auto mode が監督の回避として止める。
- as-of: 2026-12-03
