# 点検する、監査する

基づく原則:

- `principle-remove-unused-mechanism`
- `principle-measure`
- `principle-make-reproducible`
- `principle-recheck-after-fix`

手順（そのままタスクの一覧に写す）:

1. 日次の点検なら [日次点検](../methods/repo-audit/usecases/daily-check.md) を読む。チェック名を渡されたら、`usecases/daily-check/` のその 1 つだけを行う。
2. 1 つのプロジェクトの設計を点検するなら [設計項目の点検](../methods/repo-conventions/usecases/check-project.md) を、全リポジトリの綻びを洗うなら [繰り返す指摘の一掃](../methods/repo-conventions/usecases/sweep-repeated-corrections.md) を読む。
3. 対象を間引かず、本番、ビルド出力、コードの実物で判定する。
4. 機械で判定できる基準は、[msch への移し方](../methods/repo-conventions/usecases/move-criteria-to-msch.md) に従って msch に移す。
5. 見つけたものは、具体的な修正案として担当のスレッドに渡す。

返事: 1 通の短い報告。見つけたもの、渡した先、確かめられなかった対象。
