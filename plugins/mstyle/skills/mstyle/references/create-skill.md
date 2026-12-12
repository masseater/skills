---
description: スキルを新規作成するときの判断基準と手順を確認するときに読む。
---

# スキルを新規作成する

複数リポジトリで共有するスキルは [masseater/skills](github:masseater/skills/plugins/mstyle/skills) に置く（プラグイン `mstyle` として配布される）。単一リポジトリ固有のスキルはそのリポジトリ内に置く。

1. 雛形を作る前に既存のスキルを一覧し、同じ対象領域を扱うスキルがないか探す。該当するスキルがあれば、その作業を `usecases/` か `references/` のファイルとして加え、`SKILL.md` からリンクする。どのスキルもそのドメインを扱っていないときだけ、`vp dlx skills init <name>` で雛形を作り、`description` に何をするスキルかと使う場面を見分けるきっかけを書く。
2. 冒頭の 2 軸（放っておくと何がなぜ壊れるかの仕組み・従い続けた先の到達状態）を定め、そこから `SKILL.md` と下位ファイル（`usecases/`・`references/`）を導いて書く。
3. 構造的・機械的に判定できる内容は msch の検査やテストケースに落とし、主観的な判断基準にはテストを書かない。
4. `vp exec skills-ref validate <dir>` と `vp exec msch` を通す。参照先ファイルの実在と、自動更新されたプラグイン `README.md` のスキル一覧を確かめてコミットに含め、リポジトリの手順で PR を出す。

持ち主への返答にはスキルの要約、主な設計判断、検証結果の 3 点を書く。

## 出典

- [cursor/plugins](https://github.com/cursor/plugins/blob/bebaffe14f8f442b98e9c409e960aedad59b5fc8/pstack/skills/poteto-mode/playbooks/authoring-a-skill.md)
