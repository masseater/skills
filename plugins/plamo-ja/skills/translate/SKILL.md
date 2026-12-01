---
name: translate
description: 英語で書いた文書をローカルの PLaMo 3 Translate で日本語に訳す。英語で書いてから PLaMo で訳す決まりの文書（資料・記事・README など）を訳すときに使う。
argument-hint: "<input.md> [--out <output.md>]"
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/scripts/translate.ts *)
---

# translate

英語で下書きした文書を外部の翻訳サーバーへ送れば未公開の内容がマシンの外へ出てしまい、生成モデルに自由訳させれば Markdown の構造や表、用語集の定訳が崩れる。

セッション内のローカル `llama-server`（PLaMo 3 Translate）だけで翻訳を完結させ、構造と定訳を保った日本語 Markdown を出力して訳し残しだけを確実に手直しできる状態を保つ。

## 実行と挙動

```bash
node ${CLAUDE_SKILL_DIR}/scripts/translate.ts <input.md> --out <output.md> --data ${CLAUDE_PLUGIN_DATA}
```

| 観点                             | 挙動・対処                                                                                                                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 構造の保持                       | 見出し・箇条書き・引用は構造を保ったまま段落や項目ごとに訳し、コードフェンスと表は訳さずそのまま残す                                                                                               |
| サーバー・文体・用語集           | サーバー未応答時は `PLAMO_JA_SERVER_COMMAND` または同梱サーバーを起動して最大 60 秒待つ。文体は `PLAMO_JA_FORM`（未指定時はである調）、用語集は `${CLAUDE_PLUGIN_DATA}/glossary.json` が適用される |
| 訳せなかった行（終了コード `3`） | 該当行が英語のまま残り標準エラーに `untranslated:` として出るため、その行だけを自分で日本語に直す                                                                                                  |
