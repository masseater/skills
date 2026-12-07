---
description: 選択肢を比べるとき、持ち主がいま何を重視しているかを確かめるときに読む。
metadata:
  keywords: 関心, 優先, いま重視, 方向性
---

# 現在の関心事

このファイルは規則ではなく文脈である。いま masseater が何を重視しているかを記録し、判断の向きを揃えるために置く。関心は時とともに移り変わる。

最新のエントリがいまの関心であり、古いエントリは過去の履歴なので現在は当てはまらない。

関心が変わったら先頭に新しいエントリを足す。古いエントリは書き換えないこと。

## いま

Effect、Cloudflare、VoidZero と運命を共にする。スタックの全レイヤーをこの 3 つに揃え、どれにも無いものだけを別のツールで補う。

何よりも計測を大事にする。フレームワークやツールは、最初から OpenTelemetry のトレースを自動で取るものを選ぶ。

## その前

### 人間の認知負荷を減らす

人が読み、頭に留め、手で入力する量を減らす。<skill:cogload#cognitive-load> を軸に、報告・資料・図・判断の出し方を決めるスキル群を整える。[cogload フック](https://github.com/masseater/skills/tree/a5e24f6833df5d09c99802cf59bda7f8b8672f78/plugins/cogload/hooks)でそれらを強制する。cogload フックが受け持つのは、スキル優先と簡潔な報告と非公式ソースの裏取りである。[lap](https://github.com/masseater/masseater.dev/tree/5b0cd39d716e2de9819921928d5b6b84ac27addf/tools/lap)、[lapse](https://github.com/masseater/masseater.dev/tree/5b0cd39d716e2de9819921928d5b6b84ac27addf/libs/lapse)、[work-metrics](https://github.com/masseater/masseater.dev/tree/5b0cd39d716e2de9819921928d5b6b84ac27addf/tools/work-metrics) で計測する。

[タスクグラフ](https://web.archive.org/web/20261207002422/https://claude.ai/artifact/6TcZa8WS9sPpaxqHyyM9Ug)のアーティファクトで作業の状況を視覚的に示す。スケジュール済みタスクの一覧も図のアーティファクトで示す。長いチャットの文章の代わりに、GitBook 形式の提案ページと解説アーティファクトを使う。コーディネーターは、masseater の判断が要ることだけを短い投稿で伝える。masseater に判断を仰ぐ前にインフォグラフィックを描く。インフォグラフィック用のツール kata を開発中である。

### 人が欲しいものを言葉にしやすくする

[Sashi](https://web.archive.org/web/20261207002623/https://masseater.dev/sashi/) に、欲しいものを言葉で説明する代わりに指し示せる参考例を集める。[oxlint-plugin-decision](https://github.com/masseater/ecosystems/tree/bc8ae1b7417549f0142fe34ba7c6a316aec01fc4/libs/oxlint-plugin-decision) と cogload の判断フックで、判断モデルに選択式の問いへ答えさせる。[intent-book](https://github.com/masseater/ecosystems/tree/bc8ae1b7417549f0142fe34ba7c6a316aec01fc4/libs/intent-book) でエージェント向けのスキルを人間向けのドキュメントに組み、どちらも同じ原典を読むようにする。選択肢は判断カードで示し、masseater が文章で答えなくて済むようにする。
