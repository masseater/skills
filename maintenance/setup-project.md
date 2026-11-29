# setup-project

## Instructions の部品を直す

1. 英語の原本 `maintenance/setup-project/en/*.txt` を直す。日本語の部品は、原本を PLaMo で訳したものである。
2. 直した原本を、`plamo-ja:translate` のスクリプトで `plugins/masseater-skills/skills/setup-project/assets/<名前>.txt` に訳す。訳し方の指定は同じスキルにある。
3. 訳語が明らかに間違っているところだけ、手で直す。言い回しの好みでは直さない。直した語は `/root/.claude/plugins/data/plamo-ja-masseater/glossary.json` にも入れる。
4. `{{PROJECT}}` と `{{GROUP}}` の置き場所が訳で消えていないことを、`vp run test` で確かめる。

## 決めたこと

- 引き継ぎの置き場は watashi のメモで、`project` は claude.ai の Project の名前、`name` は日付を含まない kebab-case、概要メモの名前は `project-overview` とした（持ち主が 2026-11-29 に承認）。
- NDA 案件は、持ち主の自前のメモと同じ扱いにした。合言葉は `grp-` と 12 桁の 16 進数で、クライアントの名前や持ち主の情報を含まない。`group` は認証ではなく、通常の読み書きに出さないための既定の拒否である。claude.ai のコネクタはアカウント全体で共有されるので、Project ごとの認可は作れない。
- 7 日以上前に確かめた技術の finding は、使う前に確かめ直す。
