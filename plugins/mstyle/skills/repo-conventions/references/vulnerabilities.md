# 脆弱性

- ZAP のアラートは警告も含めてすぐ直すこと。`.github/zap/rules.tsv` には誤検知だけを書くこと。
- `audit` は `vp pm audit --fix` で直すこと。`audit.ignore` には修正版が出ていないアドバイザリだけを載せ、理由をコミットメッセージに書くこと。
