---
description: 上流に不具合を報告するとき、パッチや overrides で上流から逸れるときに読む。
metadata:
  keywords: 上流, issue, 報告, パッチ, overrides, patchedDependencies, フォーク
---

# 上流に報告する、上流から逸れる

## 前提

- <skill:mstyle-principles#principle-find-before-build>
- <skill:mstyle-principles#principle-remove-unused-mechanism>

## 手順

そのままタスクの一覧に写す。

1. 上流リポジトリの issue と変更履歴を調べ、既知の問題かを確かめる。
2. 一時的にパッチや override を当てる場合は、ルートの `pnpm-workspace.yaml` か `Cargo.toml` に集約し、行末に撤退条件 `# exit: <条件>` を書く。
3. 上流に報告するなら、[上流への issue](../references/file-upstream-issue.md) に従って下書きを作り、持ち主に渡す。
4. 上流パッケージを自前で再実装した場合は、`package.json` の `upstream` フィールドに元の実装と追従判定を記録する。

## 返事

追加した逸脱と撤退条件か、上流向け issue の下書きを伝える。
