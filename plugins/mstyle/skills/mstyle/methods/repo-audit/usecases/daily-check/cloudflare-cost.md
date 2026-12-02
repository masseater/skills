# Cloudflare の請求増大要因と無制限の従量課金を見つける

Cloudflare の費用はコード差分の見た目ではなく本番の挙動（ループ・再試行・上限なしのモデル呼び出し）で決まり、数日後に請求となって現れるまでリポジトリのゲートには映らない。複数リポジトリが共有するアカウント全体の利用量を Workers Paid プランの基本枠内に収め、超過しうるすべての従量課金源に IaC 上の上限があるか報告されている状態を保つ。

- **本番使用量と課金期間での集計**：コードや設定だけでなく、Workers・Durable Objects・D1・Queues 等の GraphQL Analytics API と Workers AI の AI Gateway ログで本番利用量を確認し、`mirucord` 等の他リポジトリも含めたアカウント全体で Workers Paid 基本枠と照合する。Workers Paid の CPU 時間基本枠（期間あたり 3,000 万 ms）を暦月で足すと期間開始直後でも枯渇と誤認するため、必ず `GET /accounts/{id}/billing/spend-policies` の `current_state.billing_period_start`〜`billing_period_end` から開始日を取って課金期間単位で合算する。
- **報告基準と持ち主承認ライン**：IaC で上限が掛かっていない従量課金源と費用を押し上げる設計をすべて報告し、無料枠・基本枠を超えて **1 日あたり \$0.10 超**を増やすものには持ち主の承認が必要だと明記する。
- **Workers AI と AI Gateway 上限の実効確認**：Workers AI の neuron は UTC 日単位で 10,000 無料枠を超えた分に課金される。モデルごとに `aiInferenceAdaptiveGroups` と `aiGatewayRequestsAdaptiveGroups` を突き合わせ、`aiInferenceAdaptiveGroups` を `requestSource` で集計して `aig binding` 以外（ゲートウェイと上限の素通り）を洗い出す。AI Gateway のドル建て上限は結果整合でゲートウェイ通過分にしか効かないため、変更後は稼働中ゲートウェイの `spend_limits` を読み、実際に上限でブロック（429）された記録か上限内に収まった課金実績が確認できるまでは「上限有効」と呼ばず未確認として報告する（機構自体の疎通確認には `masseater.dev` の `main` で `task` ワークフローの `verify-gateway-cap` を `repository` 資格情報で走らせ、極小上限の一時ゲートウェイで 200 の後に 429 が出るか確かめられるが、`default` ルール自体の証明には実 429 または実課金の確認が要る）。
- **迷子 Worker 判定前のスタック確認**：元の個別リポジトリがアーカイブされていてもモノレポのワークスペースに移って稼働している Worker があり、手動停止しても次回デプロイで復活する。不要・放置と判定する前に全リポジトリの `alchemy.run.ts` から所有スタックと最終デプロイ日時を確かめる。
