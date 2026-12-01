---
name: display-mode
description: 日本語表示モードを切り替える。オンの間、Claude は英語で書き、フックがローカルの PLaMo 3 Translate で訳した日本語を画面と AskUserQuestion などのツールの入力に出す。transcript と Claude のコンテキストは英語のまま残る。
argument-hint: "[on|off|reset|status]"
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/scripts/plamo-ja.ts *)
---

# display-mode

Claude に直接日本語で出力させるとコンテキスト消費が増え推論も揺れる一方、出力を無差別に機械翻訳すればコード・表・コミットメッセージ・内部ツールの入力まで壊れる。

transcript と Claude のコンテキストを英語に保ったまま、利用者の目に入る応答と所定の UI ツール入力（セッション開始時にフックから通知される `AskUserQuestion` 等）だけをローカルの PLaMo 3 Translate で日本語化して表示する。

## モードの切り替え

引数: `$ARGUMENTS`（空なら `on`）。次のコマンドを 1 回実行し、出力を利用者に伝える。

```bash
node ${CLAUDE_SKILL_DIR}/scripts/plamo-ja.ts <on|off|reset|status> --session ${CLAUDE_SESSION_ID} --data ${CLAUDE_PLUGIN_DATA}
```

| サブコマンド | 動作 |
| --- | --- |
| `on` | モードを有効化し、サーバーの応答を確かめる（未起動なら返された起動コマンドをそのまま伝える） |
| `off` | モードを無効化する。以後は英語出力規則を解いて普段どおり日本語で書く |
| `reset` | 訳語が崩れたときに、このセッションの翻訳履歴を消す |
| `status` | モードとサーバーの状態を表示する |

## オンの間の書き方とフック拒否時の対応

| 対象 | 書き方・扱い |
| --- | --- |
| 利用者への応答・対象ツールの入力 | 途中経過も最終報告もすべて英語で書く（自分で日本語を書かない）。小型モデルと逐次ストリーム翻訳で崩れないよう、主語と述語のそろった平易な文にし、慣用句や体言止めを避け、1 行＝完結した 1 文または箇条書き 1 項目、段落は空行区切りにする |
| コード・コマンド・パス・識別子・表 | バッククォートまたはコードフェンスに入れる（フェンス内と Markdown 表は翻訳されずそのまま出る） |
| ファイル・コメント・コミット・PR・対象外ツール | 普段どおりの言語で書く。利用者からの日本語入力もそのまま読む |

- **翻訳済み入力での再呼び出し**：別ホストのツールなどフック側で引数を直接書き換えられない環境では、フックが一度呼び出しを拒否して翻訳済み入力を返すため、その入力で同じツールをもう一度呼ぶ（2 回目は通る）。
- **未訳行の手直し**：サーバー停止や翻訳失敗行があると英語露出を防ぐため拒否されるので、指示された該当行だけを自分で日本語に書き直す。

## 環境変数と用語集

Linux x64 と macOS arm64 では、`PLAMO_JA_SERVER_COMMAND` 未設定かつ `PLAMO_JA_URL` がローカルを指すとき、`~/.cache/plamo-ja/runtime` に固定バージョンの `llama-server` とモデルを自動取得して起動する（事前取得は `node ${CLAUDE_SKILL_DIR}/scripts/plamo-ja.ts install`）。

| 設定 | 意味・既定値 |
| --- | --- |
| `PLAMO_JA_AUTO` | `on` にすると未切り替えのセッションも最初から有効になる |
| `PLAMO_JA_SERVER_COMMAND` | サーバー未応答時にセッション開始フックが `sh -c` で起動する自前コマンド（最大 60 秒待機し、応答しなければ英語出力を強制しない） |
| `PLAMO_JA_URL` | `llama-server` の URL（既定 `http://127.0.0.1:8000`） |
| `PLAMO_JA_FORM` | 文体。`plain`（である調）または `polite`（です・ます調） |
| `PLAMO_JA_HISTORY_BUDGET` | 翻訳履歴として渡す文字数上限（既定 `8000`） |
| `${CLAUDE_PLUGIN_DATA}/glossary.json` | `[{"source": "hook", "target": "フック"}]` 形式の用語集 |
