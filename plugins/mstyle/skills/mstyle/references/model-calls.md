---
description: AI モデルの呼び出し方とゲートウェイ経由の規則を確認するときに読む。
---

# モデルの呼び出し

文章を書かせる生成モデルは、`claude -p` より先に `@anthropic-ai/claude-agent-sdk` の `query()` で呼ぶ。呼び方は [段階ごとに AI を動かす](run-ai-step-by-step.md) に書いてある。

API キーが要るモデル呼び出しはすべて Cloudflare AI Gateway を通す。Worker の外からは `Workers AI Read` 権限付きの Cloudflare API トークンで REST API を呼び、`cf-aig-gateway-id` ヘッダーでゲートウェイを指定する。Worker の中からは `gateway` オプションを付けて AI バインディングを使う。

ゲートウェイに一本化すればログ・キャッシュ・レート制限と課金を 1 か所で管理でき、CI にもクレデンシャルブローカーから Cloudflare トークンが渡る。リポジトリ内で OpenRouter や個別プロバイダーの API キーは直接使わないこと。

モデルはアカウントの Workers AI 利用分として請求される Workers AI モデル（`@cf/...`）を優先する。サードパーティ製モデルには Unified Billing のクレジットが要るため、持ち主の承認があるときだけクレジットを購入する。

ゲートウェイはダッシュボードから手で作らず、Alchemy スタック内で `AI.Gateway` として宣言する。公開ライブラリに利用者向けの別プロバイダー対応を残すのは構わないが、masseater 自身のリポジトリでは使わない。持ち主の長期トークンで動く Claude Agent SDK 経由の Claude は API キーを使わないため、この決まりの対象外とする。

モデルの種類が変わると回答形式と料金体系も変わるため、呼び出し先のプロバイダーを替えるときもモデルの種類までは替えない。decision モデルで判定していた箇所は移行先でも decision モデルを使い、移行先に同種のモデルがない場合は chat モデルなどで代用せず持ち主に確認する。
