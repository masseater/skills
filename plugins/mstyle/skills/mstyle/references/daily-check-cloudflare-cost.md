---
description: 日次点検で Cloudflare の請求増大要因と無制限の従量課金を見つけるときに読む。
---

# Cloudflare の請求増大要因と無制限の従量課金を見つける

Cloudflare の費用はコード差分の見た目ではなく本番の挙動（ループ・再試行・上限なしのモデル呼び出し）で決まり、数日後に請求となって現れるまで、リポジトリの検査には映らない。複数リポジトリで共有するアカウント全体の利用量を Workers Paid プランの基本枠内に収め、超過しうるすべての従量課金要素に IaC 上の上限を設定するか、未設定分を漏れなく報告できている状態を保つ。

## 本番使用量と課金期間での集計

コードや設定だけでなく、本番の利用量を確かめる。Workers や Durable Objects、D1、Queues などは GraphQL Analytics API で、Workers AI は AI Gateway のログで確かめる。`mirucord` などの他リポジトリも含めたアカウント全体で、Workers Paid の基本枠と照合する。

Workers Paid の CPU 時間の基本枠（期間あたり 3,000 万 ms）を暦月で足すと、期間が始まった直後でも使い切ったと誤認する。必ず `GET /accounts/{id}/billing/spend-policies` から開始日を取り、課金期間の単位で合算する。開始日と終了日は `current_state.billing_period_start` と `billing_period_end` から取得する。

## 報告基準と持ち主承認ライン

IaC で上限が掛かっていない従量課金源と費用を押し上げる設計をすべて報告し、無料枠・基本枠を超えて **1 日あたり \$0.10 超**を増やすものには持ち主の承認が必要だと明記する。

## Workers AI と AI Gateway 上限の実効確認

Workers AI の neuron は UTC 日単位で 10,000 無料枠を超えた分に課金される。モデルごとに `aiInferenceAdaptiveGroups` と `aiGatewayRequestsAdaptiveGroups` を突き合わせる。`aiInferenceAdaptiveGroups` を `requestSource` で集計し、ゲートウェイと上限を素通りしている `aig binding` 以外の呼び出しを洗い出す。

AI Gateway のドル建て上限は結果整合であり、ゲートウェイ経由の呼び出しにしか適用されない。変更後は稼働中のゲートウェイの `spend_limits` を読む。実際に上限でブロック（429）された記録か、上限内に収まった課金実績を確かめるまでは、「上限有効」と呼ばずに未確認として報告する。

仕組み自体の疎通は `masseater.dev` の `main` で `task` ワークフローの `verify-gateway-cap` を `repository` 資格情報で走らせて確かめられる。極小の上限を設定した一時ゲートウェイを使い、200 の後に 429 が返るかを見る。ただし `default` ルール自体の証明には、本番での 429 か課金の確認が要る。

## 迷子 Worker 判定前のスタック確認

元の個別リポジトリがアーカイブされていてもモノレポのワークスペースに移って稼働している Worker があり、手動停止しても次回デプロイで復活する。不要・放置と判定する前に全リポジトリの `alchemy.run.ts` から所有スタックと最終デプロイ日時を確かめる。
