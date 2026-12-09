---
description: 脆弱性スキャンや ZAP アラートへの対応規則を確認するときに読む。
---

# 脆弱性

- ZAP のアラートは警告も含めてすぐ直すこと。`.github/zap/rules.tsv` には誤検知だけを書くこと。
- `audit` が落ちたら、まず `vp update -r --no-save <パッケージ>... -- --depth Infinity` で依存の範囲内の修正バージョンに上げること。範囲内で直らないものだけを `overrides` に足し、その行は `audit` が表示したもの（末尾に `# exit: unused` が付いている）をそのまま写すこと。`vp pm audit --fix` を作業ツリーで実行すると `# exit:` のない行が入り、`upstream-exit` で落ちる。
- `audit.ignore` には修正バージョンが出ていないアドバイザリだけを載せ、理由をコミットメッセージに書くこと。
