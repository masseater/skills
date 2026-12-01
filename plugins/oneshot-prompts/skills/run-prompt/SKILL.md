---
name: run-prompt
description: 置き場のプロンプトを、選んだモデルで claude -p に 1 回流して結果を見る。
argument-hint: "<id> [モデル]"
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/scripts/run.ts *)
---

# run-prompt

対話セッションの中でプロンプトをそのまま試すと、導入済みの MCP・スキル・ユーザー設定・Artifact ツールなど実行環境の要素が混ざり、モデル自体の出力差を比べられなくなる。

置き場のプロンプトを環境から隔離した `claude -p` に 1 回だけ流し、選んだモデル単体の出力を利用者へそのまま返す状態を保つ。

## 引数の確定と実行

引数: `$ARGUMENTS`

1. 第 1 引数をプロンプト ID とする（未指定なら利用者に尋ねる）。
2. 第 2 引数のモデルが未指定なら、モデル間の比較を歪めないよう特定のモデルを勧めず、`claude --model` が受け付ける名前（別名または完全 ID）から `AskUserQuestion` で選んでもらう。
3. 次のコマンドを 1 回実行し、出力をそのまま伝える。終了コードが `0` 以外なら標準エラーを伝え、別モデルでの自動再実行は行わない。

```bash
node ${CLAUDE_SKILL_DIR}/scripts/run.ts --model <モデル> <id>
```

## スクリプトが行う隔離とオプション指定

| 項目 | 挙動 |
| --- | --- |
| モデル指定 | 標準入力からプロンプト本文を `claude -p --model <モデル>` に渡す。受け付けるかの判定は `claude` に任せるが、別名として認識されない `mythos` のみ `claude-mythos-5-2`（承認組織限定）へ置換する |
| 環境の隔離 | 常に `--tools Bash,Write,Edit,Read --strict-mcp-config --disable-slash-commands --setting-sources project` を付けて組み込み 4 ツールに絞り、MCP・スキル・ユーザー設定を外す（`--bare` はサブスクリプション認証不可のため不使用） |
| 任意オプション | 利用者が明示したときだけ `--effort <effort>` や `--permission-mode <モード>` を付け、未指定なら付けない |
