# ステップごとに AI を 1 回ずつ呼んで検証する

1. モデルの判断が要る境界で工程を区切り、間の処理（ファイル読み書き、ツール実行、比較）はすべてコードで書く。
2. 各ステップの指示はコマンドの隣にコミットした自然言語ファイルに分け、1 ステップ 1 ゴールと返却仕様を明記する。
3. 誤りや文脈ずれを持ち越さないよう、各ステップには前段が書き出したファイルだけを渡し会話履歴は渡さない（前段の推論過程そのものが不可欠な場合のみ `resume` に前回の `session_id` を渡す）。
4. `@anthropic-ai/claude-agent-sdk` の `query()` を `outputFormat: { type: "json_schema", schema }`・最小限の `tools`・`settingSources: []`・`maxTurns` 付きで呼ぶ（既存ログイン情報で動くため API キー不要。シェルスクリプト 1 行で済む場合は `claude -p --output-format json --json-schema` でもよい。実装例は [agentJudge](github:masseater/ecosystems/libs/msch/src/features/judge-documents/model/agent-judge.ts#agentJudge)）。例外送出・`is_error`・`structured_output` 欠落はすべて失敗扱いにする。
5. 直後にスキーマ適合・期待ファイルの存在・引用文の実在・測定値の範囲をコードで検査し、落ちたら失敗理由を追記して上限回数までそのステップだけ再試行する（上限超過時はステップ名を出して停止する）。
6. 各ステップの入出力と検査結果をステートファイルに保存し、持ち主の判断待ちで一旦終了した後や失敗後も完了済みステップを飛ばして再開できるようにする。
