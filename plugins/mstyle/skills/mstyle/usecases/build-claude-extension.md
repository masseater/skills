---
description: Claude Code のフック、Mod、スキル、プラグインを作る、直すときに読む。
metadata:
  keywords: フック, hook, Mod, プラグイン, スキル, SessionStart, PreToolUse, UserPromptSubmit, Stop, 発火, 呼ばれたか, テレメトリ
---

# Claude のフックや拡張を作る

## 前提

- <skill:mstyle-principles#principle-find-before-build>
- <skill:mstyle-principles#principle-measure>
- <skill:mstyle-principles#principle-remove-unused-mechanism>
- <skill:mstyle-principles#principle-make-reproducible>

## 手順

そのままタスクの一覧に写す。

1. 持ち主が繰り返した指示や止めたい振る舞いを実際の履歴から書き出す。
2. Claude Code と claude.ai の最新ドキュメントを読み、公式機能だけで済まないか確かめる。Mod を扱うときは Claude Code 同梱の `plugin-authoring` スキルも読む。
3. 実装は `skills` リポジトリのプラグインに置き、プラグインとフックは `@r_masseater/agent-effect-plugins` の `definePlugin` と `defineHook` で書く。複数のプラグインから使う処理は `@r_masseater/node-repo/plugin-kit` に切り出す。入力やトランスクリプトの一致判定・抽出を書くときは [一致・抽出を書く](match-input.md) に従う。
4. 先にテストを書く。フックの入力を固定し、止めるべき場面で止まることと通すべき場面で通ることの両方を検証する。片方だけではフックが空振りしてもテストが通ってしまう。
5. 起動と出力を計測に残す。フックが動いた事実と返した内容を、mstyle のテレメトリ（`hook` や `suggested` イベント）か OpenTelemetry に記録する。記録を残さないフックは機能しているか後から確かめられない。
6. ローカルで前後の挙動を比べる。<skill:cogload#skill-reach> の `live` を使い、変更前後のプラグインに同じ依頼を流す。ローカルの OTLP 受信先・フックの出力・トランスクリプトを突き合わせ、狙った場面で発火し、発火すべきでない対照ケースでは動かないことを確かめる。
7. `claude plugin validate` を通し、PR を出して main へ入れる。
8. マージ後、本番のテレメトリで発火回数と行動の変化を測る。記録に変化が出ないものは試しに外して差を確かめる。

## 返事

作った拡張、ローカルで測った変更前後の数値、本番で効果を確認する指標を伝える。
