---
description: masseater の全リポジトリの日次監査を今すぐ動かす。チェック名を渡すとそのチェックだけ動かす。
argument-hint: "[チェック名。例: monkey-test]"
disable-model-invocation: true
---

# audit

Skill ツールで `masseater-skills:daily-check` を呼び、その手順に従って日次監査を行う。

引数: $ARGUMENTS

引数にチェック名があるときは、`check-` を前に付けた名前のスキルだけを、`daily-check` の報告と振り分けのルールに従って動かす。引数が空なら全チェックを動かす。
