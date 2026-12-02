# principle-knowledge-placement

## 本文を直す

1. 英語の原本 `maintenance/knowledge-placement/en/` を直す。日本語の本文は原本を PLaMo で訳したものである。
2. 直した原本を `plamo-ja:translate` のスクリプトで `plugins/mstyle/skills/principle-knowledge-placement/` の同じ相対パスに訳す（`en/knowledge-placement.md` は `SKILL.md` になり、先頭に frontmatter を付ける）。表は訳されないため、原本では表を使わず箇条書きにする。
3. 訳語が明らかに間違っている箇所だけ手で直す。言い回しの好みでは直さない。直した語は `/root/.claude/plugins/data/plamo-ja-masseater/glossary.json` にも登録する。
4. 訳のあとに `skills-ref validate` と `vp exec msch` を通す。

## 決めたこと

- 置き場所は 4 つ（セッション、仕組み、リポジトリ、メモリ）で、メモリは置き場所に届くまでの一時置き場である。設計は https://claude.ai/artifact/KLqCS5gvmFrHs1ie2eNUX5 にあり、持ち主が 2026-12-01 に承認した。
- 持ち主の決定は別の置き場所を持たず、ルールの隣に目印 `(owner, YYYY-MM-DD)` を付けて置く。目印の削除は msch の検査が止める。
- `references/` は skills リポジトリが対応する Claude Code と claude.ai だけにする。ほかのツールは `AGENTS.md`、スキル、git フックで届く。
- 持ち主のサービスに依存する手順（claude.ai の Instructions を作る、週次の記録を残す）は、公開のスキルに置かない。
