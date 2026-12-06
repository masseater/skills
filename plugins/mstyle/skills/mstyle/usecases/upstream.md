---
description: 上流に不具合を報告するとき、パッチや overrides で上流から逸れるときに読む。
metadata:
  keywords: 上流, issue, 報告, パッチ, overrides, patchedDependencies, フォーク
---

# 上流に報告する、上流から逸れる

## 基づく原則

- <skill:mstyle-principles#principle-find-before-build>
- <skill:mstyle-principles#principle-remove-unused-mechanism>

## 手順

そのままタスクの一覧に写す。

1. 上流の issue と変更履歴を探し、既知の問題か確かめる。
2. 一時的に逸れるなら、ルートの `pnpm-workspace.yaml` か `Cargo.toml` にだけ書き、行末に `# exit: <条件>` を付ける。
3. 上流に報告するなら、[上流への issue](../references/repo-conventions/usecases/file-upstream-issue.md) に従って下書きを作り、持ち主に渡す。
4. 上流を再実装したなら、`package.json` の `upstream` に元の実装と判定を記録する。

## 返事

逸れた箇所と外す条件か、issue の下書きを伝える。
