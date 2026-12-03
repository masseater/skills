---
description: 道具やスクリプトからモデルを呼ぶとき、AI の判断を段階ごとに検証する工程を組むときに読む。
metadata:
  keywords: モデル呼び出し, Agent SDK, claude -p, query, json_schema, AI 判定
---

# ステップごとに AI を 1 回ずつ呼んで検証する

モデルの判断が要る境界で工程を区切り、間の処理（ファイルの読み書き・ツールの実行・比較）はすべてコードで書く。各ステップの指示は、コマンドの隣にコミットした自然言語のファイルに分ける。1 ステップに 1 つのゴールと返す値の仕様を書く。

誤りや文脈のずれを持ち越さないよう、各ステップには前段が書き出したファイルだけを渡し、会話履歴は渡さない。前段の推論過程そのものが欠かせないときだけ、`resume` に前回の `session_id` を渡す。

モデルは `@anthropic-ai/claude-agent-sdk` の `query()` で呼ぶ。`outputFormat: { type: "json_schema", schema }` と最小限の `tools`、`settingSources: []`、`maxTurns` を付ける。既存のログイン情報で動くので API キーは要らない。`claude -p` より先に Agent SDK を使う。(owner, 2026-12-03)実装例は [agentJudge](github:masseater/ecosystems/libs/msch/src/features/judge-documents/model/agent-judge.ts#agentJudge) にある。例外の送出・`is_error`・`structured_output` の欠落は、すべて失敗として扱う。

呼んだ直後に、スキーマへの適合・期待するファイルの存在・引用文の実在・測定値の範囲をコードで検査する。落ちたら失敗理由を書き足し、上限回数までそのステップだけを再試行する。上限を超えたら、ステップ名を出して止まる。

各ステップの入出力と検査結果はステートファイルに保存する。持ち主の判断待ちで一度終わった後や失敗した後も、完了済みのステップを飛ばして再開できるようにする。
