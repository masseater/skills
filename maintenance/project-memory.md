# project-memory

## Instructions の部品を直す

1. 英語の原本 `maintenance/project-memory/en/*.txt` を直す。日本語の部品は原本を PLaMo で訳したものである。
2. 直した原本を `plamo-ja:translate` のスクリプトで `plugins/masseater-skills/skills/project-memory/assets/<名前>.txt` に訳す。訳し方の指定は同じスキルにある。
3. 訳語が明らかに間違っている箇所だけ手で直す。言い回しの好みでは直さない。直した語は `/root/.claude/plugins/data/plamo-ja-masseater/glossary.json` にも登録する。
4. `{{PROJECT}}` と `{{GROUP}}` が翻訳で消えていないことを `vp run test` で確かめる。

## 決めたこと

- 引き継ぎの置き場は watashi のメモとし、`project` は claude.ai の Project 名、`name` は日付を含まない kebab-case、概要メモの名前は `project-overview` にした（持ち主が 2026-11-29 に承認）。
- NDA 案件は持ち主の私的なメモと同じ扱いにした。合言葉は `grp-` と 12 桁の 16 進数で、クライアント名や持ち主の情報を含めない。`group` は認証ではなく、通常の読み書きに出さないための既定拒否の仕組みである。claude.ai のコネクタはアカウント全体で共有されるため、Project ごとの認可は作れない。
- 7 日以上前に確かめた技術調査の結果（finding）は、使う前に確かめ直す。
