---
description: Claude Code のフック、Mod、スキル、プラグインを作る、直すときに読む。
metadata:
  keywords: フック, hook, Mod, プラグイン, スキル, SessionStart, PreToolUse, UserPromptSubmit, Stop, 発火, 呼ばれたか, テレメトリ
---

# Claude のフックや拡張を作る

## 基づく原則

- <skill:mstyle-principles#principle-find-before-build>
- <skill:mstyle-principles#principle-measure>
- <skill:mstyle-principles#principle-remove-unused-mechanism>
- <skill:mstyle-principles#principle-make-reproducible>

## 手順

そのままタスクの一覧に写す。

1. 持ち主が繰り返した指示や、止めたい振る舞いを、実際の履歴から書き出す。
2. Claude Code と claude.ai の現行のドキュメントを読み、公式の機能で済まないか確かめる。Mod なら Claude Code の `plugin-authoring` スキルを読む。
3. skills のプラグインに置く。2 つ目のプラグインが要るコードは `masseater-utils/plugin-kit` に置く。
4. 先にテストを書く。フックの入力を固定したケースで、止めるべき場面で止まることと、通すべき場面で通ることの両方を確かめる。片方しか確かめない検査は、空振りでも緑になる。
5. 呼ばれたことを計測する。フックが動いたことと出したものを、mstyle のテレメトリ（`hook` や `suggested` のイベント）か OpenTelemetry へ残す。残らないフックは効いたかを誰も確かめられない。
6. ローカルで効果を確かめる。<skill:cogload#skill-reach> の `live` で、変更の前と後のプラグインで同じ依頼を流す。ローカルの OTLP の受け口、フックの出力、トランスクリプトを突き合わせ、狙った場面で発火し、呼ばれるべきでない対照の依頼で発火しないことを見る。
7. `claude plugin validate` を通し、PR を出して main へ入れる。
8. 入れた後、本番のテレメトリで発火の数と、それで変わった行動を測る。痕跡が見えないなら、試しに外して差を見る。

## 返事

作ったもの、ローカルで測った前後の数、本番で何を見て効果を確かめるかを伝える。
