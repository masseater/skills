---
name: do-audit
description: masseater の全リポジトリの日次監査を今すぐ動かす。チェック名を渡すとそのチェックだけ動かす。
argument-hint: "[チェック名。例: monkey-test]"
disable-model-invocation: true
---

# do-audit

日次監査（`masseater-skills:repo-audit` の `usecases/daily-check.md`）を今すぐ行う。チェック名が渡されたら、`usecases/daily-check/<チェック名>.md` だけを行う。

引数: $ARGUMENTS
